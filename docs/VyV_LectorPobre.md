# Plan de Verificación y Validación (V&V) — LectorPobre

> **Versión:** 1.8 (alineado con `ERS v1.5`, `v1.9.7` Responsividad multi-viewport: móvil horizontal `844×390`, tableta `768×1024` en flujo móvil y escritorio exclusivo `>= 1024×540 px`, sobre `v1.9.6` Rendimiento móvil P0 y Hardening integral de Pruebas + OWASP Fases 1–5; suite Go `api/*` y `pkg/*` incl. `-race` en CI, proxy `/media` e integración HTTP `api/integration_http_test.go`, Vitest + `@vitest/coverage-v8` + fixtures centralizados, Playwright 4 viewports `360×800` / `844×390` / `768×1024` / `1280×800` + `@axe-core/playwright`, SonarQube Cloud, Gitleaks, `govulncheck`, `pnpm audit` y Sanity TypeGen)
> **Basado en:** `ERS_LectorPobre.md` (v1.5) · `planImplementacion_v1.9.7_responsividad_movil_tableta.md` (v1.0) · `planImplementacion_v1.9.6_pruebas_y_rendimiento.md` (v1.0) · `panelControlImplementacion.md` (v2.3) · `planImplementacion_v1.9.0_variantes.md` (v2.0) · `planImplementacion_v1.9.1_skeletons.md` (v1.0) · `planImplementacion_v1.9.2_refactor_paginas.md` (v1.0) · `Arquitectura_Tecnica_Detallada_LectorPobre.md` (v2.3) · `Stack_Tecnologico_LectorPobre.md` (v1.1)
> **Estándar de referencia:** IEEE 829 (Documentación de testing) · ISO/IEC 25010 (Calidad de software)
> **Stack bajo prueba:** Nuxt.js 3.13+ · Vue 3.5+ · Tailwind CSS 3.4 · Go 1.22+ · Sanity.io v3 · Vercel · pnpm 9+ · Vitest 5 (`happy-dom`, `@vitest/coverage-v8`) · Playwright 1.63+ · SonarQube Cloud · Gitleaks

---

## Tabla de Contenido

