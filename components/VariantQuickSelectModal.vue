<!--
  @file VariantQuickSelectModal.vue
  @description Modal rápido global único (Bottom Sheet en móvil, modal centrado en desktop)
  montado en `layouts/default.vue` para elegir opciones de productos con variantes desde el
  catálogo sin duplicar nodos `<dialog>` por tarjeta. Implementa focus trap y retorno de foco.
  @satisfies RF-01, RF-02, RF-03, RF-14, RF-15, RNF-05
-->
<script setup lang="ts">
import {
    computed,
    nextTick,
    onBeforeUnmount,
    onMounted,
    ref,
    useId,
    useTemplateRef,
    watch,
} from 'vue';
import {
    ArrowRight,
    CircleAlert,
    Image as ImageIcon,
    ShoppingBag,
    X,
} from 'lucide-vue-next';
import ProtectedImage from '~/components/ProtectedImage.vue';
import QuantityStepper from '~/components/QuantityStepper.vue';
import StockIndicator from '~/components/StockIndicator.vue';
import VariantSelector from '~/components/VariantSelector.vue';
import {
    findBestInitialVariant,
    getActiveVariants,
    getVariantStock,
    resolveVariantImage,
} from '~/composables/catalog/productVariants';
import { obtenerClasesBotonPedido, useCart } from '~/composables/useCart';
import { useCartFeedback } from '~/composables/useCartFeedback';
import { useSanityImage } from '~/composables/useSanityImage';
import { useStock } from '~/composables/useStock';
import { useVariantQuickSelect } from '~/composables/useVariantQuickSelect';
import { formatearPrecioMXN } from '~/composables/useWhatsApp';
import type { ProductoVariante } from '~/types/sanity';

const FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])';

const titleId = useId();
const panelRef = useTemplateRef<HTMLElement>('panelRef');

const { activeProduct, isOpen, closeQuickSelect } = useVariantQuickSelect();
const { addItem, openCart, getItemQuantity } = useCart();
const { urlFor } = useSanityImage();
const { stockPorVariante, cargando: cargandoStock, consultarStock } = useStock(
    '',
    { autoFetch: false }
);
const { stockLimitReached, triggerStockLimit, resetFeedback } = useCartFeedback();

const selectedKey = ref('');
const quantity = ref(1);
const errorImagen = ref(false);

const activeVariants = computed<ProductoVariante[]>(() =>
    getActiveVariants(activeProduct.value)
);

const activeVariant = computed<ProductoVariante | null>(
    () =>
        activeVariants.value.find((v) => v._key === selectedKey.value) ??
        activeVariants.value[0] ??
        null
);

const activeVariantStock = computed<number>(() =>
    getVariantStock(activeVariant.value, stockPorVariante.value)
);

const isOutOfStock = computed<boolean>(
    () => !activeVariant.value || activeVariantStock.value <= 0
);

const inCartQuantity = computed<number>(() => {
    if (!activeProduct.value || !activeVariant.value) return 0;
    return getItemQuantity(activeProduct.value._id, activeVariant.value._key);
});

const remainingStock = computed<number>(() =>
    Math.max(0, activeVariantStock.value - inCartQuantity.value)
);

const isCartMaxReached = computed<boolean>(
    () => !isOutOfStock.value && remainingStock.value <= 0
);

const showCartLimitState = computed<boolean>(
    () => stockLimitReached.value || isCartMaxReached.value
);

const isAddButtonDisabled = computed<boolean>(
    () => isOutOfStock.value || isCartMaxReached.value
);

const activePriceFormatted = computed<string>(() =>
    formatearPrecioMXN(activeVariant.value?.precio, 'Cotizar')
);

const previewImageUrl = computed<string | null>(() => {
    if (errorImagen.value || !activeProduct.value) return null;
    const resolved = resolveVariantImage(activeProduct.value, activeVariant.value);
    if (!resolved) return null;
    return urlFor(resolved, { width: 160, height: 160, preset: 'thumb' });
});

const detailHref = computed<string>(() => {
    if (!activeProduct.value) return '/';
    const slug = activeProduct.value.slug?.current ?? activeProduct.value._id;
    const base = `/product/${slug}`;
    return activeVariant.value
        ? `${base}?variante=${encodeURIComponent(activeVariant.value._key)}`
        : base;
});

