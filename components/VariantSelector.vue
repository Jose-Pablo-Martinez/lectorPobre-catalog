<!--
  @file VariantSelector.vue
  @description Selector táctil de variantes/subproductos conforme a WAI-ARIA APG `radiogroup`
  (navegación por teclado con roving tabindex y región `aria-live="polite"`). Soporta matrices
  multidimensionales dinámicas (`Tamaño × Acabado`) y fallback plano por etiqueta.
  @satisfies RF-02, RF-14, RF-15, RNF-05
-->
<script setup lang="ts">
import { computed, nextTick, useId } from 'vue';
import { Check } from 'lucide-vue-next';
import {
    extractAttributeDimensions,
    getActiveVariants,
    getVariantStock,
    resolveNextVariantForAttribute,
} from '~/composables/catalog/productVariants';
import { formatearPrecioMXN } from '~/composables/useWhatsApp';
import type { ProductoVariante } from '~/types/sanity';

export interface VariantSelectorProps {
    variantes: readonly ProductoVariante[];
    modelValue: string;
    stockPorVariante?: Record<string, number>;
    compact?: boolean;
}

const {
    variantes,
    modelValue,
    stockPorVariante = undefined,
    compact = false,
} = defineProps<VariantSelectorProps>();

const emit = defineEmits<{
    'update:modelValue': [variantKey: string];
}>();

const OUT_OF_STOCK_BADGE_CLASSES =
    'px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-900/70 border border-rose-300 dark:border-rose-700 font-mono text-[10px] font-extrabold uppercase tracking-wide text-rose-800 dark:text-rose-200 leading-none';

const OUT_OF_STOCK_LABEL_CLASSES = 'line-through decoration-rose-500/80 decoration-2';

const baseId = useId();

const activeVariants = computed<ProductoVariante[]>(() =>
    getActiveVariants({ variantes: [...variantes] })
);

const selectedVariant = computed<ProductoVariante | null>(
    () =>
        activeVariants.value.find((v) => v._key === modelValue) ??
        activeVariants.value[0] ??
        null
);

const dimensions = computed(() =>
    extractAttributeDimensions(
        activeVariants.value,
        selectedVariant.value,
        stockPorVariante
    )
);

const getSelectedValueForDimension = (dimensionName: string): string => {
    const normTarget = dimensionName.trim().toLowerCase();
    const matched = selectedVariant.value?.atributos?.find(
        (attr) => attr.nombre.trim().toLowerCase() === normTarget
    );
    return matched?.valor ?? '';
};

const isDimensionValueSelected = (
    dimensionName: string,
    value: string
): boolean => {
    return (
        getSelectedValueForDimension(dimensionName).trim().toLowerCase() ===
        value.trim().toLowerCase()
    );
};

const selectDimensionValue = (dimensionName: string, value: string): void => {
    const nextVariant = resolveNextVariantForAttribute(
        activeVariants.value,
        selectedVariant.value,
        dimensionName,
        value,
        stockPorVariante
    );
    if (nextVariant) {
        emit('update:modelValue', nextVariant._key);
    }
};

const selectFlatVariant = (variantKey: string): void => {
    emit('update:modelValue', variantKey);
};

const resolveTargetIndexForKey = (
    key: string,
    currentIndex: number,
    total: number
): number | null => {
    if (total <= 1) return null;
    if (key === 'ArrowRight' || key === 'ArrowDown') {
        return (currentIndex + 1) % total;
    }
    if (key === 'ArrowLeft' || key === 'ArrowUp') {
        return (currentIndex - 1 + total) % total;
    }
    if (key === 'Home') return 0;
    if (key === 'End') return total - 1;
    return null;
};

const focusRadioButtonInGroup = async (
    sourceEl: HTMLElement | null,
    targetIndex: number
): Promise<void> => {
    await nextTick();
    const groupEl = sourceEl?.closest('[data-variant-group]');
    const radios = groupEl?.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    radios?.[targetIndex]?.focus();
};

const handleDimensionKeydown = (
    ev: KeyboardEvent,
    dimensionName: string,
    values: ReadonlyArray<{ value: string }>,
    currentIndex: number
): void => {
    const nextIndex = resolveTargetIndexForKey(
        ev.key,
        currentIndex,
        values.length
    );
    if (nextIndex === null) return;
    ev.preventDefault();
    const targetOption = values[nextIndex];
    if (!targetOption) return;
    const sourceEl = ev.currentTarget as HTMLElement | null;
    selectDimensionValue(dimensionName, targetOption.value);
    void focusRadioButtonInGroup(sourceEl, nextIndex);
};

