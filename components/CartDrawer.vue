<!--
  @file CartDrawer.vue
  @description Organismo de Lista de Pedido (carrito de cotización estilo Steam sin pasarela de pago).
  Se presenta como panel lateral slide-over en escritorio y bottom-sheet en móvil, permitiendo
  ajustar cantidades, revisar el total estimado y enviar el desglose directo a WhatsApp.
  Compatible con Dark Mode (RF-15, RNF-05).
  @satisfies RF-14, RF-15, RF-17, RNF-05
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
    Image as ImageIcon,
    Minus,
    Plus,
    ShoppingBag,
    Trash2,
} from 'lucide-vue-next';
import BottomSheetDialog from '~/components/BottomSheetDialog.vue';
import CloseButton from '~/components/CloseButton.vue';
import ProtectedImage from '~/components/ProtectedImage.vue';
import TermsNoticeLink from '~/components/TermsNoticeLink.vue';
import WhatsAppButton from '~/components/WhatsAppButton.vue';
import { useCart, type CartItem } from '~/composables/useCart';
import { useSanityImage } from '~/composables/useSanityImage';
import {
    construirUrlWhatsAppCarrito,
    formatearPrecioMXN,
} from '~/composables/useWhatsApp';
import type { SanityImage } from '~/types/sanity';

export interface CartDrawerProps {
    numeroWhatsApp?: string;
}

const props = withDefaults(defineProps<CartDrawerProps>(), {
    numeroWhatsApp: '',
});

const {
    items,
    isOpen,
    totalItems,
    totalAmount,
    updateQuantity,
    removeItem,
    clearCart,
    closeCart,
} = useCart();

const { urlFor } = useSanityImage();

const urlWhatsAppPedido = computed<string>(() =>
    construirUrlWhatsAppCarrito(
        props.numeroWhatsApp,
        items.value.map((item) => ({
            id: item.id,
            nombre: item.nombre,
            cantidad: item.cantidad,
            precio: item.precio,
            varianteLabel: item.variantLabel,
            sku: item.variantSku,
        })),
        totalAmount.value
    )
);

const obtenerHrefItem = (item: CartItem): string => {
    const base = `/product/${item.slug}`;
    return item.variantKey
        ? `${base}?variante=${encodeURIComponent(item.variantKey)}`
        : base;
};

const obtenerNombreAccesibleItem = (item: CartItem): string =>
    item.variantLabel ? `${item.nombre} (${item.variantLabel})` : item.nombre;

const obtenerMiniatura = (imagen?: SanityImage): string | null => {
    if (!imagen) return null;
    return urlFor(imagen, { width: 160, height: 160, preset: 'thumb' });
};

// Confirmación inline en 2 pasos para vaciar la lista (solo cuando hay >= 2 líneas)
const confirmingClear = ref(false);
const canClearCart = computed<boolean>(() => items.value.length >= 2);

watch([isOpen, () => items.value.length], ([open, count]) => {
    if (!open || count < 2) {
        confirmingClear.value = false;
    }
});

const requestClearCart = (): void => {
    confirmingClear.value = true;
};

const cancelClearCart = (): void => {
    confirmingClear.value = false;
};

const confirmClearCart = (): void => {
    clearCart();
    confirmingClear.value = false;
};
</script>

