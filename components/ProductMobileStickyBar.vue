<!--
  @file ProductMobileStickyBar.vue
  @description Barra sticky inferior exclusiva para móvil (`< lg`) en `pages/product/[slug].vue`,
  visible cuando el Buy Box sale del viewport y oculta si entra el footer o algún modal.
  Respeta `env(safe-area-inset-bottom)`, objetivos `min-h-[44px]` y Dark Mode.
  @satisfies RF-02, RF-14, RF-15, RNF-02, RNF-05
-->
<script setup lang="ts">
import { ShoppingBag } from 'lucide-vue-next';

export interface ProductMobileStickyBarProps {
    visible: boolean;
    label: string;
    priceFormatted: string;
}

const { visible, label, priceFormatted } = defineProps<ProductMobileStickyBarProps>();

const emit = defineEmits<{
    add: [];
}>();
</script>

<template>
    <!-- Barra sticky inferior exclusiva móvil (< lg) cuando el Buy Box sale del viewport y no tapa el footer -->
    <Transition name="lp-sticky-bar">
        <div
            v-if="visible"
            class="desktop:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-t-2 border-brand-texto dark:border-slate-700 px-4 pt-2.5 short:pt-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] short:pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,0,0,0.08)]"
            data-testid="mobile-sticky-cta"
        >
            <div class="max-w-7xl mx-auto flex items-center justify-between gap-3">
                <div class="min-w-0">
                    <p class="font-sans text-xs font-semibold text-zinc-600 dark:text-slate-300 truncate">
                        {{ label }}
                    </p>
                    <p class="font-mono font-extrabold text-base text-brand-primario leading-tight">
                        {{ priceFormatted }}
                    </p>
                </div>

                <button
                    type="button"
                    class="min-h-[44px] shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-brand-primario text-white font-display text-sm font-bold border-2 border-brand-texto dark:border-slate-400 shadow-hard-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                    data-testid="mobile-sticky-add-button"
                    @click="emit('add')"
                >
                    <ShoppingBag class="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Agregar</span>
                </button>
            </div>
        </div>
    </Transition>
</template>
