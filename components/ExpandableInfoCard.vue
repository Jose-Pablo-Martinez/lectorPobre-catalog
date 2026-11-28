<!--
  @file ExpandableInfoCard.vue
  @description Tarjeta informativa Mobile-First que muestra solo la cabecera compacta
  en pantallas móviles y despliega la descripción completa al tocarla, manteniéndose
  siempre abierta a partir del breakpoint configurado (`sm` o `md`) en escritorio.
  @satisfies RF-01, RNF-05
-->
<script setup lang="ts">
import { computed, ref } from 'vue';
import { ChevronDown } from 'lucide-vue-next';

export interface ExpandableInfoCardProps {
    /** Identificador único para atributos ARIA y `data-testid`. */
    cardId: string;
    /** Título principal de la tarjeta. */
    title: string;
    /** Descripción completa mostrada al expandir o en pantallas grandes. */
    description: string;
    /** Etiqueta superior opcional (por ejemplo, `Autoría`, `Origen`). */
    badge?: string;
    /** Breakpoint desde el cual el contenido permanece siempre visible. */
    alwaysOpenFrom?: 'sm' | 'md';
}

const props = withDefaults(defineProps<ExpandableInfoCardProps>(), {
    badge: undefined,
    alwaysOpenFrom: 'sm',
});

const BREAKPOINT_CLASSES = {
    sm: {
        chevron: 'sm:hidden',
        bodyCollapsed: 'hidden sm:block',
    },
    md: {
        chevron: 'md:hidden',
        bodyCollapsed: 'hidden md:block',
    },
} as const;

const expanded = ref(false);

const panelId = computed(() => `expandable-card-body-${props.cardId}`);
const breakpointConfig = computed(() => BREAKPOINT_CLASSES[props.alwaysOpenFrom]);
const bodyVisibilityClass = computed(() =>
    expanded.value ? 'block' : breakpointConfig.value.bodyCollapsed
);

const toggleExpanded = (): void => {
    expanded.value = !expanded.value;
};
</script>

<template>
    <article
        class="rounded-xl bg-white dark:bg-slate-900/90 border border-zinc-200 dark:border-slate-800 p-4 sm:p-5 shadow-sm transition-colors"
    >
        <button
            type="button"
            class="w-full min-h-[44px] text-left space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario rounded-lg cursor-pointer sm:cursor-default"
            :aria-expanded="expanded"
            :aria-controls="panelId"
            :data-testid="`expandable-card-toggle-${cardId}`"
            @click="toggleExpanded"
        >
            <div class="flex items-center justify-between gap-2">
                <span
                    v-if="badge"
                    class="font-mono text-xs font-bold uppercase tracking-wider text-brand-secundario dark:text-sky-300"
                >
                    {{ badge }}
                </span>
                <span
                    v-else
                    class="font-display font-bold text-base text-zinc-900 dark:text-slate-100"
                >
                    {{ title }}
                </span>

                <div class="flex items-center gap-2 shrink-0">
                    <slot name="icon" />
                    <ChevronDown
                        class="w-4 h-4 text-zinc-500 dark:text-slate-400 transition-transform duration-200"
                        :class="[breakpointConfig.chevron, { 'rotate-180': expanded }]"
                        aria-hidden="true"
                    />
                </div>
            </div>

            <h3
                v-if="badge"
                class="font-display font-bold text-base text-zinc-900 dark:text-slate-100"
            >
                {{ title }}
            </h3>
        </button>

        <div
            :id="panelId"
            :class="bodyVisibilityClass"
            class="pt-2"
            :data-testid="`expandable-card-body-${cardId}`"
        >
            <p class="font-sans text-xs sm:text-sm text-zinc-600 dark:text-slate-300 leading-relaxed">
                {{ description }}
            </p>
        </div>
    </article>
</template>
