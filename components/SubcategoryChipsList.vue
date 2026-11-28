<!--
  @file SubcategoryChipsList.vue
  @description Lista reutilizable de chips interactivos para filtrado multi-selección (AND)
  de subcategorías en catálogo (móvil y escritorio). Garantiza DRY, accesibilidad por
  teclado (`aria-pressed`), indicador visual activo y soporte Dark Mode.
  @satisfies RF-04, RNF-05
-->
<script setup lang="ts">
import { Check } from 'lucide-vue-next';
import { isSubcategorySelected } from '~/composables/catalog/catalogFilters';
import type { Subcategoria } from '~/types/sanity';

export interface SubcategoryChipsListProps {
    /** Subcategorías activas pertenecientes a la categoría seleccionada. */
    subcategorias: readonly Subcategoria[];
    /** Slugs o nombres actualmente seleccionados en el filtro AND. */
    selected: readonly string[];
    /** Prefijo aplicado a `data-testid` para diferenciar vistas móvil y escritorio. */
    testIdPrefix?: string;
    /** Tamaño de los chips (`md` táctil amplio en móvil, `sm` compacto en escritorio). */
    size?: 'sm' | 'md';
}

const props = withDefaults(defineProps<SubcategoryChipsListProps>(), {
    testIdPrefix: 'subcategory-chip',
    size: 'sm',
});

const emit = defineEmits<{
    /** Se emite al alternar un chip individual o al limpiar con `''` ("Todas"). */
    select: [value: string];
}>();

const BASE_CHIP_CLASSES =
    'shrink-0 inline-flex items-center gap-1 rounded-full font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer touch-manipulation';

const SIZE_CLASSES: Record<'sm' | 'md', string> = {
    sm: 'min-h-[34px] px-3.5 py-1 text-xs',
    md: 'min-h-[44px] px-3.5 py-1.5 text-xs',
};

const ACTIVE_CHIP_CLASSES =
    'bg-brand-acento text-zinc-950 border-2 border-brand-texto dark:border-slate-500 shadow-hard-sm font-bold';

const INACTIVE_CHIP_CLASSES =
    'bg-white dark:bg-slate-800 hover:bg-zinc-200 dark:hover:bg-slate-700 text-zinc-700 dark:text-slate-200 border border-zinc-300 dark:border-slate-700';

const getChipValue = (sub: Subcategoria): string => sub.slug?.current ?? sub.nombre;

const getChipClasses = (value: string): string[] => [
    BASE_CHIP_CLASSES,
    SIZE_CLASSES[props.size],
    isSubcategorySelected(props.selected, value)
        ? ACTIVE_CHIP_CLASSES
        : INACTIVE_CHIP_CLASSES,
];
</script>

<template>
    <button
        type="button"
        :aria-pressed="isSubcategorySelected(selected, '')"
        :class="getChipClasses('')"
        :data-testid="`${testIdPrefix}-all`"
        @click="emit('select', '')"
    >
        Todas
    </button>

    <button
        v-for="sub in subcategorias"
        :key="`${testIdPrefix}-${sub._id}`"
        type="button"
        :aria-pressed="isSubcategorySelected(selected, getChipValue(sub))"
        :class="getChipClasses(getChipValue(sub))"
        :data-testid="`${testIdPrefix}-${getChipValue(sub)}`"
        @click="emit('select', getChipValue(sub))"
    >
        <Check
            v-if="isSubcategorySelected(selected, getChipValue(sub))"
            class="w-3.5 h-3.5 shrink-0"
            aria-hidden="true"
        />
        <span>{{ sub.nombre }}</span>
    </button>
</template>
