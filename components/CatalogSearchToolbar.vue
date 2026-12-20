<!--
  @file CatalogSearchToolbar.vue
  @description High-contrast Neo-Pop search and filter hub for desktop, tablet, and mobile.
  Combines prominent search input with explicit submit button (Baymard), WAI-ARIA combobox
  autocomplete, category carousel with mobile overflow fade cue, nested desktop subcategory tray,
  mobile drill-down/bottom-sheet trigger, and removable active filter chips.
  @satisfies RF-04, RF-18, RF-23, RNF-05, RNF-07
-->
<script setup lang="ts">
import { computed, ref } from 'vue';
import {
    ArrowLeft,
    ArrowRight,
    ChevronDown,
    CornerDownRight,
    Filter,
    Search,
    SlidersHorizontal,
    Tag,
    X,
} from 'lucide-vue-next';
import ActiveFilterChips from '~/components/ActiveFilterChips.vue';
import BaseSelect from '~/components/BaseSelect.vue';
import PriceFilterPanel from '~/components/PriceFilterPanel.vue';
import SubcategoryChipsList from '~/components/SubcategoryChipsList.vue';
import type { ActiveFilterChip } from '~/composables/catalog/activeFilterChips';
import {
    OPCIONES_ORDEN_CATALOGO,
    type FiltroPrecioPreset,
} from '~/composables/catalog/catalogFilters';
import type { Suggestion } from '~/composables/search/types';
import type { Categoria, CriterioOrdenCatalogo, Subcategoria } from '~/types/sanity';

export interface CatalogSearchToolbarProps {
    searchQuery: string;
    sugerencias: readonly Suggestion[];
    busquedaConfirmada: string;
    sugerenciasConfirmadas: readonly Suggestion[];
    categorias: readonly Categoria[];
    categoriaSeleccionada: string;
    subcategoriasActivas: readonly Subcategoria[];
    subcategoriasSeleccionadas: readonly string[];
    criterioOrden: CriterioOrdenCatalogo;
    filtroPrecioPreset: FiltroPrecioPreset;
    filtroPrecioActivo: boolean;
    inputPrecioMin: string | number;
    inputPrecioMax: string | number;
    errorRangoPrecio: string;
    mostrarMasFiltros: boolean;
    activeChips: readonly ActiveFilterChip[];
    activeFilterCount: number;
    totalFiltered: number;
    totalShown: number;
}

const props = defineProps<CatalogSearchToolbarProps>();

const emit = defineEmits<{
    'update:searchQuery': [value: string];
    focusSearch: [];
    submitSearch: [];
    clearSearch: [];
    applySuggestion: [suggestion: Suggestion];
    selectCategory: [value: string];
    selectSubcategory: [value: string];
    selectSort: [value: CriterioOrdenCatalogo];
    toggleMoreFilters: [];
    openMobileFilters: [];
    selectPricePreset: [preset: FiltroPrecioPreset];
    'update:inputPrecioMin': [value: string | number];
    'update:inputPrecioMax': [value: string | number];
    applyPriceRange: [];
    clearPrice: [];
    removeChip: [chip: ActiveFilterChip];
    resetAll: [];
}>();

const mostrarDropdownSugerencias = ref(false);
const indiceSugerenciaActiva = ref(-1);
const searchInputRef = ref<HTMLInputElement | null>(null);

const listboxAbierto = computed<boolean>(
    () =>
        mostrarDropdownSugerencias.value &&
        props.searchQuery.trim().length > 0 &&
        props.sugerencias.length > 0
);

const idSugerenciaActiva = computed<string | undefined>(() => {
    if (
        !listboxAbierto.value ||
        indiceSugerenciaActiva.value < 0 ||
        indiceSugerenciaActiva.value >= props.sugerencias.length
    ) {
        return undefined;
    }
    return `search-suggestion-${indiceSugerenciaActiva.value}`;
});

