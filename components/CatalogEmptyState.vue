<!--
  @file CatalogEmptyState.vue
  @description Estado vacío informativo del catálogo cuando una búsqueda o combinación de filtros
  no arroja coincidencias, ofreciendo limpieza rápida de subcategorías y sugerencias con `<ProductCard />`.
  Compatible con Dark Mode (RF-15, RNF-05).
  @satisfies RF-04, RF-15, RF-18, RNF-05
-->
<script setup lang="ts">
import ProductCard from '~/components/ProductCard.vue';
import type { Producto } from '~/types/sanity';

export interface CatalogEmptyStateProps {
    suggestedProducts: readonly Producto[];
    selectedSubcategoriesCount: number;
    umbralStockBajo?: number;
}

const {
    suggestedProducts,
    selectedSubcategoriesCount,
    umbralStockBajo = 5,
} = defineProps<CatalogEmptyStateProps>();

const emit = defineEmits<{
    clearSubcategories: [];
}>();
</script>

<template>
    <section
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
                v-if="selectedSubcategoriesCount > 1"
                type="button"
                class="min-h-[44px] inline-flex items-center px-4 py-2 rounded-lg bg-brand-acento text-zinc-950 font-display text-xs font-bold border-2 border-brand-texto dark:border-slate-500 shadow-hard-sm hover:opacity-90 transition-opacity cursor-pointer touch-manipulation"
                data-testid="empty-clear-subcategories"
                @click="emit('clearSubcategories')"
            >
                Limpiar combinación de subcategorías
            </button>
        </div>

        <div
            v-if="suggestedProducts.length > 0"
            class="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6"
            data-testid="empty-state-suggestions"
        >
            <ProductCard
                v-for="sugerido in suggestedProducts"
                :key="sugerido._id"
                :producto="sugerido"
                :umbral-stock-bajo="umbralStockBajo"
            />
        </div>
    </section>
</template>
