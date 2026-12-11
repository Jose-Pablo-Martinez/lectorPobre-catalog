---
trigger: glob
description: "Reglas estrictas de SonarQube (0 issues, <1% duplicación), seguridad Go/Nuxt/Sanity, principios SOLID/DRY/SRP y estándares UI/UX Mobile-First de Lector Pobre."
globs: "api/**, pkg/**, components/**, composables/**, pages/**, layouts/**, plugins/**, server/**, sanity/**, scripts/**, types/**"
---

# Reglas Especializadas — Calidad SonarQube, Seguridad y UI/UX

Aplica estas reglas en cualquier creación, edición o refactorización de código productivo en `lectorpobre`.

## 1. SonarQube Cloud — 0 Issues y < 1 % Duplicación (CPD)
- **Alcance de análisis:** respeta `sonar-project.properties` (`sonar.sources`: `api,components,composables,layouts,pages,pkg,plugins,scripts/recommendations,app.vue`) y `tsconfig.sonar.json`.
- **Duplicación `< 1 %`:** nunca dupliques lógica de negocio, validadores o transformaciones en dos sitios; extrae helpers puros o composables. Si una combinación de clases Tailwind aparece en **3 o más** lugares, extráela a un componente Vue reutilizable (`components/`).
- **Complejidad cognitiva `<= 15` por función:** usa cláusulas de guarda y retorno temprano, evita anidamientos `> 3` niveles y mantén funciones pequeñas (`<= 20` líneas puras; `<= 40` líneas orquestación).
- **Prevención explícita de reglas frecuentes de SonarQube:**
  - `S5852` (ReDoS): prohibidos cuantificadores anidados o expresiones regulares con backtracking superlineal; prioriza operaciones simples de cadena (`strings`/`String.prototype`) o regexes lineales verificadas.
  - `S6819` y accesibilidad HTML: usa elementos semánticos nativos (`<button>`, `<nav>`, `<fieldset>`/`<legend>`, `<main>`) en lugar de `<div>` o `<span>` con `role` redundante o interactivo.
  - Cero variables, parámetros, tipos o imports sin usar; cero promesas sin manejar; cero `console.log` residuales en producción; cero supresiones (`NOSONAR`, `@ts-ignore`, `@ts-expect-error`, `eslint-disable`) sin justificación técnica documentada.
  - Usa `crypto.getRandomValues` o `crypto/rand` (nunca `Math.random()`) para generar identificadores o valores no predecibles.

## 2. Ingeniería de Software (Backend y Frontend)
- **DRY, Alta Cohesión, Bajo Acoplamiento y SRP:**
  - Los componentes Vue solo renderizan y emiten eventos; el estado reactivo, formateo de negocio y llamadas a API viven en `composables/`.
  - La validación de entrada, seguridad y escritura hacia Sanity viven exclusivamente en `api/` y `pkg/`.
- **Frontend Moderno (Vue 3.5 + Nuxt 3.13 + TypeScript 5.8):**
  - **Vue 3.5 nativo:** prefiere *Reactive Props Destructure* directamente en `defineProps<Props>()` con defaults nativos de JS (evita `withDefaults` en componentes nuevos; **nunca** asignes `defineProps()` a una variable intermedia antes de desestructurar porque rompe la reactividad), usa `defineModel<T>()` para `v-model` bidireccional, `useTemplateRef<HTMLElement>('key')` para refs DOM tipadas y `useId()` para pares `<label :for>` / `aria-describedby` deterministas entre SSR y cliente.
  - **Reactividad y limpieza de recursos:** usa `shallowRef` para listas grandes del catálogo o vectores de búsqueda/recomendación, `markRaw` para instancias externas pesadas (p. ej. `Fuse`) y limpia siempre `setTimeout`, `setInterval` o `addEventListener` dentro de `onBeforeUnmount` / `onScopeDispose`.
  - **SSR/SSG safety en Nuxt 3:** nunca accedas a `window`, `document` o `localStorage` fuera de `onMounted` o guardas `import.meta.client`; usa `useState` para estado compartido SSR-safe (nunca `ref` reactivo a nivel de módulo entre rutas prerenderizadas).
  - **TypeScript 5.8 estricto:** `strict: true`, cero `any` / `as any`, `unknown` + narrowing, `import type`, `as const` + tipos unión en lugar de `enum` de runtime y `satisfies` para validar mapas/configuraciones preservando inferencia literal.
  - **Compatibilidad de esquemas Sanity:** todo identificador **nuevo** va en inglés (`docs/DEVELOPMENT_GUIDELINES.md`), respetando sin romper las claves históricas existentes en `types/sanity.ts` (`nombre`, `precio`, `stock`, `imagenPrincipal`, `variantes`, etc.).
