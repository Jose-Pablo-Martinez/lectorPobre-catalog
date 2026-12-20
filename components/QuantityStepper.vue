<!--
  @file QuantityStepper.vue
  @description Selector táctil de cantidad accesible (WCAG 2.2 AA, objetivos >= 44×44 px)
  compartido entre el Buy Box de la ficha de producto y el modal rápido de variantes.
  @satisfies RF-02, RF-14, RNF-05
-->
<script setup lang="ts">
import { computed } from 'vue';
import { Minus, Plus } from 'lucide-vue-next';

export interface QuantityStepperProps {
    max: number;
    min?: number;
    disabled?: boolean;
    label?: string;
    testIdPrefix?: string;
}

const {
    max,
    min = 1,
    disabled = false,
    label = 'Cantidad',
    testIdPrefix = 'qty',
} = defineProps<QuantityStepperProps>();

const model = defineModel<number>({ required: true });

const effectiveMax = computed<number>(() => Math.max(min, Math.floor(max)));

const decrease = (): void => {
    if (disabled || model.value <= min) return;
    model.value = Math.max(min, model.value - 1);
};

const increase = (): void => {
    if (disabled || model.value >= effectiveMax.value) return;
    model.value = Math.min(effectiveMax.value, model.value + 1);
};
</script>

<template>
    <div class="flex items-center justify-between gap-4">
        <span class="font-sans text-xs tablet:text-sm font-semibold text-zinc-700 dark:text-slate-300">
            {{ label }}:
        </span>

        <div class="inline-flex items-center rounded-lg border-2 border-zinc-300 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 overflow-hidden">
            <button
                type="button"
                :disabled="disabled || model <= min"
                class="min-h-[44px] min-w-[44px] tablet:min-h-[48px] tablet:min-w-[48px] inline-flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-slate-700 text-zinc-700 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-secundario"
                aria-label="Disminuir cantidad"
                :data-testid="`${testIdPrefix}-decrease-qty`"
                @click="decrease"
            >
                <Minus class="w-4 h-4" aria-hidden="true" />
            </button>

            <span
                class="min-w-[2.75rem] px-3 py-2 text-center font-mono text-sm font-bold text-zinc-900 dark:text-slate-100 border-x border-zinc-300 dark:border-slate-700"
                :data-testid="`${testIdPrefix}-qty-value`"
            >
                {{ model }}
            </span>

            <button
                type="button"
                :disabled="disabled || model >= effectiveMax"
                class="min-h-[44px] min-w-[44px] tablet:min-h-[48px] tablet:min-w-[48px] inline-flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-slate-700 text-zinc-700 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-secundario"
                aria-label="Aumentar cantidad"
                :data-testid="`${testIdPrefix}-increase-qty`"
                @click="increase"
            >
                <Plus class="w-4 h-4" aria-hidden="true" />
            </button>
        </div>
    </div>
</template>
