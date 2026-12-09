# LectorPobre

[![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-black?logo=vercel&logoColor=white)](https://vercel.com)
[![Nuxt.js](https://img.shields.io/badge/Nuxt.js-3.x-00DC82?logo=nuxt.js&logoColor=white)](https://nuxt.com)
[![Vue](https://img.shields.io/badge/Vue-3.x-4FC08D?logo=vue.js&logoColor=white)](https://vuejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Go](https://img.shields.io/badge/Go-1.22+-00ADD8?logo=go&logoColor=white)](https://go.dev)
[![Sanity](https://img.shields.io/badge/CMS-Sanity.io-F03E2F?logo=sanity&logoColor=white)](https://sanity.io)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.x-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)

---

**LectorPobre** is a product catalog web platform for an independent art and craft studio specializing in **handmade and semi-artisanal items (custom-designed keychains, art prints, stickers, pins, and accessories made by the owner and lead artist. Note: It is NOT a bookstore / bookshop)**. It is built using a **Jamstack architecture**: a statically generated frontend with Nuxt.js (SSG), content managed through Sanity.io (Headless CMS), serverless backend logic written in Go deployed as Vercel Functions, and global delivery via Vercel's CDN.

The platform allows customers to browse products by category and multi-select combinable subcategories (`AND`), search the catalog with fuzzy tolerance (`Ctrl K`), filter by price range using custom numeric steppers, sort dynamically, choose product variants/subproducts via tactile `VariantSelector` chips or the global quick-select modal (`VariantQuickSelectModal`, with `?variante=` deep-linking and `ProductGroup` JSON-LD), inspect stock availability in real time per option, enjoy progressive loading skeletons (`ProductCardSkeleton`, `ProductDetailSkeleton`, cache-safe shimmer in `ProtectedImage`, and global `<NuxtLoadingIndicator />`) on slow networks, toggle Light/Dark Mode, save multi-variant lines in a local quote/order drawer (`CartDrawer`), rate and browse customer comments in `CommentsModal`, read institutional/legal pages (`/info`, `/terminos`), and contact the store directly through WhatsApp. In **Release 1**, content is managed through Sanity Studio without writing code (supporting both simple products and embedded product variants). A dedicated **Control Panel** hosted on its own domain with full management features, metrics, CSV stock sync, Meta Commerce catalog integration, and automated OWASP security scanning is planned for **Release 2**.

> **Deployment & Latency Note:** Deployments are hosted on Vercel. Public updates to comments and star ratings have an edge-propagation delay of approximately 2 minutes for other visitors due to technical design choices (Jamstack SSG and Sanity API CDN caching) driven by the project's limited budget constraints.

### Table of Contents

- [Technology Stack](#technology-stack)
- [Architecture Overview](#architecture-overview)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Running Tests](#running-tests)
- [Documentation](#documentation)
- [Contributing](#contributing)

---

### Technology Stack

#### Frontend
| Technology | Version | Purpose |
|---|---|---|
| ![Nuxt.js](https://img.shields.io/badge/Nuxt.js-00DC82?style=flat&logo=nuxt.js&logoColor=white) | 3.x | Vue framework with SSG (Static Site Generation) and file-based routing |
| ![Vue 3](https://img.shields.io/badge/Vue_3-4FC08D?style=flat&logo=vue.js&logoColor=white) | 3.x | Component-based UI with Composition API |
| ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white) | 5.x | Static typing across the entire frontend codebase |
| ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat&logo=tailwindcss&logoColor=white) | 3.x | Utility-first CSS framework for styling and responsive design |

#### Backend
| Technology | Version | Purpose |
|---|---|---|
| ![Go](https://img.shields.io/badge/Go-00ADD8?style=flat&logo=go&logoColor=white) | 1.22+ | Serverless functions for comments, ratings, auth and webhooks |
| ![Vercel Functions](https://img.shields.io/badge/Vercel_Functions-000000?style=flat&logo=vercel&logoColor=white) | — | Serverless hosting for Go handlers (`/api/*` routes) |

#### CMS & Data
| Technology | Version | Purpose |
|---|---|---|
| ![Sanity.io](https://img.shields.io/badge/Sanity.io-F03E2F?style=flat&logo=sanity&logoColor=white) | v3 | Headless CMS storing all catalog data, images and global config |
| **GROQ** | — | Sanity's query language for fetching typed content |

#### Infrastructure & DevOps
| Technology | Purpose |
|---|---|
| ![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat&logo=vercel&logoColor=white) | Hosting, CDN, environment variables and automatic deployments |
| ![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat&logo=githubactions&logoColor=white) | CI/CD pipeline: Go tests/`go vet`, Gitleaks, `vue-tsc`, Vitest, Sanity TypeGen, Playwright E2E, Lighthouse CI |
| ![Lighthouse CI](https://img.shields.io/badge/Lighthouse_CI-F44B21?style=flat&logo=lighthouse&logoColor=white) | Automated performance and accessibility audits on every deployment |

#### Testing & Quality
| Technology | Purpose |
|---|---|
| ![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat&logo=vitest&logoColor=white) | Unit and integration tests for Vue composables, components and server utils |
| ![@vue/test-utils](https://img.shields.io/badge/@vue/test--utils-4FC08D?style=flat&logo=vue.js&logoColor=white) | Vue component mounting utilities for Vitest |
| ![Go testing + testify](https://img.shields.io/badge/Go_testing_+_testify-00ADD8?style=flat&logo=go&logoColor=white) | Unit and integration tests for Go serverless handlers |
| ![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=flat&logo=playwright&logoColor=white) | End-to-end browser tests |
| ![SonarQube](https://img.shields.io/badge/SonarQube-4E9BCD?style=flat&logo=sonarqube&logoColor=white) | Centralized code quality, coverage tracking, tech debt and vulnerability management |

---

### Architecture Overview

```
 ┌───────────────────────────────────────────────────────────┐
 │                     User's Browser                        │
 └────────────────────────┬──────────────────────────────────┘
                          │ HTTPS
 ┌────────────────────────▼──────────────────────────────────┐
 │                   Vercel CDN (Global)                     │
 │  ┌─────────────────────────────────────────────────────┐  │
 │  │   Nuxt.js SSG — Static HTML, CSS, JS               │  │
 │  │   (/, /product/[slug], /info, /terminos,           │  │
 │  │    /sitemap.xml — pre-built from Sanity data)      │  │
 │  └─────────────────────────────────────────────────────┘  │
 │  ┌─────────────────────────────────────────────────────┐  │
 │  │   Go Serverless Functions (/api/*)                  │  │
 │  │   comment.go · rating.go · media/ · search/         │  │
 │  │   auth/ (stubs) · webhook/                          │  │
 │  └───────────────────────┬─────────────────────────────┘  │
 └──────────────────────────┼────────────────────────────────┘
                            │ Sanity API (with private token)
 ┌──────────────────────────▼────────────────────────────────┐
 │              Sanity.io Content Lake                       │
 │  products · categories · subcategories · comments ·       │
 │  ratings · globalConfig                                   │
 └───────────────────────────────────────────────────────────┘
```

When the store admin publishes a change in **Sanity Studio**, a webhook triggers an automatic rebuild on Vercel, and the updated static site is served worldwide within minutes — no manual deployment required.

---

### Quick Start

#### Prerequisites

- **Node.js** 20+ LTS (CI runs Node 24) — [nodejs.org](https://nodejs.org)
- **Go** 1.22+ — [go.dev](https://go.dev)
- **pnpm** 9.x+ — Windows: `iwr https://get.pnpm.io/install.ps1 -useb | iex` / macOS: `brew install pnpm`
- **Vercel CLI** — `pnpm add -g vercel`
- A configured [Sanity.io](https://sanity.io) project (see [`sanity/README.md`](sanity/README.md))

#### Installation

```bash
# 1. Clone the repository
git clone https://github.com/tu-org/lectorpobre.git
cd lectorpobre

# 2. Install frontend dependencies
pnpm install

# 3. Install Go backend dependencies
go mod download

# 4. Set up environment variables
cp .env.example .env.local
# Edit .env.local with your actual values (see Environment Variables section)

# 5. Start the local development server
vercel dev
```

The site will be available at `http://localhost:3000`.

> **Note:** `vercel dev` simultaneously serves the Nuxt.js frontend and the Go serverless functions, accurately emulating the Vercel production environment locally.

#### Troubleshooting: pnpm on Windows

1. **"pnpm is not recognized as an internal or external command"**: If your global `pnpm` installation is corrupt on Windows, bypass it by prefixing commands with `npx` (e.g., `npx pnpm install`, `npx pnpm test`).
2. **`ERR_PNPM_IGNORED_BUILDS` during installation**: Modern versions of pnpm block build scripts by default for security. If you see this error (usually for `esbuild`), run `npx pnpm approve-builds`, select the packages with `<space>`, and press `<enter>`. Then re-run `pnpm install`.

---

### Project Structure

```
lectorpobre/
├── .github/
│   ├── ISSUE_TEMPLATE/          # GitHub issue templates
│   ├── PULL_REQUEST_TEMPLATE.md # PR checklist
│   └── workflows/
│       ├── ci.yml               # Go tests + Vitest + Playwright on every PR
│       └── lighthouse.yml       # Lighthouse CI on every Vercel deployment
│
├── api/                         # Go serverless HTTP endpoints (Vercel Functions)
│   ├── auth/                    # Reserved for Release 2 (Control Panel stubs)
│   │   ├── login.go             # POST /api/auth/login  (RF-08) — stub
│   │   └── logout/
│   │       └── logout.go        # POST /api/auth/logout (RF-09) — stub
│   ├── comment/
│   │   └── comment.go           # POST /api/comment — user comments (RF-07)
│   ├── media/
│   │   └── image.go             # GET  /api/media   — Level-2 signed/proxied Sanity image delivery
│   ├── rating/
│   │   └── rating.go            # POST /api/rating  — star ratings (RF-06)
│   ├── search/
│   │   └── search.go            # GET  /api/search  — server-side search fallback (RF-18)
│   └── webhook/
│       └── rebuild.go           # POST /api/webhook/rebuild — Sanity → Vercel
│
├── pkg/                         # Shared Go packages (isolated from Vercel public routing)
│   ├── constants/               # Centralized error codes (errorcodes.go)
│   ├── handlers/                # Shared payload types, HTTP responses & validation (response.go, types.go, validation.go)
│   ├── media/                   # Sanity image proxy helpers & allowlist checks (proxy.go)
│   ├── middleware/              # CORS, rate limiting, HMAC verification (hmac.go, cors.go, ratelimit.go)
│   └── sanity/                  # Sanity write client using private token (client.go)
│
├── components/                  # Reusable Vue 3 components (45 SFCs)
│   ├── BottomSheetDialog.vue    # Standardized Neo-Pop mobile bottom sheet & desktop modal/drawer primitive (RNF-05)
│   ├── SheetDragHandle.vue      # Interactive top handle bar closing bottom sheets on tap or downward swipe
│   ├── CloseButton.vue          # Standardized >= 44x44px modal/drawer close button across Lector Pobre
│   ├── FeaturedProductCard.vue  # Featured "Me lo dijo un periquito..." card with explainability tooltip (RF-21)
│   ├── DesktopStickySearchBar.vue # Desktop smart sticky quick-search & filter bar (RF-04, RF-18)
│   ├── CatalogPagination.vue    # Touch-friendly Neo-Pop catalog pagination controls (>= 44px) (RF-19)
│   ├── CatalogEmptyState.vue    # Empty catalog state with quick subcategory reset & ProductCard suggestions
│   ├── CatalogSearchToolbar.vue # Unified desktop/mobile search bar (Ctrl+K), sort & filter controls
│   ├── MobileFilterSheet.vue    # Touch-friendly bottom sheet for category, sort & price filters
│   ├── MobileFloatingFilterBar.vue # Smart sticky mobile search/filter bar on scroll-up
│   ├── ActiveFilterChips.vue    # Removable summary pills for active filters/sort/query
│   ├── NumericStepperInput.vue  # Custom Neo-Pop stepper numeric input (replaces native spinner)
│   ├── QuantityStepper.vue      # Touch-friendly quantity stepper bounded by available cart/variant stock
│   ├── PriceFilterPanel.vue     # Price bounds & preset pills panel
│   ├── BaseSelect.vue           # Accessible custom select dropdown
│   ├── ProductCard.vue          # Product tile with ProtectedImage, "Desde $X" pricing & quick actions (RF-01)
│   ├── ProductCardSkeleton.vue  # Structural mirror skeleton for catalog loading (RF-01, RNF-02)
│   ├── ProductDetailSkeleton.vue # Split-layout skeleton preventing false 404 on slow nav (RF-02, RNF-02)
│   ├── ProductGallery.vue       # Product detail 1:1 LCP gallery & 140x140 thumbnails keeping active variant index (RF-02)
│   ├── ProductSecondaryInfo.vue # Collapsible description & keyword tags below product Buy Box (RF-02, RF-23)
│   ├── ProductMobileStickyBar.vue # Mobile-only sticky add-to-cart bar respecting safe-area-inset-bottom (RF-02)
│   ├── ProtectedImage.vue       # Image wrapper with /api/media proxy, shield & cache-safe shimmer skeleton
│   ├── VariantSelector.vue      # Accessible WAI-ARIA radiogroup chips for multidimensional/flat variants
│   ├── VariantQuickSelectModal.vue # Global bottom-sheet/modal quick variant selector from catalog cards
│   ├── CartDrawer.vue           # Multi-variant local quote/order list drawer with WhatsApp checkout (RF-17)
│   ├── SubcategoryChipsList.vue # Combinable AND subcategory chip selector
│   ├── StarRating.vue / CommentForm.vue / CommentsModal.vue / CommentFilterBar.vue / CommentItemCard.vue
│   └── SimilarProducts.vue / RecentlyViewed.vue / WhatsAppButton.vue / PrimaryButton.vue / StockIndicator.vue / Info & Legal cards
│
├── composables/                 # Vue 3 business logic (Composition API)
│   ├── catalog/                 # catalogFilters.ts, activeFilterChips.ts, productVariants.ts, productRatingState.ts, useProductCardState.ts, useSmartStickyBar.ts
│   ├── comments/                # commentFilters.ts (pure review filtering, sorting & compact summary helpers)
│   ├── search/                  # fuseEngine.ts, normalize.ts, types.ts, useSearch.ts
│   ├── ui/                      # focusTrap.ts, userMessages.ts (WAI-ARIA dialog focus trap & user-friendly error messages)
│   ├── content/                 # storeInfoContent.ts, legalTermsContent.ts
│   ├── useCatalog.ts            # Catalog fetch, filtering, search & sorting (RF-01, RF-04, RF-18)
│   ├── useCart.ts / useCartFeedback.ts / useVariantQuickSelect.ts / useWhatsApp.ts / useTheme.ts / useStock.ts
│   └── useRating.ts / useComment.ts / useSanityImage.ts / useSafeUrl.ts / useStructuredData.ts / useAnalytics.ts / useRecentlyViewed.ts
│
├── plugins/                     # Nuxt startup plugins (Sanity theme palette & visual variant)
│   ├── palette.ts               # Injects Sanity custom palette & Dark Mode CSS variables (RF-15)
│   └── variant.ts               # Resolves active visual variant class safely (RF-16)
│
├── server/                      # Nitro server routes & build/prerender helpers
│   ├── routes/sitemap.xml.ts    # Dynamic XML sitemap generator (RF-20)
│   └── utils/sitemap.ts         # Active product slug fetcher for prerendering
│
├── scripts/                     # Build & developer automation scripts
│   ├── recommendations/build.ts # Precomputes TF-IDF content-based product recommendations at build time
│   ├── migrations/consolidate-variants.mjs # Idempotent Sanity migration & 301 redirects manifest
│   └── setup-env.mjs / setup-vercel-go.mjs / seed-staging.mjs
│
├── pages/                       # File-based routes (Nuxt auto-routing)
│   ├── index.vue                # Main catalog page (RF-01, RF-04, RF-18, RF-19)
│   ├── product/[slug].vue       # Product detail page (RF-02, RF-03, RF-20)
│   ├── info.vue                 # Studio & FAQ information page
│   ├── terminos.vue             # Terms, privacy & store policies page
│   └── admin/login.vue          # Admin login stub (Release 2; ignored in nuxt.config)
│
├── layouts/
│   ├── default.vue              # Public site layout (responsive header, Dark Mode toggle, CartDrawer)
│   └── admin.vue                # Admin panel layout (Release 2; ignored in nuxt.config)
│
├── middleware/
│   └── auth.ts                  # Nuxt route guard stub (Release 2; ignored in nuxt.config)
│
├── types/
│   ├── api.ts                   # TypeScript types for API contracts
│   └── sanity.ts                # TypeScript types generated/mirrored from Sanity schemas
│
├── sanity/                      # Sanity Studio v3 configuration & schemas
│   ├── README.md                # Studio documentation & TypeGen workflow
│   ├── sanity.config.ts
│   └── schemaTypes/             # product, category, subcategory, comment, rating, globalConfig + objects/ (productVariant, variantAttribute)
│
├── assets/css/global.css        # CSS custom properties, utility helpers and Neo-Pop design tokens
├── go.mod                       # Root Go module (github.com/tu-org/lectorpobre)
├── go.sum                       # Root Go dependencies lockfile
├── tests/                       # Vitest unit/integration tests + Playwright E2E tests
└── docs/                        # Full technical documentation
```

---

### Running Tests

```bash
# Backend — Go unit tests and static check
go test ./... -v
go vet ./...

# Frontend — TypeScript type check & Vitest unit tests
pnpm exec vue-tsc --noEmit
pnpm exec vitest run

# Frontend — Vitest unit tests with V8 coverage report
pnpm run test:coverage

# Frontend — Sanity integration tests (requires network & staging env)
pnpm run test:integration

# SSG production build check
pnpm run generate

# E2E — Playwright (requires a running server or BASE_URL)
pnpm exec playwright test

# E2E — Specific test file
pnpm exec playwright test tests/e2e/catalog.spec.ts
```

---

### Documentation

Full technical documentation is available in the [`docs/`](docs/) folder and [`sanity/README.md`](sanity/README.md):

| Document | Description |
|---|---|
| [`ERS_LectorPobre.md`](docs/ERS_LectorPobre.md) | Software Requirements Specification (SRS v1.5) |
| [`Arquitectura_Tecnica_Detallada_LectorPobre.md`](docs/Arquitectura_Tecnica_Detallada_LectorPobre.md) | Detailed technical architecture (v2.3) |
| [`Stack_Tecnologico_LectorPobre.md`](docs/Stack_Tecnologico_LectorPobre.md) | Technology stack rationale |
| [`DEVELOPMENT_GUIDELINES.md`](docs/DEVELOPMENT_GUIDELINES.md) | Coding standards and style guide |
| [`CONTRIBUTING.md`](docs/CONTRIBUTING.md) | Branching, commits and PR workflow guide |
| [`VyV_LectorPobre.md`](docs/VyV_LectorPobre.md) | Verification & Validation (V&V v1.6) test plan |
| [`Explicacion_BaseDatos_NoSQL_Esquemas_LectorPobre.md`](docs/Explicacion_BaseDatos_NoSQL_Esquemas_LectorPobre.md) | Sanity NoSQL document model & schema reference (v2.0) |
| [`Analisis_Busqueda_Recomendacion_LectorPobre.md`](docs/Analisis_Busqueda_Recomendacion_LectorPobre.md) | Fuzzy search & content-based recommendations ADR |
| [`COMO_ANADIR_CLUSTERING.md`](docs/COMO_ANADIR_CLUSTERING.md) | Guide to add K-Means clustering over `product-vectors.json` |
| [`contextoIADisenio.md`](docs/contextoIADisenio.md) | Visual design direction ("Neo-Pop Limpio con Carácter de Taller") |
| [`Solucion_Error_Vite_EPIPE_Optimizacion_Watcher.md`](docs/Solucion_Error_Vite_EPIPE_Optimizacion_Watcher.md) | Resolution for esbuild `write EPIPE` error and watcher optimization |
| [`sanity/README.md`](sanity/README.md) | Sanity Studio setup, schemas and TypeGen guide |

#### Conditional Architecture Evolution (ERS §7.5.2 / RNF-08)

The current server-less, zero-dedicated-database architecture (SSG + client-side Fuse.js + build-time TF-IDF recommendations) covers catalogs up to ~2,000 products at \$0 operational cost. A **migration to dedicated backend/database infrastructure** is not planned and **will only be considered if strictly necessary** (e.g., catalog well above 2,000 products with measured RNF-07 breach, live embedding semantic search, or collaborative filtering with user accounts). In that scenario, the decoupled `SearchEngine` (`composables/search/types.ts`) and `RecommendationStrategy` (`scripts/recommendations/types.ts`) interfaces serve as the single replacement seam without modifying Vue components.

---

### Contributing

1. Read [`docs/DEVELOPMENT_GUIDELINES.md`](docs/DEVELOPMENT_GUIDELINES.md) and [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md) before contributing.
2. Create a branch from `develop`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
3. Make sure all checks pass locally before opening a PR:
   ```bash
   go test ./...                  # Go backend tests
   pnpm exec vue-tsc --noEmit     # TypeScript check
   pnpm run test:coverage         # Vitest unit tests + coverage
   pnpm run generate              # Nuxt SSG build verification
   pnpm exec playwright test      # Playwright E2E tests
   ```
4. Open a Pull Request against `develop` using [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md).
5. The CI pipeline must pass before any PR can be merged.

---
---

## Español

**LectorPobre** es una plataforma web de **catálogo de productos de arte y manualidades** para un estudio independiente (artículos hechos a mano y semiartesanales: llaveros de diseño propio, prints de ilustración, stickers, pines y accesorios; **no es una librería**). Está construida con **arquitectura Jamstack**: un frontend generado estáticamente con Nuxt.js (SSG), contenido gestionado a través de Sanity.io (Headless CMS), lógica de backend serverless escrita en Go desplegada como Vercel Functions, y distribución global a través de la CDN de Vercel.

La plataforma permite a los clientes explorar productos por categoría y subcategorías combinables (`AND`), buscar en el catálogo con tolerancia a errores (`Ctrl K`), filtrar por rango de precios con selectores numéricos propios y ordenación dinámica, elegir variantes/subproductos mediante el selector táctil `VariantSelector` o el modal rápido global (`VariantQuickSelectModal`, con deep-link `?variante=` y JSON-LD `ProductGroup`), ver la disponibilidad de stock en tiempo real por opción, disfrutar de skeletons de carga progresiva (`ProductCardSkeleton`, `ProductDetailSkeleton`, shimmer cache-safe en `ProtectedImage` e indicador global `<NuxtLoadingIndicator />`) en redes lentas, alternar entre Modo Claro/Oscuro, armar una lista de pedido/cotización multi-variante (`CartDrawer`), calificar y consultar reseñas en `CommentsModal`, leer páginas informativas/legales (`/info`, `/terminos`) y contactar directamente a la tienda por WhatsApp. En el **Release 1**, la gestión de contenido se realiza mediante Sanity Studio sin código (con soporte para productos simples y variantes/subproductos embebidos). En el **Release 2**, se entregará un **Panel de Control propio** alojado en un dominio independiente con funcionalidades completas de gestión, métricas, sincronización de stock vía CSV, integración con Meta Commerce y escaneo automatizado de seguridad OWASP.

> **Nota sobre despliegue y actualización de datos:** Los despliegues se realizan en Vercel. La actualización de comentarios y estrellas para otros usuarios presenta un retraso de aproximadamente 2 minutos debido a restricciones técnicas de diseño (arquitectura Jamstack SSG y caché CDN de Sanity) asociadas al presupuesto limitado del proyecto.

### Tabla de Contenidos

- [Stack Tecnológico](#stack-tecnológico-1)
- [Visión General de la Arquitectura](#visión-general-de-la-arquitectura)
- [Instalación Rápida](#instalación-rápida)
- [Estructura del Proyecto](#estructura-del-proyecto-1)
- [Ejecución de Tests](#ejecución-de-tests)
- [Documentación](#documentación-1)
- [Contribución](#contribución-1)

---

### Stack Tecnológico

#### Frontend
| Tecnología | Versión | Propósito |
|---|---|---|
| ![Nuxt.js](https://img.shields.io/badge/Nuxt.js-00DC82?style=flat&logo=nuxt.js&logoColor=white) | 3.x | Framework Vue con generación estática (SSG) y enrutamiento basado en archivos |
| ![Vue 3](https://img.shields.io/badge/Vue_3-4FC08D?style=flat&logo=vue.js&logoColor=white) | 3.x | Interfaz de usuario basada en componentes con Composition API |
| ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white) | 5.x | Tipado estático en todo el código del frontend |
| ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat&logo=tailwindcss&logoColor=white) | 3.x | Framework CSS utilitario para estilos y diseño responsivo |

#### Backend
| Tecnología | Versión | Propósito |
|---|---|---|
| ![Go](https://img.shields.io/badge/Go-00ADD8?style=flat&logo=go&logoColor=white) | 1.22+ | Funciones serverless para comentarios, calificaciones, autenticación y webhooks |
| ![Vercel Functions](https://img.shields.io/badge/Vercel_Functions-000000?style=flat&logo=vercel&logoColor=white) | — | Hosting serverless para los handlers de Go (rutas `/api/*`) |

#### CMS y Datos
| Tecnología | Versión | Propósito |
|---|---|---|
| ![Sanity.io](https://img.shields.io/badge/Sanity.io-F03E2F?style=flat&logo=sanity&logoColor=white) | v3 | CMS headless que almacena todo el catálogo, imágenes y configuración global |
| **GROQ** | — | Lenguaje de consulta de Sanity para obtener contenido tipado |

#### Infraestructura y DevOps
| Tecnología | Propósito |
|---|---|
| ![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat&logo=vercel&logoColor=white) | Hosting, CDN, variables de entorno y despliegues automáticos |
| ![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat&logo=githubactions&logoColor=white) | Pipeline de CI/CD: tests Go/`go vet`, Gitleaks, `vue-tsc`, Vitest, Sanity TypeGen, Playwright E2E y Lighthouse CI |
| ![Lighthouse CI](https://img.shields.io/badge/Lighthouse_CI-F44B21?style=flat&logo=lighthouse&logoColor=white) | Auditorías automatizadas de rendimiento y accesibilidad en cada despliegue |

#### Testing y Calidad
| Tecnología | Propósito |
|---|---|
| ![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat&logo=vitest&logoColor=white) | Tests unitarios y de integración para composables, componentes Vue y utilidades |
| ![@vue/test-utils](https://img.shields.io/badge/@vue/test--utils-4FC08D?style=flat&logo=vue.js&logoColor=white) | Utilidades para montar componentes Vue en Vitest |
| ![Go testing + testify](https://img.shields.io/badge/Go_testing_+_testify-00ADD8?style=flat&logo=go&logoColor=white) | Tests unitarios y de integración para los handlers serverless de Go |
| ![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=flat&logo=playwright&logoColor=white) | Tests end-to-end en el navegador |
| ![SonarQube](https://img.shields.io/badge/SonarQube-4E9BCD?style=flat&logo=sonarqube&logoColor=white) | Gestión centralizada de calidad de código, cobertura, deuda técnica y vulnerabilidades |

---

### Visión General de la Arquitectura

```
 ┌───────────────────────────────────────────────────────────┐
 │                  Navegador del Usuario                    │
 └────────────────────────┬──────────────────────────────────┘
                          │ HTTPS
 ┌────────────────────────▼──────────────────────────────────┐
 │                CDN de Vercel (Global)                     │
 │  ┌─────────────────────────────────────────────────────┐  │
 │  │   Nuxt.js SSG — HTML, CSS y JS estáticos           │  │
 │  │   (/, /product/[slug], /info, /terminos,           │  │
 │  │    /sitemap.xml — pre-construidos desde Sanity)    │  │
 │  └─────────────────────────────────────────────────────┘  │
 │  ┌─────────────────────────────────────────────────────┐  │
 │  │   Funciones Go Serverless (/api/*)                  │  │
 │  │   comment.go · rating.go · media/ · search/         │  │
 │  │   auth/ (stubs) · webhook/                          │  │
 │  └───────────────────────┬─────────────────────────────┘  │
 └──────────────────────────┼────────────────────────────────┘
                            │ API de Sanity (con token privado)
 ┌──────────────────────────▼────────────────────────────────┐
 │              Content Lake de Sanity.io                    │
 │  products · categories · subcategories · comments ·       │
 │  ratings · globalConfig                                   │
 └───────────────────────────────────────────────────────────┘
```

Cuando el administrador de la tienda publica un cambio en **Sanity Studio**, un webhook dispara una reconstrucción automática en Vercel, y el sitio estático actualizado se sirve a nivel mundial en cuestión de minutos — sin necesidad de ningún despliegue manual.

---

### Instalación Rápida

#### Prerrequisitos

- **Node.js** 20+ LTS (CI ejecuta Node 24) — [nodejs.org](https://nodejs.org)
- **Go** 1.22+ — [go.dev](https://go.dev)
- **pnpm** 9.x+ — Windows: `iwr https://get.pnpm.io/install.ps1 -useb | iex` / macOS: `brew install pnpm`
- **Vercel CLI** — `pnpm add -g vercel`
- Un proyecto de [Sanity.io](https://sanity.io) configurado (ver [`sanity/README.md`](sanity/README.md))

#### Pasos

```bash
# 1. Clonar el repositorio
git clone https://github.com/tu-org/lectorpobre.git
cd lectorpobre

# 2. Instalar dependencias del frontend
pnpm install

# 3. Instalar dependencias del backend Go
go mod download

# 4. Configurar variables de entorno
cp .env.example .env.local
# Editar .env.local con tus valores reales (ver sección Variables de Entorno)

# 5. Levantar el entorno de desarrollo local
vercel dev
```

El sitio estará disponible en `http://localhost:3000`.

> **Nota:** `vercel dev` levanta simultáneamente el frontend de Nuxt.js y las funciones serverless de Go, emulando con precisión el entorno de producción de Vercel en tu máquina local.

#### Troubleshooting: Uso de pnpm en Windows

1. **"pnpm no se reconoce como un comando interno o externo"**: Si tu instalación global de `pnpm` en Windows se corrompió, sortea el error anteponiendo `npx` a los comandos (ej. `npx pnpm install`, `npx pnpm test`). Esto descarga y ejecuta el binario al vuelo.
2. **Error `ERR_PNPM_IGNORED_BUILDS` al instalar**: Las versiones modernas de pnpm bloquean los scripts de construcción por seguridad. Si ves este error (comúnmente por dependencias como `esbuild`), ejecuta `npx pnpm approve-builds`, selecciona los paquetes bloqueados presionando `<espacio>` y presiona `<enter>`. Luego vuelve a correr `pnpm install`.

---

### Estructura del Proyecto

```
lectorpobre/
├── .github/
│   ├── ISSUE_TEMPLATE/          # Templates de issues de GitHub
│   ├── PULL_REQUEST_TEMPLATE.md # Checklist de Pull Request
│   └── workflows/
│       ├── ci.yml               # Tests Go + Vitest + Playwright en cada PR
│       └── lighthouse.yml       # Lighthouse CI en cada despliegue de Vercel
│
├── api/                         # Endpoints HTTP serverless en Go (Vercel Functions)
│   ├── auth/                    # Reservado para Release 2 (stubs del Panel de Control)
│   │   ├── login.go             # POST /api/auth/login  (RF-08) — stub
│   │   └── logout/
│   │       └── logout.go        # POST /api/auth/logout (RF-09) — stub
│   ├── comment/
│   │   └── comment.go           # POST /api/comment — comentarios de usuarios (RF-07)
│   ├── media/
│   │   └── image.go             # GET  /api/media   — proxy/protección Nivel 2 de imágenes
│   ├── rating/
│   │   └── rating.go            # POST /api/rating  — calificaciones por estrellas (RF-06)
│   ├── search/
│   │   └── search.go            # GET  /api/search  — respaldo server-side de búsqueda (RF-18)
│   └── webhook/
│       └── rebuild.go           # POST /api/webhook/rebuild — Sanity → Vercel
│
├── pkg/                         # Paquetes compartidos de Go (aislados del enrutamiento de Vercel)
│   ├── constants/               # Códigos de error centralizados (errorcodes.go)
│   ├── handlers/                # Payloads, respuestas HTTP y validación (response.go, types.go, validation.go)
│   ├── media/                   # Proxy seguro de imágenes Sanity y lista blanca de hosts (proxy.go)
│   ├── middleware/              # CORS, rate limiting, verificación HMAC (hmac.go, cors.go, ratelimit.go)
│   └── sanity/                  # Cliente de escritura Sanity (usa token privado) (client.go)
│
├── components/                  # Componentes Vue 3 reutilizables (45 SFCs)
│   ├── BottomSheetDialog.vue    # Primitiva unificada Neo-Pop de bottom sheet móvil y modal/drawer de escritorio (RNF-05)
│   ├── SheetDragHandle.vue      # Viñeta interactiva superior que cierra al tocar o deslizar hacia abajo
│   ├── CloseButton.vue          # Botón de cierre estandarizado >= 44x44px en modales, filtros y carrito
│   ├── FeaturedProductCard.vue  # Tarjeta destacada "Me lo dijo un periquito..." con tooltip explicativo (RF-21)
│   ├── DesktopStickySearchBar.vue # Barra fija inteligente de búsqueda y filtros en escritorio (RF-04, RF-18)
│   ├── CatalogPagination.vue    # Controles táctiles Neo-Pop de paginación (>= 44px) (RF-19)
│   ├── CatalogEmptyState.vue    # Estado vacío con limpieza rápida de subcategorías y tarjetas sugeridas ProductCard
│   ├── CatalogSearchToolbar.vue # Barra de búsqueda (Ctrl+K), orden y filtros en desktop/móvil
│   ├── MobileFilterSheet.vue    # Bottom sheet táctil de filtros (categorías, orden y presupuesto)
│   ├── MobileFloatingFilterBar.vue # Barra flotante inteligente en scroll ascendente (móvil)
│   ├── ActiveFilterChips.vue    # Chips removibles de filtros, orden y búsqueda activos
│   ├── NumericStepperInput.vue  # Selector numérico propio Neo-Pop (reemplaza spinner nativo)
│   ├── QuantityStepper.vue      # Stepper táctil de cantidad acotado por stock disponible y carrito
│   ├── PriceFilterPanel.vue     # Panel de rango de precios y chips rápidos de presupuesto
│   ├── BaseSelect.vue           # Selector desplegable accesible personalizado
│   ├── ProductCard.vue          # Tarjeta de producto con ProtectedImage, "Desde $X" y acciones rápidas (RF-01)
│   ├── ProductCardSkeleton.vue  # Skeleton estructural espejo para carga del catálogo (RF-01, RNF-02)
│   ├── ProductDetailSkeleton.vue # Skeleton Split Layout que evita falsos 404 en navegación lenta (RF-02, RNF-02)
│   ├── ProductGallery.vue       # Galería 1:1 LCP y miniaturas 140x140 preservando índice activo por variante (RF-02)
│   ├── ProductSecondaryInfo.vue # Descripción y etiquetas #palabrasClave colapsables bajo el Buy Box (RF-02, RF-23)
│   ├── ProductMobileStickyBar.vue # Barra sticky inferior móvil respetando safe-area-inset-bottom (RF-02)
│   ├── ProtectedImage.vue       # Envoltorio de imagen con proxy /api/media, escudo y shimmer cache-safe
│   ├── VariantSelector.vue      # Chips táctiles WAI-ARIA radiogroup para variantes planas/multidimensionales
│   ├── VariantQuickSelectModal.vue # Modal rápido global (Bottom Sheet móvil) desde tarjetas del catálogo
│   ├── CartDrawer.vue           # Lista de pedido multi-variante vía WhatsApp (RF-17)
│   ├── SubcategoryChipsList.vue # Selector combinable AND de subcategorías
│   ├── StarRating.vue / CommentForm.vue / CommentsModal.vue / CommentFilterBar.vue / CommentItemCard.vue
│   └── SimilarProducts.vue / RecentlyViewed.vue / WhatsAppButton.vue / PrimaryButton.vue / StockIndicator.vue / tarjetas Info y Legal
│
├── composables/                 # Lógica de negocio Vue 3 (Composition API)
│   ├── catalog/                 # catalogFilters.ts, activeFilterChips.ts, productVariants.ts, productRatingState.ts, useProductCardState.ts, useSmartStickyBar.ts
│   ├── comments/                # commentFilters.ts (utilidades puras de filtrado, orden y resumen de reseñas)
│   ├── search/                  # fuseEngine.ts, normalize.ts, types.ts, useSearch.ts
│   ├── ui/                      # focusTrap.ts, userMessages.ts (gestión compartida de foco WAI-ARIA y mensajes de error amigables)
│   ├── content/                 # storeInfoContent.ts, legalTermsContent.ts
│   ├── useCatalog.ts            # Consulta, filtrado, búsqueda y ordenación (RF-01, RF-04, RF-18)
│   ├── useCart.ts / useCartFeedback.ts / useVariantQuickSelect.ts / useWhatsApp.ts / useTheme.ts / useStock.ts
│   └── useRating.ts / useComment.ts / useSanityImage.ts / useSafeUrl.ts / useStructuredData.ts / useAnalytics.ts / useRecentlyViewed.ts
│
├── plugins/                     # Plugins de arranque Nuxt (paleta Sanity y variante visual)
│   ├── palette.ts               # Inyecta paleta personalizada Sanity y variables Dark Mode (RF-15)
│   └── variant.ts               # Resuelve clase de variante visual activa de forma segura (RF-16)
│
├── server/                      # Rutas Nitro y utilidades de prerrenderizado
│   ├── routes/sitemap.xml.ts    # Generador dinámico de sitemap XML (RF-20)
│   └── utils/sitemap.ts         # Consulta de slugs activos para SSG
│
├── scripts/                     # Scripts de build y automatización
│   ├── recommendations/build.ts # Precalcula recomendaciones TF-IDF en tiempo de compilación
│   ├── migrations/consolidate-variants.mjs # Migración idempotente de variantes Sanity y manifiesto 301
│   └── setup-env.mjs / setup-vercel-go.mjs / seed-staging.mjs
│
├── pages/                       # Rutas basadas en archivos (enrutamiento automático de Nuxt)
│   ├── index.vue                # Página principal del catálogo (RF-01, RF-04, RF-18, RF-19)
│   ├── product/[slug].vue       # Página de detalle de producto (RF-02, RF-03, RF-20)
│   ├── info.vue                 # Página informativa del estudio y preguntas frecuentes
│   ├── terminos.vue             # Página de términos, privacidad y políticas de la tienda
│   └── admin/login.vue          # Stub de login de admin (Release 2; ignorado en nuxt.config)
│
├── layouts/
│   ├── default.vue              # Layout del sitio público (header compacto, Dark Mode, CartDrawer)
│   └── admin.vue                # Layout del panel de admin (Release 2; ignorado en nuxt.config)
│
├── middleware/
│   └── auth.ts                  # Guardia de rutas stub (Release 2; ignorado en nuxt.config)
│
├── types/
│   ├── api.ts                   # Tipos TypeScript para los contratos de API
│   └── sanity.ts                # Tipos TypeScript generados/replicados desde Sanity
│
├── sanity/                      # Configuración de Sanity Studio v3 y schemas
│   ├── README.md                # Documentación del Studio y flujo TypeGen
│   ├── sanity.config.ts
│   └── schemaTypes/             # product, category, subcategory, comment, rating, globalConfig + objects/ (productVariant, variantAttribute)
│
├── assets/css/global.css        # Custom properties CSS, utilidades y tokens Neo-Pop
├── go.mod                       # Módulo Go raíz (github.com/tu-org/lectorpobre)
├── go.sum                       # Lockfile de dependencias Go
├── tests/                       # Tests unitarios/integración (Vitest) y E2E (Playwright)
└── docs/                        # Documentación técnica completa del proyecto
```

---

### Ejecución de Tests

```bash
# Backend — Tests unitarios y verificación estática de Go
go test ./... -v
go vet ./...

# Frontend — Validación de tipos y tests unitarios con Vitest
pnpm exec vue-tsc --noEmit
pnpm exec vitest run

# Frontend — Tests unitarios con reporte de cobertura V8
pnpm run test:coverage

# Frontend — Tests de integración contra Sanity staging (requiere red/env)
pnpm run test:integration

# Validación de compilación estática SSG
pnpm run generate

# E2E — Playwright (requiere servidor activo o BASE_URL configurada)
pnpm exec playwright test

# E2E — Archivo de test específico
pnpm exec playwright test tests/e2e/catalog.spec.ts
```

---

### Documentación

La documentación técnica completa se encuentra en la carpeta [`docs/`](docs/) y [`sanity/README.md`](sanity/README.md):

| Documento | Descripción |
|---|---|
| [`ERS_LectorPobre.md`](docs/ERS_LectorPobre.md) | Especificación de Requisitos del Sistema (ERS v1.5) |
| [`Arquitectura_Tecnica_Detallada_LectorPobre.md`](docs/Arquitectura_Tecnica_Detallada_LectorPobre.md) | Arquitectura técnica detallada (v2.3) |
| [`Stack_Tecnologico_LectorPobre.md`](docs/Stack_Tecnologico_LectorPobre.md) | Justificación del stack tecnológico |
| [`DEVELOPMENT_GUIDELINES.md`](docs/DEVELOPMENT_GUIDELINES.md) | Estándares de código y guía de estilo |
| [`CONTRIBUTING.md`](docs/CONTRIBUTING.md) | Guía de ramas, commits y flujo de Pull Requests |
| [`VyV_LectorPobre.md`](docs/VyV_LectorPobre.md) | Plan de Verificación y Validación (V&V v1.6) |
| [`Explicacion_BaseDatos_NoSQL_Esquemas_LectorPobre.md`](docs/Explicacion_BaseDatos_NoSQL_Esquemas_LectorPobre.md) | Modelo documental NoSQL en Sanity y referencia de esquemas (v2.0) |
| [`Analisis_Busqueda_Recomendacion_LectorPobre.md`](docs/Analisis_Busqueda_Recomendacion_LectorPobre.md) | ADR de búsqueda difusa y recomendaciones basadas en contenido |
| [`COMO_ANADIR_CLUSTERING.md`](docs/COMO_ANADIR_CLUSTERING.md) | Guía para añadir clustering K-Means sobre `product-vectors.json` |
| [`contextoIADisenio.md`](docs/contextoIADisenio.md) | Dirección visual ("Neo-Pop Limpio con Carácter de Taller") |
| [`Solucion_Error_Vite_EPIPE_Optimizacion_Watcher.md`](docs/Solucion_Error_Vite_EPIPE_Optimizacion_Watcher.md) | Resolución de fallo `write EPIPE` en esbuild y optimización de watchers |
| [`sanity/README.md`](sanity/README.md) | Guía de Sanity Studio, esquemas y flujo TypeGen |

#### Evolución Condicional de la Arquitectura (ERS §7.5.2 / RNF-08)

La arquitectura actual sin servidor permanente ni base de datos dedicada (SSG + Fuse.js en cliente + recomendaciones TF-IDF precalculadas en build time) cubre catálogos de hasta ~2,000 productos con costo operativo $0. Una **migración a servidor y base de datos dedicados** no está planificada y **solo se considerará si es estrictamente necesario** (p. ej. catálogo sostenido muy superior a 2,000 productos con incumplimiento medido de RNF-07, búsqueda semántica por embeddings en vivo o filtrado colaborativo con cuentas de usuario). En ese escenario, las interfaces desacopladas `SearchEngine` (`composables/search/types.ts`) y `RecommendationStrategy` (`scripts/recommendations/types.ts`) actúan como único punto de reemplazo sin modificar los componentes Vue.

---

### Contribución

1. Lee [`docs/DEVELOPMENT_GUIDELINES.md`](docs/DEVELOPMENT_GUIDELINES.md) y [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md) antes de contribuir.
2. Crea una rama a partir de `develop`:
   ```bash
   git checkout -b feat/nombre-de-la-funcionalidad
   ```
3. Asegúrate de que todas las validaciones pasen localmente antes de abrir un PR:
   ```bash
   go test ./...                  # Tests del backend Go
   pnpm exec vue-tsc --noEmit     # Validación TypeScript
   pnpm run test:coverage         # Tests unitarios Vitest + cobertura
   pnpm run generate              # Validación de compilación SSG
   pnpm exec playwright test      # Tests E2E con Playwright
   ```
4. Abre un Pull Request contra `develop` usando [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md).
5. El pipeline de CI debe pasar antes de que cualquier PR pueda ser mergeado.
