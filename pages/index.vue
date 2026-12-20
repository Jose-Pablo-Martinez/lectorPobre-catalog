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
import CatalogEmptyState from '~/components/CatalogEmptyState.vue';
import CatalogPagination from '~/components/CatalogPagination.vue';
import CatalogSearchToolbar from '~/components/CatalogSearchToolbar.vue';
import FeaturedProductCard from '~/components/FeaturedProductCard.vue';
import MobileFloatingFilterBar from '~/components/MobileFloatingFilterBar.vue';
import ProductCard from '~/components/ProductCard.vue';
import ProductCardSkeleton from '~/components/ProductCardSkeleton.vue';
import RecentlyViewed from '~/components/RecentlyViewed.vue';
import { defineAsyncOverlay } from '~/composables/ui/asyncOverlay';
import { isDesktopViewport } from '~/composables/ui/viewportBreakpoints';

const DesktopStickySearchBar = defineAsyncOverlay(
    () => import('~/components/DesktopStickySearchBar.vue')
);
const MobileFilterSheet = defineAsyncOverlay(
    () => import('~/components/MobileFilterSheet.vue')
);
import {
    buildActiveFilterChips,
    countActiveFilters,
    type ActiveFilterChip,
} from '~/composables/catalog/activeFilterChips';
import {
    parseSubcategoryFilterParam,
    resolverCriterioOrden,
    validatePriceRange,
    type CriterioOrdenCatalogo,
    type FiltroPrecioPreset,
} from '~/composables/catalog/catalogFilters';
import { PRICE_FILTER_MESSAGES } from '~/composables/ui/userMessages';
import { useSmartStickyBar } from '~/composables/catalog/useSmartStickyBar';
import type { Suggestion } from '~/composables/search/types';
import { useAnalytics } from '~/composables/useAnalytics';
import { useCart } from '~/composables/useCart';
import { useCatalog } from '~/composables/useCatalog';
import { useRecentlyViewed } from '~/composables/useRecentlyViewed';
import { buildWebsiteJsonLd } from '~/composables/useStructuredData';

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

const { reconcileWithCatalog } = useCart();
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

const inputPrecioMin = ref<string | number>('');
const inputPrecioMax = ref<string | number>('');
const errorRangoPrecio = ref('');
const mostrarMasFiltros = ref(false);
const mobileSheetOpen = ref(false);
const hasOpenedMobileSheet = ref(false);

watch(mobileSheetOpen, (open) => {
    if (open) hasOpenedMobileSheet.value = true;
});

const enfocarBuscadorPrincipal = (): void => {
    toolbarRef.value?.focusSearchInput();
};

const { showFloatingPill, showDesktopStickyBar } = useSmartStickyBar({
    anchorRef: toolbarAnchorRef,
    onFocusSearch: enfocarBuscadorPrincipal,
});

