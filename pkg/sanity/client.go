// Package sanity implementa el cliente de escritura y consulta de Sanity.io para las funciones Go de LectorPobre.
// El token de escritura se lee exclusivamente de la variable de entorno SANITY_WRITE_TOKEN.
// NUNCA exponer este token en logs, respuestas HTTP ni código fuente (RNF-04, §8).
// Satisface: RF-06 (Calificaciones), RF-07 (Comentarios con pre-moderación), RF-18 (Búsqueda parametrizada), RNF-04 (Aislamiento de secretos).
package sanity

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/tu-org/lectorpobre/pkg/handlers"
)

const (
	contentTypeJSON     = "application/json"
	headerContentType   = "Content-Type"
	headerAuthorization = "Authorization"
	authBearerPrefix    = "Bearer "
)

// Writer define la interfaz para todas las operaciones de escritura en Sanity utilizadas por los handlers de LectorPobre.
// El uso de una interfaz permite a los tests unitarios (UT-GO-11 a UT-GO-18) inyectar un mock
// sin tocar la API real de Sanity, manteniendo los tests rápidos y aislados (principio FIRST).
// Probado por: IT-01 a IT-07 contra el dataset real de staging de Sanity (VyV_LectorPobre.md §4.1).
type Writer interface {
	// CreateComment escribe un nuevo documento de comentario en estado "pendiente" en Sanity.
	// Satisface: RF-07 (Comentarios con moderación previa).
	CreateComment(ctx context.Context, productID, text string) error

	// CreateRating escribe un nuevo documento de calificación en Sanity.
	// Satisface: RF-06 (Calificaciones, rango 1-5).
	CreateRating(ctx context.Context, productID string, value int) error
}

// ReviewWriter extiende Writer para soportar actualización determinista por usuario (upsert)
// y asociación de calificación por estrellas dentro del documento de comentario.
type ReviewWriter interface {
	Writer
	UpsertComment(ctx context.Context, p handlers.CommentPayload) error
	UpsertRating(ctx context.Context, p handlers.RatingPayload) error
}

// Searcher define la interfaz para la consulta parametrizada de productos en Sanity (§9.11, RF-18).
type Searcher interface {
	// SearchProducts ejecuta una consulta GROQ tipada y parametrizada para evitar inyecciones.
	SearchProducts(ctx context.Context, query string) ([]map[string]interface{}, error)
}

// Client es la implementación de producción que invoca las APIs Mutations y Query de Sanity.
type Client struct {
	projectID  string
	dataset    string
	token      string
	httpClient *http.Client
	baseURL    string // Opcional, usado en pruebas con httptest.Server
}

// ResolveProjectAndDataset resuelve projectID y dataset de Sanity desde variables de entorno.
func ResolveProjectAndDataset() (string, string, error) {
	projectID := strings.Trim(strings.TrimSpace(os.Getenv("NUXT_PUBLIC_SANITY_PROJECT_ID")), `"'`)
	if projectID == "" {
		projectID = strings.Trim(strings.TrimSpace(os.Getenv("SANITY_PROJECT_ID")), `"'`)
	}
	if projectID == "" {
		return "", "", errors.New("NUXT_PUBLIC_SANITY_PROJECT_ID o SANITY_PROJECT_ID es requerido")
	}

	dataset := strings.Trim(strings.TrimSpace(os.Getenv("NUXT_PUBLIC_SANITY_DATASET")), `"'`)
	if dataset == "" {
		dataset = strings.Trim(strings.TrimSpace(os.Getenv("SANITY_DATASET")), `"'`)
	}
	if dataset == "" {
		dataset = "production"
	}

	return projectID, dataset, nil
}

// NewClient crea una nueva instancia autenticada de Client leyendo credenciales desde las variables de entorno.
// Prioriza SANITY_REVIEWS_TOKEN (token acotado para reseñas/calificaciones — V-10) con fallback a SANITY_WRITE_TOKEN.
func NewClient() (*Client, error) {
	token := strings.Trim(strings.TrimSpace(os.Getenv("SANITY_REVIEWS_TOKEN")), `"'`)
	if token == "" {
		token = strings.Trim(strings.TrimSpace(os.Getenv("SANITY_WRITE_TOKEN")), `"'`)
	}
	if token == "" {
		return nil, errors.New("SANITY_REVIEWS_TOKEN o SANITY_WRITE_TOKEN es requerido en las variables de entorno")
	}

	projectID, dataset, err := ResolveProjectAndDataset()
	if err != nil {
		return nil, err
	}

	return &Client{
		projectID:  projectID,
		dataset:    dataset,
		token:      token,
		httpClient: &http.Client{Timeout: 10 * time.Second},
	}, nil
}

