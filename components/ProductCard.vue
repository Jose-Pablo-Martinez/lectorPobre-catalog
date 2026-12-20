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
import { Image as ImageIcon, Layers, Star } from 'lucide-vue-next';
import ProtectedImage from '~/components/ProtectedImage.vue';
import StockIndicator from '~/components/StockIndicator.vue';
import { useProductCardState } from '~/composables/catalog/useProductCardState';
import type { Producto } from '~/types/sanity';

export interface ProductCardProps {
    producto: Producto;
    umbralStockBajo?: number;
    /** Prioriza descarga inmediata (`eager` + `fetchpriority="high"`) para tarjetas visibles sobre el pliegue (LCP). */
    priority?: boolean;
}

const { producto, umbralStockBajo = 5, priority = false } = defineProps<ProductCardProps>();

const emit = defineEmits<{
    (e: 'agregar', producto: Producto): void;
}>();

const {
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
} = useProductCardState(() => producto, {
    priceFallback: 'Cotizar',
    formatAddedAnnouncement: (item) => `${item.nombre} agregado a tu carrito`,
    formatLimitAnnouncement: (item) => `Stock máximo alcanzado en carrito para ${item.nombre}`,
    onAdded: (item) => emit('agregar', item),
});
</script>

<template>
    <article
        class="tarjeta-producto group bg-white dark:bg-slate-800/90 rounded-xl border border-zinc-200 dark:border-slate-700/80 overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-1 transition-transform duration-200 flex flex-col"
        data-testid="product-card"
    >
        <!-- Marco 1:1 de imagen con badges flotantes -->
        <div class="aspect-square bg-zinc-50 dark:bg-slate-900/60 relative overflow-hidden border-b border-zinc-100 dark:border-slate-700/60">
            <NuxtLink
                :to="detailHref"
                class="block w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-secundario"
                :aria-label="`Ver detalles de ${producto.nombre}`"
            >
                <ProtectedImage
                    v-if="imageUrl"
                    :src="imageUrl"
                    :srcset="imageSrcset"
                    :sizes="imageSizes"
                    :alt="producto.nombre"
                    :width="600"
                    :height="600"
                    :loading="priority ? 'eager' : 'lazy'"
                    :fetchpriority="priority ? 'high' : undefined"
                    img-class="w-full h-full object-cover duration-300 group-hover:scale-105"
                    @error="markImageError"
                />
                <div
                    v-else
                    class="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-zinc-600 dark:text-slate-400 bg-zinc-50 dark:bg-slate-900/60"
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
                v-if="isOutOfStock"
                class="absolute top-2 sm:top-2.5 left-2 sm:left-2.5 z-10 max-w-[calc(100%-1rem)]"
            >
                <StockIndicator
                    :stock="totalStock"
                    :umbral-stock-bajo="umbralStockBajo"
                />
            </div>

            <!-- Badge de Calificación flotante -->
            <div
                v-if="typeof producto.calificacionPromedio === 'number' && producto.calificacionPromedio > 0"
                class="absolute bottom-2 right-2 sm:bottom-auto sm:top-2.5 sm:right-2.5 z-10 inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 bg-white/95 dark:bg-slate-800/95 border border-brand-texto dark:border-slate-500 shadow-hard-sm dark:shadow-[2px_2px_0px_rgba(0,0,0,0.5)] font-mono text-xs font-bold text-brand-texto dark:text-slate-100"
                data-testid="product-rating-badge"
            >
                <span class="sr-only">Calificación promedio {{ producto.calificacionPromedio }} de 5</span>
                <Star class="w-3.5 h-3.5 fill-brand-acento text-brand-texto dark:text-amber-400 shrink-0" aria-hidden="true" />
                <span aria-hidden="true">{{ producto.calificacionPromedio.toFixed(1) }}</span>
            </div>
        </div>

        <!-- Cuerpo de la tarjeta -->
        <div class="flex flex-col flex-1 justify-between p-3.5 sm:p-4 gap-3">
            <div class="space-y-1.5">
                <span
                    v-if="producto.categoria?.nombre"
                    class="inline-block font-mono text-[11px] tablet:text-xs font-bold uppercase tracking-wider text-brand-secundario"
                >
                    {{ producto.categoria.nombre }}
                </span>

                <h3 class="font-display font-bold text-sm sm:text-base tablet:text-lg text-brand-texto group-hover:text-brand-primario transition-colors line-clamp-2">
                    <NuxtLink
                        :to="detailHref"
                        class="focus-visible:outline-none focus-visible:underline"
                    >
                        {{ producto.nombre }}
                    </NuxtLink>
                </h3>

                <span
                    v-if="activeOptionsCount > 1"
                    class="inline-flex items-center gap-1 font-mono text-[11px] tablet:text-xs font-semibold text-zinc-500 dark:text-slate-400"
                    data-testid="product-options-count"
                >
                    <Layers class="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{{ activeOptionsCount }} opciones</span>
                </span>

                <p
                    v-if="producto.descripcion"
                    class="font-sans text-xs tablet:text-sm text-zinc-600 dark:text-slate-300 line-clamp-2"
                >
                    {{ producto.descripcion }}
                </p>
            </div>

            <div class="pt-2.5 border-t border-zinc-100 dark:border-slate-700/60 space-y-2.5">
                <div class="flex items-baseline justify-between gap-2">
                    <span class="font-mono text-xs tablet:text-sm uppercase text-zinc-500 dark:text-slate-400 font-medium">Precio</span>
                    <span
                        class="font-mono font-bold text-sm sm:text-base tablet:text-lg text-brand-texto"
                        data-testid="product-price"
                    >
                        {{ formattedPrice }}
                    </span>
                </div>

                <button
                    type="button"
                    :disabled="isButtonDisabled"
                    :aria-disabled="isButtonDisabled"
                    :class="[
                        'min-h-[44px] tablet:min-h-[50px] w-full inline-flex items-center justify-center gap-2 rounded-lg py-2 px-3 text-xs sm:text-sm tablet:text-base font-bold font-display transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer touch-manipulation',
                        buttonClasses,
                    ]"
                    data-testid="add-to-order-button"
                    @click="handleAdd($event)"
                >
                    <component
                        :is="ctaMeta.icon"
                        v-if="ctaMeta.icon"
                        class="w-4 h-4 shrink-0"
                        aria-hidden="true"
                    />
                    <span>{{ ctaMeta.fullLabel }}</span>
                </button>

                <output v-if="announcementText" class="sr-only" aria-live="polite">
                    {{ announcementText }}
                </output>
            </div>
        </div>
    </article>
</template>
