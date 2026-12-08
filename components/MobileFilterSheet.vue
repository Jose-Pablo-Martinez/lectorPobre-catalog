<!--
  @file MobileFilterSheet.vue
  @description Unified thumb-zone bottom sheet for mobile/touch filtering and sorting
  (category, subcategories AND, budget price filter, and sort order) with sticky
  results CTA and keyboard/backdrop dismissal. Reuses SubcategoryChipsList and PriceFilterPanel.
  @satisfies RF-04, RNF-05
-->
<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import { Check, SlidersHorizontal, Tag, X } from 'lucide-vue-next';
import PriceFilterPanel from '~/components/PriceFilterPanel.vue';
import SubcategoryChipsList from '~/components/SubcategoryChipsList.vue';
import { formatResultsCtaLabel } from '~/composables/catalog/activeFilterChips';
import {
    OPCIONES_ORDEN_CATALOGO,
    type FiltroPrecioPreset,
} from '~/composables/catalog/catalogFilters';
import type { Categoria, CriterioOrdenCatalogo, Subcategoria } from '~/types/sanity';

export interface MobileFilterSheetProps {
    open: boolean;
    categorias: readonly Categoria[];
    selectedCategory: string;
    subcategoriasActivas: readonly Subcategoria[];
    selectedSubcategories: readonly string[];
    sortValue: CriterioOrdenCatalogo;
    pricePreset: FiltroPrecioPreset;
    priceActive: boolean;
    minPrice: string | number;
    maxPrice: string | number;
    priceError?: string;
    resultsCount: number;
    activeFilterCount: number;
}

const props = withDefaults(defineProps<MobileFilterSheetProps>(), {
    priceError: '',
});

const emit = defineEmits<{
    close: [];
    selectCategory: [value: string];
    selectSubcategory: [value: string];
    selectSort: [value: CriterioOrdenCatalogo];
    selectPricePreset: [preset: FiltroPrecioPreset];
    'update:minPrice': [value: string | number];
    'update:maxPrice': [value: string | number];
    applyPriceRange: [];
    clearPrice: [];
    resetAll: [];
}>();

const getCategorySlug = (cat: Categoria): string => cat.slug?.current ?? cat.nombre;