// NewPublicClient crea una instancia de Client sin token de autorización para consultas de solo lectura
// sobre el dataset público (como /api/search — V-10).
func NewPublicClient() (*Client, error) {
	projectID, dataset, err := ResolveProjectAndDataset()
	if err != nil {
		return nil, err
	}

	return &Client{
		projectID:  projectID,
		dataset:    dataset,
		httpClient: &http.Client{Timeout: 10 * time.Second},
	}, nil
}

// NewClientWithOptions crea un cliente con configuración explícita (útil para inyección en pruebas).
func NewClientWithOptions(projectID, dataset, token string, httpClient *http.Client, baseURL string) *Client {
	if httpClient == nil {
		httpClient = &http.Client{Timeout: 10 * time.Second}
	}
	if dataset == "" {
		dataset = "production"
	}
	return &Client{
		projectID:  projectID,
		dataset:    dataset,
		token:      token,
		httpClient: httpClient,
		baseURL:    baseURL,
	}
}

func (c *Client) getEndpointURL(operation string) string {
	base := fmt.Sprintf("https://%s.api.sanity.io", c.projectID)
	if c.baseURL != "" {
		base = strings.TrimRight(c.baseURL, "/")
	}
	return fmt.Sprintf("%s/v2024-01-01/data/%s/%s", base, operation, c.dataset)
}

func (c *Client) getMutationURL() string {
	return c.getEndpointURL("mutate")
}

func (c *Client) getQueryURL() string {
	return c.getEndpointURL("query")
}

func sanitizeIDSegment(raw string) string {
	var b strings.Builder
	for _, r := range strings.TrimSpace(raw) {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') || r == '_' || r == '-' {
			b.WriteRune(r)
		} else {
			b.WriteByte('-')
		}
	}
	return strings.Trim(b.String(), "-")
}

func opaqueUserKey(userID string) (string, error) {
	secret := strings.Trim(strings.TrimSpace(os.Getenv("REVIEW_ID_SECRET")), `"'`)
	if secret == "" {
		return "", errors.New("REVIEW_ID_SECRET es requerido en las variables de entorno")
	}
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(strings.TrimSpace(userID)))
	return hex.EncodeToString(mac.Sum(nil))[:32], nil
}

func buildDeterministicID(prefix, productID, opaqueKey string) string {
	return fmt.Sprintf("%s-%s-%s", prefix, sanitizeIDSegment(productID), opaqueKey)
}

// BuildReviewDocumentID deriva un identificador determinista opaco mediante HMAC-SHA256
// para evitar exponer el userId del navegador en Sanity y en el HTML público (V-01).
func BuildReviewDocumentID(prefix, productID, userID string) (string, error) {
	opaqueKey, err := opaqueUserKey(userID)
	if err != nil {
		return "", err
	}
	return buildDeterministicID(prefix, productID, opaqueKey), nil
}

type existingCommentInfo struct {
	ID     string `json:"_id"`
	Texto  string `json:"texto"`
	Estado string `json:"estado"`
}

type existingRatingInfo struct {
	ID    string `json:"_id"`
	Valor int    `json:"valor"`
}

// postJSON ejecuta una solicitud HTTP POST con cuerpo JSON y encabezados de autenticación hacia Sanity.
// Si out no es nil, decodifica el cuerpo de la respuesta en la estructura proporcionada.
func (c *Client) postJSON(ctx context.Context, endpointURL string, payload, out interface{}) error {
	return c.postJSONWithAuth(ctx, endpointURL, payload, out, true)
}

func (c *Client) postJSONWithAuth(ctx context.Context, endpointURL string, payload, out interface{}, includeAuth bool) error {
	body, err := json.Marshal(payload)
	if err != nil {
		return fmt.Errorf("error al serializar payload para Sanity: %w", err)
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpointURL, bytes.NewReader(body))
	if err != nil {
		return fmt.Errorf("error al construir solicitud HTTP para Sanity: %w", err)
	}

	req.Header.Set(headerContentType, contentTypeJSON)
	if includeAuth && c.token != "" {
		req.Header.Set(headerAuthorization, authBearerPrefix+c.token)
	}

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return fmt.Errorf("error de red al contactar Sanity: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return fmt.Errorf("Sanity API retornó status %d", resp.StatusCode)
	}

	if out != nil {
		if err := json.NewDecoder(resp.Body).Decode(out); err != nil {
			return fmt.Errorf("error al decodificar respuesta de Sanity: %w", err)
		}
	}

	return nil
}

func (c *Client) queryByID(ctx context.Context, query, id string, out interface{}) error {
	payload := map[string]interface{}{
		"query":  query,
		"params": map[string]interface{}{"id": id},
	}
	return c.postJSON(ctx, c.getQueryURL(), payload, out)
}

