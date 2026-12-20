# Plan de Implementación — Versión `1.9.7`: Corrección Integral de Responsividad (Móvil Horizontal, Tabletas y Escritorio Exclusivo `>= 1024px`)

> **Versión del plan:** 1.0 *(Especificación técnica lista para ejecución por bloques)*  
> **Versión objetivo del catálogo:** `v1.9.7` *(Sobre `v1.9.6`)*  
> **Repositorio destino:** `c:\Users\j_pab\Documents\dev\lectorPobre`  
> **Rama activa:** `fix-uiresponsive` → PR a `develop` → `main`  
> **Documentos base:** [ERS_LectorPobre.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/ERS_LectorPobre.md) (v1.5) · [DEVELOPMENT_GUIDELINES.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/DEVELOPMENT_GUIDELINES.md) · [contextoIADisenio.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/contextoIADisenio.md) · [VyV_LectorPobre.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/VyV_LectorPobre.md) (v1.7) · [AGENTS.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/AGENTS.md) · [ui-ux-quality](file:///c:/Users/j_pab/Documents/dev/lectorPobre/.agents/skills/ui-ux-quality/SKILL.md) · [lighthouse-audit](file:///c:/Users/j_pab/Documents/dev/lectorPobre/.agents/skills/lighthouse-audit/SKILL.md)

> [!IMPORTANT]
> **Decisiones de producto aprobadas para `v1.9.7`:**
> 1. **Móvil horizontal / viewports cortos (`max-height: 500px`):** el `<header>` **permanece `sticky`, pero mucho más delgado** (`~52–56 px` totales), preservando objetivos táctiles `min-h-[44px]` en los controles interactivos (WCAG 2.2 AA).
> 2. **Tabletas (`< 1024px`, p. ej. `768–1023 px`):** utilizan la **versión móvil** de navegación, filtros, barras sticky y overlays. La **versión de escritorio se reserva exclusivamente para `>= 1024px`** (y con altura útil `>= 540px`).
> 3. **Rejillas fluidas de contenido:** las columnas de catálogo (`grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4`) se conservan intactas para aprovechar el ancho disponible en móvil horizontal y tableta sin degradar la densidad visual.

> [!NOTE]
> **Alcance de este documento:** Este archivo define únicamente el plan de implementación de `v1.9.7`. No incluye cambios de código fuente ni de pruebas en la fase de planificación. Cualquier cambio de código y pruebas se ejecutará posteriormente bloque por bloque respetando `AGENTS.md` §7 (commits manuales y atómicos).

---

## Tabla de Contenido

1. [Diagnóstico del Estado Actual (`v1.9.6`) y Brechas Detectadas](#1-diagnóstico-del-estado-actual-v196-y-brechas-detectadas)
2. [Arquitectura de Breakpoints y Variantes Semánticas (`CSS-First`, SSR-Safe)](#2-arquitectura-de-breakpoints-y-variantes-semánticas-css-first-ssr-safe)
3. [Mapa Completo de Archivos (Nuevos y Modificados) y Orden de Ejecución](#3-mapa-completo-de-archivos-nuevos-y-modificados-y-orden-de-ejecución)
4. [Especificación Técnica Exacta por Bloque (`B1`–`B4`)](#4-especificación-técnica-exacta-por-bloque-b1b4)
5. [Análisis de Impacto en Pruebas Existentes y Estrategia de Pruebas Nuevas (`B5`)](#5-análisis-de-impacto-en-pruebas-existentes-y-estrategia-de-pruebas-nuevas-b5)
6. [Comandos de Verificación Obligatoria, Lighthouse CI y Quality Gates](#6-comandos-de-verificación-obligatoria-lighthouse-ci-y-quality-gates)
7. [Secuencia Sugerida de Commits Atómicos Manuales, Changelog y Etiquetas PR](#7-secuencia-sugerida-de-commits-atómicos-manuales-changelog-y-etiquetas-pr)

---

## 1. Diagnóstico del Estado Actual (`v1.9.6`) y Brechas Detectadas

### 1.1 Los 3 umbrales inconsistentes actuales (solo `min-width`)

En [tailwind.config.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/tailwind.config.ts) no existen breakpoints personalizados ni restricciones de altura/puntero. El cambio de **móvil → escritorio** está fragmentado en 3 umbrales distintos de ancho puro:

| Umbral actual | Comportamiento que activa hoy | Archivos principales |
|---|---|---|
| **`sm:` (`>= 640px`)** | Crecimiento prematuro del header (`min-h-[6rem]`, logo `h-24`), aparición de `"Catálogo"` y texto `"Carrito de Compras"`; ocultación del botón móvil `"Filtros"` (`sm:hidden`) y activación de `"Buscar"`, `"Más filtros"` y `"Ordenar por"` inline; reducción de chips de categoría de `44px` a `36px`; `BaseSelect` deja de ser bottom-sheet (`window.innerWidth < 640`). | [default.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/layouts/default.vue#L174-L246), [CatalogSearchToolbar.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/CatalogSearchToolbar.vue#L256-L497), [BaseSelect.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/BaseSelect.vue#L93) |
| **`md:` (`>= 768px`)** | Logo `md:h-28` (`112px`, header `~136px`), activación de `DesktopStickySearchBar` (`fixed top-[9.25rem]` con `Ctrl + K`), ocultación de `MobileFloatingFilterBar`, cambio de overlays (`BottomSheetDialog`, `CartDrawer`, `CommentsModal`, `VariantQuickSelectModal`, `global.css` `@media (min-width: 768px)`) y chequeo JS `window.innerWidth < 768` en `abrirFiltrosDesdeSticky()`. | [DesktopStickySearchBar.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/DesktopStickySearchBar.vue#L43), [MobileFloatingFilterBar.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/MobileFloatingFilterBar.vue#L35), [index.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/pages/index.vue#L218), [BottomSheetDialog.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/BottomSheetDialog.vue#L68-L88), [global.css](file:///c:/Users/j_pab/Documents/dev/lectorPobre/assets/css/global.css#L406-L445) |
| **`lg:` (`>= 1024px`)** | Rejilla de 4 columnas, PDP split 2 columnas (`lg:grid-cols-12`), ocultación de `ProductMobileStickyBar` (`lg:hidden`), hint `Ctrl K` dentro del buscador principal y ajuste `scroll-margin-bottom: 2rem` en `global.css`. | [index.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/pages/index.vue#L492), [[slug].vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/pages/product/[slug].vue#L720), [ProductMobileStickyBar.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/ProductMobileStickyBar.vue#L29), [global.css](file:///c:/Users/j_pab/Documents/dev/lectorPobre/assets/css/global.css#L371) |

### 1.2 Fallo comprobado en celular horizontal y estado híbrido en tabletas

- **Celular en orientación horizontal (`800×360`, `844×390`, `915×412 px`):** supera `640px` y `768px`, por lo que:
  1. El `<header>` sticky crece a `~136px` (casi 35–40 % del alto disponible).
  2. Al hacer scroll se oculta `MobileFloatingFilterBar` y aparece `DesktopStickySearchBar` en `fixed top-[9.25rem]` (`148px`), ocupando más de `55–65 %` del alto vertical con chrome fijo.
  3. Aparece `<kbd>Ctrl + K</kbd>` en dispositivos táctiles sin teclado físico.
  4. Los chips de categoría pierden el objetivo táctil mínimo de `44px` (`sm:min-h-[36px]`).
- **Tabletas verticales (`768–1023 px`):** quedan en un estado híbrido (usan barra y overlays de escritorio por `md:`, pero `ProductMobileStickyBar` sigue activa por `< 1024px`).
- **Tabletas grandes táctiles (`>= 1024 px`):** aunque es aceptable que muestren el layout de escritorio, actualmente pierden objetivos táctiles `44px` en chips y muestran hints de teclado físico (`Ctrl + K`).
- **Brecha de pruebas automatizadas:** [playwright.config.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/playwright.config.ts#L28-L41) solo prueba `mobile` (`360×800`) y `desktop` (`1280×800`); no cubre ni `mobile-landscape` (`844×390`) ni `tablet` (`768×1024`).

### 1.3 Metas cuantitativas e invariantes de `v1.9.7`

| Métrica / Invariante | Estado actual (`v1.9.6`) | Meta `v1.9.7` |
|---|---|---|
| Altura del `<header>` sticky en móvil horizontal (`844×390`) | `~136 px` | **`<= 60 px`** (`~52–56 px`, manteniendo controles `min-h-[44px]`) |
| Alto ocupado por barras fijas al scrollear en `844×390` | `> 55 %` (`~208 px`) | **`<= 25 %`** (header compacto + píldora flotante inferior discreta) |
| Umbral de activación de UI de escritorio | Fragmentado (`640px` / `768px` / `1024px`) | **Exclusivamente `(min-width: 1024px) and (min-height: 540px)`** |
| Comportamiento de tabletas (`768–1023 px`) | Híbrido (filtros/sticky PC + PDP móvil) | **100 % flujo móvil** (filtros en bottom sheet, píldora flotante, overlays sheet) |
| Visibilidad de hints de teclado (`Ctrl + K` / `Ctrl K`) | Siempre desde `md:` / `lg:` | **Solo en `(min-width: 1024px) and (min-height: 540px) and (hover: hover) and (pointer: fine)`** |
| Objetivos táctiles WCAG 2.2 AA (`>= 44×44 px`) | Se encogen a `36px` desde `640px` | **Preservados en móvil, móvil horizontal, tableta y `(pointer: coarse)`** |
| Cobertura de viewports en Playwright | 2 proyectos (`360×800`, `1280×800`) | **4 proyectos** (`mobile`, `mobile-landscape`, `tablet`, `desktop`) |
| Regresiones Quality Gates (`RNF-02`, `RNF-05`) | Baseline `v1.9.6` | **Lighthouse `Perf >= 90`, `A11y = 100`, `CLS = 0`; cobertura `>= 90 %`; `0` issues SonarQube** |

---

## 2. Arquitectura de Breakpoints y Variantes Semánticas (`CSS-First`, SSR-Safe)

En lugar de sobrescribir `sm`, `md` o `lg` (lo que provocaría regresiones en cascada sobre rejillas y tipografías existentes), la solución separa **layout fluido** de **modo de interfaz**:

1. **Breakpoints fluidos estándar (`sm: 640px`, `md: 768px`, `lg: 1024px`):** permanecen intactos exclusivamente para rejillas de productos (`grid-cols-*`), márgenes horizontales y escala tipográfica fluida.
2. **Variantes semánticas nuevas en `tailwind.config.ts` (`theme.extend.screens`):**

```ts
screens: {
  desktop: { raw: '(min-width: 1024px) and (min-height: 540px)' },
  'desktop-keyboard': {
    raw: '(min-width: 1024px) and (min-height: 540px) and (hover: hover) and (pointer: fine)',
  },
  short: { raw: '(max-height: 500px)' },
  'pointer-coarse': { raw: '(hover: none), (pointer: coarse)' },
},
```

> [!WARNING]
> **Regla de cascada obligatoria en Tailwind CSS 3 (evitar colisiones `sm:`/`md:` vs `short:`):**  
> Los screens definidos con `{ raw: ... }` no comparten un orden numérico automático frente a `sm:`/`md:`/`lg:`. Por ello, **NO deben mezclarse `sm:`/`md:`/`lg:` con `short:` sobre la misma propiedad CSS** de un componente del shell (por ejemplo, evitar `h-14 sm:h-24 short:h-9`). En su lugar, usar únicamente la tríada determinista **`base` + `short:` + `desktop:`** (por ejemplo, `h-14 short:h-9 desktop:h-24`), garantizando que `short` (`max-height: 500px`) y `desktop` (`min-width: 1024px and min-height: 540px`) sean **mutuamente excluyentes**.

### 2.1 Matriz de perfiles resultante

| Perfil (viewport de referencia) | Header sticky | Filtros | Barra al hacer scroll | Hints `Ctrl + K` | Overlays (`CartDrawer` / Modales) | PDP (`[slug].vue`) | Rejilla catálogo |
|---|---|---|---|---|---|---|---|
| **Móvil vertical** (`360×800`) | Compacto (`min-h-[4.25rem]`, logo `h-14`) | Botón `Filtros` → `MobileFilterSheet` | `MobileFloatingFilterBar` inferior | Ocultos | Bottom-sheet con `SheetDragHandle` | 1 col + `ProductMobileStickyBar` | 2 cols |
| **Móvil horizontal** (`844×390`) | **Muy delgado** (`min-h-[3.25rem]`, logo `h-9`, `<= 56px`, subtítulo oculto) | Botón `Filtros` → `MobileFilterSheet` | `MobileFloatingFilterBar` compacta inferior | Ocultos | Bottom-sheet `short:max-h-[94dvh]` compacto | 1 col + `ProductMobileStickyBar` compacta | 3 cols (`md:`) |
| **Tableta vertical** (`768×1024`) | Compacto (`min-h-[4.25rem]`, logo `h-14`) | Botón `Filtros` → `MobileFilterSheet` | `MobileFloatingFilterBar` inferior | Ocultos | Bottom-sheet con `SheetDragHandle` | 1 col + `ProductMobileStickyBar` | 3 cols (`md:`) |
| **Tableta grande horizontal** (`1024×768`, táctil) | Completo (`desktop:`) | Inline (`desktop:`), chips `>= 44px` por `pointer-coarse:` | `DesktopStickySearchBar` alineada bajo header | **Ocultos** (`pointer: coarse`) | Lateral / centrado (`desktop:`) | 2 cols (`desktop:`) | 4 cols (`lg:`) |
| **Escritorio** (`1280×800`, ratón/teclado) | Completo (`desktop:`) | Inline + `BaseSelect` popover | `DesktopStickySearchBar` alineada bajo header | **Visibles** (`desktop-keyboard:`) | Lateral / centrado (`desktop:`) | 2 cols (`desktop:`) | 4 cols (`lg:`) |

---

## 3. Mapa Completo de Archivos (Nuevos y Modificados) y Orden de Ejecución

```mermaid
flowchart LR
    B1["B1: Núcleo Responsive (tailwind.config.ts, viewportBreakpoints.ts, global.css)"] --> B2["B2: Shell y Header Sticky (default.vue, nuxt.config.ts)"]
    B1 --> B3["B3: Catálogo, Filtros y Barras Sticky"]
    B1 --> B4["B4: Overlays, Selectores y PDP"]
    B2 --> B5["B5: Tests Unitarios, E2E 4 Viewports, Lighthouse y Docs"]
    B3 --> B5
    B4 --> B5
```

| Archivo | Acción | Bloque | Responsabilidad |
|---|---|---|---|
| `tailwind.config.ts` | Modificar | B1 | Registrar variantes semánticas `desktop`, `desktop-keyboard`, `short` y `pointer-coarse` en `theme.extend.screens` sin tocar `sm`/`md`/`lg` |
| `composables/ui/viewportBreakpoints.ts` | Crear | B1 | Fuente única de constantes y helpers SSR-safe (`DESKTOP_MIN_WIDTH_PX`, `DESKTOP_MIN_HEIGHT_PX`, `SHORT_VIEWPORT_MAX_HEIGHT_PX`, `isDesktopViewport()`) |
| `assets/css/global.css` | Modificar | B1 | Tokens `--lp-header-offset` y `--lp-desktop-sticky-top`, actualización de WCAG 2.4.11 y transiciones `.lp-modal-*` / `.lp-drawer-*` a `@media (min-width: 1024px) and (min-height: 540px)` |
| `layouts/default.vue` | Modificar | B2 | Header sticky delgado en `short:` (`<= 56px`), shell de escritorio reservado a `desktop:` y safe-area horizontal opcional |
| `nuxt.config.ts` | Evaluar / Modificar | B2 | Validar si `viewport-fit=cover` aporta safe-area lateral en dispositivos con notch sin alertas en Lighthouse |
| `pages/index.vue` | Modificar | B3 | Reemplazar `window.innerWidth < 768` por `!isDesktopViewport()`, `pb-20 desktop:pb-0`, hero compacto `short:`/`desktop:` y `scroll-mt-[var(--lp-header-offset)]` |
| `components/DesktopStickySearchBar.vue` | Modificar | B3 | `hidden desktop:block`, `top-[var(--lp-desktop-sticky-top,8.25rem)]` y `<kbd>Ctrl + K</kbd>` en `desktop-keyboard:` |
| `components/MobileFloatingFilterBar.vue` | Modificar | B3 | `desktop:hidden` y offset inferior compacto en `short:` |
| `components/CatalogSearchToolbar.vue` | Modificar | B3 | Unificar controles móviles/tableta bajo `desktop:hidden` / `hidden desktop:*`, `<kbd>Ctrl K</kbd>` con `desktop-keyboard:` y chips `min-h-[44px]` con `pointer-coarse:` |
| `components/FeaturedProductCard.vue` | Modificar | B3 | Tooltip explicativo en `hidden desktop:inline-block` y padding `short:p-3` |
| `components/SheetDragHandle.vue` | Modificar | B4 | Ampliar `hideOnDesktop?: 'md' \| 'sm' \| 'desktop' \| 'none'` con default `'desktop'` (`desktop:hidden`) manteniendo compatibilidad con `'sm'` y `'md'` |
| `components/BottomSheetDialog.vue` | Modificar | B4 | Migrar variantes/bordes/alineación de `md:` → `desktop:` y altura `max-h-[88vh] max-h-[88dvh] short:max-h-[94dvh]` |
| `components/CartDrawer.vue`, `components/MobileFilterSheet.vue`, `components/CommentsModal.vue`, `components/VariantQuickSelectModal.vue` | Modificar | B4 | Migrar props/clases de overlay `md:` → `desktop:` y añadir compactación vertical `short:` en header/footer |
| `components/BaseSelect.vue` | Modificar | B4 | Migrar transición bottom-sheet ↔ popover de `sm:` → `desktop:`, `hide-on-desktop="desktop"`, usar `isDesktopViewport()` en `manejarScroll()` y `pointer-coarse:min-h-[44px]` |
| `components/ProductMobileStickyBar.vue`, `pages/product/[slug].vue`, `components/ProductDetailSkeleton.vue` | Modificar | B4 | Alinear `lg:` → `desktop:` en barra sticky móvil, split layout PDP y padding compacto `short:py-1.5` |
| `components/LegalTocNav.vue` | Modificar | B4 | Alinear índice lateral sticky de `lg:` → `desktop:` para evitar columnas fijas en viewports bajos |
| `tests/unit/viewportBreakpoints.test.ts` | Crear | B5 | Cobertura unitaria `UT-RESP-01` para SSR, escritorio, móvil vertical, móvil horizontal y tableta |
| `tests/unit/BaseSelect.test.ts`, `tests/unit/SheetPrimitivesAndMessages.test.ts`, `tests/unit/CatalogSkeletons.test.ts` | Modificar | B5 | Actualizar aserciones afectadas (`sm:z-20` → `desktop:z-20`, `hideOnDesktop: 'desktop'`, `desktop:col-span-6`) |
| `tests/unit/layout.test.ts`, `tests/unit/CatalogPageComponents.test.ts`, `tests/unit/CatalogUiUxComponents.test.ts`, `tests/unit/CatalogControls.test.ts`, `tests/unit/ProductDetailComponents.test.ts` | Modificar | B5 | Nuevas aserciones `UT-RESP-02`..`UT-RESP-05` sobre clases `short:`, `desktop:`, `desktop-keyboard:` y `pointer-coarse:` |
| `playwright.config.ts`, `tests/e2e/helpers/viewport.ts`, `tests/e2e/responsive.spec.ts` | Modificar / Crear | B5 | Perfiles `mobile-landscape` (`844×390`) y `tablet` (`768×1024`), helper `isMobileUiProject` y suite `ST-RESP-01`..`ST-RESP-04` |
| `tests/e2e/filters.spec.ts`, `tests/e2e/cart-whatsapp.spec.ts` | Modificar | B5 | Reemplazar `testInfo.project.name === 'mobile'` por `isMobileUiProject(testInfo.project.name)` |
| `docs/VyV_LectorPobre.md`, `CHANGELOG.md` | Modificar | B5 | Trazabilidad `v1.8` y notas de la versión `[1.9.7]` (solo al implementar) |

---

## 4. Especificación Técnica Exacta por Bloque (`B1`–`B4`)

### Bloque B1 — Infraestructura Responsive (`tailwind.config.ts`, `viewportBreakpoints.ts`, `global.css`)

1. **[tailwind.config.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/tailwind.config.ts):**
   - Agregar `screens` dentro de `theme.extend` con `desktop`, `desktop-keyboard`, `short` y `pointer-coarse` exactamente como se especifica en §2.
   - No modificar `sm`, `md`, `lg`, `xl` ni `2xl`.
2. **Nuevo archivo `composables/ui/viewportBreakpoints.ts`:**
   - Exportar constantes de umbral único:
     - `DESKTOP_MIN_WIDTH_PX = 1024`
     - `DESKTOP_MIN_HEIGHT_PX = 540`
     - `SHORT_VIEWPORT_MAX_HEIGHT_PX = 500`
     - `DESKTOP_MEDIA_QUERY = '(min-width: 1024px) and (min-height: 540px)'`
     - `SHORT_VIEWPORT_MEDIA_QUERY = '(max-height: 500px)'`
     - `DESKTOP_KEYBOARD_MEDIA_QUERY = '(min-width: 1024px) and (min-height: 540px) and (hover: hover) and (pointer: fine)'`
   - Exportar función pura SSR-safe `isDesktopViewport(): boolean`:
     - Si `typeof window === 'undefined'`, retorna `false`.
     - Evalúa `window.innerWidth >= DESKTOP_MIN_WIDTH_PX && window.innerHeight >= DESKTOP_MIN_HEIGHT_PX`.
     - Nota de pruebas: evaluar dimensiones numéricas de `window` garantiza compatibilidad directa tanto en navegadores reales como en `happy-dom` (donde `matchMedia` no siempre refleja `Object.defineProperty(window, 'innerWidth')`).
3. **[assets/css/global.css](file:///c:/Users/j_pab/Documents/dev/lectorPobre/assets/css/global.css):**
   - Añadir en `:root`:
     - `--lp-header-offset: 5rem;` *(móvil vertical y tableta)*
     - `--lp-desktop-sticky-top: 8.25rem;` *(se recalibrará con la altura real exacta medida en Playwright)*
   - Ajustar en media queries:
     - `@media (max-height: 500px) { :root { --lp-header-offset: 3.75rem; } }`
     - `@media (min-width: 1024px) and (min-height: 540px) { :root { --lp-header-offset: 7.75rem; } }` *(ajustar al valor final de `logo` `h-24` vs `h-28` en B2)*.
   - **WCAG 2.4.11 (`lines 366–375`):**
     - `scroll-margin-top: var(--lp-header-offset, 5rem);`
     - Cambiar `@media (min-width: 1024px)` → `@media (min-width: 1024px) and (min-height: 540px)` para `scroll-margin-bottom: 2rem;`.
   - **Transiciones `.lp-modal-*` y `.lp-drawer-*` (`lines 406–445`):**
     - Cambiar ambos `@media (min-width: 768px)` → `@media (min-width: 1024px) and (min-height: 540px)`.

### Bloque B2 — Shell y Header Sticky Delgado (`layouts/default.vue`, `nuxt.config.ts`)

1. **[layouts/default.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/layouts/default.vue):**
   - **Barra superior de anuncios (no sticky):** cambiar `py-2` → `py-2 short:py-1` para liberar espacio en el arranque inicial horizontal.
   - **Contenedor interno de `<header>` (`lines 174–246`):**
     - `min-h-[4.25rem] short:min-h-[3.25rem] desktop:min-h-[6rem] py-2 short:py-1 desktop:py-3`
     - Safe-area horizontal para pantallas con notch en orientación horizontal: `pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] desktop:px-8` *(si se habilita `viewport-fit=cover`)*.
   - **Logotipo `<img>`:** `h-14 short:h-9 desktop:h-24` *(o `desktop:h-28` para conservar exactamente el tamaño actual de escritorio `>= 1024px`; confirmar en revisión visual y alinear `--lp-desktop-sticky-top` en consecuencia)*.
   - **Nombre del sitio (`<span>`):** `text-lg short:text-base desktop:text-2xl`.
   - **Subtítulo `"Arte & Artesanías"`:** `text-[11px] short:hidden desktop:block desktop:text-sm desktop:mt-1`.
   - **Enlace `"Catálogo"`:** `hidden sm:inline-flex` → `hidden desktop:inline-flex`.
   - **Texto `"Carrito de Compras"`:** `hidden sm:inline` → `hidden desktop:inline`.
   - **Botones tema y carrito:** mantienen `min-h-[44px] min-w-[44px]` con padding ajustado en `short:py-1.5`, logrando una altura total de `<header>` de **`~52–56 px`** en `844×390`.
   - **`<main>` (`line 250`):** `py-4 short:py-3 desktop:py-8` preservando `max-w-7xl mx-auto`.
2. **[nuxt.config.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/nuxt.config.ts#L106):**
   - Evaluar añadir `viewport-fit=cover` a la etiqueta `<meta name="viewport">` únicamente si se confirma en Lighthouse CI que no genera advertencias y que aporta respeto real a `env(safe-area-inset-left/right)` en teléfonos con notch horizontal. Si no es estrictamente necesario, dejar `<meta name="viewport" content="width=device-width, initial-scale=1">` intacto.

### Bloque B3 — Catálogo, Toolbar y Barras Sticky

1. **[pages/index.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/pages/index.vue):**
   - Contenedor raíz: `pb-20 md:pb-0` → `pb-20 desktop:pb-0`.
   - Hero banner (`lines 405–420`): `p-3 short:p-2.5 desktop:p-6`, título `h1` `text-lg short:text-base desktop:text-4xl`, párrafo `hidden sm:block` → `hidden desktop:block`.
   - Handler `abrirFiltrosDesdeSticky()` (`line 218`): reemplazar `if (typeof window !== 'undefined' && window.innerWidth < 768)` por `if (!isDesktopViewport())` importando `isDesktopViewport` desde `~/composables/ui/viewportBreakpoints`.
   - Ancla `#catalog-results-grid` (`line 475`): `scroll-mt-24` → `scroll-mt-[var(--lp-header-offset,5rem)]`.
   - Rejilla de productos y skeletons: mantener `grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4` sin cambios.
2. **[DesktopStickySearchBar.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/DesktopStickySearchBar.vue):**
   - `<aside>` (`line 43`): `hidden md:block fixed top-[9.25rem]` → `hidden desktop:block fixed top-[var(--lp-desktop-sticky-top,8.25rem)]`.
   - Badge `<kbd>Ctrl + K</kbd>` (`line 58`): `hidden desktop-keyboard:inline-flex`.
3. **[MobileFloatingFilterBar.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/MobileFloatingFilterBar.vue):**
   - Contenedor (`line 35`): `md:hidden` → `desktop:hidden`, añadiendo `short:bottom-[calc(0.625rem+env(safe-area-inset-bottom,0px))]`.
4. **[CatalogSearchToolbar.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/CatalogSearchToolbar.vue):**
   - Botón móvil `"Filtros"` (`line 256`) y botón interno `ArrowRight` (`line 244`): `sm:hidden` → `desktop:hidden`.
   - Botón `"Buscar"` (`line 278`): `hidden sm:inline-flex` → `hidden desktop:inline-flex`.
   - Input `search-input`: `pr-[4.75rem] sm:pr-11` → `pr-[4.75rem] desktop:pr-11`, `lg:pr-20` → `desktop-keyboard:pr-20`, `text-base desktop:text-sm` (mantiene `16px` en móvil/tableta evitando zoom automático en iOS Safari).
   - Badge `<kbd>Ctrl K</kbd>` (`line 221`): `hidden lg:inline-flex` → `hidden desktop-keyboard:inline-flex`.
   - Sugerencias confirmadas (`lines 329–347`): `min-h-[40px] sm:min-h-[32px]` → `min-h-[44px] desktop:min-h-[32px] pointer-coarse:min-h-[44px]`.
   - Carrusel de categorías, fade derecho y drill-down de subcategorías (`lines 352–466`): migrar `md:` → `desktop:` en visibilidad (`hidden desktop:flex`, `desktop:hidden`, `hidden desktop:block`, `desktop:flex-wrap`, `desktop:pr-0`).
   - Chips de categoría (`lines 364, 381`): `min-h-[44px] desktop:min-h-[36px] pointer-coarse:min-h-[44px]`.
   - Controles secundarios inline (`Más filtros` + `Ordenar por` + `PriceFilterPanel`, `line 470`): `hidden sm:block` → `hidden desktop:block`.
5. **[FeaturedProductCard.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/FeaturedProductCard.vue):**
   - Contenedor: añadir `short:p-3`.
   - Disparador de tooltip `¿Por qué te recomendamos esto?` (`line 116`): `hidden sm:inline-block` → `hidden desktop:inline-block`.

### Bloque B4 — Overlays, Selectores y PDP

1. **[SheetDragHandle.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/SheetDragHandle.vue):**
   - Ampliar el tipo de prop: `hideOnDesktop?: 'md' | 'sm' | 'desktop' | 'none'` (default `'desktop'`).
   - En `visibilityClass`: agregar rama `if (hideOnDesktop === 'desktop') return 'flex desktop:hidden';`, manteniendo `'sm'` (`flex sm:hidden`) y `'md'` (`flex md:hidden`) para no romper consumidores ni tests previos.
2. **[BottomSheetDialog.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/BottomSheetDialog.vue):**
   - `panelMaxWidthClass` default: `'desktop:max-w-md'`.
   - `panelMaxHeightClass` default: `'max-h-[88vh] max-h-[88dvh] short:max-h-[94dvh]'`.
   - `dialogAlignmentClass` y `panelChromeClass`: reemplazar prefijos `md:` → `desktop:`.
   - `handleVisibility`: `'none'` cuando `desktopVariant === 'sheet'`, de lo contrario `'desktop'`.
3. **[CartDrawer.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/CartDrawer.vue), [MobileFilterSheet.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/MobileFilterSheet.vue), [CommentsModal.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/CommentsModal.vue) y [VariantQuickSelectModal.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/VariantQuickSelectModal.vue):**
   - Migrar props y clases de overlay `md:` → `desktop:` (`desktop:max-w-md`, `desktop:max-w-3xl`, `desktop:px-5`, `desktop:pt-4`, `desktop:pt-3.5`, `desktop:max-h-[86vh]`, `desktop:rounded-b-2xl`, `desktop:shadow-hard`).
   - Añadir compactación vertical en `short:` para cabecera y pie fijo (`short:py-2`, `short:p-3`, `short:space-y-2`) de modo que el cuerpo desplazable disponga de altura útil real en `360–412 px` de alto.
4. **[BaseSelect.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/BaseSelect.vue):**
   - En `manejarScroll()` (`line 93`): sustituir `if (window.innerWidth < 640) return;` por `if (!isDesktopViewport()) return;`.
   - Migrar las clases de transición bottom-sheet ↔ popover (`backdrop`, panel, drag handle, cabecera móvil, `max-h`, opciones) de `sm:` → `desktop:` (`desktop:z-20`, `desktop:hidden`, `hide-on-desktop="desktop"`).
   - Opciones: `min-h-[48px] desktop:min-h-[38px] pointer-coarse:min-h-[44px]`.
5. **[ProductMobileStickyBar.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/ProductMobileStickyBar.vue), [[slug].vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/pages/product/[slug].vue) y [ProductDetailSkeleton.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/ProductDetailSkeleton.vue):**
   - `ProductMobileStickyBar.vue`: `lg:hidden` → `desktop:hidden`, añadiendo `short:pt-1.5 short:pb-[max(0.5rem,env(safe-area-inset-bottom))]`.
   - `pages/product/[slug].vue`: `pb-24 lg:pb-0` → `pb-24 desktop:pb-0`; `grid-cols-1 lg:grid-cols-12` → `grid-cols-1 desktop:grid-cols-12`; `lg:col-span-6` → `desktop:col-span-6` (coordinado con `ProductGallery.vue` y `ProductDetailSkeleton.vue` para evitar saltos CLS).
6. **[LegalTocNav.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/LegalTocNav.vue):**
   - Cambiar `lg:hidden` → `desktop:hidden` y `hidden lg:block lg:sticky lg:top-28` → `hidden desktop:block desktop:sticky desktop:top-[var(--lp-header-offset,7.75rem)]`.
   - **No-regresión explícita:** [ExpandableInfoCard.vue](file:///c:/Users/j_pab/Documents/dev/lectorPobre/components/ExpandableInfoCard.vue) **NO se modifica** para preservar el contrato validado en `tests/unit/infoAndTerms.test.ts` (líneas 198 y 215).

---

## 5. Análisis de Impacto en Pruebas Existentes y Estrategia de Pruebas Nuevas (`B5`)

### 5.1 Matriz de pruebas existentes impactadas

| Archivo de prueba existente | Impacto verificado | Acción requerida al implementar |
|---|---|---|
| [BaseSelect.test.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/tests/unit/BaseSelect.test.ts#L162-L215) | Verifica `sm:z-20` y mockea solo `innerWidth` (`1024` y `375`) sin `innerHeight` | Actualizar `sm:z-20` → `desktop:z-20`, fijar `innerHeight` en la prueba y añadir casos `844×390` (móvil horizontal) y `768×1024` (tableta) confirmando que el scroll NO cierra el bottom sheet |
| [SheetPrimitivesAndMessages.test.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/tests/unit/SheetPrimitivesAndMessages.test.ts#L135-L138) | Comprueba `hideOnDesktop: 'sm'` (`sm:hidden`) y `'md'` (`md:hidden`) | Conservar ambos casos y agregar aserciones para `hideOnDesktop: 'desktop'` (`desktop:hidden`) y el default de `BottomSheetDialog` |
| [CatalogSkeletons.test.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/tests/unit/CatalogSkeletons.test.ts#L36) | Valida `lg:col-span-6` en `ProductDetailSkeleton` | Actualizar de forma coordinada a `desktop:col-span-6` si se migra el split layout PDP a `desktop:` |
| [infoAndTerms.test.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/tests/unit/infoAndTerms.test.ts#L198-L215) | Valida `sm:block` y `md:block` en `ExpandableInfoCard` | **Sin cambios** (protegido al mantener `ExpandableInfoCard.vue` intacto) |
| [filters.spec.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/tests/e2e/filters.spec.ts#L37-L75) y [cart-whatsapp.spec.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/tests/e2e/cart-whatsapp.spec.ts#L23-L105) | Evalúan `testInfo.project.name === 'mobile'` | Extraer helper `tests/e2e/helpers/viewport.ts` (`isMobileUiProject(name)`) que devuelva `true` para `mobile`, `mobile-landscape` y `tablet`, y `false` solo para `desktop` |

### 5.2 Pruebas nuevas obligatorias (`>= 90 %` cobertura en código nuevo)

- **Unitarias (Vitest):**
  - `tests/unit/viewportBreakpoints.test.ts` (`UT-RESP-01`): valida SSR (`window` indefinido), `360×800`, `844×390`, `768×1024`, `1024×500` (falso por altura corta), `1024×540` (verdadero) y `1280×800` (verdadero).
  - Ampliaciones (`UT-RESP-02`..`UT-RESP-05`) en `layout.test.ts`, `CatalogPageComponents.test.ts`, `CatalogUiUxComponents.test.ts`, `CatalogControls.test.ts` y `ProductDetailComponents.test.ts` validando las clases `short:`, `desktop:`, `desktop-keyboard:` y `pointer-coarse:`.
- **E2E (Playwright — [playwright.config.ts](file:///c:/Users/j_pab/Documents/dev/lectorPobre/playwright.config.ts)):**
  - Ampliar de 2 a **4 proyectos**:
    - `mobile`: `360×800` *(existente)*
    - `mobile-landscape`: `{ width: 844, height: 390, hasTouch: true }` *(nuevo)*
    - `tablet`: `{ width: 768, height: 1024, hasTouch: true }` *(nuevo)*
    - `desktop`: `1280×800` *(existente)*
  - Nueva spec `tests/e2e/responsive.spec.ts`:
    - `ST-RESP-01` (**Móvil horizontal `844×390`**): `<header>` tiene `position: sticky` y `height <= 64px`; `0` overflow horizontal; al hacer scroll aparece `mobile-floating-bar` y `desktop-smart-sticky-bar` permanece oculta; `<kbd>Ctrl + K</kbd>` oculto; `MobileFilterSheet` se abre y permite desplazarse.
    - `ST-RESP-02` (**Tableta `768×1024`**): usa flujo móvil de filtros (`mobile-open-filters-button` visible, `toggle-more-filters-button` oculto, `mobile-floating-bar` visible al hacer scroll, `desktop-smart-sticky-bar` oculta), `CartDrawer` muestra `SheetDragHandle`, rejilla de 3 columnas y objetivos táctiles `>= 44×44 px`.
    - `ST-RESP-03` (**Escritorio `1280×800`**): `desktop-smart-sticky-bar` visible sin solaparse con `<header>` (`stickyRect.top >= headerRect.bottom - 1`), `mobile-floating-bar` oculta, filtros inline visibles y `CartDrawer` en modo lateral derecho sin handle móvil.
    - `ST-RESP-04` (**PDP en móvil horizontal y tableta**): `mobile-sticky-cta` visible al salir el Buy Box del viewport, sin solapar el footer y con `height <= 68px` en `844×390`.
  - **Consideración CI (`.github/workflows/ci.yml`):** al duplicar los proyectos de Playwright (de 2 a 4), medir la duración real en el job `e2e-tests` (`timeout-minutes: 10`). Si se acercara al límite, ejecutar `responsive.spec.ts` + `accessibility.spec.ts` en los 4 proyectos y mantener el resto en `mobile` + `desktop` o habilitar paralelismo con workers.

---

## 6. Comandos de Verificación Obligatoria, Lighthouse CI y Quality Gates

En Windows PowerShell 5.1 separar siempre con `;` y validar `$LASTEXITCODE`:

```powershell
# 1. Backend Go (verificación de no-regresión)
go test ./... -v -cover -coverprofile=coverage.out; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
go vet ./...; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# 2. Tipado TypeScript, pruebas unitarias con cobertura V8 y build SSG
pnpm exec vue-tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
pnpm run test:coverage; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
pnpm run generate; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# 3. Suite E2E multi-viewport (mobile, mobile-landscape, tablet, desktop)
pnpm exec playwright test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```

### Quality Gates de salida
- **Lighthouse CI ([SKILL.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/.agents/skills/lighthouse-audit/SKILL.md)):** `Performance >= 90`, `Accessibility = 100`, `CLS = 0`, `LCP < 2.5s` en móvil (`/` y `/product/*`).
- **SonarQube Cloud:** `0` Bugs, `0` Vulnerabilidades, `0` Code Smells, complejidad cognitiva `<= 15`, `< 1 %` duplicación (CPD).
- **Cobertura (`>= 90 %`):** en todo archivo nuevo o modificado (`viewportBreakpoints.ts` y componentes ajustados).
- **WCAG 2.2 AA & Diseño:** `>= 44×44 px` en móvil/tableta/táctil, `2.4.11` Focus Not Obscured (`scroll-margin-top`/`bottom` alineado a `--lp-header-offset`), Dark Mode (`html.dark`), compatibilidad con las 3 variantes `RF-16` y **cero emojis** (solo `lucide-vue-next`).

---

## 7. Secuencia Sugerida de Commits Atómicos Manuales, Changelog y Etiquetas PR

> **Política obligatoria (`AGENTS.md` §7):** Todos los commits se ejecutan manualmente por el humano tras auditar cada bloque.

```bash
# Commit 1: Infraestructura responsiva semántica y utilidad de viewport
git add tailwind.config.ts composables/ui/viewportBreakpoints.ts assets/css/global.css
git commit -m "feat(ui): agregar variantes responsivas semánticas y utilidad de viewport desktop [RNF-05]"

# Commit 2: Header sticky delgado en móvil horizontal y shell desktop >= 1024px
git add layouts/default.vue nuxt.config.ts
git commit -m "fix(layout): compactar encabezado sticky en móvil horizontal y reservar escritorio desde 1024px [RF-01, RNF-05]"

# Commit 3: Barras sticky, filtros móviles y hints de teclado en catálogo
git add pages/index.vue components/DesktopStickySearchBar.vue components/MobileFloatingFilterBar.vue components/CatalogSearchToolbar.vue components/FeaturedProductCard.vue
git commit -m "fix(catalog): unificar barras sticky, filtros móviles y hints de teclado para móvil horizontal y tableta [RF-04, RF-18, RNF-05]"

# Commit 4: Overlays, selectores, PDP y TOC legal
git add components/SheetDragHandle.vue components/BottomSheetDialog.vue components/CartDrawer.vue components/MobileFilterSheet.vue components/CommentsModal.vue components/VariantQuickSelectModal.vue components/BaseSelect.vue components/ProductMobileStickyBar.vue pages/product/[slug].vue components/ProductDetailSkeleton.vue components/LegalTocNav.vue
git commit -m "fix(overlays): adaptar bottom sheets, selectores y PDP a móvil horizontal y tableta [RF-02, RF-17, RNF-05]"

# Commit 5: Pruebas unitarias y perfiles Playwright multi-viewport
git add playwright.config.ts tests/unit/viewportBreakpoints.test.ts tests/unit/BaseSelect.test.ts tests/unit/SheetPrimitivesAndMessages.test.ts tests/unit/CatalogSkeletons.test.ts tests/unit/layout.test.ts tests/unit/CatalogPageComponents.test.ts tests/unit/CatalogUiUxComponents.test.ts tests/unit/CatalogControls.test.ts tests/unit/ProductDetailComponents.test.ts tests/e2e/helpers/viewport.ts tests/e2e/responsive.spec.ts tests/e2e/filters.spec.ts tests/e2e/cart-whatsapp.spec.ts
git commit -m "test(responsive): agregar cobertura unitaria y perfiles Playwright mobile-landscape y tablet [RNF-05]"

# Commit 6: Trazabilidad VyV y CHANGELOG v1.9.7
git add docs/VyV_LectorPobre.md CHANGELOG.md
git commit -m "docs(vyv): actualizar matriz VyV y changelog para la versión v1.9.7 [RNF-05]"
```

### Etiquetas de PR sugeridas (según [.github/release.yml](file:///c:/Users/j_pab/Documents/dev/lectorPobre/.github/release.yml))

- Para el PR hacia `develop`: `fix`, `ui/ux`, `a11y`, `enhancement`, `test`, `docs`.
- Para el PR contenedor de release `develop` → `main` (`release(v1.9.7): ...`): usar `ignore-for-release` y actualizar `CHANGELOG.md` con la sección `## [1.9.7]`.

---

## 8. Anexo — Refinamiento UI/UX e IHC (`tablet:` M3 y `short-wide:` Split Landscape)

Basado en revisión visual sobre `iPad Mini (768×1024)`, `Surface Pro 10 (960×1440)` y `Samsung Galaxy A55 (800×360)`, alineado a **Material Design 3** (`max-width: 640px` centrado en bottom sheets) y **NN/g + Baymard** (conversión a full-height en landscape corto, eliminación de recortes y agrupación ergonómica):

- **Nuevas variantes mutuamente excluyentes en `tailwind.config.ts`:**
  - `tablet`: `(min-width: 768px) and (max-width: 1023px) and (min-height: 540px)` (con `--lp-header-offset: 7.75rem`).
  - `short-wide`: `(min-width: 640px) and (max-height: 500px)`.
- **Tableta vertical (`tablet:`, incl. `Surface Pro 10 960×1440`):** escala proporcionalmente Hero (`tablet:text-2xl` + párrafo visible), header/toolbar/tarjetas (`logo tablet:h-24`, botón tema/carrito/filtros/acciones `>= 50px`, píldora flotante `>= 54px`, etiqueta `"Carrito de Compras"` visible, tipografía escalada en `ProductCard`) y mantiene todos los overlays como **bottom sheets pegados abajo y centrados** con límite M3 (`tablet:max-w-[640px]`) por coherencia visual con el flujo móvil.
- **Móvil horizontal (`short:` / `short-wide:`):**
  - `SheetDragHandle` oculto en `short:` (`short:hidden`) liberando `44 px` (el botón `X` `>= 44×44 px` mantiene cierre de 1 toque según WCAG 2.2 AA 2.5.7).
  - `BottomSheetDialog` usa `max-h-[88dvh] short:h-[100dvh] short:max-h-[100dvh] short:rounded-none short:border-0` (eliminando el duplicado `max-h-[88vh]`).
  - `min-h-0` obligatorio en contenedores desplazables de `CartDrawer`, `MobileFilterSheet` y `VariantQuickSelectModal` para eliminar recortes de footer.
  - `CartDrawer` en split 2 columnas (`short-wide:flex-row`: lista a la izquierda, resumen + WhatsApp a la derecha `short-wide:w-80`).
  - `VariantQuickSelectModal` con cabecera compacta y pie en 1 fila (`short:flex-row-reverse`).
  - `MobileFilterSheet` y `BaseSelect` con listas de opciones en 2 columnas (`short-wide:grid-cols-2`).
- **Pruebas:** aserciones unitarias en `SheetPrimitivesAndMessages.test.ts` y `layout.test.ts`, y validaciones geométricas E2E sin `test.skip` en `tests/e2e/responsive.spec.ts`.
