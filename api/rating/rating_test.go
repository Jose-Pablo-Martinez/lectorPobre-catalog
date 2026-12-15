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

	handler "github.com/tu-org/lectorpobre/api/rating"
	"github.com/tu-org/lectorpobre/pkg/handlers"
	"github.com/tu-org/lectorpobre/pkg/middleware"
)

type mockRatingWriter struct {
	createRatingFunc func(ctx context.Context, productID string, value int) error
	upsertRatingFunc func(ctx context.Context, p handlers.RatingPayload) error
}

func (m *mockRatingWriter) CreateComment(ctx context.Context, productID, text string) error {
	return nil
}

func (m *mockRatingWriter) CreateRating(ctx context.Context, productID string, value int) error {
	if m.createRatingFunc != nil {
		return m.createRatingFunc(ctx, productID, value)
	}
	return nil
}

func (m *mockRatingWriter) UpsertComment(ctx context.Context, p handlers.CommentPayload) error {
	return nil
}

func (m *mockRatingWriter) UpsertRating(ctx context.Context, p handlers.RatingPayload) error {
	if m.upsertRatingFunc != nil {
		return m.upsertRatingFunc(ctx, p)
	}
	if m.createRatingFunc != nil {
		return m.createRatingFunc(ctx, p.ProductID, p.Value)
	}
	return nil
}

// TestCalificarHandler_ConPreviousValueYUserId_Retorna201 verifica actualización con valor previo, usuario y reviewId opaco (V-01).
func TestCalificarHandler_ConPreviousValueYUserId_Retorna201(t *testing.T) {
	t.Setenv("REVIEW_ID_SECRET", "test-secret-for-rating-handler-v01")
	middleware.DefaultRateLimiter.Reset()
	var captured handlers.RatingPayload
	mock := &mockRatingWriter{
		upsertRatingFunc: func(ctx context.Context, p handlers.RatingPayload) error {
			captured = p
			return nil
		},
	}
	handler.SetSanityWriter(mock)

	payload := `{"productId":"p1","value":5,"previousValue":3,"userId":"usr-99"}`
	req := httptest.NewRequest(http.MethodPost, "/api/rating", strings.NewReader(payload))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("Esperado 201 Created, obtenido %d", w.Code)
	}
	if captured.Value != 5 || captured.PreviousValue != 3 || captured.UserID != "usr-99" {
		t.Errorf("Payload capturado incorrecto: %+v", captured)
	}
	if !strings.Contains(w.Body.String(), `"reviewId":"calificacion-p1-`) || strings.Contains(w.Body.String(), "usr-99") {
		t.Errorf("Respuesta debe incluir reviewId opaco sin exponer usr-99: %s", w.Body.String())
	}
}

// TestCalificarHandler_PreviousValueInvalido_Retorna400 verifica que valor previo fuera de rango retorne 400.
func TestCalificarHandler_PreviousValueInvalido_Retorna400(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	handler.SetSanityWriter(&mockRatingWriter{})

	payload := `{"productId":"p1","value":5,"previousValue":8,"userId":"usr-1"}`
	req := httptest.NewRequest(http.MethodPost, "/api/rating", strings.NewReader(payload))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("Esperado 400 Bad Request para previousValue = 8, obtenido %d", w.Code)
	}
}

// UT-GO-15: TestCalificarHandler_Valor5_Retorna201 verifica el registro exitoso de una calificación de 5 estrellas.
// Satisface: RF-06, VyV §3.2.
func TestCalificarHandler_Valor5_Retorna201(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	var capturedProductID string
	var capturedValue int

	mock := &mockRatingWriter{
		createRatingFunc: func(ctx context.Context, productID string, value int) error {
			capturedProductID = productID
			capturedValue = value
			return nil
		},
	}
	handler.SetSanityWriter(mock)

	payload := `{"productId":"prod-xyz","value":5,"userId":"usr-1"}`
	req := httptest.NewRequest(http.MethodPost, "/api/rating", strings.NewReader(payload))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("Esperado status 201 Created, obtenido %d. Body: %s", w.Code, w.Body.String())
	}

	var resp handlers.ApiResponse
	_ = json.Unmarshal(w.Body.Bytes(), &resp)
	if !resp.Ok {
		t.Errorf("Se esperaba resp.Ok == true")
	}

	if capturedProductID != "prod-xyz" || capturedValue != 5 {
		t.Errorf("Valores recibidos no coinciden: pid=%s valor=%d", capturedProductID, capturedValue)
	}
}

