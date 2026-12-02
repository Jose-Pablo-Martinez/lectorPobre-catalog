<!--
  @file PriceFilterPanel.vue
  @description Shared budget/price range filter component reused across the desktop
  expandable tray and the mobile bottom-sheet filter drawer (DRY).
  Uses custom NumericStepperInput controls consistent with Neo-Pop and Dark Mode.
  @satisfies RF-04, RNF-05
-->
<script setup lang="ts">
import NumericStepperInput from '~/components/NumericStepperInput.vue';
import { PRICE_PRESET_OPTIONS } from '~/composables/catalog/activeFilterChips';
import type { FiltroPrecioPreset } from '~/composables/catalog/catalogFilters';

export interface PriceFilterPanelProps {
    preset: FiltroPrecioPreset;
    priceActive: boolean;
    minValue: string | number;
    maxValue: string | number;
    errorMessage?: string;
    testIdPrefix?: string;
}

withDefaults(defineProps<PriceFilterPanelProps>(), {
    errorMessage: '',
    testIdPrefix: 'price',
});

const emit = defineEmits<{
    selectPreset: [preset: FiltroPrecioPreset];
    'update:minValue': [value: string | number];
    'update:maxValue': [value: string | number];
    applyCustom: [];
    clear: [];
}>();
</script>

<template>
    <fieldset
        class="space-y-3 m-0 p-0 border-0 min-w-0"
        aria-label="Filtrar por precio"
        :data-testid="`${testIdPrefix}-filter-bar`"
    >
        <div class="flex items-center justify-between gap-2">
            <span class="font-mono text-[11px] font-bold uppercase text-zinc-500 dark:text-slate-400">
                Presupuesto:
            </span>
            <button
                v-if="priceActive"
                type="button"
                class="min-h-[40px] sm:min-h-[32px] px-2.5 rounded-lg text-xs font-semibold text-zinc-600 dark:text-slate-300 hover:text-brand-primario underline cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                :data-testid="`${testIdPrefix}-filter-clear`"
                @click="emit('clear')"
            >
                Limpiar precio
            </button>
        </div>

        <div class="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
            <button
                v-for="item in PRICE_PRESET_OPTIONS"
                :key="`${testIdPrefix}-${item.id}`"
                type="button"
                :aria-pressed="preset === item.id"
                class="min-h-[44px] sm:min-h-[34px] px-3 py-2 sm:py-1 rounded-full text-xs font-semibold text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer touch-manipulation"
                :class="
                    preset === item.id
                        ? 'bg-brand-secundario text-white border-2 border-brand-texto dark:border-slate-500 shadow-hard-sm font-bold'
                        : 'bg-white dark:bg-slate-800 hover:bg-zinc-200 dark:hover:bg-slate-700 text-zinc-700 dark:text-slate-200 border border-zinc-300 dark:border-slate-700'
                "
                :data-testid="`${testIdPrefix}-preset-${item.id}`"
                @click="emit('selectPreset', item.id)"
            >
                {{ item.label }}
            </button>
        </div>

        <div class="flex flex-col sm:flex-row sm:items-center gap-2">
            <div class="grid grid-cols-[1fr_auto_1fr] sm:flex items-center gap-2 w-full sm:w-auto">
                <NumericStepperInput
                    :id="`${testIdPrefix}-min-input`"
                    :model-value="minValue"
                    label="Precio mínimo"
                    placeholder="Mín"
                    :min="0"
                    :step="10"
                    prefix="$"
                    :test-id="`${testIdPrefix}-min-input`"
                    @update:model-value="emit('update:minValue', $event)"
                    @enter="emit('applyCustom')"
                />
                <span class="text-xs text-zinc-400 text-center" aria-hidden="true">-</span>
                <NumericStepperInput
                    :id="`${testIdPrefix}-max-input`"
                    :model-value="maxValue"
                    label="Precio máximo"
                    placeholder="Máx"
                    :min="0"
                    :step="10"
                    prefix="$"
                    :test-id="`${testIdPrefix}-max-input`"
                    @update:model-value="emit('update:maxValue', $event)"
                    @enter="emit('applyCustom')"
                />
            </div>
            <button
                type="button"
                class="w-full sm:w-auto min-h-[44px] sm:min-h-[36px] px-4 py-2 sm:py-1 rounded-lg bg-brand-acento text-zinc-950 font-display text-xs font-bold border border-brand-texto dark:border-slate-500 hover:opacity-90 transition-opacity cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                :data-testid="`${testIdPrefix}-custom-apply`"
                @click="emit('applyCustom')"
            >
                Aplicar
            </button>
        </div>

        <p
            v-if="errorMessage"
            role="alert"
            class="w-full font-sans text-xs text-red-600 dark:text-red-400 font-medium"
            :data-testid="`${testIdPrefix}-error-message`"
        >
            {{ errorMessage }}
        </p>
    </fieldset>
</template>
