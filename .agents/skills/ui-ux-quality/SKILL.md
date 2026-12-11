---
name: ui-ux-quality
description: >-
  Guía y auditoría especializada de diseño e implementación UI/UX Mobile-First para Lector Pobre
  (estándares Baymard/NN/g para catálogo, tarjetas, PDP y selectores de variantes, WAI-ARIA APG
  para radiogroup/dialog/bottom-sheet, WCAG 2.2 AA, Core Web Vitals LCP/CLS/INP, sistema visual
  Neo-Pop con 5 paletas, 3 variantes RF-16, Dark Mode y cero emojis). Usar siempre al diseñar,
  crear, modificar o auditar componentes Vue, páginas, layouts, modales o estilos Tailwind/CSS.
---

# Skill `ui-ux-quality` — Diseño e Implementación UI/UX Mobile-First (`lectorpobre`)

Aplica esta guía obligatoria al diseñar, crear, modificar o auditar componentes Vue (`components/`), páginas (`pages/`), layouts (`layouts/`) o estilos (`assets/css/global.css`, `tailwind.config.ts`).

---

## 1. Identidad Visual y Tokens del Repositorio (`docs/contextoIADisenio.md`)

- **Dominio:** estudio independiente de **arte y manualidades urbanas** (llaveros de diseño propio, prints, stickers, pines y accesorios; **NO es una librería**). Estilo *Neo-Pop Limpio con Carácter de Taller*.
- **Cero emojis de sistema:** terminantemente prohibido usar emojis Unicode en textos, badges, títulos o botones; usa exclusivamente iconos vectoriales de `lucide-vue-next` (y SVG oficiales para WhatsApp/Instagram/TikTok).
- **Tokens reales de diseño (`tailwind.config.ts` y `assets/css/global.css`) — nunca hardcodees hexadecimales de marca ni uses `:style` inline para tokens:**
  - **Paleta dinámica (`RF-15`, 5 paletas + `custom`):** `brand-primario`, `brand-secundario`, `brand-acento`, `brand-fondo`, `brand-texto` (`--color-brand-*`), más `whatsapp` (`#25D366` / `#1EBE5D`).
  - **Tipografía:** `font-display` (`Outfit`), `font-sans` (`Inter`), `font-mono` (`Space Grotesk` para precios, SKU y contadores).
  - **Dark Mode (`html.dark`):** respeta la jerarquía de elevación sin negros puros (`--surface-ground` `#0f1217`, `--surface-card` `#181e26`, `--surface-input` `#222a36`, `--surface-control` `#2d3746`, `--surface-overlay` `#374355`, `--border-subtle` `#2d3542`, `--border-prominent` `#475569`).
  - **Compatibilidad con variantes visuales (`RF-16`):** respeta `.variante-clasico`, `.variante-moderno` (default) y `.variante-minimalista`. Nunca uses `!important` ni rompas bordes, sombras o radios controlados por esas variantes.
  - **Imágenes de catálogo:** renderízalas siempre mediante `ProtectedImage.vue` (`/api/media`).

---

## 2. Pilares Mobile-First (`360×800 px` → Escalado Progresivo)

- **Tres pilares rectores:** poco ruido visual, consistencia visual/interacción y usabilidad real.
- **Mobile-First real:** diseña y valida primero en **`360×800 px`** (flujo vertical limpio, textos breves escaneables, `0` scroll horizontal) y escala progresivamente con `sm:`, `md:`, `lg:`, `xl:`.
- **Zona del pulgar:** ubica los CTAs principales en áreas cómodas de una mano y respeta `env(safe-area-inset-bottom)` en barras sticky y bottom sheets.
- **Intervención mínima:** conserva la estructura que ya funciona bien (header, buscador `Ctrl+K`, filtros actuales); realiza solo los cambios necesarios con coherencia visual absoluta.

---

## 3. Patrones E-Commerce Validados (Baymard Institute + Nielsen Norman Group)

