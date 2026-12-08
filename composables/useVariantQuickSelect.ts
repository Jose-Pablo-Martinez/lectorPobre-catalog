/**
 * @file useVariantQuickSelect.ts
 * @description Estado singleton SSR-safe para el modal rápido global único de selección
 * de variantes (`VariantQuickSelectModal.vue`). Gestiona apertura, cierre y retorno de foco
 * accesible al elemento disparador original (WCAG 2.2 AA).
 * @satisfies RF-01, RF-02, RNF-05
 */

import { nextTick, ref, shallowRef, type Ref } from 'vue';
import type { Producto } from '~/types/sanity';

const fallbackProduct = shallowRef<Producto | null>(null);
const fallbackOpen = ref(false);
let triggerElement: HTMLElement | null = null;

function getQuickSelectProductState(): Ref<Producto | null> {
    try {
        if (typeof useState === 'function') {
            return useState<Producto | null>('lp-quick-select-product', () => null);
        }
    } catch {
        // Fallback seguro fuera del contexto de Nuxt (pruebas unitarias Vitest)
    }
    return fallbackProduct;
}

function getQuickSelectOpenState(): Ref<boolean> {
    try {
        if (typeof useState === 'function') {
            return useState<boolean>('lp-quick-select-open', () => false);
        }
    } catch {
        // Fallback seguro fuera del contexto de Nuxt (pruebas unitarias Vitest)
    }
    return fallbackOpen;
}

export interface CloseQuickSelectOptions {
    /** Si es false (ej. al abrir CartDrawer tras agregar), omite restaurar el foco al disparador. */
    restoreFocus?: boolean;
}

/**
 * Controla el modal rápido global de variantes desde cualquier tarjeta del catálogo.
 */
export function useVariantQuickSelect() {
    const activeProduct = getQuickSelectProductState();
    const isOpen = getQuickSelectOpenState();

    const openQuickSelect = (
        producto: Producto,
        triggerEl?: HTMLElement | null
    ): void => {
        if (typeof document !== 'undefined') {
            const activeEl =
                document.activeElement instanceof HTMLElement
                    ? document.activeElement
                    : null;
            triggerElement = triggerEl ?? activeEl;
        }
        activeProduct.value = producto;
        isOpen.value = true;
    };

    const closeQuickSelect = (options: CloseQuickSelectOptions = {}): void => {
        const shouldRestore = options.restoreFocus !== false;
        const target = triggerElement;
        triggerElement = null;
        isOpen.value = false;
        activeProduct.value = null;

        if (shouldRestore && target?.isConnected) {
            void nextTick(() => {
                if (target.isConnected) {
                    target.focus();
                }
            });
        }
    };

    return {
        activeProduct,
        isOpen,
        openQuickSelect,
        closeQuickSelect,
    };
}