const addButtonClasses = computed<string>(() =>
    obtenerClasesBotonPedido(
        isOutOfStock.value,
        false,
        'hard-sm',
        showCartLimitState.value
    )
);

const getFocusableElements = (container: HTMLElement | null): HTMLElement[] => {
    if (!container) return [];
    return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
};

const handleFocusTrapTab = (
    ev: KeyboardEvent,
    container: HTMLElement | null
): void => {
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
};

const handleKeydown = (ev: KeyboardEvent): void => {
    if (!isOpen.value || !activeProduct.value) return;
    if (ev.key === 'Escape') {
        ev.preventDefault();
        closeQuickSelect();
        return;
    }
    if (ev.key === 'Tab') {
        handleFocusTrapTab(ev, panelRef.value);
    }
};

watch(
    [isOpen, activeProduct],
    ([open, prod]) => {
        if (!open || !prod) return;
        const best = findBestInitialVariant(prod);
        selectedKey.value = best?._key ?? '';
        quantity.value = 1;
        errorImagen.value = false;
        resetFeedback();
        if (prod._id) {
            void consultarStock(prod._id);
        }
        void nextTick(() => {
            const focusables = getFocusableElements(panelRef.value);
            focusables[0]?.focus();
        });
    },
    { immediate: true }
);

watch([selectedKey, remainingStock], ([, maxAvailable]) => {
    errorImagen.value = false;
    resetFeedback();
    if (maxAvailable > 0 && quantity.value > maxAvailable) {
        quantity.value = maxAvailable;
    } else if (quantity.value < 1) {
        quantity.value = 1;
    }
});

const handleAddToCart = (): void => {
    if (!activeProduct.value || !activeVariant.value || isOutOfStock.value) {
        return;
    }
    if (isCartMaxReached.value || quantity.value > remainingStock.value) {
        triggerStockLimit();
        return;
    }
    const added = addItem(activeProduct.value, quantity.value, {
        ...activeVariant.value,
        stock: activeVariantStock.value,
    });
    if (added) {
        closeQuickSelect({ restoreFocus: false });
        openCart();
        return;
    }
    triggerStockLimit();
};

const handleNavigateToDetail = (): void => {
    closeQuickSelect({ restoreFocus: false });
};

onMounted(() => {
    if (typeof globalThis.addEventListener === 'function') {
        globalThis.addEventListener('keydown', handleKeydown);
    }
});

onBeforeUnmount(() => {
    if (typeof globalThis.removeEventListener === 'function') {
        globalThis.removeEventListener('keydown', handleKeydown);
    }
});
</script>

