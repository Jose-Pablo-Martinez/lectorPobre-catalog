package handler

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/tu-org/lectorpobre/pkg/middleware"
)

type mockMediaServer struct {
	called bool
	panic  bool
}

func (m *mockMediaServer) ServeImage(w http.ResponseWriter, _ *http.Request) {
	if m.panic {
		panic("boom")
	}
	m.called = true
	w.WriteHeader(http.StatusOK)
}

func TestMediaHandlerSuccessRateLimitAndPanicRecovery(t *testing.T) {
	SetMediaRateLimiter(middleware.NewRateLimiterWithOptions(2, time.Minute))
	defer SetMediaRateLimiter(middleware.NewRateLimiterWithOptions(180, time.Minute))

	mock := &mockMediaServer{}
	SetMediaProxy(mock)
	defer SetMediaProxy(nil)

	req1 := httptest.NewRequest(http.MethodGet, "/media?t=abc", nil)
	req1.Header.Set("X-Vercel-Forwarded-For", "203.0.113.10")
	rec1 := httptest.NewRecorder()
	Handler(rec1, req1)

	if rec1.Code != http.StatusOK || !mock.called {
		t.Fatalf("expected 200 and mock called, got code=%d called=%v", rec1.Code, mock.called)
	}

	// Segunda llamada dentro del límite, con panic recuperado
	mock.panic = true
	req2 := httptest.NewRequest(http.MethodGet, "/media?t=abc", nil)
	req2.Header.Set("X-Vercel-Forwarded-For", "203.0.113.10")
	rec2 := httptest.NewRecorder()
	Handler(rec2, req2)
	if rec2.Code != http.StatusInternalServerError {
		t.Fatalf("expected 500 after panic recovery, got %d", rec2.Code)
	}

	// Tercera llamada supera el rate limit (2 req/min)
	mock.panic = false
	req3 := httptest.NewRequest(http.MethodGet, "/media?t=abc", nil)
	req3.Header.Set("X-Vercel-Forwarded-For", "203.0.113.10")
	rec3 := httptest.NewRecorder()
	Handler(rec3, req3)
	if rec3.Code != http.StatusTooManyRequests {
		t.Fatalf("expected 429, got %d", rec3.Code)
	}
}

func TestMediaHandlerInitError(t *testing.T) {
	SetMediaRateLimiter(middleware.NewRateLimiterWithOptions(10, time.Minute))
	defer SetMediaRateLimiter(middleware.NewRateLimiterWithOptions(180, time.Minute))
	SetMediaProxy(nil)
	defer SetMediaProxy(nil)

	t.Setenv("NUXT_PUBLIC_SANITY_PROJECT_ID", "")
	t.Setenv("SANITY_PROJECT_ID", "")

	req := httptest.NewRequest(http.MethodGet, "/media?t=abc", nil)
	req.Header.Set("X-Vercel-Forwarded-For", "203.0.113.20")
	rec := httptest.NewRecorder()
	Handler(rec, req)

	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("expected 500 on missing env config, got %d", rec.Code)
	}
}
