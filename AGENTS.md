# Instrucciones Base para Agentes de Codificación IA — `lectorpobre` (Catálogo Web)

Este archivo define las reglas operativas obligatorias para cualquier agente IA (Hydrogen, Neon, etc.) que lea, diseñe, modifique o valide código en el repositorio del catálogo web de **Lector Pobre**. Sigue estrictamente el plan asignado por el planificador/usuario sin improvisar cambios fuera de alcance y deja siempre la auditoría final y el `git commit` al humano.

---

## 1. Contexto del Proyecto y Alcance Estricto

- **Dominio:** Plataforma web de catálogo para **Lector Pobre**, estudio independiente de arte y manualidades (llaveros de diseño propio, prints, stickers, pines y accesorios; **NO es una librería**).
- **Arquitectura Jamstack:**
  - **Frontend SSG:** Nuxt 3 + Vue 3.5 (`<script setup lang="ts">`) + TypeScript 5 + Tailwind CSS 3 + `lucide-vue-next` + Fuse.js (`composables/search/`).
  - **CMS / Contenido:** Sanity.io v3 (`sanity/schemaTypes/`, consultas GROQ tipadas, tipos generados en `types/sanity.ts`).
  - **Backend Serverless:** Go 1.22+ en Vercel Functions (`api/comment`, `api/rating`, `api/media`, `api/search`, `api/webhook/rebuild`) + paquetes compartidos en `pkg/` (`constants`, `handlers`, `media`, `middleware`, `sanity`).
  - **Build & CDN:** Recomendaciones TF-IDF precalculadas en build time (`scripts/recommendations/`), despliegue estático + serverless en Vercel CDN.
- **Separación de planos de confianza:**
  1. **Plano público:** Nuxt SSG + lecturas GROQ públicas con proyección mínima de campos y cero secretos.
  2. **Plano dinámico serverless:** Handlers Go en `api/` + `pkg/`; **único** punto autorizado para usar `SANITY_WRITE_TOKEN` y `SANITY_WEBHOOK_SECRET`.
  3. **Plano administrativo:** Sanity Studio en Release 1; Panel de Control en dominio independiente para Release 2. Los stubs (`api/auth/*`, `pages/admin/*`, `layouts/admin.vue`, `middleware/auth.ts`) están excluidos de despliegue en Release 1 (`.vercelignore`, `nuxt.config`) y **no deben activarse fuera de Release 2**.
- **Prohibiciones absolutas de alcance:**
  - Prohibido implementar pasarelas de pago online o checkout bancario (la compra es cotización/pedido por WhatsApp con `CartDrawer`).
  - Prohibido introducir bases de datos SQL o servidores permanentes fuera de la evolución condicional documentada en ERS §7.5.2 / RNF-08.
  - Prohibido escribir o mutar documentos en Sanity directamente desde el frontend Nuxt.
  - Prohibido usar emojis en la interfaz de usuario (**cero emojis en UI; usar únicamente iconos SVG de `lucide-vue-next`**).

---

## 2. Mapa de Documentación (Leer según la tarea)

| Si la tarea toca... | Documento fuente obligatorio |
|---|---|
| Requisitos funcionales, RNF y reglas de negocio | `docs/ERS_LectorPobre.md` (v1.5) |
| Arquitectura Jamstack, planos de confianza, API y seguridad | `docs/Arquitectura_Tecnica_Detallada_LectorPobre.md` (v2.3) |
| Esquemas Sanity NoSQL y variantes/subproductos | `docs/Explicacion_BaseDatos_NoSQL_Esquemas_LectorPobre.md` (v2.0) y `sanity/README.md` |
| Plan de pruebas, cobertura y matriz VyV | `docs/VyV_LectorPobre.md` (v1.5) |
| Estándares de código, Go/TS/Vue/Tailwind y contratos API | `docs/DEVELOPMENT_GUIDELINES.md` |
| Diseño visual Neo-Pop, Mobile-First, Dark Mode y UI/UX | `docs/contextoIADisenio.md` |
| Auditoría Lighthouse CI (Performance, Accessibility, Best Practices, SEO) | `.agents/skills/lighthouse-audit/SKILL.md`, `lighthouserc.cjs` y `.github/workflows/lighthouse.yml` |
| Implementación `v1.9.0`–`v1.9.2` (Variantes, Skeletons y Refactorización) | `docs/planImplementacion_v1.9.0_variantes.md`, `docs/planImplementacion_v1.9.1_skeletons.md`, `docs/planImplementacion_v1.9.2_refactor_paginas.md` |
| Implementación Release 2 (Panel de Control, Meta, CSV v2) | `docs/panelControlImplementacion.md` |
| Redacción de Pull Requests, limpieza de `develop` y activación de releases | `.agents/skills/pr-release-guide/SKILL.md` |
| Control de versiones, historial de cambios y notas de release | `CHANGELOG.md` y `.github/release.yml` |

---

## 3. Regla Inmutable de Idioma (`docs/DEVELOPMENT_GUIDELINES.md`)

