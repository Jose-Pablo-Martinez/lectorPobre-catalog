---
name: lighthouse-audit
description: >-
  Audita y verifica métricas, accesibilidad, SEO, mejores prácticas y build SSG de Lighthouse
  (configuración en lighthouserc.cjs y .github/workflows/lighthouse.yml) antes de dar por
  terminado cualquier cambio en el frontend de Lector Pobre (components/, pages/, layouts/,
  assets/css/, plugins/, public/, nuxt.config.ts, vercel.json, lighthouserc.cjs). Usar
  obligatoriamente al finalizar cambios de frontend o al revisar un PR con impacto visual/rendimiento.
---

# Skill `lighthouse-audit` — Verificación Lighthouse Pre-Entrega (`lectorpobre`)

Ejecuta esta verificación **antes de dar por terminado cualquier cambio** que toque `components/`, `pages/`, `layouts/`, `assets/css/`, `plugins/`, `public/`, `nuxt.config.ts`, `vercel.json` o `lighthouserc.cjs`.

---

## 1. Umbrales y Configuración Oficial del Repositorio

De acuerdo con `lighthouserc.cjs` y `.github/workflows/lighthouse.yml` (`@lhci/cli@0.17.0`, `numberOfRuns: 3`):

- **Rutas auditadas automáticamente en CI:** `/` y la primera ruta `/product/<slug>` resuelta desde `/sitemap.xml`.
- **Aserciones bloqueantes en CI:**
  - `Performance >= 0.90` (`error`)
  - `Accessibility >= 0.90` (`error`, objetivo práctico `1.00`)
  - `Best Practices >= 0.85` (`warn`, objetivo `0` errores en consola/CSP)
  - `SEO`: en Producción (`main`, `LHCI_IS_PRODUCTION=true`, auditado sobre el alias público `https://lectorpobre.vercel.app`) exige **`>= 0.90` (`error`)**; en Previews (`develop`/PRs) Vercel inyecta `X-Robots-Tag: noindex`, por lo que desactiva `is-crawlable` y valida individualmente como `error` las auditorías SEO de código (`document-title`, `meta-description`, `http-status-code`, `link-text`, `crawlable-anchors`, `robots-txt`, más `canonical: warn`).
- **Bypass de Vercel Deployment Protection:** si un Preview requiere autenticación, se gestiona únicamente vía cookie con `scripts/lhci-vercel-bypass.cjs` + `settings.disableStorageReset: true`. **Nunca** agregues `extraHeaders` globales (filtran headers a terceros como Google Fonts o Sanity y provocan errores CORS) ni pongas tokens/secretos en URLs.

---

## 2. Paso 1 — Auditoría Estática Obligatoria (Diff + Código Fuente)

Revisa todo archivo nuevo o modificado contra estos cuatro bloques:

### 2.1. Performance (`LCP < 2.5s`, `CLS < 0.1`, `INP < 200ms`)

- **Imágenes y formatos de nueva generación:** sirve imágenes locales de UI en WebP/AVIF dimensionadas al tamaño real máximo de pantalla (`<picture>` con `<source type="image/webp">` + fallback `.png`, ej. `public/logo.webp`), manteniendo `public/logo.png` para OpenGraph/Twitter si aplica. Para productos de Sanity usa `ProtectedImage.vue`.
- **Estabilidad visual (`CLS = 0`) y prioridad LCP:** declara `width`, `height` y `aspect-*` en imágenes, placeholders y skeletons; usa `fetchpriority="high"` y `loading="eager"` solo en elementos _above-the-fold_ (logo/imagen principal PDP) y `loading="lazy"` + `decoding="async"` debajo del pliegue.
- **Recursos no bloqueantes:** toda hoja de estilos externa (como Google Fonts en `nuxt.config.ts`) debe cargarse de forma no bloqueante (`rel="preload" as="style"` + `media="print" onload="this.media='all'"` + respaldo `<noscript>`).
- **Cero refetches redundantes en hidratación SSG:** si el HTML prerenderizado ya hidrata el estado (ej. `#lector-pobre-palette` en `plugins/palette.ts` o clase `variante-*` en `plugins/variant.ts`), no dispares peticiones de red en segundo plano hacia Sanity ni reintentos al cargar la página.
- **Tamaño de bundle JS:** evita importar librerías pesadas de forma síncrona cuando no se necesiten en la carga inicial.

### 2.2. Accessibility (`WCAG 2.2 AA`, objetivo `1.00`)

