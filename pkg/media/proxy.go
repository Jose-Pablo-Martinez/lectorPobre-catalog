// Package media implementa un proxy HTTP seguro con caché Edge para servir imágenes
// del catálogo sin exponer URLs de Sanity CDN, projectId, dataset ni archivos originales.
// Satisface: RF-01, RF-02, RNF-02 (Caché Edge), RNF-04 (Seguridad / anti-SSRF).
package media

import (
	"encoding/base64"
	"errors"
	"fmt"
	"io"
	"net/http"
	"regexp"
	"strings"
	"time"

	"github.com/tu-org/lectorpobre/pkg/sanity"
)

const (
	defaultCDNBaseURL        = "https://cdn.sanity.io"
	maxImageBytes      int64 = 5 << 20
	maxTokenLen              = 200
	errResourceUnavailable   = "recurso no disponible"
	errInvalidImageRequest   = "solicitud de imagen inválida"
	headerContentType        = "Content-Type"
	headerCORP               = "Cross-Origin-Resource-Policy"
)

var (
	assetFilenameRe = regexp.MustCompile(`^[A-Za-z0-9]{10,80}-\d{1,5}x\d{1,5}\.(?:jpg|jpeg|png|webp|avif|gif)$`)
	projectIDRe     = regexp.MustCompile(`^[a-z0-9]{6,16}$`)
	datasetRe       = regexp.MustCompile(`^[a-z0-9_-]{1,64}$`)
)

// Preset define dimensiones máximas permitidas y política de acceso por uso visual.
type Preset struct {
	Width             int
	Height            int
	Quality           int
	Fit               string
	PublicCrossOrigin bool
}

// Presets agrupa las variantes cerradas permitidas para impedir descargas en alta resolución.
var Presets = map[string]Preset{
	"thumb":     {Width: 160, Height: 160, Quality: 75, Fit: "max", PublicCrossOrigin: false},
	"card_sm":   {Width: 360, Height: 360, Quality: 75, Fit: "max", PublicCrossOrigin: false},
	"card":      {Width: 600, Height: 600, Quality: 75, Fit: "max", PublicCrossOrigin: false},
	"detail_sm": {Width: 540, Height: 540, Quality: 78, Fit: "max", PublicCrossOrigin: false},
	"detail":    {Width: 800, Height: 800, Quality: 78, Fit: "max", PublicCrossOrigin: false},
	"og":        {Width: 1200, Height: 630, Quality: 80, Fit: "crop", PublicCrossOrigin: true},
}

// DecodeAssetToken decodifica un token Base64URL sin padding y valida el nombre de asset.
func DecodeAssetToken(token string) (string, error) {
	trimmed := strings.TrimSpace(token)
	if len(trimmed) == 0 || len(trimmed) > maxTokenLen {
		return "", errors.New("token inválido")
	}

	raw, err := base64.RawURLEncoding.DecodeString(trimmed)
	if err != nil {
		return "", errors.New("token malformado")
	}

	filename := string(raw)
	if !assetFilenameRe.MatchString(filename) {
		return "", errors.New("formato de asset inválido")
	}

	return filename, nil
}

// ResolvePreset resuelve el preset solicitado contra la lista cerrada de variantes.
func ResolvePreset(raw string) (Preset, bool) {
	key := strings.ToLower(strings.TrimSpace(raw))
	if key == "" {
		key = "card"
	}
	preset, ok := Presets[key]
	return preset, ok
}

// IsBlockedBrowserRequest bloquea aperturas directas en pestaña o embeds cross-site cuando
// el preset no es público para meta tags / Open Graph.
func IsBlockedBrowserRequest(r *http.Request, preset Preset) bool {
	if preset.PublicCrossOrigin {
		return false
	}

	dest := strings.ToLower(strings.TrimSpace(r.Header.Get("Sec-Fetch-Dest")))
	switch dest {
	case "document", "iframe", "object", "embed":
		return true
	}

	site := strings.ToLower(strings.TrimSpace(r.Header.Get("Sec-Fetch-Site")))
	return site == "cross-site"
}

// IsAllowedImageContentType valida que la respuesta upstream corresponda a una imagen segura.
func IsAllowedImageContentType(raw string) bool {
	mimeType := strings.TrimSpace(strings.SplitN(raw, ";", 2)[0])
	switch strings.ToLower(mimeType) {
	case "image/webp", "image/avif", "image/jpeg", "image/png", "image/gif":
		return true
	default:
		return false
	}
}

// BuildUpstreamURL construye la URL hacia Sanity CDN aplicando límites cerrados del preset.
func BuildUpstreamURL(baseCDN, projectID, dataset, filename string, preset Preset) string {
	cleanBase := strings.TrimRight(strings.TrimSpace(baseCDN), "/")
	return fmt.Sprintf(
		"%s/images/%s/%s/%s?w=%d&h=%d&fit=%s&auto=format&q=%d",
		cleanBase,
		projectID,
		dataset,
		filename,
		preset.Width,
		preset.Height,
		preset.Fit,
		preset.Quality,
	)
}

func rejectRedirects(_ *http.Request, _ []*http.Request) error {
	return http.ErrUseLastResponse
}

