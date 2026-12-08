---
trigger: glob
description: "Reglas de testing, VyV, cobertura mínima >= 90% en código nuevo y prohibición de mocks innecesarios en secciones críticas (Go + Vitest + Playwright)."
globs: "tests/**, **/*_test.go, **/*.test.ts, **/*.spec.ts, api/**, pkg/**, composables/**, components/**, server/**, scripts/recommendations/**"
---

# Reglas Especializadas — Testing, VyV y Cobertura >= 90 %

Aplica estas reglas siempre que escribas, actualices o audites pruebas unitarias, de integración o E2E en `lectorpobre`.

## 1. Umbral Estricto de Cobertura (`>= 90 %` en Código Nuevo/Modificado)
- Todo archivo nuevo o modificado incluido en el cálculo de cobertura (`api/`, `pkg/`, `components/`, `composables/`, `plugins/`, `server/`, `scripts/recommendations/`) debe alcanzar **>= 90 % de cobertura de sentencias y ramas** sobre el código nuevo.
- Verifica siempre los reportes reales después de editar:
  - Backend Go: `go test ./... -v -cover -coverprofile=coverage.out` y `go tool cover -func=coverage.out`.
  - Frontend Vitest: `pnpm run test:coverage` (reporte V8 en consola y `coverage/lcov.info`).

## 2. Política Anti-Mocking en Secciones Críticas (*Real Code First*)
- **PROHIBIDO** mockear o simular lógica crítica para inflar cobertura o simplificar tests:
  - Validadores de entrada, normalizadores, códigos de error y contratos.
  - Cálculos de precios, variantes/subproductos, disponibilidad de stock, carrito y generación de enlaces WhatsApp.
  - Motor de búsqueda difusa (`Fuse.js`) y recomendaciones TF-IDF.
  - Middleware Go (CORS, rate limit, HMAC, proxy `/api/media`), handlers completos y renderizado real de componentes Vue.
- **Pruebas Go (`testing` + `testify`):**
  - Prueba handlers y middlewares reales con `httptest.NewRequest` y `httptest.NewRecorder`.
  - Para probar `pkg/sanity` (`Client`, serialización JSON, cabeceras `Authorization`, parámetros GROQ `$params` y respuestas HTTP `>= 400`), usa siempre **`sanity.NewClientWithOptions(..., baseURL)` + `httptest.NewServer`** ejecutando el flujo HTTP real.
  - En tests unitarios de handlers (`api/*`), el único doble permitido en la frontera externa de Sanity es la interfaz `sanity.Writer` / `sanity.Searcher` (vía `SetSanityWriter` o equivalente); **nunca** mockees `handlers.ExecuteMutation`, validadores, CORS, rate limit, HMAC, `BuildReviewDocumentID` ni lógica de negocio.
  - Nomenclatura: `TestNombreFuncion_Escenario_ResultadoEsperado` con GoDoc `// Satisfies: RF-XX`.
- **Pruebas Frontend (`Vitest` + `@vue/test-utils` + `happy-dom`):**
  - Ejecuta composables reales y monta componentes reales con `mount` (preferido frente a `shallowMount` en flujos críticos), validando DOM renderizado, accesibilidad (`aria-live`, `aria-disabled`, `aria-pressed`/`aria-checked`, roles, manejo de foco y tecla `Escape` en drawers/sheets/selectores de variantes), eventos emitidos y **limpieza de timers/listeners al desmontar (`wrapper.unmount()`)** — nunca detalles privados ni clases CSS frágiles.
  - Mockea/intercepta **únicamente** fronteras externas inevitables (red HTTP externa con `msw` o stub puntual de red/Sanity, almacenamiento o APIs de navegador ausentes en `happy-dom`). Documenta brevemente en español el motivo si algún stub de frontera es necesario.
- **Integración y E2E (`docs/VyV_LectorPobre.md`):**
  - Tests de integración contra Sanity staging van en `*.integration.test.ts` (`pnpm run test:integration`); paridad de tipos Sanity en `IT-SANITY-01` (`sanity typegen`).
  - Tests E2E en `tests/e2e/*.spec.ts` (Playwright): usar locators accesibles (`getByRole`, `getByLabel`, `data-testid`), cubrir viewport móvil (`360×800 px`) y escritorio (`1280×800 px`), con **cero `waitForTimeout`**.

## 3. Estándares de Diseño y Mantenibilidad en Pruebas
- **Estructura AAA + DAMP:** *Arrange / Act / Assert* claros y legibles sin ocultar el escenario bajo abstracciones opacas. Descripciones `describe`/`it` en **español**; fábricas y helpers tipados en **inglés**.
- **Aislamiento y determinismo:** limpia estado compartido (`localStorage`, `useState`, timers falsos, rate limiters) en `beforeEach`/`afterEach` para evitar acoplamiento entre casos.
- **Cobertura mínima por funcionalidad crítica:**
  1. **Camino feliz** trazado a `RF-XX` / `RNF-XX`.
  2. **Casos de borde y límites** (cadenas vacías, longitudes mínima/máxima exactas, stock `0`, producto simple vs con variantes agotadas/inactivas, parámetros malformados o ausentes).
  3. **Casos negativos y seguridad** (intentos XSS, campos JSON desconocidos, payloads que exceden `MaxBytesReader`, origen CORS no permitido, firma HMAC inválida, rate limit excedido, error o timeout de red).
- **Trazabilidad VyV:** incluye `@satisfies RF-XX` / `RNF-XX` e identificador de prueba (`UT-*`, `IT-*`, `ST-*`) cuando corresponda.
