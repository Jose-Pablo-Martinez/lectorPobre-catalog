package handler_test

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	handler "github.com/tu-org/lectorpobre/api/comment"
	"github.com/tu-org/lectorpobre/pkg/handlers"
	"github.com/tu-org/lectorpobre/pkg/middleware"
)

// mockSanityWriter implementa sanity.Writer y sanity.ReviewWriter para pruebas unitarias.
type mockSanityWriter struct {
	createCommentFunc func(ctx context.Context, productID, text string) error
	createRatingFunc  func(ctx context.Context, productID string, value int) error
	upsertCommentFunc func(ctx context.Context, p handlers.CommentPayload) error
	upsertRatingFunc  func(ctx context.Context, p handlers.RatingPayload) error
}

func (m *mockSanityWriter) CreateComment(ctx context.Context, productID, text string) error {
	if m.createCommentFunc != nil {
		return m.createCommentFunc(ctx, productID, text)
	}
	return nil
}

func (m *mockSanityWriter) CreateRating(ctx context.Context, productID string, value int) error {
	if m.createRatingFunc != nil {
		return m.createRatingFunc(ctx, productID, value)
	}
	return nil
}

func (m *mockSanityWriter) UpsertComment(ctx context.Context, p handlers.CommentPayload) error {
	if m.upsertCommentFunc != nil {
		return m.upsertCommentFunc(ctx, p)
	}
	if m.createCommentFunc != nil {
		return m.createCommentFunc(ctx, p.ProductID, p.Text)
	}
	return nil
}

func (m *mockSanityWriter) UpsertRating(ctx context.Context, p handlers.RatingPayload) error {
	if m.upsertRatingFunc != nil {
		return m.upsertRatingFunc(ctx, p)
	}
	return nil
}

// TestComentarHandler_ConRatingYUserId_Retorna201 verifica asociar calificacion y usuario en comentario y devolver reviewId opaco (V-01).
func TestComentarHandler_ConRatingYUserId_Retorna201(t *testing.T) {
	t.Setenv("REVIEW_ID_SECRET", "test-secret-for-comment-handler-v01")
	middleware.DefaultRateLimiter.Reset()
	var capturedPayload handlers.CommentPayload
	mock := &mockSanityWriter{
		upsertCommentFunc: func(ctx context.Context, p handlers.CommentPayload) error {
			capturedPayload = p
			return nil
		},
	}
	handler.SetSanityWriter(mock)

	payload := `{"productId":"prod-xyz","text":"Gran pieza artesanal","rating":4,"userId":"usr-42"}`
	req := httptest.NewRequest(http.MethodPost, "/api/comment", strings.NewReader(payload))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("Esperado 201 Created, obtenido %d", w.Code)
	}
	if capturedPayload.Rating != 4 || capturedPayload.UserID != "usr-42" {
		t.Errorf("Payload capturado incorrecto: %+v", capturedPayload)
	}
	if !strings.Contains(w.Body.String(), `"reviewId":"comentario-prod-xyz-`) || strings.Contains(w.Body.String(), "usr-42") {
		t.Errorf("Respuesta debe incluir reviewId opaco sin exponer usr-42: %s", w.Body.String())
	}
}

// TestComentarHandler_RatingInvalido_Retorna400 verifica que rating fuera de 1-5 retorne 400.
func TestComentarHandler_RatingInvalido_Retorna400(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	handler.SetSanityWriter(&mockSanityWriter{})

	payload := `{"productId":"prod-xyz","text":"Gran pieza","rating":6,"userId":"usr-1"}`
	req := httptest.NewRequest(http.MethodPost, "/api/comment", strings.NewReader(payload))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("Esperado 400 Bad Request para rating = 6, obtenido %d", w.Code)
	}
}

