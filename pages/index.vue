<!--
  @file index.vue
  @description Vista principal del catálogo "Lector Pobre" (SSG) bajo el sistema
  "Neo-Pop Limpio con Carácter de Taller" y arquitectura Mobile-First.
  Integra hero compacto, hub de búsqueda y filtros above-the-fold (Opción 1 + Opción 2)
  con barra sticky inteligente en escritorio, bottom sheet unificado y píldora flotante
  en móvil, tarjeta destacada condicional, rejilla 2/3/4 columnas, paginación y
  vistos recientemente. Soporte completo para Dark Mode (RF-15, RNF-05).
  @satisfies RF-01, RF-04, RF-15, RF-18, RF-19, RF-20, RF-22, RF-23, RNF-05, RNF-07
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
    ArrowRight,
    Bird,
    Check,
    ChevronLeft,
    ChevronRight,
    CircleAlert,
    Image as ImageIcon,
    Layers,
    Search,
    ShoppingBag,
    SlidersHorizontal,
} from 'lucide-vue-next';
import CatalogSearchToolbar from '~/components/CatalogSearchToolbar.vue';
import MobileFilterSheet from '~/components/MobileFilterSheet.vue';
import MobileFloatingFilterBar from '~/components/MobileFloatingFilterBar.vue';
import ProductCard from '~/components/ProductCard.vue';
import ProtectedImage from '~/components/ProtectedImage.vue';
import RecentlyViewed from '~/components/RecentlyViewed.vue';
import {
    buildActiveFilterChips,
    countActiveFilters,
    type ActiveFilterChip,
} from '~/composables/catalog/activeFilterChips';
import {
    parseSubcategoryFilterParam,
    resolverCriterioOrden,
    type CriterioOrdenCatalogo,
    type FiltroPrecioPreset,
} from '~/composables/catalog/catalogFilters';
import {
    getActiveVariants,
    getProductPriceSummary,
    getProductTotalStock,
    hasProductVariants,
} from '~/composables/catalog/productVariants';
import { useSmartStickyBar } from '~/composables/catalog/useSmartStickyBar';
import type { Suggestion } from '~/composables/search/types';
import { useAnalytics } from '~/composables/useAnalytics';
import { obtenerClasesBotonPedido, useCart } from '~/composables/useCart';
import { useCartFeedback } from '~/composables/useCartFeedback';
import { useCatalog } from '~/composables/useCatalog';
import { useRecentlyViewed } from '~/composables/useRecentlyViewed';
import { useSanityImage } from '~/composables/useSanityImage';
import { buildWebsiteJsonLd } from '~/composables/useStructuredData';
import { useVariantQuickSelect } from '~/composables/useVariantQuickSelect';

const {
    productos,
    categorias,
    configGlobal,
    productoRecomendado,
    estrategiaDestacado,
    obtenerExplicacionRecomendacion,
    categoriaSeleccionada,
    subcategoriasActivas,
    subcategoriasSeleccionadas,
    criterioOrden,
    filtroPrecioPreset,
    filtroPrecioActivo,
    seleccionarCategoria,
    seleccionarSubcategoria,
    limpiarSubcategorias,
    seleccionarOrden,
    seleccionarPresetPrecio,
    aplicarRangoPrecioPersonalizado,
    limpiarFiltroPrecio,
    searchQuery,
    sugerencias,
    sugeridosEstadoVacio,
    busquedaConfirmada,
    sugerenciasConfirmadas,
    confirmarBusqueda,
    cargarIndiceBusqueda,
    limpiarBusqueda,
    productosFiltrados,
    productosPaginados,
    paginaActual,
    totalPaginas,
    pending,
} = useCatalog();

const { urlFor } = useSanityImage();
const { addItem, getItemQuantity, reconcileWithCatalog } = useCart();
const { openQuickSelect } = useVariantQuickSelect();
const {
    recentlyAdded: recienAgregadoDestacado,
    stockLimitReached: limiteStockDestacado,
    triggerAdded: triggerAddedDestacado,
    triggerStockLimit: triggerStockLimitDestacado,
} = useCartFeedback();
const { hasHistory } = useRecentlyViewed();
const { trackSearch } = useAnalytics();

watch(
    productos,
    (lista) => {
        if (Array.isArray(lista) && lista.length > 0) {
            reconcileWithCatalog(lista);
        }
    },
    { immediate: true }
);

