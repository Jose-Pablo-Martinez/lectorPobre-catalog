<!--
  @file ProductCard.vue
  @description Tarjeta molecular de producto con estética "Neo-Pop Limpio con Carácter de Taller",
  relación de aspecto 1:1, soporte de imagen de Sanity o placeholder vectorial limpio, indicador
  de stock táctil (agregado para variantes), calificación promedio, precio dinámico ("Desde $X"
  cuando aplica) y un único CTA claro ("Agregar al carrito" en simples; "Elegir opción" hacia el
  modal global único en variantes).
  Compatible con Dark Mode (RF-15, RNF-05).
  @satisfies RF-01, RF-03, RF-06, RF-14, RF-15, RF-16, RF-17, RNF-05
-->
<script setup lang="ts">
import { computed, ref } from 'vue';
import {
    Check,
    CircleAlert,
    Image as ImageIcon,
    Layers,
    ShoppingBag,
    SlidersHorizontal,
    Star,
} from 'lucide-vue-next';
import ProtectedImage from '~/components/ProtectedImage.vue';
import StockIndicator from '~/components/StockIndicator.vue';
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

export interface ProductCardProps {
    producto: Producto;
    umbralStockBajo?: number;
}

const { producto, umbralStockBajo = 5 } = defineProps<ProductCardProps>();

const emit = defineEmits<{
    (e: 'agregar', producto: Producto): void;
}>();

const { urlFor } = useSanityImage();
const { addItem, getItemQuantity } = useCart();
const { openQuickSelect } = useVariantQuickSelect();
const {
    recentlyAdded: recienAgregado,
    stockLimitReached: limiteStockAlcanzado,
    triggerAdded,
    triggerStockLimit,
} = useCartFeedback();

const errorImagen = ref(false);

const imagenUrl = computed<string | null>(() => {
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
    const slug = producto.slug?.current ?? producto._id;
    return `/product/${slug}`;
});

const tieneVariantes = computed<boolean>(() => hasProductVariants(producto));

const cantidadOpcionesActivas = computed<number>(
    () => getActiveVariants(producto).length
);

const stockTotal = computed<number>(() => getProductTotalStock(producto));

const agotado = computed<boolean>(() => stockTotal.value <= 0);

const cantidadEnCarrito = computed<number>(() =>
    tieneVariantes.value ? 0 : getItemQuantity(producto._id)
);

const limiteCarritoAlcanzado = computed<boolean>(
    () => !agotado.value && !tieneVariantes.value && stockTotal.value - cantidadEnCarrito.value <= 0
);

const mostrarLimiteStock = computed<boolean>(
    () => limiteStockAlcanzado.value || (limiteCarritoAlcanzado.value && !recienAgregado.value)
);

const botonDeshabilitado = computed<boolean>(
    () => agotado.value || (limiteCarritoAlcanzado.value && !recienAgregado.value)
);

const precioFormateado = computed<string>(
    () => getProductPriceSummary(producto, 'Cotizar').formatted
);

const clasesBotonAgregar = computed<string>(() =>
    obtenerClasesBotonPedido(
        agotado.value,
        recienAgregado.value,
        'hard-sm',
        mostrarLimiteStock.value
    )
);

const estadoAnuncio = computed<string>(() => {
    if (mostrarLimiteStock.value) {
        return `Stock máximo alcanzado en carrito para ${producto.nombre}`;
    }
    if (recienAgregado.value) {
        return `${producto.nombre} agregado a tu carrito`;
    }
    return '';
});

const manejarAgregar = (ev: MouseEvent): void => {
    if (agotado.value) return;

    if (tieneVariantes.value) {
        openQuickSelect(producto, ev.currentTarget as HTMLElement | null);
        return;
    }

    const exito = addItem(producto, 1);
    if (exito) {
        emit('agregar', producto);
        triggerAdded(1200);
    } else {
        triggerStockLimit(2000);
    }
};
</script>