// UT-GO-11: TestComentarHandler_PayloadJSON_Retorna201 verifica el flujo exitoso de publicación de comentario.
// Satisface: RF-07, VyV §3.2.
func TestComentarHandler_PayloadJSON_Retorna201(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	var capturedProductID, capturedText string
	mock := &mockSanityWriter{
		createCommentFunc: func(ctx context.Context, productID, text string) error {
			capturedProductID = productID
			capturedText = text
			return nil
		},
	}
	handler.SetSanityWriter(mock)

	payload := `{"productId":"prod-xyz-123","text":"Excelente libro, me encantó la historia.","userId":"usr-1"}`
	req := httptest.NewRequest(http.MethodPost, "/api/comment", strings.NewReader(payload))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("Código esperado 201 Created, obtenido %d. Body: %s", w.Code, w.Body.String())
	}

	var resp handlers.ApiResponse
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("Error al deserializar respuesta JSON: %v", err)
	}
	if !resp.Ok {
		t.Errorf("Se esperaba resp.Ok == true, obtenido false")
	}

	if capturedProductID != "prod-xyz-123" || capturedText != "Excelente libro, me encantó la historia." {
		t.Errorf("Datos enviados a Sanity no coinciden con el payload: pid=%s text=%s", capturedProductID, capturedText)
	}
}

// TestComentarHandler_CamposEspanol_Retorna201 verifica soporte para payloads con campos en español (productoId, texto, usuarioId).
// Satisface: RF-07, DEVELOPMENT_GUIDELINES.md §3.2.
func TestComentarHandler_CamposEspanol_Retorna201(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	mock := &mockSanityWriter{}
	handler.SetSanityWriter(mock)

	payload := `{"productoId":"prod-456","texto":"Muy buena calidad.","usuarioId":"usr-1"}`
	req := httptest.NewRequest(http.MethodPost, "/api/comentar", strings.NewReader(payload))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("Esperado 201 Created para payload en español, obtenido %d", w.Code)
	}
}

// UT-GO-12: TestComentarHandler_PayloadMalformado_Retorna400 verifica que un JSON roto retorne HTTP 400.
// Satisface: RF-07, RNF-04, VyV §3.2.
func TestComentarHandler_PayloadMalformado_Retorna400(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	handler.SetSanityWriter(&mockSanityWriter{})

	brokenPayload := `{"productId":"abc", text: sin comillas`
	req := httptest.NewRequest(http.MethodPost, "/api/comment", strings.NewReader(brokenPayload))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("Código esperado 400 Bad Request para JSON malformado, obtenido %d", w.Code)
	}

	var resp handlers.ApiResponse
	_ = json.Unmarshal(w.Body.Bytes(), &resp)
	if resp.Ok {
		t.Errorf("resp.Ok debió ser false para payload malformado")
	}
}

// UT-GO-13: TestComentarHandler_MetodoGET_Retorna405 verifica que solicitudes no POST retornen HTTP 405.
// Satisface: RF-07, VyV §3.2.
func TestComentarHandler_MetodoGET_Retorna405(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/comment", nil)
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusMethodNotAllowed {
		t.Fatalf("Código esperado 405 Method Not Allowed para GET, obtenido %d", w.Code)
	}
}

// UT-GO-14: TestComentarHandler_SinContentType_Retorna400 verifica que peticiones sin Content-Type: application/json retornen HTTP 400.
// Satisface: RF-07, VyV §3.2.
func TestComentarHandler_SinContentType_Retorna400(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	handler.SetSanityWriter(&mockSanityWriter{})

	payload := `{"productId":"prod-1","text":"Buen producto"}`
	req := httptest.NewRequest(http.MethodPost, "/api/comment", strings.NewReader(payload))
	// Sin encabezado Content-Type
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("Código esperado 400 Bad Request cuando falta Content-Type, obtenido %d", w.Code)
	}
}