const handleFlatKeydown = (
    ev: KeyboardEvent,
    currentIndex: number
): void => {
    const list = activeVariants.value;
    const nextIndex = resolveTargetIndexForKey(ev.key, currentIndex, list.length);
    if (nextIndex === null) return;
    ev.preventDefault();
    const targetVariant = list[nextIndex];
    if (!targetVariant) return;
    const sourceEl = ev.currentTarget as HTMLElement | null;
    selectFlatVariant(targetVariant._key);
    void focusRadioButtonInGroup(sourceEl, nextIndex);
};

const resolveOptionStateClasses = (
    isSelected: boolean,
    isOutOfStock: boolean
): string => {
    if (isOutOfStock) {
        return isSelected
            ? 'border-dashed border-rose-600 dark:border-rose-400 bg-rose-100/80 dark:bg-rose-950/60 text-rose-950 dark:text-rose-100 shadow-hard-sm dark:shadow-[2px_2px_0px_rgba(0,0,0,0.6)]'
            : 'border-dashed border-rose-300 dark:border-rose-700/80 bg-rose-50/70 dark:bg-rose-950/30 text-zinc-700 dark:text-slate-300 hover:border-rose-500 dark:hover:border-rose-500';
    }
    return isSelected
        ? 'border-brand-texto dark:border-sky-400 bg-brand-acento/25 dark:bg-sky-950/60 text-brand-texto dark:text-slate-100 shadow-hard-sm dark:shadow-[2px_2px_0px_rgba(0,0,0,0.6)]'
        : 'border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-800/90 text-zinc-800 dark:text-slate-100 hover:border-brand-texto dark:hover:border-slate-500';
};

const getOptionButtonClasses = (
    isSelected: boolean,
    isOutOfStock: boolean
): string => {
    const paddingClass = compact
        ? 'px-3 py-1.5 text-xs tablet:px-4 tablet:py-2 tablet:text-sm tablet:min-h-[48px]'
        : 'px-3.5 py-2 text-xs sm:text-sm tablet:min-h-[48px] tablet:text-sm';

    return [
        'min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border-2 font-sans font-bold transition-all cursor-pointer touch-manipulation focus-within:outline-none focus-within:ring-2 focus-within:ring-brand-secundario',
        paddingClass,
        resolveOptionStateClasses(isSelected, isOutOfStock),
    ].join(' ');
};

const getDimensionTabIndex = (
    dimensionName: string,
    values: ReadonlyArray<{ value: string }>,
    idx: number
): number => {
    if (isDimensionValueSelected(dimensionName, values[idx]?.value ?? '')) {
        return 0;
    }
    const hasSelectedInGroup = values.some((entry) =>
        isDimensionValueSelected(dimensionName, entry.value)
    );
    return !hasSelectedInGroup && idx === 0 ? 0 : -1;
};

const getFlatTabIndex = (variantKey: string, idx: number): number => {
    if (selectedVariant.value?._key === variantKey) return 0;
    return !selectedVariant.value && idx === 0 ? 0 : -1;
};

const liveAnnouncement = computed<string>(() => {
    if (!selectedVariant.value) return '';
    const stock = getVariantStock(selectedVariant.value, stockPorVariante);
    const priceText = formatearPrecioMXN(selectedVariant.value.precio, 'Por cotizar');
    const stockText = stock > 0 ? `${stock} disponibles` : 'Agotado';
    return `${selectedVariant.value.nombre}, ${priceText}, ${stockText}`;
});
</script>