### 3.1 Tarjetas de Catálogo (`ProductCard.vue` — grid móvil de 2 columnas)
- **Marco `aspect-square` (1:1)** con fondo neutro para resaltar acabados y herrajes; badges flotantes sobrios sin tapar el arte.
- **Jerarquía limpia (regla anti-saturación):** categoría → título (`line-clamp-2`) → micro-indicador sutil `"N opciones"` (solo si tiene variantes) → precio (`$XX.XX` o `Desde $XX.XX` si difieren) → **1 solo CTA claro** (`"Agregar al carrito"` en 1 toque en simples; `"Elegir opción"` hacia el modal global único en variantes).
- **Prohibido** incrustar selectores múltiples de variantes dentro de las cards del catálogo.

### 3.2 Ficha de Producto (`pages/product/[slug].vue`) y Selector de Variantes (`VariantSelector.vue`)
- **Opciones expuestas (Baymard):** prohibidos `<select>` nativos para variantes; muestra chips/botones táctiles (`min-h-[44px]`) agrupados por dimensión (`Tamaño`, `Acabado`, `Herraje`) con **etiqueta textual explícita** (nunca depender solo del color).
- **Matriz interdependiente dinámica:** al elegir una dimensión, recalcula disponibilidad en las demás al instante. Las variantes agotadas permanecen visibles pero atenuadas/tachadas con etiqueta `"Agotado"`, sin permitir añadir combinaciones inválidas ni agotadas al carrito.
- **Actualización cohesiva simultánea:** cambiar variante debe actualizar en el acto imagen (`coalesce(variante.imagen, producto.imagenPrincipal)` sin salto visual), precio exacto, `StockIndicator` en vivo, query URL `?variante=<key>` y resumen del CTA/barra sticky (evita *variant confusion* descrita por NN/g).
- **Jerarquía de conversión:** Buy Box y selector arriba; descripción extensa y `#tags` (máx. 6 visibles + botón expansible `"+N más"`) debajo del Buy Box. Barra sticky inferior exclusiva móvil (`< lg`) visible solo cuando el Buy Box sale del viewport (`IntersectionObserver`) y oculta si hay drawer/modal abierto.

---

## 4. Accesibilidad WAI-ARIA APG + WCAG 2.2 AA

- **Selector de Variantes (`radiogroup` APG):**
  - Contenedor con `role="radiogroup"` y `aria-labelledby` (ID estable generado con `useId()` de Vue 3.5).
  - Cada opción con `role="radio"`, `aria-checked`, icono `Check` en la activa; navegación con flechas (`ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown`) y *roving tabindex* para que `Tab` salte al siguiente control fuera del grupo.
- **Modales, Drawers y Bottom Sheets (`dialog` APG — `CartDrawer`, `MobileFilterSheet`, `VariantQuickSelectModal`):**
  - `role="dialog"`, `aria-modal="true"`, `aria-labelledby` (y `aria-describedby` cuando aplique).
  - Al abrir: mover foco al primer elemento interactivo interno y activar **focus trap** (`Tab` / `Shift+Tab`).
  - Al cerrar (`Escape`, botón cerrar o backdrop): restaurar foco exactamente al botón disparador original.
- **Criterios obligatorios WCAG 2.2 AA:**
  - **2.5.8 Target Size:** el mínimo normativo es `24×24 px`, pero el estándar táctil de Lector Pobre es **`>= 44×44 px`** (`min-h-[44px] min-w-[44px]`) con espaciado suficiente entre chips/variantes.
  - **2.5.7 Dragging Movements:** cualquier interacción de arrastre o *swipe* (galerías, bottom sheets) debe ofrecer alternativa de toque simple (botones Anterior/Siguiente o Cerrar).
  - **2.5.2 Pointer Cancellation:** activar acciones en `click`/`touchend` (nunca en `touchstart` irreversible).
  - **2.4.11 / 2.4.13 Focus Not Obscured & Appearance:** barras sticky/headers nunca deben tapar el elemento enfocado (`scroll-margin-top` / `scroll-margin-bottom`), con anillo `focus-visible` de alto contraste (`>= 4.5:1` texto normal; `>= 3:1` UI/texto grande).
  - **Feedback dinámico (`aria-live`):** cambios de precio/stock por variante, alertas de stock máximo y errores de formulario deben anunciarse con `aria-live="polite"` (`role="status"` / `role="alert"`).
  - **Estados multimodales:** comunicar siempre con texto + icono Lucide + color.