// UT-GO-16: TestCalificarHandler_ValorFueraRango_Retorna400 verifica que un valor fuera de rango (ej. 7) o sin userId retorne HTTP 400.
// Satisface: RF-06, VyV §3.2.
func TestCalificarHandler_ValorFueraRango_Retorna400(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	handler.SetSanityWriter(&mockRatingWriter{})

	payload := `{"productId":"prod-xyz","value":7,"userId":"usr-1"}`
	req := httptest.NewRequest(http.MethodPost, "/api/rating", strings.NewReader(payload))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("Esperado 400 Bad Request para valor = 7, obtenido %d", w.Code)
	}

	// Probar también valor 0 (frontera inferior) y ausencia de userId
	for _, badPayload := range []string{
		`{"productId":"prod-xyz","value":0,"userId":"usr-1"}`,
		`{"productId":"prod-xyz","value":5}`,
	} {
		reqZero := httptest.NewRequest(http.MethodPost, "/api/rating", strings.NewReader(badPayload))
		reqZero.Header.Set("Content-Type", "application/json")
		wZero := httptest.NewRecorder()

		handler.Handler(wZero, reqZero)
		if wZero.Code != http.StatusBadRequest {
			t.Errorf("Esperado 400 Bad Request para payload %s, obtenido %d", badPayload, wZero.Code)
		}
	}
}

// TestCalificarHandler_CamposEspanol_Retorna201 verifica soporte para payload en español (productoId, valor, usuarioId).
func TestCalificarHandler_CamposEspanol_Retorna201(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	mock := &mockRatingWriter{}
	handler.SetSanityWriter(mock)

	payload := `{"productoId":"prod-abc","valor":4,"usuarioId":"usr-1"}`
	req := httptest.NewRequest(http.MethodPost, "/api/calificar", strings.NewReader(payload))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("Esperado 201 Created para payload en español, obtenido %d", w.Code)
	}
}

// TestCalificarHandler_MetodoGET_Retorna405 verifica que GET retorne HTTP 405.
func TestCalificarHandler_MetodoGET_Retorna405(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/rating", nil)
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusMethodNotAllowed {
		t.Fatalf("Esperado 405 Method Not Allowed para GET, obtenido %d", w.Code)
	}
}

// TestCalificarHandler_SinContentType_Retorna400 verifica que falte Content-Type retorne 400.
func TestCalificarHandler_SinContentType_Retorna400(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	payload := `{"productId":"prod-xyz","value":5}`
	req := httptest.NewRequest(http.MethodPost, "/api/rating", strings.NewReader(payload))
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("Esperado 400 cuando falta Content-Type, obtenido %d", w.Code)
	}
}

// TestCalificarHandler_PayloadMalformado_Retorna400 verifica que JSON roto retorne 400.
func TestCalificarHandler_PayloadMalformado_Retorna400(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	req := httptest.NewRequest(http.MethodPost, "/api/rating", strings.NewReader(`{invalido`))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("Esperado 400 para JSON malformado, obtenido %d", w.Code)
	}
}

// TestCalificarHandler_CORSRechazado_Retorna403 verifica que orígenes no autorizados retornen 403.
func TestCalificarHandler_CORSRechazado_Retorna403(t *testing.T) {
	os.Setenv("ALLOWED_ORIGIN", "https://lectorpobre.vercel.app")
	defer os.Unsetenv("ALLOWED_ORIGIN")

	req := httptest.NewRequest(http.MethodPost, "/api/rating", strings.NewReader(`{}`))
	req.Header.Set("Origin", "https://sitio-no-autorizado.com")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusForbidden {
		t.Fatalf("Esperado 403 para origen no permitido, obtenido %d", w.Code)
	}
}