let timeoutBusqueda: ReturnType<typeof setTimeout> | null = null;
watch(searchQuery, (nuevaQuery) => {
    if (timeoutBusqueda) clearTimeout(timeoutBusqueda);
    const queryLimpia = (nuevaQuery ?? '').trim();
    if (queryLimpia.length >= 2) {
        timeoutBusqueda = setTimeout(() => {
            trackSearch(queryLimpia, productosFiltrados.value.length);
        }, 600);
    }
});

onBeforeUnmount(() => {
    if (timeoutBusqueda) {
        clearTimeout(timeoutBusqueda);
        timeoutBusqueda = null;
    }
});

const toolbarAnchorRef = ref<HTMLElement | null>(null);
const toolbarRef = ref<InstanceType<typeof CatalogSearchToolbar> | null>(null);
const resultsSectionRef = ref<HTMLElement | null>(null);
const errorImagenDestacado = ref(false);
const mostrarExplicacionRecomendado = ref(false);

const inputPrecioMin = ref<string | number>('');
const inputPrecioMax = ref<string | number>('');
const errorRangoPrecio = ref('');
const mostrarMasFiltros = ref(false);
const mobileSheetOpen = ref(false);

const enfocarBuscadorPrincipal = (): void => {
    toolbarRef.value?.focusSearchInput();
};

const { showFloatingPill, showDesktopStickyBar } = useSmartStickyBar({
    anchorRef: toolbarAnchorRef,
    onFocusSearch: enfocarBuscadorPrincipal,
});

const defaultSortOrder = computed<CriterioOrdenCatalogo>(() =>
    resolverCriterioOrden(configGlobal.value?.criterioOrdenDefault)
);

const activeFiltersInput = computed(() => ({
    searchQuery: busquedaConfirmada.value || searchQuery.value,
    selectedCategory: categoriaSeleccionada.value,
    categories: categorias.value,
    selectedSubcategories: subcategoriasSeleccionadas.value,
    activeSubcategories: subcategoriasActivas.value,
    pricePreset: filtroPrecioPreset.value,
    priceActive: filtroPrecioActivo.value,
    minPrice: inputPrecioMin.value,
    maxPrice: inputPrecioMax.value,
    sortOrder: criterioOrden.value,
    defaultSortOrder: defaultSortOrder.value,
}));

const activeFilterChips = computed<ActiveFilterChip[]>(() =>
    buildActiveFilterChips(activeFiltersInput.value)
);

const activeFilterCount = computed<number>(() =>
    countActiveFilters(activeFiltersInput.value)
);

const mostrarProductoDestacado = computed<boolean>(
    () =>
        !pending.value &&
        Boolean(productoRecomendado.value) &&
        activeFilterChips.value.length === 0
);

const motivoRecomendacion = computed<string>(() =>
    obtenerExplicacionRecomendacion(
        estrategiaDestacado.value,
        !hasHistory.value,
        productoRecomendado.value
    )
);

const conmutarExplicacionRecomendado = (): void => {
    mostrarExplicacionRecomendado.value = !mostrarExplicacionRecomendado.value;
};

const abrirExplicacionHover = (): void => {
    mostrarExplicacionRecomendado.value = true;
};

const cerrarExplicacionHover = (): void => {
    mostrarExplicacionRecomendado.value = false;
};

const umbralStockBajo = computed<number>(
    () => configGlobal.value?.umbralStockBajo ?? 5
);

const imagenRecomendadoUrl = computed<string | null>(() => {
    if (
        errorImagenDestacado.value ||
        !productoRecomendado.value?.imagenPrincipal
    ) {
        return null;
    }
    return urlFor(productoRecomendado.value.imagenPrincipal, {
        width: 600,
        height: 600,
        preset: 'card',
    });
});

const detalleRecomendadoHref = computed<string>(() => {
    if (!productoRecomendado.value) return '/';
    const slug =
        productoRecomendado.value.slug?.current ??
        productoRecomendado.value._id;
    return `/product/${slug}`;
});

const recomendadoTieneVariantes = computed<boolean>(() =>
    hasProductVariants(productoRecomendado.value)
);

const recomendadoOpcionesActivas = computed<number>(
    () => getActiveVariants(productoRecomendado.value).length
);

const precioRecomendadoFormateado = computed<string>(
    () =>
        getProductPriceSummary(
            productoRecomendado.value,
            'Precio por cotizar'
        ).formatted
);

const agotadoRecomendado = computed<boolean>(
    () => getProductTotalStock(productoRecomendado.value) <= 0
);

const limiteCarritoRecomendado = computed<boolean>(() => {
    if (!productoRecomendado.value || agotadoRecomendado.value || recomendadoTieneVariantes.value) {
        return false;
    }
    const stock = getProductTotalStock(productoRecomendado.value);
    return stock - getItemQuantity(productoRecomendado.value._id) <= 0;
});

