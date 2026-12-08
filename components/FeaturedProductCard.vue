<!--
  @file FeaturedProductCard.vue
  @description Tarjeta destacada "Me lo dijo un periquito..." extraída de `pages/index.vue`.
  Integra tooltip accesible de explicabilidad de caja blanca, imagen LCP con `ProtectedImage`,
  soporte para productos simples y con variantes, enlaces SPA vía `<NuxtLink>` y región
  `aria-live="polite"` para retroalimentación al carrito.
  Compatible con Dark Mode (RF-15, RNF-05) y variantes visuales (RF-16).
  @satisfies RF-01, RF-14, RF-15, RF-16, RF-17, RF-21, RNF-02, RNF-05
-->
<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import {
    ArrowRight,
    Bird,
    Check,
    CircleAlert,
    Image as ImageIcon,
    Layers,
    ShoppingBag,
    SlidersHorizontal,
} from 'lucide-vue-next';
import ProtectedImage from '~/components/ProtectedImage.vue';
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

export interface FeaturedProductCardProps {
    producto: Producto;
    motivoRecomendacion: string;
    umbralStockBajo?: number;
}

const {
    producto,
    motivoRecomendacion,
    umbralStockBajo = 5,
} = defineProps<FeaturedProductCardProps>();

const headingId = useId();
const tooltipId = useId();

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
const mostrarExplicacion = ref<boolean>(false);

watch(
    () => producto._id,
    () => {
        errorImagen.value = false;
        mostrarExplicacion.value = false;
    }
);

const conmutarExplicacion = (): void => {
    mostrarExplicacion.value = !mostrarExplicacion.value;
};

const abrirExplicacion = (): void => {
    mostrarExplicacion.value = true;
};

const cerrarExplicacion = (): void => {
    mostrarExplicacion.value = false;
};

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

const opcionesActivas = computed<number>(
    () => getActiveVariants(producto).length
);

const precioFormateado = computed<string>(
    () => getProductPriceSummary(producto, 'Precio por cotizar').formatted
);

const agotado = computed<boolean>(
    () => getProductTotalStock(producto) <= 0
);

const limiteCarrito = computed<boolean>(() => {
    if (agotado.value || tieneVariantes.value) {
        return false;
    }
    const stock = getProductTotalStock(producto);
    return stock - getItemQuantity(producto._id) <= 0;
});

const mostrarLimite = computed<boolean>(
    () => limiteStock.value || (limiteCarrito.value && !recienAgregado.value)
);

const botonDeshabilitado = computed<boolean>(
    () => agotado.value || (limiteCarrito.value && !recienAgregado.value)
);

const clasesBoton = computed<string>(() =>
    obtenerClasesBotonPedido(
        agotado.value,
        recienAgregado.value,
        'hard-sm',
        mostrarLimite.value
    )
);