- **Prohibited ARIA attributes y SonarQube `S6819`:** nunca coloques `aria-label`, `aria-labelledby` ni `role="img"` sobre `<div>` o `<span>` genéricos (Lighthouse prohíbe ARIA en `generic`, y SonarQube `S6819` prohíbe `role="img"` en contenedores no gráficos). Para resúmenes de estrellas u objetos visuales en HTML usa `<span class="sr-only">...</span>` junto a iconos `aria-hidden="true"` (ej. `StarRating.vue`, `CommentItemCard.vue`, `ProductCard.vue`), o reserva `role="img"` exclusivamente para `<svg>`/`<img>` nativos.
- **Contraste de color (`>= 4.5:1` texto normal; `>= 3:1` UI/texto grande):** verifica en Light Mode y Dark Mode (`html.dark`). Respeta los tokens accesibles (como `--color-brand-secundario: #0073a8`, `dark:text-sky-400` en textos secundarios sobre `bg-slate-900` y `text-zinc-600` sobre `bg-zinc-50`).
- **Objetivos táctiles y navegación:** controles interactivos `>= 44×44 px` (`min-h-[44px]`), jerarquía secuencial de encabezados (`<h1>` → `<h2>` → `<h3>`), HTML semántico nativo (`S6819`) y foco visible sin quedar oculto tras barras sticky.

### 2.3. Best Practices y Consola Limpia

- **CSP estricta (`vercel.json`):** verifica que todo `<script>`, `<style>`, fuente o endpoint `connect-src` esté cubierto por `Content-Security-Policy` de `vercel.json` para no generar violaciones en consola.
- **Cero errores en consola o red:** no introduzcas peticiones fallidas al arrancar, `404` de assets ni advertencias de hidratación Vue/Nuxt.

### 2.4. SEO

- Valida `public/robots.txt`, enlaces de navegación con `<NuxtLink>`/`<a>` (nunca `<div>` con `@click`), etiquetas `useSeoMeta` + `canonical` + JSON-LD en páginas de producto y rutas en `server/utils/sitemap.ts`.

---

## 3. Paso 2 — Validación sobre Build SSG y Corrida Local de Lighthouse

1. **Genera y revisa el HTML SSG real (obligatorio):**
   ```powershell
   pnpm run generate
   ```
   Inspecciona el HTML generado en `.vercel/output/static/` (al menos `.vercel/output/static/index.html` y una ruta `.vercel/output/static/product/*/index.html` si aplica) para confirmar:
   - `<picture>` / `<source srcset="/logo.webp"` o `loading` / `fetchpriority` correctos.
   - `<link rel="preload" as="style"` + `media="print"` + `<noscript>` para fuentes externas.
   - `role="img"` en contenedores gráficos con `aria-label` y tokens accesibles aplicados.
2. **Corrida local de Lighthouse (cuando haya Chrome/Chromium disponible en el entorno):**
   En Windows PowerShell 5.1 (sin `&&`):
   - Sirve `.vercel/output/static` en un puerto local libre (por ejemplo con `npx serve .vercel/output/static -l 4173` en segundo plano) y audita la ruta principal y una ruta `/product/<slug>` contra `@lhci/cli@0.17.0` o `npx lighthouse`:
     ```powershell
     npx lighthouse http://127.0.0.1:4173/ --only-categories=performance,accessibility,best-practices,seo --chrome-flags="--headless=new --no-sandbox" --output=json --output-path=./.lighthouse-local.json
     ```
     _(Elimina `.lighthouse-local.json` tras leer los puntajes; nunca lo dejes en Git)._
   - Si no es posible levantar el servidor local o no hay Chrome headless usable en la sesión, **nunca inventes puntajes**: reporta explícitamente `"Lighthouse local no ejecutado en esta sesión"` junto con los resultados verificados de la auditoría estática + HTML generado en `.vercel/output/static/`, indicando que `.github/workflows/lighthouse.yml` auditará el despliegue Preview al abrir el PR.

---

## 4. Paso 3 — Reporte Obligatorio antes de Cerrar la Tarea

Incluye en tu respuesta final un bloque breve de verificación Lighthouse cubriendo las 4 categorías:

- **Performance:** estado observado (optimizaciones de assets/fuentes/SSG y puntaje local si se ejecutó).
- **Accessibility:** verificación de `role` ARIA en `<div>`/`<span>`, contraste Light/Dark y foco.
- **Best Practices:** consola limpia/CSP y ausencia de `extraHeaders` o secretos expuestos.
- **SEO:** metadatos, `robots.txt` y consideraciones Preview vs Producción.