- **100 % Inglés:** archivos, carpetas, paquetes Go, variables, funciones, métodos, componentes Vue (`PascalCase`), composables (`use*`), tipos/interfaces, constantes (`SCREAMING_SNAKE_CASE`), endpoints (`/api/comment`, `/api/rating`, `/api/media`, `/api/search`, `/api/webhook/rebuild`), campos de esquemas Sanity (respetando claves históricas existentes cuando sea necesario evitar rupturas), fábricas y helpers de tests.
- **100 % Español:** comentarios explicando el *por qué* (nunca el *qué*), bloques JSDoc/GoDoc (`@file`, `@description`, `@param`, `@returns`, `@throws`, `@satisfies RF-XX` / `// Satisfies: RF-XX`), textos visibles en UI, mensajes de error genéricos al cliente y descripciones de pruebas (`describe` / `it`).

---

## 4. Principios de Ingeniería y Estándares de Código

- **Diseño limpio obligatorio:** aplicar **DRY** (extraer lógica duplicada y extraer en componente Vue grupos de clases Tailwind repetidos en `>= 3` lugares), **alta cohesión y bajo acoplamiento**, **Principio de Responsabilidad Única (SRP)**, cláusulas de guarda (*guard clauses*, sin anidamiento `> 3` niveles), funciones cortas (`<= 20` líneas lógica pura, `<= 40` líneas orquestación) y cero *magic numbers*.
- **Backend Go (`api/`, `pkg/`):**
  - Estrictamente *stateless*: prohibido almacenar estado o datos de peticiones en variables globales mutables. Reutiliza `handlers.ExecuteMutation[T]` (`pkg/handlers/`) en nuevos endpoints de escritura.
  - Valida método HTTP (`405`), `Content-Type: application/json`, `http.MaxBytesReader` y `DisallowUnknownFields()` al inicio; propaga `r.Context()` y usa `http.Client` con `Timeout` explícito.
  - Respeta el menor privilegio (`SANITY_REVIEWS_TOKEN` / `NewPublicClient()` sin token para lectura pública / `REVIEW_ID_SECRET`), evita Log Injection CRLF (prefiere `log/slog` estructurado en código nuevo), envuelve errores con `%w` y responde al cliente con errores genéricos usando `pkg/constants/errorcodes.go` ↔ `types/api.ts`.
  - CORS restrictivo a `https://lectorpobre.com` (nunca `*`), rate limiting leyendo IP confiable, verificación HMAC en webhooks y consultas GROQ 100 % parametrizadas (`$params`).
- **Frontend TypeScript 5.8 / Vue 3.5 / Nuxt 3 / Tailwind 3:**
  - `strict: true`, prohibido `any` y `as any`; usar `unknown` + narrowing, `import type`, `as const` + tipos unión y `satisfies`.
  - Usa Vue 3.5 nativo (*Reactive Props Destructure* directo en `defineProps` sin variable intermedia, `defineModel`, `useTemplateRef`, `useId`, `shallowRef`/`markRaw`) y limpia timers/listeners en `onBeforeUnmount`.
  - `<script setup lang="ts">` solo para presentación y eventos; lógica/estado en `composables/`, SSR-safe (`import.meta.client` y `useState`), respetando sin romper las claves históricas en `types/sanity.ts`.
  - **Prohibido `v-html`**; usar `useSeoMeta` en páginas de producto y `ProtectedImage.vue` (`/api/media`) para imágenes de catálogo.
  - **UI/UX Mobile-First + WCAG 2.2 AA + Core Web Vitals:** diseña primero para `360×800 px` y escala progresivamente (`sm:`, `md:`, `lg:`). Priorizar bajo ruido visual, consistencia, objetivos táctiles `>= 44×44 px`, `2.4.11` (barras sticky sin tapar el foco), `aria-live`, focus trap y `env(safe-area-inset-*)` en drawers/sheets, `LCP < 2.5s`, `CLS < 0.1`, `INP < 200ms`, contraste `>= 4.5:1`, Dark Mode (`lp:theme`), `prefers-reduced-motion` y **cero emojis** (solo `lucide-vue-next`) (aplicar obligatoriamente la skill `ui-ux-quality` en `.agents/skills/ui-ux-quality/SKILL.md` en cualquier cambio de UI, y validar `lighthouse-audit` en `.agents/skills/lighthouse-audit/SKILL.md` antes de darlo por terminado).

---

## 5. Puertas de Calidad No Negociables (Quality Gates)

