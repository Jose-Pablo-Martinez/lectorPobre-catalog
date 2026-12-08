<!--
  @file CatalogPagination.vue
  @description Controles táctiles Neo-Pop de paginación para la rejilla del catálogo (`min-h-[44px]`),
  extraídos de `pages/index.vue`. Compatible con Dark Mode (RF-15, RNF-05).
  @satisfies RF-19, RF-15, RNF-05
-->
<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';

export interface CatalogPaginationProps {
    totalPages: number;
}

const currentPage = defineModel<number>('currentPage', { required: true });
const { totalPages } = defineProps<CatalogPaginationProps>();

const goToPreviousPage = (): void => {
    currentPage.value = Math.max(1, currentPage.value - 1);
};

const goToNextPage = (): void => {
    currentPage.value = Math.min(totalPages, currentPage.value + 1);
};
</script>

<template>
    <nav
        v-if="totalPages > 1"
        class="mt-8 flex flex-wrap items-center justify-center gap-2 sm:gap-3"
        aria-label="Paginación del catálogo"
        data-testid="catalog-pagination"
    >
        <button
            type="button"
            :disabled="currentPage <= 1"
            class="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-zinc-50 dark:hover:bg-slate-700 text-brand-texto dark:text-slate-100 font-display text-xs font-bold border-2 border-brand-texto dark:border-slate-600 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none transition-all cursor-pointer touch-manipulation"
            aria-label="Página anterior"
            @click="goToPreviousPage"
        >
            <ChevronLeft class="w-4 h-4" aria-hidden="true" />
            <span>Anterior</span>
        </button>

        <span class="min-h-[44px] inline-flex items-center px-4 py-2 rounded-lg bg-brand-acento text-zinc-950 font-mono text-xs font-extrabold border-2 border-zinc-950 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)]">
            Página {{ currentPage }} de {{ totalPages }}
        </span>

        <button
            type="button"
            :disabled="currentPage >= totalPages"
            class="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-zinc-50 dark:hover:bg-slate-700 text-brand-texto dark:text-slate-100 font-display text-xs font-bold border-2 border-brand-texto dark:border-slate-600 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none transition-all cursor-pointer touch-manipulation"
            aria-label="Página siguiente"
            @click="goToNextPage"
        >
            <span>Siguiente</span>
            <ChevronRight class="w-4 h-4" aria-hidden="true" />
        </button>
    </nav>
</template>
