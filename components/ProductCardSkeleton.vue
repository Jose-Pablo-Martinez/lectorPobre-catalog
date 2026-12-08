<!--
  @file ProductCardSkeleton.vue
  @description Skeleton estructural espejo de `ProductCard.vue` (`aspect-square`, categoría,
  título de dos líneas, precio y botón táctil `min-h-[44px]`) para prevenir saltos de layout
  (`CLS < 0.1`) durante la carga inicial del catálogo en redes lentas.
  Compatible con Dark Mode (RF-15, RNF-05) y con las 3 variantes visuales `RF-16`.
  @satisfies RF-01, RF-15, RF-16, RNF-02, RNF-05
-->
<script setup lang="ts">
const SHIMMER_BLOCK_CLASSES = 'bg-zinc-200/80 dark:bg-slate-700/60 motion-safe:animate-pulse';
</script>

<template>
    <div
        class="tarjeta-producto bg-white dark:bg-slate-800/90 rounded-xl border border-zinc-200 dark:border-slate-700/80 overflow-hidden shadow-sm flex flex-col"
        aria-hidden="true"
        data-testid="product-card-skeleton"
    >
        <!-- Marco 1:1 equivalente al contenedor de imagen de ProductCard (evita override de fondo en variante minimalista) -->
        <div class="aspect-square overflow-hidden border-b border-zinc-100 dark:border-slate-700/60">
            <div class="w-full h-full" :class="SHIMMER_BLOCK_CLASSES" />
        </div>

        <!-- Cuerpo estructural con jerarquía de texto, precio y CTA táctil -->
        <div class="flex flex-col flex-1 justify-between p-3.5 sm:p-4 gap-3">
            <div class="space-y-2">
                <div class="h-3 w-1/3 rounded" :class="SHIMMER_BLOCK_CLASSES" />
                <div class="h-4 w-5/6 rounded" :class="SHIMMER_BLOCK_CLASSES" />
                <div class="h-4 w-2/3 rounded" :class="SHIMMER_BLOCK_CLASSES" />
            </div>

            <div class="pt-2.5 border-t border-zinc-100 dark:border-slate-700/60 space-y-2.5">
                <div class="flex items-baseline justify-between gap-2">
                    <div class="h-4 w-1/4 rounded" :class="SHIMMER_BLOCK_CLASSES" />
                    <div class="h-5 w-1/3 rounded" :class="SHIMMER_BLOCK_CLASSES" />
                </div>
                <div class="min-h-[44px] w-full rounded-lg" :class="SHIMMER_BLOCK_CLASSES" />
            </div>
        </div>
    </div>
</template>