const mostrarLimiteRecomendado = computed<boolean>(
    () => limiteStockDestacado.value || (limiteCarritoRecomendado.value && !recienAgregadoDestacado.value)
);

const botonRecomendadoDeshabilitado = computed<boolean>(
    () => agotadoRecomendado.value || (limiteCarritoRecomendado.value && !recienAgregadoDestacado.value)
);

const clasesBotonRecomendado = computed<string>(() =>
    obtenerClasesBotonPedido(
        agotadoRecomendado.value,
        recienAgregadoDestacado.value,
        'hard-sm',
        mostrarLimiteRecomendado.value
    )
);

const manejarAgregarRecomendado = (ev: MouseEvent): void => {
    if (!productoRecomendado.value || agotadoRecomendado.value) return;
    if (recomendadoTieneVariantes.value) {
        openQuickSelect(
            productoRecomendado.value,
            ev.currentTarget as HTMLElement | null
        );
        return;
    }
    const exito = addItem(productoRecomendado.value, 1);
    if (exito) {
        triggerAddedDestacado(1200);
    } else {
        triggerStockLimitDestacado(2000);
    }
};

const manejarFocusBuscador = async (): Promise<void> => {
    await cargarIndiceBusqueda();
};

const sincronizarQueryEnUrl = (valor: string): void => {
    try {
        const route = useRoute();
        const router = useRouter();
        const nextQuery: Record<string, string | string[] | null | undefined> = {
            ...(route.query as Record<string, string | string[] | null | undefined>),
        };
        if (valor) {
            nextQuery.q = valor;
        } else {
            delete nextQuery.q;
        }
        void router.replace({ query: nextQuery });
    } catch {
        // Fallback seguro fuera del contexto de enrutamiento (pruebas unitarias)
    }
};

const conmutarMasFiltros = (): void => {
    mostrarMasFiltros.value = !mostrarMasFiltros.value;
};

const abrirFiltrosDesdeSticky = (): void => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
        mobileSheetOpen.value = true;
        return;
    }
    mostrarMasFiltros.value = true;
    enfocarBuscadorPrincipal();
};

const manejarSeleccionPresetPrecio = (preset: FiltroPrecioPreset): void => {
    errorRangoPrecio.value = '';
    if (preset !== 'custom') {
        inputPrecioMin.value = '';
        inputPrecioMax.value = '';
    }
    seleccionarPresetPrecio(preset);
};

const manejarAplicarRangoPrecio = (): void => {
    errorRangoPrecio.value = '';
    const aplicado = aplicarRangoPrecioPersonalizado(
        inputPrecioMin.value,
        inputPrecioMax.value
    );
    if (!aplicado) {
        errorRangoPrecio.value =
            'Ingresa montos válidos iguales o mayores a 0 (mínimo <= máximo).';
    }
};

const manejarLimpiarPrecio = (): void => {
    inputPrecioMin.value = '';
    inputPrecioMax.value = '';
    errorRangoPrecio.value = '';
    limpiarFiltroPrecio();
};

const manejarLimpiarBusqueda = (): void => {
    if (timeoutBusqueda) {
        clearTimeout(timeoutBusqueda);
        timeoutBusqueda = null;
    }
    limpiarBusqueda();
    sincronizarQueryEnUrl('');
};

const manejarRestablecerTodo = (): void => {
    seleccionarCategoria('');
    manejarLimpiarPrecio();
    manejarLimpiarBusqueda();
    seleccionarOrden(defaultSortOrder.value);
};

const handleRemoveActiveChip = (chip: ActiveFilterChip): void => {
    switch (chip.kind) {
        case 'search':
            manejarLimpiarBusqueda();
            break;
        case 'category':
            seleccionarCategoria('');
            break;
        case 'subcategory':
            seleccionarSubcategoria(chip.value);
            break;
        case 'price':
            manejarLimpiarPrecio();
            break;
        case 'sort':
            seleccionarOrden(defaultSortOrder.value);
            break;
    }
};

const leerQueryParam = (
    query: Record<string, unknown>,
    clave: string,
    maxLen = 100
): string => {
    const val = query?.[clave];
    return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
};

