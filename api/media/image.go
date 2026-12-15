// Package handler implementa la función serverless de proxy para imágenes del catálogo.
// Satisface: RF-01, RF-02, RNF-02 (Caché Edge), RNF-04 (Aislamiento y límite de tasa).
package handler

import (
	"log"
	"net/http"
	"sync"
	"time"

	"github.com/tu-org/lectorpobre/pkg/media"
	"github.com/tu-org/lectorpobre/pkg/middleware"
)

// MediaServer define el contrato mínimo del proxy de imágenes para permitir mocks en tests.
type MediaServer interface {
	ServeImage(w http.ResponseWriter, r *http.Request)
}

const errInternalServer = "error interno del servidor"

var (
	proxyMu          sync.Mutex
	defaultProxy     MediaServer
	rateLimiterMu    sync.RWMutex
	mediaRateLimiter = middleware.NewRateLimiterWithOptions(180, time.Minute)
)

// SetMediaProxy permite inyectar un proxy mock en pruebas unitarias.
func SetMediaProxy(p MediaServer) {
	proxyMu.Lock()
	defer proxyMu.Unlock()
	defaultProxy = p
}

// SetMediaRateLimiter permite inyectar un limitador específico en pruebas unitarias.
func SetMediaRateLimiter(rl *middleware.RateLimiter) {
	if rl == nil {
		return
	}
	rateLimiterMu.Lock()
	defer rateLimiterMu.Unlock()
	mediaRateLimiter = rl
}

func getMediaRateLimiter() *middleware.RateLimiter {
	rateLimiterMu.RLock()
	defer rateLimiterMu.RUnlock()
	return mediaRateLimiter
}

func getMediaProxy() (MediaServer, error) {
	proxyMu.Lock()
	defer proxyMu.Unlock()
	if defaultProxy != nil {
		return defaultProxy, nil
	}
	p, err := media.NewProxy()
	if err != nil {
		return nil, err
	}
	defaultProxy = p
	return defaultProxy, nil
}

// Handler atiende /api/media/image (reescrito desde /media) con rate limit, guard de panic y caché Edge.
func Handler(w http.ResponseWriter, r *http.Request) {
	defer func() {
		if rec := recover(); rec != nil {
			log.Printf("[PANIC RECOVERED] MediaHandler: %v", rec)
			http.Error(w, errInternalServer, http.StatusInternalServerError)
		}
	}()

	if !getMediaRateLimiter().AllowActionRequest(r, "media") {
		http.Error(w, "demasiadas solicitudes", http.StatusTooManyRequests)
		return
	}

	proxy, err := getMediaProxy()
	if err != nil {
		log.Printf("[ERROR] MediaHandler: error al inicializar proxy: %v", err)
		http.Error(w, errInternalServer, http.StatusInternalServerError)
		return
	}

	proxy.ServeImage(w, r)
}
