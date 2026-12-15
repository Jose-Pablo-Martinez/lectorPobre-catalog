<!--
  @file AsyncOverlayFallback.vue
  @description Indicador ligero y accesible mostrado únicamente cuando un overlay diferido
  (`CartDrawer`, `MobileFilterSheet`, `VariantQuickSelectModal`, `CommentsModal`) se abre
  en redes lentas antes de completar la descarga de su chunk JS.
  @satisfies RNF-02, RNF-05
-->
<template>
    <output
        aria-live="polite"
        class="block fixed inset-x-4 bottom-4 sm:inset-x-auto sm:right-6 sm:bottom-6 z-50 max-w-xs p-3.5 rounded-xl bg-white dark:bg-slate-900 border-2 border-brand-texto dark:border-slate-600 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] pointer-events-none"
        data-testid="async-overlay-fallback"
    >
        <span class="sr-only">Cargando panel interactivo...</span>
        <div class="space-y-2" aria-hidden="true">
            <div class="h-3.5 w-28 rounded bg-zinc-200/80 dark:bg-slate-700/60 lp-skeleton-shimmer" />
            <div class="h-3 w-44 rounded bg-zinc-200/80 dark:bg-slate-700/60 lp-skeleton-shimmer" />
        </div>
    </output>
</template>