<template>
    <div
        v-if="activeVariants.length > 0"
        class="space-y-4"
        data-testid="variant-selector"
    >
        <!-- Modo multidimensional por atributos estructurados -->
        <template v-if="dimensions.length > 0">
            <fieldset
                v-for="(dim, dimIdx) in dimensions"
                :key="dim.name"
                class="space-y-2 m-0 p-0 border-0 min-w-0"
                :data-testid="`variant-dimension-${dim.name}`"
            >
                <legend
                    class="font-sans text-xs tablet:text-sm font-bold uppercase tracking-wider text-zinc-600 dark:text-slate-300 mb-1.5"
                >
                    {{ dim.name }}:
                    <span class="text-brand-texto dark:text-slate-100 normal-case font-extrabold">
                        {{ getSelectedValueForDimension(dim.name) }}
                    </span>
                </legend>

                <div
                    data-variant-group
                    class="flex flex-wrap gap-2"
                >
                    <label
                        v-for="(option, optIdx) in dim.values"
                        :key="`${dim.name}-${option.value}`"
                        :for="`${baseId}-dim-${dimIdx}-opt-${optIdx}`"
                        :class="
                            getOptionButtonClasses(
                                isDimensionValueSelected(dim.name, option.value),
                                !option.available
                            )
                        "
                        :data-testid="`variant-option-${dimIdx}-${optIdx}`"
                    >
                        <input
                            :id="`${baseId}-dim-${dimIdx}-opt-${optIdx}`"
                            type="radio"
                            class="sr-only"
                            :name="`${baseId}-dim-${dimIdx}`"
                            :value="option.value"
                            :checked="isDimensionValueSelected(dim.name, option.value)"
                            :aria-label="
                                !option.available
                                    ? `${option.value} (Agotado)`
                                    : option.value
                            "
                            :tabindex="getDimensionTabIndex(dim.name, dim.values, optIdx)"
                            @change="selectDimensionValue(dim.name, option.value)"
                            @keydown="
                                handleDimensionKeydown($event, dim.name, dim.values, optIdx)
                            "
                        />
                        <Check
                            v-if="isDimensionValueSelected(dim.name, option.value)"
                            class="w-3.5 h-3.5 shrink-0 stroke-[2.5]"
                            aria-hidden="true"
                        />
                        <span :class="{ [OUT_OF_STOCK_LABEL_CLASSES]: !option.available }">
                            {{ option.value }}
                        </span>
                        <span
                            v-if="!option.available"
                            :class="OUT_OF_STOCK_BADGE_CLASSES"
                        >
                            Agotado
                        </span>
                    </label>
                </div>
            </fieldset>
        </template>

        <!-- Fallback plano cuando las variantes solo definen etiqueta `nombre` -->
        <fieldset
            v-else
            class="space-y-2 m-0 p-0 border-0 min-w-0"
            data-testid="variant-dimension-flat"
        >
            <legend
                class="font-sans text-xs tablet:text-sm font-bold uppercase tracking-wider text-zinc-600 dark:text-slate-300 mb-1.5"
            >
                Opciones:
                <span class="text-brand-texto dark:text-slate-100 normal-case font-extrabold">
                    {{ selectedVariant?.nombre ?? '' }}
                </span>
            </legend>

            <div
                data-variant-group
                class="flex flex-wrap gap-2"
            >
                <label
                    v-for="(variante, idx) in activeVariants"
                    :key="variante._key"
                    :for="`${baseId}-flat-opt-${idx}`"
                    :class="
                        getOptionButtonClasses(
                            selectedVariant?._key === variante._key,
                            getVariantStock(variante, stockPorVariante) <= 0
                        )
                    "
                    :data-testid="`variant-flat-option-${idx}`"
                >
                    <input
                        :id="`${baseId}-flat-opt-${idx}`"
                        type="radio"
                        class="sr-only"
                        :name="`${baseId}-flat`"
                        :value="variante._key"
                        :checked="selectedVariant?._key === variante._key"
                        :aria-label="
                            getVariantStock(variante, stockPorVariante) <= 0
                                ? `${variante.nombre} (Agotado)`
                                : variante.nombre
                        "
                        :tabindex="getFlatTabIndex(variante._key, idx)"
                        @change="selectFlatVariant(variante._key)"
                        @keydown="handleFlatKeydown($event, idx)"
                    />
                    <Check
                        v-if="selectedVariant?._key === variante._key"
                        class="w-3.5 h-3.5 shrink-0 stroke-[2.5]"
                        aria-hidden="true"
                    />
                    <span
                        :class="{
                            [OUT_OF_STOCK_LABEL_CLASSES]:
                                getVariantStock(variante, stockPorVariante) <= 0,
                        }"
                    >
                        {{ variante.nombre }}
                    </span>
                    <span
                        v-if="getVariantStock(variante, stockPorVariante) <= 0"
                        :class="OUT_OF_STOCK_BADGE_CLASSES"
                    >
                        Agotado
                    </span>
                </label>
            </div>
        </fieldset>

        <output
            class="sr-only"
            aria-live="polite"
            data-testid="variant-live-announcement"
        >
            {{ liveAnnouncement }}
        </output>
    </div>
</template>
