package media

import (
	"encoding/base64"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func encodeTestToken(filename string) string {
	return base64.RawURLEncoding.EncodeToString([]byte(filename))
}

func TestDecodeAssetToken(t *testing.T) {
	validName := "Tb9Ew8CXIwaY6R1kjMvI0uRR-600x600.jpg"
	decoded, err := DecodeAssetToken(encodeTestToken(validName))
	if err != nil || decoded != validName {
		t.Fatalf("expected %q, got %q (err=%v)", validName, decoded, err)
	}

	invalidCases := []string{
		"",
		"not-base64-@@@",
		encodeTestToken("../secret-600x600.jpg"),
		encodeTestToken("Tb9Ew8CXIwaY6R1kjMvI0uRR-600x600.svg"),
		strings.Repeat("a", maxTokenLen+1),
	}
	for _, tc := range invalidCases {
		if _, err := DecodeAssetToken(tc); err == nil {
			t.Fatalf("expected error for token %q", tc)
		}
	}
}

func TestResolvePreset(t *testing.T) {
	validCases := []struct {
		name              string
		width             int
		height            int
		quality           int
		publicCrossOrigin bool
	}{
		{name: "", width: 600, height: 600, quality: 75, publicCrossOrigin: false},
		{name: "card_sm", width: 360, height: 360, quality: 75, publicCrossOrigin: false},
		{name: "detail_sm", width: 540, height: 540, quality: 78, publicCrossOrigin: false},
		{name: "og", width: 1200, height: 630, quality: 80, publicCrossOrigin: true},
	}

	for _, tc := range validCases {
		p, ok := ResolvePreset(tc.name)
		if !ok || p.Width != tc.width || p.Height != tc.height || p.Quality != tc.quality || p.PublicCrossOrigin != tc.publicCrossOrigin {
			t.Fatalf("preset %q mismatch: got %+v (ok=%v)", tc.name, p, ok)
		}
	}

	if _, ok := ResolvePreset("original"); ok {
		t.Fatal("expected unknown preset to be rejected")
	}

	upstreamCardSm := BuildUpstreamURL("https://cdn.sanity.io", "rbrk7xv9", "production", "abc1234567-600x600.jpg", Presets["card_sm"])
	if !strings.Contains(upstreamCardSm, "w=360&h=360&fit=max&auto=format&q=75") {
		t.Fatalf("unexpected upstream URL for card_sm: %q", upstreamCardSm)
	}
	upstreamDetailSm := BuildUpstreamURL("https://cdn.sanity.io", "rbrk7xv9", "production", "abc1234567-800x800.jpg", Presets["detail_sm"])
	if !strings.Contains(upstreamDetailSm, "w=540&h=540&fit=max&auto=format&q=78") {
		t.Fatalf("unexpected upstream URL for detail_sm: %q", upstreamDetailSm)
	}
}

func TestIsAllowedImageContentType(t *testing.T) {
	for _, ct := range []string{"image/webp", "image/jpeg; charset=utf-8", "image/png", "image/avif", "image/gif"} {
		if !IsAllowedImageContentType(ct) {
			t.Fatalf("expected content type %q to be allowed", ct)
		}
	}
	for _, ct := range []string{"text/html", "image/svg+xml", ""} {
		if IsAllowedImageContentType(ct) {
			t.Fatalf("expected content type %q to be rejected", ct)
		}
	}
}

func TestNewProxyEnvValidation(t *testing.T) {
	t.Setenv("NUXT_PUBLIC_SANITY_PROJECT_ID", "")
	t.Setenv("SANITY_PROJECT_ID", "")
	if _, err := NewProxy(); err == nil {
		t.Fatal("expected error when project ID is missing")
	}

	t.Setenv("SANITY_PROJECT_ID", "rbrk7xv9")
	t.Setenv("NUXT_PUBLIC_SANITY_DATASET", "")
	t.Setenv("SANITY_DATASET", "")
	p, err := NewProxy()
	if err != nil {
		t.Fatalf("expected valid proxy from env, got %v", err)
	}
	if p.projectID != "rbrk7xv9" || p.dataset != "production" {
		t.Fatalf("unexpected proxy config: %+v", p)
	}

	if _, err := NewProxyWithConfig("bad!id", "production", "", nil); err == nil {
		t.Fatal("expected invalid projectID error")
	}
	if _, err := NewProxyWithConfig("rbrk7xv9", "bad dataset", "", nil); err == nil {
		t.Fatal("expected invalid dataset error")
	}
}

func TestServeImageSuccessAndHeaders(t *testing.T) {
	validToken := encodeTestToken("Tb9Ew8CXIwaY6R1kjMvI0uRR-600x600.jpg")
	var receivedPath string
	var receivedQuery string

	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		receivedPath = r.URL.Path
		receivedQuery = r.URL.RawQuery
		w.Header().Set("Content-Type", "image/webp")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("fake-webp-bytes"))
	}))
	defer upstream.Close()

	proxy, err := NewProxyWithConfig("rbrk7xv9", "production", upstream.URL, upstream.Client())
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	req := httptest.NewRequest(http.MethodGet, "/media?t="+validToken+"&p=detail", nil)
	req.Header.Set("Sec-Fetch-Dest", "image")
	req.Header.Set("Sec-Fetch-Site", "same-origin")
	rec := httptest.NewRecorder()
	proxy.ServeImage(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	if rec.Body.String() != "fake-webp-bytes" {
		t.Fatalf("unexpected body: %q", rec.Body.String())
	}
	if receivedPath != "/images/rbrk7xv9/production/Tb9Ew8CXIwaY6R1kjMvI0uRR-600x600.jpg" {
		t.Fatalf("unexpected upstream path: %q", receivedPath)
	}
	if !strings.Contains(receivedQuery, "w=800&h=800&fit=max&auto=format&q=78") {
		t.Fatalf("unexpected upstream query: %q", receivedQuery)
	}
	if rec.Header().Get("Cross-Origin-Resource-Policy") != "same-origin" {
		t.Fatalf("expected CORP same-origin, got %q", rec.Header().Get("Cross-Origin-Resource-Policy"))
	}
	if rec.Header().Get("X-Robots-Tag") != "noindex, noimageindex" {
		t.Fatalf("expected X-Robots-Tag noindex, got %q", rec.Header().Get("X-Robots-Tag"))
	}
	wantCacheControl := "public, max-age=31536000, s-maxage=31536000, immutable"
	if rec.Header().Get("Cache-Control") != wantCacheControl {
		t.Fatalf("expected Cache-Control %q, got %q", wantCacheControl, rec.Header().Get("Cache-Control"))
	}

	// HEAD request writes headers without body
	headReq := httptest.NewRequest(http.MethodHead, "/media?t="+validToken+"&p=og", nil)
	headReq.Header.Set("Sec-Fetch-Dest", "document")
	headReq.Header.Set("Sec-Fetch-Site", "cross-site")
	headRec := httptest.NewRecorder()
	proxy.ServeImage(headRec, headReq)

	if headRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for og HEAD, got %d", headRec.Code)
	}
	if headRec.Body.Len() != 0 {
		t.Fatalf("expected empty body for HEAD, got %d bytes", headRec.Body.Len())
	}
	if headRec.Header().Get("Cross-Origin-Resource-Policy") != "cross-origin" {
		t.Fatalf("expected CORP cross-origin for og, got %q", headRec.Header().Get("Cross-Origin-Resource-Policy"))
	}
}

