/**
 * @file focusTrap.ts
 * @description Utilidades compartidas de gestión de foco y focus-trap para modales y bottom sheets
 * conforme a WAI-ARIA APG (`dialog`).
 * @satisfies RF-02, RF-07, RNF-05
 */

export const FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])';

/**
 * Obtiene en orden DOM todos los elementos enfocables dentro de un contenedor modal.
 */
export function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
    if (!container) return [];
    return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
}

/**
 * Intercepta `Tab` y `Shift+Tab` para mantener el foco atrapado dentro del diálogo activo.
 */
export function handleFocusTrapTab(
    ev: KeyboardEvent,
    container: HTMLElement | null
): void {
    const focusables = getFocusableElements(container);
    if (focusables.length === 0) return;

    const first = focusables[0]!;
    const last = focusables.at(-1)!;
    const current = document.activeElement;

    if (ev.shiftKey && (current === first || !container?.contains(current))) {
        ev.preventDefault();
        last.focus();
        return;
    }

    if (!ev.shiftKey && current === last) {
        ev.preventDefault();
        first.focus();
    }
}
