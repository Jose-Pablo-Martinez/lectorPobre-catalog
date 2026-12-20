# Historial de Cambios (Changelog) — LectorPobre

Todos los cambios notables de este proyecto se documentan en este archivo.

El formato se basa en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto sigue [Versionado Semántico (SemVer)](https://semver.org/lang/es/), reconstruido a partir del historial de la rama `main`.

> **Nota sobre `v1.9.0` – `v1.9.2`:** Las entregas `v1.9.0` (variantes), `v1.9.1` (skeletons de carga progresiva) y `v1.9.2` (refactorización modular de páginas y optimización CI) se integraron a la rama `main` el **2026-12-08** mediante el PR `#64` (`cd8820b`).

---

## [1.9.7] - 2026-12-19

### Corregido / Responsividad Multi-Viewport (`RF-01`, `RF-02`, `RF-04`, `RF-17`, `RF-18`, `RNF-05`)
- **Variantes semánticas de viewport y entrada (`tailwind.config.ts`, `composables/ui/viewportBreakpoints.ts`, `assets/css/global.css`):** incorporación de `tablet` (`min-width: 768px and max-width: 1023px and min-height: 540px`), `desktop` (`min-width: 1024px and min-height: 540px`), `desktop-keyboard` (`hover: hover and pointer: fine`), `short` (`max-height: 500px`), `short-wide` (`min-width: 640px and max-height: 500px`) y `pointer-coarse` (`hover: none, pointer: coarse`) sin sobrescribir `sm`/`md`/`lg`, más utilidad SSR-safe `isDesktopViewport()` y tokens CSS `--lp-header-offset` / `--lp-desktop-sticky-top` alineados a WCAG 2.2 AA (`2.4.11 Focus Not Obscured`).
- **Encabezado `sticky` compacto en móvil horizontal y escalado en tableta vertical (`layouts/default.vue`, `pages/index.vue`, `MobileFloatingFilterBar.vue`, `CatalogSearchToolbar.vue`, `ProductCard.vue`):** conservación del comportamiento `sticky` en viewports cortos (`max-height: 500px`) reduciendo su altura a `min-h-[3.25rem]` (logo `short:h-9`, subtítulo oculto); en tableta vertical (`768–1023 px`, incl. `Surface Pro 10 960×1440`) se conserva el flujo móvil con escala proporcional completa (Hero `tablet:text-2xl` + párrafo visible, logo `tablet:h-24`, header/filtros/acciones `tablet:min-h-[50px]`, píldora flotante `tablet:min-h-[54px]`, tipografía escalada en `ProductCard` y etiqueta `"Carrito de Compras"` visible); enlace `Catálogo` reservado para `desktop:`.
- **Overlays adaptativos M3 y NN/g/Baymard (`BottomSheetDialog.vue`, `SheetDragHandle.vue`, `CartDrawer.vue`, `MobileFilterSheet.vue`, `VariantQuickSelectModal.vue`, `CommentsModal.vue`, `BaseSelect.vue`, `VariantSelector.vue`, `QuantityStepper.vue`):** corrección de recorte de footer añadiendo `!m-0` en `<dialog>` (anti-colisión `space-y-*`), `min-h-0` en cuerpos desplazables y `short:h-[100dvh] short:max-h-[100dvh]` full-height sin `SheetDragHandle` en `short:` (manteniendo cierre accesible `X` `>= 44×44 px`); diseño split en 2 columnas para `CartDrawer` (`short-wide:flex-row`), pie en 1 fila para `VariantQuickSelectModal`, ordenamiento en 2 columnas para `MobileFilterSheet` y `BaseSelect`; en tableta vertical todos los overlays se mantienen como **bottom sheets pegados abajo y centrados** con límite Material Design 3 (`tablet:max-w-[640px]`) y escala interna `tablet:text-sm/base/xl`.
- **Tabletas en flujo móvil y escritorio exclusivo `>= 1024×540 px`:** migración de `pages/index.vue`, `DesktopStickySearchBar.vue`, `FeaturedProductCard.vue`, `ProductMobileStickyBar.vue`, `pages/product/[slug].vue`, `ProductGallery.vue`, `ProductDetailSkeleton.vue`, `LegalTocNav.vue` y `pages/terminos.vue` al umbral `desktop:`, manteniendo objetivos táctiles `>= 44×44 px` en dispositivos `pointer: coarse` y ocultando hints de teclado (`Ctrl + K` / `Ctrl K`) fuera de `desktop-keyboard:`.

### Rendimiento (`RNF-02`)
- **Eliminación de CSS Tailwind duplicado (`nuxt.config.ts`):** sustitución de `css: ['~/assets/css/global.css']` por `tailwindcss: { cssPath: '~/assets/css/global.css' }`, eliminando la segunda copia completa de Tailwind CSS inyectada por `@nuxtjs/tailwindcss` en `<head>` (`138.73 KB` → `75.23 KB`, `-63.5 KB` / `-45.8 %` por página SSG; `index.html` de `218.98 KB` → `155.47 KB`).
- **Eliminación de *forced reflow* inicial en hidratación (`composables/catalog/useSmartStickyBar.ts`):** omisión de `evaluateScroll()` en `onMounted` cuando `scrollY === 0` (manteniendo evaluación inmediata si el navegador restaura scroll `> 0`), reduciendo `Style & Layout` en móvil de `1,224 ms` → `515 ms` y `TBT` en `/` móvil de `1,040 ms` → `120 ms` (Lighthouse local: `/` móvil `76 → 98`, PDP móvil `95 → 99`, PC `100`).

### Pruebas y Documentación
- **Cobertura unitaria y E2E en 4 viewports:** incorporación de `tests/unit/viewportBreakpoints.test.ts` (`UT-RESP-01`), aserciones `UT-RESP-02..05` en pruebas unitarias existentes, ampliación de `playwright.config.ts` a `mobile` (`360×800`), `mobile-landscape` (`844×390`), `tablet` (`768×1024`) y `desktop` (`1280×800`), helper `tests/e2e/helpers/viewport.ts` y spec `tests/e2e/responsive.spec.ts` (`ST-RESP-01..04`, sin `test.skip` y con verificaciones geométricas de no-recorte en overlays `short-wide`, split 2 columnas de `CartDrawer` y límites M3/escala `>= 48px` en `tablet`).
- Actualización de `docs/VyV_LectorPobre.md` (`v1.8`).

---

## [1.9.6] - 2026-12-15

### Rendimiento y UX (`P0` · `RNF-02`, `RNF-05`)
- **Imágenes adaptables y peso LCP (`pkg/media/proxy.go`, `useSanityImage.ts`, `ProtectedImage.vue`):** incorporación de presets móviles `card_sm` (`360px` / `q=75`) y `detail_sm` (`680px` / `q=78`), generación automática de `srcset`/`sizes` en tarjetas (`ProductCard.vue`, `FeaturedProductCard.vue`) y galería (`ProductGallery.vue`), eliminación de `@sanity/image-url` del bundle cliente y compresión optimizada del logotipo (`public/logo.webp` `10 KiB`, `public/logo-122.webp` `4.5 KiB`).
- **Hidratación y animaciones GPU-composited (`plugins/palette.ts`, `plugins/variant.ts`, `global.css`):** prevención de refetches redundantes en cliente usando `runWithContext`, retiro de transiciones sobre `box-shadow` y adición de skeletons suaves acelerados por GPU (`.lp-skeleton-shimmer`) en `ProductCardSkeleton.vue`, `ProductDetailSkeleton.vue` y `SimilarProducts.vue`, más carga perezosa unificada vía `defineAsyncOverlay` (`AsyncOverlayFallback.vue`).
- **Accesibilidad PDP y Calidad (`CommentForm.vue`, `useStock.ts`, SonarQube):** reemplazo de `text-zinc-500` por `text-zinc-600` (contraste WCAG AA), transición `<output>` en fallbacks (`S6819`) y reducción de complejidad cognitiva (`<= 15`).

### UX, IHC y Accesibilidad Móvil (`RF-01`, `RF-03`, `RF-04`, `RF-14`, `RF-15`, `RF-17`, `RNF-05`)
- **Bloqueo unificado de scroll y contención táctil en capas modales (`composables/ui/bodyScrollLock.ts`, `BottomSheetDialog.vue`):** gestor centralizado con conteo de referencias por token (`acquireBodyScrollLock` / `resetBodyScrollLocks`) activado por defecto en `BottomSheetDialog.vue` para evitar condiciones de carrera durante transiciones consecutivas (`VariantQuickSelectModal` → `CartDrawer`), compensación de scrollbar en escritorio y clases `overscroll-contain` / `touch-none` en `CartDrawer.vue`, `MobileFilterSheet.vue`, `VariantQuickSelectModal.vue` y `CommentsModal.vue`.
- **Confirmación segura para vaciar el carrito (`CartDrawer.vue`):** reubicación de `"Vaciar lista"` fuera del footer (mostrado solo con `>= 2` artículos) con confirmación inline en 2 pasos para que no compita con el botón principal de WhatsApp.
- **Limpieza de ruido visual y textos adaptativos (`StockIndicator.vue`, botones de acción):** retiro de iconos decorativos de flecha redundantes en `FeaturedProductCard.vue`, `VariantQuickSelectModal.vue`, `CommentForm.vue`, `pages/info.vue` y `pages/terminos.vue`, y adaptación en singular del indicador de stock bajo (`"Queda solo 1"`).
- **Estabilidad de contraste y movimiento reducido (`assets/css/global.css`):** encapsulación de transiciones de overlays y barra sticky móvil dentro de `@media (prefers-reduced-motion: no-preference)` para respetar `prefers-reduced-motion` y evitar muestreos *mid-fade*.

### Pruebas y Seguridad OWASP (Fases 1–5)
- **Fase 1 (CI & Concurrencia Go):** protección con `sync.RWMutex` en inyectores de handlers (`api/comment`, `api/rating`, `api/search`, `api/media`), prueba concurrente `TestVerificarRateLimit_ConcurrenciaExacta`, activación de `go test ./... -race` en `.github/workflows/ci.yml`, fijación de todas las Actions por commit SHA completo y job `security-sca` (`govulncheck` con versión `stable` de Go + `pnpm audit` con excepción documentada en dependencias de build/tooling en `VyV_LectorPobre.md` v1.7).
- **Fase 2 (E2E Dual Viewport y Servidor Local):** creación de `scripts/serve-static-e2e.mjs`, configuración `mobile` (`360×800`) + `desktop` (`1280×800`) en `playwright.config.ts` y endurecimiento de `tests/e2e/deploy.spec.ts` eliminando falsos positivos (`test.skip`).
- **Fase 3 (Suite E2E Completa + WCAG 2.2 AA):** incorporación de `@axe-core/playwright` (`tests/e2e/accessibility.spec.ts`) y cobertura E2E estabilizada de carrito/WhatsApp (`ST-04..05`), selector de variantes (`ST-06..07`), búsqueda (`ST-08`), filtros/orden (`ST-09`), Dark Mode (`ST-10`), rutas 404 (`ST-11`) y reseñas (`ST-13..14`), además de pruebas unitarias e integración para `bodyScrollLock.ts`, transición solapada entre modales, confirmación de vaciado del carrito y stock en singular.
- **Fase 4 (Hardening HTTP e Integración):** decodificación JSON estricta con `DisallowUnknownFields()` y rechazo de tokens sobrantes (`DecodeStrictJSON`, `decodeStrictBytes`), cabecera `Allow` en respuestas `405`, suite de integración HTTP Go (`api/integration_http_test.go`), prueba de contrato de códigos `ErrorCode` (`error-codes-contract.integration.test.ts`), y mutaciones controladas limpiables `IT-SANITY-06` e `IT-SANITY-07` en `staging`.
- **Fase 5 (Fixtures Deterministas):** creación de `tests/fixtures/` y `api/*/testdata/*.json` con prefijo `test-fixture-*`.

---

## [1.9.5] - 2026-12-10

### Rendimiento
- **Descubrimiento LCP inmediato en tarjetas iniciales (`RNF-02`):** incorporación de la prop `priority` en `ProductCard.vue` y activación en las 2 primeras tarjetas de la página 1 en `pages/index.vue` (`loading="eager"` y `fetchpriority="high"` sin `opacity-0` inicial vía `ProtectedImage.vue`), manteniendo `loading="lazy"` en el resto de la rejilla.
- **Caché inmutable de 1 año en navegador para `/media` (`RNF-02`):** actualización de `Cache-Control` en `pkg/media/proxy.go` (`max-age=31536000, s-maxage=31536000, immutable`) aprovechando que `?t=` codifica el hash inmutable del asset en Sanity.

### Pruebas
- Aserción explícita de cabecera `Cache-Control` en `pkg/media/proxy_test.go` y validación de atributos `loading` / `fetchpriority` en `tests/unit/ProductCard.test.ts`.

---

## [1.9.4] - 2026-12-10

### Rendimiento
- **Optimización de carga inicial y LCP (`RNF-02`):** conversión y redimensionado de `/logo.png` (`556×512`, `128.5 KiB`) a `public/logo.webp` (`244×224`, `16.8 KiB`) servido mediante `<picture>` con `fetchpriority="high"` en `layouts/default.vue`.
- **Fuentes no bloqueantes:** carga asíncrona de Google Fonts en `nuxt.config.ts` (`rel="preload" as="style"` + `media="print" onload="this.media='all'"` con respaldo `<noscript>`).
- **Hidratación SSG sin refetches redundantes:** omisión de consultas de red en segundo plano hacia Sanity en `plugins/palette.ts` y `plugins/variant.ts` cuando el HTML prerenderizado ya hidrató paleta y variante visual.

### Corregido / Accesibilidad (`RNF-05`)
- **Cumplimiento conjunto Lighthouse ARIA + SonarQube `S6819`:** reemplazo de `role="img"` / `aria-label` sobre `<div>` por etiquetas accesibles `<span class="sr-only">` con `<Star aria-hidden="true" />` en `StarRating.vue`, `CommentItemCard.vue` y `ProductCard.vue`, más eliminación de la clase redundante `break-words` frente a `[overflow-wrap:anywhere]` en `CommentItemCard.vue`.
- **Contraste WCAG 2.2 AA (`>= 4.5:1`):** ajuste de `--color-brand-secundario` (`#0091d5` → `#0073a8` en `assets/css/global.css`, `plugins/palette.ts` y `PurchaseFlowDiagram.vue`), `dark:text-sky-400` en el subtítulo del header y `text-zinc-600` en el placeholder de `ProductCard.vue`.
- **Cobertura `>= 90 %` en código nuevo:** adición de pruebas SSR (`window: undefined`, `document: undefined`) en `tests/unit/palette.test.ts` (`98.61 %` líneas / `93.54 %` ramas) y `tests/unit/variant.test.ts` (`93.02 %` líneas / `90.32 %` ramas).

### Infraestructura CI y Gobernanza
- **Lighthouse CI (`ci`):** actualización a `@lhci/cli@0.17.0`, detección de redirección SSO / bucle `307` en `.github/workflows/lighthouse.yml`, bypass aislado por cookie mediante `scripts/lhci-vercel-bypass.cjs` (`disableStorageReset: true`) sin fuga de cabeceras CORS a terceros, auditoría de Producción sobre el alias público `https://lectorpobre.vercel.app` con SEO estricto y aserciones SEO granulares en Previews (`lighthouserc.cjs`).
- **Gobernanza de agentes:** creación de `.agents/skills/lighthouse-audit/SKILL.md` e integración en `AGENTS.md`, `quality-security-sonarqube.md`, `check-pr` y `ui-ux-quality`.

---

## [1.9.3] - 2026-12-09

### Corregido
- **Parpadeo blanco inicial (FOUC) en Modo Oscuro (`RF-15`, `RNF-02`):** agregado script síncrono pre-pintado en `nuxt.config.ts` para aplicar `.dark`, `color-scheme: dark` y tokens oscuros base antes del primer pintado cuando `lp:theme === 'dark'` (manteniendo modo claro por defecto para usuarios nuevos), y corregida la sincronización inicial de paleta en `plugins/palette.ts`, `composables/useTheme.ts` (`isDomDarkThemeActive`) y `layouts/default.vue`.
- **Mensajes de error más claros para el usuario (`RF-04`, `RF-06`, `RF-07`):** reemplazados textos técnicos con símbolos (`<=`, `[1, 5]`) por redacción natural en el rango de precios personalizado y validaciones de reseñas.

### Estandarizado / Refactorizado
- **Primitivas móviles unificadas (`RNF-05`):** creados `BottomSheetDialog.vue`, `SheetDragHandle.vue` y `CloseButton.vue` (`>= 44×44 px`), estandarizando el estilo visual Neo-Pop, botón de cierre y viñeta táctil interactiva (cierre por toque o arrastre hacia abajo) en `MobileFilterSheet.vue`, `VariantQuickSelectModal.vue`, `CartDrawer.vue`, `CommentsModal.vue` y `BaseSelect.vue`.
- **Mensajes centralizados:** creado `composables/ui/userMessages.ts` con `validatePriceRange` en `composables/catalog/catalogFilters.ts`.

### Añadido
- Pruebas unitarias en `tests/unit/SheetPrimitivesAndMessages.test.ts` (`UT-UI-SHEET-01..04`) y actualización de `README.md` (`45 SFCs`), `docs/VyV_LectorPobre.md` (`v1.6`), `tests/unit/useTheme.test.ts`, `tests/unit/layout.test.ts`, `tests/unit/CatalogUiUxComponents.test.ts`, `tests/unit/useCart.test.ts`, `tests/unit/VariantQuickSelectModal.test.ts`, `tests/unit/CommentsModal.test.ts`, `tests/unit/BaseSelect.test.ts` y `tests/unit/CatalogControls.test.ts`.

---

## [1.9.2] - 2026-12-08

Consolidación en `main` (`#64`, `cd8820b`) junto con `v1.9.0` y `v1.9.1`.

### Refactorizado
- **Modularización de páginas principales (`#63`, `b4a4ada`):**
  - Se extrajeron secciones autónomas de `pages/index.vue` hacia `CatalogEmptyState.vue`, `CatalogPagination.vue`, `DesktopStickySearchBar.vue` y `FeaturedProductCard.vue`.
  - Se extrajeron secciones y estado de `pages/product/[slug].vue` hacia `ProductGallery.vue`, `ProductMobileStickyBar.vue`, `ProductSecondaryInfo.vue` y `composables/catalog/productRatingState.ts`.
  - Se extrajo `composables/catalog/useProductCardState.ts` para eliminar duplicación entre tarjetas normales y destacada, estandarizando identificadores en inglés.

### Añadido
- Pruebas unitarias `UT-REF-01`..`UT-REF-08` en `tests/unit/CatalogPageComponents.test.ts` y `tests/unit/ProductDetailComponents.test.ts`.
- Plan de implementación `docs/planImplementacion_v1.9.2_refactor_paginas.md` y actualización de inventario/trazabilidad en `README.md` y `docs/VyV_LectorPobre.md` (`v1.5`).

### Corregido / Infraestructura
- **CI Playwright (`e2e-tests` en `.github/workflows/ci.yml`):** se fijó `runs-on: ubuntu-24.04`, `timeout-minutes: 10`, caché de Chromium (`actions/cache@v4`) y omisión de `--with-deps` para evitar cancelaciones por lentitud de `apt-get` en `ubuntu-latest`.

---

## [1.9.1] - 2026-12-08

Integrada en `main` mediante el PR `#64` (`01dce73`, `#62`).

### Añadido
- **Skeletons de carga progresiva en redes lentas:** nuevos componentes `ProductCardSkeleton.vue` y `ProductDetailSkeleton.vue`, más efecto shimmer *cache-safe* en `ProtectedImage.vue`.
- **Navegación SPA fluida en 3G:** `<NuxtLoadingIndicator />` global en `app.vue`, migración de enlaces internos a `<NuxtLink>` e hidratación inmediata del detalle de producto desde caché (`lazy: true` + `useNuxtData`).
- Pruebas unitarias en `tests/unit/CatalogSkeletons.test.ts` y cobertura para navegación SPA, caché PDP, comportamiento LCP y arranque de plugins.
- Plan `docs/planImplementacion_v1.9.1_skeletons.md` y sincronización documental en `README.md`, `docs/ERS_LectorPobre.md` (`v1.5`) y `docs/VyV_LectorPobre.md` (`v1.4`).

### Rendimiento y Correcciones
- Eliminación de CSS bloqueante duplicado y carga asíncrona no bloqueante en `plugins/palette.ts` y `plugins/variant.ts`.
- Preservación de métricas LCP evitando `opacity-0` en el primer pintado de `ProtectedImage.vue` y mejora de contraste en skeletons.

---

## [1.9.0] - 2026-12-08

Integrada en `main` mediante el PR `#64` (`6b7be1f`, `#61`).

### Añadido
- **Modelo híbrido de productos simples y con variantes (`#61`):**
  - Nuevos esquemas Sanity `productVariant` y `variantAttribute` con validación global de SKU, herencia de imagen (`coalesce`), proyección GROQ actualizada y utilidades puras en `composables/catalog/productVariants.ts`.
  - Nuevos componentes UI Mobile-First: `VariantSelector.vue` (deep-linking `?variante=`), `VariantQuickSelectModal.vue` (`useVariantQuickSelect.ts`) y `QuantityStepper.vue`.
  - Consulta de stock en vivo por variante (`useStock.ts`) con resguardo ante condiciones de carrera y validación de inventario restante en carrito.
  - Soporte multi-variante en `CartDrawer.vue`, `useCart.ts`, `useCartFeedback.ts`, detalle de variantes en mensajes de WhatsApp (`useWhatsApp.ts`) y datos estructurados `ProductGroup` JSON-LD (`useStructuredData.ts`).
- **Búsqueda y recomendaciones adaptadas a variantes:** indexación de atributos/SKUs en `composables/search/` y deduplicación por producto padre en el pipeline TF-IDF (`scripts/recommendations/`).
- **Modal de reseñas y filtros:** nuevos `CommentsModal.vue`, `CommentFilterBar.vue` y `CommentItemCard.vue` con activación por umbral `> 4` comentarios activos, filtros compatibles con reseñas sin estrellas y utilidades compartidas (`focusTrap.ts`, `commentFilters.ts`).
- **Migración, SEO y pruebas:** script idempotente con transacciones atómicas `scripts/migrations/consolidate-variants.mjs`, manifiesto `variants-manifest.json`, 88 redirecciones SEO 301 en `vercel.json`, actualización de `scripts/seed-staging.mjs`, prueba de integración `IT-SANITY-05` y nuevas suites unitarias de variantes, carrito, stock y modal de comentarios.
- **Gobernanza de desarrollo:** incorporación de `AGENTS.md`, `.agents/rules/` (SonarQube, VyV `>= 90%`) y skills `check-pr` y `ui-ux-quality`.

### Corregido
- Alineación SSR/hidratación para la variante inicial seleccionada en ficha de producto y corrección de semántica HTML5/ARIA en selectores y modales.
- Prevención de solapamiento entre barra sticky y footer, más ajuste de legibilidad y badge `Agotado` sin tachar estado.

---

## [1.7.2] - 2026-12-02

Publicada en `main` mediante `#60` / `#57` / `#59` (`b52b74d`).

### Corregido
- Eliminación de parpadeo y *layout shift* en la barra sticky de búsqueda en escritorio al desplazarse hacia arriba (`useSmartStickyBar.ts`, `pages/index.vue`).
- Estabilización de la píldora flotante móvil (`MobileFloatingFilterBar.vue`) para ocultarse cerca del pie de página.
- Ajuste de tamaño en la tarjeta de producto destacado en móvil.

### Documentación
- Actualización de `docs/panelControlImplementacion.md` para incorporar controles y escaneo OWASP en Release 2 (`#59`).

---

## [1.7.1] - 2026-12-02

Publicada en `main` mediante `#55` / `#54` (`9a4c441`).

### Añadido
- **Renovación UI/UX de búsqueda y filtros:** `CatalogSearchToolbar.vue`, `ActiveFilterChips.vue`, `NumericStepperInput.vue`, `PriceFilterPanel.vue`, `MobileFilterSheet.vue`, `MobileFloatingFilterBar.vue`, `composables/catalog/activeFilterChips.ts` y `composables/catalog/useSmartStickyBar.ts`.
- Cabecera móvil compacta y ocultamiento de barra flotante al entrar el footer en pantalla.

### Corregido
- Corrección de mismatch de hidratación SSR al alternar el modo oscuro (`composables/useTheme.ts`).

### Documentación
- Sincronización de `README.md`, `docs/ERS_LectorPobre.md`, `docs/VyV_LectorPobre.md`, `docs/panelControlImplementacion.md` y `sanity/README.md`.

---

## [1.6.3] - 2026-11-30

Publicada en `main` mediante `#53` / `#51` (`443702c`).

### Añadido
- **Protección Nivel 2 de imágenes:** proxy serverless en Go (`/api/media/image.go` y `pkg/media/proxy.go`), componente `ProtectedImage.vue` y adaptación en `composables/useSanityImage.ts` para evitar exposición directa de URLs origen del CMS.

### Corregido
- Corrección de superposición del selector de ordenación (`BaseSelect.vue`) en vistas de escritorio.

---

## [1.6.2] - 2026-11-28

Publicada en `main` mediante `#50` (`04b13a8`).

### Añadido
- Filtros combinables con lógica `AND` para múltiples subcategorías (`SubcategoryChipsList.vue`, `composables/catalog/catalogFilters.ts` y `composables/useCatalog.ts`).

### Eliminado / Cambiado
- Retiro del campo legado `subcategoria` en el esquema `sanity/schemaTypes/product.ts` y en `types/sanity.ts`.
- Actualización de la hoja de ruta en `docs/panelControlImplementacion.md`.

---

## [1.5.0] - 2026-11-28

Publicada en `main` mediante `#46` / `#45` (`7a7ce74`).

### Añadido
- Nuevas páginas Mobile-First `/info` y `/terminos` alineadas con LFPC (con diagrama SVG de flujo, inclusión en `sitemap.xml`, prerender y datos estructurados JSON-LD).
- Soporte inicial de múltiples subcategorías por producto dentro de una misma categoría (`RF-04`, `RF-13`).
- Plantillas refinadas de cotización por WhatsApp con enlaces a términos y condiciones (`RF-17`).

### Refactorizado e Infraestructura
- Extracción de helpers compartidos de UI, SEO y Sanity para eliminar duplicación detectada en SonarCloud, agrupación de parámetros en `pkg/sanity` y configuración de `tsconfig.sonar.json`.

---

## [1.4.0] - 2026-11-24

Publicada en `main` mediante `#42` / `#43` (`c619d8e`).

### Añadido
- Subcategorías jerárquicas en Sanity (`globalConfig.ts`) y tienda pública (`useCatalog.ts`, `catalogFilters.ts`).
- Ordenación dinámica configurable y filtro de precios por presupuesto con secciones colapsables.
- Nuevo componente `BaseSelect.vue` e interfaz híbrida de subcategorías.
- Mejora de ranking multi-término en el buscador con confirmación explícita al presionar `Enter`.

### Corregido
- Prerenderizado completo de todas las rutas activas de producto y alineación del sitemap con Google Search Central.

---

## [1.1.2] - 2026-11-10

Publicada en `main` mediante `#36` (`f1f66bc`) y `#39` (`de447d8`).

### Añadido
- Datos estructurados Schema.org JSON-LD (`composables/useStructuredData.ts`) y URLs canónicas para *rich snippets*.
- Configuración del dominio de producción en Vercel, alineación de `sitemap.xml` y `robots.txt` e integración de verificación HTML para Google Search Console.

---

## [1.1.1] - 2026-11-07

Publicada en `main` mediante `#34` / `#32` (`6015966`).

### Corregido
- Errores de hidratación en modo oscuro y contraste insuficiente en estado vacío de `CartDrawer.vue`.
- Retroalimentación explícita al intentar superar el stock máximo disponible desde tarjetas o carrito (`useCart.ts`, `ProductCard.vue`).
- Endurecimiento del manejo de estado y validaciones en `CommentForm.vue`.

---

## [1.1.0] - 2026-11-07

Publicada en `main` mediante `#30` / `#29` (`bd09d9a`).

### Seguridad (`[RNF-04]`)
- Remediación integral de hallazgos de auditoría de seguridad Fase 1 en Go API, Nuxt, Sanity y CI/CD:
  - Validación estricta de `productId`/`userId`, verificación de producto activo antes de mutar, límite de cuerpo `8 KB`, *rate limit* por acción y CORS consciente del entorno.
  - Token de menor privilegio (`SANITY_REVIEWS_TOKEN`), eliminación de token público en búsqueda y cálculo en servidor de calificación previa.
  - Derivación opaca de IDs de reseñas mediante `HMAC-SHA256` (eliminando `usuarioId` público), acompañada de `scripts/migrate-review-ids.mjs` y `scripts/reconcile-ratings.mjs`.
  - Cooldown, validación de frescura/timestamp y `Timeout` explícito en `/api/webhook/rebuild`, omitiendo webhooks de comentarios pendientes.
  - Prevención de inyección CSS/HTML en paletas (`plugins/palette.ts`), validación de esquema y host en enlaces sociales/WhatsApp (`composables/useSafeUrl.ts`), límites de teléfono y reconciliación de precios del carrito contra el catálogo (`useCart.ts`).
  - Exclusión de stubs administrativos (`api/auth/*`) en `.vercelignore` y fijado de versiones/checksums en workflows CI.

---

## [1.0.3] - 2026-11-01

Publicada en `main` mediante `#27` (`4abf3f0` / `44f526c`).

### Corregido
- Garantía de consistencia atómica entre el resumen de calificaciones y la lista de comentarios durante builds SSG (`pages/product/[slug].vue`, `nuxt.config.ts`, `scripts/recommendations/build.ts`).

---

## [1.0.2] - 2026-11-01

Publicada en `main` mediante `#24` / `#22` (`062c38e` / `39ce1c1`).

### Corregido y Refactorizado
- Sincronización de actualizaciones de calificación sobre comentarios existentes preservando el estado de moderación (`CommentForm.vue`, `pkg/sanity/client.go`).
- Unificación de transporte HTTP (`postJSON`) y reducción de duplicación en pruebas del cliente Sanity Go.

### Documentación
- Documentación de la latencia de despliegue SSG en Vercel y caché CDN de Sanity en `README.md`, más actualización del plan en `docs/panelControlImplementacion.md`.

---

## [1.0.0] - 2026-10-31

Publicada en `main` mediante `#21` (`1971f16`) — **Lanzamiento completo de Release 1** (incluyendo la base previa `v0.4.0` de backend serverless `#8` y frontend SSG `#3`–`#20`).

### Añadido
- **Catálogo público Jamstack SSG:** aplicación en Nuxt 3 + Vue 3.5 + Tailwind CSS 3 + Sanity.io v3 con identidad visual Neo-Pop Mobile-First (`pages/index.vue`, `pages/product/[slug].vue`), catálogo paginado, logotipo oficial y consulta de stock en tiempo real (`useStock`).
- **Búsqueda y descubrimiento:** motor de búsqueda difusa *client-side* con sinónimos (`composables/search/`), pipeline TF-IDF en tiempo de build para productos similares y pieza destacada con explicación (`scripts/recommendations/`), e historial de vistos recientemente en `localStorage`.
- **Conversión y personalización:** carrito local de cotización con enlace dinámico a WhatsApp (`CartDrawer.vue`, `WhatsAppButton.vue`), paletas y variantes visuales configurables (`plugins/palette.ts`, `plugins/variant.ts`), y modo oscuro accesible (`useTheme.ts`).
- **Backend serverless Go y reseñas:** funciones en Go 1.22+ (`/api/comment`, `/api/rating`, `/api/search`, `/api/webhook/rebuild`) con paquetes compartidos en `pkg/` (`handlers`, `middleware`, `sanity`), verificación HMAC-SHA256 en webhook, rate limiting, CORS, sistema unificado de reseñas y calificación por estrellas (`CommentForm.vue`) con desglose y contadores atómicos.
- **SEO, analítica y calidad:** integración de Plausible Analytics (`useAnalytics.ts`), `sitemap.xml` dinámico, `robots.txt`, suites Go + Vitest + Playwright E2E, Gitleaks y SonarQube Cloud en CI.

[1.9.7]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/v1.9.6...v1.9.7
[1.9.6]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/v1.9.5...v1.9.6
[1.9.5]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/91a86ea...v1.9.5
[1.9.4]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/b9dd240...91a86ea
[1.9.3]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/cd8820b...b9dd240
[1.9.2]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/01dce73...cd8820b
[1.9.1]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/6b7be1f...01dce73
[1.9.0]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/b52b74d...6b7be1f
[1.7.2]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/ecbc8e6...b52b74d
[1.7.1]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/443702c...ecbc8e6
[1.6.3]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/04b13a8...443702c
[1.6.2]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/7a7ce74...04b13a8
[1.5.0]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/94b6d06...7a7ce74
[1.4.0]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/de447d8...94b6d06
[1.1.2]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/0a47388...de447d8
[1.1.1]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/bcb53cd...0a47388
[1.1.0]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/4abf3f0...bcb53cd
[1.0.3]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/062c38e...4abf3f0
[1.0.2]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/compare/1971f16...062c38e
[1.0.0]: https://github.com/Jose-Pablo-Martinez/lectorPobre-catalog/commit/1971f16