const tieneSubcategoriasActivas = computed<boolean>(
    () => Boolean(props.categoriaSeleccionada) && props.subcategoriasActivas.length > 0
);

const nombreCategoriaActiva = computed<string>(() => {
    const active = props.categorias.find(
        (cat) => (cat.slug?.current ?? cat.nombre) === props.categoriaSeleccionada
    );
    return active?.nombre ?? props.categoriaSeleccionada;
});

const handleSearchInput = (ev: Event): void => {
    emit('update:searchQuery', (ev.target as HTMLInputElement).value);
};

const handleFocusInput = (): void => {
    mostrarDropdownSugerencias.value = true;
    emit('focusSearch');
};

const handleBlurInput = (): void => {
    setTimeout(() => {
        mostrarDropdownSugerencias.value = false;
        indiceSugerenciaActiva.value = -1;
    }, 180);
};

const closeDropdown = (): void => {
    mostrarDropdownSugerencias.value = false;
    indiceSugerenciaActiva.value = -1;
};

const submitCurrentSearch = (): void => {
    closeDropdown();
    searchInputRef.value?.blur();
    emit('submitSearch');
};

const selectSuggestion = (suggestion: Suggestion): void => {
    closeDropdown();
    emit('applySuggestion', suggestion);
};

const clearCurrentSearch = (): void => {
    closeDropdown();
    emit('clearSearch');
};

const moveActiveSuggestion = (delta: number): void => {
    const total = props.sugerencias.length;
    if (total === 0) return;
    indiceSugerenciaActiva.value =
        (indiceSugerenciaActiva.value + delta + total) % total;
};

const handleSearchKeydown = (ev: KeyboardEvent): void => {
    if (ev.key === 'Enter') {
        ev.preventDefault();
        if (listboxAbierto.value && indiceSugerenciaActiva.value >= 0) {
            const chosen = props.sugerencias[indiceSugerenciaActiva.value];
            if (chosen) {
                selectSuggestion(chosen);
                return;
            }
        }
        submitCurrentSearch();
        return;
    }

    if (!listboxAbierto.value) {
        if (ev.key === 'Escape' && props.searchQuery) {
            clearCurrentSearch();
        }
        return;
    }

    if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        moveActiveSuggestion(1);
    } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        moveActiveSuggestion(-1);
    } else if (ev.key === 'Escape') {
        ev.preventDefault();
        closeDropdown();
    }
};

const focusSearchInput = (): void => {
    searchInputRef.value?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    searchInputRef.value?.focus?.();
};

defineExpose({
    focusSearchInput,
});
</script>

