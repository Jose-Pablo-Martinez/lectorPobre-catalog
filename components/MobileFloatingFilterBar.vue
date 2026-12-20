<!--
  @file MobileFloatingFilterBar.vue
  @description Thumb-zone floating quick pill shown on mobile/touch viewports after
  scrolling past the main search toolbar, preventing pogo-sticking (Option 2).
  @satisfies RF-04, RF-18, RNF-05
-->
<script setup lang="ts">
import { Search, SlidersHorizontal } from 'lucide-vue-next';

export interface MobileFloatingFilterBarProps {
    visible: boolean;
    activeFilterCount: number;
    hasSearchQuery: boolean;
}

defineProps<MobileFloatingFilterBarProps>();

const emit = defineEmits<{
    focusSearch: [];
    openFilters: [];
}>();
</script>

<template>
    <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0 scale-95"
        enter-to-class="opacity-100 scale-100"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="opacity-100 scale-100"
        leave-to-class="opacity-0 scale-95"
    >
        <div
            v-if="visible"
            class="desktop:hidden fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] tablet:bottom-[calc(1.5rem+env(safe-area-inset-bottom,0px))] short:bottom-[calc(0.625rem+env(safe-area-inset-bottom,0px))] inset-x-0 z-30 flex justify-center px-4 pointer-events-none !mt-0"
            data-testid="mobile-floating-bar"
        >
            <div class="pointer-events-auto inline-flex items-center gap-1 tablet:gap-1.5 p-1.5 tablet:p-2 rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-2 border-brand-texto dark:border-slate-500 shadow-hard dark:shadow-[4px_4px_0px_rgba(0,0,0,0.7)]">
                <button
                    type="button"
                    class="min-h-[44px] tablet:min-h-[54px] inline-flex items-center gap-2 tablet:gap-2.5 px-4 tablet:px-7 py-2 tablet:py-3 rounded-full text-xs tablet:text-base font-display font-bold text-brand-texto dark:text-slate-100 hover:bg-zinc-100 dark:hover:bg-slate-800 transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                    aria-label="Ir al buscador"
                    data-testid="floating-search-button"
                    @click="emit('focusSearch')"
                >
                    <Search class="w-4 h-4 tablet:w-5 tablet:h-5 text-brand-primario shrink-0" aria-hidden="true" />
                    <span>Buscar</span>
                    <span
                        v-if="hasSearchQuery"
                        class="w-2 h-2 rounded-full bg-brand-secundario shrink-0"
                        aria-hidden="true"
                        data-testid="floating-search-active-dot"
                    />
                </button>

                <span
                    class="h-6 tablet:h-7 w-px bg-zinc-300 dark:bg-slate-700 shrink-0"
                    aria-hidden="true"
                />

                <button
                    type="button"
                    class="min-h-[44px] tablet:min-h-[54px] inline-flex items-center gap-2 tablet:gap-2.5 px-4 tablet:px-7 py-2 tablet:py-3 rounded-full text-xs tablet:text-base font-display font-bold text-brand-texto dark:text-slate-100 hover:bg-zinc-100 dark:hover:bg-slate-800 transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                    aria-label="Abrir filtros"
                    data-testid="floating-filter-button"
                    @click="emit('openFilters')"
                >
                    <SlidersHorizontal class="w-4 h-4 tablet:w-5 tablet:h-5 text-brand-secundario shrink-0" aria-hidden="true" />
                    <span>Filtrar</span>
                    <span
                        v-if="activeFilterCount > 0"
                        class="inline-flex items-center justify-center min-w-[1.25rem] tablet:min-w-[1.5rem] h-5 tablet:h-6 px-1.5 tablet:px-2 rounded-full bg-brand-acento text-zinc-950 font-mono text-[11px] tablet:text-xs font-extrabold border border-zinc-950"
                        data-testid="floating-filter-count"
                    >
                        {{ activeFilterCount }}
                    </span>
                </button>
            </div>
        </div>
    </Transition>
</template>