1. **0 issues en SonarQube Cloud:** 0 Bugs, 0 Vulnerabilidades, 0 Security Hotspots sin justificación, 0 Code Smells, complejidad cognitiva `<= 15`, regexes lineales anti-ReDoS (`S5852`) y HTML semántico válido (`S6819`). Respetar `sonar-project.properties` y `tsconfig.sonar.json`.
2. **Cobertura mínima `>= 90 %` en todo código nuevo o modificado:** tanto en Go (`coverage.out`) como en Frontend Vitest V8 (`coverage/lcov.info`), superando el piso histórico del 85 % para garantizar margen limpio en el Quality Gate sobre código nuevo.
3. **Duplicación `< 1 %` en código nuevo (CPD):** prohibido copiar y pegar bloques de lógica, validaciones o plantillas repetidas.
4. **Política Anti-Mocking en Secciones Críticas:** prohibido simular o mockear lógica crítica (validadores, cálculo de precios/variantes/stock, carrito/WhatsApp, búsqueda Fuse/TF-IDF, middleware CORS/HMAC/rate-limit, handlers Go, renderizado Vue) para inflar cobertura. Usa `httptest.NewRecorder` / `httptest.NewServer` en Go y componentes/composables reales en Vitest (`@vue/test-utils` + `happy-dom`); mockea únicamente fronteras externas de red/I/O inevitables.
5. **Seguridad y blindaje:** cero secretos/tokens en el bundle frontend ni en Git (validado por Gitleaks en CI), cero interpolación GROQ, cero `v-html`, cero fuga de trazas o errores internos al cliente.

---

## 6. Comandos de Verificación Obligatoria

En Windows PowerShell 5.1 separa comandos con `;` (nunca `&&`) y verifica `$LASTEXITCODE`; si `pnpm` global falla, antepón `npx pnpm`.

```bash
go test ./... -v -cover -coverprofile=coverage.out
go vet ./...
pnpm exec vue-tsc --noEmit
pnpm run test:coverage
pnpm run generate
```

- Si modificas `sanity/schemaTypes/**`, regenera y valida `types/sanity.ts` (`sanity schema extract` + `sanity typegen generate` en `sanity/`).
- Si modificas rutas o UI crítica y existe servidor/`BASE_URL` activo, ejecuta `pnpm exec playwright test` sobre las specs correspondientes.
- Si modificas frontend (`components/`, `pages/`, `layouts/`, `assets/css/`, `plugins/`, `public/`, `nuxt.config.ts`, `vercel.json`, `lighthouserc.cjs`), ejecuta obligatoriamente la verificación de `.agents/skills/lighthouse-audit/SKILL.md` antes de cerrar la tarea.

---

## 7. Política Obligatoria de Commits Manuales y Atómicos (PROHIBIDO COMMIT AUTOMÁTICO)

- **NUNCA ejecutes `git commit` ni `git push` automáticamente.**
- **Divide siempre el trabajo en múltiples commits atómicos por responsabilidad/capa** ordenados por dependencia (esquemas/tipos → backend Go → lógica/composables → UI → tests → docs/config; usa 1 solo commit únicamente si todo es un cambio pequeño cohesivo). Cada commit debe dejar el repositorio en estado coherente y compilable.
- **Control de versiones (`CHANGELOG.md`) y GitHub Release Notes (`.github/release.yml`):**
  - Ante cambios relevantes (nuevas funcionalidades, correcciones, seguridad, rendimiento o refactorizaciones mayores) o al preparar un release `develop` → `main`, actualiza `CHANGELOG.md` en español siguiendo **Keep a Changelog** y **SemVer** (incluyendo enlaces de comparación al pie del archivo).
  - Al preparar o auditar un PR (vía `.agents/skills/check-pr/SKILL.md` y `.agents/skills/pr-release-guide/SKILL.md`), recomienda siempre las **etiquetas (labels) de GitHub definidas en `.github/release.yml`**, usa `ignore-for-release` en PRs contenedores `develop` → `main` y entrega al usuario el recordatorio obligatorio post-merge (`git fetch origin; git checkout develop; git merge --ff-only origin/main; git push origin develop` y, si publica versión, `git tag -a vX.Y.Z` desde `main`).
  - En PRs de release `develop` → `main`, utiliza título en inglés `release(vX.Y.Z): <resumen>` y descripción en español siguiendo `.github/PULL_REQUEST_TEMPLATE.md`.
- Al finalizar cualquier tarea o al ejecutar `/check-pr`, entrega siempre al usuario:
  1. Un resumen claro de los archivos tocados y resultados reales obtenidos (`go test`, `go vet`, `vue-tsc`, cobertura `>= 90 %`, `pnpm run generate`).
  2. Las etiquetas sugeridas de `.github/release.yml` y la confirmación de si `CHANGELOG.md` requiere actualización.
  3. Todos los pares ordenados `git add <rutas>` + `git commit -m "..."` en **Conventional Commits** en español con trazabilidad al ERS (`[RF-XX]`) listos para auditar y ejecutar manualmente:

```bash
# Commit 1: <propósito breve>
git add <ruta-1> <ruta-2>
git commit -m "<tipo>(<scope>): <descripción clara en español> [RF-XX]"

# Commit 2: <propósito breve>
git add <ruta-3> <ruta-4>
git commit -m "<tipo>(<scope>): <descripción clara en español> [RF-YY]"
```

Tipos permitidos: `feat`, `fix`, `test`, `docs`, `refactor`, `chore`, `perf`, `style`, `ci`.
