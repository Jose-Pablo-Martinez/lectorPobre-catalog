<!--
  @file ProductDetailSkeleton.vue
  @description Skeleton estructural espejo del Split Layout de `pages/product/[slug].vue`
  (`lg:col-span-6` galería + miniaturas / `lg:col-span-6` badges, selector y Buy Box)
  para evitar falsos estados de "no encontrado" y saltos de layout en redes lentas.
  Compatible con Dark Mode (RF-15, RNF-05) y `prefers-reduced-motion`.
  @satisfies RF-02, RF-15, RNF-02, RNF-05
-->
<script setup lang="ts">
const OUTER_SHIMMER_CLASSES = 'bg-zinc-200/80 dark:bg-slate-800/80 lp-skeleton-shimmer';
const INNER_SHIMMER_CLASSES = 'bg-zinc-200/80 dark:bg-slate-700/60 lp-skeleton-shimmer';
</script>

<template>
    <section
        class="relative grid grid-cols-1 desktop:grid-cols-12 gap-6 desktop:gap-8 items-start"
        aria-busy="true"
        aria-label="Cargando detalle del producto"
        data-testid="product-detail-skeleton"
    >
        <output class="sr-only">Cargando detalle de la pieza...</output>

        <!-- Columna izquierda: Galería 1:1 y tira de miniaturas -->
        <div class="desktop:col-span-6 space-y-3 sm:space-y-4" aria-hidden="true">
            <div
                class="aspect-square w-full rounded-2xl border border-zinc-200 dark:border-slate-800"
                :class="OUTER_SHIMMER_CLASSES"
            />
            <div class="grid grid-cols-5 gap-2.5 sm:gap-3">
                <div
                    v-for="n in 4"
                    :key="n"
                    class="min-h-[44px] aspect-square rounded-lg border border-zinc-200 dark:border-slate-800"
                    :class="OUTER_SHIMMER_CLASSES"
                />
            </div>
        </div>

        <!-- Columna derecha: Tarjeta de Buy Box, selector de variantes y descripción -->
        <div class="desktop:col-span-6 space-y-6" aria-hidden="true">
            <div class="bg-white dark:bg-slate-900/90 rounded-2xl border border-zinc-200 dark:border-slate-800 p-5 sm:p-6 space-y-5 shadow-sm">
                <!-- Badges superiores -->
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                        <div class="h-6 w-24 rounded-full" :class="INNER_SHIMMER_CLASSES" />
                        <div class="h-6 w-28 rounded-full" :class="INNER_SHIMMER_CLASSES" />
                    </div>
                    <div class="h-6 w-24 rounded" :class="INNER_SHIMMER_CLASSES" />
                </div>

                <!-- Título y precio -->
                <div class="space-y-2">
                    <div class="h-7 w-4/5 rounded" :class="INNER_SHIMMER_CLASSES" />
                    <div class="h-8 w-1/3 rounded" :class="INNER_SHIMMER_CLASSES" />
                </div>

                <!-- Simulación de selector táctil de variantes -->
                <div class="space-y-2.5">
                    <div class="h-3.5 w-20 rounded" :class="INNER_SHIMMER_CLASSES" />
                    <div class="flex flex-wrap gap-2">
                        <div
                            v-for="chip in 3"
                            :key="chip"
                            class="min-h-[44px] w-24 rounded-lg"
                            :class="INNER_SHIMMER_CLASSES"
                        />
                    </div>
                </div>

                <!-- Simulación de Buy Box: stepper + 2 botones CTA -->
                <div class="pt-4 border-t border-zinc-200 dark:border-slate-800 space-y-3">
                    <div class="min-h-[44px] w-36 rounded-lg" :class="INNER_SHIMMER_CLASSES" />
                    <div class="min-h-[48px] w-full rounded-lg" :class="INNER_SHIMMER_CLASSES" />
                    <div class="min-h-[44px] w-full rounded-lg" :class="INNER_SHIMMER_CLASSES" />
                </div>

                <!-- Líneas de descripción secundaria -->
                <div class="pt-4 border-t border-zinc-100 dark:border-slate-800 space-y-2">
                    <div class="h-3.5 w-full rounded" :class="INNER_SHIMMER_CLASSES" />
                    <div class="h-3.5 w-11/12 rounded" :class="INNER_SHIMMER_CLASSES" />
                    <div class="h-3.5 w-2/3 rounded" :class="INNER_SHIMMER_CLASSES" />
                </div>
            </div>
        </div>
    </section>
</template>
