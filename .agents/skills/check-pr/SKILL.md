---
name: check-pr
description: >-
  Ejecuta la auditoría integral pre-commit, pre-PR y pre-release de Lector Pobre (seguridad
  Git/secretos, Go test + vet, vue-tsc, Vitest con cobertura >= 90% en código nuevo, build SSG,
  auditoría SonarQube/<1% duplicación/UI-UX/testing sin mocks innecesarios, control de versiones
  en CHANGELOG.md, recomendación de etiquetas de PR según .github/release.yml y generación de
  comandos manuales divididos en commits atómicos en Conventional Commits). Usar al invocar
  /check-pr, antes de preparar un commit o Pull Request, o al preparar un release develop -> main.
---

# Skill `/check-pr` — Auditoría Integral Pre-Commit / Pre-PR (`lectorpobre`)

Ejecuta estos pasos en orden estricto sobre los cambios actuales del repositorio (`git status` / `git diff HEAD`). Si cualquier verificación crítica falla o la cobertura del código nuevo es inferior al 90 %, detente, reporta el archivo y línea exacta y corrige el problema antes de dar el visto bueno. **Nunca ejecutes `git commit` ni `git push` automáticamente.**

---

## Paso 1: Revisión de Seguridad, Privacidad Git y Secretos
1. Ejecuta `git status --short` y `git diff --cached --name-only`.
2. Confirma que **no** existan archivos ni datos prohibidos en el workspace o staging:
   - `.env`, `.env.local`, `.env.*` (excepto `.env.example` y `sanity/.env.development`).
   - Secretos, tokens o llaves hardcodeadas (`SANITY_WRITE_TOKEN`, `SANITY_WEBHOOK_SECRET`, `SONAR_TOKEN`, cadenas `sk...`).
   - Artefactos generados o temporales que no deben versionarse (`coverage/`, `coverage.out`, `.scannerwork/`, `.nuxt/`, `.output/`, `dist/`, `public/data/`, `product-vectors.json`).

---

## Paso 2: Validación Estática, Tests, Cobertura `>= 90 %` y Build SSG
Ejecuta los siguientes comandos en orden (en Windows PowerShell 5.1 separa con `;` y revisa `$LASTEXITCODE` tras cada comando; antepón `npx pnpm` si `pnpm` global no está disponible):

1. **Backend Go — tests unitarios y cobertura:**
   ```bash
   go test ./... -v -cover -coverprofile=coverage.out
   go tool cover -func=coverage.out
   ```
   Exige `100 %` de tests en verde y `>= 90 %` de cobertura en los archivos Go nuevos o modificados.
2. **Backend Go — análisis estático:**
   ```bash
   go vet ./...
   ```
3. **Frontend — chequeo estricto de tipos:**
   ```bash
   pnpm exec vue-tsc --noEmit
   ```
4. **Frontend — tests unitarios Vitest + reporte V8:**
   ```bash
   pnpm run test:coverage
   ```
   Revisa la tabla de cobertura por archivo y exige `>= 90 %` de cobertura en cada archivo nuevo o modificado.
5. **Esquemas Sanity (solo si se modificó `sanity/schemaTypes/**`):**
   Dentro de `sanity/`, ejecuta `pnpm exec sanity schema extract` y `pnpm exec sanity typegen generate` para confirmar que `types/sanity.ts` está sincronizado.
6. **Compilación SSG de producción:**
   ```bash
   pnpm run generate
   ```
7. **Playwright E2E (si hubo cambios de UI/rutas y hay servidor o `BASE_URL` activo):**
   Ejecuta `pnpm exec playwright test` (o el spec específico afectado). Si no hay servidor/`BASE_URL` activo en esta sesión, indícalo explícitamente como no ejecutado en el reporte.