// UT-GO-18: TestRespuestaError_NuncaExponeTrazas verifica que ningún error interno exponga stack traces o pánicos.
// Satisface: RNF-04, VyV §3.2.
func TestRespuestaError_NuncaExponeTrazas(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	// Mock que simula un fallo interno en Sanity
	mock := &mockSanityWriter{
		createCommentFunc: func(ctx context.Context, productID, text string) error {
			return errors.New("sanity network connection refused at internal/net/dial.go:123")
		},
	}
	handler.SetSanityWriter(mock)

	payload := `{"productId":"prod-1","text":"Hola","userId":"usr-1"}`
	req := httptest.NewRequest(http.MethodPost, "/api/comment", strings.NewReader(payload))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusInternalServerError {
		t.Fatalf("Código esperado 500, obtenido %d", w.Code)
	}

	body := w.Body.String()
	bannedTerms := []string{"goroutine", "panic", "dial.go", "Sanity API", "internal/net"}
	for _, term := range bannedTerms {
		if strings.Contains(strings.ToLower(body), strings.ToLower(term)) {
			t.Errorf("ALERTA DE SEGURIDAD (UT-GO-18): El cuerpo expone detalles internos: contiene %q en %s", term, body)
		}
	}
}

// TestComentarHandler_ValidacionFallida_Retorna400 valida que textos vacíos, sin userId o excediendo 1000 caracteres retornen HTTP 400.
func TestComentarHandler_ValidacionFallida_Retorna400(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	handler.SetSanityWriter(&mockSanityWriter{})

	casos := []string{
		`{"productId":"","text":"Texto válido","userId":"usr-1"}`,
		`{"productId":"p1","text":"","userId":"usr-1"}`,
		`{"productId":"p1","text":"Texto válido sin userId"}`,
		`{"productId":"p1","text":"` + strings.Repeat("x", 1001) + `","userId":"usr-1"}`,
	}

	for _, payload := range casos {
		req := httptest.NewRequest(http.MethodPost, "/api/comment", strings.NewReader(payload))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()

		handler.Handler(w, req)

		if w.Code != http.StatusBadRequest {
			t.Errorf("Esperado 400 para payload inválido, obtenido %d", w.Code)
		}
	}
}

// TestComentarHandler_CORSRechazado_Retorna403 verifica que orígenes no autorizados sean bloqueados.
func TestComentarHandler_CORSRechazado_Retorna403(t *testing.T) {
	os.Setenv("ALLOWED_ORIGIN", "https://lectorpobre.vercel.app")
	defer os.Unsetenv("ALLOWED_ORIGIN")

	req := httptest.NewRequest(http.MethodPost, "/api/comment", strings.NewReader(`{}`))
	req.Header.Set("Origin", "https://sitio-malicioso.com")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusForbidden {
		t.Fatalf("Esperado 403 Forbidden para origen CORS desconocido, obtenido %d", w.Code)
	}
}

// TestComentarHandler_RateLimitExcedido_Retorna429 verifica que exceder 10 peticiones retorne 429.
func TestComentarHandler_RateLimitExcedido_Retorna429(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	handler.SetSanityWriter(&mockSanityWriter{})

	payload := `{"productId":"p1","text":"Un comentario","userId":"usr-1"}`

	// 10 peticiones válidas permitidas
	for i := 1; i <= 10; i++ {
		req := httptest.NewRequest(http.MethodPost, "/api/comment", strings.NewReader(payload))
		req.Header.Set("Content-Type", "application/json")
		req.RemoteAddr = "10.20.30.40:9999"
		w := httptest.NewRecorder()

		handler.Handler(w, req)
		if w.Code != http.StatusCreated {
			t.Fatalf("Petición %d de 10 debió retornar 201, obtenido %d", i, w.Code)
		}
	}

	// 11ª petición rechazada por rate limit
	req11 := httptest.NewRequest(http.MethodPost, "/api/comment", strings.NewReader(payload))
	req11.Header.Set("Content-Type", "application/json")
	req11.RemoteAddr = "10.20.30.40:9999"
	w11 := httptest.NewRecorder()

	handler.Handler(w11, req11)
	if w11.Code != http.StatusTooManyRequests {
		t.Errorf("11ª petición debió retornar 429 Too Many Requests, obtenido %d", w11.Code)
	}
}