func TestServeImageSecurityAndErrorCases(t *testing.T) {
	validToken := encodeTestToken("Tb9Ew8CXIwaY6R1kjMvI0uRR-600x600.jpg")
	statusToReturn := http.StatusOK
	contentTypeToReturn := "image/jpeg"

	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Query().Get("redir") == "1" {
			http.Redirect(w, r, "https://evil.example/img.jpg", http.StatusFound)
			return
		}
		w.Header().Set("Content-Type", contentTypeToReturn)
		w.WriteHeader(statusToReturn)
		_, _ = w.Write([]byte("payload"))
	}))
	defer upstream.Close()

	proxy, err := NewProxyWithConfig("rbrk7xv9", "production", upstream.URL, nil)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	// Method not allowed
	postRec := httptest.NewRecorder()
	proxy.ServeImage(postRec, httptest.NewRequest(http.MethodPost, "/media?t="+validToken, nil))
	if postRec.Code != http.StatusMethodNotAllowed {
		t.Fatalf("expected 405, got %d", postRec.Code)
	}

	// Invalid token & invalid preset
	badTokRec := httptest.NewRecorder()
	proxy.ServeImage(badTokRec, httptest.NewRequest(http.MethodGet, "/media?t=bad", nil))
	if badTokRec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", badTokRec.Code)
	}

	badPresetRec := httptest.NewRecorder()
	proxy.ServeImage(badPresetRec, httptest.NewRequest(http.MethodGet, "/media?t="+validToken+"&p=full", nil))
	if badPresetRec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid preset, got %d", badPresetRec.Code)
	}

	// Blocked Sec-Fetch-Dest document / Sec-Fetch-Site cross-site
	docReq := httptest.NewRequest(http.MethodGet, "/media?t="+validToken+"&p=card", nil)
	docReq.Header.Set("Sec-Fetch-Dest", "document")
	docRec := httptest.NewRecorder()
	proxy.ServeImage(docRec, docReq)
	if docRec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for document dest, got %d", docRec.Code)
	}

	crossReq := httptest.NewRequest(http.MethodGet, "/media?t="+validToken+"&p=card", nil)
	crossReq.Header.Set("Sec-Fetch-Site", "cross-site")
	crossRec := httptest.NewRecorder()
	proxy.ServeImage(crossRec, crossReq)
	if crossRec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for cross-site, got %d", crossRec.Code)
	}

	// Upstream 404
	statusToReturn = http.StatusNotFound
	notFoundRec := httptest.NewRecorder()
	proxy.ServeImage(notFoundRec, httptest.NewRequest(http.MethodGet, "/media?t="+validToken, nil))
	if notFoundRec.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d", notFoundRec.Code)
	}

	// Upstream 500
	statusToReturn = http.StatusInternalServerError
	errRec := httptest.NewRecorder()
	proxy.ServeImage(errRec, httptest.NewRequest(http.MethodGet, "/media?t="+validToken, nil))
	if errRec.Code != http.StatusBadGateway {
		t.Fatalf("expected 502, got %d", errRec.Code)
	}

	// Upstream SVG / non-image content-type
	statusToReturn = http.StatusOK
	contentTypeToReturn = "image/svg+xml"
	svgRec := httptest.NewRecorder()
	proxy.ServeImage(svgRec, httptest.NewRequest(http.MethodGet, "/media?t="+validToken, nil))
	if svgRec.Code != http.StatusBadGateway {
		t.Fatalf("expected 502 for svg, got %d", svgRec.Code)
	}

	// Redirect blocker check
	if err := rejectRedirects(nil, nil); err == nil {
		t.Fatal("expected redirect rejection error")
	}
}
