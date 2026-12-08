/**
 * @file useCartFeedback.ts
 * @description Composable reutilizable para administrar los estados temporales de
 * retroalimentación al agregar piezas al carrito (`recién agregado` / `stock máximo`)
 * limpiando automáticamente cualquier `setTimeout` activo en `onScopeDispose`.
 * @satisfies RF-14, RNF-05
 */

import { getCurrentScope, onScopeDispose, ref } from 'vue';

export function useCartFeedback() {
    const recentlyAdded = ref(false);
    const stockLimitReached = ref(false);
    let feedbackTimer: ReturnType<typeof setTimeout> | null = null;

    const clearTimer = (): void => {
        if (feedbackTimer !== null) {
            clearTimeout(feedbackTimer);
            feedbackTimer = null;
        }
    };

    const resetFeedback = (): void => {
        clearTimer();
        recentlyAdded.value = false;
        stockLimitReached.value = false;
    };

    const triggerAdded = (durationMs = 1200): void => {
        clearTimer();
        stockLimitReached.value = false;
        recentlyAdded.value = true;
        feedbackTimer = setTimeout(() => {
            recentlyAdded.value = false;
            feedbackTimer = null;
        }, durationMs);
    };

    const triggerStockLimit = (durationMs = 2000): void => {
        clearTimer();
        recentlyAdded.value = false;
        stockLimitReached.value = true;
        feedbackTimer = setTimeout(() => {
            stockLimitReached.value = false;
            feedbackTimer = null;
        }, durationMs);
    };

    if (getCurrentScope()) {
        onScopeDispose(clearTimer);
    }

    return {
        recentlyAdded,
        stockLimitReached,
        triggerAdded,
        triggerStockLimit,
        resetFeedback,
    };
}