// TestComentarHandler_PanicRecuperado_Retorna500 verifica que un pánico provocado sea recuperado y no exponga trazas.
func TestComentarHandler_PanicRecuperado_Retorna500(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	mock := &mockSanityWriter{
		createCommentFunc: func(ctx context.Context, productID, text string) error {
			panic("simulated fatal panic inside writer")
		},
	}
	handler.SetSanityWriter(mock)

	payload := `{"productId":"p1","text":"Comentario","userId":"usr-1"}`
	req := httptest.NewRequest(http.MethodPost, "/api/comment", strings.NewReader(payload))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusInternalServerError {
		t.Fatalf("Esperado 500 para panic recuperado, obtenido %d", w.Code)
	}

	if strings.Contains(w.Body.String(), "simulated fatal panic") {
		t.Errorf("La respuesta expuso el texto del pánico: %s", w.Body.String())
	}
}

// TestComentarHandler_ProductoNoEncontradoOInvalido_Retorna400 verifica que documentos no-producto o IDs malformados retornen 400 (V-03).
func TestComentarHandler_ProductoNoEncontradoOInvalido_Retorna400(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	mock := &mockSanityWriter{
		createCommentFunc: func(ctx context.Context, productID, text string) error {
			return handlers.ErrProductNotFound
		},
	}
	handler.SetSanityWriter(mock)

	for _, pid := range []string{"global-config", "cat-1", "drafts.prod-1"} {
		payload := `{"productId":"` + pid + `","text":"Comentario válido","userId":"usr-1"}`
		req := httptest.NewRequest(http.MethodPost, "/api/comment", strings.NewReader(payload))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()

		handler.Handler(w, req)

		if w.Code != http.StatusBadRequest {
			t.Errorf("Esperado 400 para productId %q, obtenido %d", pid, w.Code)
		}
	}
}

// TestComentarHandler_BodyExcede8KB_Retorna413 verifica que un cuerpo mayor a 8 KB sea rechazado con HTTP 413 (V-09).
func TestComentarHandler_BodyExcede8KB_Retorna413(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	handler.SetSanityWriter(&mockSanityWriter{})

	oversized := `{"productId":"prod-1","text":"` + strings.Repeat("a", 9000) + `","userId":"usr-1"}`
	req := httptest.NewRequest(http.MethodPost, "/api/comment", strings.NewReader(oversized))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusRequestEntityTooLarge {
		t.Fatalf("Esperado 413 Request Entity Too Large para body > 8 KB, obtenido %d", w.Code)
	}
}

// TestComentarHandler_SinClienteConfigurado_Retorna500 cubre el fallback a sanity.NewClient cuando no hay mock inyectado.
func TestComentarHandler_SinClienteConfigurado_Retorna500(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	handler.SetSanityWriter(nil)
	t.Cleanup(func() { handler.SetSanityWriter(&mockSanityWriter{}) })
	t.Setenv("SANITY_PROJECT_ID", "")
	t.Setenv("NUXT_PUBLIC_SANITY_PROJECT_ID", "")
	t.Setenv("SANITY_WRITE_TOKEN", "")
	t.Setenv("SANITY_REVIEWS_TOKEN", "")

	req := httptest.NewRequest(http.MethodPost, "/api/comment", strings.NewReader(`{"productId":"prod-1","text":"Comentario válido","userId":"usr-1"}`))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusInternalServerError {
		t.Fatalf("Esperado 500 al faltar configuración de Sanity, obtenido %d", w.Code)
	}
	if !strings.Contains(w.Body.String(), "INTERNAL_ERROR") {
		t.Fatalf("Esperado código INTERNAL_ERROR, obtenido %s", w.Body.String())
	}
}

