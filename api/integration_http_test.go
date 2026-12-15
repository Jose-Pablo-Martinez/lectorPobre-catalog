// Package api_test implementa pruebas de integración HTTP de extremo a extremo contra los
// handlers serverless reales (con httptest.NewServer y doble HTTP de Sanity).
// Satisface: RNF-04 (CORS, HMAC, Rate Limit, GROQ parametrizado, validación estricta JSON).
package api_test

import (
	"bytes"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	commenthandler "github.com/tu-org/lectorpobre/api/comment"
	ratinghandler "github.com/tu-org/lectorpobre/api/rating"
	searchhandler "github.com/tu-org/lectorpobre/api/search"
	webhookhandler "github.com/tu-org/lectorpobre/api/webhook"
	"github.com/tu-org/lectorpobre/pkg/constants"
	"github.com/tu-org/lectorpobre/pkg/middleware"
	"github.com/tu-org/lectorpobre/pkg/sanity"
)

const testSanityWriteToken = "sanity-secret-token-never-expose"

type sanityHarnessConfig struct {
	failUpstream bool
	onQuery      func(authHeader, query string, params map[string]any)
}

type integrationHarness struct {
	apiServer       *httptest.Server
	sanityServer    *httptest.Server
	deployHookHits  *atomic.Int32
	deployHookClose func()
}

func readJSONFixture(t *testing.T, relParts ...string) []byte {
	t.Helper()
	path := filepath.Join(relParts...)
	raw, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("no se pudo leer fixture %s: %v", path, err)
	}
	return raw
}

func setupSanityFake(t *testing.T, cfg sanityHarnessConfig) *httptest.Server {
	t.Helper()
	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if cfg.failUpstream {
			w.WriteHeader(http.StatusInternalServerError)
			_, _ = w.Write([]byte(`{"error":"internal sanity cluster trace token=` + testSanityWriteToken + `"}`))
			return
		}
		if strings.Contains(r.URL.Path, "/data/query/") {
			handleFakeSanityQuery(t, w, r, cfg.onQuery)
			return
		}
		if strings.Contains(r.URL.Path, "/data/mutate/") {
			w.Header().Set("Content-Type", "application/json")
			_, _ = w.Write([]byte(`{"transactionId":"tx-test-1","results":[]}`))
			return
		}
		w.WriteHeader(http.StatusNotFound)
	}))
}