---

## 5. Microinteracciones y Core Web Vitals (`LCP < 2.5s`, `CLS < 0.1`, `INP < 200ms`)

- **LCP `< 2.5s`:** imagen principal *above-the-fold* (PDP/hero) con `fetchpriority="high"` y `loading="eager"`; tarjetas secundarias del catálogo con `loading="lazy"` y `decoding="async"`.
- **CLS `< 0.1`:** declara siempre `width`, `height` y `aspect-square`/`aspect-*` fijos en imágenes, placeholders, skeletons y bloques de precio/variantes.
- **INP `< 200ms`:** handlers livianos sin *layout thrashing*, `shallowRef`/`markRaw` en colecciones grandes, transiciones GPU-friendly (`transform`, `opacity` con curvas suaves como `cubic-bezier(0.32, 0.72, 0, 1)`) y limpieza obligatoria de `setTimeout`, listeners e `IntersectionObserver` en `onBeforeUnmount` / `onScopeDispose`.
- **Movimiento reducido:** respeta `@media (prefers-reduced-motion: reduce)` en toda animación y transición nueva.

---

## 6. Calidad de Código UI (Tailwind + Vue 3.5 + SonarQube)

- **Orden de clases Tailwind:** `Layout → Tamaño → Espaciado → Tipografía → Visual → Interacción → Responsivo → Estados`.
- **Anti-duplicación (`< 1 %` SonarQube):** extrae a componente Vue cualquier combinación de clases repetida en `>= 3` lugares.
- **HTML semántico nativo (`S6819` SonarQube):** usa `<button>`, `<nav>`, `<fieldset>`/`<legend>`, `<main>`, `<article>` en lugar de `<div>` clickables.
- **Vue 3.5 nativo:** *Reactive Props Destructure* directo en `defineProps<Props>()` sin variable intermedia, `defineModel()`, `useTemplateRef()`, `useId()`; **prohibido `v-html`**.

---

## 7. Checklist de Verificación UI/UX (Antes de Entregar)

1. **Responsive (`360×800 px` y `1280×800 px`):** `0` overflow horizontal, targets `>= 44×44 px`, jerarquía limpia y legible.
2. **Temas y variantes:** probado visualmente en Modo Claro, Modo Oscuro (`html.dark`) y compatible con las 3 variantes (`RF-16`).
3. **Teclado y lectores:** navegación completa con `Tab`, `Shift+Tab`, flechas en `radiogroup`, `Enter`/`Space` y `Escape` + retorno de foco sin controles ocultos bajo barras sticky.
4. **Tests y cobertura (`>= 90 %`):** aserciones sobre DOM real, `aria-live`/`aria-checked`/`aria-disabled`, limpieza tras `wrapper.unmount()` en Vitest y escenarios móviles/desktop en Playwright sin `waitForTimeout`.
5. **Verificación Lighthouse pre-entrega (`lighthouse-audit`):** valida siempre Core Web Vitals, atributos ARIA sin `role="img"`/`aria-label` en `<div>` o `<span>` (usa `.sr-only` + `aria-hidden="true"` en SVG o reserva `role="img"` para `<svg>`/`<img>`), contraste Light/Dark, consola limpia/CSP y salida SSG ejecutando `.agents/skills/lighthouse-audit/SKILL.md` antes de cerrar la tarea.
