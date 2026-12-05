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
- **Contratos sincronizados (`docs/DEVELOPMENT_GUIDELINES.md` §8):**
  - Todo nuevo código de error en `pkg/constants/errorcodes.go` debe espejarse con el mismo string en `types/api.ts` (`ErrorCode`).
  - Todo cambio de payload o respuesta entre Go (`pkg/handlers/types.go`) y TypeScript (`types/api.ts`) debe actualizar ambos lados en el mismo cambio.
- **Idioma y trazabilidad:**
  - Identificadores, nombres de archivos, tipos, endpoints y símbolos en **inglés**.
  - Comentarios explicando el *por qué* y JSDoc/GoDoc con `@satisfies RF-XX` / `// Satisfies: RF-XX` en **español**.

## 3. Seguridad y Blindaje (OWASP + Jamstack)
- **Zero secretos en cliente ni en Git:** jamás exponer `SANITY_WRITE_TOKEN`, `SANITY_WEBHOOK_SECRET`, `SONAR_TOKEN` ni credenciales en `NUXT_PUBLIC_*`, componentes, composables o fixtures de tests.
- **Consultas GROQ 100 % parametrizadas:** usa siempre `$params` tipados; prohibido concatenar o interpolar entrada del usuario dentro de strings GROQ. Proyecta únicamente los campos necesarios (evitar *over-fetching*).
- **Handlers y middleware Go (`api/`, `pkg/`):**
  - Limita el tamaño del cuerpo con `http.MaxBytesReader` y decodifica JSON con `DisallowUnknownFields()`.
  - Valida tipos, rangos y longitudes antes de ejecutar lógica de negocio o llamadas externas.
  - Configura CORS restrictivo a `https://lectorpobre.com` (nunca `*` en escritura).
  - Aplica rate limiting leyendo IP confiable (`X-Vercel-Forwarded-For`) y verifica firmas HMAC en tiempo constante (`hmac.Equal`) en `/api/webhook/rebuild`.
  - Mantén allowlist estricta de orígenes/URLs en `/api/media` (`pkg/media/`).
  - Retorna errores genéricos al cliente; registra detalle técnico únicamente en `log.Printf`.
  - Cero variables globales mutables con datos de peticiones entre invocaciones serverless.
- **Frontend seguro:**
  - Prohibido `v-html`; renderiza texto de usuarios siempre con interpolación declarativa `{{ }}` y valida URLs dinámicas con `useSafeUrl`.
  - Usa `rel="noopener noreferrer"` en enlaces externos (`target="_blank"`).
  - En cualquier exportación CSV futura, neutraliza fórmulas prefijando `'` ante `=`, `+`, `-`, `@`, `\t`, `\r` (anti-*CSV Formula Injection*).

## 4. UI/UX Moderna (Mobile-First + Neo-Pop Lector Pobre)
- **Tres pilares:** poco ruido visual, consistencia y usabilidad real.
- **Filosofía Mobile-First:** diseña y maqueta primero para `360×800 px` (flujo vertical limpio, textos breves escaneables, objetivos táctiles `>= 44×44 px` al alcance del pulgar, sin saturar tarjetas de catálogo con exceso de metadatos o botones) y escala progresivamente con `sm:`, `md:`, `lg:`.
- **Consistencia visual (`docs/contextoIADisenio.md`):**
  - **Cero emojis en UI** (usa únicamente iconos SVG de `lucide-vue-next`).
  - Soporte completo para Light/Dark Mode (`dark:*` y tokens CSS de `plugins/palette.ts`).
  - Orden consistente de clases Tailwind (`Layout → Tamaño → Espaciado → Tipografía → Visual → Interacción → Responsivo → Estados`) y sin `style` inline para tokens de diseño.
  - Accesibilidad WCAG 2.1 AA: contraste `>= 4.5:1`, anillo `focus-visible`, estados comunicados con texto + icono + color, respeto a `prefers-reduced-motion`, y uso de `ProtectedImage.vue` para imágenes de producto.