func (c *Client) assertActiveProduct(ctx context.Context, id string) error {
	var resp struct {
		Result *string `json:"result"`
	}
	const q = `*[_type == "producto" && _id == $id && activo == true][0]._id`
	if err := c.queryByID(ctx, q, strings.TrimSpace(id), &resp); err != nil {
		return fmt.Errorf("error al verificar producto activo: %w", err)
	}
	if resp.Result == nil || *resp.Result == "" {
		return handlers.ErrProductNotFound
	}
	return nil
}

func (c *Client) getExistingComment(ctx context.Context, id string) (*existingCommentInfo, error) {
	var response struct {
		Result *existingCommentInfo `json:"result"`
	}
	if err := c.queryByID(ctx, `*[_id == $id][0]{ _id, texto, estado }`, id, &response); err != nil {
		return nil, fmt.Errorf("error al consultar comentario existente: %w", err)
	}
	return response.Result, nil
}

func (c *Client) getExistingRating(ctx context.Context, id string) (*existingRatingInfo, error) {
	var response struct {
		Result *existingRatingInfo `json:"result"`
	}
	const q = `*[_id == $id && _type == "calificacion"][0]{ _id, valor }`
	if err := c.queryByID(ctx, q, id, &response); err != nil {
		return nil, fmt.Errorf("error al consultar calificación existente: %w", err)
	}
	return response.Result, nil
}

func (c *Client) prepareReviewTarget(ctx context.Context, rawUserID, productID string) (string, error) {
	userID := strings.TrimSpace(rawUserID)
	if userID == "" {
		return "", handlers.ErrUserIDRequired
	}
	opaqueKey, err := opaqueUserKey(userID)
	if err != nil {
		return "", err
	}
	if err := c.assertActiveProduct(ctx, productID); err != nil {
		return "", err
	}
	return opaqueKey, nil
}

// UpsertComment crea o actualiza el comentario de un usuario para un producto.
// Satisface: RF-07 (Comentarios con pre-moderación).
// Regla de moderación:
// - Si el comentario ya existía y el texto no fue modificado (solo cambiaron las estrellas),
//   se conserva el estado de moderación previo (ej. "aprobado") y se actualiza únicamente "calificacion".
// - Si el comentario es nuevo o el texto fue modificado, pasa al estado "pendiente" para moderación manual.
func (c *Client) UpsertComment(ctx context.Context, p handlers.CommentPayload) error {
	opaqueKey, err := c.prepareReviewTarget(ctx, p.UserID, p.ProductID)
	if err != nil {
		return err
	}

	docID := buildDeterministicID("comentario", p.ProductID, opaqueKey)
	existing, err := c.getExistingComment(ctx, docID)
	if err != nil {
		return err
	}
	if existing != nil && strings.TrimSpace(existing.Texto) == strings.TrimSpace(p.Text) {
		// El texto no cambió: solo se actualiza la calificación conservando el estado de moderación (ej. aprobado)
		if p.Rating >= 1 && p.Rating <= 5 {
			payload := map[string]interface{}{
				"mutations": []map[string]interface{}{
					{
						"patch": map[string]interface{}{
							"id":  docID,
							"set": map[string]interface{}{"calificacion": p.Rating},
						},
					},
				},
			}
			return c.executeMutation(ctx, payload)
		}
		return nil
	}

	doc := map[string]interface{}{
		"_id":           docID,
		"_type":         "comentario",
		"texto":         p.Text,
		"usuarioId":     opaqueKey,
		"producto":      map[string]string{"_type": "reference", "_ref": p.ProductID},
		"estado":        "pendiente",
		"fechaCreacion": time.Now().UTC().Format(time.RFC3339),
	}
	if p.Rating >= 1 && p.Rating <= 5 {
		doc["calificacion"] = p.Rating
	}

	return c.executeMutation(ctx, map[string]interface{}{
		"mutations": []map[string]interface{}{
			{"createOrReplace": doc},
		},
	})
}

// CreateComment implementa Writer.CreateComment.
// Crea un documento de tipo "comentario" con estado "pendiente" para moderación manual (§4, RF-07).
func (c *Client) CreateComment(ctx context.Context, productID, text string) error {
	return c.UpsertComment(ctx, handlers.CommentPayload{
		ProductID: productID,
		Text:      text,
	})
}

func buildRatingCounterPatch(productID string, value, previousValue int) map[string]interface{} {
	setIfMissing := map[string]interface{}{
		"ratingSum":    0,
		"ratingCount":  0,
		"rating1Count": 0,
		"rating2Count": 0,
		"rating3Count": 0,
		"rating4Count": 0,
		"rating5Count": 0,
	}

	if previousValue >= 1 && previousValue <= 5 {
		if previousValue == value {
			return nil
		}
		return map[string]interface{}{
			"id":           productID,
			"setIfMissing": setIfMissing,
			"inc": map[string]interface{}{
				"ratingSum": value - previousValue,
				fmt.Sprintf("rating%dCount", previousValue): -1,
				fmt.Sprintf("rating%dCount", value):         1,
			},
		}
	}

	return map[string]interface{}{
		"id":           productID,
		"setIfMissing": setIfMissing,
		"inc": map[string]interface{}{
			"ratingSum":                         value,
			"ratingCount":                       1,
			fmt.Sprintf("rating%dCount", value): 1,
		},
	}
}