<template>
    <article
        class="tarjeta-producto group bg-white dark:bg-slate-800/90 rounded-xl border border-zinc-200 dark:border-slate-700/80 overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-200 flex flex-col"
        data-testid="product-card"
    >
        <!-- Marco 1:1 de imagen con badges flotantes -->
        <div class="aspect-square bg-zinc-50 dark:bg-slate-900/60 relative overflow-hidden border-b border-zinc-100 dark:border-slate-700/60">
            <NuxtLink
                :to="detalleHref"
                class="block w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-secundario"
                :aria-label="`Ver detalles de ${producto.nombre}`"
            >
                <ProtectedImage
                    v-if="imagenUrl"
                    :src="imagenUrl"
                    :alt="producto.nombre"
                    :width="600"
                    :height="600"
                    img-class="w-full h-full object-cover duration-300 group-hover:scale-105"
                    @error="errorImagen = true"
                />
                <div
                    v-else
                    class="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-zinc-400 dark:text-slate-400 bg-zinc-50 dark:bg-slate-900/60"
                    data-testid="product-image-placeholder"
                >
                    <ImageIcon class="w-12 h-12 stroke-[1.5]" aria-hidden="true" />
                    <span class="font-sans text-xs font-medium tracking-wide text-center">
                        Artículo del catálogo
                    </span>
                </div>
            </NuxtLink>

            <!-- Badge de Stock flotante superior izquierdo (solo agotado total para bajo ruido) -->
            <div
                v-if="agotado"
                class="absolute top-2 sm:top-2.5 left-2 sm:left-2.5 z-10 max-w-[calc(100%-1rem)]"
            >
                <StockIndicator
                    :stock="stockTotal"
                    :umbral-stock-bajo="umbralStockBajo"
                />
            </div>

            <!-- Badge de Calificación flotante -->
            <div
                v-if="typeof producto.calificacionPromedio === 'number' && producto.calificacionPromedio > 0"
                class="absolute bottom-2 right-2 sm:bottom-auto sm:top-2.5 sm:right-2.5 z-10 inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 bg-white/95 dark:bg-slate-800/95 border border-brand-texto dark:border-slate-500 shadow-hard-sm dark:shadow-[2px_2px_0px_rgba(0,0,0,0.5)] font-mono text-xs font-bold text-brand-texto dark:text-slate-100"
                :aria-label="`Calificación promedio ${producto.calificacionPromedio} de 5`"
            >
                <Star class="w-3.5 h-3.5 fill-brand-acento text-brand-texto dark:text-amber-400 shrink-0" aria-hidden="true" />
                <span>{{ producto.calificacionPromedio.toFixed(1) }}</span>
            </div>
        </div>

        <!-- Cuerpo de la tarjeta -->
        <div class="flex flex-col flex-1 justify-between p-3.5 sm:p-4 gap-3">
            <div class="space-y-1.5">
                <span
                    v-if="producto.categoria?.nombre"
                    class="inline-block font-mono text-[11px] font-bold uppercase tracking-wider text-brand-secundario"
                >
                    {{ producto.categoria.nombre }}
                </span>

                <h3 class="font-display font-bold text-sm sm:text-base text-brand-texto group-hover:text-brand-primario transition-colors line-clamp-2">
                    <NuxtLink
                        :to="detalleHref"
                        class="focus-visible:outline-none focus-visible:underline"
                    >
                        {{ producto.nombre }}
                    </NuxtLink>
                </h3>

                <span
                    v-if="cantidadOpcionesActivas > 1"
                    class="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-zinc-500 dark:text-slate-400"
                    data-testid="product-options-count"
                >
                    <Layers class="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{{ cantidadOpcionesActivas }} opciones</span>
                </span>

                <p
                    v-if="producto.descripcion"
                    class="font-sans text-xs text-zinc-600 dark:text-slate-300 line-clamp-2"
                >
                    {{ producto.descripcion }}
                </p>
            </div>

            <div class="pt-2.5 border-t border-zinc-100 dark:border-slate-700/60 space-y-2.5">
                <div class="flex items-baseline justify-between gap-2">
                    <span class="font-mono text-xs uppercase text-zinc-500 dark:text-slate-400 font-medium">Precio</span>
                    <span
                        class="font-mono font-bold text-sm sm:text-base text-brand-texto"
                        data-testid="product-price"
                    >
                        {{ precioFormateado }}
                    </span>
                </div>

                <button
                    type="button"
                    :disabled="botonDeshabilitado"
                    :aria-disabled="botonDeshabilitado"
                    :class="[
                        'min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-lg py-2 px-3 text-xs sm:text-sm font-bold font-display transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer touch-manipulation',
                        clasesBotonAgregar,
                    ]"
                    data-testid="add-to-order-button"
                    @click="manejarAgregar($event)"
                >
                    <template v-if="agotado">
                        <span>Agotado</span>
                    </template>
                    <template v-else-if="tieneVariantes">
                        <SlidersHorizontal class="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Elegir opción</span>
                    </template>
                    <template v-else-if="mostrarLimiteStock">
                        <CircleAlert class="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Stock máximo en carrito</span>
                    </template>
                    <template v-else-if="recienAgregado">
                        <Check class="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Agregado a mi carrito</span>
                    </template>
                    <template v-else>
                        <ShoppingBag class="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Agregar al carrito</span>
                    </template>
                </button>

                <output v-if="estadoAnuncio" class="sr-only" aria-live="polite">
                    {{ estadoAnuncio }}
                </output>
            </div>
        </div>
    </article>
</template>