const estadoAnuncio = computed<string>(() => {
    if (mostrarLimite.value) {
        return 'Stock máximo alcanzado en tu carrito.';
    }
    if (recienAgregado.value) {
        return 'Pieza agregada a tu carrito.';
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
        triggerAdded(1200);
    } else {
        triggerStockLimit(2000);
    }
};
</script>

<template>
    <section
        class="bg-white dark:bg-slate-900/90 border-2 border-brand-texto dark:border-slate-600 shadow-hard dark:shadow-[4px_4px_0px_rgba(0,0,0,0.6)] rounded-xl p-3.5 sm:p-6 md:p-7 grid grid-cols-[7rem_minmax(0,1fr)] sm:grid-cols-[9rem_minmax(0,1fr)] md:grid-cols-[14rem_minmax(0,1fr)] items-start gap-x-3.5 gap-y-3 sm:gap-x-6 sm:gap-y-3.5 md:gap-x-7 transition-colors"
        :aria-labelledby="headingId"
        :data-stock-threshold="umbralStockBajo"
        data-testid="featured-product-section"
    >
        <!-- Lado visual intermedio en móvil (112x112px) y completo en escritorio -->
        <div class="sm:row-span-2 sm:self-center rounded-lg aspect-square w-28 sm:w-36 md:w-56 shrink-0 overflow-hidden bg-zinc-50 dark:bg-slate-950 border-2 border-brand-texto dark:border-slate-600 relative flex items-center justify-center">
            <NuxtLink
                :to="detalleHref"
                class="block w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                :aria-label="`Ver detalles de ${producto.nombre}`"
            >
                <ProtectedImage
                    v-if="imagenUrl"
                    :src="imagenUrl"
                    :alt="producto.nombre"
                    :width="600"
                    :height="600"
                    loading="eager"
                    fetchpriority="high"
                    img-class="w-full h-full object-cover duration-300 hover:scale-105"
                    @error="errorImagen = true"
                />
                <div
                    v-else
                    class="w-full h-full flex flex-col items-center justify-center gap-1.5 p-2 sm:p-6 text-zinc-500 dark:text-slate-400 bg-zinc-50 dark:bg-slate-950"
                    data-testid="featured-product-placeholder"
                >
                    <ImageIcon class="w-9 h-9 sm:w-12 sm:h-12 stroke-[1.5]" aria-hidden="true" />
                    <span class="hidden sm:inline font-mono text-xs font-bold uppercase tracking-wider text-center">
                        Pieza recomendada del catálogo
                    </span>
                </div>
            </NuxtLink>
        </div>

        <!-- Lado informativo -->
        <div class="min-w-0 space-y-1.5 sm:space-y-3 w-full">
            <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span
                    class="inline-flex items-center gap-1 px-2 py-0.5 sm:px-3 sm:py-1 bg-brand-acento text-zinc-950 font-mono text-[10px] sm:text-xs font-extrabold uppercase border border-zinc-950 shadow-hard-sm dark:shadow-[2px_2px_0px_rgba(0,0,0,0.6)]"
                    data-testid="featured-product-badge"
                >
                    <Bird class="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                    <span>Me lo dijo un periquito...</span>
                </span>

                <span
                    v-if="producto.categoria?.nombre"
                    class="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-wider text-brand-secundario truncate"
                >
                    {{ producto.categoria.nombre }}
                </span>
            </div>

            <!-- Disparador interactivo y tooltip de explicabilidad de caja blanca (visible en sm+ para mantener limpio móvil) -->
            <div class="relative hidden sm:inline-block">
                <button
                    type="button"
                    class="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 dark:text-slate-300 hover:text-brand-secundario dark:hover:text-brand-secundario transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario rounded px-2 py-1 -ml-1 cursor-pointer"
                    :aria-expanded="mostrarExplicacion"
                    :aria-describedby="tooltipId"
                    data-testid="featured-reason-trigger"
                    @mouseenter="abrirExplicacion"
                    @mouseleave="cerrarExplicacion"
                    @focus="abrirExplicacion"
                    @blur="cerrarExplicacion"
                    @click="conmutarExplicacion"
                    @keydown.escape="cerrarExplicacion"
                >
                    <CircleAlert class="w-4 h-4 text-brand-secundario shrink-0" aria-hidden="true" />
                    <span class="underline decoration-zinc-300 dark:decoration-slate-600 decoration-dashed underline-offset-4 hover:decoration-brand-secundario">
                        ¿Por qué te recomendamos esto?
                    </span>
                </button>

                <Transition
                    enter-active-class="transition duration-150 ease-out"
                    enter-from-class="opacity-0 translate-y-1"
                    enter-to-class="opacity-100 translate-y-0"
                    leave-active-class="transition duration-100 ease-in"
                    leave-from-class="opacity-100 translate-y-0"
                    leave-to-class="opacity-0 translate-y-1"
                >
                    <div
                        v-if="mostrarExplicacion"
                        :id="tooltipId"
                        role="tooltip"
                        class="absolute z-20 left-0 top-full mt-2 w-[min(18rem,calc(100vw-3rem))] sm:w-80 p-3.5 bg-white dark:bg-slate-800 border-2 border-brand-texto dark:border-slate-600 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] rounded-xl text-xs text-zinc-700 dark:text-slate-200 leading-relaxed pointer-events-auto"
                        data-testid="featured-product-reason"
                    >
                        <div class="flex items-start gap-2.5">
                            <CircleAlert class="w-4 h-4 text-brand-secundario shrink-0 mt-0.5" aria-hidden="true" />
                            <div class="space-y-1">
                                <p class="font-bold text-brand-texto dark:text-slate-100 font-display">
                                    El periquito lo recomienda porque...
                                </p>
                                <p class="text-zinc-600 dark:text-slate-300">{{ motivoRecomendacion }}</p>
                            </div>
                        </div>
                    </div>
                </Transition>
            </div>

            <div class="space-y-0.5 sm:space-y-2">
                <h2
                    :id="headingId"
                    class="font-display font-extrabold text-base sm:text-2xl text-brand-texto leading-snug line-clamp-2 sm:line-clamp-none"
                >
                    <NuxtLink
                        :to="detalleHref"
                        class="hover:text-brand-primario transition-colors focus-visible:outline-none focus-visible:underline"
                    >
                        {{ producto.nombre }}
                    </NuxtLink>
                </h2>

                <p
                    v-if="producto.descripcion"
                    class="font-sans text-xs sm:text-sm text-zinc-600 dark:text-slate-300 leading-relaxed line-clamp-1 sm:line-clamp-2 max-w-2xl"
                >
                    {{ producto.descripcion }}
                </p>
            </div>

            <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p
                    class="font-mono font-extrabold text-lg sm:text-xl text-brand-primario"
                    data-testid="featured-product-price"
                >
                    {{ precioFormateado }}
                </p>
                <span
                    v-if="opcionesActivas > 1"
                    class="inline-flex items-center gap-1 font-mono text-xs font-semibold text-zinc-500 dark:text-slate-400"
                    data-testid="featured-options-count"
                >
                    <Layers class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{{ opcionesActivas }} opciones</span>
                </span>
            </div>
        </div>

        <!-- Botones de acción: ancho completo debajo en móvil, alineados en columna 2 en escritorio -->
        <div class="col-span-2 sm:col-span-1 sm:col-start-2 grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2 sm:gap-3">
            <NuxtLink
                :to="detalleHref"
                class="min-h-[44px] inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg bg-brand-secundario text-white px-3 sm:px-4 py-2 font-display font-bold text-xs sm:text-sm border-2 border-brand-texto dark:border-slate-500 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] hover:opacity-95 transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario touch-manipulation"
                data-testid="featured-detail-link"
            >
                <span class="sm:hidden">Ver más</span>
                <span class="hidden sm:inline">Más información del artículo</span>
                <ArrowRight class="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
            </NuxtLink>

            <button
                type="button"
                :disabled="botonDeshabilitado"
                :aria-disabled="botonDeshabilitado"
                :class="[
                    'min-h-[44px] inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg py-2 px-3 sm:px-4 text-xs sm:text-sm font-bold font-display transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer touch-manipulation',
                    clasesBoton,
                ]"
                data-testid="featured-add-to-order"
                @click="manejarAgregar($event)"
            >
                <template v-if="agotado">
                    <span>Agotado</span>
                </template>
                <template v-else-if="tieneVariantes">
                    <SlidersHorizontal class="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                    <span class="sm:hidden">Opciones</span>
                    <span class="hidden sm:inline">Elegir opción</span>
                </template>
                <template v-else-if="mostrarLimite">
                    <CircleAlert class="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                    <span class="sm:hidden">Máx.</span>
                    <span class="hidden sm:inline">Stock máximo en carrito</span>
                </template>
                <template v-else-if="recienAgregado">
                    <Check class="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                    <span class="sm:hidden">Agregado</span>
                    <span class="hidden sm:inline">Agregado a mi carrito</span>
                </template>
                <template v-else>
                    <ShoppingBag class="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                    <span class="sm:hidden">Agregar</span>
                    <span class="hidden sm:inline">Agregar al carrito</span>
                </template>
            </button>

            <output
                v-if="estadoAnuncio"
                class="sr-only"
                aria-live="polite"
            >
                {{ estadoAnuncio }}
            </output>
        </div>
    </section>
</template>