// TestCalificarHandler_RateLimitExcedido_Retorna429 verifica que la 11ª petición retorne 429.
func TestCalificarHandler_RateLimitExcedido_Retorna429(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	handler.SetSanityWriter(&mockRatingWriter{})
	payload := `{"productId":"p1","value":5,"userId":"usr-1"}`

	for i := 1; i <= 10; i++ {
		req := httptest.NewRequest(http.MethodPost, "/api/rating", strings.NewReader(payload))
		req.Header.Set("Content-Type", "application/json")
		req.RemoteAddr = "10.0.0.99:1234"
		w := httptest.NewRecorder()
		handler.Handler(w, req)
		if w.Code != http.StatusCreated {
			t.Fatalf("Petición %d debió retornar 201, obtenido %d", i, w.Code)
		}
	}

	req11 := httptest.NewRequest(http.MethodPost, "/api/rating", strings.NewReader(payload))
	req11.Header.Set("Content-Type", "application/json")
	req11.RemoteAddr = "10.0.0.99:1234"
	w11 := httptest.NewRecorder()
	handler.Handler(w11, req11)

	if w11.Code != http.StatusTooManyRequests {
		t.Errorf("11ª petición debió retornar 429 Too Many Requests, obtenido %d", w11.Code)
	}
}

// TestCalificarHandler_SanityError_Retorna500 verifica que ante fallo de Sanity se responda 500 genérico.
func TestCalificarHandler_SanityError_Retorna500(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	mock := &mockRatingWriter{
		createRatingFunc: func(ctx context.Context, productID string, value int) error {
			return errors.New("network failure to sanity")
		},
	}
	handler.SetSanityWriter(mock)

	payload := `{"productId":"p1","value":5,"userId":"usr-1"}`
	req := httptest.NewRequest(http.MethodPost, "/api/rating", strings.NewReader(payload))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusInternalServerError {
		t.Fatalf("Esperado 500 para error de Sanity, obtenido %d", w.Code)
	}
}

// TestCalificarHandler_PanicRecuperado_Retorna500 verifica recuperación ante panic.
func TestCalificarHandler_PanicRecuperado_Retorna500(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	mock := &mockRatingWriter{
		createRatingFunc: func(ctx context.Context, productID string, value int) error {
			panic("panic in rating writer")
		},
	}
	handler.SetSanityWriter(mock)

	payload := `{"productId":"p1","value":5,"userId":"usr-1"}`
	req := httptest.NewRequest(http.MethodPost, "/api/rating", strings.NewReader(payload))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler.Handler(w, req)

	if w.Code != http.StatusInternalServerError {
		t.Fatalf("Esperado 500 para panic, obtenido %d", w.Code)
	}
}

// TestCalificarHandler_ProductoNoEncontradoOInvalido_Retorna400 verifica que documentos no-producto o IDs malformados retornen 400 (V-03).
func TestCalificarHandler_ProductoNoEncontradoOInvalido_Retorna400(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	mock := &mockRatingWriter{
		createRatingFunc: func(ctx context.Context, productID string, value int) error {
			return handlers.ErrProductNotFound
		},
	}
	handler.SetSanityWriter(mock)

	for _, pid := range []string{"global-config", "cat-1", "drafts.prod-1"} {
		payload := `{"productId":"` + pid + `","value":5,"userId":"usr-1"}`
		req := httptest.NewRequest(http.MethodPost, "/api/rating", strings.NewReader(payload))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()

		handler.Handler(w, req)

		if w.Code != http.StatusBadRequest {
			t.Errorf("Esperado 400 para productId %q, obtenido %d", pid, w.Code)
		}
	}
}

// TestCalificarHandler_SinClienteConfigurado_Retorna500 cubre el fallback a sanity.NewClient cuando no hay mock inyectado.
func TestCalificarHandler_SinClienteConfigurado_Retorna500(t *testing.T) {
	middleware.DefaultRateLimiter.Reset()
	handler.SetSanityWriter(nil)
	t.Cleanup(func() { handler.SetSanityWriter(&mockRatingWriter{}) })
	t.Setenv("SANITY_PROJECT_ID", "")
	t.Setenv("NUXT_PUBLIC_SANITY_PROJECT_ID", "")
	t.Setenv("SANITY_WRITE_TOKEN", "")
	t.Setenv("SANITY_REVIEWS_TOKEN", "")

	req := httptest.NewRequest(http.MethodPost, "/api/rating", strings.NewReader(`{"productId":"prod-1","value":5,"userId":"usr-1"}`))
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