const handleKeydown = (ev: KeyboardEvent): void => {
    if (ev.key === 'Escape' && props.open) {
        emit('close');
    }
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
    <Transition name="lp-sheet">
        <dialog
            v-if="open"
            open
            class="fixed inset-0 z-50 flex items-end justify-center w-full h-full max-w-none max-h-none m-0 p-0 bg-transparent border-0"
            aria-modal="true"
            aria-labelledby="mobile-filter-sheet-title"
            data-testid="mobile-filter-sheet"
        >
            <button
                type="button"
                tabindex="-1"
                aria-label="Cerrar panel de filtros"
                class="lp-overlay-backdrop fixed inset-0 bg-zinc-950/50 backdrop-blur-[2px] cursor-default"
                data-testid="mobile-filter-sheet-backdrop"
                @click="emit('close')"
            ></button>

            <aside
                class="lp-sheet-panel relative z-10 w-full max-w-full min-w-0 max-h-[88vh] bg-white dark:bg-slate-900 text-brand-texto dark:text-slate-100 rounded-t-2xl border-t-2 border-x-2 border-brand-texto dark:border-slate-600 shadow-2xl flex flex-col overflow-hidden"
            >
            <!-- Cabecera del Bottom Sheet -->
            <header class="px-4 pt-2.5 pb-3 border-b border-zinc-200 dark:border-slate-800 shrink-0 min-w-0">
                <div
                    class="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-zinc-300 dark:bg-slate-700"
                    aria-hidden="true"
                />
                <div class="flex items-center justify-between gap-2 min-w-0">
                    <div class="flex items-center gap-2 min-w-0">
                        <SlidersHorizontal class="w-4 h-4 text-brand-secundario shrink-0" aria-hidden="true" />
                        <h2
                            id="mobile-filter-sheet-title"
                            class="font-display font-extrabold text-base text-brand-texto dark:text-slate-100 truncate"
                        >
                            Filtros
                        </h2>
                        <span
                            v-if="activeFilterCount > 0"
                            class="px-2 py-0.5 rounded-full bg-brand-acento text-zinc-950 font-mono text-[11px] font-extrabold border border-zinc-950 shrink-0"
                            data-testid="mobile-filter-sheet-count"
                        >
                            {{ activeFilterCount }}
                        </span>
                    </div>

                    <button
                        type="button"
                        class="min-w-[44px] min-h-[44px] shrink-0 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                        aria-label="Cerrar panel de filtros"
                        data-testid="mobile-filter-sheet-close"
                        @click="emit('close')"
                    >
                        <X class="w-5 h-5" aria-hidden="true" />
                    </button>
                </div>
            </header>

            <!-- Cuerpo desplazable -->
            <div class="flex-1 overflow-y-auto overflow-x-hidden min-w-0 px-4 py-4 space-y-5">
                <!-- Categorías -->
                <fieldset class="space-y-2.5 m-0 p-0 border-0 min-w-0" aria-label="Categoría">
                    <legend class="font-mono text-[11px] font-bold uppercase text-zinc-500 dark:text-slate-400 mb-1">
                        Categoría
                    </legend>
                    <div class="flex flex-wrap gap-2 min-w-0">
                        <button
                            type="button"
                            :aria-pressed="selectedCategory === ''"
                            class="min-h-[44px] max-w-full rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                            :class="
                                selectedCategory === ''
                                    ? 'bg-brand-secundario text-white border-2 border-brand-texto dark:border-slate-500 shadow-hard-sm font-bold'
                                    : 'bg-zinc-100 dark:bg-slate-800 text-zinc-700 dark:text-slate-200 border border-zinc-300 dark:border-slate-700'
                            "
                            data-testid="sheet-category-all"
                            @click="emit('selectCategory', '')"
                        >
                            Todas
                        </button>
                        <button
                            v-for="cat in categorias"
                            :key="`sheet-${cat._id}`"
                            type="button"
                            :aria-pressed="selectedCategory === getCategorySlug(cat)"
                            class="min-h-[44px] min-w-0 max-w-full inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                            :class="
                                selectedCategory === getCategorySlug(cat)
                                    ? 'bg-brand-secundario text-white border-2 border-brand-texto dark:border-slate-500 shadow-hard-sm font-bold'
                                    : 'bg-zinc-100 dark:bg-slate-800 text-zinc-700 dark:text-slate-200 border border-zinc-300 dark:border-slate-700'
                            "
                            :data-testid="`sheet-category-${getCategorySlug(cat)}`"
                            @click="emit('selectCategory', getCategorySlug(cat))"
                        >
                            <Tag class="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span class="truncate min-w-0">{{ cat.nombre }}</span>
                        </button>
                    </div>
                </fieldset>

                <!-- Subcategorías combinables (AND) -->
                <fieldset
                    v-if="selectedCategory && subcategoriasActivas.length > 0"
                    class="space-y-2.5 m-0 p-0 border-0 pt-3 border-t border-zinc-100 dark:border-slate-800 min-w-0"
                    aria-label="Subcategorías"
                    data-testid="sheet-subcategories-section"
                >
                    <legend class="font-mono text-[11px] font-bold uppercase text-zinc-500 dark:text-slate-400 mb-1">
                        Subcategorías (combinables)
                    </legend>
                    <div class="flex flex-wrap gap-2 min-w-0">
                        <SubcategoryChipsList
                            :subcategorias="subcategoriasActivas"
                            :selected="selectedSubcategories"
                            test-id-prefix="sheet-subcategory-chip"
                            size="md"
                            @select="emit('selectSubcategory', $event)"
                        />
                    </div>
                </fieldset>

                <!-- Presupuesto (reutiliza PriceFilterPanel) -->
                <div class="pt-3 border-t border-zinc-100 dark:border-slate-800 min-w-0">
                    <PriceFilterPanel
                        :preset="pricePreset"
                        :price-active="priceActive"
                        :min-value="minPrice"
                        :max-value="maxPrice"
                        :error-message="priceError"
                        test-id-prefix="sheet-price"
                        @select-preset="emit('selectPricePreset', $event)"
                        @update:min-value="emit('update:minPrice', $event)"
                        @update:max-value="emit('update:maxPrice', $event)"
                        @apply-custom="emit('applyPriceRange')"
                        @clear="emit('clearPrice')"
                    />
                </div>

                <!-- Ordenar por -->
                <fieldset
                    class="space-y-2 m-0 p-0 border-0 pt-3 border-t border-zinc-100 dark:border-slate-800 min-w-0"
                    aria-label="Ordenar productos por"
                >
                    <legend class="font-mono text-[11px] font-bold uppercase text-zinc-500 dark:text-slate-400 mb-1">
                        Ordenar por
                    </legend>
                    <div class="grid grid-cols-1 gap-1.5 min-w-0">
                        <button
                            v-for="opt in OPCIONES_ORDEN_CATALOGO"
                            :key="`sheet-sort-${opt.value}`"
                            type="button"
                            :aria-pressed="sortValue === opt.value"
                            class="min-h-[44px] w-full min-w-0 max-w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl text-left text-xs font-sans transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                            :class="
                                sortValue === opt.value
                                    ? 'bg-brand-acento text-zinc-950 font-bold border-2 border-brand-texto dark:border-slate-500 shadow-hard-sm'
                                    : 'bg-zinc-50 dark:bg-slate-800 text-zinc-800 dark:text-slate-100 border border-zinc-200 dark:border-slate-700 font-medium'
                            "
                            :data-testid="`sheet-sort-${opt.value}`"
                            @click="emit('selectSort', opt.value)"
                        >
                            <span class="truncate min-w-0">{{ opt.label }}</span>
                            <Check
                                v-if="sortValue === opt.value"
                                class="w-4 h-4 shrink-0 text-zinc-950 stroke-[2.5]"
                                aria-hidden="true"
                            />
                        </button>
                    </div>
                </fieldset>
            </div>

            <!-- Pie pegajoso en zona del pulgar -->
            <footer class="px-4 py-3 pb-5 bg-zinc-50 dark:bg-slate-950/90 border-t border-zinc-200 dark:border-slate-800 flex items-center gap-2.5 shrink-0 min-w-0">
                <button
                    type="button"
                    class="min-h-[44px] shrink-0 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 text-zinc-700 dark:text-slate-200 font-display text-xs font-bold border-2 border-zinc-300 dark:border-slate-700 hover:border-brand-texto transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                    data-testid="mobile-filter-sheet-reset"
                    @click="emit('resetAll')"
                >
                    Limpiar todo
                </button>
                <button
                    type="button"
                    class="flex-1 min-w-0 min-h-[44px] px-4 py-2 rounded-xl bg-brand-primario text-white font-display text-sm font-extrabold border-2 border-brand-texto dark:border-slate-400 shadow-hard-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario truncate"
                    data-testid="mobile-filter-sheet-apply"
                    @click="emit('close')"
                >
                    {{ formatResultsCtaLabel(resultsCount) }}
                </button>
            </footer>
        </aside>
        </dialog>
    </Transition>
</template>