<template>
    <section
        class="p-3 tablet:p-4 desktop:p-4 bg-white dark:bg-slate-900/95 rounded-2xl border border-zinc-300 dark:border-slate-700 tablet:border-2 tablet:border-brand-texto tablet:dark:border-slate-600 tablet:shadow-hard-sm dark:tablet:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] desktop:border-2 desktop:border-brand-texto desktop:dark:border-slate-600 shadow-sm desktop:shadow-hard-sm dark:desktop:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] space-y-2.5 tablet:space-y-3 desktop:space-y-3 transition-colors min-w-0"
        aria-label="Buscador y filtros del catálogo"
        data-testid="catalog-search-toolbar"
    >
        <!-- Buscador limpio con Ctrl+K interno, envío explícito y botón Filtros directo en móvil (RF-18, RF-23) -->
        <div class="relative min-w-0">
            <label for="catalog-search-input" class="sr-only">
                Buscar productos por nombre, categoría o palabra clave
            </label>

            <div class="flex items-center gap-2 min-w-0">
                <div class="relative flex-1 flex items-center min-w-0">
                    <Search
                        class="w-4 h-4 text-brand-secundario absolute left-3.5 pointer-events-none"
                        aria-hidden="true"
                    />
                    <input
                        id="catalog-search-input"
                        ref="searchInputRef"
                        :value="searchQuery"
                        type="search"
                        role="combobox"
                        aria-autocomplete="list"
                        :aria-expanded="listboxAbierto"
                        aria-controls="search-suggestions-listbox"
                        :aria-activedescendant="idSugerenciaActiva"
                        placeholder="Busca llaveros, pines, stickers..."
                        :class="[
                            'w-full min-w-0 min-h-[44px] tablet:min-h-[50px] pl-10 py-2 rounded-xl border-2 border-brand-texto/70 dark:border-slate-600 focus:border-brand-secundario focus:ring-2 focus:ring-brand-secundario/20 bg-zinc-50/80 dark:bg-slate-800 text-zinc-900 dark:text-slate-100 placeholder-zinc-500 dark:placeholder-slate-400 font-sans text-base desktop:text-sm focus:outline-none transition-all',
                            searchQuery ? 'pr-[4.75rem] desktop:pr-11' : 'pr-3 desktop-keyboard:pr-20',
                        ]"
                        data-testid="search-input"
                        @input="handleSearchInput"
                        @focus="handleFocusInput"
                        @blur="handleBlurInput"
                        @keydown="handleSearchKeydown"
                    />

                    <!-- Atajo de teclado incrustado dentro del input cuando está vacío (0 px extra) -->
                    <kbd
                        v-if="!searchQuery"
                        class="hidden desktop-keyboard:inline-flex items-center pointer-events-none absolute right-2.5 px-1.5 py-0.5 rounded border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[10px] font-bold text-zinc-500 dark:text-slate-400"
                        data-testid="search-shortcut-hint"
                    >
                        Ctrl K
                    </kbd>

                    <!-- Acciones internas al escribir: limpiar + enviar compacto en móvil -->
                    <div
                        v-else
                        class="absolute right-1 flex items-center gap-0.5"
                    >
                        <button
                            type="button"
                            class="p-1.5 min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:text-slate-400 dark:hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario rounded-lg cursor-pointer touch-manipulation"
                            aria-label="Limpiar búsqueda"
                            data-testid="clear-search-button"
                            @click="clearCurrentSearch"
                        >
                            <X class="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                            type="button"
                            class="desktop:hidden min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg bg-brand-secundario text-white hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer touch-manipulation"
                            aria-label="Ejecutar búsqueda"
                            data-testid="mobile-search-submit-button"
                            @click="submitCurrentSearch"
                        >
                            <ArrowRight class="w-4 h-4" aria-hidden="true" />
                        </button>
                    </div>
                </div>

                <!-- Móvil y tableta (< desktop): botón compacto de Filtros junto al buscador -->
                <button
                    type="button"
                    class="desktop:hidden min-h-[44px] tablet:min-h-[50px] shrink-0 inline-flex items-center justify-center gap-1.5 tablet:gap-2 px-3 tablet:px-6 py-2 rounded-xl text-xs tablet:text-base font-display font-bold border-2 transition-all touch-manipulation cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                    :class="
                        activeFilterCount > 0
                            ? 'bg-brand-secundario/10 dark:bg-brand-secundario/20 border-brand-secundario text-brand-secundario'
                            : 'bg-white dark:bg-slate-800 hover:bg-zinc-100 dark:hover:bg-slate-700 text-brand-texto dark:text-slate-100 border-brand-texto/70 dark:border-slate-600'
                    "
                    aria-label="Abrir filtros"
                    data-testid="mobile-open-filters-button"
                    @click="emit('openMobileFilters')"
                >
                    <SlidersHorizontal class="w-4 h-4 tablet:w-5 tablet:h-5 shrink-0" aria-hidden="true" />
                    <span>Filtros</span>
                    <span
                        v-if="activeFilterCount > 0"
                        class="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1 rounded-full bg-brand-acento text-zinc-950 font-mono text-[10px] font-extrabold border border-zinc-950"
                        data-testid="mobile-filters-badge"
                    >
                        {{ activeFilterCount }}
                    </span>
                </button>

                <!-- Escritorio (desktop): botón explícito Buscar -->
                <button
                    type="button"
                    class="hidden desktop:inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-brand-primario text-white font-display font-bold text-sm border-2 border-brand-texto dark:border-slate-400 shadow-hard-sm hover:opacity-95 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                    aria-label="Buscar productos"
                    data-testid="search-submit-button"
                    @click="submitCurrentSearch"
                >
                    <span>Buscar</span>
                </button>
            </div>

            <!-- Lista desplegable de autocompletado -->
            <ul
                v-if="listboxAbierto"
                id="search-suggestions-listbox"
                aria-label="Sugerencias de búsqueda"
                class="absolute z-30 left-0 right-0 mt-1.5 bg-white dark:bg-slate-800 rounded-xl border-2 border-brand-texto dark:border-slate-600 shadow-hard dark:shadow-[4px_4px_0px_rgba(0,0,0,0.6)] divide-y divide-zinc-100 dark:divide-slate-700/60 max-h-64 overflow-y-auto"
                data-testid="search-suggestions"
            >
                <li
                    v-for="(sug, index) in sugerencias"
                    :key="`${sug.type}-${sug.label}-${index}`"
                >
                    <button
                        :id="`search-suggestion-${index}`"
                        type="button"
                        class="w-full text-left px-4 py-2.5 min-h-[44px] flex items-center justify-between gap-2 font-sans text-sm transition-colors focus-visible:outline-none cursor-pointer"
                        :class="
                            index === indiceSugerenciaActiva
                                ? 'bg-brand-acento text-zinc-950 font-bold'
                                : 'hover:bg-zinc-50 dark:hover:bg-slate-700 text-brand-texto dark:text-slate-100'
                        "
                        @mousedown.prevent="selectSuggestion(sug)"
                    >
                        <span class="truncate">{{ sug.label }}</span>
                        <span class="rounded-full font-mono text-[11px] font-bold uppercase px-2.5 py-0.5 border border-brand-texto dark:border-slate-600 bg-white dark:bg-slate-700 text-brand-texto dark:text-slate-200 shrink-0">
                            {{ sug.type === 'categoria' ? 'Categoría' : 'Producto' }}
                        </span>
                    </button>
                </li>
            </ul>

            <!-- Sugerencias guardadas tras confirmar búsqueda con Enter/Buscar -->
            <div
                v-if="!listboxAbierto && busquedaConfirmada && sugerenciasConfirmadas.length > 0"
                class="mt-2.5 flex flex-wrap items-center gap-2"
                aria-label="Sugerencias guardadas de tu búsqueda"
                data-testid="confirmed-search-suggestions"
            >
                <span class="font-mono text-[11px] font-bold uppercase text-zinc-500 dark:text-slate-400 shrink-0">
                    Sugerencias relacionadas:
                </span>
                <template
                    v-for="(sug, index) in sugerenciasConfirmadas"
                    :key="`saved-${sug.type}-${sug.label}-${index}`"
                >
                    <NuxtLink
                        v-if="sug.type === 'producto' && sug.slug"
                        :to="`/product/${encodeURIComponent(sug.slug)}`"
                        class="min-h-[44px] desktop:min-h-[32px] pointer-coarse:min-h-[44px] inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 desktop:py-1 text-xs font-medium bg-zinc-100 dark:bg-slate-800 hover:bg-brand-acento dark:hover:bg-brand-acento text-brand-texto dark:text-slate-200 hover:text-zinc-950 border border-zinc-300 dark:border-slate-700 transition-colors touch-manipulation"
                    >
                        <span class="truncate max-w-[calc(100vw-5rem)] desktop:max-w-[220px]">{{ sug.label }}</span>
                    </NuxtLink>
                    <button
                        v-else
                        type="button"
                        class="min-h-[44px] desktop:min-h-[32px] pointer-coarse:min-h-[44px] inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 desktop:py-1 text-xs font-medium bg-zinc-100 dark:bg-slate-800 hover:bg-brand-secundario hover:text-white text-brand-texto dark:text-slate-200 border border-zinc-300 dark:border-slate-700 transition-colors cursor-pointer touch-manipulation"
                        @click="selectSuggestion(sug)"
                    >
                        <span class="truncate max-w-[calc(100vw-5rem)] desktop:max-w-[220px]">{{ sug.label }}</span>
                    </button>
                </template>
            </div>
        </div>

        <!-- Carrusel táctil de categorías con indicador visual de desbordamiento en móvil -->
        <div class="relative">
            <fieldset
                :class="tieneSubcategoriasActivas ? 'hidden desktop:flex' : 'flex'"
                class="items-center gap-2 overflow-x-auto desktop:flex-wrap no-scrollbar py-1 pr-6 desktop:pr-0 m-0 border-0 min-w-0"
                aria-label="Filtrar por categoría"
            >
                <span class="sr-only desktop:not-sr-only desktop:inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-zinc-600 dark:text-slate-400 mr-1 shrink-0">
                    <Filter class="w-3.5 h-3.5 text-brand-secundario" aria-hidden="true" />
                    <span>Categorías:</span>
                </span>

                <button
                    type="button"
                    :aria-pressed="categoriaSeleccionada === ''"
                    class="min-h-[44px] tablet:min-h-[48px] desktop:min-h-[36px] pointer-coarse:min-h-[44px] shrink-0 rounded-full px-4 tablet:px-5 py-1.5 text-xs tablet:text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer touch-manipulation"
                    :class="
                        categoriaSeleccionada === ''
                            ? 'bg-brand-secundario text-white border-2 border-brand-texto dark:border-slate-500 shadow-hard-sm dark:shadow-[2px_2px_0px_rgba(0,0,0,0.6)] font-bold'
                            : 'bg-zinc-100 dark:bg-slate-800 hover:bg-zinc-200 dark:hover:bg-slate-700 text-zinc-700 dark:text-slate-200 border border-zinc-300 dark:border-slate-700'
                    "
                    data-testid="category-chip-all"
                    @click="emit('selectCategory', '')"
                >
                    Todas
                </button>

                <button
                    v-for="cat in categorias"
                    :key="cat._id"
                    type="button"
                    :aria-pressed="categoriaSeleccionada === (cat.slug?.current ?? cat.nombre)"
                    class="min-h-[44px] tablet:min-h-[48px] desktop:min-h-[36px] pointer-coarse:min-h-[44px] shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 tablet:px-5 py-1.5 text-xs tablet:text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer touch-manipulation"
                    :class="
                        categoriaSeleccionada === (cat.slug?.current ?? cat.nombre)
                            ? 'bg-brand-secundario text-white border-2 border-brand-texto dark:border-slate-500 shadow-hard-sm dark:shadow-[2px_2px_0px_rgba(0,0,0,0.6)] font-bold'
                            : 'bg-zinc-100 dark:bg-slate-800 hover:bg-zinc-200 dark:hover:bg-slate-700 text-zinc-700 dark:text-slate-200 border border-zinc-300 dark:border-slate-700'
                    "
                    :data-testid="`category-chip-${cat.slug?.current ?? cat.nombre}`"
                    @click="emit('selectCategory', cat.slug?.current ?? cat.nombre)"
                >
                    <Tag class="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{{ cat.nombre }}</span>
                </button>
            </fieldset>

            <!-- Degradado visual derecho en móvil y tableta indicando contenido desplazable -->
            <div
                v-if="!tieneSubcategoriasActivas"
                class="desktop:hidden pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-white dark:from-slate-900 to-transparent"
                aria-hidden="true"
                data-testid="category-scroll-fade"
            />
        </div>

        <!-- Móvil y tableta (< desktop): Drill-down en una sola fila con breadcrumb -->
        <div v-if="tieneSubcategoriasActivas" class="relative desktop:hidden">
            <fieldset
                class="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 pr-6 m-0 p-0 border-0 min-w-0"
                aria-label="Filtrar por subcategoría en móvil"
                data-testid="mobile-subcategory-drilldown"
            >
                <button
                    type="button"
                    class="min-h-[44px] tablet:min-h-[48px] shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 tablet:px-5 py-1.5 text-xs tablet:text-sm font-semibold bg-zinc-100 dark:bg-slate-800 hover:bg-zinc-200 dark:hover:bg-slate-700 text-zinc-700 dark:text-slate-200 border border-zinc-300 dark:border-slate-700 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer touch-manipulation"
                    aria-label="Volver a todas las categorías"
                    data-testid="mobile-drilldown-back"
                    @click="emit('selectCategory', '')"
                >
                    <ArrowLeft class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Todas</span>
                </button>

                <span class="font-mono text-xs text-zinc-400 dark:text-slate-500 shrink-0" aria-hidden="true">/</span>

                <button
                    type="button"
                    :aria-pressed="subcategoriasSeleccionadas.length === 0"
                    class="min-h-[44px] tablet:min-h-[48px] shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 tablet:px-5 py-1.5 text-xs tablet:text-sm font-bold bg-brand-secundario text-white border-2 border-brand-texto dark:border-slate-500 shadow-hard-sm dark:shadow-[2px_2px_0px_rgba(0,0,0,0.6)] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer touch-manipulation"
                    data-testid="mobile-drilldown-parent"
                    @click="emit('selectSubcategory', '')"
                >
                    <Tag class="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{{ nombreCategoriaActiva }}</span>
                </button>

                <span class="h-5 w-px bg-zinc-300 dark:bg-slate-700 shrink-0 mx-0.5" aria-hidden="true" />

                <SubcategoryChipsList
                    :subcategorias="subcategoriasActivas"
                    :selected="subcategoriasSeleccionadas"
                    test-id-prefix="mobile-subcategory-chip"
                    size="md"
                    @select="emit('selectSubcategory', $event)"
                />
            </fieldset>
            <div
                class="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-white dark:from-slate-900 to-transparent"
                aria-hidden="true"
            />
        </div>

        <!-- Escritorio (md+): Bandeja contextual conectada -->
        <Transition
            enter-active-class="transition duration-150 ease-out"
            enter-from-class="opacity-0 -translate-y-1"
            enter-to-class="opacity-100 translate-y-0"
            leave-active-class="transition duration-100 ease-in"
            leave-from-class="opacity-100 translate-y-0"
            leave-to-class="opacity-0 -translate-y-1"
        >
            <div
                v-if="tieneSubcategoriasActivas"
                class="hidden desktop:block ml-2 pl-4 pr-3 py-2.5 rounded-r-xl rounded-bl-xl bg-zinc-50/90 dark:bg-slate-800/60 border border-zinc-200 dark:border-slate-700/80 border-l-4 border-l-brand-acento transition-colors"
                data-testid="subcategory-nested-tray"
            >
                <fieldset
                    class="flex flex-wrap items-center gap-2 m-0 p-0 border-0 min-w-0"
                    aria-label="Filtrar por subcategoría"
                    data-testid="subcategory-filter-bar"
                >
                    <span class="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-zinc-600 dark:text-slate-300 mr-1 shrink-0">
                        <CornerDownRight class="w-3.5 h-3.5 text-brand-secundario shrink-0" aria-hidden="true" />
                        <span>En {{ nombreCategoriaActiva }}:</span>
                    </span>

                    <SubcategoryChipsList
                        :subcategorias="subcategoriasActivas"
                        :selected="subcategoriasSeleccionadas"
                        test-id-prefix="subcategory-chip"
                        size="sm"
                        @select="emit('selectSubcategory', $event)"
                    />
                </fieldset>
            </div>
        </Transition>

        <!-- Controles secundarios SOLO en escritorio (desktop): en móvil/tableta viven en el Bottom Sheet -->
        <div class="hidden desktop:block space-y-3 pt-2.5 border-t border-zinc-200/80 dark:border-slate-800 min-w-0">
            <div class="flex items-center justify-between gap-3 min-w-0">
                <!-- Escritorio (sm+): despliega panel de presupuesto inline -->
                <button
                    type="button"
                    :aria-expanded="mostrarMasFiltros"
                    aria-controls="catalog-more-filters-panel"
                    class="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all touch-manipulation cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                    :class="
                        mostrarMasFiltros || filtroPrecioActivo
                            ? 'bg-brand-secundario/10 dark:bg-brand-secundario/20 border-2 border-brand-secundario text-brand-secundario font-bold'
                            : 'bg-zinc-100 dark:bg-slate-800 hover:bg-zinc-200 dark:hover:bg-slate-700 text-zinc-700 dark:text-slate-200 border border-zinc-300 dark:border-slate-700'
                    "
                    data-testid="toggle-more-filters-button"
                    @click="emit('toggleMoreFilters')"
                >
                    <SlidersHorizontal class="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Más filtros</span>
                    <span
                        v-if="filtroPrecioActivo"
                        class="px-1.5 py-0.5 rounded-full bg-brand-acento text-zinc-950 font-mono text-[10px] font-extrabold border border-zinc-950"
                        data-testid="active-price-filter-badge"
                    >
                        Activo
                    </span>
                    <ChevronDown
                        class="w-4 h-4 shrink-0 transition-transform duration-200"
                        :class="mostrarMasFiltros ? 'rotate-180' : ''"
                        aria-hidden="true"
                    />
                </button>

                <!-- Selector de ordenación en escritorio con protección min-w-0 -->
                <div class="flex items-center gap-2 min-w-0">
                    <span class="font-mono text-[11px] font-bold uppercase text-zinc-500 dark:text-slate-400 shrink-0">
                        Ordenar por:
                    </span>
                    <BaseSelect
                        id="catalog-sort-select"
                        class="min-w-0"
                        :model-value="criterioOrden"
                        :options="OPCIONES_ORDEN_CATALOGO"
                        label="Ordenar por"
                        aria-label="Ordenar productos por"
                        test-id-prefix="catalog-sort"
                        @update:model-value="emit('selectSort', $event as CriterioOrdenCatalogo)"
                    />
                </div>
            </div>

            <!-- Panel desplegable de filtro de presupuesto en escritorio -->
            <Transition
                enter-active-class="transition duration-150 ease-out"
                enter-from-class="opacity-0 -translate-y-1"
                enter-to-class="opacity-100 translate-y-0"
                leave-active-class="transition duration-100 ease-in"
                leave-from-class="opacity-100 translate-y-0"
                leave-to-class="opacity-0 -translate-y-1"
            >
                <div
                    v-if="mostrarMasFiltros"
                    id="catalog-more-filters-panel"
                    class="rounded-xl bg-zinc-50/80 dark:bg-slate-800/50 border border-zinc-200 dark:border-slate-700/80 p-3 sm:p-4"
                    data-testid="more-filters-panel"
                >
                    <PriceFilterPanel
                        :preset="filtroPrecioPreset"
                        :price-active="filtroPrecioActivo"
                        :min-value="inputPrecioMin"
                        :max-value="inputPrecioMax"
                        :error-message="errorRangoPrecio"
                        test-id-prefix="price"
                        @select-preset="emit('selectPricePreset', $event)"
                        @update:min-value="emit('update:inputPrecioMin', $event)"
                        @update:max-value="emit('update:inputPrecioMax', $event)"
                        @apply-custom="emit('applyPriceRange')"
                        @clear="emit('clearPrice')"
                    />
                </div>
            </Transition>
        </div>

        <!-- Resumen de resultados y chips de filtros activos removibles -->
        <ActiveFilterChips
            :chips="activeChips"
            :total-filtered="totalFiltered"
            :total-shown="totalShown"
            @remove="emit('removeChip', $event)"
            @reset-all="emit('resetAll')"
        />
    </section>
</template>
