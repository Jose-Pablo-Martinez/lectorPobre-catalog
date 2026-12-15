# Plan de Implementación — Versión `1.9.6`: Mejoras de Pruebas (`tests/`, Fases 1–5) y Optimización de Rendimiento Móvil

> **Versión del plan:** 1.0 *(Especificación técnica lista para ejecución por bloques)*  
> **Versión objetivo del catálogo:** `v1.9.6` *(Sobre `v1.9.5` / commit base `51f1f1b`)*  
> **Repositorio destino:** `c:\Users\j_pab\Documents\dev\lectorPobre`  
> **Rama activa:** `improveperf-test` → PR a `develop` → `main`  
> **Documentos base:** [planMejorasPruebas_OWASP_LectorPobre.md](file:///c:/Users/j_pab/Documents/dev/infoLectorPobre/planMejorasPruebas_OWASP_LectorPobre.md) (Fases 1–5) · [VyV_LectorPobre.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/VyV_LectorPobre.md) (v1.6) · [DEVELOPMENT_GUIDELINES.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/DEVELOPMENT_GUIDELINES.md) · [AGENTS.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/AGENTS.md) · [lighthouse-audit](file:///c:/Users/j_pab/Documents/dev/lectorPobre/.agents/skills/lighthouse-audit/SKILL.md) · [lighthouserc.cjs](file:///c:/Users/j_pab/Documents/dev/lectorPobre/lighthouserc.cjs) · [lighthouse.yml](file:///c:/Users/j_pab/Documents/dev/lectorPobre/.github/workflows/lighthouse.yml) · [ci.yml](file:///c:/Users/j_pab/Documents/dev/lectorPobre/.github/workflows/ci.yml)

> [!NOTE]
> **Delimitación de alcance (`v1.9.6` vs. Release 2):**
> - Este plan cubre exclusivamente las **Fases 1 a 5** de `planMejorasPruebas_OWASP_LectorPobre.md` más la **remediación de rendimiento móvil y accesibilidad PDP (`P0`)** detectada en Lighthouse CI y Google PageSpeed Insights.
> - La **Fase 6** (complementos OWASP ZAP Active Scan ↔ Rate Limiting, E2E de seguridad de sesión `PC-ST-SEC-*`, CORS multi-dominio `PC-IT-CORS-*`, fixtures de seguridad `tests/fixtures/security/` y ZAP Baseline en catálogo público `PC-SEC-ZAP-04`) corresponde al **Release 2 (`v2.0.0`)** y queda documentada a detalle en [panelControlImplementacion.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/planesImplementacion/panelControlImplementacion.md) (`P7.1.6`).
> - **Pruebas de carga (`k6`):** descartadas para este proyecto por su arquitectura Jamstack SSG + Vercel Functions *stateless* con autoescalado y rate limiting por IP (sin valor real en el SLO).

---

## Tabla de Contenido

1. [Diagnóstico Integral (`tests/` y Rendimiento Móvil)](#1-diagnóstico-integral-tests-y-rendimiento-móvil)
2. [Mapa Completo de Archivos (Nuevos y Modificados)](#2-mapa-completo-de-archivos-nuevos-y-modificados)
3. [Especificación Técnica Exacta por Bloque y Fase (`P0`, `F1`, `F2`, `F5`, `F4`, `F3`)](#3-especificación-técnica-exacta-por-bloque-y-fase)
4. [Estrategia de Ejecución, Comandos de Verificación y Quality Gates](#4-estrategia-de-ejecución-comandos-de-verificación-y-quality-gates)
5. [Secuencia Sugerida de Commits Atómicos Manuales, Changelog y Etiquetas PR](#5-secuencia-sugerida-de-commits-atómicos-manuales-changelog-y-etiquetas-pr)

---

## 1. Diagnóstico Integral (`tests/` y Rendimiento Móvil)

### 1.1 Diagnóstico de `tests/` y Pipeline CI (Estado Real Verificado)

| Área | Estado actual en repositorio | Brechas y riesgos detectados |
|---|---|---|
| `tests/e2e/` | `1` archivo ([deploy.spec.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/tests/e2e/deploy.spec.ts), `2,650` bytes) con `3` tests (`ST-01`..`ST-03`) | **Falsos positivos:** `ST-02` y `ST-03` envuelven aserciones en `if ((await firstCardLink.count()) > 0)` y `if ((await whatsappBtn.count()) > 0)`. **Omisión silenciosa:** `test.skip(process.env.CI === 'true' && !process.env.BASE_URL, ...)` salta toda la suite si falta `VERCEL_PREVIEW_URL`. Además, [playwright.config.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/playwright.config.ts) solo define un proyecto (`chromium` `Desktop Chrome`), sin viewport móvil `360×800`, sin `webServer` local y sin `@axe-core/playwright`. |
| `tests/integration/` | `1` archivo ([sanity-schemas.integration.test.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/tests/integration/sanity-schemas.integration.test.ts), `12,833` bytes) con `14` tests (`IT-SANITY-02`, `03`, `05`) | Solo consulta Sanity `staging` en modo lectura; aserciones sobre datos vivos (ej. `count(*[_type == "configuracionGlobal"]) === 1`) son frágiles ante ediciones en `staging`. Faltan: **contrato de códigos de error Go ↔ TypeScript**, **integración HTTP de handlers Go** (`httptest.NewServer` con CORS, `405`, `Content-Type`, `MaxBytesReader`, `DisallowUnknownFields`, HMAC, rate limit, `500` upstream, GROQ), y **mutaciones controladas en `staging`** (`IT-SANITY-06`, `IT-SANITY-07`). |
| `tests/fixtures/` | **No existe** | Objetos de `Producto`, variantes y `ConfiguracionGlobal` duplicados en los `35` archivos de `tests/unit/` (destacan `components.test.ts` `38 KB`, `ProductDetail.test.ts` `32 KB`, `useCatalog.test.ts` `28 KB`, `search.test.ts` `21 KB`, `CatalogControls.test.ts` `20 KB`), elevando el riesgo de duplicación (`> 1 %` CPD) y desalineación con `types/sanity.ts`. |
| Backend Go (`api/` y `pkg/`) | `5` suites de handler + `6` suites de `pkg/` | En [ci.yml](file:///c:/Users/j_pab/Documents/dev/lectorPobre/.github/workflows/ci.yml) `go test ./...` corre **sin `-race`** pese a existir estado compartido en `DefaultRateLimiter` (`pkg/middleware/ratelimit.go`), `cooldownMu` (`api/webhook/rebuild.go`) y variables de inyección de test (`commentSanityWriter`, `ratingSanityWriter`, `defaultSanitySearcher`, `mediaRateLimiter`). Adicionalmente, `api/comment/comment.go:45` y `api/rating/rating.go:46` decodifican JSON **sin `DisallowUnknownFields()`**, y las respuestas `405` (`pkg/handlers/response.go:59`, `api/search/search.go:56`, `api/webhook/rebuild.go:87`) omiten la cabecera `Allow`. |
| SCA en CI | **Ausente** | `govulncheck` y `pnpm audit` están documentados en `VyV_LectorPobre.md` pero no implementados en `.github/workflows/ci.yml`. |

### 1.2 Diagnóstico de Rendimiento Móvil (Lighthouse CI vs. Google PageSpeed Insights)

#### Comparativa de resultados observados

| Métrica | `/` PageSpeed Insights (Móvil) | `/` Lighthouse CI (`ubuntu-24.04`, Moto G Power Slow 4G) | `/product/llavero-de-psycho-clown` Lighthouse CI (Móvil) |
|---|---|---|---|
| **Performance** | **94** | **84** (`0.84, 0.84, 0.79`) — **Falla** (`>= 0.90`) | **89** (`0.89, 0.89, 0.89`) — **Falla** (`>= 0.90`) |
| **FCP** | `0.9 s` | `1.4 s` | `1.1 s` |
| **LCP** | **`3.0 s`** *(naranja)* | **`3.3 s`** *(naranja; TTFB 150ms, Load delay 250ms, Load duration 420ms, Render delay 30ms)* | **`2.9 s`** *(naranja; TTFB 150ms, Load delay 40ms, Load duration 140ms, Render delay 50ms)* |
| **TBT** | `70 ms` | **`370 ms`** *(naranja; 6 tareas largas)* | **`290 ms`** *(naranja; 7 tareas largas, máx. 219 ms)* |
| **CLS** | `0` | `0` | **`0.003`** *(StockIndicator `DISPONIBLES`)* |
| **Speed Index** | `0.9 s` | `1.5 s` | `1.1 s` |
| **Accessibility** | `100` | `100` | **`96`** *(contraste en `<p class="font-sans text-xs text-zinc-500 ...">` de `SimilarProducts.vue`)* |
| **Best Practices / SEO** | `100` / `100` | `100` / `100` | `100` / `100` |

#### Veredicto técnico: ¿Optimizar código o cambiar banderas de Lighthouse?

> [!IMPORTANT]
> **Conclusión verificada en código y build SSG real (`.vercel/output/static/`):**
> **El fallo se debe principalmente a 6 problemas reales en el código fuente, NO a una mala configuración de banderas.**
> 1. **NO cambiar `lighthouserc.cjs` a modo Desktop ni bajar `minScore: 0.90`:** el proyecto es Mobile-First (`RNF-02`, `RNF-05`) y el propio Google PageSpeed Insights móvil marca **`LCP = 3.0 s`** (naranja, por encima del umbral `2.5 s`). Ocultar el problema cambiando la bandera de Lighthouse rompería el objetivo de calidad real en smartphones.
> 2. **Por qué PSI marca `94` (`TBT 70 ms`) y LHCI marca `84` (`TBT 370 ms`):** los runners gratuitos `ubuntu-24.04` de GitHub Actions tienen CPU virtual compartida más lenta, por lo que `cpuSlowdownMultiplier: 4` de Lighthouse amplifica las tareas largas de hidratación Vue (`Dpp_FV2m.js` / `Caibo163.js`) y las reevaluaciones de estilo en móvil. Al corregir las 6 causas en código, tanto LHCI como PSI deben quedar holgadamente en **`>= 90`** (objetivo `>= 93–96` en PSI y `>= 90–94` en LHCI). Solo si tras corregir los 6 puntos persistiera una variación aislada por CPU compartida del runner (con PSI móvil `>= 96` y `LCP < 2.5 s`), se evaluaría calibrar explícitamente los parámetros de throttling del runner sin relajar la auditoría móvil.

#### Las 6 causas raíz verificadas en el código fuente

1. **Imágenes sin variantes responsivas (`srcset`/`sizes`) en `/media` ni en `logo.webp` (`262.3 KiB` ahorro en `/`, `135.8 KiB` en PDP, `251.1 KiB` en PSI):**
   - [pkg/media/proxy.go](file:///c:/Users/j_pab/Documents/dev/lectorPobre/pkg/media/proxy.go#L45-L50) solo expone `thumb (160)`, `card (600)`, `detail (800)` y `og (1200)`.
   - [useProductCardState.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/composables/catalog/useProductCardState.ts#L116-L120) y [ProductCard.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/ProductCard.vue#L68-L69) sirven `600×600` (`p=card`, `31–41 KiB` c/u) aunque en móvil se renderizan a `319×319` (`ProductCard`) o `189×189` (`FeaturedProductCard`). En PDP, [ProductGallery.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/ProductGallery.vue#L52) sirve `800×800` (`p=detail`, `36.2 KiB`) cuando en móvil se muestra a `662×662`.
   - `public/logo.webp` (`244×224`, `16.8 KiB`) excede `107×98` en móvil y admite mayor compresión (`15.1 KiB` de ahorro reportados).
2. **Contención de ancho de banda en `/` por 4 recursos `fetchpriority="high"` simultáneos:**
   - Compiten al mismo tiempo en Slow 4G: [layouts/default.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/layouts/default.vue#L170) (`logo.webp`), [FeaturedProductCard.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/FeaturedProductCard.vue#L85), y las 2 primeras tarjetas de [pages/index.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/pages/index.vue#L497) (`:priority="paginaActual === 1 && index < 2"`). Esto agrega `250 ms` de *Resource load delay* y `420 ms` de *Resource load duration* al elemento LCP real (`Llavero de L.A. Park` / `Sticker de Kemalito`).
3. **Bug real de contexto SSG en `plugins/palette.ts` y `plugins/variant.ts` (verificado en `.vercel/output/static/index.html`):**
   - Inspeccionando el HTML prerenderizado real generado por `pnpm run generate`:
     - `<style id="lector-pobre-palette">` **NO está presente** (`Has lector-pobre-palette: False`).
     - El tag raíz es `<html  lang="es">` **sin clase `variante-*`**.
   - **Causa exacta:** en [plugins/palette.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/plugins/palette.ts#L199-L221) y [plugins/variant.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/plugins/variant.ts#L104-L120), `useHead(...)` se llama **después** de `await fetchGlobalConfigSafe(...)` sin envolver la llamada con `nuxtApp.runWithContext(...)`. En Nuxt 3, tras un `await` en un plugin async, se pierde el contexto de la instancia activa y `useHead` no se inyecta en el HTML SSG.
   - **Triple impacto negativo en móvil:** (a) `hasHydratedPaletteStyle()` y `hasHydratedVariantClass()` devuelven `false` en el cliente; (b) ambos plugins disparan en segundo plano **2 consultas HTTP redundantes a `rbrk7xv9.api.sanity.io`** visibles en la sección *3rd parties* de Lighthouse; (c) al llegar la respuesta y agregar `.variante-moderno` tarde a `<html>`, se dispara `transition: box-shadow` sobre todas las tarjetas visibles, generando **`Avoid non-composited animations: 12 animated elements`** y **`Style & Layout: 297 ms`**.
4. **Bundle JS de entrada pesado (`127.7 KiB` transfer / `361.7 KB` sin comprimir en `Dpp_FV2m.js`; `67.8 KiB` sin usar) y `TBT 290–370 ms`:**
   - [composables/useSanityImage.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/composables/useSanityImage.ts#L10) importa estáticamente `createImageUrlBuilder` de `@sanity/image-url` (verificado dentro del chunk de entrada `Dpp_FV2m.js`), aunque en producción (`useImageProxy === true`) nunca se ejecuta en el navegador.
   - [layouts/default.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/layouts/default.vue#L15-L16) importa estáticamente `CartDrawer.vue` y `VariantQuickSelectModal.vue`; [pages/index.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/pages/index.vue#L18) importa estáticamente `MobileFilterSheet.vue`; y [pages/product/[slug].vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/pages/product/%5Bslug%5D.vue#L28) importa `CommentForm.vue` de forma síncrona pese a estar fuera del primer viewport móvil o cerrados inicialmente.
5. **Animaciones no compuestas y `CLS 0.003` en PDP:**
   - [ProductCard.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/ProductCard.vue#L54) (`transition-all`) y [assets/css/global.css](file:///c:/Users/j_pab/Documents/dev/lectorPobre/assets/css/global.css#L91-L117) animan `box-shadow` (propiedad no compuesta en GPU).
   - En PDP, [useStock.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/composables/useStock.ts#L124-L157) cambia `cargando.value = true` al montar (`onMounted`), haciendo que [StockIndicator.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/StockIndicator.vue#L26-L69) cambie su etiqueta de `"Disponibles"` a `"Verificando disponibilidad"` (más ancha, con `Loader2 animate-spin` y `transition-colors` sobre `border-*-color` y `color`), provocando el **`CLS 0.003`** y la alerta de animaciones no compuestas en `<output data-testid="stock-disponible">`.
   - `<NuxtLoadingIndicator>` en [app.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/app.vue#L3-L7) también es reportado por animación no compuesta cuando la barra inicia/termina.
6. **Caída de Accesibilidad a `96` en PDP:**
   - [SimilarProducts.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/SimilarProducts.vue#L132) usa `text-zinc-500` sobre `--color-brand-fondo: #edf8f1` (`Recomendaciones por temática, técnica artesanal y categoría`), por debajo de `4.5:1` en WCAG 2.2 AA.

### 1.3 Metas Cuantitativas e Invariantes de `v1.9.6`

| Métrica / Gate | Estado base (`51f1f1b`) | Meta `v1.9.6` |
|---|---|---|
| Performance Móvil LHCI (`/` y `/product/*`) | `84` y `89` | **`>= 90`** en todas las corridas (`LCP <= 2.5 s`, `TBT <= 200 ms`, `CLS <= 0.001`) |
| Accessibility LHCI (`/` y `/product/*`) | `100` y `96` | **`100`** en ambas rutas (0 violaciones axe `serious`/`critical`) |
| Consultas redundantes a `sanity.io` en hidratación | `2` por página (`palette` + `variant`) | **`0`** en build SSG hidratado |
| `go test ./... -race` y SCA (`govulncheck`, `pnpm audit`) | Sin `-race`, sin SCA en CI | **`0` data races**, **`0` CVEs `high`/`critical`** |
| Suite E2E Playwright (`mobile` `360×800` + `desktop` `1280×800`) | `3` tests condicionales (1 viewport) | **`12`+ specs activas (`ST-01`..`ST-12`)**, 0 omisiones silenciosas |
| Contratos e Integración (`Go` + `TypeScript` + `staging`) | Solo `14` tests GROQ lectura | Contrato Go↔TS + `12` casos HTTP `httptest.NewServer` + `staging` estable con seed/cleanup |
| Cobertura código nuevo / Duplicación / SonarQube | Gate `>= 85 %` (meta `>= 90 %`) | **`>= 90 %` cobertura**, **`< 1 %` duplicación**, **`0` issues SonarQube** |

---

## 2. Mapa Completo de Archivos (Nuevos y Modificados)

### Orden óptimo de ejecución por dependencias

```mermaid
flowchart LR
    P0["Bloque P0: Perf Móvil + A11y"] --> F1["Fase 1: CI SCA + Go -race"]
    F1 --> F2["Fase 2: Fix E2E + Dual Viewport"]
    F2 --> F5["Fase 5: tests/fixtures/ + testdata"]
    F5 --> F4["Fase 4: Integración Go/TS/Staging"]
    F5 --> F3["Fase 3: Ampliación E2E + Axe"]
    F4 --> DOC["Cierre: VyV_LectorPobre.md + CHANGELOG.md"]
    F3 --> DOC
```

| Archivo | Acción | Bloque / Fase | Responsabilidad |
|---|---|---|---|
| `pkg/media/proxy.go`, `pkg/media/proxy_test.go` | Modificar | P0.1 | Agregar presets cerrados móviles `card_sm` (`360×360`) y `detail_sm` (`540×540`) con pruebas unitarias |
| `composables/useSanityImage.ts`, `components/ProtectedImage.vue` | Modificar | P0.1, P0.4 | Soporte `srcset`/`sizes` seguro, y lazy/tree-shaking de `@sanity/image-url` fuera del cliente cuando `useImageProxy` es `true` |
| `composables/catalog/useProductCardState.ts`, `components/ProductCard.vue`, `components/FeaturedProductCard.vue`, `components/ProductGallery.vue` | Modificar | P0.1, P0.2, P0.5 | Emitir `srcset`/`sizes` en tarjetas y detalle; `fetchpriority="high"` exclusivo para el candidato LCP real; quitar `transition-all` / `box-shadow` |
| `public/logo.webp`, `public/logo-1x.webp` (opcional), `layouts/default.vue` | Modificar | P0.1, P0.2, P0.4 | Recomprimir `logo.webp` para `107×98`/`244×224`, quitar `fetchpriority="high"` del logo, diferir `CartDrawer` y `VariantQuickSelectModal` (`defineAsyncComponent`) |
| `plugins/palette.ts`, `plugins/variant.ts` | Modificar | P0.3 | Preservar contexto Nuxt con `nuxtApp.runWithContext(...)` antes de `useHead` tras `await` en SSG |
| `composables/useStock.ts`, `components/StockIndicator.vue`, `components/ProductCardSkeleton.vue`, `components/ProductDetailSkeleton.vue`, `assets/css/global.css` | Modificar | P0.4, P0.5 | Refresco silencioso de stock cuando ya existe valor SSG inicial (eliminando `CLS 0.003`); transiciones GPU-friendly (`transform`/`opacity`) y shimmer GPU-only en skeletons |
| `pages/index.vue`, `pages/product/[slug].vue`, `components/SimilarProducts.vue` | Modificar | P0.2, P0.4, P0.6 | Ajustar `priority` en rejilla, carga diferida de `MobileFilterSheet` / `CommentForm`, y contraste `text-zinc-600 dark:text-slate-300` en `SimilarProducts.vue` |
| `.github/workflows/ci.yml` | Modificar | Fase 1, Fase 2 | Job `security-sca` (`govulncheck` + `pnpm audit`), `-race` en `test-backend`, acciones fijadas por SHA completo, y `e2e-tests` sin omisión silenciosa |
| `pkg/middleware/ratelimit_test.go`, `api/*/*.go`, `pkg/handlers/response.go` | Modificar | Fase 1, Fase 4 | `UT-GO-RL-CONC-01`, `sync.Mutex` en setters de test si aplica bajo `-race`, `DisallowUnknownFields()` unificado y cabecera `Allow` en `405` |
| `playwright.config.ts`, `tests/e2e/deploy.spec.ts` | Modificar | Fase 2 | Proyectos `mobile` (`360×800`) y `desktop` (`1280×800`), `webServer` SSG local cuando falte `BASE_URL`, aserciones estrictas sin `if (count > 0)` |
| `tests/fixtures/**` (`index.ts`, `products.ts`, `variants.ts`, `globalConfig.ts`, `categories.ts`, `comments.ts`, `api/*.ts`) y `api/*/testdata/*.json` | Crear | Fase 5 | Fábricas tipadas con `satisfies` (`test-fixture-*`), payloads API y fixtures HMAC generados en runtime; migración incremental de tests unitarios duplicados |
| `tests/integration/error-codes-contract.integration.test.ts` | Crear | Fase 4 | Contrato bidireccional `pkg/constants/errorcodes.go` ↔ `types/api.ts` |
| `api/integration_http_test.go` *(o tests `*_integration_test.go` en `api/`)* | Crear | Fase 4 | Suite HTTP extremo a extremo con `httptest.NewServer` + Sanity mock (`IT-API-CORS-01..03`, `METHOD-01`, `CT-01`, `SIZE-01`, `FIELDS-01`, `HMAC-01..02`, `RL-01`, `ERR-01`, `GROQ-01`) |
| `tests/integration/sanity-schemas.integration.test.ts` | Modificar | Fase 4 | Seed/cleanup determinista `test-fixture-*` en `beforeAll`/`afterAll` + `IT-SANITY-06` y `IT-SANITY-07` contra `staging` |
| `package.json`, `tests/e2e/*.spec.ts` (`cart-whatsapp`, `variants`, `search`, `filters`, `theme`, `not-found`, `accessibility`, `reviews`) | Modificar / Crear | Fase 3 | Agregar `@axe-core/playwright` e implementar `ST-04`..`ST-12` (+ `ST-13`..`ST-14` solo `staging`) con validación táctil `>= 44×44 px` |
| `docs/VyV_LectorPobre.md`, `CHANGELOG.md` | Modificar | Cierre | Actualizar matriz de trazabilidad con nuevos IDs (`v1.7`) y notas de `v1.9.6` |

---

## 3. Especificación Técnica Exacta por Bloque y Fase

### Bloque P0 — Optimización de Rendimiento Móvil y Accesibilidad PDP (`RNF-02`, `RNF-05`)

#### P0.1 Imágenes responsivas (`srcset`/`sizes`) en `/media` y optimización de `logo.webp`

1. **Ampliar presets cerrados en `pkg/media/proxy.go`:**
   - Mantener lista blanca cerrada (sin parámetros arbitrarios `w`/`h` desde la query para preservar protección anti-SSRF/anti-descarga HD):
     - `thumb`: `160×160`, `q=75`, `fit="max"`
     - `card_sm`: `360×360`, `q=75`, `fit="max"` *(móvil `1x` y `FeaturedProductCard`)*
     - `card`: `600×600`, `q=75`, `fit="max"` *(escritorio / pantallas HiDPI)*
     - `detail_sm`: `540×540`, `q=78`, `fit="max"` *(PDP móvil)*
     - `detail`: `800×800`, `q=78`, `fit="max"` *(PDP escritorio / retina)*
     - `og`: `1200×630`, `q=80`, `fit="crop"`, `PublicCrossOrigin: true`
   - Actualizar `pkg/media/proxy_test.go` validando `card_sm` y `detail_sm` y rechazo de presets fuera de mapa.
2. **Soporte `srcset` en `composables/useSanityImage.ts` y `components/ProtectedImage.vue`:**
   - Añadir tipo `ImagePreset = 'thumb' | 'card_sm' | 'card' | 'detail_sm' | 'detail' | 'og'` y helper `buildResponsiveImageAttrs(source, variant: 'card' | 'detail', siteUrl?)` que retorne `{ src, srcset, sizes }`:
     - Tarjeta (`card`): `srcset` con `card_sm 360w, card 600w` y `sizes="(max-width: 639px) 46vw, (max-width: 1023px) 31vw, 280px"` (o `112px` / `224px` para `FeaturedProductCard`).
     - Detalle (`detail`): `srcset` con `detail_sm 540w, detail 800w` y `sizes="(max-width: 1023px) 92vw, 580px"`.
   - Añadir props opcionales `srcset?: string` y `sizes?: string` en `ProtectedImage.vue` pasándolas directamente al `<img :srcset="srcset" :sizes="sizes">`.
3. **Optimización de `public/logo.webp`:**
   - Recomprimir y dimensionar `public/logo.webp` (`244×224` para `2x` con mejor factor de compresión WebP `<= 6 KiB`, y opcionalmente `public/logo-122.webp` a `122×112` `<= 3 KiB`) usando `<source srcset="/logo-122.webp 1x, /logo.webp 2x" type="image/webp" />` en `layouts/default.vue`.

#### P0.2 Descongestión de prioridad LCP (`fetchpriority="high"`)

1. En `layouts/default.vue`: retirar `fetchpriority="high"` del logotipo del header (conservar `loading="eager"` y `decoding="async"`). El logo mide `56px` de alto en móvil y nunca es el LCP, pero hoy compite con el recurso LCP en Slow 4G.
2. En `pages/index.vue` y `FeaturedProductCard.vue`:
   - Cuando `mostrarProductoDestacado` es visible, el elemento LCP en móvil es su imagen o la primera tarjeta visible; limitar `priority` en la rejilla a `:priority="paginaActual === 1 && !mostrarProductoDestacado && index === 0"` (o máximo `index === 0` si el destacado está visible en viewport alto) para no saturar la cola prioritaria con 4 descargas simultáneas.

#### P0.3 Reparación de hidratación SSG en `plugins/palette.ts` y `plugins/variant.ts`

1. En ambos plugins (`defineNuxtPlugin(async (nuxtApp) => ...)`), capturar `nuxtApp` antes del `await` y ejecutar `useHead(...)` dentro de `nuxtApp.runWithContext(() => { useHead(...); })`.
2. Verificar tras `pnpm run generate` que `.vercel/output/static/index.html` y `.vercel/output/static/product/*/index.html` contienen:
   - `<style id="lector-pobre-palette">` en `<head>`.
   - `<html class="variante-..." lang="es">`.
3. Con ello `hasHydratedPaletteStyle()` y `hasHydratedVariantClass()` retornarán `true` en el navegador, eliminando las **2 peticiones redundantes a `rbrk7xv9.api.sanity.io`** al cargar la página y evitando el repintado tardío de `.tarjeta-producto`.

#### P0.4 Reducción de JS inicial y `TBT` (`Dpp_FV2m.js`)

1. **Desacoplar `@sanity/image-url` del bundle cliente en producción:** mover `buildSanityImageUrl` a un módulo dinámico o resolver el fallback CDN solo cuando `useProxy === false` mediante importación dinámica / builder ligero sin incluir `@sanity/image-url` en el entry chunk cuando `useImageProxy === true`.
2. **Carga diferida (`defineAsyncComponent`) de UI secundaria cerrada inicialmente:**
   - `layouts/default.vue`: cargar diferido `CartDrawer` (solo cuando `isCartOpen` o en *idle*) y `VariantQuickSelectModal` (solo cuando `isOpen`).
   - `pages/index.vue`: cargar diferido `MobileFilterSheet` y `DesktopStickySearchBar`.
   - `pages/product/[slug].vue`: diferir `CommentForm` / `CommentsModal` (debajo del pliegue) hasta interacción o `IntersectionObserver`.
   - **Loading fallback ligero exclusivo para overlays diferidos:** proveer un `loadingComponent` / fallback minimalista dentro del contenedor del sheet/modal (`CartDrawer`, `VariantQuickSelectModal`, `MobileFilterSheet`, `CommentsModal`) para ofrecer feedback inmediato si el usuario abre el overlay en 3G antes de terminar de descargar su chunk JS, sin añadir peso ni nodos al bundle inicial de `/`.
3. **Refresco silencioso de stock en `composables/useStock.ts`:**
   - Cuando `options.initialStock` o `options.initialVariants` ya están presentes (build SSG), ejecutar la consulta en segundo plano **sin activar `cargando.value = true` visualmente** (exponer un estado separado `verificandoEnSegundoPlano` o solo activar `cargando = true` cuando no hay dato inicial SSG). Esto elimina el cambio `"Disponibles" → "Verificando disponibilidad" → "Disponibles"` en PDP y erradica el `CLS 0.003`.

#### P0.5 Eliminación de animaciones no compuestas y política de skeletons/transiciones

1. **Transiciones solo en propiedades GPU (`transform` / `opacity`):**
   - En `components/ProductCard.vue`: sustituir `transition-all` por `transition-transform duration-200` (eliminando transiciones sobre `box-shadow` y `border-color`).
   - En `assets/css/global.css`: en `.variante-clasico .tarjeta-producto` y `.variante-moderno .tarjeta-producto`, limitar `transition` a `transform 200ms cubic-bezier(0.4, 0, 0.2, 1)` (el cambio de `box-shadow` en `:hover` puede aplicarse instantáneo o con pseudo-elemento `opacity`, evitando `Avoid non-composited animations`).
   - En `components/StockIndicator.vue`: eliminar `transition-colors` del `<output>`.
2. **Optimización de skeletons y shimmer GPU-only (`ProductCardSkeleton.vue`, `ProductDetailSkeleton.vue`, `ProtectedImage.vue`):**
   - En `components/ProtectedImage.vue`: omitir el nodo DOM del skeleton en el primer pintado cuando `fetchpriority === 'high'` (manteniéndolo activo para imágenes `loading="lazy"` y cuando cambie `src` por selección de variante) para ahorrar nodos DOM y capas de composición en la carga crítica LCP.
   - **Shimmer GPU-only (opcional sobre `motion-safe:animate-pulse`):** si se incorpora un efecto de barrido visual en los skeletons (`ProductCardSkeleton.vue`, `ProductDetailSkeleton.vue` y el skeleton de `ProtectedImage.vue`), implementarlo exclusivamente mediante un pseudo-elemento `::after` dentro de un contenedor `overflow-hidden` animando **`transform: translateX(-100%) → translateX(100%)`** bajo `@media (prefers-reduced-motion: no-preference)`. **Prohibido** animar `background-position` o `background-size` (dispara repintados en CPU y `Avoid non-composited animations`).
3. **Qué NO implementar (exclusiones explícitas para proteger `LCP`, `TBT` y `CLS`):**
   - **Prohibido añadir `pageTransition` de Nuxt con `mode: 'out-in'`** o fade-ins iniciales sobre `<main>`/tarjetas: bloquean `150–300 ms` la navegación del catálogo y penalizan directamente el `LCP`.
   - **Prohibido añadir skeletons nuevos** en vistas ya prerenderizadas en SSG o resueltas síncronamente en memoria (`FeaturedProductCard.vue`, `SimilarProducts.vue` que ya tiene respaldo inmediato en memoria, `StockIndicator.vue`, `RecentlyViewed.vue`, `/info`, `/terminos`, ni en búsqueda/filtrado Fuse en memoria), pues provocan parpadeo innecesario y `CLS`.

#### P0.6 Corrección de Accesibilidad PDP (`96 → 100`)

1. En `components/SimilarProducts.vue:132`: cambiar `text-zinc-500 dark:text-slate-400` a `text-zinc-600 dark:text-slate-300` para cumplir contraste `>= 4.5:1` sobre `--color-brand-fondo: #edf8f1`.
2. Auditar con búsqueda estática cualquier otra aparición de `text-zinc-500` sobre `bg-brand-fondo` en `pages/` y `components/` (ej. `ProductCard.vue:131,148` ya sobre fondo blanco `#ffffff` — verificar contraste exacto `4.83:1` vs `#52525b` `7.0:1`).

#### P0.7 Política de `lighthouserc.cjs`

- **Conservar `mobile` (emulación por defecto de Lighthouse) y `'categories:performance': ['error', { minScore: 0.9 }]`.**
- Verificar primero localmente con `pnpm run generate` + `npx lighthouse` y en el Preview de GitHub Actions tras aplicar `P0.1`–`P0.6`.

---

### Fase 1 — Endurecimiento Inmediato del CI (`SEC-SCA-01`, `SEC-SCA-02`, `UT-GO-RACE-01`, `UT-GO-RL-CONC-01`)

1. **Job `security-sca` en `.github/workflows/ci.yml`:**
   - Permisos mínimos explícitos en el job (`permissions: contents: read`).
   - Fijar todas las GitHub Actions usadas en `ci.yml` por **commit SHA completo** (ej. `actions/checkout`, `actions/setup-go`, `actions/setup-node`, `actions/upload-artifact`, `actions/download-artifact`, `actions/cache`).
   - Paso `SEC-SCA-01`: instalar `golang.org/x/vuln/cmd/govulncheck@v1.1.4` *(versión fija verificada compatible con Go 1.22+)* y ejecutar `govulncheck ./...` (falla ante cualquier vulnerabilidad alcanzable en `api/` o `pkg/`).
   - Paso `SEC-SCA-02`: ejecutar `pnpm audit --audit-level=high --prod` (falla ante CVEs `high`/`critical` en dependencias de producción).
   - Documentar cualquier excepción justificada (CVE sin parche, no alcanzable) en `docs/VyV_LectorPobre.md` con fecha de revisión.
2. **Detección de data races en Go (`UT-GO-RACE-01`):**
   - Actualizar `test-backend` en `.github/workflows/ci.yml` a:
     `go test ./... -race -v -cover -coverprofile=coverage.out`
   - Revisar `api/comment/comment.go`, `api/rating/rating.go`, `api/search/search.go`, `api/media/image.go` para proteger los getters/setters globales de inyección de mocks con `sync.RWMutex` si el detector `-race` reporta lecturas/escrituras concurrentes entre tests o subtests paralelos.
3. **Prueba de concurrencia del rate limiter (`UT-GO-RL-CONC-01`) en `pkg/middleware/ratelimit_test.go`:**
   - Lanzar `N = 50` goroutines concurrentes (`sync.WaitGroup` + `atomic.Int32`) contra `DefaultRateLimiter.Reset()` + `VerificarRateLimit(req, "concurrencia")` con la misma IP (límite por defecto `10`).
   - Afirmar que exactamente `10` llamadas retornan `true` y exactamente `40` retornan `false`, sin `panic` ni reportes de `-race`.

---

### Fase 2 — Corrección de Pruebas E2E Existentes (`ST-01`..`ST-03`)

1. **Eliminar falsos positivos en `tests/e2e/deploy.spec.ts`:**
   - En `ST-02`: eliminar `if ((await firstCardLink.count()) > 0)` y reemplazarlo por `await expect(firstCardLink).toBeVisible()`.
   - En `ST-03`: eliminar ambos `if ((...count()) > 0)` y exigir `await expect(firstCardLink).toBeVisible()` y `await expect(whatsappBtn).toBeVisible()` antes de validar el `href` `https://wa.me/...`.
2. **Garantizar ejecución real en CI y soporte dual viewport en `playwright.config.ts`:**
   - Definir **2 proyectos** en `playwright.config.ts`:
     - `mobile`: `{ ...devices['Pixel 5'], viewport: { width: 360, height: 800 } }` (alineado a Mobile-First `360×800`).
     - `desktop`: `{ ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } }`.
   - Configurar `webServer` cuando `process.env.BASE_URL` no esté definido (por ejemplo, sirviendo `.vercel/output/static` con `npx serve .vercel/output/static -l 3000` o `pnpm run preview` en `http://127.0.0.1:3000`) para que la suite E2E contra el build SSG **corra siempre** en local y en CI, y nunca se omita silenciosamente.
   - En `.github/workflows/ci.yml` (`e2e-tests`): si la rama es `develop` o `main` y se espera `VERCEL_PREVIEW_URL`, registrar advertencia o fallar explícitamente según política de entorno, y usar el artefacto SSG o `pnpm run generate` como respaldo determinista sin `test.skip`.

---

### Fase 5 — Creación de `tests/fixtures/` *(Ejecutada antes de Fases 4 y 3 por dependencia)*

1. **Estructura de archivos en `tests/fixtures/`:**
   - `tests/fixtures/index.ts` — Re-exporta todas las fábricas y constantes de prueba.
   - `tests/fixtures/products.ts` — `buildProduct`, `buildSimpleProduct`, `buildVariantProduct`, `buildOutOfStockProduct`, `buildLowStockProduct`, `buildInactiveProduct`.
   - `tests/fixtures/variants.ts` — `buildVariant`, `buildVariantAttribute`, conjuntos por `Tamaño`, `Acabado`, `Herraje`, SKUs válidos e inválidos.
   - `tests/fixtures/globalConfig.ts` — `buildGlobalConfig` (mínima y completa: paletas, `varianteVisual`, `sinonimos`, `umbralStockBajo`).
   - `tests/fixtures/categories.ts` — `buildCategory`, `buildSubcategory`.
   - `tests/fixtures/comments.ts` — `buildComment` (estados `aprobado`, `pendiente`, `rechazado`).
   - `tests/fixtures/api/commentPayloads.ts`, `ratingPayloads.ts`, `webhookPayloads.ts`, `errorResponses.ts` — Payloads válidos, campos faltantes, campos extra, valores fuera de rango y generación en tiempo de prueba de firmas HMAC con un secreto efímero exclusivo de tests (`TEST_WEBHOOK_SECRET`, nunca un secreto real — Gitleaks en verde).
   - Equivalentes JSON para Go en `api/comment/testdata/`, `api/rating/testdata/` y `api/webhook/testdata/`.
2. **Reglas de diseño:**
   - Tipado estricto contra `types/sanity.ts` y `types/api.ts` usando `satisfies` (prohibido `any` y `as any`).
   - Todos los `_id` generados usan prefijo `test-fixture-*` para limpieza segura en `staging`.
   - Nombres de funciones/archivos en inglés; comentarios JSDoc y textos en español.
   - Migración incremental de `tests/unit/components.test.ts`, `ProductDetail.test.ts` y `useCatalog.test.ts` conforme se toquen, manteniendo CPD `< 1 %`.

---

### Fase 4 — Ampliación de Pruebas de Integración (`IT-CONTRACT-01`, `IT-API-*`, `IT-SANITY-06..07`)

1. **Contrato de códigos de error Go ↔ TypeScript (`tests/integration/error-codes-contract.integration.test.ts`):**
   - Leer `pkg/constants/errorcodes.go` y `types/api.ts` con `node:fs`.
   - Extraer ambos conjuntos mediante regex lineal anti-ReDoS (`S5852`) y verificar igualdad bidireccional exacta (`0` códigos faltantes o sobrantes en cualquiera de los dos extremos).
2. **Alineación menor en backend Go para contratos HTTP estrictos:**
   - Añadir helper `DecodeStrictJSON[T any](r *http.Request) (T, error)` en `pkg/handlers/response.go` con `dec.DisallowUnknownFields()` y aplicarlo en `api/comment/comment.go` y `api/rating/rating.go`.
   - Incluir `w.Header().Set("Allow", ...)` en todas las respuestas `405 Method Not Allowed` (`pkg/handlers/response.go`, `api/search/search.go`, `api/webhook/rebuild.go`).
3. **Pruebas de integración HTTP extremo a extremo en Go (`httptest.NewServer` + servidor Sanity mock):**
   - Levantar los handlers reales contra un `httptest.NewServer` que simula la API de Sanity (único mock permitido, frontera de red externa), cubriendo los **12 casos**:
     - `IT-API-CORS-01`: `Origin: https://lectorpobre.vercel.app` (y `ALLOWED_ORIGIN` configurado) → `Access-Control-Allow-Origin` exacto.
     - `IT-API-CORS-02`: `Origin: https://evil.example` → `403`, sin cabecera CORS permisiva, nunca `*`.
     - `IT-API-CORS-03`: Preflight `OPTIONS` → `204` con métodos y cabeceras mínimos.
     - `IT-API-METHOD-01`: `GET`/`PUT`/`DELETE` en `comment`, `rating`, `webhook` → `405` + cabecera `Allow`.
     - `IT-API-CT-01`: `Content-Type: text/plain` en `comment`, `rating` → `400` genérico.
     - `IT-API-SIZE-01`: Cuerpo `> 8 KB` en `comment`, `rating` → `413` sin traza interna.
     - `IT-API-FIELDS-01`: Campo JSON desconocido (`DisallowUnknownFields`) → `400` genérico.
     - `IT-API-HMAC-01`: Firma HMAC válida en `webhook/rebuild` → `200` y disparo único al deploy hook simulado.
     - `IT-API-HMAC-02`: Firma inválida / ausente / timestamp expirado → `401` sin disparo.
     - `IT-API-RL-01`: Exceder cuota en `comment`, `search` → `429` con código `RATE_LIMIT_EXCEEDED`.
     - `IT-API-ERR-01`: Sanity simulado responde `500` con mensaje interno → cliente recibe error genérico `INTERNAL_ERROR` sin fuga upstream.
     - `IT-API-GROQ-01`: Término de búsqueda con metacaracteres (`"`, `*`, `]`, `||`) → consulta parametrizada/rechazada limpiamente sin error 500 ni inyección.
4. **Estabilización de `IT-SANITY-*` y mutaciones reales contra `staging` (`tests/integration/sanity-schemas.integration.test.ts`):**
   - Implementar `beforeAll` / `afterAll` con `SANITY_WRITE_TOKEN` exclusivamente cuando `dataset === 'staging'` (guard explícito que aborta si `dataset === 'production'`) para sembrar y limpiar documentos `test-fixture-*` deterministas, eliminando la fragilidad frente a ediciones manuales en `staging`.
   - Agregar `IT-SANITY-06` (`POST /api/comment` contra `staging` verificando documento creado con `estado: "pendiente"` y limpieza en `afterAll`) e `IT-SANITY-07` (`POST /api/rating` verificando incremento atómico de `ratingSum`, `ratingCount`, `ratingNCount` sobre producto `test-fixture-*` y restauración/limpieza posterior).

---

### Fase 3 — Ampliación de la Suite E2E (`ST-04`..`ST-12` + `ST-13`..`ST-14` solo `staging`)

1. Instalar `@axe-core/playwright` en `devDependencies` (`package.json`).
2. Crear las specs por flujo en `tests/e2e/`, ejecutándose contra el build real (cero mocks de lógica crítica) en proyectos `mobile` (`360×800`) y `desktop` (`1280×800`) usando selectores `data-testid` y `getByRole`:

| Archivo | ID | Flujo y verificaciones obligatorias | Trazabilidad |
|---|---|---|---|
| `tests/e2e/cart-whatsapp.spec.ts` | `ST-04` | Agregar producto simple y producto con variante al carrito → abrir `CartDrawer` → verificar cantidades, subtotal, enlace `wa.me` con SKU/variante codificados sin `undefined`/`NaN`, y objetivos táctiles `>= 44×44 px` en `mobile` | RF-17, RNF-05 |
| `tests/e2e/cart-whatsapp.spec.ts` | `ST-05` | Persistencia del carrito tras `page.reload()` desde `localStorage` | RF-17 |
| `tests/e2e/variants.spec.ts` | `ST-06` | Selección de variante en PDP (`VariantSelector`): actualización de precio, stock e imagen, navegación por teclado en `radiogroup` (flechas), variante agotada deshabilitada | RF-14, RF-16 |
| `tests/e2e/variants.spec.ts` | `ST-07` | `VariantQuickSelectModal` desde tarjeta de catálogo: apertura, focus trap, cierre con `Escape` y retorno de foco al disparador | RF-16, WCAG 2.4.3 |
| `tests/e2e/search.spec.ts` | `ST-08` | Búsqueda Fuse con tolerancia a errores tipográficos y sinónimos, estado vacío amigable y anuncio en región `aria-live` | RF-23 |
| `tests/e2e/filters.spec.ts` | `ST-09` | Filtro combinado categoría + subcategoría + rango de precio + orden: chips activos, botón limpiar todo y coherencia con URL/estado | RF-01, RF-04 |
| `tests/e2e/theme.spec.ts` | `ST-10` | Conmutación Dark Mode y persistencia en `lp:theme`: clase `dark` aplicada en `<html>` antes del pintado al recargar sin FOUC | RNF-05 |
| `tests/e2e/not-found.spec.ts` | `ST-11` | Ruta con slug inexistente `/product/no-existe-test-404`: página 404 amigable sin skeleton infinito ni error no manejado | RNF-05 |
| `tests/e2e/accessibility.spec.ts` | `ST-12` | Escaneo `@axe-core/playwright` en `/`, `/product/<slug>` y con `CartDrawer` abierto: `0` violaciones `serious` o `critical` (`WCAG 2.2 AA`) | WCAG 2.2 AA |
| `tests/e2e/reviews.spec.ts` | `ST-13`, `ST-14` | Envío de calificación y comentario solo cuando `E2E_TARGET_ENV === 'staging'` (skip seguro en `production` con limpieza posterior) | RF-06, RF-07 |

---

## 4. Estrategia de Ejecución, Comandos de Verificación y Quality Gates

### 4.1 Orden de ejecución por bloques

1. **Bloque 1 (`P0`):** Optimización móvil (`P0.1`–`P0.6`), `pnpm run generate`, inspección del HTML SSG (`.vercel/output/static/index.html`) y validación Lighthouse (`lighthouse-audit`) buscando `Performance >= 90` y `Accessibility = 100` en móvil.
2. **Bloque 2 (Fase 1):** Job `security-sca` en `ci.yml`, `go test -race` y `UT-GO-RL-CONC-01`.
3. **Bloque 3 (Fase 2 + Fase 5):** Refactor de `deploy.spec.ts` + `playwright.config.ts` dual (`mobile` + `desktop`) + creación de `tests/fixtures/` y `testdata/`.
4. **Bloque 4 (Fase 4):** Contrato `errorcodes.go` ↔ `types/api.ts`, endurecimiento `DisallowUnknownFields`/`Allow` en Go, `IT-API-*` con `httptest.NewServer` y estabilización `IT-SANITY-*` + `IT-SANITY-06..07`.
5. **Bloque 5 (Fase 3):** Instalación de `@axe-core/playwright` e implementación de `ST-04`..`ST-12` (+ `ST-13`..`ST-14` solo `staging`).
6. **Bloque 6 (Cierre):** Actualización de `docs/VyV_LectorPobre.md` (`v1.7`), `CHANGELOG.md` (`[1.9.6]`) y verificación integral.

### 4.2 Comandos de verificación obligatoria (Windows PowerShell 5.1)

```powershell
# 1. Backend Go con detector de carreras, cobertura y vet
go test ./... -race -v -cover -coverprofile=coverage.out; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
go vet ./...; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# 2. Análisis de composición de software (SCA)
govulncheck ./...; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
pnpm audit --audit-level=high --prod; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# 3. Tipado, pruebas unitarias con cobertura V8 y build SSG
pnpm exec vue-tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
pnpm run test:coverage; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
pnpm run generate; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# 4. Integración y E2E (dual viewport mobile + desktop)
pnpm run test:integration; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
pnpm exec playwright test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```

### 4.3 Quality Gates de salida

- **SonarQube Cloud:** `0` Bugs, `0` Vulnerabilidades, `0` Code Smells, complejidad cognitiva `<= 15`, `< 1 %` duplicación en código nuevo (CPD).
- **Cobertura (`>= 90 %`):** tanto en Go (`coverage.out`) como en Vitest V8 (`coverage/lcov.info`) sobre todo archivo nuevo o modificado.
- **Anti-Mocking:** prohibido mockear lógica crítica (carrito, precios, variantes, Search/Fuse, validadores, middleware CORS/HMAC/rate-limit, handlers Go); únicamente frontera externa Sanity HTTP en tests de integración Go.
- **Lighthouse CI (`.agents/skills/lighthouse-audit/SKILL.md`):** `Performance >= 90` y `Accessibility = 100` en móvil (`/` y `/product/*`).
- **Seguridad:** Gitleaks en verde (`0` secretos reales en fixtures), `0` `v-html`, `0` interpolación GROQ.

---

## 5. Secuencia Sugerida de Commits Atómicos Manuales, Changelog y Etiquetas PR

> **Política obligatoria:** Todos los commits se ejecutan manualmente por el humano tras auditar cada bloque (`AGENTS.md` §7).

```bash
# Commit 1: Presets responsivos y srcset en proxy /media + ProtectedImage
git add pkg/media/proxy.go pkg/media/proxy_test.go composables/useSanityImage.ts components/ProtectedImage.vue composables/catalog/useProductCardState.ts components/ProductCard.vue components/FeaturedProductCard.vue components/ProductGallery.vue public/logo.webp
git commit -m "perf(media): add responsive card_sm/detail_sm presets and srcset for mobile LCP [RNF-02]"

# Commit 2: Reparar contexto SSG en plugins palette/variant y reducir bundle/hidratación
git add plugins/palette.ts plugins/variant.ts layouts/default.vue pages/index.vue pages/product/[slug].vue composables/useStock.ts components/StockIndicator.vue assets/css/global.css
git commit -m "perf(ssr): preserve Nuxt context in plugins and defer non-critical client bundles [RNF-02]"

# Commit 3: Contraste WCAG 2.2 AA en SimilarProducts
git add components/SimilarProducts.vue
git commit -m "fix(a11y): improve secondary text contrast in SimilarProducts for WCAG AA [RNF-05]"

# Commit 4: SCA y -race en CI + prueba concurrente de rate limiter (Fase 1)
git add .github/workflows/ci.yml pkg/middleware/ratelimit_test.go api/
git commit -m "ci(security): add govulncheck/pnpm audit SCA job and enable Go -race detector [RNF-04]"

# Commit 5: Corrección E2E existentes y configuración dual mobile/desktop (Fase 2)
git add playwright.config.ts tests/e2e/deploy.spec.ts .github/workflows/ci.yml
git commit -m "test(e2e): remove conditional false positives and enforce mobile/desktop execution [RNF-05]"

# Commit 6: Fixtures tipados compartidos y testdata Go (Fase 5)
git add tests/fixtures/ api/comment/testdata/ api/rating/testdata/ api/webhook/testdata/
git commit -m "test(fixtures): add typed test factories and Go testdata payloads [RNF-04]"

# Commit 7: Contrato Go/TS, integración HTTP handlers y estabilización staging (Fase 4)
git add pkg/handlers/response.go api/comment/comment.go api/rating/rating.go api/search/search.go api/webhook/rebuild.go api/*_integration_test.go tests/integration/
git commit -m "test(integration): add Go-TS error contract, httptest E2E handlers and staging seed [RNF-04]"

# Commit 8: Ampliación suite E2E ST-04..ST-12 y escaneo axe-core (Fase 3)
git add package.json pnpm-lock.yaml tests/e2e/
git commit -m "test(e2e): add cart, variants, search, filters, dark mode and axe accessibility specs [RF-01, RF-16, RF-17, RNF-05]"

# Commit 9: Trazabilidad VyV y Changelog v1.9.6
git add docs/VyV_LectorPobre.md CHANGELOG.md
git commit -m "docs(vyv): update traceability matrix and changelog for v1.9.6 [RNF-02, RNF-04]"
```

### Etiquetas de PR sugeridas (`.github/release.yml`)

- Para el PR hacia `develop`: `perf`, `a11y`, `test`, `security`, `ci`, `docs`.
- Para el PR contenedor de release `develop` → `main` (`release(v1.9.6): ...`): usar `ignore-for-release` según `.github/release.yml` y actualizar `CHANGELOG.md` con la sección `## [1.9.6]`.
