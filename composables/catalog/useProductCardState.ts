/**
 * @file useProductCardState.ts
 * @description Composable compartido para tarjetas de catálogo (`ProductCard.vue` y
 * `FeaturedProductCard.vue`). Unifica resolución de imagen, rutas SPA de detalle,
 * precio dinámico, stock agregado con variantes, límites del carrito y metadatos
 * del CTA para eliminar duplicación sin alterar el comportamiento de cada tarjeta.
 * @satisfies RF-01, RF-03, RF-14, RF-17, RNF-05
 */

import { type Component, computed, markRaw, ref, watch } from 'vue';
import { Check, CircleAlert, ShoppingBag, SlidersHorizontal } from 'lucide-vue-next';
import {
    getActiveVariants,
    getProductPriceSummary,
    getProductTotalStock,
    hasProductVariants,
} from '~/composables/catalog/productVariants';
import { obtenerClasesBotonPedido, useCart } from '~/composables/useCart';
import { useCartFeedback } from '~/composables/useCartFeedback';
import { useSanityImage } from '~/composables/useSanityImage';
import { useVariantQuickSelect } from '~/composables/useVariantQuickSelect';
import type { Producto } from '~/types/sanity';

export type ProductCardCtaState =
    | 'agotado'
    | 'variantes'
    | 'limite'
    | 'agregado'
    | 'disponible';

export interface ProductCardCtaMeta {
    state: ProductCardCtaState;
    icon: Component | null;
    fullLabel: string;
    shortLabel: string;
}

export interface UseProductCardStateOptions {
    priceFallback: string;
    formatAddedAnnouncement: (producto: Producto) => string;
    formatLimitAnnouncement: (producto: Producto) => string;
    onAdded?: (producto: Producto) => void;
    onProductChange?: () => void;
}

const CTA_META_BY_STATE: Record<ProductCardCtaState, ProductCardCtaMeta> = {
    agotado: {
        state: 'agotado',
        icon: null,
        fullLabel: 'Agotado',
        shortLabel: 'Agotado',
    },
    variantes: {
        state: 'variantes',
        icon: markRaw(SlidersHorizontal),
        fullLabel: 'Elegir opción',
        shortLabel: 'Opciones',
    },
    limite: {
        state: 'limite',
        icon: markRaw(CircleAlert),
        fullLabel: 'Stock máximo en carrito',
        shortLabel: 'Máx.',
    },
    agregado: {
        state: 'agregado',
        icon: markRaw(Check),
        fullLabel: 'Agregado a mi carrito',
        shortLabel: 'Agregado',
    },
    disponible: {
        state: 'disponible',
        icon: markRaw(ShoppingBag),
        fullLabel: 'Agregar al carrito',
        shortLabel: 'Agregar',
    },
};

/**
 * Encapsula el estado reactivo, accesibilidad `aria-live` y acción de pedido de una
 * tarjeta de producto del catálogo.
 */
export function useProductCardState(
    getProducto: () => Producto,
    options: UseProductCardStateOptions
) {
    const { urlFor } = useSanityImage();
    const { addItem, getItemQuantity } = useCart();
    const { openQuickSelect } = useVariantQuickSelect();
    const {
        recentlyAdded: recienAgregado,
        stockLimitReached: limiteStock,
        triggerAdded,
        triggerStockLimit,
    } = useCartFeedback();

    const errorImagen = ref<boolean>(false);

    watch(
        () => getProducto()._id,
        () => {
            errorImagen.value = false;
            options.onProductChange?.();
        }
    );

    const imagenUrl = computed<string | null>(() => {
        const producto = getProducto();
        if (errorImagen.value || !producto.imagenPrincipal) {
            return null;
        }
        return urlFor(producto.imagenPrincipal, {
            width: 600,
            height: 600,
            preset: 'card',
        });
    });

    const detalleHref = computed<string>(() => {
        const producto = getProducto();
        const slug = producto.slug?.current ?? producto._id;
        return `/product/${slug}`;
    });

    const tieneVariantes = computed<boolean>(() => hasProductVariants(getProducto()));

    const opcionesActivas = computed<number>(() => getActiveVariants(getProducto()).length);

    const stockTotal = computed<number>(() => getProductTotalStock(getProducto()));

    const agotado = computed<boolean>(() => stockTotal.value <= 0);

    const limiteCarrito = computed<boolean>(() => {
        if (agotado.value || tieneVariantes.value) {
            return false;
        }
        return stockTotal.value - getItemQuantity(getProducto()._id) <= 0;
    });

    const mostrarLimite = computed<boolean>(
        () => limiteStock.value || (limiteCarrito.value && !recienAgregado.value)
    );

    const botonDeshabilitado = computed<boolean>(
        () => agotado.value || (limiteCarrito.value && !recienAgregado.value)
    );

    const precioFormateado = computed<string>(
        () => getProductPriceSummary(getProducto(), options.priceFallback).formatted
    );

    const clasesBoton = computed<string>(() =>
        obtenerClasesBotonPedido(
            agotado.value,
            recienAgregado.value,
            'hard-sm',
            mostrarLimite.value
        )
    );

    const ctaMeta = computed<ProductCardCtaMeta>(() => {
        if (agotado.value) return CTA_META_BY_STATE.agotado;
        if (tieneVariantes.value) return CTA_META_BY_STATE.variantes;
        if (mostrarLimite.value) return CTA_META_BY_STATE.limite;
        if (recienAgregado.value) return CTA_META_BY_STATE.agregado;
        return CTA_META_BY_STATE.disponible;
    });

    const estadoAnuncio = computed<string>(() => {
        const producto = getProducto();
        if (mostrarLimite.value) {
            return options.formatLimitAnnouncement(producto);
        }
        if (recienAgregado.value) {
            return options.formatAddedAnnouncement(producto);
        }
        return '';
    });

    const marcarErrorImagen = (): void => {
        errorImagen.value = true;
    };

    const manejarAgregar = (ev: MouseEvent): void => {
        if (agotado.value) return;

        const producto = getProducto();
        if (tieneVariantes.value) {
            openQuickSelect(producto, ev.currentTarget as HTMLElement | null);
            return;
        }

        const exito = addItem(producto, 1);
        if (exito) {
            options.onAdded?.(producto);
            triggerAdded(1200);
        } else {
            triggerStockLimit(2000);
        }
    };

    return {
        imagenUrl,
        detalleHref,
        opcionesActivas,
        stockTotal,
        agotado,
        botonDeshabilitado,
        precioFormateado,
        clasesBoton,
        ctaMeta,
        estadoAnuncio,
        marcarErrorImagen,
        manejarAgregar,
    };
}