- **Backend Moderno (Go 1.22+ Serverless en Vercel):**
  - **Reutilización y arquitectura del repo:** reutiliza `handlers.ExecuteMutation[T]` (`pkg/handlers/`) en nuevos endpoints de escritura en lugar de duplicar el pipeline de CORS, método HTTP, rate limit, decodificación, validación y respuesta.
  - **Propagación de contexto y timeouts:** propaga siempre `r.Context()` a cualquier operación descendente o llamada de red (`http.NewRequestWithContext`) y usa siempre `http.Client` con `Timeout` explícito (nunca `http.DefaultClient` sin timeout); cierra y acota cuerpos HTTP (`defer resp.Body.Close()` tras comprobar `err == nil`, `io.LimitReader`).
  - **Idioma Go 1.22+:** prefiere `any` sobre `interface{}` en código nuevo, aprovecha stdlib moderna (`slices`, `maps`, `log/slog`, `crypto/hmac`) minimizando dependencias de terceros y audita dependencias con `govulncheck ./...` al modificar `go.mod`.
- **Contratos sincronizados (`docs/DEVELOPMENT_GUIDELINES.md` §8):**
  - Todo nuevo código de error en `pkg/constants/errorcodes.go` debe espejarse con el mismo string en `types/api.ts` (`ErrorCode`).
  - Todo cambio de payload o respuesta entre Go (`pkg/handlers/types.go`) y TypeScript (`types/api.ts`) debe actualizar ambos lados en el mismo cambio.
- **Idioma y trazabilidad:**
  - Identificadores, nombres de archivos, tipos, endpoints y símbolos en **inglés**.
  - Comentarios explicando el *por qué* y JSDoc/GoDoc con `@satisfies RF-XX` / `// Satisfies: RF-XX` en **español**.

## 3. Seguridad y Blindaje (OWASP + Jamstack)
- **Zero secretos en cliente ni en Git:** jamás exponer `SANITY_WRITE_TOKEN`, `SANITY_REVIEWS_TOKEN`, `REVIEW_ID_SECRET`, `SANITY_WEBHOOK_SECRET`, `SONAR_TOKEN` ni credenciales en `NUXT_PUBLIC_*`, componentes, composables o fixtures de tests.
- **Principio de menor privilegio en tokens (V-10 / V-01):** respeta la separación del repositorio: `SANITY_REVIEWS_TOKEN` (acotado a reseñas/calificaciones, con fallback a `SANITY_WRITE_TOKEN`), `sanity.NewPublicClient()` sin token para lecturas públicas (`/api/search`), y `REVIEW_ID_SECRET` para derivar IDs opacos vía HMAC; nunca uses tokens privilegiados en endpoints de solo lectura.
- **Consultas GROQ 100 % parametrizadas:** usa siempre `$params` tipados; prohibido concatenar o interpolar entrada del usuario dentro de strings GROQ. Proyecta únicamente los campos necesarios (evitar *over-fetching*).
- **Handlers y middleware Go (`api/`, `pkg/`):**
  - Restringe explícitamente el método HTTP (`POST`/`GET`, devolviendo `405 Method Not Allowed`) y exige `Content-Type: application/json` en mutaciones.
  - Limita el tamaño del cuerpo con `http.MaxBytesReader` y decodifica JSON con `DisallowUnknownFields()`.
  - Valida tipos, rangos y longitudes antes de ejecutar lógica de negocio o llamadas externas.
  - Configura CORS restrictivo a `https://lectorpobre.com` (nunca `*` en escritura).
  - Aplica rate limiting leyendo IP confiable (`X-Vercel-Forwarded-For`) y verifica firmas HMAC en tiempo constante (`hmac.Equal`) en `/api/webhook/rebuild`.
  - Mantén allowlist estricta de orígenes/URLs en `/api/media` (`pkg/media/`).
  - **Prevención de Log Injection (CRLF) y fuga de secretos:** nunca concatenes input crudo del usuario en `log.Printf`; en código nuevo prefiere `log/slog` con atributos clave-valor estructurados, redactando tokens, cookies, cabeceras `Authorization` y PII. Al cliente devuelve solo errores genéricos.
  - Cero variables globales mutables con datos de peticiones entre invocaciones serverless.
