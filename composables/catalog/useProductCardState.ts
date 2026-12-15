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
import {
    type ResponsiveImageAttrs,
    type ResponsiveImageVariant,
    useSanityImage,
} from '~/composables/useSanityImage';
import { useVariantQuickSelect } from '~/composables/useVariantQuickSelect';
import type { Producto } from '~/types/sanity';

const ADDED_FEEDBACK_MS = 1200;
const STOCK_LIMIT_FEEDBACK_MS = 2000;

export type ProductCardCtaState =
    | 'out_of_stock'
    | 'variants'
    | 'limit'
    | 'added'
    | 'available';

export interface ProductCardCtaMeta {
    state: ProductCardCtaState;
    icon: Component | null;
    fullLabel: string;
    shortLabel: string;
}

export interface UseProductCardStateOptions {
    priceFallback: string;
    formatAddedAnnouncement: (product: Producto) => string;
    formatLimitAnnouncement: (product: Producto) => string;
    imageVariant?: Extract<ResponsiveImageVariant, 'card' | 'featured'>;
    onAdded?: (product: Producto) => void;
    onProductChange?: () => void;
}

const CTA_META_BY_STATE: Record<ProductCardCtaState, ProductCardCtaMeta> = {
    out_of_stock: {
        state: 'out_of_stock',
        icon: null,
        fullLabel: 'Agotado',
        shortLabel: 'Agotado',
    },
    variants: {
        state: 'variants',
        icon: markRaw(SlidersHorizontal),
        fullLabel: 'Elegir opción',
        shortLabel: 'Opciones',
    },
    limit: {
        state: 'limit',
        icon: markRaw(CircleAlert),
        fullLabel: 'Stock máximo en carrito',
        shortLabel: 'Máx.',
    },
    added: {
        state: 'added',
        icon: markRaw(Check),
        fullLabel: 'Agregado a mi carrito',
        shortLabel: 'Agregado',
    },
    available: {
        state: 'available',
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
    getProduct: () => Producto,
    options: UseProductCardStateOptions
) {
    const { responsiveFor } = useSanityImage();
    const imageVariant = options.imageVariant ?? 'card';
    const { addItem, getItemQuantity } = useCart();
    const { openQuickSelect } = useVariantQuickSelect();
    const {
        recentlyAdded,
        stockLimitReached,
        triggerAdded,
        triggerStockLimit,
    } = useCartFeedback();

    const hasImageError = ref<boolean>(false);

    watch(
        () => getProduct()._id,
        () => {
            hasImageError.value = false;
            options.onProductChange?.();
        }
    );

    const responsiveImage = computed<ResponsiveImageAttrs | null>(() => {
        const product = getProduct();
        if (hasImageError.value || !product.imagenPrincipal) {
            return null;
        }
        return responsiveFor(product.imagenPrincipal, imageVariant);
    });

    const imageUrl = computed<string | null>(() => responsiveImage.value?.src ?? null);
    const imageSrcset = computed<string | undefined>(() => responsiveImage.value?.srcset);
    const imageSizes = computed<string | undefined>(() => responsiveImage.value?.sizes);

    const detailHref = computed<string>(() => {
        const product = getProduct();
        const slug = product.slug?.current ?? product._id;
        return `/product/${slug}`;
    });

    const hasVariants = computed<boolean>(() => hasProductVariants(getProduct()));

    const activeOptionsCount = computed<number>(() => getActiveVariants(getProduct()).length);

    const totalStock = computed<number>(() => getProductTotalStock(getProduct()));

    const isOutOfStock = computed<boolean>(() => totalStock.value <= 0);

    const isCartLimitReached = computed<boolean>(() => {
        if (isOutOfStock.value || hasVariants.value) {
            return false;
        }
        return totalStock.value - getItemQuantity(getProduct()._id) <= 0;
    });

    const showLimitFeedback = computed<boolean>(
        () => stockLimitReached.value || (isCartLimitReached.value && !recentlyAdded.value)
    );

    const isButtonDisabled = computed<boolean>(
        () => isOutOfStock.value || (isCartLimitReached.value && !recentlyAdded.value)
    );

    const formattedPrice = computed<string>(
        () => getProductPriceSummary(getProduct(), options.priceFallback).formatted
    );

    const buttonClasses = computed<string>(() =>
        obtenerClasesBotonPedido(
            isOutOfStock.value,
            recentlyAdded.value,
            'hard-sm',
            showLimitFeedback.value
        )
    );

    const ctaMeta = computed<ProductCardCtaMeta>(() => {
        if (isOutOfStock.value) return CTA_META_BY_STATE.out_of_stock;
        if (hasVariants.value) return CTA_META_BY_STATE.variants;
        if (showLimitFeedback.value) return CTA_META_BY_STATE.limit;
        if (recentlyAdded.value) return CTA_META_BY_STATE.added;
        return CTA_META_BY_STATE.available;
    });

    const announcementText = computed<string>(() => {
        const product = getProduct();
        if (showLimitFeedback.value) {
            return options.formatLimitAnnouncement(product);
        }
        if (recentlyAdded.value) {
            return options.formatAddedAnnouncement(product);
        }
        return '';
    });

    const markImageError = (): void => {
        hasImageError.value = true;
    };

    const handleAdd = (event: MouseEvent): void => {
        if (isOutOfStock.value) return;

        const product = getProduct();
        if (hasVariants.value) {
            openQuickSelect(product, event.currentTarget as HTMLElement | null);
            return;
        }

        const added = addItem(product, 1);
        if (added) {
            options.onAdded?.(product);
            triggerAdded(ADDED_FEEDBACK_MS);
        } else {
            triggerStockLimit(STOCK_LIMIT_FEEDBACK_MS);
        }
    };

    return {
        imageUrl,
        imageSrcset,
        imageSizes,
        detailHref,
        activeOptionsCount,
        totalStock,
        isOutOfStock,
        isButtonDisabled,
        formattedPrice,
        buttonClasses,
        ctaMeta,
        announcementText,
        markImageError,
        handleAdd,
    };
}