// Proxy gestiona la obtención segura y cacheable de imágenes desde Sanity CDN.
type Proxy struct {
	projectID  string
	dataset    string
	baseCDN    string
	httpClient *http.Client
}

// NewProxy inicializa el proxy leyendo projectId y dataset desde variables de entorno.
func NewProxy() (*Proxy, error) {
	projectID, dataset, err := sanity.ResolveProjectAndDataset()
	if err != nil {
		return nil, err
	}
	return NewProxyWithConfig(projectID, dataset, defaultCDNBaseURL, nil)
}

// NewProxyWithConfig crea una instancia validada de Proxy permitiendo inyección en pruebas.
func NewProxyWithConfig(projectID, dataset, baseCDN string, client *http.Client) (*Proxy, error) {
	cleanProject := strings.TrimSpace(projectID)
	if !projectIDRe.MatchString(cleanProject) {
		return nil, errors.New("projectID inválido")
	}

	cleanDataset := strings.TrimSpace(dataset)
	if !datasetRe.MatchString(cleanDataset) {
		return nil, errors.New("dataset inválido")
	}

	cleanCDN := strings.TrimSpace(baseCDN)
	if cleanCDN == "" {
		cleanCDN = defaultCDNBaseURL
	}

	if client == nil {
		client = &http.Client{
			Timeout:       10 * time.Second,
			CheckRedirect: rejectRedirects,
		}
	}

	return &Proxy{
		projectID:  cleanProject,
		dataset:    cleanDataset,
		baseCDN:    cleanCDN,
		httpClient: client,
	}, nil
}

func parseImageRequest(r *http.Request) (string, Preset, int, string) {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		return "", Preset{}, http.StatusMethodNotAllowed, "método no permitido"
	}

	filename, err := DecodeAssetToken(r.URL.Query().Get("t"))
	if err != nil {
		return "", Preset{}, http.StatusBadRequest, errInvalidImageRequest
	}

	preset, ok := ResolvePreset(r.URL.Query().Get("p"))
	if !ok {
		return "", Preset{}, http.StatusBadRequest, errInvalidImageRequest
	}

	if IsBlockedBrowserRequest(r, preset) {
		return "", Preset{}, http.StatusForbidden, "acceso no permitido"
	}

	return filename, preset, 0, ""
}

func (p *Proxy) fetchUpstreamImage(
	r *http.Request,
	filename string,
	preset Preset,
) (*http.Response, string, int, string) {
	upstreamURL := BuildUpstreamURL(p.baseCDN, p.projectID, p.dataset, filename, preset)
	req, err := http.NewRequestWithContext(r.Context(), http.MethodGet, upstreamURL, nil)
	if err != nil {
		return nil, "", http.StatusBadGateway, errResourceUnavailable
	}
	req.Header.Set("Accept", "image/webp,image/jpeg,image/png,*/*;q=0.8")

	resp, err := p.httpClient.Do(req)
	if err != nil {
		return nil, "", http.StatusBadGateway, errResourceUnavailable
	}

	if resp.StatusCode == http.StatusNotFound {
		resp.Body.Close()
		return nil, "", http.StatusNotFound, "imagen no encontrada"
	}
	if resp.StatusCode != http.StatusOK {
		resp.Body.Close()
		return nil, "", http.StatusBadGateway, errResourceUnavailable
	}

	contentType := strings.TrimSpace(strings.SplitN(resp.Header.Get(headerContentType), ";", 2)[0])
	if !IsAllowedImageContentType(contentType) {
		resp.Body.Close()
		return nil, "", http.StatusBadGateway, "formato de imagen no soportado"
	}

	return resp, contentType, 0, ""
}

// ServeImage procesa solicitudes GET/HEAD para servir imágenes optimizadas sin exponer Sanity.
func (p *Proxy) ServeImage(w http.ResponseWriter, r *http.Request) {
	filename, preset, statusCode, errMsg := parseImageRequest(r)
	if statusCode != 0 {
		http.Error(w, errMsg, statusCode)
		return
	}

	resp, contentType, upstreamCode, upstreamMsg := p.fetchUpstreamImage(r, filename, preset)
	if upstreamCode != 0 {
		http.Error(w, upstreamMsg, upstreamCode)
		return
	}
	defer resp.Body.Close()

	writeImageHeaders(w, contentType, preset)
	w.WriteHeader(http.StatusOK)

	if r.Method == http.MethodGet {
		_, _ = io.Copy(w, io.LimitReader(resp.Body, maxImageBytes))
	}
}

func writeImageHeaders(w http.ResponseWriter, contentType string, preset Preset) {
	w.Header().Set(headerContentType, contentType)
	w.Header().Set("Content-Disposition", "inline")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	// El token ?t= codifica el hash inmutable del asset en Sanity; cualquier cambio genera URL nueva.
	w.Header().Set("Cache-Control", "public, max-age=31536000, s-maxage=31536000, immutable")

	if preset.PublicCrossOrigin {
		w.Header().Set(headerCORP, "cross-origin")
		return
	}

	w.Header().Set(headerCORP, "same-origin")
	w.Header().Set("X-Robots-Tag", "noindex, noimageindex")
}
