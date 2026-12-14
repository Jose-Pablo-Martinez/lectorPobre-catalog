/**
 * @file asyncOverlay.ts
 * @description Helper DRY para cargar de forma diferida overlays/drawers secundarios cerrados
 * inicialmente, reduciendo el JS crítico de entrada sin perder feedback en redes 3G.
 * @satisfies RNF-02, RNF-05
 */

import { type AsyncComponentLoader, type Component, defineAsyncComponent } from 'vue';
import AsyncOverlayFallback from '~/components/AsyncOverlayFallback.vue';

const ASYNC_OVERLAY_FALLBACK_DELAY_MS = 120;

/**
 * Envuelve `defineAsyncComponent` con un indicador ligero accesible compartido (`AsyncOverlayFallback`).
 */
export function defineAsyncOverlay<T extends Component>(loader: AsyncComponentLoader<T>) {
    return defineAsyncComponent({
        loader,
        loadingComponent: AsyncOverlayFallback,
        delay: ASYNC_OVERLAY_FALLBACK_DELAY_MS,
    });
}
