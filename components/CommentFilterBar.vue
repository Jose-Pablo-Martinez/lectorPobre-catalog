<!--
  @file CommentFilterBar.vue
  @description Barra Mobile-First de chips de filtrado de comentarios por estrellas y comentarios
  sin calificación. Desplazamiento táctil horizontal en móvil y ajuste multilínea en escritorio.
  @satisfies RF-07, RF-15, RNF-05
-->
<script setup lang="ts">
import { computed } from 'vue';
import { MessageCircle, Star } from 'lucide-vue-next';
import {
    COMMENT_STAR_LEVELS,
    type CommentRatingCounts,
    type CommentRatingFilter,
} from '~/composables/comments/commentFilters';

const model = defineModel<CommentRatingFilter>({ required: true });

const {
    totalCount,
    counts,
    testIdPrefix = 'filter-star',
    singleRow = false,
} = defineProps<{
    totalCount: number;
    counts: CommentRatingCounts;
    testIdPrefix?: string;
    singleRow?: boolean;
}>();

const pillClasses = computed<string>(() =>
    singleRow
        ? 'min-h-[44px] sm:min-h-[34px] inline-flex items-center gap-1 px-3 sm:px-2.5 py-2 sm:py-1 rounded-full font-sans text-xs font-bold transition-colors cursor-pointer touch-manipulation shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario'
        : 'min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-full font-sans text-xs font-bold transition-colors cursor-pointer touch-manipulation shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario'
);

const getPillStateClasses = (active: boolean): string =>
    active
        ? 'bg-brand-secundario text-white border-2 border-brand-texto dark:border-sky-300 shadow-hard-sm dark:shadow-[2px_2px_0px_rgba(0,0,0,0.6)]'
        : 'bg-zinc-100 dark:bg-slate-800 border border-zinc-300 dark:border-slate-700 text-zinc-700 dark:text-slate-200 hover:bg-zinc-200 dark:hover:bg-slate-700';
</script>

<template>
    <fieldset
        class="m-0 p-0 border-0 min-w-0"
        :data-testid="`${testIdPrefix}-bar`"
    >
        <legend class="sr-only">Filtrar comentarios por calificación</legend>

        <div
            class="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
            :class="singleRow ? '' : 'sm:flex-wrap sm:overflow-visible'"
        >
            <button
                type="button"
                :aria-pressed="model === null"
                :class="[pillClasses, getPillStateClasses(model === null)]"
                :data-testid="`${testIdPrefix}-all`"
                @click="model = null"
            >
                <span>Todos ({{ totalCount }})</span>
            </button>

            <button
                v-for="star in COMMENT_STAR_LEVELS"
                :key="star"
                type="button"
                :aria-pressed="model === star"
                :class="[pillClasses, getPillStateClasses(model === star)]"
                :data-testid="`${testIdPrefix}-${star}`"
                @click="model = star"
            >
                <span>{{ star }}</span>
                <Star
                    class="w-3.5 h-3.5 shrink-0 fill-brand-acento text-amber-500 dark:text-amber-400"
                    aria-hidden="true"
                />
                <span>({{ counts.byStar[star] ?? 0 }})</span>
            </button>

            <button
                v-if="counts.unrated > 0"
                type="button"
                :aria-pressed="model === 'unrated'"
                :class="[pillClasses, getPillStateClasses(model === 'unrated')]"
                :data-testid="`${testIdPrefix}-unrated`"
                @click="model = 'unrated'"
            >
                <MessageCircle class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Sin estrellas ({{ counts.unrated }})</span>
            </button>
        </div>
    </fieldset>
</template>
