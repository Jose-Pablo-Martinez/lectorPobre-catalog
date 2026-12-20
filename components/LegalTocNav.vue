<!--
  @file LegalTocNav.vue
  @description Tabla de contenidos (TOC) accesible y responsiva para `/terminos`.
  Muestra un menú desplegable compacto en móvil y un índice lateral fijo en escritorio.
  @satisfies RF-20, RNF-05
-->
<script setup lang="ts">
import { ref } from 'vue';
import { ChevronDown, List } from 'lucide-vue-next';
import type { TocItem } from '~/composables/content/legalTermsContent';

export interface LegalTocNavProps {
    /** Lista ordenada de secciones para enlazar mediante ancla `#id`. */
    items: readonly TocItem[];
    /** Identificador opcional de la sección actualmente seleccionada. */
    activeId?: string;
}

withDefaults(defineProps<LegalTocNavProps>(), {
    activeId: undefined,
});

const emit = defineEmits<{
    /** Se emite al seleccionar un elemento del índice. */
    select: [id: string];
}>();

const mobileOpen = ref(false);

const toggleMobile = (): void => {
    mobileOpen.value = !mobileOpen.value;
};

const handleSelect = (id: string): void => {
    mobileOpen.value = false;
    emit('select', id);
};
</script>

<template>
    <div class="space-y-3" data-testid="legal-toc-nav">
        <!-- Menú colapsable en móvil y tableta -->
        <div class="desktop:hidden rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-sm overflow-hidden">
            <button
                type="button"
                class="w-full min-h-[44px] flex items-center justify-between gap-2 px-4 py-3 font-display font-bold text-sm text-zinc-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer"
                :aria-expanded="mobileOpen"
                aria-controls="legal-toc-mobile-list"
                data-testid="toc-mobile-toggle"
                @click="toggleMobile"
            >
                <span class="inline-flex items-center gap-2">
                    <List class="w-4 h-4 text-brand-secundario" aria-hidden="true" />
                    <span>Ir a una sección</span>
                </span>
                <ChevronDown
                    class="w-4 h-4 transition-transform duration-200"
                    :class="{ 'rotate-180': mobileOpen }"
                    aria-hidden="true"
                />
            </button>

            <nav
                v-show="mobileOpen"
                id="legal-toc-mobile-list"
                aria-label="Índice móvil de Términos y Condiciones"
                class="border-t border-zinc-200 dark:border-slate-800 px-3 py-2"
            >
                <ul class="space-y-1">
                    <li v-for="item in items" :key="`mobile-${item.id}`">
                        <a
                            :href="`#${item.id}`"
                            class="min-h-[44px] flex items-center gap-2 px-2.5 py-2 rounded-lg font-sans text-xs font-medium text-zinc-700 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800 hover:text-brand-secundario focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                            :data-testid="`toc-mobile-link-${item.id}`"
                            @click="handleSelect(item.id)"
                        >
                            <span class="font-mono font-bold text-brand-primario">{{ item.number }}.</span>
                            <span>{{ item.title }}</span>
                        </a>
                    </li>
                </ul>
            </nav>
        </div>

        <!-- Índice lateral fijo en escritorio -->
        <aside class="hidden desktop:block desktop:sticky desktop:top-[var(--lp-header-offset,9.5rem)] rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 shadow-sm">
            <h2 class="font-display font-bold text-sm uppercase tracking-wider text-zinc-900 dark:text-slate-100 mb-3 flex items-center gap-2">
                <List class="w-4 h-4 text-brand-secundario" aria-hidden="true" />
                <span>Contenido</span>
            </h2>
            <nav aria-label="Índice de Términos y Condiciones">
                <ul class="space-y-1.5">
                    <li v-for="item in items" :key="item.id">
                        <a
                            :href="`#${item.id}`"
                            class="flex items-start gap-2 px-2.5 py-2 rounded-lg font-sans text-xs leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                            :class="
                                activeId === item.id
                                    ? 'bg-brand-secundario/10 dark:bg-sky-950/50 text-brand-secundario dark:text-sky-300 font-semibold'
                                    : 'text-zinc-700 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800 hover:text-brand-secundario'
                            "
                            :data-testid="`toc-link-${item.id}`"
                            @click="handleSelect(item.id)"
                        >
                            <span class="font-mono font-bold text-brand-primario shrink-0">{{ item.number }}.</span>
                            <span>{{ item.title }}</span>
                        </a>
                    </li>
                </ul>
            </nav>
        </aside>
    </div>
</template>
