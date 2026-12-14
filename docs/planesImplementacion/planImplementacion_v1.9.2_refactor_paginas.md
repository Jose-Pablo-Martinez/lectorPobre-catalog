# Plan de Implementación — Versión `1.9.2`: Refactorización Modular de `pages/index.vue` y `pages/product/[slug].vue`

> **Versión del plan:** 1.0 *(Especificación técnica lista para ejecución por bloques)*  
> **Versión objetivo del catálogo:** `v1.9.2` *(Refactorización estructural sin cambios funcionales visibles sobre `v1.9.1` — commit base `01dce73`)*  
> **Repositorio destino:** `c:\Users\j_pab\Documents\dev\lectorPobre`  
> **Rama activa:** `refactor-indexslug` *(creada desde `develop`)* → PR a `develop` → `main`  
> **Reglas y skills obligatorias:** [`AGENTS.md`](file:///c:/Users/j_pab/Documents/dev/lectorPobre/AGENTS.md) · [`quality-security-sonarqube.md`](file:///c:/Users/j_pab/Documents/dev/lectorPobre/.agents/rules/quality-security-sonarqube.md) · [`testing-vyv.md`](file:///c:/Users/j_pab/Documents/dev/lectorPobre/.agents/rules/testing-vyv.md) · [`ui-ux-quality`](file:///c:/Users/j_pab/Documents/dev/lectorPobre/.agents/skills/ui-ux-quality/SKILL.md) · [`check-pr`](file:///c:/Users/j_pab/Documents/dev/lectorPobre/.agents/skills/check-pr/SKILL.md)

---

## Tabla de Contenido

1. [Diagnóstico, Objetivos, Métricas e Invariantes](#1-diagnóstico-objetivos-métricas-e-invariantes)
2. [Mapa Completo de Archivos (Nuevos y Modificados)](#2-mapa-completo-de-archivos-nuevos-y-modificados)
3. [Especificación Técnica Exacta por Fase (`R1` – `R5`)](#3-especificación-técnica-exacta-por-fase-r1--r5)
4. [Estrategia de Ejecución por Bloques y Quality Gates](#4-estrategia-de-ejecución-por-bloques-y-quality-gates)
5. [Secuencia Sugerida de Commits Atómicos Manuales (`Conventional Commits`)](#5-secuencia-sugerida-de-commits-atómicos-manuales-conventional-commits)

---

## 1. Diagnóstico, Objetivos, Métricas e Invariantes

### 1.1 Diagnóstico Actual

Actualmente las dos páginas principales concentran **`2,129` líneas** en total:
- **`pages/index.vue`:** `980` líneas.
- **`pages/product/[slug].vue`:** `1,149` líneas.

Problemas técnicos que genera esta concentración:
1. **Violación de SRP y alta carga cognitiva:** ambas vistas mezclan orquestación de página con lógica y marcado autónomos de bloques independientes (tarjeta destacada con tooltip y carrito, barra sticky de escritorio, galería con miniaturas, aritmética optimista de calificaciones, barra sticky móvil).
2. **Punto ciego en cobertura de pruebas (`vitest.config.ts` y `sonar-project.properties`):** `pages/**` está excluido de la medición V8 y SonarQube; extraer ~750 líneas hacia `components/` y `composables/catalog/` somete esa lógica crítica al gate obligatorio de `>= 90 %`.
3. **3 enlaces internos rezagados con `<a :href>`:** en `pages/index.vue` (imagen y título de la tarjeta destacada, líneas `546` y `648`) y `pages/product/[slug].vue` (badges de subcategoría, línea `889`), que aún provocan recarga completa en 3G y deben migrar a `<NuxtLink :to>`.
4. **Costo de contexto en agentes IA:** leer y editar archivos de ~1,000+ líneas consume más tokens y eleva el riesgo de omisiones en ediciones futuras antes de `v2.0.0`.

### 1.2 Metas Cuantitativas

| Métrica | Actual (`01dce73`) | Meta `v1.9.2` |
|---|---|---|
| `pages/index.vue` | `980` líneas | **`~450–520` líneas** (`-45 %` a `-54 %`) |
| `pages/product/[slug].vue` | `1,149` líneas | **`~480–540` líneas** (`-53 %` a `-58 %`) |
| Regresiones en suite existente | — | **`0`** (`CatalogControls.test.ts` y `ProductDetail.test.ts` 100 % en verde) |
| Cobertura en archivos nuevos (`8` archivos) | — | **`>= 90 %`** en sentencias y líneas |
| SonarQube Cloud | `0` issues | **`0` issues** y **`< 1 %` duplicación** |

> [!IMPORTANT]
> **Invariante de Oro (Zero Visual / Contract Drift):** esta refactorización es estrictamente estructural. Se conservan sin cambios todos los `data-testid`, atributos ARIA, `min-h-[44px]`, Dark Mode (`html.dark`), compatibilidad con las 3 variantes `RF-16`, `prefers-reduced-motion`, cero emojis y comportamiento observable en `360×800 px` y `1280×800 px`.

---

## 2. Mapa Completo de Archivos (Nuevos y Modificados)

| Archivo | Acción | Fase | Responsabilidad |
|---|---|---|---|
| `components/FeaturedProductCard.vue` | Crear | R1 | Tarjeta destacada *"Me lo dijo un periquito..."* con tooltip accesible, `ProtectedImage`, variantes/carrito y `<NuxtLink>` |
| `components/DesktopStickySearchBar.vue` | Crear | R1 | Barra rápida fija inteligente de escritorio (simétrica a `MobileFloatingFilterBar.vue`) |
| `components/CatalogPagination.vue` | Crear | R1 | Controles táctiles `min-h-[44px]` de paginación (`RF-19`) |
| `components/CatalogEmptyState.vue` | Crear | R1 | Estado vacío de búsqueda/subcategorías con botón de limpieza y grid de sugerencias |
| `pages/index.vue` | Refactorizar | R1 | Orquestación limpia (`~450–520` L), removiendo refs, computeds, handlers e imports trasladados |
| `composables/catalog/productRatingState.ts` | Crear | R2 | Función pura `applyOptimisticRatingUpdate` para actualización atómica del desglose 1–5 estrellas |
| `components/ProductGallery.vue` | Crear | R2 | Galería 1:1 `ProtectedImage`, placeholder, tira de miniaturas `140×140` y sincronización con `activeImageRef` |
| `components/ProductSecondaryInfo.vue` | Crear | R2 | Descripción completa y etiquetas `#palabrasClave` colapsables (`maxVisibleTags = 6` + `"+N etiquetas más"`) |
| `components/ProductMobileStickyBar.vue` | Crear | R2 | Barra sticky inferior móvil (`< lg`) con `Transition`, `safe-area-inset-bottom` y CTA táctil |
| `pages/product/[slug].vue` | Refactorizar | R2 | Orquestación limpia (`~480–540` L) + migración de `detail-subcategory` `<a :href>` a `<NuxtLink :to>` |
| `tests/unit/CatalogPageComponents.test.ts` | Crear | R3 | Casos `UT-REF-01..04` para los 4 nuevos componentes de `index.vue` (`>= 90 %` cobertura) |
| `tests/unit/ProductDetailComponents.test.ts` | Crear | R4 | Casos `UT-REF-05..08` para lógica pura y 3 componentes de `[slug].vue` (`>= 90 %` cobertura) |
| `README.md` y `docs/VyV_LectorPobre.md` | Modificar | R5 | Actualizar árbol (`42 SFCs`, nuevo módulo en `composables/catalog/`) y `VyV_LectorPobre.md` a **v1.5** |

---

## 3. Especificación Técnica Exacta por Fase (`R1` – `R5`)

### Fase R1 — Modularización de `pages/index.vue`

1. **Crear `components/FeaturedProductCard.vue`:**
   - Usar Vue 3.5 *Reactive Props Destructure* directo (`producto: Producto`, `motivoRecomendacion: string`, `umbralStockBajo = 5`).
   - Encapsular `useSanityImage`, `useCart`, `useCartFeedback`, `useVariantQuickSelect`, tooltip accesible (usar `useId()` de Vue 3.5 para `aria-describedby`), `ProtectedImage` (`loading="eager"`, `fetchpriority="high"`), cálculo de variantes (`hasProductVariants`, `getActiveVariants`, `getProductPriceSummary`, `getProductTotalStock`) y CTA dual móvil/escritorio.
   - **Migrar los 2 `<a :href="detalleRecomendadoHref">` restantes (imagen y título) a `<NuxtLink :to="detalleHref">`**, junto con el botón `"Ver más"` que ya usa `<NuxtLink>`.
   - Añadir `<output aria-live="polite" class="sr-only">` coherente con `ProductCard.vue` para anunciar agregado/límite de carrito.
   - **Preservar exactos todos los `data-testid`:** `featured-product-section`, `featured-product-placeholder`, `featured-product-badge`, `featured-reason-trigger`, `featured-product-reason`, `featured-product-price`, `featured-options-count`, `featured-detail-link`, `featured-add-to-order`.

2. **Crear `components/DesktopStickySearchBar.vue`:**
   - **Props:** `visible: boolean`, `searchQuery: string`, `activeFilterCount: number`, `hasActiveChips: boolean`.
   - **Emits:** `focusSearch: []`, `openFilters: []`, `resetAll: []`.
   - **Preservar exactos:** `<Transition>` de entrada/salida y `data-testid` (`desktop-smart-sticky-bar`, `desktop-sticky-search-trigger`, `desktop-sticky-filters-trigger`, `desktop-sticky-reset`).

3. **Crear `components/CatalogPagination.vue`:**
   - **Props / Emits:** `currentPage: number`, `totalPages: number`; `update:currentPage: [page: number]` (o `defineModel<number>('currentPage', { required: true })`).
   - Renderiza `<nav v-if="totalPages > 1">` con botones `min-h-[44px]` y **`data-testid="catalog-pagination"`** intacto.

4. **Crear `components/CatalogEmptyState.vue`:**
   - **Props / Emits:** `suggestedProducts: Producto[]`, `selectedSubcategoriesCount: number`, `umbralStockBajo = 5`; `clearSubcategories: []`.
   - **Preservar exactos:** `empty-search-state`, `empty-clear-subcategories` (visible solo si `selectedSubcategoriesCount > 1`), `empty-state-suggestions` con grid de `<ProductCard />`.

5. **Refactorizar `pages/index.vue`:**
   - Reemplazar las 4 secciones de plantilla por `<FeaturedProductCard />`, `<CatalogPagination />`, `<CatalogEmptyState />` y `<DesktopStickySearchBar />`.
   - Eliminar computeds, refs, handlers e imports ya trasladados (`Bird`, `Check`, `ChevronLeft`, `ChevronRight`, `CircleAlert`, `ImageIcon`, `Layers`, `Search`, `ShoppingBag`, `SlidersHorizontal`, `ArrowRight`, `useCart`, `useCartFeedback`, `useVariantQuickSelect`, `useSanityImage`, `getActiveVariants`, `getProductPriceSummary`, `getProductTotalStock`, `hasProductVariants`, `obtenerClasesBotonPedido`).
   - Mantener `watch(productos, ... reconcileWithCatalog)` y toda la orquestación de filtros, URL, SEO/JSON-LD y `useSmartStickyBar` (`~450–520` líneas finales).

---

### Fase R2 — Modularización de `pages/product/[slug].vue`

1. **Crear `composables/catalog/productRatingState.ts`:**
   - Exportar la función pura y tipada:
     ```ts
     export interface RatingUpdateResult {
         productoActualizado: Producto;
         nuevoValor: number;
     }

     export function applyOptimisticRatingUpdate(
         producto: Producto,
         evento: number | RatingUpdatedPayload
     ): RatingUpdateResult
     ```
   - Encapsula la aritmética exacta actual de `manejarRatingActualizado` en `[slug].vue`: desglose `rating1Count..rating5Count`, manejo de `eraModificacion` decrementando `valorPrevio` sin incrementar `ratingCount` ni producir negativos, suma ponderada, promedio redondeado a 1 decimal y retorno inmutable del `Producto` actualizado.

2. **Crear `components/ProductGallery.vue`:**
   - **Props (Vue 3.5 destructure):** `productName: string`, `activeVariantName?: string | null`, `images: SanityImage[]`, `activeImageRef?: string | null`.
   - Encapsular `useSanityImage()`, `indiceImagenActiva = ref(0)`, `errorImagenActiva = ref(false)`, `watch(() => activeImageRef, ...)` (reinicia a `0` solo cuando cambia `_ref` resuelto — **conserva la galería si dos variantes comparten la misma imagen heredada**), `ProtectedImage` principal (`width=800`, `height=800`, `loading="eager"`, `fetchpriority="high"`, `img-test-id="detail-main-image"`), fallback `detail-image-placeholder` y tira `<fieldset data-testid="detail-thumbnails">` con miniaturas `140×140` y `min-h-[44px]`.

3. **Crear `components/ProductSecondaryInfo.vue`:**
   - **Props:** `description?: string | null`, `tags?: string[]`, `maxVisibleTags = 6`.
   - Encapsular `mostrarTodasEtiquetas = ref(false)` y `watch(() => [tags, description])` para resetear al cambiar de producto.
   - **Preservar exactos:** `detail-secondary-info`, `detail-description`, `detail-tags-list`, `detail-tag-chip`, `detail-tags-toggle` (`min-h-[44px]`, `:aria-expanded`, textos `"+N etiquetas más"` / `"Ver menos"`).

4. **Crear `components/ProductMobileStickyBar.vue`:**
   - **Props / Emits:** `visible: boolean`, `label: string`, `priceFormatted: string`; `add: []`.
   - **Preservar exactos:** `<Transition name="lp-sticky-bar">`, `mobile-sticky-cta`, `mobile-sticky-add-button`, `env(safe-area-inset-bottom)`, `min-h-[44px]` y clases responsivas `lg:hidden`.

5. **Refactorizar `pages/product/[slug].vue`:**
   - **Migrar el `<a :href>` restante en badges de subcategoría (`data-testid="detail-subcategory"`) a `<NuxtLink :to="...">`.**
   - Conectar `<ProductGallery />`, `<ProductSecondaryInfo />`, `<ProductMobileStickyBar />` y `applyOptimisticRatingUpdate`.
   - Eliminar computeds/handlers/imports ya encapsulados (`ImageIcon`, `resolveVariantImage`, etc.), reduciendo el archivo a `~480–540` líneas.
   - Mantener intactos `hydrateFromCatalogCache`, `useAsyncData({ lazy: true, watch: [slugParam] })`, `ProductDetailSkeleton`, `buyBoxRef` + `IntersectionObserver`, `footerObserver` (`footer-intersection`), `StarRating`, `CommentForm`, `SimilarProducts`, `RecentlyViewed` y `useSeoMeta`/`useHead`.

---

### Fase R3 — Pruebas Unitarias de Catálogo (`tests/unit/CatalogPageComponents.test.ts`)

1. **`UT-REF-01` (`FeaturedProductCard.vue`):**
   - Producto simple: renderiza badge `"Me lo dijo un periquito..."`, precio exacto, `<NuxtLink>` en imagen/título/botón, agrega al carrito en 1 clic, muestra estado límite de stock con `aria-live="polite"`.
   - Producto con variantes: muestra `"Desde $X"`, `"N opciones"`, CTA `"Elegir opción"` y dispara `openQuickSelect`; producto agotado deshabilita CTA y muestra badge; sin imagen renderiza `featured-product-placeholder`.
   - Tooltip de explicabilidad: abre y cierra con hover/focus/click/`Escape`.
2. **`UT-REF-02` (`DesktopStickySearchBar.vue`):**
   - Visibilidad condicional con `visible`, badge con `activeFilterCount`, botón `desktop-sticky-reset` solo si `hasActiveChips === true`, y emisión de `focusSearch`, `openFilters` y `resetAll`.
3. **`UT-REF-03` (`CatalogPagination.vue`):**
   - No renderiza con `totalPages <= 1`; deshabilita *"Anterior"* en página `1` y *"Siguiente"* en última página; emite la página esperada al hacer clic.
4. **`UT-REF-04` (`CatalogEmptyState.vue`):**
   - Muestra `empty-clear-subcategories` solo cuando `selectedSubcategoriesCount > 1`, emite `clearSubcategories` y renderiza `ProductCard` por cada sugerencia.

---

### Fase R4 — Pruebas Unitarias de Detalle (`tests/unit/ProductDetailComponents.test.ts`)

1. **`UT-REF-05` (`productRatingState.ts`):**
   - Prueba la función pura real sin mocks: nueva calificación desde `0`, suma con desglose previo existente, modificación de calificación (`eraModificacion: true` decrementando estrella previa sin incrementar `ratingCount` ni generar negativos) y argumento numérico simple.
2. **`UT-REF-06` (`ProductGallery.vue`):**
   - Monta imagen principal `800×800` y miniaturas `140×140`, cambia imagen activa al pulsar miniatura, reinicia a índice `0` cuando cambia `activeImageRef` y **mantiene el índice actual cuando `activeImageRef` no cambia**; muestra `detail-image-placeholder` si `images` está vacío o la imagen emite `@error`.
3. **`UT-REF-07` (`ProductSecondaryInfo.vue`):**
   - No renderiza bloque si faltan descripción y etiquetas; colapsa etiquetas > 6 con `"+N etiquetas más"`; expande/contrae actualizando `aria-expanded`; reinicia estado al cambiar props.
4. **`UT-REF-08` (`ProductMobileStickyBar.vue`):**
   - Muestra/oculta según `visible`, renderiza etiqueta + precio, botón `min-h-[44px]` y emite `add` al hacer clic.

---

### Fase R5 — Actualización Documental (`README.md` y `docs/VyV_LectorPobre.md`)

1. **`README.md` (raíz — EN y ES):**
   - Actualizar conteo y lista en `components/` (`42 SFCs`, incorporando los 7 nuevos componentes extraídos) y `composables/` (incorporando `catalog/productRatingState.ts`).
   - Actualizar versión de `VyV_LectorPobre.md` a **v1.5** en ambas tablas de documentación.
   - **Prohibido mencionar o enlazar planes internos de implementación** (`implementationPlan.md`, `planImplementacion_v*.md`, `panelControlImplementacion.md`).
2. **`docs/VyV_LectorPobre.md` (v1.4 → v1.5):**
   - Registrar los casos `UT-REF-01` a `UT-REF-08` trazados a `RF-01`, `RF-02`, `RF-06`, `RF-19`, `RNF-02` y `RNF-05`.

---

## 4. Estrategia de Ejecución por Bloques y Quality Gates

### 4.1 Ejecución Ordenada en 3 Bloques (`Hydrogen` + Auditoría `Neon`)

1. **Bloque A:** Fase **R1** + Fase **R3** (modularización de `pages/index.vue` + `UT-REF-01..04`). Validar `vue-tsc` + `vitest run --coverage`.
2. **Bloque B:** Fase **R2** + Fase **R4** (modularización de `pages/product/[slug].vue` + `UT-REF-05..08`). Validar `vue-tsc` + `vitest run --coverage`.
3. **Bloque C:** Fase **R5** + ejecución completa del skill `/check-pr` + revisión contra `ui-ux-quality`.

### 4.2 Quality Gates No Negociables

En Windows PowerShell 5.1 separar comandos con `;` y verificar `$LASTEXITCODE` tras cada paso (usar binarios de `.\node_modules\.bin\` si `pnpm` global presenta fallos):

```powershell
go test ./... -v -cover "-coverprofile=coverage.out"
go vet ./...
.\node_modules\.bin\vue-tsc.cmd --noEmit
.\node_modules\.bin\vitest.cmd run --coverage
.\node_modules\.bin\tsx.cmd scripts/recommendations/build.ts
.\node_modules\.bin\nuxt.cmd generate
```

- **Cobertura `>= 90 %`** en cada uno de los **8 archivos nuevos** (`7` componentes + `productRatingState.ts`) y 100 % verde en `CatalogControls.test.ts` y `ProductDetail.test.ts`.
- **0 issues SonarQube**, **`< 1 %` duplicación**, complejidad cognitiva `<= 15`, cero emojis en UI y `<NuxtLink>` en el 100 % de enlaces internos.
- **Política de commits:** **PROHIBIDO ejecutar `git commit` o `git push` automáticamente**.

---

## 5. Secuencia Sugerida de Commits Atómicos Manuales (`Conventional Commits`)

```bash
# Commit 1: Modularización de pages/index.vue (R1)
git add components/FeaturedProductCard.vue components/DesktopStickySearchBar.vue components/CatalogPagination.vue components/CatalogEmptyState.vue pages/index.vue
git commit -m "refactor(catalog): extraer secciones autónomas de index.vue a componentes modulares [RF-01, RF-19, RNF-05]"

# Commit 2: Modularización de pages/product/[slug].vue y aritmética pura de ratings (R2)
git add composables/catalog/productRatingState.ts components/ProductGallery.vue components/ProductSecondaryInfo.vue components/ProductMobileStickyBar.vue pages/product/[slug].vue
git commit -m "refactor(product): extraer galería, barra sticky, tags y estado de ratings de detalle [RF-02, RF-06, RNF-05]"

# Commit 3: Pruebas unitarias de componentes del catálogo (R3)
git add tests/unit/CatalogPageComponents.test.ts
git commit -m "test(catalog): cubrir componentes extraídos de index.vue con >=90% cobertura [RF-01, RF-19]"

# Commit 4: Pruebas unitarias de detalle de producto (R4)
git add tests/unit/ProductDetailComponents.test.ts
git commit -m "test(product): cubrir galería, barra sticky, info secundaria y ratings puros con >=90% [RF-02, RF-06]"

# Commit 5: Actualización documental post-refactor (R5)
git add README.md docs/VyV_LectorPobre.md
git commit -m "docs(catalog): actualizar estructura de componentes en README y casos UT-REF en VyV v1.5 [RF-01, RF-02]"
```

---

*Plan v1.0 para `lectorpobre` `v1.9.2` — Rama `refactor-indexslug` — Diciembre 2026.*