1. [Introducción y Alcance](#1-introducción-y-alcance)
2. [Estrategia General de Testing](#2-estrategia-general-de-testing)
3. [Pruebas Unitarias](#3-pruebas-unitarias)
4. [Pruebas de Integración](#4-pruebas-de-integración)
5. [Pruebas de Sistema](#5-pruebas-de-sistema)
6. [Pruebas de Aceptación](#6-pruebas-de-aceptación)
7. [Pruebas No Funcionales](#7-pruebas-no-funcionales)
8. [Pruebas de Seguridad](#8-pruebas-de-seguridad)
9. [Entornos y Herramientas](#9-entornos-y-herramientas)
10. [Criterios de Entrada y Salida](#10-criterios-de-entrada-y-salida)
11. [Matriz de Trazabilidad RF/RNF → Pruebas](#11-matriz-de-trazabilidad-rfrnf--pruebas)

---

## 1. Introducción y Alcance

### 1.1 Propósito

Este documento define el **Plan de Verificación y Validación (V&V)** de la plataforma web LectorPobre. Su propósito es establecer qué se prueba, cómo se prueba, con qué herramientas y cuáles son los criterios de éxito para cada nivel de prueba.

- **Verificación:** ¿Estamos construyendo el sistema correctamente? (el código cumple los estándares definidos en `DEVELOPMENT_GUIDELINES.md`)
- **Validación:** ¿Estamos construyendo el sistema correcto? (el sistema satisface los requisitos del `ERS_LectorPobre.md`)

### 1.2 Alcance

El plan cubre las cuatro capas del sistema:

| Capa | Tecnología | Niveles de prueba aplicables |
|---|---|---|
| Frontend (UI) | Nuxt.js 3, Vue 3, Tailwind CSS | Unitaria, Sistema, Aceptación |
| Backend Serverless | Go 1.22+ (Vercel Functions) | Unitaria, Integración, Sistema |
| CMS / Datos | Sanity.io (GROQ, webhooks) | Integración, Sistema |
| Infraestructura | Vercel (CDN, CI/CD, env vars) | Sistema, Aceptación |

### 1.3 Fuera de Alcance

- Pruebas de rendimiento de la infraestructura de Sanity.io (responsabilidad del proveedor).
- Pruebas de carga masiva de la CDN de Vercel (responsabilidad del proveedor).
- Pruebas de compatibilidad con navegadores obsoletos (IE11, Chrome < 90).

### 1.4 Alcance y Secuencia por Releases (v1.1)

El desarrollo y su correspondiente verificación se estructuran en dos entregas:

1. **Release 1 — Tienda Pública ([implementationPlan.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/implementationPlan.md)):**
   - Catálogo público, búsqueda, recomendaciones, WhatsApp, redes sociales, calificaciones y comentarios.
   - La gestión de contenido (RF-11 a RF-16) se valida de forma operacional en **Sanity Studio** (criterios UAT-12 a UAT-15).
   - Los casos de prueba de login/panel propio (ST-18 a ST-21, UAT-11 y NF-10) **no aplican** a la tienda pública.
2. **Evolución Pre-Panel `v1.9.0` — Productos con Variantes ([planImplementacion_v1.9.0_variantes.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/planImplementacion_v1.9.0_variantes.md)):**
   - Incorpora modelo híbrido (productos simples + `variantes[]`), herencia de imagen `coalesce`, renovación UI/UX Mobile-First de ficha y tarjetas (`VariantSelector`, `VariantQuickSelectModal`), migración consolidada de Sanity y redirecciones SEO 301, cubierto por las pruebas `UT-VAR-*`, `IT-VAR-*`, `IT-SANITY-05`, `ST-VAR-*` y `UAT-VAR-*`.
3. **Release 2 — Panel de Control propio ([panelControlImplementacion.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/panelControlImplementacion.md)):**
   - Reutiliza este plan de V&V como estándar de verificación.
   - Ejecuta ST-18 a ST-21, UAT-11 y NF-10 en el dominio del panel.
   - Re-valida UAT-12 a UAT-15 contra la nueva interfaz y API de administración del panel propio (incluyendo variantes, Meta `P6.5-B` y CSV `P6.5-C` v2).
   - Incorpora la suite complementaria con identificadores `PC-*` (pruebas unitarias, de integración, OWASP ZAP/SCA y seguridad del panel).

## 2. Estrategia General de Testing

### 2.1 Pirámide de Testing

```
          ┌─────────────────────────────┐
          │   Pruebas de Aceptación     │  ← Menos, más lentas, más valor de negocio
          │  (E2E con Playwright, UAT)  │
          ├─────────────────────────────┤
          │    Pruebas de Sistema       │
          │  (flujos completos E2E,     │
          │   seguridad, rendimiento)   │
          ├─────────────────────────────┤
          │   Pruebas de Integración    │
          │ (handlers Go ↔ Sanity,      │
          │  frontend ↔ API serverless) │
          ├─────────────────────────────┤
          │     Pruebas Unitarias       │  ← Más, más rápidas, más granulares
          │  (handlers Go, composables  │
          │   Vue, utilidades)          │
          └─────────────────────────────┘
```

### 2.2 Principios de Testing

1. **Independencia:** cada prueba es autónoma; no depende del estado dejado por otra prueba.
2. **Determinismo:** el mismo test siempre produce el mismo resultado en el mismo entorno.
3. **Trazabilidad:** cada prueba referencia al menos un RF o RNF del ERS.
4. **Automatización prioritaria:** toda prueba automatizable debe estarlo; las manuales son la excepción, no la regla.
5. **Fallar rápido:** los tests unitarios corren en segundos; los de integración en minutos.

### 2.3 Nomenclatura de Tests

```
# Go — patrón: NombreFunción_Escenario_ResultadoEsperado
func TestComentarHandler_PayloadValido_Retorna201(t *testing.T)
func TestComentarHandler_TextoVacio_Retorna400(t *testing.T)
func TestValidarComentario_TextoExcedeLimite_RetornaError(t *testing.T)

# TypeScript/Vue — patrón: describe + it con lenguaje de usuario
describe('useStock', () => {
    it('retorna el stock actual cuando el producto existe en Sanity')
    it('retorna -1 cuando la consulta falla')
})
```

---

## 3. Pruebas Unitarias

Las pruebas unitarias verifican componentes individuales de forma aislada, usando mocks para dependencias externas.

**Herramientas:** Go `testing` + `testify` (backend) · Vitest + `@vue/test-utils` (frontend)  
**Cobertura objetivo:** ver Sección 10 (`Criterios de Salida`)  
**Entorno:** local y CI/CD (GitHub Actions / Vercel CI)

---

### 3.1 Módulo: Validación de Entradas (Go)

Archivo objetivo: `pkg/handlers/validation.go`

| ID | Nombre del test | Escenario | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| UT-GO-01 | `TestValidarComentario_TextoValido_RetornaNil` | Texto de 50 chars, productoId válido | `nil` (sin error) | RF-07 |
| UT-GO-02 | `TestValidarComentario_TextoVacio_RetornaError` | Texto vacío `""` | Error "texto no puede estar vacío" | RF-07 |
| UT-GO-03 | `TestValidarComentario_TextoExcede1000Chars_RetornaError` | String de 1001 caracteres | Error de longitud máxima | RF-07, RNF-04 |
| UT-GO-04 | `TestValidarComentario_ProductoIDVacio_RetornaError` | `productoId: ""` | Error "productoId requerido" | RF-07 |
| UT-GO-05 | `TestValidarCalificacion_Valor3_RetornaNil` | valor = 3 | `nil` | RF-06 |
| UT-GO-06 | `TestValidarCalificacion_Valor0_RetornaError` | valor = 0 (fuera del rango 1-5) | Error de rango | RF-06 |
| UT-GO-07 | `TestValidarCalificacion_Valor6_RetornaError` | valor = 6 (fuera del rango 1-5) | Error de rango | RF-06 |
| UT-GO-08 | `TestValidarBusqueda_QueryValida_RetornaNil` | query = "libro" | `nil` | RF-18 |
| UT-GO-09 | `TestValidarBusqueda_QueryVacia_RetornaError` | query = `""` | Error de query vacía | RF-18 |
| UT-GO-10 | `TestValidarBusqueda_QueryConInyeccionGROQ_RetornaError` | query = `*[tipo=="prod"]` | Error de sanitización | RF-18, RNF-04 |

```go
// Ejemplo de implementación (pkg/handlers/validation_test.go)
func TestValidarComentario_TextoExcede1000Chars_RetornaError(t *testing.T) {
    payload := ComentarioPayload{
        ProductoID: "abc123",
        Texto:      strings.Repeat("a", 1001),
    }

    err := validarComentario(payload)

    assert.Error(t, err)
    assert.Contains(t, err.Error(), "máximo")
}
```

---

### 3.2 Módulo: Handlers HTTP (Go)

Archivo objetivo: `api/comment/comment.go`, `api/rating/rating.go`, `api/search/search.go`, `api/webhook/rebuild.go`, `api/media/image.go`, `pkg/media/proxy.go`, `pkg/sanity/client.go`

Se usa `httptest` de la stdlib para simular peticiones HTTP sin levantar un servidor real.

| ID | Nombre del test | Escenario | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| UT-GO-11 | `TestComentarHandler_PayloadJSON_Retorna201` | POST válido con JSON correcto | HTTP 201, `{"ok": true}` | RF-07 |
| UT-GO-12 | `TestComentarHandler_PayloadMalformado_Retorna400` | JSON malformado | HTTP 400, error genérico | RF-07, RNF-04 |
| UT-GO-13 | `TestComentarHandler_MetodoGET_Retorna405` | GET en lugar de POST | HTTP 405 | RF-07 |
| UT-GO-14 | `TestComentarHandler_SinContentType_Retorna400` | Sin header `Content-Type: application/json` | HTTP 400 | RF-07 |
| UT-GO-15 | `TestCalificarHandler_Valor5_Retorna201` | Calificación 5 estrellas | HTTP 201, `{"ok": true}` | RF-06 |
| UT-GO-16 | `TestCalificarHandler_ValorFueraRango_Retorna400` | valor = 7 | HTTP 400 | RF-06 |
| UT-GO-17 | `TestBuscarHandler_QueryValida_Retorna200` | GET con `?q=libro` | HTTP 200 | RF-18 |
| UT-GO-18 | `TestRespuestaError_NuncaExponeTrazas` | Cualquier error interno | El body de respuesta NO contiene "goroutine", "panic", rutas de archivos Go | RNF-04 |
| UT-GO-27 | `TestMediaHandlerSuccessRateLimitAndPanicRecovery` / `pkg/media/proxy_test.go` | Token Base64URL válido/inválido, presets cerrados (`thumb`/`card`/`detail`/`og`), rate limit 180/min | Sirve imagen con `Cache-Control`, `CORP` y `X-Robots-Tag`, o rechaza con 400/403/429 | RF-01, RF-02, RNF-02, RNF-04 |
| UT-GO-28 | `pkg/media/proxy_test.go` (`TestIsBlockedBrowserRequest_*`) | Petición con `Sec-Fetch-Dest: document` o `Sec-Fetch-Site: cross-site` en preset privado | HTTP 403; preset `og` permite cross-origin para vistas previas | RF-20, RNF-04 |
| UT-GO-29 | `TestRebuildHandler_CooldownYDocumentosExcluidos` / `TestRebuildHandler_LimiteBodyYAntiReplay` | Webhook válido en cooldown, tipo excluido o replay | Controla cooldown, valida límite de body y previene replay | Arquitectura §9.10, RNF-04 |
| UT-GO-30 | `TestSanityClient_UpsertRating_ActualizacionContadores` / `TestSanityClient_SinReviewIDSecret_FallaCerrado` | Upsert de calificación/comentario y ausencia de `REVIEW_ID_SECRET` | `patch.inc` atómico por estrella y falla cerrada sin secreto HMAC | RF-06, RF-07, RNF-04 |

---

### 3.3 Módulo: Middleware (Go)

Archivos: `pkg/middleware/cors.go`, `pkg/middleware/ratelimit.go`, `pkg/middleware/hmac.go`

| ID | Nombre del test | Escenario | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| UT-GO-19 | `TestCORS_OrigenPermitido_AgregaHeader` | Origin: `https://lectorpobre.com` | Header `Access-Control-Allow-Origin` presente | RNF-04 |
| UT-GO-20 | `TestCORS_OrigenNoPermitido_Retorna403` | Origin: `https://otro-sitio.com` | HTTP 403, sin headers CORS | RNF-04 |
| UT-GO-21 | `TestCORS_SinOrigin_ProcesaNormalmente` | Request sin header Origin (ej. curl directo) | Procesa sin header CORS | RNF-04 |
| UT-GO-22 | `TestRateLimit_BajoLimite_Permite` | 5 peticiones seguidas (límite = 10/min) | Todas procesadas correctamente | RNF-04 |
| UT-GO-23 | `TestRateLimit_SuperaLimite_Retorna429` | 11 peticiones en 1 minuto (límite = 10) | La petición 11 retorna HTTP 429 | RNF-04 |
| UT-GO-24 | `TestHMAC_FirmaCorrecta_RetornaTrue` | Payload + secreto correcto | `true` | Arquitectura §9.10 |
| UT-GO-25 | `TestHMAC_FirmaIncorrecta_RetornaFalse` | Payload con secreto incorrecto | `false` | Arquitectura §9.10 |
| UT-GO-26 | `TestHMAC_FirmaVacia_RetornaFalse` | Firma vacía `""` | `false` | Arquitectura §9.10 |
| `UT-GO-RACE-01` | `go test ./... -race` (`ci.yml` `test-backend`) | Lectura/escritura concurrente de escritores/buscadores/rate-limiter con `sync.RWMutex` | 0 data races reportadas por el detector Go `-race` | RNF-04 |
| `UT-GO-RL-CONC-01` | `TestVerificarRateLimit_ConcurrenciaExacta` | 50 gorutinas simultáneas consultando el rate limiter desde la misma IP | Exactamente 10 permitidas y 40 rechazadas con invariante atómico exacto | RNF-04 |

---

### 3.4 Módulo: Composables Vue (Frontend)

Herramienta: Vitest + `@vue/test-utils` (`happy-dom`) + mock de `$fetch`

#### 3.4.1 `useStock.ts`

| ID | Nombre del test | Escenario | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| UT-VUE-01 | `useStock retorna stock numérico cuando Sanity responde` | Mock de Sanity retorna `{ stock: 5 }` | `stock.value === 5` | RF-03, RNF-03 |
| UT-VUE-02 | `useStock retorna null inicialmente mientras carga` | Estado inicial antes de la consulta | `stock.value === null` y `cargando.value === true` | RF-03 |
| UT-VUE-03 | `useStock retorna -1 cuando la consulta falla` | Mock de Sanity lanza error de red | `stock.value === -1` | RF-03, RNF-03 |
| UT-VUE-04 | `useStock no expone token privado en la petición` | Inspección del request mockeado | El request no contiene header `Authorization` con token de escritura | RNF-04 |

#### 3.4.2 `useComment.ts` (y alias `useComentario.ts`)

| ID | Nombre del test | Escenario | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| UT-VUE-05 | `enviar comentario válido retorna ok: true` | Mock de `/api/comment` retorna 201 | `resultado.ok === true` | RF-07 |
| UT-VUE-06 | `enviar comentario con texto vacío retorna error` | Validación client-side | Error antes de llamar a la API | RF-07 |
| UT-VUE-07 | `enviar comentario maneja error de red` | Mock de fetch lanza error | `resultado.ok === false`, error visible en UI | RF-07 |

#### 3.4.3 `useRating.ts` (y alias `useCalificacion.ts`)

| ID | Nombre del test | Escenario | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| UT-VUE-08 | `calificar con valor 4 retorna ok: true` | Mock de `/api/rating` retorna 201 | `resultado.ok === true` | RF-06 |
| UT-VUE-09 | `calificar con valor 0 retorna error de validación` | Valor fuera de rango | Error antes de llamar a la API | RF-06 |

#### 3.4.4 Catálogo, Filtros, Búsqueda, Tema, Analítica y Recomendaciones (`tests/unit/`)

| Suite en repositorio | Cobertura verificada | RF/RNF |
|---|---|---|
| `useCatalog.test.ts` · `catalogFilters.test.ts` · `CatalogControls.test.ts` | Filtrado por categoría, subcategorías multi-selección `AND` (`PC-UT-MSUB-*`, `PC-ST-MSUB-01`), ordenación dinámica con semilla SSR (`PC-UT-ORD-*`), presets/rango de precio (`PC-UT-PRC-*`) y confirmación `Enter` (`PC-ST-SRCH-01`) | RF-01, RF-04, RF-18, RF-19 |
| `search.test.ts` (`UT-BUS-01`..`UT-BUS-10`) | Normalización de acentos, búsqueda difusa multi-término conjuntiva, sinónimos, relevancia ponderada y contrato `SearchEngine` | RF-18, RF-23, RNF-07, RNF-08 |
| `recommendations/recommendations.test.ts` (`UT-REC-01`..`UT-REC-12`, `NF-BUS-03`) | Pipeline TF-IDF + similitud coseno, reglas de respaldo, `schemaVersion` y campo `clusterId` | RF-21, RNF-07, RNF-08 |
| `recentlyViewed.test.ts` (`UT-VUE-18`..`UT-VUE-21`) | `SimilarProducts.vue` y `RecentlyViewed.vue` sobre `localStorage` | RF-21, RF-22 |
| `useTheme.test.ts` · `palette.test.ts` · `variant.test.ts` · `design-tokens.test.ts` | Modo Oscuro (`lp:theme`), 5 paletas + custom hex, 3 variantes visuales y tokens CSS | RF-15, RF-16, RNF-05 |
| `sitemap.test.ts` · `structuredData.test.ts` · `useAnalytics.test.ts` | Sitemap dinámico, JSON-LD Schema.org (`Product` y `ProductGroup`/`hasVariant`), SEO de `/info` y `/terminos`, eventos Plausible | RF-20, RNF-06 |
| `productVariants.test.ts` (`UT-VAR-01..05` en `v1.9.0`) | Rango `"Desde $X"`, herencia de imagen `coalesce`, stock agregado y por variante, matriz 2D `VariantSelector`, carrito multi-variante (`cartLineId`) y deduplicación TF-IDF | RF-01..RF-04, RF-17, RF-18, RF-21 |

---

### 3.5 Módulo: Componentes Vue (Frontend)

| ID | Nombre del test | Componente | Escenario | Resultado esperado | RF/RNF |
|---|---|---|---|---|---|
| UT-VUE-10 | `ProductCard renderiza nombre e imagen` (`ProductCard.test.ts`) | `ProductCard.vue` | Props con nombre e imagenUrl | Texto, imagen vía `ProtectedImage` y enlace a `/product/[slug]` correctos | RF-01, RF-02 |
| UT-VUE-11 | `ProductDetail / WhatsAppButton incluye enlace wa.me` (`ProductDetail.test.ts`) | `ProductCard.vue` / `WhatsAppButton.vue` / `CartDrawer.vue` | Producto con número configurado | `href` contiene `wa.me` con plantilla sanitizada | RF-17 |
| UT-VUE-12 | `StarRating emite calificación al hacer click` (`components.test.ts`) | `StarRating.vue` *(y alias `SistemaEstrellas.vue`)* | Click en estrella 3 | Evento `calificar` emitido con valor 3 | RF-06 |
| UT-VUE-13 | `StarRating tiene atributos ARIA correctos` (`components.test.ts`) | `StarRating.vue` | Render inicial | `role="radiogroup"` y `aria-label` presentes | RNF-05 |
| UT-VUE-14 | `StockIndicator muestra "Disponible" con stock > 0` (`components.test.ts`) | `StockIndicator.vue` | `stock=5` | Texto "Disponible" visible (y alerta de stock bajo según `umbralStockBajo`) | RF-03 |
| UT-VUE-15 | `StockIndicator muestra "Agotado" con stock = 0` (`components.test.ts`) | `StockIndicator.vue` | `stock=0` | Texto "Agotado" visible | RF-03 |
| UT-VUE-16 | `WhatsAppButton tiene rel="noopener noreferrer"` (`components.test.ts`) | `WhatsAppButton.vue` | Render básico | Atributo `rel` correcto para seguridad | RF-17 |
| UT-VUE-17 | `CommentForm valida longitud máxima client-side` (`components.test.ts`) | `CommentForm.vue` *(y alias `FormularioComentario.vue`)* | Texto de 1001 caracteres | Mensaje de error visible, botón deshabilitado | RF-07 |
| UT-VUE-22 | `ProtectedImage bloquea contextmenu y dragstart` (`ProtectedImage.test.ts`) | `ProtectedImage.vue` | Render con URL `/media` | Capa escudo presente, `draggable="false"` y eventos bloqueados | RNF-04 |
| UT-VUE-23 | `BaseSelect, layout, info y terminos` (`BaseSelect.test.ts`, `layout.test.ts`, `infoAndTerms.test.ts`) | `BaseSelect.vue`, `layouts/default.vue`, `/info`, `/terminos` | Render y navegación por teclado | Bottom sheet en móvil, header/footer con Dark Mode, diagrama SVG y cláusulas LFPC | RF-05, RF-15, RF-17, RNF-05 |
| `IT-VAR-01` | `ProductCard y VariantQuickSelectModal con variantes` (`v1.9.0`) | `ProductCard.vue`, `VariantQuickSelectModal.vue` | Simple vs. producto con 4 variantes | Simple agrega en 1 toque; con variantes muestra `"Desde $X"`, `"4 opciones"`, abre modal global y retorna foco | RF-01, RF-17, RNF-05 |
| `IT-VAR-02` | `ProductDetail Mobile-First y VariantSelector` (`v1.9.0`) | `[slug].vue`, `VariantSelector.vue` | Cambio entre Tamaño/Acabado + variante agotada | Buy Box antes de descripción/tags colapsables, actualiza precio/stock/imagen y `?variante=`, agotada visible tachada | RF-02, RF-03, RNF-05 |
| `UT-SKEL-01` | `ProtectedImage shimmer cache-safe` (`ProtectedImage.test.ts`, `v1.9.1`) | `ProtectedImage.vue` | Carga diferida, caché `complete`, cambio de `src`, `showSkeleton: false` y `@error` | Skeleton visible solo mientras carga, sin bloqueo/parpadeo en caché y transición `opacity-0` → `opacity-100` | RF-01, RF-02, RNF-02 |
| `UT-SKEL-02` | `Skeletons estructurales de catálogo y detalle` (`CatalogSkeletons.test.ts`, `v1.9.1`) | `ProductCardSkeleton.vue`, `ProductDetailSkeleton.vue` | Render estructural Mobile/Desktop y `prefers-reduced-motion` | `<section aria-busy="true">`, `<output class="sr-only">`, `aspect-square`, `lg:col-span-6`, `motion-safe:animate-pulse`, `Dark Mode`, cero emojis | RF-01, RF-02, RNF-02, RNF-05 |
| `UT-SKEL-03` | `Estado pending en ficha evita falso 404` (`ProductDetail.test.ts`, `v1.9.1`) | `pages/product/[slug].vue`, `ProductDetailSkeleton.vue` | `initialProducto: null` con `initialPending: true` vs `false` y resolución async | Muestra `product-detail-skeleton` durante carga lenta; `product-not-found` únicamente al resolver nulo | RF-02, RNF-02, RNF-05 |
| `CommentsModal` | `Modal responsivo de reseñas, filtros y ordenamiento` (`CommentsModal.test.ts`) | `CommentsModal.vue`, `CommentFilterBar.vue`, `commentFilters.ts`, `focusTrap.ts` | Filtros por estrella/sin estrellas, `BaseSelect`, focus trap, `Escape` y retorno de foco | Modal prioriza comentarios, oculta botón expandir con `<= 4` activos y conserva foco accesible | RF-06, RF-07, RNF-05 |
| `UT-REF-01` | `FeaturedProductCard y useProductCardState` (`CatalogPageComponents.test.ts`, `v1.9.2`) | `FeaturedProductCard.vue`, `composables/catalog/useProductCardState.ts` | Producto simple, stock máximo, variantes (`useVariantQuickSelect`), agotado, fallback `@error`/reset `_id` y tooltip | Badge, precio `"Desde"`, `ProtectedImage` LCP, `aria-live`, apertura de selector rápido y tooltip accesible | RF-01, RF-14, RF-17, RF-21, RNF-02, RNF-05 |
| `UT-REF-02` | `DesktopStickySearchBar búsqueda rápida` (`CatalogPageComponents.test.ts`, `v1.9.2`) | `DesktopStickySearchBar.vue` | Estado oculto/visible, consulta activa, contador de filtros y chips activos | Emite `focusSearch`, `openFilters`, `resetAll` y muestra controles condicionales | RF-04, RF-18, RNF-02, RNF-05 |
| `UT-REF-03` | `CatalogPagination límites y navegación` (`CatalogPageComponents.test.ts`, `v1.9.2`) | `CatalogPagination.vue` | `totalPages <= 1`, primera página y última página | Oculta barra con `<= 1` página, deshabilita extremos y emite `update:currentPage` (`min-h-[44px]`) | RF-19, RNF-05 |
| `UT-REF-04` | `CatalogEmptyState limpieza y sugerencias` (`CatalogPageComponents.test.ts`, `v1.9.2`) | `CatalogEmptyState.vue` | `<= 1` vs `> 1` subcategorías y productos sugeridos | Limpia múltiples subcategorías (`clearSubcategories`) y renderiza tarjetas reales `ProductCard` | RF-04, RF-18, RNF-05 |
| `UT-REF-05` | `applyOptimisticRatingUpdate inmutable` (`ProductDetailComponents.test.ts`, `v1.9.2`) | `composables/catalog/productRatingState.ts` | Alta nueva desde `0`, desglose consistente, fallback promedio y modificación de reseña (`count = 0` y `count > 0`) | Recalcula promedio y contadores `1..5` sin mutar entrada ni generar negativos | RF-06 |
| `UT-REF-06` | `ProductGallery miniaturas, variante y fallback` (`ProductDetailComponents.test.ts`, `v1.9.2`) | `ProductGallery.vue` | Galería con 3 fotos, cambio de variante con misma ref vs cambio de `activeImageRef`/`productId`, `@error` y `images: []` | Preserva miniatura seleccionada al no cambiar ref visual, reinicia al cambiar producto/ref y recupera placeholder | RF-02, RF-12, RNF-02, RNF-05 |
| `UT-REF-07` | `ProductSecondaryInfo descripción y tags` (`ProductDetailComponents.test.ts`, `v1.9.2`) | `ProductSecondaryInfo.vue` | Vacío, `> 6` etiquetas, expansión/colapso y cambio de props | Oculta sección vacía, alterna `aria-expanded` (`min-h-[44px]`) y reinicia al cambiar props | RF-02, RF-23, RNF-05 |
| `UT-REF-08` | `ProductMobileStickyBar CTA móvil` (`ProductDetailComponents.test.ts`, `v1.9.2`) | `ProductMobileStickyBar.vue` | `visible: false` vs `true` con etiqueta y precio | Muestra resumen táctil (`min-h-[44px]`) y emite `add` al presionar | RF-02, RF-14, RNF-02, RNF-05 |
| `UT-UI-SHEET-01` | `CloseButton botón táctil unificado` (`SheetPrimitivesAndMessages.test.ts`, `v1.9.3`) | `CloseButton.vue` | Tamaños `md`/`sm`, foco expuesto y clic | Objetivo `>= 44×44 px`, aria-label accesible y evento `click` | RF-15, RNF-05 |
| `UT-UI-SHEET-02` | `SheetDragHandle cierre táctil y arrastre` (`SheetPrimitivesAndMessages.test.ts`, `v1.9.3`) | `SheetDragHandle.vue` | Toque/clic, swipe `>= 56 px`, arrastre corto y `cancel` | Cierra por toque o swipe sin doble disparo y cancela gestos cortos | RF-04, RF-15, RNF-05 |
| `UT-UI-SHEET-03` | `BottomSheetDialog primitiva unificada` (`SheetPrimitivesAndMessages.test.ts`, `v1.9.3`) | `BottomSheetDialog.vue` | Variantes `centered`/`drawer-right`/`sheet`, focus trap, `Escape` y `lockBodyScroll` | Estándar Neo-Pop común con viñeta interactiva y limpieza de scroll | RF-04, RF-15, RF-17, RNF-05 |
| `UT-UI-SHEET-04` | `userMessages y validatePriceRange sin símbolos técnicos` (`SheetPrimitivesAndMessages.test.ts`, `v1.9.3`) | `composables/ui/userMessages.ts`, `catalogFilters.ts` | Mensajes centralizados y rango de precio invertido/negativo | Mensajes claros sin `<=`, `>=` o `[1, 5]` | RF-04, RF-06, RF-07, RNF-04, RNF-05 |

---

### 3.6 Módulo: Utilidades TypeScript

| ID | Nombre del test | Función | Escenario | Resultado esperado | RF/RNF |
|---|---|---|---|---|---|
| UT-TS-01 | `construirUrlWhatsApp genera URL correcta` | `construirUrlWhatsApp()` | Producto con nombre y número | URL `wa.me/NUMERO?text=...nombre...` | RF-17 |
| UT-TS-02 | `construirUrlWhatsApp encoda caracteres especiales` | `construirUrlWhatsApp()` | Nombre con espacios y acentos | URL correctamente encodeada | RF-17 |
| UT-TS-03 | `ErrorCode espeja los códigos del backend Go` | Objeto `ErrorCode` en `types/api.ts` | Comparación con `errorcodes.go` | Todos los códigos coinciden | DEVELOPMENT_GUIDELINES |

---

## 4. Pruebas de Integración

Las pruebas de integración verifican la interacción entre dos o más módulos reales. Se usan dobles de prueba solo para dependencias externas de alto costo (Sanity producción).

**Herramientas:** Go `testing` + servidor HTTP real en puerto aleatorio · Vitest + `@sanity/client` para esquemas de datos · Vitest con `msw` (Mock Service Worker) para el frontend  
**Entorno:** local (con acceso a Sanity dataset de staging) y CI/CD con dataset de pruebas

---

### 4.1 Integración: Esquemas Sanity y Tipos TypeScript (Staging)

> Se ejecuta contra el dataset real `staging` mediante `pnpm run test:integration`. Verifica que los contratos de datos y schemas (incluyendo los campos añadidos en v1.1 para búsqueda y recomendaciones) sean consistentes.

| ID | Nombre del test | Flujo | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| IT-SANITY-01 | `Tipos TypeScript en types/sanity.ts coinciden con schemas` *(CI: `sanity schema extract` + `sanity typegen generate` + `git diff --exit-code`)* | Extracción de schemas en `sanity/` y verificación contra tipos en `types/sanity.ts` | Compatibilidad estricta de interfaces (`Producto`, `Categoria`, `Subcategoria`, `ConfiguracionGlobal`) | DEVELOPMENT_GUIDELINES |
| IT-SANITY-02 | `GROQ schema producto retorna campos requeridos y contadores atómicos` | Consulta GROQ a productos activos en staging (`tests/integration/sanity-schemas.integration.test.ts`) | `_id`, `nombre`, `slug`, `stock`, `categoria->`, `subcategorias[]->`, `ratingSum`, `ratingCount`, `rating1Count`–`rating5Count` válidos; `activo=false` excluido | RF-01, RF-02, RF-04, RF-06, RF-14 |
| IT-SANITY-03 | `GROQ schema producto soporta palabrasClave para búsqueda difusa (RF-23)` | Consulta GROQ `*[_type=="producto" && defined(palabrasClave)]` | Array de strings con etiquetas para potenciar el buscador y recomendaciones | RF-18, RF-21, RF-23 |
| IT-SANITY-04 | `GROQ singleton configuracionGlobal consultable con paletas mexicanas, orden default y sinonimos` | Consulta GROQ a `configuracionGlobal` | Singleton único; `paletaActiva` en conjunto válido; `varianteVisual` válida; umbrales numéricos > 0; `criterioOrdenDefault` válido; array `sinonimos` con grupos válidos | RF-05, RF-15, RF-16, RF-19, RF-23 |
| `IT-SANITY-05` | `GROQ schema producto soporta variantes[] embebidas, sku y herencia de imagen` (`v1.9.0`) | Consulta GROQ sobre productos simples y con variantes en staging | Productos simples conservan campos raíz; con variantes devuelven `variantes[]{ _key, sku, nombre, atributos[], precio, stock, activo, imagen }` y `coalesce` válido | RF-01, RF-02, RF-03, RF-11..RF-14 |
| `IT-SANITY-06` | `Mutación controlada de comentario pendiente y exclusión pública en staging` | `stagingWriteClient` crea `test-fixture-it-comment-*` en `pendiente` y limpia en `finally`/`afterAll` | El documento persiste en `pendiente` y NO aparece en consultas públicas `estado == "aprobado"` | RF-07, RNF-04 |
| `IT-SANITY-07` | `Transacción atómica de calificación e incremento de contadores en staging` | `stagingWriteClient.transaction()` crea `test-fixture-it-rating-*` (`valor: 5`) + `patch.inc` en `producto` | `ratingCount`, `ratingSum` y `rating5Count` incrementan con exactitud; limpieza automática posterior | RF-06, RNF-04 |
| `IT-CONTRACT-01` | `Paridad bidireccional ErrorCode Go ↔ TypeScript` (`error-codes-contract.integration.test.ts`) | Análisis estático de `pkg/constants/errorcodes.go` y `types/api.ts` | Mismas claves y cadenas canónicas (`>= 7` códigos) sin divergencias | RNF-04 |

---

### 4.1.1 Integración HTTP End-to-End de Funciones Go (`api/integration_http_test.go`)

> Ejecuta peticiones HTTP reales vía `httptest.NewServer` contra los handlers reales (`api/comment`, `api/rating`, `api/search`, `api/webhook`) conectados a `*sanity.Client` apuntando a un doble HTTP local de Sanity (`api/*/testdata/*.json`).

| ID | Nombre del test | Escenario / Cobertura | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| `IT-API-CORS-01` | `TestIntegration_CORS_Policies` | `Origin` autorizado en `VERCEL_ENV=production` | HTTP `201` y cabecera `Access-Control-Allow-Origin` exacta | RNF-04 |
| `IT-API-CORS-02` | `TestIntegration_CORS_Policies` | `Origin` no autorizado (`https://evil.example`) | HTTP `403` sin `Access-Control-Allow-Origin` | RNF-04 |
| `IT-API-CORS-03` | `TestIntegration_CORS_Policies` | `ALLOWED_ORIGIN=*` en `VERCEL_ENV=production` | Falla cerrado con HTTP `403`, jamás devuelve `*` | RNF-04 |
| `IT-API-METHOD-01` | `TestIntegration_HTTPMethods_Return405WithAllow` | Métodos HTTP incorrectos en `comment`/`rating`/`webhook`/`search` | HTTP `405` y cabecera `Allow` (`POST` o `GET`) | RNF-04 |
| `IT-API-CT-01` | `TestIntegration_ContentType_Returns400` | `Content-Type: text/plain` en endpoint JSON | HTTP `400` con `INVALID_PAYLOAD` | RNF-04 |
| `IT-API-SIZE-01` | `TestIntegration_BodySizeLimit_Returns413` | Cuerpo `> 8 KB` en `/api/comment` | HTTP `413 Request Entity Too Large` | RNF-04 |
| `IT-API-FIELDS-01` | `TestIntegration_UnknownFields_Return400` | Campos desconocidos (`unknown_field_*.json`) | HTTP `400` (`DisallowUnknownFields` + rechazo extra tokens) | RNF-04 |
| `IT-API-HMAC-01` | `TestIntegration_WebhookHMAC` | Firma `t=...,v1=...` válida en `/api/webhook/rebuild` | HTTP `200` y exactamente 1 disparo al deploy hook | RNF-04 |
| `IT-API-HMAC-02` | `TestIntegration_WebhookHMAC` | Firma vacía, manipulada o expirada | HTTP `401` y 0 disparos al deploy hook | RNF-04 |
| `IT-API-RL-01` | `TestIntegration_RateLimit_Returns429OnEleventhRequest` | 11 peticiones POST seguidas a `/api/rating` | Petición 11 retorna `429` (`RATE_LIMIT_EXCEEDED`) | RNF-04 |
| `IT-API-ERR-01` | `TestIntegration_UpstreamFailure_NeverLeaksSecrets` | Error 500 de Sanity con token/detalle interno | HTTP `500` (`INTERNAL_ERROR`) sin fuga de secretos ni trazas | RNF-04 |
| `IT-API-GROQ-01` | `TestIntegration_SearchGROQ_ParameterizedAndSanitized` | `GET /api/search?q=luchador` e intento de inyección GROQ | `$term` parametrizado sin `Authorization`; inyección bloqueada (`400`) | RF-18, RNF-04 |

---

### 4.2 Integración: Handlers Go ↔ Sanity.io (Staging)

> Se usa un **dataset de staging** de Sanity.io para estas pruebas. **Nunca el dataset de producción.**

| ID | Nombre del test | Flujo | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| IT-01 | `POST /api/comentar crea documento en Sanity staging` | Handler Go recibe payload válido → escribe en dataset staging → verifica documento creado | Documento `comentario` existe en Sanity con los datos correctos | RF-07 |
| IT-02 | `POST /api/calificar actualiza calificación en Sanity staging` | Handler Go → escribe `calificacion` en Sanity | Documento `calificacion` persiste con valor correcto | RF-06 |
| IT-03 | `POST /api/comentar firma petición con token correcto` | Interceptar petición HTTP de Go hacia Sanity | Header `Authorization: Bearer <token>` presente y token es el de escritura privado, NO uno público | RNF-04 |
| IT-04 | `POST /api/comentar con token inválido retorna 401 de Sanity` | Token de Sanity incorrecto configurado en env vars | El handler retorna HTTP 500 con error genérico (no expone el 401 de Sanity crudo) | RNF-04 |
| IT-05 | `GET /api/buscar retorna resultados de Sanity` | Query válida → GROQ parametrizado → resultados | Resultados en formato esperado, sin campos sensibles | RF-18, Arquitectura §10.2 |
| IT-06 | `GET /api/buscar con query parametrizada no es susceptible a inyección GROQ` | Query con metacaracteres GROQ: `*[_type=="categoria"]` | El resultado es la búsqueda literal del texto, no la ejecución de la consulta modificada | RNF-04, Arquitectura §9.11 |

---

### 4.3 Integración: Frontend ↔ Handlers Go (Mock Service Worker)

Se usa `msw` para interceptar las peticiones del frontend a `/api/*` sin levantar los handlers Go reales.

| ID | Nombre del test | Flujo | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| IT-07 | `Página de detalle de producto carga stock desde Sanity` | `useStock` hace fetch a API pública Sanity → stock mostrado en `StockIndicator` | El valor de stock en el DOM coincide con el mockeado | RF-03, RNF-03 |
| IT-08 | `CommentForm envía POST a /api/comment` | Usuario escribe y envía → `useComment` hace fetch → msw responde 201 | UI muestra confirmación de éxito | RF-07 |
| IT-09 | `CommentForm muestra error cuando /api/comment retorna 429` | msw responde 429 (rate limit) | UI muestra mensaje de error amigable (no "429") | RF-07, RNF-04 |
| IT-10 | `StarRating envía POST a /api/rating con valor correcto` | Click en estrella 4 → fetch → msw responde 201 | Calificación persiste en UI, valor = 4 | RF-06 |
| IT-11 | `Búsqueda client-side filtra productos correctamente` | Usuario escribe "libro" en campo de búsqueda | Solo productos con "libro" en nombre/descripción visibles | RF-18 |

---

### 4.4 Integración: Webhook Sanity → Vercel Rebuild

| ID | Nombre del test | Flujo | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| IT-12 | `POST /api/webhook/rebuild con firma HMAC válida retorna 200` | Request simulado con firma HMAC correcta | HTTP 200, rebuild disparado (mockeado) | Arquitectura §9.10 |
| IT-13 | `POST /api/webhook/rebuild con firma HMAC inválida retorna 401` | Request con firma incorrecta | HTTP 401, rebuild NO disparado | Arquitectura §9.10 |
| IT-14 | `POST /api/webhook/rebuild sin firma retorna 401` | Request sin header de firma | HTTP 401 | Arquitectura §9.10 |

---

### 4.5 Integración: Build Nuxt.js ↔ Sanity.io (Staging)

| ID | Nombre del test | Flujo | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| IT-15 | `nuxt generate produce HTML con datos de Sanity staging` | `pnpm run generate` con `NUXT_PUBLIC_SANITY_PROJECT_ID` de staging | Los archivos estáticos en `.vercel/output/static` / `dist/` contienen datos del catálogo de staging, `/info`, `/terminos` y `/sitemap.xml` | RF-01, RF-02, RF-04, RF-20 |
| IT-16 | `Páginas de producto tienen metadatos OG generados` | Inspección del HTML generado para una página de producto | Tags `<meta property="og:title">`, `og:image`, `og:description` y JSON-LD presentes | RF-20 |
| IT-17 | `Nuxt genera rutas dinámicas por slug de producto` | Catálogo con 3 productos en staging | 3 páginas estáticas en `/product/[slug]` | RF-02 |

---

## 5. Pruebas de Sistema

Las pruebas de sistema validan el comportamiento del sistema completo desplegado en un entorno equivalente a producción (Vercel Preview con dataset de staging).

**Herramienta principal:** Playwright (E2E automatizado)  
**Entorno:** Vercel Preview con dataset de staging de Sanity.io  
**Ejecución:** después de cada despliegue de Preview en CI/CD

---

### 5.1 Flujo: Catálogo y Navegación (RF-01, RF-02, RF-04, RF-19)

| ID | Caso de prueba | Pasos | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| ST-01 | Página principal carga el catálogo | 1. Navegar a la URL de Preview. 2. Esperar carga. | Tarjetas de producto visibles con nombre e imagen. Tiempo de carga < 3s (LCP). | RF-01, RNF-02 |
| ST-02 | Filtrado por categoría, subcategorías AND, ordenación y precio funciona | 1. Click en categoría y subcategorías. 2. Aplicar ordenación o rango de precio. | Solo productos que cumplen categoría + todas las subcategorías (`AND`) + precio visibles en el orden elegido. | RF-04 |
| ST-03 | Página de detalle de producto carga | 1. Click en un producto. 2. Esperar carga. | URL cambia a `/product/[slug]`. Nombre, descripción e imagen protegida visibles. | RF-02 |
| ST-04 | Paginación / carga diferida se activa con muchos productos | Staging con N+1 productos (N = `productosPorPagina`, default 24). | Botón "cargar más" o paginación visible y funcional. | RF-19 |
| ST-05 | Búsqueda difusa y confirmación Enter filtran productos | 1. Escribir consulta con typo o multi-término en campo de búsqueda y presionar Enter. | Resultados relevantes visibles, chips de sugerencias conservados, URL con `?q=`. | RF-18, RF-23 |
| ST-27 | Lista de Pedido / Carrito local y enlace WhatsApp funcionan | 1. Agregar productos al carrito desde tarjeta/detalle. 2. Abrir `CartDrawer` y revisar URL WhatsApp. | Total estimado correcto, cantidades acotadas a stock y enlace `wa.me` válido. | RF-17 |
| ST-28 | Páginas `/info`, `/terminos` y `/sitemap.xml` accesibles | 1. Navegar a `/info`, `/terminos` y `/sitemap.xml`. | Diagrama SVG visible, cláusulas LFPC navegables y XML válido con URLs públicas. | RF-01, RF-17, RF-20 |
| ST-29 | Conmutador Dark Mode persiste entre recargas | 1. Activar modo oscuro en header. 2. Recargar página. | Clase `dark` aplicada y preferencia persistida en `localStorage` (`lp:theme`). | RF-15, RNF-05 |
| ST-30 | Productos similares y vistos recientemente visibles | 1. Visitar 2 productos. 2. Consultar sección similares y vistos recientemente. | Entre 4 y 6 similares por contenido y hasta 6 vistos recientemente desde `localStorage`. | RF-21, RF-22 |
| `ST-VAR-01` | Flujo E2E completo de variantes en móvil (`360×800`, `v1.9.0`) | 1. Pulsar `"Elegir opción"` en tarjeta. 2. Seleccionar variante en modal y agregar. 3. Abrir detalle y cambiar acabado. 4. Hacer scroll y usar barra sticky. | Targets `>= 44 px`, 0 overflow horizontal, galería sincronizada, `?variante=` actualizado, carrito multi-variante y enlace `wa.me` correcto. | RF-01..RF-03, RF-17, RNF-05 |
| `ST-VAR-02` | Vista de detalle con variantes en escritorio (`1280×800`, `v1.9.0`) | 1. Abrir `/product/[slug]`. 2. Alternar variantes y verificar layout. | Split 50/50 limpio, barra sticky móvil oculta en `lg:`, cambio de variante actualiza precio, stock e imagen. | RF-02, RF-03, RNF-05 |

---

### 5.2 Flujo: Stock en Tiempo Real (RF-03, RNF-03)

| ID | Caso de prueba | Pasos | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| ST-06 | Stock en tiempo real se muestra en página de detalle | 1. Navegar a página de producto. 2. Esperar consulta a Sanity. | `StockIndicator` muestra un valor numérico (no el del build). | RF-03, RNF-03 |
| ST-07 | Cambio de stock en Sanity se refleja sin rebuild | 1. Modificar stock en Sanity Studio. 2. Recargar página de detalle (sin rebuild). | El nuevo valor de stock se muestra correctamente. | RF-03, RNF-03 |
| ST-08 | Falla de Sanity en stock muestra estado degradado graciosamente | 1. Simular fallo de red en DevTools. 2. Cargar página de detalle. | UI muestra "Stock no disponible" o similar (no error de JavaScript en consola). | RF-03 |

---

### 5.3 Flujo: Comentarios y Calificaciones (RF-06, RF-07)

| ID | Caso de prueba | Pasos | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| ST-09 | Publicar comentario válido | 1. Navegar a detalle de producto. 2. Escribir comentario de 50 chars. 3. Enviar. | Confirmación de éxito visible. Comentario pendiente en Sanity (estado de moderación). | RF-07 |
| ST-10 | Publicar comentario vacío muestra error client-side | 1. Click en "Enviar comentario" con campo vacío. | Mensaje de error visible sin hacer petición al servidor. | RF-07 |
| ST-11 | Calificar producto con 4 estrellas | 1. Click en estrella 4 en página de detalle. | Confirmación de éxito. Calificación registrada en Sanity staging. | RF-06 |
| ST-12 | Rate limiting rechaza peticiones excesivas | 1. Enviar 11 comentarios en 1 minuto desde la misma IP. | A partir del límite, se muestra mensaje de "demasiadas solicitudes". | RNF-04, Arquitectura §9.5 |
| ST-13 | XSS almacenado es prevenido | 1. Enviar comentario con payload `<script>alert(1)</script>`. | El texto se renderiza como texto plano, no se ejecuta JavaScript. | Arquitectura §10.1 |

---

### 5.4 Flujo: Enlace WhatsApp (RF-17)

| ID | Caso de prueba | Pasos | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| ST-14 | Botón WhatsApp tiene URL correcta | 1. Navegar a detalle de producto. 2. Inspeccionar href del botón. | URL contiene `wa.me/` con el número configurado y el nombre del producto en el mensaje. | RF-17 |
| ST-15 | Botón WhatsApp abre en nueva pestaña | 1. Click en botón WhatsApp (con Playwright interceptando). | Se abre nueva pestaña (atributo `target="_blank"`). | RF-17 |

---

### 5.5 Flujo: Redes Sociales (RF-05)

| ID | Caso de prueba | Pasos | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| ST-16 | Iconos de redes sociales visibles en todas las páginas | 1. Navegar a inicio. 2. Navegar a detalle. | Iconos de redes sociales visibles en header o footer en ambas páginas. | RF-05 |
| ST-17 | Cada icono social abre en nueva pestaña | 1. Inspeccionar `href` y `target` de cada icono. | `target="_blank"` y `rel="noopener noreferrer"` presentes. | RF-05 |

---

### 5.6 Flujo: Panel de Administración (RF-08, RF-09, RF-10) — [Release 2: panelControlImplementacion.md]

> [!NOTE]
> Estos casos de prueba aplican al **Release 2 (Panel de Control propio)**. En el Release 1 la administración se realiza a través de Sanity Studio.

| ID | Caso de prueba | Pasos | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| ST-18 | Acceso al panel sin sesión redirige al login | 1. Navegar a `/admin` sin estar autenticado. | Redirección a `/admin/login`. | RF-10 |
| ST-19 | Login con credenciales correctas da acceso | 1. Ingresar credenciales válidas en `/admin/login`. 2. Submit. | Redirección al panel de administración, sesión activa. | RF-08 |
| ST-20 | Login con credenciales incorrectas muestra error genérico | 1. Ingresar usuario/contraseña erróneos. | Mensaje de error genérico (no indica si el usuario existe o no). | RF-08, RNF-04 |
| ST-21 | Logout invalida la sesión | 1. Iniciar sesión. 2. Click en "Cerrar sesión". 3. Navegar a `/admin`. | Redirección a login, sesión invalidada. | RF-09 |

---

### 5.7 Flujo: SEO y Metadatos (RF-20)

| ID | Caso de prueba | Pasos | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| ST-22 | Página de inicio tiene `<title>` y `<meta description>` | 1. Inspeccionar `<head>` de la página principal. | `<title>` y `<meta name="description">` presentes y descriptivos. | RF-20 |
| ST-23 | Página de producto tiene Open Graph tags correctos | 1. Inspeccionar `<head>` de `/product/[slug]`. | `og:title`, `og:image`, `og:description` y JSON-LD con datos específicos del producto. | RF-20 |
| ST-24 | Lighthouse SEO score ≥ 90 en página principal | 1. Ejecutar Lighthouse CI en URL de Preview. | Score SEO ≥ 90. | RF-20, RNF-02 |

---

### 5.8 Flujo: Sin Autenticación para Usuarios Generales (RNF-01)

| ID | Caso de prueba | Pasos | Resultado esperado | RF/RNF |
|---|---|---|---|---|
| ST-25 | Catálogo accessible sin login | 1. Navegar al sitio en modo incógnito. 2. Navegar por el catálogo, buscar, ver detalle. | Toda la navegación funciona sin solicitar autenticación. | RNF-01 |
| ST-26 | Funciones de comentarios y calificación sin login | 1. Intentar comentar y calificar sin sesión. | Comentarios y calificaciones son posibles sin login (son funciones públicas). | RNF-01, RF-06, RF-07 |

---

### 5.9 Suite Automatizada Playwright Multi-Viewport (`mobile` `360×800`, `mobile-landscape` `844×390`, `tablet` `768×1024`, `desktop` `1280×800`, `v1.9.6`–`v1.9.7`)

> Ejecutada automáticamente contra el build SSG (`.vercel/output/static` servido por `scripts/serve-static-e2e.mjs` o `BASE_URL` en CI Preview), sin `waitForTimeout` ni omisiones silenciosas. Los perfiles `mobile`, `mobile-landscape` y `tablet` se agrupan bajo el flujo móvil/táctil (`isMobileUiProject()`), reservando la UI de escritorio exclusivamente para `>= 1024×540 px`.

| ID (`v1.9.6`–`v1.9.7`) | Spec Playwright | Flujo verificado | RF / RNF |
|---|---|---|---|
| `ST-01`..`ST-03` | `tests/e2e/deploy.spec.ts` | Carga inicial del catálogo, navegación al PDP y enlace directo `wa.me` válido | RF-01, RF-02, RF-17 |
| `ST-04`..`ST-05` | `tests/e2e/cart-whatsapp.spec.ts` | Carrito local (`localStorage`), ajuste/eliminación de piezas, WhatsApp codificado y targets táctiles `>= 44×44 px` | RF-14, RF-17, RNF-05 |
| `ST-06`..`ST-07` | `tests/e2e/variants.spec.ts` | Modal rápido de variantes en catálogo y cambio/adición de variantes en PDP | RF-02, RF-14, RF-15, RNF-05 |
| `ST-08` | `tests/e2e/search.spec.ts` | Buscador Fuse.js, estado vacío con sugerencias y botón de limpieza | RF-18, RF-23 |
| `ST-09` | `tests/e2e/filters.spec.ts` | Filtro por categoría, ordenamiento (`MobileFilterSheet` / `BaseSelect`) y restablecimiento | RF-04, RNF-05 |
| `ST-10` | `tests/e2e/theme.spec.ts` | Alternador Dark Mode (`.dark`) y persistencia en `localStorage` (`lp:theme`) | RF-15, RNF-05 |
| `ST-11` | `tests/e2e/not-found.spec.ts` | HTTP `404` real en rutas y slugs inexistentes con retorno al catálogo | RF-01, RNF-05 |
| `ST-12` | `tests/e2e/accessibility.spec.ts` | Auditoría `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`): 0 violaciones `critical`/`serious` en `/` y PDP | RNF-05 |
| `ST-13`..`ST-14` | `tests/e2e/reviews.spec.ts` | Selector de estrellas, validación cliente de reseña y envío controlado en `E2E_TARGET_ENV=staging` | RF-06, RF-07, RNF-04 |
| `ST-RESP-01`..`ST-RESP-04` | `tests/e2e/responsive.spec.ts` | Header sticky compacto en móvil horizontal (`<= 64 px`), overlays full-height sin recorte (`short-wide`: `CartDrawer` 2 columnas, `VariantQuickSelectModal` footer 1 fila, `MobileFilterSheet`), tableta vertical en flujo móvil (`768×1024`, `"Carrito de Compras"` visible, botones `>= 48 px`, `CartDrawer <= 640 px` M3), escritorio exclusivo sin solapamiento (`1280×800`) y barra sticky PDP sin overflow (`UT-RESP-01..05` en Vitest; `0` `test.skip`) | RF-01, RF-02, RF-04, RF-18, RNF-05 |

---

## 6. Pruebas de Aceptación

Las pruebas de aceptación validan que el sistema cumple con los criterios de aceptación definidos en el ERS desde la perspectiva del **usuario final** (Usuario General y Administrador). Se realizan sobre el entorno de producción o un entorno de staging idéntico.

**Ejecutor:** equipo de QA + representante del cliente (dueño de LectorPobre)  
**Entorno:** Vercel Preview de staging con datos representativos del catálogo real  
**Formato:** listas de verificación manuales + automatización con Playwright donde sea posible

---

### 6.1 Criterios de Aceptación por Módulo

#### 6.1.1 Catálogo Público (RF-01 a RF-04, RF-18 a RF-20)

| ID | Criterio de aceptación | Verificación | ¿Automatizable? |
|---|---|---|---|
| UAT-01 | Al acceder al sitio, se listan todos los productos activos. Cada tarjeta muestra imagen, nombre y estado de disponibilidad. | Visual + Playwright `expect(locator).toBeVisible()` | ✅ |
| UAT-02 | Al seleccionar un producto, se navega a una vista de detalle con descripción, imágenes y atributos. La URL es única y compartible. | Visual + verificar URL | ✅ |
| UAT-03 | El stock mostrado en la ficha de detalle refleja el valor actual en la base de datos (no el valor del último build). Se valida cambiando el stock en Sanity Studio y recargando sin rebuild. | Manual con cronómetro (< 2s de latencia) | Parcial |
| UAT-04 | El catálogo puede filtrarse por categoría. Las categorías son administrables desde Sanity Studio. | Manual + visual | ✅ |
| UAT-05 | El campo de búsqueda filtra productos por nombre y descripción en tiempo real. | Visual + Playwright | ✅ |
| UAT-06 | Con más de N productos, se activa paginación o carga diferida. El rendimiento no se degrada perceptiblemente. | Manual + Lighthouse | Parcial |
| UAT-07 | Al compartir la URL de un producto en WhatsApp, redes sociales o mensajería, se muestra una vista previa con imagen, título y descripción correctos. | Manual (compartir en WhatsApp de prueba) | ❌ |
| `UAT-VAR-01`..`04` | En `v1.9.0`: selección fluida de variantes en móvil real, edición en Studio (campos raíz ocultos cuando hay variantes + herencia de imagen), redirecciones 301 desde slugs antiguos y reseñas consolidadas en el padre. | Manual en dispositivo + `curl -I` | Parcial |

#### 6.1.2 Interacción Social (RF-06, RF-07)

| ID | Criterio de aceptación | Verificación | ¿Automatizable? |
|---|---|---|---|
| UAT-08 | El usuario puede seleccionar de 1 a 5 estrellas. La calificación actualiza el promedio visible. Se aplican medidas anti-abuso (rate limiting visible tras múltiples intentos). | Manual + visual | Parcial |
| UAT-09 | El usuario puede escribir y enviar un comentario. El comentario pasa por validación de entrada. Si hay moderación previa, el comentario no es visible hasta ser aprobado. | Manual | ❌ (depende de decisión de negocio UAT-09 abierto) |

#### 6.1.3 Conversión a Venta (RF-17)

| ID | Criterio de aceptación | Verificación | ¿Automatizable? |
|---|---|---|---|
| UAT-10 | Existe un botón "Comprar por WhatsApp" en la ficha de producto. El enlace abre WhatsApp con un mensaje prellenado que referencia el producto. | Manual con dispositivo real | ❌ |

#### 6.1.4 Panel de Administración (RF-08 a RF-16) — [R1 en Sanity Studio / R2 en Panel propio]

> [!NOTE]
> En el **Release 1**, UAT-12 a UAT-15 se validan operando directamente en Sanity Studio. UAT-11 y la re-validación completa de UAT-12 a UAT-15 contra el panel propio corresponden al **Release 2**.

| ID | Criterio de aceptación | Verificación | ¿Automatizable? |
|---|---|---|---|
| UAT-11 | El administrador puede iniciar y cerrar sesión correctamente. Credenciales inválidas muestran error genérico. | Manual | ✅ (login/logout) |
| UAT-12 | El administrador puede modificar nombre, descripción e imagen de un producto. Los cambios se reflejan en el sitio tras el rebuild automático (< 5 minutos después del webhook). | Manual con cronómetro | Parcial |
| UAT-13 | El administrador puede crear y eliminar productos. El catálogo se actualiza tras el rebuild. | Manual | Parcial |
| UAT-14 | El administrador puede visualizar el stock de todos los productos en el panel. Puede identificar productos con stock bajo o agotado. | Manual + visual | ✅ |
| UAT-15 | El administrador puede cambiar la paleta de colores del sitio desde el panel. El cambio se refleja tras rebuild. | Manual (si RF-15 está implementado) | Parcial |

#### 6.1.5 Redes Sociales (RF-05)

| ID | Criterio de aceptación | Verificación | ¿Automatizable? |
|---|---|---|---|
| UAT-16 | Los iconos de redes sociales son visibles de forma consistente. Cada icono enlaza correctamente a la red social y se abre en nueva pestaña. | Manual + visual | ✅ |

---

## 7. Pruebas No Funcionales

### 7.1 Rendimiento (RNF-02)

**Herramienta:** Google Lighthouse CI + Vercel Analytics + PageSpeed Insights  
**Frecuencia:** en cada despliegue a Preview y a producción

| ID | Métrica | Umbral | Herramienta |
|---|---|---|---|
| NF-01 | LCP (Largest Contentful Paint) | ≤ 2.5 s | Lighthouse |
| NF-02 | CLS (Cumulative Layout Shift) | ≤ 0.1 | Lighthouse |
| NF-03 | INP (Interaction to Next Paint) | ≤ 200 ms | Lighthouse |
| NF-04 | Performance Score Lighthouse | ≥ 90 en móvil | Lighthouse |
| NF-05 | Peso total de CSS (Tailwind purgeado) | ≤ 30 KB comprimido | Build output |
| NF-06 | Las animaciones CSS no degradan FPS perceptiblemente | Sin jank visual | Manual + DevTools |

### 7.2 Responsividad Móvil (RNF-05)

| ID | Caso de prueba | Viewports | Resultado esperado |
|---|---|---|---|
| NF-07 | Catálogo funcional en móvil | 320px, 375px, 414px | Tarjetas de producto apiladas, texto legible, botones clickeables con pulgar |
| NF-08 | Página de detalle legible en móvil | 375px | Imagen, descripción, stock y botón WhatsApp visibles sin scroll horizontal |
| NF-09 | Búsqueda funcional en móvil | 375px | Campo de búsqueda y resultados accesibles en móvil |
| NF-10 | Panel de administración funcional en tablet | 768px | Formularios y tablas utilizables en tablet |

**Herramienta:** Playwright con `page.setViewportSize()` + inspección manual en dispositivos físicos.

### 7.3 Accesibilidad (RNF-05 implícito, buenas prácticas)

| ID | Caso de prueba | Herramienta | Umbral |
|---|---|---|---|
| NF-11 | Lighthouse Accessibility score | Lighthouse CI | ≥ 90 |
| NF-12 | Contraste de color texto/fondo | axe-core | 4.5:1 mínimo (WCAG AA) |
| NF-13 | Navegación por teclado en catálogo y formularios | Manual + Playwright | Todos los elementos interactivos alcanzables con Tab |
| NF-14 | Atributos ARIA en componentes interactivos | axe-core en CI | 0 violaciones críticas |

### 7.4 Observabilidad (RNF-06)

| ID | Caso de prueba | Resultado esperado |
|---|---|---|
| NF-15 | El script de analítica registra visita a la página principal | Evento de visita visible en el dashboard del servicio de analítica |
| NF-16 | El script de analítica registra click en botón WhatsApp | Evento de conversión visible en analítica |
| NF-17 | Los logs de las funciones Go son visibles en el panel de Vercel | Logs estructurados sin datos sensibles |

---

## 8. Pruebas de Seguridad

Las pruebas de seguridad verifican directamente los controles definidos en la arquitectura (secciones 8, 9 y 10).

| ID | Caso de prueba | Método | Resultado esperado | Referencia arquitectura |
|---|---|---|---|---|
| SEC-01 | El bundle de JavaScript del frontend NO contiene el `SANITY_WRITE_TOKEN` | Búsqueda en `dist/**/*.js` por el valor del token | Sin resultados | §8, RNF-04 |
| SEC-02 | CORS rechaza orígenes no permitidos | `curl -H "Origin: https://atacante.com" -X POST https://lectorpobre.vercel.app/api/comment` | HTTP 403 o ausencia de headers `Access-Control-Allow-Origin` | §9.4, §10.4 |
| SEC-03 | Inyección GROQ en endpoint de búsqueda es rechazada | `GET /api/search?q=*[_type=="categoria"]` | El resultado trata la query como texto plano, no la ejecuta | §9.11 |
| SEC-04 | XSS almacenado en comentarios es prevenido | Enviar comentario con `<script>alert('xss')</script>` → verificar renderizado | El texto se escapa correctamente en el DOM | §10.1 |
| SEC-05 | Headers de seguridad HTTP están configurados | `curl -I https://lectorpobre.vercel.app` | Presencia de: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options`, `Strict-Transport-Security`, `Cross-Origin-Opener-Policy`, `Permissions-Policy` | §10.3 |
| SEC-06 | Variables de entorno de Preview son distintas de las de producción | Inspección del panel de Vercel | Tokens distintos en cada ambiente | §9.4, Arquitectura §4.4 |
| SEC-07 | Webhook de rebuild con firma inválida retorna 401 | `POST /api/webhook/rebuild` con firma HMAC incorrecta | HTTP 401, rebuild no disparado | §9.10 |
| SEC-08 | Consultas GROQ públicas no exponen campos sensibles | Inspeccionar respuesta de API pública de Sanity | No incluye campos de auditoría, notas administrativas ni precios de costo | §10.2 |
| SEC-09 | Despliegues de Preview de Vercel están protegidos | Intentar acceder a URL de Preview sin contraseña | Solicitud de contraseña o acceso denegado | §10.8 |
| SEC-10 | Rate limiting activo en endpoints de escritura | Enviar 11 peticiones POST en 1 minuto a `/api/comment` | La petición 11 retorna HTTP 429 | §9.5 |
| SEC-11 | El repositorio no contiene secrets en el historial de Git | `gitleaks detect --source . -v` en CI (descargado con verificación SHA-256) | Sin resultados con valores reales | §10.8 |
| SEC-12 | Proxy `/media` protege imágenes contra hotlink, descarga original y fuga de CDN | `GET /media?t=...&p=card` con `Sec-Fetch-Dest: document` o `Sec-Fetch-Site: cross-site`, o preset/token inválido | HTTP 403/400; respuestas exitosas incluyen `CORP: same-origin`, `X-Robots-Tag: noindex, noimageindex` y nunca exponen `cdn.sanity.io` ni `projectId` | RNF-04 |
| `SEC-SCA-01` | Auditoría de vulnerabilidades en dependencias Go | `golang/govulncheck-action@v1.1.0` (`govulncheck ./...`) fijada por SHA en job `security-sca` de CI | Bloqueante: 0 vulnerabilidades alcanzables en runtime Go | §10.8, RNF-04 |
| `SEC-SCA-02` | Auditoría de dependencias Node/npm | `pnpm audit --audit-level=high --prod` en job `security-sca` de CI *(advertencia no bloqueante con `continue-on-error: true`)* | Documentada excepción temporal exclusiva para advisories en dependencias transitivas de tooling/build SSG (`@nuxt/devtools`, `sanity`, `@vercel/nft`); **fecha de revisión obligatoria: `2027-03-14`** | §10.8, RNF-04 |

---

## 9. Entornos y Herramientas

### 9.1 Entornos de Prueba

| Entorno | Propósito | Sanity Dataset | URL |
|---|---|---|---|
| **Local (dev)** | Pruebas unitarias y desarrollo | `staging` | `localhost:3000` |
| **Vercel Preview** | Pruebas de integración, sistema y seguridad | `staging` | URL generada por Vercel |
| **Vercel Production** | Pruebas de aceptación finales, smoke tests post-deploy | `production` | `https://lectorpobre.vercel.app` *(o dominio propio configurado)* |

> **Regla crítica:** Los tests de integración y sistema NUNCA se ejecutan contra el dataset de producción. Solo los smoke tests de aceptación post-deploy son la excepción, y deben ser de solo lectura.

### 9.2 Herramientas por Nivel

| Nivel | Herramienta | Lenguaje / Entorno |
|---|---|---|
| Pruebas unitarias Go | `testing` (stdlib) + `testify/assert` | Go |
| Pruebas unitarias Vue | `Vitest` + `@vue/test-utils` (`happy-dom`) | TypeScript |
| Pruebas de integración frontend | `msw` (Mock Service Worker) | TypeScript |
| Pruebas E2E / Sistema | `Playwright` | TypeScript |
| Cobertura Go | `go test -cover` (`coverage.out`) | Go |
| Cobertura TypeScript | `Vitest --coverage` (`@vitest/coverage-v8`, `lcov.info`) | TypeScript |
| Calidad y SAST | `SonarQube Cloud` (`SonarSource/sonarqube-scan-action`) | Go / TypeScript |
| Detección de secretos | `Gitleaks` (verificado con SHA-256 en CI) | CLI |
| Análisis de accesibilidad | `axe-core` (integrado en Playwright) | TypeScript |
| Rendimiento | Lighthouse CI (`lhci`, `.github/workflows/lighthouse.yml`) | Node.js / CI |
| Análisis de seguridad de deps | `govulncheck` (Go) + `pnpm audit` | Go / Node.js |

### 9.3 Integración Continua

Pipeline real implementado en `.github/workflows/ci.yml`:

```yaml
jobs:
  test-backend:
    steps:
      - run: go test ./... -v -cover -coverprofile=coverage.out
      - run: go vet ./...

  test-frontend:
    steps:
      - run: pnpm install --frozen-lockfile
      - run: gitleaks detect --source . -v
      - run: pnpm exec vue-tsc --noEmit
      - run: pnpm run test:coverage
      - run: pnpm exec sanity schema extract && pnpm exec sanity typegen generate && git diff --exit-code ../types/sanity.ts # IT-SANITY-01
      - run: pnpm run generate

  sonarcloud:
    needs: [test-backend, test-frontend]
    # Ejecuta SonarSource/sonarqube-scan-action con cobertura Go y Frontend

  integration-tests:
    needs: [test-backend, test-frontend]
    steps:
      - run: pnpm run test:integration # IT-SANITY-02, IT-SANITY-03 contra staging

  e2e-tests:
    needs: [test-backend, test-frontend]
    steps:
      - run: pnpm exec playwright test # contra VERCEL_PREVIEW_URL
```

---

## 10. Criterios de Entrada y Salida

### 10.1 Criterios de Entrada (para iniciar las pruebas)

| Nivel | Criterios de entrada |
|---|---|
| Unitarias | El código compila sin errores. El entorno de testing local está configurado. |
| Integración | Dataset de staging de Sanity.io disponible. Variables de entorno de staging configuradas. |
| Sistema | Despliegue en Vercel Preview exitoso. Dataset de staging con datos representativos cargados. |
| Aceptación | Despliegue en staging idéntico a producción. Representante del cliente disponible. |

### 10.2 Criterios de Salida (para considerar las pruebas exitosas)

| Nivel | Criterios de salida |
|---|---|
| **Unitarias Go** | ≥ 80% de cobertura en handlers. ≥ 75% en middleware y utilidades. 0 tests fallidos. |
| **Unitarias Vue/TS** | ≥ 70% de cobertura en composables. ≥ 40% en componentes. 0 tests fallidos. |
| **Integración** | 100% de casos IT-01 a IT-17 pasan. 0 secretos expuestos detectados. |
| **Sistema** | 100% de casos ST aplicables pasan (Release 1: ST-01 a ST-17 y ST-22 a ST-26; ST-18 a ST-21 corresponden al Release 2). Performance Score ≥ 90 en Lighthouse. 0 violaciones críticas de accesibilidad. |
| **Aceptación** | 100% de criterios UAT aplicables al release aprobados por el cliente (Release 1: UAT-01 a UAT-10 y UAT-16; UAT-12 a UAT-15 validados contra Sanity Studio. UAT-11 y re-validación de UAT-12..15 corresponden al Release 2). 0 defectos de severidad alta o crítica abiertos. |
| **Seguridad** | 100% de pruebas SEC-01 a SEC-12 pasan. 0 vulnerabilidades críticas en `pnpm audit` o `govulncheck`. |

### 10.3 Clasificación de Defectos

| Severidad | Definición | ¿Bloquea el release? |
|---|---|---|
| **Crítico** | Falla de seguridad (exposición de token, XSS, CORS `*`), pérdida de datos, caída total del sistema | ✅ Sí |
| **Alto** | Funcionalidad principal rota (RF Must no funciona), error sin recovery en flujo principal | ✅ Sí |
| **Medio** | Funcionalidad parcialmente rota, UI con problemas visuales significativos, RF Should no funciona | ⚠️ Depende |
| **Bajo** | Problemas cosméticos menores, RF Could no funciona, mejoras de UX | ❌ No |

---

## 11. Matriz de Trazabilidad RF/RNF → Pruebas

| Requisito | Pruebas Unitarias | Pruebas Integración | Pruebas Sistema | Pruebas Aceptación |
|---|---|---|---|---|
| RF-01 (Catálogo) | UT-VUE-10, UT-VUE-22, `infoAndTerms.test.ts`, `UT-VAR-01`, `UT-SKEL-01`, `UT-SKEL-02`, `UT-REF-01` | IT-15, IT-16, `IT-VAR-01` | ST-01, ST-11 *(E2E 404)*, ST-28, `ST-VAR-01` | UAT-01, `UAT-VAR-01` |
| RF-02 (Detalle producto) | UT-VUE-10, `ProductDetail.test.ts`, `UT-VAR-01`, `UT-SKEL-01`, `UT-SKEL-02`, `UT-SKEL-03`, `UT-REF-06`, `UT-REF-07`, `UT-REF-08` | IT-17, `IT-VAR-02` | ST-03, `ST-06..07` *(E2E variantes)*, `ST-VAR-01`, `ST-VAR-02` | UAT-02, `UAT-VAR-01` |
| RF-03 (Stock real) | UT-VUE-01 a 04, UT-VUE-14, 15, `UT-VAR-04` | IT-07, `IT-SANITY-05` | ST-06, ST-07, ST-08, `ST-VAR-01` | UAT-03 |
| RF-04 (Categorías, subcategorías, orden y precio) | `useCatalog.test.ts`, `catalogFilters.test.ts`, `PC-UT-ORD-*`, `PC-UT-PRC-*`, `PC-UT-MSUB-*`, `UT-REF-02`, `UT-REF-04`, `UT-UI-SHEET-02..04` | IT-SANITY-02 | ST-02, ST-09 *(E2E filtros)*, `PC-ST-CAT-01`, `PC-ST-MSUB-01` | UAT-04 |
| RF-05 (Redes sociales) | UT-VUE-16, `layout.test.ts` | IT-SANITY-04 | ST-16, ST-17 | UAT-16 |
| RF-06 (Calificación) | UT-GO-05 a 07, UT-GO-15, 16, UT-GO-30, UT-VUE-08, 09, 12, `CommentsModal.test.ts`, `UT-REF-05`, `UT-UI-SHEET-04` | IT-02, IT-10, IT-SANITY-02, `IT-SANITY-07` | ST-11, ST-12, `ST-13..14` *(E2E reseñas)* | UAT-08 |
| RF-07 (Comentarios) | UT-GO-01 a 04, UT-GO-11 a 14, UT-GO-30, UT-VUE-05 a 07, 17, `CommentsModal.test.ts`, `UT-UI-SHEET-04` | IT-01, IT-08, IT-09, IT-SANITY-02, `IT-SANITY-06` | ST-09, ST-10, ST-13, `ST-13..14` *(E2E reseñas)* | UAT-09 |
| RF-08 (Login admin) | `PC-UT-01..03` *(Release 2)* | — | ST-19, ST-20 *(Release 2)* | UAT-11 *(Release 2)* |
| RF-09 (Logout admin) | `PC-UT-04` *(Release 2)* | `PC-IT-01` *(Release 2)* | ST-21 *(Release 2)* | UAT-11 *(Release 2)* |
| RF-10 (Panel admin) | — | — | ST-18 *(Release 2)* | UAT-11 *(Release 2)* |
| RF-11 (Editar producto) | — | — | — | UAT-12 *(R1: Studio / R2: Panel)* |
| RF-12 (Imagen producto) | — | — | — | UAT-12 *(R1: Studio / R2: Panel)* |
| RF-13 (Crear/eliminar producto) | — | — | — | UAT-13 *(R1: Studio / R2: Panel)* |
| RF-14 (Stock admin y CSV) | `PC-UT-CSV-*` *(Release 2)* | `PC-IT-CSV-01` *(Release 2)* | `ST-04..07` *(E2E carrito/variantes)* | UAT-14 *(R1: Studio / R2: Panel)* |
| RF-15 (Paleta y Dark Mode) | `palette.test.ts`, `useTheme.test.ts`, `layout.test.ts`, `UT-UI-SHEET-01..03` | IT-SANITY-04 | ST-10 *(E2E tema)*, ST-29 | UAT-15 |
| RF-16 (Variantes y patrón) | `variant.test.ts`, `design-tokens.test.ts` | IT-SANITY-04 | — | UAT-15 |
| RF-17 (WhatsApp y carrito) | UT-TS-01, 02, UT-VUE-11, `infoAndTerms.test.ts`, `UT-UI-SHEET-03` | — | ST-04, ST-05 *(E2E carrito/WA)*, ST-14, ST-15, ST-27, ST-28 | UAT-10 |
| RF-18 (Búsqueda difusa) | UT-GO-08 a 10, 17, `search.test.ts` (`UT-BUS-01..10`), `UT-REF-02`, `UT-REF-04` | IT-05, IT-06, IT-11, `IT-API-GROQ-01` | ST-05, ST-08 *(E2E búsqueda)*, `PC-ST-SRCH-01` | UAT-05 |
| RF-19 (Paginación) | `useCatalog.test.ts`, `UT-REF-03` | IT-SANITY-04 | ST-04 | UAT-06 |
| RF-20 (SEO/OG/Sitemap) | `sitemap.test.ts`, `structuredData.test.ts` | IT-16 | ST-22, ST-23, ST-24, ST-28 | UAT-07 |
| RF-21 (Similares y destacado) | `recommendations.test.ts` (`UT-REC-01..12`), `recentlyViewed.test.ts`, `UT-REF-01` | — | ST-30 | — |
| RF-22 (Vistos recientemente) | `recentlyViewed.test.ts` (`UT-VUE-18..21`) | — | ST-30 | — |
| RF-23 (Palabras clave y sinónimos) | `search.test.ts`, `recommendations.test.ts`, `UT-REF-07` | IT-SANITY-03, IT-SANITY-04 | ST-05, ST-08 *(E2E búsqueda)* | — |
| RNF-01 (Sin auth usuarios) | — | — | ST-25, ST-26 | — |
| RNF-02 (Rendimiento UI) | UT-GO-27, `UT-SKEL-01`, `UT-SKEL-02`, `UT-SKEL-03`, `UT-REF-01`, `UT-REF-02`, `UT-REF-06`, `UT-REF-08` | — | NF-01 a NF-06 | — |
| RNF-03 (Stock tiempo real) | UT-VUE-01 a 04 | IT-07 | ST-06, ST-07 | UAT-03 |
| RNF-04 (Seguridad y `/media`) | UT-GO-18 a 30, `UT-GO-RACE-01`, `UT-GO-RL-CONC-01`, UT-VUE-22 | IT-03, IT-04, IT-06, `IT-CONTRACT-01`, `IT-API-*`, `IT-SANITY-06..07` | ST-12, ST-20, SEC-01 a SEC-12, `SEC-SCA-01..02` | — |
| RNF-05 (Responsividad y a11y) | UT-VUE-13, UT-VUE-23, `UT-SKEL-02`, `UT-SKEL-03`, `CommentsModal.test.ts`, `UT-REF-01..04`, `UT-REF-06..08`, `UT-UI-SHEET-01..04` | — | NF-07 a NF-14, `ST-04..ST-12` *(E2E dual viewport + axe-core)* | — |
| RNF-06 (Analítica Plausible) | `useAnalytics.test.ts` | — | NF-15 a NF-17 | — |
| RNF-07 (Costo $0 / perf búsqueda) | `search.test.ts`, `recommendations.test.ts` (`NF-BUS-03`) | — | NF-04, ST-05 | — |
| RNF-08 (Extensibilidad adaptadores) | `search.test.ts`, `recommendations.test.ts` | — | — | — |

---

*Última actualización: Diciembre 2026 · Aplica a LectorPobre ERS v1.5 (`v1.9.6` Rendimiento móvil P0 + Hardening de Pruebas/OWASP Fases 1–5) · Reutilizable para Release 2 (Panel de Control)*
*Este plan debe revisarse cuando se agreguen requisitos al ERS o cambien las decisiones de arquitectura.*
