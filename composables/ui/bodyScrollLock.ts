/**
 * @file bodyScrollLock.ts
 * @description Gestor centralizado de bloqueo de scroll del documento con conteo de referencias
 * por token. Evita condiciones de carrera cuando múltiples capas modales o bottom sheets se
 * superponen o encadenan transiciones (p. ej., selector rápido de variantes hacia el carrito),
 * compensa el ancho de la barra de scroll en escritorio y restaura los estilos originales al
 * liberar el último bloqueo activo.
 * @satisfies RF-04, RF-15, RF-17, RNF-05
 */

const activeLocks = new Set<symbol>();

let previousBodyOverflow = '';
let previousHtmlOverflow = '';
let previousBodyPaddingRight = '';
let appliedPaddingCompensation = false;

const isBrowserDocumentAvailable = (): boolean =>
    typeof document !== 'undefined' &&
    Boolean(document.body) &&
    Boolean(document.documentElement);

const getScrollbarWidth = (): number => {
    if (typeof window === 'undefined' || !isBrowserDocumentAvailable()) {
        return 0;
    }
    return Math.max(0, window.innerWidth - document.documentElement.clientWidth);
};

const applyLockStyles = (): void => {
    if (!isBrowserDocumentAvailable()) return;

    previousBodyOverflow = document.body.style.overflow;
    previousHtmlOverflow = document.documentElement.style.overflow;
    previousBodyPaddingRight = document.body.style.paddingRight;
    appliedPaddingCompensation = false;

    const scrollbarWidth = getScrollbarWidth();
    if (scrollbarWidth > 0) {
        document.body.style.paddingRight = previousBodyPaddingRight
            ? `calc(${previousBodyPaddingRight} + ${scrollbarWidth}px)`
            : `${scrollbarWidth}px`;
        appliedPaddingCompensation = true;
    }

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
};

const restoreLockStyles = (): void => {
    if (!isBrowserDocumentAvailable()) return;

    document.documentElement.style.overflow = previousHtmlOverflow;
    document.body.style.overflow = previousBodyOverflow;

    if (appliedPaddingCompensation) {
        document.body.style.paddingRight = previousBodyPaddingRight;
    }

    previousBodyOverflow = '';
    previousHtmlOverflow = '';
    previousBodyPaddingRight = '';
    appliedPaddingCompensation = false;
};

/**
 * Adquiere un bloqueo de scroll identificado por un token único y devuelve una función
 * idempotente para liberarlo.
 * @returns Función de liberación idempotente asociada al token creado.
 */
export function acquireBodyScrollLock(): () => void {
    if (!isBrowserDocumentAvailable()) {
        return () => {};
    }

    const token = Symbol('body-scroll-lock');
    if (activeLocks.size === 0) {
        applyLockStyles();
    }
    activeLocks.add(token);

    return () => {
        if (!activeLocks.delete(token)) return;
        if (activeLocks.size === 0) {
            restoreLockStyles();
        }
    };
}

/**
 * Devuelve el número de bloqueos activos actualmente en el documento.
 * @returns Cantidad de tokens de bloqueo vigentes.
 */
export function getActiveBodyScrollLocks(): number {
    return activeLocks.size;
}

/**
 * Libera todos los bloqueos activos y restaura el estado previo del documento
 * (uso previsto para aislamiento entre pruebas unitarias).
 */
export function resetBodyScrollLocks(): void {
    if (activeLocks.size === 0) return;
    activeLocks.clear();
    restoreLockStyles();
}
