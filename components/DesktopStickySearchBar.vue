<!--
  @file DesktopStickySearchBar.vue
  @description Barra rápida fija inteligente de escritorio extraída de `pages/index.vue`
  (simétrica a `MobileFloatingFilterBar.vue`). Se mantiene fuera del flujo normal para evitar
  layout shift al desplazarse y expone accesos rápidos al buscador, filtros y restablecimiento.
  Compatible con Dark Mode (RF-15, RNF-05).
  @satisfies RF-04, RF-15, RF-18, RNF-02, RNF-05
-->
<script setup lang="ts">
import { Search, SlidersHorizontal } from 'lucide-vue-next';

export interface DesktopStickySearchBarProps {
    visible: boolean;
    searchQuery: string;
    activeFilterCount: number;
    hasActiveChips: boolean;
}

const {
    visible,
    searchQuery,
    activeFilterCount,
    hasActiveChips,
} = defineProps<DesktopStickySearchBarProps>();

const emit = defineEmits<{
    focusSearch: [];
    openFilters: [];
    resetAll: [];
}>();
</script>

<template>
    <!-- Barra rápida fija inteligente en escritorio (fuera del flujo para evitar layout shift al hacer scroll) -->
    <Transition
        enter-active-class="transition duration-150 ease-out"
        enter-from-class="opacity-0 -translate-y-2"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition duration-100 ease-in"
        leave-from-class="opacity-100 translate-y-0"
        leave-to-class="opacity-0 -translate-y-2"
    >
        <aside
            v-if="visible"
            class="hidden desktop:block fixed top-[var(--lp-desktop-sticky-top,9.25rem)] inset-x-0 z-20 px-4 sm:px-6 lg:px-8 pointer-events-none !mt-0"
            aria-label="Acceso rápido al buscador y filtros"
            data-testid="desktop-smart-sticky-bar"
        >
            <div class="max-w-7xl mx-auto flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-2 border-brand-texto dark:border-slate-500 shadow-hard-sm pointer-events-auto">
                <button
                    type="button"
                    class="flex-1 min-h-[38px] inline-flex items-center justify-between gap-3 px-3.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-slate-800 hover:bg-zinc-200 dark:hover:bg-slate-700 text-left text-xs text-zinc-600 dark:text-slate-300 border border-zinc-300 dark:border-slate-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                    data-testid="desktop-sticky-search-trigger"
                    @click="emit('focusSearch')"
                >
                    <span class="inline-flex items-center gap-2 truncate">
                        <Search class="w-3.5 h-3.5 text-brand-primario shrink-0" aria-hidden="true" />
                        <span class="truncate font-medium">
                            {{ searchQuery ? `Buscando: "${searchQuery}"` : 'Buscar llaveros, pines, stickers...' }}
                        </span>
                    </span>
                    <kbd class="hidden desktop-keyboard:inline-flex items-center px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-zinc-300 dark:border-slate-700 font-mono text-[10px] font-bold">
                        Ctrl + K
                    </kbd>
                </button>

                <div class="flex items-center gap-2 shrink-0">
                    <button
                        type="button"
                        class="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-acento text-zinc-950 font-display text-xs font-bold border border-zinc-950 hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                        data-testid="desktop-sticky-filters-trigger"
                        @click="emit('openFilters')"
                    >
                        <SlidersHorizontal class="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Filtros{{ activeFilterCount > 0 ? ` (${activeFilterCount})` : '' }}</span>
                    </button>

                    <button
                        v-if="hasActiveChips"
                        type="button"
                        class="min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-bold text-brand-secundario hover:text-brand-primario hover:underline cursor-pointer"
                        data-testid="desktop-sticky-reset"
                        @click="emit('resetAll')"
                    >
                        Restablecer
                    </button>
                </div>
            </div>
        </aside>
    </Transition>
</template>
