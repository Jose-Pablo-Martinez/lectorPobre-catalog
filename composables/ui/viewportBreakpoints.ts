/**
 * @file viewportBreakpoints.ts
 * @description Fuente única de constantes y utilidades SSR-safe para los umbrales de viewport
 * semánticos de Lector Pobre. Mantiene paridad con `theme.extend.screens` en `tailwind.config.ts`:
 * la experiencia de escritorio se activa exclusivamente en `>= 1024×540 px`, mientras que
 * móviles (vertical/horizontal) y tabletas (`< 1024 px`) permanecen en el flujo móvil.
 * @satisfies RNF-05
 */

export const DESKTOP_MIN_WIDTH_PX = 1024;
export const DESKTOP_MIN_HEIGHT_PX = 540;
export const SHORT_VIEWPORT_MAX_HEIGHT_PX = 500;

export const DESKTOP_MEDIA_QUERY = '(min-width: 1024px) and (min-height: 540px)';
export const SHORT_VIEWPORT_MEDIA_QUERY = '(max-height: 500px)';
export const DESKTOP_KEYBOARD_MEDIA_QUERY =
    '(min-width: 1024px) and (min-height: 540px) and (hover: hover) and (pointer: fine)';

/**
 * Determina si el viewport actual corresponde al modo escritorio completo (`>= 1024×540 px`).
 * Evalúa las dimensiones numéricas de `window` para mantener compatibilidad directa con SSR y
 * entornos de prueba como `happy-dom` donde `matchMedia` no sincroniza `innerWidth`/`innerHeight`.
 *
 * @returns `true` cuando ancho `>= 1024px` y alto `>= 540px`; `false` en SSR, móvil o tableta.
 * @satisfies RNF-05
 */
export function isDesktopViewport(): boolean {
    if (typeof window === 'undefined') {
        return false;
    }
    return (
        window.innerWidth >= DESKTOP_MIN_WIDTH_PX &&
        window.innerHeight >= DESKTOP_MIN_HEIGHT_PX
    );
}
