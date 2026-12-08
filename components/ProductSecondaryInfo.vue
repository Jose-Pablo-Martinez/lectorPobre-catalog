<!--
  @file ProductSecondaryInfo.vue
  @description Bloque secundario debajo del Buy Box en `pages/product/[slug].vue` que presenta
  la descripción extensa de la pieza y sus etiquetas `#palabrasClave` colapsables (`min-h-[44px]`).
  Compatible con Dark Mode (RF-15, RNF-05).
  @satisfies RF-02, RF-15, RF-23, RNF-05
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';

export interface ProductSecondaryInfoProps {
    description?: string | null;
    tags?: readonly string[];
    maxVisibleTags?: number;
}

const {
    description = undefined,
    tags = [],
    maxVisibleTags = 6,
} = defineProps<ProductSecondaryInfoProps>();

const mostrarTodasEtiquetas = ref<boolean>(false);

watch([() => description, () => tags], () => {
    mostrarTodasEtiquetas.value = false;
});

const visibleTags = computed<readonly string[]>(() =>
    mostrarTodasEtiquetas.value ? tags : tags.slice(0, maxVisibleTags)
);

const hiddenTagsCount = computed<number>(() =>
    Math.max(0, tags.length - maxVisibleTags)
);
</script>

<template>
    <div
        v-if="description || tags.length > 0"
        class="pt-4 border-t border-zinc-100 dark:border-slate-800 space-y-3"
        data-testid="detail-secondary-info"
    >
        <p
            v-if="description"
            class="font-sans text-sm sm:text-base text-zinc-600 dark:text-slate-300 leading-relaxed"
            data-testid="detail-description"
        >
            {{ description }}
        </p>

        <section
            v-if="tags.length > 0"
            class="flex flex-wrap items-center gap-1.5"
            aria-label="Palabras clave del producto"
            data-testid="detail-tags-list"
        >
            <span
                v-for="tag in visibleTags"
                :key="tag"
                class="px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-slate-800 border border-zinc-200 dark:border-slate-700 font-sans text-xs text-zinc-600 dark:text-slate-300"
                data-testid="detail-tag-chip"
            >
                #{{ tag }}
            </span>

            <button
                v-if="hiddenTagsCount > 0"
                type="button"
                class="min-h-[44px] inline-flex items-center px-3 py-1 rounded-full bg-zinc-50 dark:bg-slate-800/70 hover:bg-zinc-200 dark:hover:bg-slate-700 border border-zinc-300 dark:border-slate-600 font-mono text-xs font-bold text-brand-secundario dark:text-sky-300 transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                :aria-expanded="mostrarTodasEtiquetas"
                data-testid="detail-tags-toggle"
                @click="mostrarTodasEtiquetas = !mostrarTodasEtiquetas"
            >
                {{
                    mostrarTodasEtiquetas
                        ? 'Ver menos'
                        : `+${hiddenTagsCount} etiquetas más`
                }}
            </button>
        </section>
    </div>
</template>