const aplicarFiltrosInicialesDesdeUrl = (query: Record<string, unknown>): void => {
    const cat = leerQueryParam(query, 'cat');
    if (cat) seleccionarCategoria(cat);

    const sub = leerQueryParam(query, 'sub', 200);
    const parsedSubs = parseSubcategoryFilterParam(sub);
    if (parsedSubs.length > 0) seleccionarSubcategoria(parsedSubs);

    const sort = leerQueryParam(query, 'sort', 40);
    if (sort) seleccionarOrden(sort);

    const minStr = leerQueryParam(query, 'min', 20);
    const maxStr = leerQueryParam(query, 'max', 20);
    if ((minStr || maxStr) && aplicarRangoPrecioPersonalizado(minStr, maxStr)) {
        inputPrecioMin.value = minStr;
        inputPrecioMax.value = maxStr;
        mostrarMasFiltros.value = true;
    }

    const q = leerQueryParam(query, 'q');
    if (q) confirmarBusqueda(q);
};

onMounted(() => {
    try {
        const route = useRoute();
        aplicarFiltrosInicialesDesdeUrl(route.query as Record<string, unknown>);
    } catch {
        // Fallback seguro en entorno de pruebas unitarias
    }
});

const aplicarSugerencia = (sug: Suggestion): void => {
    if (sug.type === 'categoria') {
        seleccionarCategoria(sug.slug ?? sug.label);
        manejarLimpiarBusqueda();
    } else {
        confirmarBusqueda(sug.label);
        sincronizarQueryEnUrl(sug.label.trim());
        resultsSectionRef.value?.scrollIntoView?.({
            behavior: 'smooth',
            block: 'start',
        });
    }
};

const ejecutarConfirmacionBusqueda = (): void => {
    if (timeoutBusqueda) {
        clearTimeout(timeoutBusqueda);
        timeoutBusqueda = null;
    }
    const limpio = searchQuery.value.trim();
    confirmarBusqueda(limpio);
    sincronizarQueryEnUrl(limpio);

    if (limpio.length >= 2) {
        trackSearch(limpio, productosFiltrados.value.length);
    }

    resultsSectionRef.value?.scrollIntoView?.({
        behavior: 'smooth',
        block: 'start',
    });
};

// Metadatos SEO, Open Graph y Datos Estructurados JSON-LD (RF-20)
try {
    const siteUrl = 'https://lectorpobre.vercel.app';
    const canonicalHomeUrl = `${siteUrl}/`;
    const logoUrl = `${siteUrl}/logo.png`;
    const websiteJsonLd = buildWebsiteJsonLd({
        siteUrl,
        siteName: 'Lector Pobre',
        description:
            'Explora el catálogo del taller Lector Pobre: llaveros de resina y acrílico, pines, art prints, tote bags, stickers ilustrados originalmente. Cotiza tu pedido por WhatsApp.',
        logoUrl,
    });

    useSeoMeta({
        title: 'Lector Pobre | Catálogo de Arte',
        description:
            'Explora el catálogo del taller Lector Pobre: llaveros de resina y acrílico, pines, art prints, tote bags, stickers ilustrados originalmente. Cotiza tu pedido por WhatsApp.',
        ogTitle: 'Lector Pobre | Arte y Artesanías Originales de diseños únicos',
        ogDescription:
            'Llaveros, pines, prints y stickers semi-artesanales de diseños completamente originales sobre lucha libre y cultura pop.',
        ogUrl: canonicalHomeUrl,
        ogImage: logoUrl,
        twitterImage: logoUrl,
        twitterCard: 'summary_large_image',
    });

    useHead({
        link: [
            {
                rel: 'canonical',
                href: canonicalHomeUrl,
            },
        ],
        script: [
            {
                type: 'application/ld+json',
                innerHTML: JSON.stringify(websiteJsonLd),
            },
        ],
    });
} catch {
    // Fallback seguro fuera del contexto Nuxt en pruebas unitarias
}
</script>

