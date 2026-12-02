<!--
  @file NumericStepperInput.vue
  @description Custom numeric input with Neo-Pop/Dark Mode stepper buttons replacing
  native browser spinners for consistent visual identity across desktop and mobile.
  @satisfies RF-04, RNF-05
-->
<script setup lang="ts">
import { ChevronDown, ChevronUp } from 'lucide-vue-next';

export interface NumericStepperInputProps {
    id: string;
    modelValue: string | number;
    label: string;
    placeholder?: string;
    min?: number;
    max?: number;
    step?: number;
    prefix?: string;
    testId?: string;
}

const props = withDefaults(defineProps<NumericStepperInputProps>(), {
    placeholder: '',
    min: 0,
    max: undefined,
    step: 10,
    prefix: '$',
    testId: undefined,
});

const emit = defineEmits<{
    'update:modelValue': [value: string | number];
    enter: [];
}>();

const parseNumericInput = (raw: string): string | number => {
    if (raw === '') return '';
    const parsed = Number(raw);
    return Number.isNaN(parsed) ? raw : parsed;
};

const handleInput = (ev: Event): void => {
    emit('update:modelValue', parseNumericInput((ev.target as HTMLInputElement).value));
};

const adjustValue = (delta: number): void => {
    const current =
        typeof props.modelValue === 'number'
            ? props.modelValue
            : Number(props.modelValue);
    const base = Number.isFinite(current) && props.modelValue !== '' ? current : 0;
    let next = base + delta;

    if (typeof props.min === 'number') {
        next = Math.max(props.min, next);
    }
    if (typeof props.max === 'number') {
        next = Math.min(props.max, next);
    }
    emit('update:modelValue', next);
};
</script>

<template>
    <div class="flex items-stretch w-full sm:w-28 min-h-[44px] sm:min-h-[36px] rounded-lg border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus-within:border-brand-secundario focus-within:ring-2 focus-within:ring-brand-secundario/20 overflow-hidden transition-colors">
        <label :for="id" class="sr-only">
            {{ label }}
        </label>

        <span
            v-if="prefix"
            class="pl-2.5 pr-0.5 inline-flex items-center font-mono text-xs font-bold text-zinc-400 dark:text-slate-400 select-none shrink-0"
            aria-hidden="true"
        >
            {{ prefix }}
        </span>

        <input
            :id="id"
            :value="modelValue"
            type="number"
            :min="min"
            :max="max"
            step="1"
            inputmode="numeric"
            :placeholder="placeholder"
            class="no-number-spinner flex-1 min-w-0 w-full px-1.5 py-2 sm:py-1 bg-transparent text-base sm:text-xs font-mono text-zinc-900 dark:text-slate-100 placeholder-zinc-400 dark:placeholder-slate-500 focus:outline-none"
            :data-testid="testId"
            @input="handleInput"
            @keydown.enter.prevent="emit('enter')"
        />

        <div class="flex flex-col border-l border-zinc-200 dark:border-slate-700 shrink-0 w-7 sm:w-6 bg-zinc-50 dark:bg-slate-900/60">
            <button
                type="button"
                class="flex-1 inline-flex items-center justify-center text-zinc-500 dark:text-slate-300 hover:bg-brand-acento/40 dark:hover:bg-slate-700 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-secundario"
                :aria-label="`Aumentar ${label.toLowerCase()}`"
                :data-testid="testId ? `${testId}-inc` : undefined"
                @click="adjustValue(step)"
            >
                <ChevronUp class="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
            </button>
            <button
                type="button"
                class="flex-1 inline-flex items-center justify-center border-t border-zinc-200 dark:border-slate-700 text-zinc-500 dark:text-slate-300 hover:bg-brand-acento/40 dark:hover:bg-slate-700 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-secundario"
                :aria-label="`Disminuir ${label.toLowerCase()}`"
                :data-testid="testId ? `${testId}-dec` : undefined"
                @click="adjustValue(-step)"
            >
                <ChevronDown class="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
            </button>
        </div>
    </div>
</template>