<template>
    <BottomSheetDialog
        :open="isOpen"
        labelled-by="cart-drawer-title"
        close-label="Cerrar lista de pedido"
        desktop-variant="drawer-right"
        panel-max-width-class="tablet:max-w-[640px] desktop:max-w-md"
        dialog-test-id="cart-drawer"
        backdrop-test-id="cart-drawer-backdrop"
        panel-test-id="cart-drawer-panel"
        handle-test-id="cart-drawer-handle"
        @close="closeCart"
    >
        <!-- Encabezado -->
        <header class="flex items-center justify-between gap-2 px-4 tablet:px-5 desktop:px-5 pt-1 short:pt-2 desktop:pt-4 pb-3.5 short:pb-2 bg-white dark:bg-slate-900 border-b border-zinc-200 dark:border-slate-800 shrink-0">
            <div class="flex items-center gap-2.5 min-w-0">
                <div class="p-2 short:p-1.5 rounded-lg bg-brand-secundario/10 dark:bg-sky-950/40 text-brand-secundario dark:text-sky-300 shrink-0">
                    <ShoppingBag class="w-5 h-5 short:w-4 short:h-4" aria-hidden="true" />
                </div>
                <div class="min-w-0">
                    <h2
                        id="cart-drawer-title"
                        class="font-display font-bold text-lg short:text-base tablet:text-xl text-zinc-900 dark:text-slate-100 leading-tight truncate"
                    >
                        Mi carrito de compras
                    </h2>
                    <p class="font-sans text-xs short:text-[11px] tablet:text-sm text-zinc-500 dark:text-slate-400">
                        {{ totalItems }} {{ totalItems === 1 ? 'artículo seleccionado' : 'artículos seleccionados' }}
                    </p>
                </div>
            </div>

            <CloseButton
                aria-label="Cerrar lista de pedido"
                test-id="close-cart-button"
                @click="closeCart"
            />
        </header>

        <!-- Contenedor adaptable: columna única vertical y split 2 columnas en móvil horizontal (short-wide) -->
        <div class="flex-1 min-h-0 flex flex-col short-wide:flex-row overflow-hidden">
        <!-- Cuerpo con lista de productos -->
        <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 short:p-3 space-y-3 bg-zinc-50/70 dark:bg-slate-900">
                <div
                    v-if="items.length === 0"
                    class="py-12 px-4 text-center bg-white dark:bg-slate-800/90 rounded-xl border border-zinc-200 dark:border-slate-700/80 shadow-sm space-y-3 transition-colors"
                    data-testid="cart-empty-state"
                >
                    <ShoppingBag class="w-12 h-12 mx-auto text-zinc-400 dark:text-slate-500 stroke-[1.5]" aria-hidden="true" />
                    <p class="font-display font-bold text-base text-zinc-900 dark:text-slate-100">
                        Tu carrito de compras está vacío
                    </p>
                    <p class="font-sans text-sm text-zinc-600 dark:text-slate-300 max-w-xs mx-auto">
                        Agrega llaveros, pines o stickers del catálogo para armar tu cotización directa por WhatsApp.
                    </p>
                </div>

                <div v-else class="space-y-3">
                    <div
                        v-if="canClearCart"
                        class="min-h-[44px]"
                    >
                        <div
                            v-if="!confirmingClear"
                            class="flex items-center justify-between gap-2 px-1"
                        >
                            <span class="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-slate-400">
                                Piezas seleccionadas
                            </span>
                            <button
                                type="button"
                                class="min-h-[44px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-sans text-xs font-semibold text-zinc-600 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer touch-manipulation"
                                data-testid="clear-cart-button"
                                @click="requestClearCart"
                            >
                                <Trash2 class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>Vaciar lista</span>
                            </button>
                        </div>

                        <div
                            v-else
                            class="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80"
                            data-testid="clear-cart-confirm"
                        >
                            <output
                                aria-live="polite"
                                class="font-sans text-xs font-semibold text-rose-900 dark:text-rose-200"
                            >
                                ¿Vaciar toda tu lista?
                            </output>
                            <div class="flex items-center gap-2 ml-auto">
                                <button
                                    type="button"
                                    class="min-h-[44px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-zinc-300 dark:border-slate-600 font-sans text-xs font-semibold text-zinc-800 dark:text-slate-100 hover:bg-zinc-100 dark:hover:bg-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer touch-manipulation"
                                    data-testid="clear-cart-cancel"
                                    @click="cancelClearCart"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="button"
                                    class="min-h-[44px] px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 font-sans text-xs font-bold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer touch-manipulation"
                                    data-testid="clear-cart-confirm-button"
                                    @click="confirmClearCart"
                                >
                                    Vaciar
                                </button>
                            </div>
                        </div>
                    </div>

                    <ul class="space-y-3" aria-label="Productos en carrito de compras">
                    <li
                        v-for="item in items"
                        :key="item.cartLineId"
                        class="flex gap-3 p-3.5 bg-white dark:bg-slate-800/90 rounded-xl border border-zinc-200 dark:border-slate-700/80 shadow-sm transition-colors"
                        data-testid="cart-item"
                    >
                        <!-- Miniatura 1:1 -->
                        <div class="w-16 h-16 shrink-0 aspect-square bg-zinc-50 dark:bg-slate-900 rounded-lg border border-zinc-200 dark:border-slate-700 flex items-center justify-center overflow-hidden">
                            <ProtectedImage
                                v-if="obtenerMiniatura(item.imagenPrincipal)"
                                :src="obtenerMiniatura(item.imagenPrincipal) ?? ''"
                                :alt="obtenerNombreAccesibleItem(item)"
                                :width="64"
                                :height="64"
                            />
                            <ImageIcon
                                v-else
                                class="w-6 h-6 text-zinc-400 dark:text-slate-500"
                                aria-hidden="true"
                            />
                        </div>

                        <!-- Información y controles de cantidad -->
                        <div class="flex-1 min-w-0 flex flex-col justify-between gap-2">
                            <div class="flex items-start justify-between gap-2">
                                <div class="min-w-0">
                                    <span class="block text-[11px] uppercase tracking-wider font-semibold text-brand-secundario dark:text-sky-300">
                                        {{ item.categoria }}
                                    </span>
                                    <NuxtLink
                                        :to="obtenerHrefItem(item)"
                                        class="font-display font-bold text-sm tablet:text-base text-zinc-900 dark:text-slate-100 hover:text-brand-primario line-clamp-1"
                                        @click="closeCart"
                                    >
                                        {{ item.nombre }}
                                    </NuxtLink>
                                    <span
                                        v-if="item.variantLabel"
                                        class="inline-block mt-0.5 font-mono text-[11px] font-semibold text-zinc-600 dark:text-slate-300"
                                        data-testid="cart-item-variant"
                                    >
                                        {{ item.variantLabel }}
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    class="p-1 text-zinc-400 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario/40 rounded cursor-pointer"
                                    :aria-label="`Quitar ${obtenerNombreAccesibleItem(item)} de la lista`"
                                    data-testid="remove-cart-item"
                                    @click="removeItem(item.cartLineId)"
                                >
                                    <Trash2 class="w-4 h-4" aria-hidden="true" />
                                </button>
                            </div>

                            <div class="flex items-center justify-between gap-2 pt-1">
                                <!-- Selector de cantidad -->
                                <div class="inline-flex items-center rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 overflow-hidden">
                                    <button
                                        type="button"
                                        class="min-h-[36px] min-w-[36px] tablet:min-h-[44px] tablet:min-w-[44px] inline-flex items-center justify-center px-2 py-1 hover:bg-zinc-200 dark:hover:bg-slate-800 text-zinc-700 dark:text-slate-200 transition-colors focus-visible:outline-none cursor-pointer"
                                        :aria-label="`Disminuir cantidad de ${obtenerNombreAccesibleItem(item)}`"
                                        data-testid="decrease-qty"
                                        @click="updateQuantity(item.cartLineId, item.cantidad - 1)"
                                    >
                                        <Minus class="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                    <span
                                        class="px-2.5 py-0.5 font-mono text-xs font-bold text-zinc-900 dark:text-slate-100 border-x border-zinc-200 dark:border-slate-700"
                                        data-testid="item-qty"
                                    >
                                        {{ item.cantidad }}
                                    </span>
                                    <button
                                        type="button"
                                        :disabled="item.cantidad >= item.stockMax"
                                        class="min-h-[36px] min-w-[36px] tablet:min-h-[44px] tablet:min-w-[44px] inline-flex items-center justify-center px-2 py-1 hover:bg-zinc-200 dark:hover:bg-slate-800 text-zinc-700 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-visible:outline-none cursor-pointer"
                                        :aria-label="`Aumentar cantidad de ${obtenerNombreAccesibleItem(item)}`"
                                        data-testid="increase-qty"
                                        @click="updateQuantity(item.cartLineId, item.cantidad + 1)"
                                    >
                                        <Plus class="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                </div>

                                <span class="font-mono font-bold text-sm tablet:text-base text-zinc-900 dark:text-slate-100">
                                    {{ formatearPrecioMXN(item.precio * item.cantidad) }}
                                </span>
                            </div>
                        </div>
                    </li>
                </ul>
                </div>
            </div>

            <!-- Pie con resumen y CTA de WhatsApp -->
            <footer
                v-if="items.length > 0"
                class="p-5 short:p-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] short:pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-white dark:bg-slate-900 border-t short-wide:border-t-0 short-wide:border-l border-zinc-200 dark:border-slate-800 space-y-4 short:space-y-2.5 shrink-0 short-wide:w-80 short-wide:overflow-y-auto short-wide:flex short-wide:flex-col short-wide:justify-between"
            >
                <div class="space-y-1.5 short:space-y-1">
                    <div class="flex items-center justify-between gap-2">
                        <span class="font-sans text-sm short:text-xs text-zinc-600 dark:text-slate-300 font-medium">
                            Total estimado del pedido
                        </span>
                        <span
                            class="font-mono font-extrabold text-xl short:text-lg tablet:text-2xl text-zinc-900 dark:text-slate-100 shrink-0"
                            data-testid="cart-total"
                        >
                            {{ formatearPrecioMXN(totalAmount) }}
                        </span>
                    </div>
                    <p class="font-sans text-xs short:leading-snug text-zinc-500 dark:text-slate-400">
                        Sin cobros automáticos. Tu lista se enviará por WhatsApp para confirmar existencias y entrega con la artista.
                    </p>
                </div>

                <div class="space-y-3 short:space-y-2">
                    <TermsNoticeLink context="cart" @navigate="closeCart" />

                    <WhatsAppButton
                        :href="urlWhatsAppPedido"
                        label="Comprar por WhatsApp"
                        :full-width="true"
                        origen="cart_drawer"
                    />
                </div>
            </footer>
        </div>
    </BottomSheetDialog>
</template>