- **Frontend seguro:**
  - Prohibido `v-html`; renderiza texto de usuarios siempre con interpolación declarativa `{{ }}` y valida URLs dinámicas con `useSafeUrl`.
  - Usa `rel="noopener noreferrer"` en enlaces externos (`target="_blank"`).
  - En cualquier exportación CSV futura, neutraliza fórmulas prefijando `'` ante `=`, `+`, `-`, `@`, `\t`, `\r` (anti-*CSV Formula Injection*).

## 4. UI/UX Moderna (Mobile-First + WCAG 2.2 AA + Core Web Vitals)
> **Skills obligatorias de UI/UX y Lighthouse:** Antes de diseñar, crear, modificar o auditar cualquier componente Vue, página, modal, drawer, plugin o estilo Tailwind/CSS, carga y aplica `.agents/skills/ui-ux-quality/SKILL.md` (`ui-ux-quality`); y antes de dar por terminado el cambio, verifica obligatoriamente el checklist y build SSG definido en `.agents/skills/lighthouse-audit/SKILL.md` (`lighthouse-audit`).

- **Tres pilares:** poco ruido visual, consistencia y usabilidad real.
- **Filosofía Mobile-First:** diseña y maqueta primero para `360×800 px` (flujo vertical limpio, textos breves escaneables, controles en zona del pulgar con separación suficiente, sin saturar tarjetas de catálogo con exceso de metadatos o botones) y escala progresivamente con `sm:`, `md:`, `lg:`.
- **WCAG 2.2 AA (actualizado):**
  - *Target Size (2.5.8):* el mínimo normativo es `24×24 px`, pero el estándar táctil obligatorio de Lector Pobre es **`>= 44×44 px`** (`min-h-[44px] min-w-[44px]`) con holgura suficiente entre chips/selectores de variantes.
  - *Focus Not Obscured & Focus Appearance (2.4.11 / 2.4.13):* barras sticky móviles (`MobileFloatingFilterBar`, futura barra sticky CTA en PDP) jamás deben tapar un control enfocado por teclado; aplica `scroll-margin-top` / `scroll-margin-bottom` y anillos `focus-visible` de alto contraste (`>= 4.5:1`).
  - *Drawers y bottom sheets (`CartDrawer`, `MobileFilterSheet`):* atrapar foco (*focus trap*), cerrar con `Escape`, restaurar foco al disparador y respetar `env(safe-area-inset-bottom)`.
  - *Feedback dinámico accesible:* cambios de precio/stock por variante, límites de carrito y errores de formulario deben anunciarse con `aria-live="polite"` (o `role="status"` / `role="alert"`).
- **Core Web Vitals (`LCP < 2.5s`, `CLS < 0.1`, `INP < 200ms`):**
  - **LCP:** imagen principal *above-the-fold* (PDP o hero) con `fetchpriority="high"` y `loading="eager"`; tarjetas de catálogo con `loading="lazy"` y `decoding="async"`.
  - **CLS `< 0.1`:** declara siempre `width`, `height` y/o `aspect-square` / `aspect-*` fijos en imágenes, placeholders, skeletons y bloques dinámicos (precio, selector de variantes, recomendaciones).
  - **INP `< 200ms`:** evita trabajo sincrónico pesado o *layout thrashing* en eventos de clic/tap/scroll (filtros, búsqueda, selección de variante, apertura de drawer).
- **Consistencia visual (`docs/contextoIADisenio.md`):**
  - **Cero emojis en UI** (usa únicamente iconos SVG de `lucide-vue-next`).
  - Soporte completo para Light/Dark Mode (`dark:*` y tokens CSS de `plugins/palette.ts`).
  - Orden consistente de clases Tailwind (`Layout → Tamaño → Espaciado → Tipografía → Visual → Interacción → Responsivo → Estados`) y sin `style` inline para tokens de diseño.
  - Estados comunicados con texto + icono + color (nunca solo color), respeto a `prefers-reduced-motion` y uso de `ProtectedImage.vue` para imágenes de catálogo.