// UpsertRating crea o reemplaza la calificación de un usuario y actualiza atómicamente los contadores del producto.
// El valor previo se consulta en el servidor como única fuente de verdad (V-02).
func (c *Client) UpsertRating(ctx context.Context, p handlers.RatingPayload) error {
	opaqueKey, err := c.prepareReviewTarget(ctx, p.UserID, p.ProductID)
	if err != nil {
		return err
	}

	docID := buildDeterministicID("calificacion", p.ProductID, opaqueKey)
	prev := 0
	if existing, err := c.getExistingRating(ctx, docID); err != nil {
		return err
	} else if existing != nil {
		prev = existing.Valor
	}

	doc := map[string]interface{}{
		"_id":           docID,
		"_type":         "calificacion",
		"valor":         p.Value,
		"usuarioId":     opaqueKey,
		"producto":      map[string]string{"_type": "reference", "_ref": p.ProductID},
		"fechaCreacion": time.Now().UTC().Format(time.RFC3339),
	}

	mutations := []map[string]interface{}{
		{"createOrReplace": doc},
	}
	if patch := buildRatingCounterPatch(p.ProductID, p.Value, prev); patch != nil {
		mutations = append(mutations, map[string]interface{}{"patch": patch})
	}

	return c.executeMutation(ctx, map[string]interface{}{"mutations": mutations})
}

// CreateRating implementa Writer.CreateRating.
// Crea un documento de tipo "calificacion" con el valor numérico especificado [1, 5] (RF-06).
func (c *Client) CreateRating(ctx context.Context, productID string, value int) error {
	return c.UpsertRating(ctx, handlers.RatingPayload{
		ProductID: productID,
		Value:     value,
	})
}

// DispatchComment enruta la escritura de un comentario hacia ReviewWriter (si soporta upsert/calificación) o Writer.
func DispatchComment(ctx context.Context, w Writer, p handlers.CommentPayload) error {
	if rw, ok := w.(ReviewWriter); ok && (p.Rating > 0 || strings.TrimSpace(p.UserID) != "") {
		return rw.UpsertComment(ctx, p)
	}
	return w.CreateComment(ctx, p.ProductID, p.Text)
}

// DispatchRating enruta la escritura de una calificación hacia ReviewWriter (si soporta upsert) o Writer.
func DispatchRating(ctx context.Context, w Writer, p handlers.RatingPayload) error {
	if rw, ok := w.(ReviewWriter); ok && (p.PreviousValue > 0 || strings.TrimSpace(p.UserID) != "") {
		return rw.UpsertRating(ctx, p)
	}
	return w.CreateRating(ctx, p.ProductID, p.Value)
}

// SearchProducts implementa Searcher.SearchProducts.
// Ejecuta una consulta GROQ utilizando parámetros tipados (params) para mitigar inyecciones (§9.11, RF-18).
func (c *Client) SearchProducts(ctx context.Context, query string) ([]map[string]interface{}, error) {
	payload := map[string]interface{}{
		"query": `*[_type == "producto" && activo == true && (nombre match $term || descripcion match $term)] { _id, nombre, "slug": slug.current, precio, stock }`,
		"params": map[string]interface{}{
			"term": query + "*",
		},
	}

	var response struct {
		Result []map[string]interface{} `json:"result"`
	}
	// La búsqueda de catálogo consulta únicamente documentos públicos publicados y no debe enviar token (V-10).
	if err := c.postJSONWithAuth(ctx, c.getQueryURL(), payload, &response, false); err != nil {
		return nil, fmt.Errorf("error al consultar Sanity: %w", err)
	}

	if response.Result == nil {
		return []map[string]interface{}{}, nil
	}
	return response.Result, nil
}

func (c *Client) executeMutation(ctx context.Context, payload map[string]interface{}) error {
	return c.postJSON(ctx, c.getMutationURL(), payload, nil)
}

// CrearComentario es una función de conveniencia que instancia el cliente y crea el comentario.
func CrearComentario(ctx context.Context, payload handlers.CommentPayload) error {
	client, err := NewClient()
	if err != nil {
		return err
	}
	return DispatchComment(ctx, client, payload)
}

// BuscarProductos es una función helper de conveniencia para consultar productos sin requerir token de escritura (V-10).
func BuscarProductos(ctx context.Context, query string) ([]map[string]interface{}, error) {
	client, err := NewPublicClient()
	if err != nil {
		return nil, err
	}
	return client.SearchProducts(ctx, query)
}