const hasShownDesktopSticky = ref(false);
watch(showDesktopStickyBar, (visible) => {
    if (visible) hasShownDesktopSticky.value = true;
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

const umbralStockBajo = computed<number>(
    () => configGlobal.value?.umbralStockBajo ?? 5
);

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
    if (!isDesktopViewport()) {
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
    const mensajeError = validatePriceRange(inputPrecioMin.value, inputPrecioMax.value);
    if (mensajeError) {
        errorRangoPrecio.value = mensajeError;
        return;
    }
    errorRangoPrecio.value = '';
    const aplicado = aplicarRangoPrecioPersonalizado(
        inputPrecioMin.value,
        inputPrecioMax.value
    );
    if (!aplicado) {
        errorRangoPrecio.value = PRICE_FILTER_MESSAGES.invalidAmount;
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
    <div class="space-y-4 sm:space-y-7 pb-20 desktop:pb-0" data-testid="catalog-page">
        <!-- Hero Banner compacto para mantener buscador y recomendación visibles (Opción A) -->
        <section
            class="rounded-2xl bg-gradient-to-r from-blue-50/50 via-white to-pink-50/50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 border border-zinc-200 dark:border-slate-800 p-3 short:p-2.5 tablet:p-5 desktop:p-6 shadow-sm relative overflow-hidden transition-colors"
            aria-labelledby="catalog-hero-heading"
        >
            <div class="max-w-3xl">
                <h1
                    id="catalog-hero-heading"
                    class="font-display font-extrabold text-lg short:text-base tablet:text-2xl desktop:text-4xl text-zinc-900 dark:text-slate-100 tracking-tight leading-snug"
                >
                    ¡Piezas de arte e ilustración originales, artesanales y semiartesanales!
                </h1>

                <p class="hidden tablet:block desktop:block font-sans text-zinc-600 dark:text-slate-300 text-sm tablet:text-base desktop:text-base max-w-2xl mt-2 leading-relaxed">
                    Arma tu lista de artículos agregando tus piezas favoritas del catálogo al carrito y envíala por WhatsApp para confirmar existencias y entrega.
                </p>
            </div>
        </section>

        <!-- Sección de Producto Recomendado / Destacado: primero para enganchar (PC y móvil), oculto al filtrar -->
        <FeaturedProductCard
            v-if="mostrarProductoDestacado && productoRecomendado"
            :producto="productoRecomendado"
            :motivo-recomendacion="motivoRecomendacion"
            :umbral-stock-bajo="umbralStockBajo"
        />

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
        <div id="catalog-results-grid" ref="resultsSectionRef" class="scroll-mt-[var(--lp-header-offset,5.25rem)]">
            <!-- Estado de carga progresiva en 8 tarjetas espejo para evitar CLS -->
            <section
                v-if="pending && productos.length === 0"
                class="relative grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6"
                aria-busy="true"
                aria-label="Cargando catálogo"
                data-testid="catalog-loading-skeleton"
            >
                <output class="sr-only">Cargando catálogo de productos...</output>
                <ProductCardSkeleton v-for="n in 8" :key="n" />
            </section>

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
                        v-for="(prod, index) in productosPaginados"
                        :key="prod._id"
                        :producto="prod"
                        :umbral-stock-bajo="umbralStockBajo"
                        :priority="paginaActual === 1 && index < 2"
                    />
                </div>

                <!-- Controles de paginación táctiles (RF-19) -->
                <CatalogPagination
                    v-model:current-page="paginaActual"
                    :total-pages="totalPaginas"
                />
            </section>

            <!-- Estado vacío con productos sugeridos -->
            <CatalogEmptyState
                v-else
                :suggested-products="sugeridosEstadoVacio"
                :selected-subcategories-count="subcategoriasSeleccionadas.length"
                :umbral-stock-bajo="umbralStockBajo"
                @clear-subcategories="limpiarSubcategorias"
            />
        </div>

        <!-- Sección de Vistos Recientemente (RF-22) -->
        <RecentlyViewed
            :catalogo-productos="productos"
            :umbral-stock-bajo="umbralStockBajo"
        />

        <!-- Barra rápida fija inteligente en escritorio (diferida hasta hacer scroll) -->
        <DesktopStickySearchBar
            v-if="hasShownDesktopSticky"
            :visible="showDesktopStickyBar"
            :search-query="searchQuery"
            :active-filter-count="activeFilterCount"
            :has-active-chips="activeFilterChips.length > 0"
            @focus-search="enfocarBuscadorPrincipal"
            @open-filters="abrirFiltrosDesdeSticky"
            @reset-all="manejarRestablecerTodo"
        />

        <!-- Píldora flotante inferior en móvil para zona del pulgar (Opción 2) -->
        <MobileFloatingFilterBar
            :visible="showFloatingPill && !mobileSheetOpen"
            :active-filter-count="activeFilterCount"
            :has-search-query="Boolean(searchQuery.trim())"
            @focus-search="enfocarBuscadorPrincipal"
            @open-filters="mobileSheetOpen = true"
        />

        <!-- Bottom Sheet unificado de filtros y orden en móvil/táctil (diferido al primer clic) -->
        <MobileFilterSheet
            v-if="hasOpenedMobileSheet"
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