<template>
    <Transition name="lp-modal">
        <dialog
            v-if="isOpen && activeProduct"
            open
            aria-modal="true"
            :aria-labelledby="titleId"
            class="fixed inset-0 z-50 flex items-end md:items-center justify-center w-full h-full max-w-none max-h-none m-0 p-0 md:p-4 bg-transparent border-0"
            data-testid="variant-quick-select-modal"
        >
            <button
                type="button"
                tabindex="-1"
                aria-label="Cerrar selector de opciones"
                class="lp-overlay-backdrop fixed inset-0 bg-zinc-900/50 backdrop-blur-[1px] cursor-default"
                data-testid="quick-select-backdrop"
                @click="closeQuickSelect()"
            ></button>

            <div
                ref="panelRef"
                class="lp-modal-panel relative z-10 w-full max-h-[88vh] md:max-w-md bg-white dark:bg-slate-900 text-brand-texto dark:text-slate-100 rounded-t-2xl md:rounded-2xl border-t-2 border-x-2 md:border-2 border-brand-texto dark:border-slate-600 shadow-2xl flex flex-col overflow-hidden transition-colors"
                data-testid="quick-select-panel"
            >
            <!-- Cabecera con miniatura sincronizada, título, precio y stock en vivo -->
            <header class="flex items-start gap-3 px-4 pt-3 pb-3.5 border-b border-zinc-200 dark:border-slate-800 shrink-0">
                <div class="w-16 h-16 shrink-0 aspect-square bg-zinc-50 dark:bg-slate-800 rounded-xl border border-zinc-200 dark:border-slate-700 flex items-center justify-center overflow-hidden">
                    <ProtectedImage
                        v-if="previewImageUrl"
                        :src="previewImageUrl"
                        :alt="activeProduct.nombre"
                        :width="64"
                        :height="64"
                        img-test-id="quick-select-image"
                        @error="errorImagen = true"
                    />
                    <ImageIcon
                        v-else
                        class="w-6 h-6 text-zinc-400 dark:text-slate-500"
                        aria-hidden="true"
                    />
                </div>

                <div class="flex-1 min-w-0 space-y-1">
                    <h2
                        :id="titleId"
                        class="font-display font-extrabold text-base text-brand-texto dark:text-slate-100 leading-snug line-clamp-2"
                        data-testid="quick-select-title"
                    >
                        {{ activeProduct.nombre }}
                    </h2>

                    <div class="flex flex-wrap items-center gap-2">
                        <span
                            class="font-mono font-extrabold text-base text-brand-primario"
                            data-testid="quick-select-price"
                        >
                            {{ activePriceFormatted }}
                        </span>
                        <StockIndicator
                            :stock="activeVariantStock"
                            :cargando="cargandoStock"
                        />
                    </div>
                </div>

                <button
                    type="button"
                    class="min-h-[44px] min-w-[44px] shrink-0 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-zinc-100 dark:hover:bg-slate-800 transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                    aria-label="Cerrar selector de opciones"
                    data-testid="quick-select-close"
                    @click="closeQuickSelect()"
                >
                    <X class="w-5 h-5" aria-hidden="true" />
                </button>
            </header>

            <!-- Cuerpo desplazable: Selector de variantes y cantidad -->
            <div class="flex-1 overflow-y-auto px-4 py-4 space-y-4">
                <VariantSelector
                    v-model="selectedKey"
                    :variantes="activeProduct.variantes ?? []"
                    :stock-por-variante="stockPorVariante"
                    :compact="true"
                />

                <QuantityStepper
                    v-if="!isOutOfStock && !isCartMaxReached"
                    v-model="quantity"
                    :max="remainingStock"
                    test-id-prefix="quick-select"
                />

                <p
                    v-if="!isOutOfStock && inCartQuantity > 0 && remainingStock > 0"
                    class="font-sans text-xs font-medium text-zinc-600 dark:text-slate-300"
                    data-testid="quick-select-cart-remaining"
                >
                    Ya tienes {{ inCartQuantity }} en tu carrito (puedes agregar hasta {{ remainingStock }} más).
                </p>

                <output
                    v-if="showCartLimitState"
                    aria-live="polite"
                    class="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300"
                    data-testid="quick-select-limit-msg"
                >
                    <CircleAlert class="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Ya alcanzaste el stock máximo disponible en tu carrito.</span>
                </output>
            </div>

            <!-- Pie fijo en zona del pulgar -->
            <footer class="px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-zinc-50 dark:bg-slate-950/90 border-t border-zinc-200 dark:border-slate-800 space-y-2 shrink-0">
                <button
                    type="button"
                    :disabled="isAddButtonDisabled"
                    :aria-disabled="isAddButtonDisabled"
                    :class="[
                        'min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 px-4 text-sm font-bold font-display transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer touch-manipulation',
                        addButtonClasses,
                    ]"
                    data-testid="quick-select-add"
                    @click="handleAddToCart"
                >
                    <template v-if="isOutOfStock">
                        <span>Agotado</span>
                    </template>
                    <template v-else-if="showCartLimitState">
                        <CircleAlert class="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Stock máximo en carrito</span>
                    </template>
                    <template v-else>
                        <ShoppingBag class="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Agregar al carrito</span>
                    </template>
                </button>

                <a
                    :href="detailHref"
                    class="min-h-[44px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2 px-4 text-xs font-display font-bold text-brand-secundario dark:text-sky-300 hover:bg-brand-secundario/10 dark:hover:bg-sky-950/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                    data-testid="quick-select-detail-link"
                    @click="handleNavigateToDetail"
                >
                    <span>Ver ficha completa</span>
                    <ArrowRight class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
            </footer>
        </div>
        </dialog>
    </Transition>
</template>