8. **Auditoría Lighthouse (obligatoria ante cambios en frontend):**
   Si el diff toca `components/`, `pages/`, `layouts/`, `assets/css/`, `plugins/`, `public/`, `nuxt.config.ts`, `vercel.json` o `lighthouserc.cjs`, sigue `.agents/skills/lighthouse-audit/SKILL.md` (auditoría estática + HTML SSG en `.vercel/output/static/` + corrida local si hay Chrome/servidor disponible).

---

## Paso 3: Auditoría Rigurosa del Diff (`git diff HEAD`)
Inspecciona los cambios verificando cada puerta de calidad del proyecto:

1. **SonarQube (0 issues):** complejidad cognitiva `<= 15`, cero código muerto/imports sin usar, regexes lineales sin ReDoS (`S5852`), HTML semántico y ARIA válido (`S6819`), cero `Math.random()` en contextos sensibles y cero supresiones (`NOSONAR`, `@ts-ignore`) injustificadas.
2. **Duplicación `< 1 %`:** cero bloques lógicos copiados y cero combinaciones de clases Tailwind repetidas en `>= 3` sitios sin extraer a componente.
3. **Principios de diseño y estándares modernos (`docs/DEVELOPMENT_GUIDELINES.md`):** DRY, alta cohesión, bajo acoplamiento, SRP, cláusulas de guarda, funciones cortas, contratos sincronizados `pkg/constants/errorcodes.go` ↔ `types/api.ts`; uso correcto de Vue 3.5 (*Reactive Props Destructure* sin variable intermedia, `useId`/`useTemplateRef`/`defineModel` cuando aplique), limpieza de timers/listeners, SSR-safety (`import.meta.client`/`useState`), reutilización de `handlers.ExecuteMutation[T]` y propagación de `r.Context()` + `Timeout` explícito en Go.
4. **Regla de idioma:** 100 % inglés en archivos/identificadores/símbolos; 100 % español en comentarios del *por qué*, JSDoc/GoDoc (`@satisfies RF-XX` / `// Satisfies: RF-XX`), textos UI, errores y `describe`/`it`.
5. **Seguridad y blindaje:** cero secretos en bundle cliente, principio de menor privilegio en tokens (`SANITY_REVIEWS_TOKEN` / `NewPublicClient()`), GROQ 100 % parametrizado (`$params`), cero `v-html`, `405 Method Not Allowed` + validación `Content-Type`, CORS restrictivo, rate limit, HMAC, prevención de Log Injection CRLF (`log/slog` estructurado recomendado sin concatenar input crudo), errores genéricos al cliente y cero variables globales mutables en Go.
6. **Testing y VyV:** cero mocks injustificados en secciones críticas (`sanity.NewClientWithOptions` + `httptest.NewServer` en `pkg/sanity`), tests reales deterministas AAA + DAMP, verificación de `unmount()`/timers y atributos ARIA dinámicos, cubriendo camino feliz + borde + negativos/seguridad.
7. **UI/UX Mobile-First + WCAG 2.2 AA + Core Web Vitals (`docs/contextoIADisenio.md`):** diseño desde `360×800 px`, bajo ruido visual, consistencia, objetivos táctiles `>= 44×44 px`, `LCP` (`fetchpriority`/`loading`), `CLS < 0.1` (`width`/`height`/`aspect-*`), `INP < 200ms`, foco no tapado por barras sticky (`scroll-margin`), `aria-live` en estados dinámicos, `env(safe-area-inset-*)`, Dark Mode, `ProtectedImage` y **cero emojis en UI (solo `lucide-vue-next`)**. Validar contra el checklist completo de `.agents/skills/ui-ux-quality/SKILL.md` (`ui-ux-quality`) y `.agents/skills/lighthouse-audit/SKILL.md` (`lighthouse-audit`) siempre que el diff incluya cambios en `components/`, `pages/`, `layouts/`, `assets/css/`, `plugins/`, `public/`, `nuxt.config.ts` o `lighthouserc.cjs`.
8. **Control de versiones, `CHANGELOG.md` y `.github/release.yml`:**
   - Verifica si el diff introduce cambios visibles, correcciones, mejoras de seguridad/rendimiento o un release `develop` → `main` que deban registrarse en `CHANGELOG.md` (formato **Keep a Changelog** en español, **SemVer** y enlaces de comparación actualizados al pie del archivo).
   - Mapea los cambios a las etiquetas oficiales de `.github/release.yml` (`breaking-change`/`semver-major`, `security`, `enhancement`/`feat`/`feature`, `bug`/`fix`, `perf`/`performance`/`ui/ux`/`a11y`, `refactor`/`test`/`testing`, `documentation`/`docs`, `ci`/`chore`/`dependencies`, o `ignore-for-release`/`skip-changelog` si no debe figurar en las notas de release).
   - Si se trata de un PR de release `develop` → `main`, verifica que el título siga `release(vX.Y.Z): <resumen en inglés>` (Conventional Commits) y que la descripción cumpla `.github/PULL_REQUEST_TEMPLATE.md` en español.

