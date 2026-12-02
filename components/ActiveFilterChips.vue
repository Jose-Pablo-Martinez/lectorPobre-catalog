<!--
  @file ActiveFilterChips.vue
  @description Renders the live results summary (`aria-live="polite"`), removable
  active filter pills with one-tap dismissal, and a global reset trigger.
  @satisfies RF-04, RF-18, RNF-05
-->
<script setup lang="ts">
import { ArrowUpDown, Search, X } from 'lucide-vue-next';
import type { ActiveFilterChip } from '~/composables/catalog/activeFilterChips';

export interface ActiveFilterChipsProps {
    chips: readonly ActiveFilterChip[];
    totalFiltered: number;
    totalShown: number;
}

defineProps<ActiveFilterChipsProps>();

const emit = defineEmits<{
    remove: [chip: ActiveFilterChip];
    resetAll: [];
}>();
</script>

<template>
    <div
        class="space-y-2.5 pt-2.5 border-t border-zinc-200/80 dark:border-slate-800"
        data-testid="active-filters-summary"
    >
        <div
            class="flex flex-wrap items-center justify-between gap-2 font-sans text-xs text-zinc-600 dark:text-slate-400"
            aria-live="polite"
        >
            <span data-testid="results-count" class="font-medium">
                Mostrando {{ totalShown }} de {{ totalFiltered }} piezas disponibles
            </span>
            <button
                v-if="chips.length > 0"
                type="button"
                class="min-h-[40px] sm:min-h-[32px] inline-flex items-center px-2.5 -mx-1 rounded-lg font-bold text-brand-secundario hover:text-brand-primario hover:underline transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                data-testid="reset-filters-button"
                @click="emit('resetAll')"
            >
                Restablecer filtros
            </button>
        </div>

        <div
            v-if="chips.length > 0"
            class="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full"
            aria-label="Filtros activos aplicados"
            data-testid="active-filter-chips-list"
        >
            <button
                v-for="chip in chips"
                :key="chip.id"
                type="button"
                :aria-label="chip.removeAriaLabel"
                :data-testid="`active-filter-chip-${chip.id}`"
                class="min-h-[36px] sm:min-h-[30px] max-w-full min-w-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-brand-acento/25 dark:bg-amber-400/15 text-brand-texto dark:text-amber-200 border border-brand-texto/60 dark:border-amber-400/50 hover:bg-brand-acento dark:hover:bg-amber-400/30 transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                @click="emit('remove', chip)"
            >
                <Search
                    v-if="chip.kind === 'search'"
                    class="w-3 h-3 shrink-0 opacity-75"
                    aria-hidden="true"
                />
                <ArrowUpDown
                    v-else-if="chip.kind === 'sort'"
                    class="w-3 h-3 shrink-0 opacity-75"
                    aria-hidden="true"
                />
                <span class="truncate min-w-0 max-w-[13rem]">{{ chip.label }}</span>
                <X class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
        </div>
    </div>
</template>
