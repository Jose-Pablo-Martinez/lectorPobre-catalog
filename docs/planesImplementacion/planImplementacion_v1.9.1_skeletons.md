# Plan de Implementación — Versión `1.9.1`: Skeletons de Carga Progresiva (UX en Redes Lentas) y Sincronización Documental Post-v1.9.0

> **Versión del plan:** 1.0 *(Listo para ejecución directa por agentes)*  
> **Versión objetivo del catálogo:** `v1.9.1` *(Patch UX & Documentation Alignment sobre `v1.9.0` ya integrado en `main` — commit `6b7be1f`)*  
> **Repositorio destino:** `c:\Users\j_pab\Documents\dev\lectorPobre`  
> **Rama activa de trabajo:** `add-skeletonux` *(creada desde `main`)* → PR a `main`  
> **Reglas y skills obligatorias para el ejecutor:** [`AGENTS.md`](file:///c:/Users/j_pab/Documents/dev/lectorPobre/AGENTS.md) · [`quality-security-sonarqube.md`](file:///c:/Users/j_pab/Documents/dev/lectorPobre/.agents/rules/quality-security-sonarqube.md) · [`testing-vyv.md`](file:///c:/Users/j_pab/Documents/dev/lectorPobre/.agents/rules/testing-vyv.md) · [`ui-ux-quality`](file:///c:/Users/j_pab/Documents/dev/lectorPobre/.agents/skills/ui-ux-quality/SKILL.md) · [`check-pr`](file:///c:/Users/j_pab/Documents/dev/lectorPobre/.agents/skills/check-pr/SKILL.md)

---

## Tabla de Contenido

1. [Diagnóstico, Objetivos y Alcance](#1-diagnóstico-objetivos-y-alcance)
2. [Mapa Completo de Archivos (Nuevos y Modificados)](#2-mapa-completo-de-archivos-nuevos-y-modificados)
3. [Fases de Implementación Detalladas (`S1` – `S5`)](#3-fases-de-implementación-detalladas-s1--s5)
4. [Quality Gates y Checklist de Auditoría (`/check-pr` + `ui-ux-quality`)](#4-quality-gates-y-checklist-de-auditoría-check-pr--ui-ux-quality)
5. [Secuencia Sugerida de Commits Atómicos Manuales (`Conventional Commits`)](#5-secuencia-sugerida-de-commits-atómicos-manuales-conventional-commits)

---

## 1. Diagnóstico, Objetivos y Alcance

### 1.1 Diagnóstico en Redes Lentas (`v1.9.0` actual)

Aunque `lectorpobre` compila en SSG (`vercel-static`), en conexiones 3G, datos móviles saturados o navegación en cliente el usuario no recibe retroalimentación visual clara en **4 puntos concretos** del flujo:

1. **`components/ProtectedImage.vue`:** todas las imágenes del catálogo pasan por `/media` con `loading="lazy"`. Hoy muestran un rectángulo vacío inmóvil mientras descargan en tarjetas, galería de producto, miniaturas y `CartDrawer`, haciendo creer al usuario que la foto no existe o falló.
2. **`pages/product/[slug].vue` (líneas 104 y 674–948):** `useAsyncData` descarta `pending` (`const { data } = useAsyncData(...)`) y el template solo alterna `v-if="producto"` frente a `v-else` (`data-testid="product-not-found"`). Si la navegación cliente tarda en resolver `data`, aparece temporalmente un **falso estado de error** (*"Al periquito se le perdió la pieza"*).
3. **`app.vue`:** carece de `<NuxtLoadingIndicator />`, por lo que al tocar un enlace en móvil lento no hay barra de progreso superior confirmando que la navegación inició.
4. **`pages/index.vue` (líneas 759–774):** el estado `pending && productos.length === 0` dibuja 4 bloques `animate-pulse` inline que no replican la anatomía real de `ProductCard.vue` ni completan 2 filas en desktop.

### 1.2 Desfase Documental Detectado Tras `v1.9.0`

- **`README.md` (raíz):** reporta aún `27 SFCs` en lugar de los `33` existentes tras `v1.9.0` (`35` al añadir `ProductCardSkeleton.vue` y `ProductDetailSkeleton.vue`) y omite los nuevos componentes, composables, objetos Sanity y scripts de variantes.
- **`docs/ERS_LectorPobre.md` (v1.4):** menciona `v1.7.2` en producción y `v1.9.0` como evolución pendiente, además de no incluir el feedback progresivo con skeletons (`RNF-02` / `RNF-05` WCAG 2.2 AA).
- **`docs/VyV_LectorPobre.md` (v1.3):** necesita registrar los nuevos casos unitarios `UT-SKEL-01..03`.

### 1.3 Qué NO Cambia en `v1.9.1`

- **`components/StockIndicator.vue`:** ya muestra `Loader2` (`animate-spin`) + `"Verificando disponibilidad"` en tiempo real.
- **`components/SimilarProducts.vue`:** ya cuenta con respaldo inmediato en memoria usando productos de la misma categoría mientras descarga `/data/recommendations.json` (añadir skeleton aquí provocaría parpadeo innecesario).
- **Backend Go (`api/`, `pkg/`), esquemas Sanity (`sanity/`) y botón WhatsApp (`https://wa.me/...`):** el botón de cotización usa la función oficial *Click to Chat* de Meta sin API no oficial ni riesgo de bloqueo.

---

## 2. Mapa Completo de Archivos (Nuevos y Modificados)

| Archivo | Acción | Fase | Responsabilidad |
|---|---|---|---|
| `components/ProtectedImage.vue` | Modificar | S1 | Shimmer/skeleton cache-safe (`opacity-0` → `opacity-100`) compatible con `/media`, cambio de variante y `CLS = 0` |
| `components/ProductCardSkeleton.vue` | Crear | S2 | Skeleton estructural espejo de `ProductCard.vue` (`aspect-square` + categoría + título 2L + precio + botón `min-h-[44px]`) |
| `components/ProductDetailSkeleton.vue` | Crear | S2 | Skeleton espejo del Split Layout de `[slug].vue` (`lg:col-span-6` imagen + miniaturas / `lg:col-span-6` selector + Buy Box) |
| `pages/index.vue` | Modificar | S2 | Reemplazar 4 `div` inline por 8 `<ProductCardSkeleton />` con `role="status"`, `aria-busy="true"` y `sr-only` |
| `pages/product/[slug].vue` | Modificar | S2 | Extraer `pending` de `useAsyncData`, agregar `initialPending`, renderizar `<ProductDetailSkeleton />` antes de `product-not-found` |
| `app.vue` | Modificar | S3 | Agregar `<NuxtLoadingIndicator color="var(--color-brand-primario, #e4007c)" :height="3" :throttle="150" />` |
| `tests/unit/ProtectedImage.test.ts` | Modificar | S4 | Añadir `UT-SKEL-01` (carga real, imagen en caché `complete`, cambio de `src`, `showSkeleton: false`, `@error`) |
| `tests/unit/CatalogSkeletons.test.ts` | Crear | S4 | Añadir `UT-SKEL-02` (contratos ARIA, `motion-safe:animate-pulse`, Dark Mode, geometría `44px`, cero emojis) |
| `tests/unit/ProductDetail.test.ts` | Modificar | S4 | Añadir `UT-SKEL-03` (`initialPending: true` muestra skeleton y evita falso `product-not-found`) |
| `README.md` | Modificar | S5 | Sincronizar EN/ES con `v1.9.0` + `v1.9.1` (`35 SFCs`, nuevos módulos/archivos, **sin enlaces a planes internos**) |
| `docs/ERS_LectorPobre.md` | Modificar | S5 | Actualizar a **v1.5** consolidando `v1.9.0` en producción + carga progresiva/WCAG 2.2 en `RF-01`, `RF-02`, `RNF-02`, `RNF-05` y §4 |
| `docs/VyV_LectorPobre.md` | Modificar | S5 | Actualizar a **v1.4** registrando `UT-SKEL-01..03` |

---

## 3. Fases de Implementación Detalladas (`S1` – `S5`)

### Fase S1 — Shimmer / Skeleton Cache-Safe en `components/ProtectedImage.vue`

1. **Migración a Vue 3.5 nativo:**
   - Reemplazar `withDefaults(defineProps<ProtectedImageProps>(), ...)` por *Reactive Props Destructure* directo sobre `defineProps<ProtectedImageProps>()` con valores por defecto nativos (sin asignar a variable intermedia `props`).
   - Añadir prop opcional `showSkeleton = true` en `ProtectedImageProps`.
   - Usar `useTemplateRef<HTMLImageElement>('imgEl')` en lugar de lecturas manuales del DOM.
2. **Estado reactivo resistente a caché y cambio de variantes:**
   - Declarar `isLoaded = ref(false)` y `hasError = ref(false)`.
   - Implementar helper puro `syncImageLoadedState()`: si `imgEl.value?.complete && imgEl.value.naturalWidth > 0`, marcar `isLoaded.value = true`.
   - En `onMounted`: llamar `syncImageLoadedState()` para evitar que imágenes ya cacheadas queden atrapadas en skeleton o parpadeen en redes rápidas.
   - Observar `watch(() => src, async () => { hasError.value = false; isLoaded.value = false; await nextTick(); syncImageLoadedState(); })` para reiniciar suavemente el shimmer cuando el usuario cambie de variante con imagen propia en `pages/product/[slug].vue`.
   - Manejadores de evento:
     - `handleLoad()`: `isLoaded.value = true`.
     - `handleError(event: Event)`: `hasError.value = true; isLoaded.value = true; emit('error', event)`.
3. **Renderizado accesible y `CLS = 0`:**
   - Capa shimmer (antes de `<img>` o por debajo con `z-0`):
     ```vue
     <div
       v-if="showSkeleton && !isLoaded && !hasError"
       class="absolute inset-0 bg-zinc-200/80 dark:bg-slate-800/80 motion-safe:animate-pulse"
       aria-hidden="true"
       data-testid="protected-image-skeleton"
     />
     ```
   - En `<img>` (`ref="imgEl"`): mantener `width`, `height`, `loading`, `decoding`, `fetchpriority`, `draggable="false"`, `pointer-events-none select-none` y aplicar transición GPU-friendly:
     `transition-opacity duration-200 motion-reduce:transition-none` alternando `opacity-0` (solo mientras `showSkeleton && !isLoaded && !hasError`) y `opacity-100`.
   - Conservar íntegros `@contextmenu.prevent`, `@dragstart.prevent` y la capa escudo `protected-image-shield`.
4. **Impacto automático en toda la tienda:** tarjetas (`ProductCard.vue`), destacado (`pages/index.vue`), galería y miniaturas (`pages/product/[slug].vue`), miniaturas (`CartDrawer.vue`) y `SimilarProducts.vue`.

---

### Fase S2 — Skeletons Estructurales (`ProductCardSkeleton.vue`, `ProductDetailSkeleton.vue`) e Integración en Páginas

1. **Crear `components/ProductCardSkeleton.vue`:**
   - Replicar fielmente la anatomía de `ProductCard.vue` para que la transición skeleton → tarjeta real no produzca saltos de layout (`CLS < 0.1`):
     - Contenedor `<div class="tarjeta-producto bg-white dark:bg-slate-800/90 rounded-xl border border-zinc-200 dark:border-slate-700/80 overflow-hidden shadow-sm flex flex-col" aria-hidden="true" data-testid="product-card-skeleton">`.
     - Marco `aspect-square bg-zinc-200/80 dark:bg-slate-700/60 border-b border-zinc-100 dark:border-slate-700/60 motion-safe:animate-pulse`.
     - Cuerpo `flex flex-col flex-1 justify-between p-3.5 sm:p-4 gap-3`:
       - Bloque superior: barra de categoría (`h-3 w-1/3 rounded`), dos líneas de título (`h-4 w-5/6 rounded`, `h-4 w-2/3 rounded`).
       - Bloque inferior (`pt-2.5 border-t border-zinc-100 dark:border-slate-700/60 space-y-2.5`): fila de precio (`h-4 w-1/4 rounded` + `h-5 w-1/3 rounded`) y botón táctil simulado (`min-h-[44px] w-full rounded-lg bg-zinc-200/80 dark:bg-slate-700/60 motion-safe:animate-pulse`).
   - Cero emojis; respetar compatibilidad con las 3 variantes `RF-16` (`.tarjeta-producto` sin `!important`).

2. **Integrar en `pages/index.vue` (líneas 759–774):**
   - Importar `ProductCardSkeleton`.
   - Reemplazar los 4 `div` genéricos por:
     ```vue
     <div
       v-if="pending && productos.length === 0"
       class="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6"
       role="status"
       aria-busy="true"
       aria-label="Cargando catálogo"
       data-testid="catalog-loading-skeleton"
     >
       <span class="sr-only">Cargando catálogo de productos...</span>
       <ProductCardSkeleton v-for="n in 8" :key="n" />
     </div>
     ```

3. **Crear `components/ProductDetailSkeleton.vue`:**
   - Replicar exactamente el Split Layout de `pages/product/[slug].vue`:
     - Contenedor raíz `<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start" role="status" aria-busy="true" aria-label="Cargando detalle del producto" data-testid="product-detail-skeleton">` + `<span class="sr-only">Cargando detalle de la pieza...</span>`.
     - Columna izquierda (`lg:col-span-6 space-y-3 sm:space-y-4`): cuadro `aspect-square w-full rounded-2xl bg-zinc-200/80 dark:bg-slate-800/80 border border-zinc-200 dark:border-slate-800 motion-safe:animate-pulse` + tira `grid grid-cols-5 gap-2.5 sm:gap-3` con 4 miniaturas `aspect-square rounded-lg`.
     - Columna derecha (`lg:col-span-6`): tarjeta `bg-white dark:bg-slate-900/90 rounded-2xl border border-zinc-200 dark:border-slate-800 p-5 sm:p-6 space-y-5`:
       - Fila de badges (`h-6 w-24 rounded-full`, `h-6 w-28 rounded-full`).
       - Título (`h-7 w-4/5 rounded`) + precio (`h-8 w-1/3 rounded`).
       - Simulación de `VariantSelector` (etiqueta `h-3.5 w-20` + 3 chips `min-h-[44px] w-24 rounded-lg`).
       - Simulación de Buy Box: stepper (`min-h-[44px] w-36 rounded-lg`) + 2 botones CTA (`min-h-[44px] w-full rounded-lg`).
       - Líneas de descripción secundaria (`h-3.5 w-full`, `h-3.5 w-11/12`, `h-3.5 w-2/3`).
   - Cero emojis y colores accesibles en claro/oscuro.

4. **Integrar estado `pending` en `pages/product/[slug].vue`:**
   - Añadir `initialPending?: boolean` (default `false`) a `ProductDetailPageProps` y desestructurarlo en `defineProps<ProductDetailPageProps>()`.
   - Declarar `const pendingDetalle = ref<boolean>(initialPending);`.
   - En el bloque `useAsyncData` (línea 104): desestructurar `const { data, pending } = useAsyncData(...)` y añadir:
     ```ts
     watch(
       () => pending.value,
       (isPending) => {
         pendingDetalle.value = isPending;
       },
       { immediate: true, flush: 'sync' }
     );
     ```
   - En `<template>` (entre línea 935 y línea 948):
     - `v-if="producto"` → vista actual del producto.
     - `v-else-if="pendingDetalle"` → `<ProductDetailSkeleton />`.
     - `v-else` → bloque actual `data-testid="product-not-found"`.

---

### Fase S3 — Indicador Global de Navegación en `app.vue`

1. En `app.vue`, añadir `<NuxtLoadingIndicator color="var(--color-brand-primario, #e4007c)" :height="3" :throttle="150" />` antes de `<NuxtLayout>`.
2. **Justificación UX:** `:throttle="150"` evita mostrar barras en transiciones instantáneas (< 150 ms) y proporciona feedback inmediato en navegaciones lentas sobre redes móviles. Respeta el token dinámico `RF-15` (`--color-brand-primario`) sin hardcodear estilos rígidos.

---

### Fase S4 — Pruebas Unitarias y Verificación VyV (`>= 90 %` en código nuevo, sin sobre-mocking)

1. **`tests/unit/ProtectedImage.test.ts` (`UT-SKEL-01`):**
   - Al montar con `showSkeleton` por defecto, muestra `[data-testid="protected-image-skeleton"]` y la `<img>` inicia con clase `opacity-0`.
   - Al disparar `@load`, oculta el skeleton y la `<img>` pasa a `opacity-100`.
   - Al cambiar la prop `src` (simulación de cambio de variante), reaparece el skeleton hasta completar el nuevo `@load`.
   - Si el elemento `<img>` ya tiene `complete === true` y `naturalWidth > 0` al montar, sincroniza `isLoaded = true` sin mostrar skeleton bloqueado.
   - Si `showSkeleton: false`, no renderiza `[data-testid="protected-image-skeleton"]`.
   - Si ocurre `@error`, oculta el skeleton y emite `error`.
2. **`tests/unit/CatalogSkeletons.test.ts` (`UT-SKEL-02` — archivo nuevo):**
   - Montar componentes reales `ProductCardSkeleton` y `ProductDetailSkeleton` con `@vue/test-utils`:
     - Verificar `role="status"`, `aria-busy="true"`, texto `.sr-only` y `data-testid`.
     - Verificar `motion-safe:animate-pulse` (respeta `prefers-reduced-motion`), clases `dark:`, geometría `aspect-square` y contenedores `min-h-[44px]`.
     - Verificar ausencia total de emojis en texto renderizado.
3. **`tests/unit/ProductDetail.test.ts` (`UT-SKEL-03`):**
   - Con `initialProducto: null` e `initialPending: true`, renderiza `[data-testid="product-detail-skeleton"]` y **no** renderiza `[data-testid="product-not-found"]`.
   - Con `initialProducto: null` e `initialPending: false`, renderiza `[data-testid="product-not-found"]`.

---

### Fase S5 — Actualización Documental (`README.md`, `docs/ERS_LectorPobre.md`, `docs/VyV_LectorPobre.md`)

1. **`README.md` (raíz — secciones en inglés y español):**
   - **Regla estricta:** **prohibido agregar referencias o enlaces a planes internos de implementación** (`implementationPlan.md`, `planImplementacion_v1.9.0_variantes.md`, `planImplementacion_v1.9.1_skeletons.md`, `panelControlImplementacion.md`).
   - **Introducción (EN y ES):** actualizar describiendo las capacidades ya liberadas del catálogo público: productos simples + variantes/subproductos, selector táctil `VariantSelector`, modal rápido global (`VariantQuickSelectModal`), deep-link `?variante=`, carrito multi-variante, JSON-LD `ProductGroup` y skeletons de carga progresiva (`v1.9.1`).
   - **Árbol `Project Structure` / `Estructura del Proyecto` (EN y ES):**
     - `components/`: actualizar conteo real a `35 SFCs`, documentando `VariantSelector.vue`, `VariantQuickSelectModal.vue`, `QuantityStepper.vue`, `ProductCardSkeleton.vue`, `ProductDetailSkeleton.vue` y actualizando `ProtectedImage.vue` (proxy `/media` + shimmer de carga).
     - `composables/`: añadir `catalog/productVariants.ts`, `ui/focusTrap.ts`, `useVariantQuickSelect.ts`, `useCartFeedback.ts`.
     - `sanity/schemaTypes/`: reflejar `objects/` (`productVariant`, `variantAttribute`).
     - `scripts/`: reflejar `migrations/consolidate-variants.mjs`.
   - **Tabla de Documentación pública (EN y ES):** actualizar versiones `ERS_LectorPobre.md` → **v1.5** y `VyV_LectorPobre.md` → **v1.4**.

2. **`docs/ERS_LectorPobre.md` (subir de v1.4 a v1.5):**
   - **Encabezado:** actualizar a `Versión: 1.5 (alineada con v1.9.0 en producción y v1.9.1 con carga progresiva / skeletons en redes lentas...)`, redactando las capacidades de variantes `v1.9.0` como estado actual consolidado en producción (no futuro).
   - **`RF-01` y `RF-02`:** reflejar en sus criterios de aceptación los flujos ya activos de productos simples + variantes (`VariantSelector`, `VariantQuickSelectModal`, `?variante=`, barra sticky móvil `< lg`) e incorporar el criterio de retroalimentación visual durante carga en redes lentas (`ProtectedImage` shimmer, `ProductCardSkeleton`, `ProductDetailSkeleton`).
   - **`RNF-02` (Rendimiento de interfaz):** añadir criterio de skeletons CSS ligeros (`motion-safe:animate-pulse`, `prefers-reduced-motion`, `CLS < 0.1` sin degradar LCP/INP) y `<NuxtLoadingIndicator />` con `throttle`.
   - **`RNF-05` (Compatibilidad / Diseño responsivo):** reflejar alineación con **WCAG 2.2 AA** (`>= 44×44 px`, *focus not obscured*, `aria-live`, `aria-busy` en estados de carga) y jerarquía Mobile-First `v1.9.0`–`v1.9.1`.
   - **Sección 4 (Matriz de Trazabilidad):** actualizar filas `RF-01`, `RF-02`, `RNF-02` y `RNF-05` con los nuevos componentes.

3. **`docs/VyV_LectorPobre.md` (subir de v1.3 a v1.4):**
   - Incorporar casos `UT-SKEL-01`, `UT-SKEL-02` y `UT-SKEL-03` en el inventario de pruebas unitarias y matriz de trazabilidad contra `RF-01`, `RF-02`, `RNF-02` y `RNF-05`.

---

## 4. Quality Gates y Checklist de Auditoría (`/check-pr` + `ui-ux-quality`)

Antes de entregar el trabajo terminado, ejecutar y verificar en verde:

```powershell
go test ./... -v -cover -coverprofile=coverage.out
go vet ./...
pnpm exec vue-tsc --noEmit
pnpm run test:coverage
pnpm run generate
```

*(En Windows PowerShell 5.1 separar comandos con `;` y revisar `$LASTEXITCODE`; anteponer `npx pnpm` si `pnpm` global falla.)*

### Verificación Adicional Obligatoria
- **Cobertura `>= 90 %`** en `ProtectedImage.vue`, `ProductCardSkeleton.vue`, `ProductDetailSkeleton.vue` y código nuevo/modificado en `pages/` cubierto por Vitest V8.
- **UI/UX (`ui-ux-quality`):** revisar en navegador (`360×800 px` y `1280×800 px`) con perfil **Slow 3G** en DevTools:
  - `0` scroll horizontal, `CLS < 0.1`, Modo Claro y Dark Mode (`html.dark`), `prefers-reduced-motion: reduce`.
  - Sin parpadeo en imágenes cacheadas ni falso `product-not-found` durante navegación lenta.
  - Cero emojis en UI (solo `lucide-vue-next`).
- **SonarQube & Calidad:** `0` issues esperados (`S5852`, `S6819`, complejidad cognitiva `<= 15`), `< 1 %` duplicación y `0` mocks injustificados.
- **Política de commits:** **PROHIBIDO ejecutar `git commit` o `git push` automáticamente**. Al terminar, correr `/check-pr` y entregar los comandos manuales divididos.

---

## 5. Secuencia Sugerida de Commits Atómicos Manuales (`Conventional Commits`)

```bash
# Commit 1: Shimmer cache-safe en ProtectedImage (S1)
git add components/ProtectedImage.vue
git commit -m "feat(ui): agregar skeleton shimmer cache-safe en ProtectedImage [RF-01, RF-02, RNF-02]"

# Commit 2: Skeletons estructurales, estado pending en PDP e indicador global de ruta (S2 + S3)
git add components/ProductCardSkeleton.vue components/ProductDetailSkeleton.vue pages/index.vue pages/product/[slug].vue app.vue
git commit -m "feat(ui): implementar skeletons de catálogo y detalle con indicador global de navegación [RF-01, RF-02, RNF-02, RNF-05]"

# Commit 3: Suite de pruebas unitarias para skeletons y carga lenta (S4)
git add tests/unit/ProtectedImage.test.ts tests/unit/CatalogSkeletons.test.ts tests/unit/ProductDetail.test.ts
git commit -m "test(ui): cubrir skeletons de imágenes, tarjetas y detalle de producto con >=90% cobertura [RF-01, RF-02, RNF-02]"

# Commit 4: Sincronización documental post-v1.9.0 y v1.9.1 (S5)
git add README.md docs/ERS_LectorPobre.md docs/VyV_LectorPobre.md
git commit -m "docs(catalog): alinear README, ERS v1.5 y VyV v1.4 con variantes v1.9.0 y skeletons v1.9.1 [RF-01, RF-02, RNF-02, RNF-05]"
```

---

*Plan v1.0 para `lectorpobre` `v1.9.1` — Rama `add-skeletonux` — Diciembre 2026.*