func handleFakeSanityQuery(
	t *testing.T,
	w http.ResponseWriter,
	r *http.Request,
	onQuery func(authHeader, query string, params map[string]any),
) {
	t.Helper()
	var body struct {
		Query  string         `json:"query"`
		Params map[string]any `json:"params"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		w.WriteHeader(http.StatusBadRequest)
		return
	}
	if onQuery != nil {
		onQuery(r.Header.Get("Authorization"), body.Query, body.Params)
	}
	w.Header().Set("Content-Type", "application/json")
	if strings.Contains(body.Query, "activo == true][0]._id") {
		_, _ = w.Write([]byte(`{"result":"test-fixture-product-simple"}`))
		return
	}
	if strings.Contains(body.Query, "nombre match $term") {
		_, _ = w.Write([]byte(`{"result":[{"_id":"test-fixture-product-simple","nombre":"Sticker Luchador","slug":"sticker-luchador","precio":45,"stock":10}]}`))
		return
	}
	_, _ = w.Write([]byte(`{"result":null}`))
}

func setupIntegrationHarness(t *testing.T, cfg sanityHarnessConfig) *integrationHarness {
	t.Helper()
	middleware.DefaultRateLimiter.Reset()
	webhookhandler.ResetRebuildCooldown()
	t.Setenv("REVIEW_ID_SECRET", "integration-test-review-secret")

	sanitySrv := setupSanityFake(t, cfg)
	client := sanity.NewClientWithOptions("rbrk7xv9", "staging", testSanityWriteToken, sanitySrv.Client(), sanitySrv.URL)
	commenthandler.SetSanityWriter(client)
	ratinghandler.SetSanityWriter(client)
	searchhandler.SetSanitySearcher(client)

	var hookHits atomic.Int32
	deploySrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		hookHits.Add(1)
		w.WriteHeader(http.StatusCreated)
	}))
	t.Setenv("VERCEL_DEPLOY_HOOK_URL", deploySrv.URL)

	mux := http.NewServeMux()
	mux.HandleFunc("/api/comment", commenthandler.Handler)
	mux.HandleFunc("/api/rating", ratinghandler.Handler)
	mux.HandleFunc("/api/search", searchhandler.Handler)
	mux.HandleFunc("/api/webhook/rebuild", webhookhandler.Handler)
	apiSrv := httptest.NewServer(mux)

	t.Cleanup(func() {
		apiSrv.Close()
		sanitySrv.Close()
		deploySrv.Close()
		commenthandler.SetSanityWriter(nil)
		ratinghandler.SetSanityWriter(nil)
		searchhandler.SetSanitySearcher(nil)
		middleware.DefaultRateLimiter.Reset()
		webhookhandler.ResetRebuildCooldown()
	})

	return &integrationHarness{
		apiServer:       apiSrv,
		sanityServer:    sanitySrv,
		deployHookHits:  &hookHits,
		deployHookClose: deploySrv.Close,
	}
}

func executeAPIRequest(t *testing.T, method, targetURL string, body []byte, headers map[string]string) (int, http.Header, string) {
	t.Helper()
	var reader io.Reader
	if body != nil {
		reader = bytes.NewReader(body)
	}
	req, err := http.NewRequest(method, targetURL, reader)
	if err != nil {
		t.Fatalf("error construyendo solicitud: %v", err)
	}
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatalf("error ejecutando solicitud HTTP: %v", err)
	}
	defer resp.Body.Close()
	respBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		t.Fatalf("error leyendo cuerpo de respuesta: %v", err)
	}
	return resp.StatusCode, resp.Header, string(respBytes)
}

func signSanityWebhook(payload []byte, secret string, unixTs int64) string {
	tsStr := strconv.FormatInt(unixTs, 10)
	signed := append([]byte(tsStr+"."), payload...)
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write(signed)
	sig := base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
	return fmt.Sprintf("t=%s,v1=%s", tsStr, sig)
}

func TestIntegration_CORS_Policies(t *testing.T) {
	validComment := readJSONFixture(t, "comment", "testdata", "valid_comment.json")

	t.Run("IT-API-CORS-01 origen autorizado en produccion retorna 201 y ACAO exacto", func(t *testing.T) {
		h := setupIntegrationHarness(t, sanityHarnessConfig{})
		t.Setenv("VERCEL_ENV", "production")
		t.Setenv("ALLOWED_ORIGIN", "https://lectorpobre.com")

		code, hdr, _ := executeAPIRequest(t, http.MethodPost, h.apiServer.URL+"/api/comment", validComment, map[string]string{
			"Origin":       "https://lectorpobre.com",
			"Content-Type": "application/json",
		})
		if code != http.StatusCreated {
			t.Fatalf("esperado 201, obtenido %d", code)
		}
		if hdr.Get("Access-Control-Allow-Origin") != "https://lectorpobre.com" {
			t.Fatalf("ACAO inesperado: %q", hdr.Get("Access-Control-Allow-Origin"))
		}
	})

	t.Run("IT-API-CORS-02 origen no autorizado retorna 403 sin ACAO", func(t *testing.T) {
		h := setupIntegrationHarness(t, sanityHarnessConfig{})
		t.Setenv("VERCEL_ENV", "production")
		t.Setenv("ALLOWED_ORIGIN", "https://lectorpobre.com")

		code, hdr, _ := executeAPIRequest(t, http.MethodPost, h.apiServer.URL+"/api/comment", validComment, map[string]string{
			"Origin":       "https://evil.example",
			"Content-Type": "application/json",
		})
		if code != http.StatusForbidden {
			t.Fatalf("esperado 403, obtenido %d", code)
		}
		if hdr.Get("Access-Control-Allow-Origin") != "" {
			t.Fatalf("no debía exponerse ACAO en rechazo CORS, obtenido %q", hdr.Get("Access-Control-Allow-Origin"))
		}
	})

	t.Run("IT-API-CORS-03 wildcard en produccion falla cerrado con 403", func(t *testing.T) {
		h := setupIntegrationHarness(t, sanityHarnessConfig{})
		t.Setenv("VERCEL_ENV", "production")
		t.Setenv("ALLOWED_ORIGIN", "*")

		code, hdr, _ := executeAPIRequest(t, http.MethodPost, h.apiServer.URL+"/api/comment", validComment, map[string]string{
			"Origin":       "https://preview-attacker.vercel.app",
			"Content-Type": "application/json",
		})
		if code != http.StatusForbidden {
			t.Fatalf("esperado 403 con wildcard en producción, obtenido %d", code)
		}
		if hdr.Get("Access-Control-Allow-Origin") == "*" {
			t.Fatal("CORS nunca debe devolver comodín * en producción")
		}
	})
}

func TestIntegration_HTTPMethods_Return405WithAllow(t *testing.T) {
	h := setupIntegrationHarness(t, sanityHarnessConfig{})
	cases := []struct {
		path      string
		badMethod string
		wantAllow string
	}{
		{"/api/comment", http.MethodGet, http.MethodPost},
		{"/api/rating", http.MethodGet, http.MethodPost},
		{"/api/webhook/rebuild", http.MethodGet, http.MethodPost},
		{"/api/search", http.MethodPost, http.MethodGet},
	}
	for _, tc := range cases {
		code, hdr, _ := executeAPIRequest(t, tc.badMethod, h.apiServer.URL+tc.path, nil, nil)
		if code != http.StatusMethodNotAllowed {
			t.Fatalf("%s %s esperado 405, obtenido %d", tc.badMethod, tc.path, code)
		}
		if hdr.Get("Allow") != tc.wantAllow {
			t.Fatalf("%s %s esperado Allow=%s, obtenido %q", tc.badMethod, tc.path, tc.wantAllow, hdr.Get("Allow"))
		}
	}
}

func TestIntegration_ContentType_Returns400(t *testing.T) {
	h := setupIntegrationHarness(t, sanityHarnessConfig{})
	validComment := readJSONFixture(t, "comment", "testdata", "valid_comment.json")

	code, _, body := executeAPIRequest(t, http.MethodPost, h.apiServer.URL+"/api/comment", validComment, map[string]string{
		"Content-Type": "text/plain",
	})
	if code != http.StatusBadRequest {
		t.Fatalf("esperado 400 sin JSON Content-Type, obtenido %d", code)
	}
	if !strings.Contains(body, constants.ErrCodes.InvalidPayload) {
		t.Fatalf("se esperaba código %s, obtenido %s", constants.ErrCodes.InvalidPayload, body)
	}
}

func TestIntegration_BodySizeLimit_Returns413(t *testing.T) {
	h := setupIntegrationHarness(t, sanityHarnessConfig{})
	oversized := fmt.Appendf(nil, `{"productId":"test-fixture-product-simple","text":"%s","userId":"11111111-1111-4111-8111-111111111111"}`, strings.Repeat("a", 9000))

	code, _, body := executeAPIRequest(t, http.MethodPost, h.apiServer.URL+"/api/comment", oversized, map[string]string{
		"Content-Type": "application/json",
	})
	if code != http.StatusRequestEntityTooLarge {
		t.Fatalf("esperado 413, obtenido %d (%s)", code, body)
	}
}

func TestIntegration_UnknownFields_Return400(t *testing.T) {
	h := setupIntegrationHarness(t, sanityHarnessConfig{})
	cases := []struct {
		endpoint string
		fixture  []byte
	}{
		{"/api/comment", readJSONFixture(t, "comment", "testdata", "unknown_field_comment.json")},
		{"/api/rating", readJSONFixture(t, "rating", "testdata", "unknown_field_rating.json")},
	}
	for _, tc := range cases {
		code, _, body := executeAPIRequest(t, http.MethodPost, h.apiServer.URL+tc.endpoint, tc.fixture, map[string]string{
			"Content-Type": "application/json",
		})
		if code != http.StatusBadRequest {
			t.Fatalf("%s con campo desconocido esperado 400, obtenido %d (%s)", tc.endpoint, code, body)
		}
		if !strings.Contains(body, constants.ErrCodes.InvalidPayload) {
			t.Fatalf("%s esperaba %s, obtenido %s", tc.endpoint, constants.ErrCodes.InvalidPayload, body)
		}
	}
}

func TestIntegration_WebhookHMAC(t *testing.T) {
	const webhookSecret = "webhook-hmac-test-secret"
	payload := readJSONFixture(t, "webhook", "testdata", "valid_product_webhook.json")

	t.Run("IT-API-HMAC-01 firma timestamped valida retorna 200 y dispara deploy hook", func(t *testing.T) {
		h := setupIntegrationHarness(t, sanityHarnessConfig{})
		t.Setenv("SANITY_WEBHOOK_SECRET", webhookSecret)
		sig := signSanityWebhook(payload, webhookSecret, time.Now().Unix())

		code, _, body := executeAPIRequest(t, http.MethodPost, h.apiServer.URL+"/api/webhook/rebuild", payload, map[string]string{
			"Content-Type":             "application/json",
			"Sanity-Webhook-Signature": sig,
		})
		if code != http.StatusOK {
			t.Fatalf("esperado 200, obtenido %d (%s)", code, body)
		}
		if h.deployHookHits.Load() != 1 {
			t.Fatalf("se esperaba 1 invocación al deploy hook, hubo %d", h.deployHookHits.Load())
		}
	})

	t.Run("IT-API-HMAC-02 firma ausente, alterada o expirada retorna 401 sin disparar hook", func(t *testing.T) {
		h := setupIntegrationHarness(t, sanityHarnessConfig{})
		t.Setenv("SANITY_WEBHOOK_SECRET", webhookSecret)

		expiredSig := signSanityWebhook(payload, webhookSecret, time.Now().Add(-10*time.Minute).Unix())
		badSigs := []string{"", "t=invalid,v1=deadbeef", expiredSig}

		for _, sig := range badSigs {
			headers := map[string]string{"Content-Type": "application/json"}
			if sig != "" {
				headers["Sanity-Webhook-Signature"] = sig
			}
			code, _, body := executeAPIRequest(t, http.MethodPost, h.apiServer.URL+"/api/webhook/rebuild", payload, headers)
			if code != http.StatusUnauthorized {
				t.Fatalf("firma inválida %q esperada 401, obtenido %d (%s)", sig, code, body)
			}
		}
		if h.deployHookHits.Load() != 0 {
			t.Fatalf("ningún deploy hook debió dispararse, hubo %d", h.deployHookHits.Load())
		}
	})
}

func TestIntegration_RateLimit_Returns429OnEleventhRequest(t *testing.T) {
	h := setupIntegrationHarness(t, sanityHarnessConfig{})
	validRating := readJSONFixture(t, "rating", "testdata", "valid_rating.json")
	headers := map[string]string{"Content-Type": "application/json"}

	for i := 1; i <= 10; i++ {
		code, _, body := executeAPIRequest(t, http.MethodPost, h.apiServer.URL+"/api/rating", validRating, headers)
		if code != http.StatusCreated {
			t.Fatalf("petición %d debía retornar 201, obtuvo %d (%s)", i, code, body)
		}
	}

	code, _, body := executeAPIRequest(t, http.MethodPost, h.apiServer.URL+"/api/rating", validRating, headers)
	if code != http.StatusTooManyRequests {
		t.Fatalf("petición 11 debía retornar 429, obtuvo %d (%s)", code, body)
	}
	if !strings.Contains(body, constants.ErrCodes.RateLimit) {
		t.Fatalf("esperado %s en cuerpo 429, obtenido %s", constants.ErrCodes.RateLimit, body)
	}
}

func TestIntegration_UpstreamFailure_NeverLeaksSecrets(t *testing.T) {
	h := setupIntegrationHarness(t, sanityHarnessConfig{failUpstream: true})
	validComment := readJSONFixture(t, "comment", "testdata", "valid_comment.json")

	code, _, body := executeAPIRequest(t, http.MethodPost, h.apiServer.URL+"/api/comment", validComment, map[string]string{
		"Content-Type": "application/json",
	})
	if code != http.StatusInternalServerError {
		t.Fatalf("esperado 500, obtenido %d (%s)", code, body)
	}
	if strings.Contains(body, testSanityWriteToken) || strings.Contains(body, "internal sanity cluster") {
		t.Fatalf("fuga de información sensible detectada en respuesta 500: %s", body)
	}
	if !strings.Contains(body, constants.ErrCodes.InternalError) {
		t.Fatalf("esperado %s, obtenido %s", constants.ErrCodes.InternalError, body)
	}
}

func TestIntegration_SearchGROQ_ParameterizedAndSanitized(t *testing.T) {
	var observedAuth string
	var observedTerm any
	h := setupIntegrationHarness(t, sanityHarnessConfig{
		onQuery: func(authHeader, query string, params map[string]any) {
			observedAuth = authHeader
			observedTerm = params["term"]
		},
	})

	code, _, body := executeAPIRequest(t, http.MethodGet, h.apiServer.URL+"/api/search?q=luchador", nil, nil)
	if code != http.StatusOK {
		t.Fatalf("búsqueda válida esperada 200, obtenido %d (%s)", code, body)
	}
	if observedAuth != "" {
		t.Fatalf("búsqueda pública no debe enviar Authorization, recibió %q", observedAuth)
	}
	if observedTerm != "luchador*" {
		t.Fatalf("parámetro GROQ $term esperado 'luchador*', obtenido %v", observedTerm)
	}

	badCode, _, badBody := executeAPIRequest(t, http.MethodGet, h.apiServer.URL+"/api/search?q=*%5B_type%3D%3D%22configuracionGlobal%22%5D", nil, nil)
	if badCode != http.StatusBadRequest {
		t.Fatalf("inyección GROQ esperada 400, obtenido %d (%s)", badCode, badBody)
	}
	if !strings.Contains(badBody, constants.ErrCodes.InvalidQuery) {
		t.Fatalf("esperado código %s, obtenido %s", constants.ErrCodes.InvalidQuery, badBody)
	}
}
