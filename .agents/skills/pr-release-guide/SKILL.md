---
name: pr-release-guide
description: >-
  Guía obligatoria para redactar Pull Requests hacia develop o main y preparar releases
  en lectorPobre-catalog (título en inglés Conventional Commits, plantilla en español, labels
  de .github/release.yml, actualización de CHANGELOG.md y recordatorio paso a paso para
  sincronizar develop con --ff-only y publicar el tag vX.Y.Z que dispara release.yml).
  Activar SIEMPRE que el usuario pida generar, preparar o revisar un Pull Request o release.
---

# Skill `pr-release-guide` — Formato de Pull Requests, Limpieza de `develop` y Activación de Releases (`lectorpobre`)

Aplica esta skill **cada vez** que el usuario te solicite redactar, preparar, dar formato o revisar un Pull Request (hacia `develop` o `develop` → `main`) o lanzar una versión.

---

## 1. Reglas de Formato del Pull Request

1. **Título (100 % en inglés, Conventional Commits):**
   - **Feature / fix / refactor / docs / ci hacia `develop`:**
     - `feat(catalog): add progressive loading skeletons`
     - `ci(lighthouse): configure dynamic lighthouserc and status checks`
   - **PR de release `develop` → `main`:**
     - `release(vX.Y.Z): <resumen corto en inglés>` (ej. `release(v1.9.4): improve dark mode contrast and filters`).
2. **Descripción (100 % en español):**
   - Completa todos los apartados de `.github/PULL_REQUEST_TEMPLATE.md` con trazabilidad real (`RF-XX` / `RNF-XX`) y verificando que `go test`, `go vet`, `vue-tsc`, `test:coverage` (`>= 90 %` nuevo) y `pnpm run generate` estén reflejados con honestidad.
3. **Etiquetas (Labels) de `.github/release.yml`:**
   - **PRs hacia `develop`:** sugiere la etiqueta exacta según la categoría (`feat`, `fix`, `security`, `perf`, `ui/ux`, `a11y`, `refactor`, `test`, `docs`, `ci`, `chore`, `dependencies`, `breaking-change`).
   - **PR contenedor `develop` → `main`:** recuerda agregar **`ignore-for-release`** (y `ci`/`docs` si aplica) para que el PR administrativo de consolidación no salga duplicado debajo de *"Otros Cambios"* al autogenerar notas.
4. **Control de versión (`CHANGELOG.md`):**
   - Si el PR hacia `main` publica una nueva versión (`vX.Y.Z`), verifica que `CHANGELOG.md` incluya `## [X.Y.Z] - YYYY-MM-DD` (Keep a Changelog en español + SemVer + enlaces de comparación al pie).
   - Si el PR solo integra cambios de `ci`/`docs`/infraestructura sin nueva versión pública, aclara que no requiere versión nueva ni tag.

---

## 2. Recordatorio Obligatorio al Final de Cada Respuesta de PR

**SIEMPRE** que entregues un Pull Request al usuario, incluye al final esta sección explícita para recordarle el flujo completo sin ensuciar el historial ni olvidar activar el release:

### Checklist post-merge obligatorio

1. **Método de merge por rama:**
   - Hacia `develop`: usar **Squash and merge**.
   - Hacia `main`: usar **Create a merge commit** (nunca squash en `main`). *(Vercel despliega Producción automáticamente tras este merge).*
2. **Mantener limpia la rama `develop` inmediatamente después del merge a `main`** *(evita que `develop` quede "commits behind `main`" y previene PRs inversos `main` → `develop`)*:
   ```powershell
   git fetch origin; git checkout develop; git merge --ff-only origin/main; git push origin develop
   ```
3. **Activar `.github/workflows/release.yml` automáticamente (solo cuando el merge a `main` publique una versión `vX.Y.Z`):**
   - Recuerda que el merge a `main` **no** crea un GitHub Release por sí solo; el workflow **Release Catalog** se activa al crear y subir el **tag semántico** desde `main`:
     ```powershell
     git checkout main; git pull origin main
     git tag -a vX.Y.Z -m "Release vX.Y.Z"
     git push origin vX.Y.Z
     ```
   - Al ejecutarse, `.github/workflows/release.yml` validará que el tag pertenezca a `main`, extraerá la descripción de `CHANGELOG.md`, la combinará con las notas categorizadas de `.github/release.yml` y publicará automáticamente el GitHub Release en ~15 segundos.