---

## Paso 4: Reporte de Auditoría y Comandos Manuales de Commits Atómicos
**PROHIBIDO ejecutar `git commit` o `git push`.** Entrega al usuario exactamente:

1. **Tabla resumen de verificaciones** (comando/criterio, estado real observado y cobertura exacta de archivos nuevos/modificados).
2. **Checklist de `.github/PULL_REQUEST_TEMPLATE.md` prellenado** con lo validado en esta corrida.
3. **Etiquetas de GitHub (`.github/release.yml`), estado de `CHANGELOG.md` y Recordatorio Post-PR (`pr-release-guide`):** lista los labels exactos recomendados para el PR (`ignore-for-release` si es PR contenedor `develop` → `main`), confirma si `CHANGELOG.md` fue actualizado o propone la entrada correspondiente (y título `release(vX.Y.Z): ...`) e **incluye obligatoriamente** el bloque de `.agents/skills/pr-release-guide/SKILL.md` recordando sincronizar `develop` tras fusionar a `main` (`git fetch origin; git checkout develop; git merge --ff-only origin/main; git push origin develop`) y cómo disparar `.github/workflows/release.yml` con tag `vX.Y.Z` cuando aplique.
4. **Plan de commits atómicos y comandos listos para ejecución manual:**
   - Analiza todos los archivos de `git status --short` y **divide el trabajo en múltiples commits atómicos, lógicos y ordenados por dependencia** (nunca mezcles capas o propósitos distintos en un solo mega-commit).
   - Orden sugerido cuando aplique:
     1. Esquemas Sanity y tipos generados (`sanity/`, `types/`).
     2. Backend Go (`api/`, `pkg/`).
     3. Lógica frontend y utilidades (`composables/`, `server/`, `scripts/`).
     4. Componentes, layouts y páginas UI (`components/`, `pages/`, `layouts/`, `assets/`).
     5. Pruebas (`tests/`, `**/*_test.go`) si no van emparejadas con cada módulo.
     6. Documentación, versionado y configuración (`CHANGELOG.md`, `.github/`, `docs/`, `README.md`, `.agents/`, config).
   - Si todos los cambios pertenecen a una sola unidad pequeña y cohesiva, propón 1 solo commit (sin fragmentar artificialmente). Si un mismo archivo mezcla cambios independientes, indícalo y sugiere `git add -p <archivo>`. Cada commit debe dejar el árbol en estado coherente y compilable.
   - Entrega los comandos numerados y listos para copiar y ejecutar manualmente uno por uno:

```bash
# Commit 1: <propósito breve>
git add <ruta-1> <ruta-2>
git commit -m "<tipo>(<scope>): <descripción clara en español> [RF-XX]"

# Commit 2: <propósito breve>
git add <ruta-3> <ruta-4>
git commit -m "<tipo>(<scope>): <descripción clara en español> [RF-YY]"
```