<template>
    <div class="space-y-4 sm:space-y-7 pb-20 md:pb-0" data-testid="catalog-page">
        <!-- Hero Banner compacto para mantener buscador y recomendación visibles (Opción A) -->
        <section
            class="rounded-2xl bg-gradient-to-r from-blue-50/50 via-white to-pink-50/50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 border border-zinc-200 dark:border-slate-800 p-3 sm:p-6 shadow-sm relative overflow-hidden transition-colors"
            aria-labelledby="catalog-hero-heading"
        >
            <div class="max-w-3xl">
                <h1
                    id="catalog-hero-heading"
                    class="font-display font-extrabold text-lg sm:text-3xl lg:text-4xl text-zinc-900 dark:text-slate-100 tracking-tight leading-snug"
                >
                    ¡Piezas de arte e ilustración originales, artesanales y semiartesanales!
                </h1>

                <p class="hidden sm:block font-sans text-zinc-600 dark:text-slate-300 text-sm sm:text-base max-w-2xl mt-2 leading-relaxed">
                    Arma tu lista de artículos agregando tus piezas favoritas del catálogo al carrito y envíala por WhatsApp para confirmar existencias y entrega.
                </p>
            </div>
        </section>

        <!-- Sección de Producto Recomendado / Destacado: primero para enganchar (PC y móvil), oculto al filtrar -->
        <section
            v-if="mostrarProductoDestacado && productoRecomendado"
            class="bg-white dark:bg-slate-900/90 border-2 border-brand-texto dark:border-slate-600 shadow-hard dark:shadow-[4px_4px_0px_rgba(0,0,0,0.6)] rounded-xl p-3.5 sm:p-6 md:p-7 grid grid-cols-[7rem_minmax(0,1fr)] sm:grid-cols-[9rem_minmax(0,1fr)] md:grid-cols-[14rem_minmax(0,1fr)] items-start gap-x-3.5 gap-y-3 sm:gap-x-6 sm:gap-y-3.5 md:gap-x-7 transition-colors"
            aria-labelledby="featured-product-heading"
            data-testid="featured-product-section"
        >
            <!-- Lado visual intermedio en móvil (112x112px) y completo en escritorio -->
            <div class="sm:row-span-2 sm:self-center rounded-lg aspect-square w-28 sm:w-36 md:w-56 shrink-0 overflow-hidden bg-zinc-50 dark:bg-slate-950 border-2 border-brand-texto dark:border-slate-600 relative flex items-center justify-center">
                <a
                    :href="detalleRecomendadoHref"
                    class="block w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                    :aria-label="`Ver detalles de ${productoRecomendado.nombre}`"
                >
                    <ProtectedImage
                        v-if="imagenRecomendadoUrl"
                        :src="imagenRecomendadoUrl"
                        :alt="productoRecomendado.nombre"
                        :width="600"
                        :height="600"
                        img-class="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                        @error="errorImagenDestacado = true"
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
                </a>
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
                        v-if="productoRecomendado.categoria?.nombre"
                        class="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-wider text-brand-secundario truncate"
                    >
                        {{ productoRecomendado.categoria.nombre }}
                    </span>
                </div>

                <!-- Disparador interactivo y tooltip de explicabilidad de caja blanca (visible en sm+ para mantener limpio móvil) -->
                <div class="relative hidden sm:inline-block">
                    <button
                        type="button"
                        class="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 dark:text-slate-300 hover:text-brand-secundario dark:hover:text-brand-secundario transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario rounded px-2 py-1 -ml-1 cursor-pointer"
                        :aria-expanded="mostrarExplicacionRecomendado"
                        aria-describedby="featured-recommendation-tooltip"
                        data-testid="featured-reason-trigger"
                        @mouseenter="abrirExplicacionHover"
                        @mouseleave="cerrarExplicacionHover"
                        @focus="abrirExplicacionHover"
                        @blur="cerrarExplicacionHover"
                        @click="conmutarExplicacionRecomendado"
                        @keydown.escape="cerrarExplicacionHover"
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
                            v-if="mostrarExplicacionRecomendado"
                            id="featured-recommendation-tooltip"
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
                        id="featured-product-heading"
                        class="font-display font-extrabold text-base sm:text-2xl text-brand-texto leading-snug line-clamp-2 sm:line-clamp-none"
                    >
                        <a
                            :href="detalleRecomendadoHref"
                            class="hover:text-brand-primario transition-colors focus-visible:outline-none focus-visible:underline"
                        >
                            {{ productoRecomendado.nombre }}
                        </a>
                    </h2>

                    <p
                        v-if="productoRecomendado.descripcion"
                        class="font-sans text-xs sm:text-sm text-zinc-600 dark:text-slate-300 leading-relaxed line-clamp-1 sm:line-clamp-2 max-w-2xl"
                    >
                        {{ productoRecomendado.descripcion }}
                    </p>
                </div>

                <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <p
                        class="font-mono font-extrabold text-lg sm:text-xl text-brand-primario"
                        data-testid="featured-product-price"
                    >
                        {{ precioRecomendadoFormateado }}
                    </p>
                    <span
                        v-if="recomendadoOpcionesActivas > 1"
                        class="inline-flex items-center gap-1 font-mono text-xs font-semibold text-zinc-500 dark:text-slate-400"
                        data-testid="featured-options-count"
                    >
                        <Layers class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{{ recomendadoOpcionesActivas }} opciones</span>
                    </span>
                </div>
            </div>

            <!-- Botones de acción: ancho completo debajo en móvil, alineados en columna 2 en escritorio -->
            <div class="col-span-2 sm:col-span-1 sm:col-start-2 grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2 sm:gap-3">
                <a
                    :href="detalleRecomendadoHref"
                    class="min-h-[44px] inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg bg-brand-secundario text-white px-3 sm:px-4 py-2 font-display font-bold text-xs sm:text-sm border-2 border-brand-texto dark:border-slate-500 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] hover:opacity-95 transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario touch-manipulation"
                    data-testid="featured-detail-link"
                >
                    <span class="sm:hidden">Ver más</span>
                    <span class="hidden sm:inline">Más información del artículo</span>
                    <ArrowRight class="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                </a>

                <button
                    type="button"
                    :disabled="botonRecomendadoDeshabilitado"
                    :aria-disabled="botonRecomendadoDeshabilitado"
                    :class="[
                        'min-h-[44px] inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg py-2 px-3 sm:px-4 text-xs sm:text-sm font-bold font-display transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer touch-manipulation',
                        clasesBotonRecomendado,
                    ]"
                    data-testid="featured-add-to-order"
                    @click="manejarAgregarRecomendado($event)"
                >
                    <template v-if="agotadoRecomendado">
                        <span>Agotado</span>
                    </template>
                    <template v-else-if="recomendadoTieneVariantes">
                        <SlidersHorizontal class="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                        <span class="sm:hidden">Opciones</span>
                        <span class="hidden sm:inline">Elegir opción</span>
                    </template>
                    <template v-else-if="mostrarLimiteRecomendado">
                        <CircleAlert class="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                        <span class="sm:hidden">Máx.</span>
                        <span class="hidden sm:inline">Stock máximo en carrito</span>
                    </template>
                    <template v-else-if="recienAgregadoDestacado">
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
            </div>
        </section>

        <!-- Hub de búsqueda difusa y filtros -->
        <div ref="toolbarAnchorRef">
            <CatalogSearchToolbar
                ref="toolbarRef"
                :search-query="searchQuery"
                :sugerencias="sugerencias"
                :busqueda-confirmada="busquedaConfirmada"
                :sugerencias-confirmadas="sugerenciasConfirmadas"
                :categorias="categorias"
                :categoria-seleccionada="categoriaSeleccionada"
                :subcategorias-activas="subcategoriasActivas"
                :subcategorias-seleccionadas="subcategoriasSeleccionadas"
                :criterio-orden="criterioOrden"
                :filtro-precio-preset="filtroPrecioPreset"
                :filtro-precio-activo="filtroPrecioActivo"
                :input-precio-min="inputPrecioMin"
                :input-precio-max="inputPrecioMax"
                :error-rango-precio="errorRangoPrecio"
                :mostrar-mas-filtros="mostrarMasFiltros"
                :active-chips="activeFilterChips"
                :active-filter-count="activeFilterCount"
                :total-filtered="productosFiltrados.length"
                :total-shown="productosPaginados.length"
                @update:search-query="searchQuery = $event"
                @focus-search="manejarFocusBuscador"
                @submit-search="ejecutarConfirmacionBusqueda"
                @clear-search="manejarLimpiarBusqueda"
                @apply-suggestion="aplicarSugerencia"
                @select-category="seleccionarCategoria"
                @select-subcategory="seleccionarSubcategoria"
                @select-sort="seleccionarOrden"
                @toggle-more-filters="conmutarMasFiltros"
                @open-mobile-filters="mobileSheetOpen = true"
                @select-price-preset="manejarSeleccionPresetPrecio"
                @update:input-precio-min="inputPrecioMin = $event"
                @update:input-precio-max="inputPrecioMax = $event"
                @apply-price-range="manejarAplicarRangoPrecio"
                @clear-price="manejarLimpiarPrecio"
                @remove-chip="handleRemoveActiveChip"
                @reset-all="manejarRestablecerTodo"
            />
        </div>

        <!-- Ancla para scroll suave hacia resultados -->
        <div id="catalog-results-grid" ref="resultsSectionRef" class="scroll-mt-24">
            <!-- Estado de carga -->
            <div
                v-if="pending && productos.length === 0"
                class="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6"
                aria-busy="true"
                aria-label="Cargando catálogo"
            >
                <div
                    v-for="n in 4"
                    :key="n"
                    class="h-80 bg-white dark:bg-slate-800/80 rounded-xl border border-zinc-200 dark:border-slate-700 shadow-sm animate-pulse p-4 flex flex-col justify-between"
                >
                    <div class="aspect-square rounded-lg bg-zinc-100 dark:bg-slate-700/60" />
                    <div class="h-4 rounded bg-zinc-100 dark:bg-slate-700/60 w-3/4 mt-3" />
                    <div class="h-8 rounded-lg bg-zinc-100 dark:bg-slate-700/60 w-full mt-2" />
                </div>
            </div>

            <!-- Rejilla Mobile-First del catálogo (2 cols móvil, 3 cols md, 4 cols lg) -->
            <section
                v-else-if="productosPaginados.length > 0"
                aria-label="Lista de productos del catálogo"
            >
                <div
                    class="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6"
                    data-testid="product-grid"
                >
                    <ProductCard
                        v-for="prod in productosPaginados"
                        :key="prod._id"
                        :producto="prod"
                        :umbral-stock-bajo="umbralStockBajo"
                    />
                </div>

                <!-- Controles de paginación táctiles (RF-19) -->
                <nav
                    v-if="totalPaginas > 1"
                    class="mt-8 flex flex-wrap items-center justify-center gap-2 sm:gap-3"
                    aria-label="Paginación del catálogo"
                    data-testid="catalog-pagination"
                >
                    <button
                        type="button"
                        :disabled="paginaActual <= 1"
                        class="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-zinc-50 dark:hover:bg-slate-700 text-brand-texto dark:text-slate-100 font-display text-xs font-bold border-2 border-brand-texto dark:border-slate-600 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none transition-all cursor-pointer touch-manipulation"
                        aria-label="Página anterior"
                        @click="paginaActual = Math.max(1, paginaActual - 1)"
                    >
                        <ChevronLeft class="w-4 h-4" aria-hidden="true" />
                        <span>Anterior</span>
                    </button>

                    <span class="min-h-[44px] inline-flex items-center px-4 py-2 rounded-lg bg-brand-acento text-zinc-950 font-mono text-xs font-extrabold border-2 border-zinc-950 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)]">
                        Página {{ paginaActual }} de {{ totalPaginas }}
                    </span>

                    <button
                        type="button"
                        :disabled="paginaActual >= totalPaginas"
                        class="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-zinc-50 dark:hover:bg-slate-700 text-brand-texto dark:text-slate-100 font-display text-xs font-bold border-2 border-brand-texto dark:border-slate-600 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none transition-all cursor-pointer touch-manipulation"
                        aria-label="Página siguiente"
                        @click="paginaActual = Math.min(totalPaginas, paginaActual + 1)"
                    >
                        <span>Siguiente</span>
                        <ChevronRight class="w-4 h-4" aria-hidden="true" />
                    </button>
                </nav>
            </section>

            <!-- Estado vacío con productos sugeridos -->
            <section
                v-else
                class="p-6 sm:p-8 bg-white dark:bg-slate-900/90 rounded-2xl border border-zinc-200 dark:border-slate-800 shadow-sm space-y-6 transition-colors"
                data-testid="empty-search-state"
            >
                <div class="text-center max-w-md mx-auto space-y-2">
                    <h2 class="font-display font-bold text-xl text-brand-texto dark:text-slate-100">
                        El periquito lo lamenta, no hay resultados para tu búsqueda
                    </h2>
                    <p class="font-sans text-sm text-zinc-600 dark:text-slate-300">
                        Intenta con otros términos o explora estas piezas destacadas del catálogo:
                    </p>
                    <button
                        v-if="subcategoriasSeleccionadas.length > 1"
                        type="button"
                        class="min-h-[44px] inline-flex items-center px-4 py-2 rounded-lg bg-brand-acento text-zinc-950 font-display text-xs font-bold border-2 border-brand-texto dark:border-slate-500 shadow-hard-sm hover:opacity-90 transition-opacity cursor-pointer touch-manipulation"
                        data-testid="empty-clear-subcategories"
                        @click="limpiarSubcategorias"
                    >
                        Limpiar combinación de subcategorías
                    </button>
                </div>

                <div
                    v-if="sugeridosEstadoVacio.length > 0"
                    class="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6"
                    data-testid="empty-state-suggestions"
                >
                    <ProductCard
                        v-for="sugerido in sugeridosEstadoVacio"
                        :key="sugerido._id"
                        :producto="sugerido"
                        :umbral-stock-bajo="umbralStockBajo"
                    />
                </div>
            </section>
        </div>

        <!-- Sección de Vistos Recientemente (RF-22) -->
        <RecentlyViewed
            :catalogo-productos="productos"
            :umbral-stock-bajo="umbralStockBajo"
        />

        <!-- Barra rápida fija inteligente en escritorio (fuera del flujo para evitar layout shift al hacer scroll) -->
        <Transition
            enter-active-class="transition duration-150 ease-out"
            enter-from-class="opacity-0 -translate-y-2"
            enter-to-class="opacity-100 translate-y-0"
            leave-active-class="transition duration-100 ease-in"
            leave-from-class="opacity-100 translate-y-0"
            leave-to-class="opacity-0 -translate-y-2"
        >
            <div
                v-if="showDesktopStickyBar"
                class="hidden md:block fixed top-[9.25rem] inset-x-0 z-20 px-4 sm:px-6 lg:px-8 pointer-events-none !mt-0"
                aria-label="Acceso rápido al buscador y filtros"
                data-testid="desktop-smart-sticky-bar"
            >
                <div class="max-w-7xl mx-auto flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-2 border-brand-texto dark:border-slate-500 shadow-hard-sm pointer-events-auto">
                    <button
                        type="button"
                        class="flex-1 min-h-[38px] inline-flex items-center justify-between gap-3 px-3.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-slate-800 hover:bg-zinc-200 dark:hover:bg-slate-700 text-left text-xs text-zinc-600 dark:text-slate-300 border border-zinc-300 dark:border-slate-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                        data-testid="desktop-sticky-search-trigger"
                        @click="enfocarBuscadorPrincipal"
                    >
                        <span class="inline-flex items-center gap-2 truncate">
                            <Search class="w-3.5 h-3.5 text-brand-primario shrink-0" aria-hidden="true" />
                            <span class="truncate font-medium">
                                {{ searchQuery ? `Buscando: "${searchQuery}"` : 'Buscar llaveros, pines, stickers...' }}
                            </span>
                        </span>
                        <kbd class="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-zinc-300 dark:border-slate-700 font-mono text-[10px] font-bold">
                            Ctrl + K
                        </kbd>
                    </button>

                    <div class="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            class="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-acento text-zinc-950 font-display text-xs font-bold border border-zinc-950 hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                            data-testid="desktop-sticky-filters-trigger"
                            @click="abrirFiltrosDesdeSticky"
                        >
                            <SlidersHorizontal class="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Filtros{{ activeFilterCount > 0 ? ` (${activeFilterCount})` : '' }}</span>
                        </button>

                        <button
                            v-if="activeFilterChips.length > 0"
                            type="button"
                            class="min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-bold text-brand-secundario hover:text-brand-primario hover:underline cursor-pointer"
                            data-testid="desktop-sticky-reset"
                            @click="manejarRestablecerTodo"
                        >
                            Restablecer
                        </button>
                    </div>
                </div>
            </div>
        </Transition>

        <!-- Píldora flotante inferior en móvil para zona del pulgar (Opción 2) -->
        <MobileFloatingFilterBar
            :visible="showFloatingPill && !mobileSheetOpen"
            :active-filter-count="activeFilterCount"
            :has-search-query="Boolean(searchQuery.trim())"
            @focus-search="enfocarBuscadorPrincipal"
            @open-filters="mobileSheetOpen = true"
        />

        <!-- Bottom Sheet unificado de filtros y orden en móvil/táctil (Opción 1) -->
        <MobileFilterSheet
            :open="mobileSheetOpen"
            :categorias="categorias"
            :selected-category="categoriaSeleccionada"
            :subcategorias-activas="subcategoriasActivas"
            :selected-subcategories="subcategoriasSeleccionadas"
            :sort-value="criterioOrden"
            :price-preset="filtroPrecioPreset"
            :price-active="filtroPrecioActivo"
            :min-price="inputPrecioMin"
            :max-price="inputPrecioMax"
            :price-error="errorRangoPrecio"
            :results-count="productosFiltrados.length"
            :active-filter-count="activeFilterCount"
            @close="mobileSheetOpen = false"
            @select-category="seleccionarCategoria"
            @select-subcategory="seleccionarSubcategoria"
            @select-sort="seleccionarOrden"
            @select-price-preset="manejarSeleccionPresetPrecio"
            @update:min-price="inputPrecioMin = $event"
            @update:max-price="inputPrecioMax = $event"
            @apply-price-range="manejarAplicarRangoPrecio"
            @clear-price="manejarLimpiarPrecio"
            @reset-all="manejarRestablecerTodo"
        />
    </div>
</template>
