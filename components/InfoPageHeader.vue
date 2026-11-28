<!--
  @file InfoPageHeader.vue
  @description Encabezado reutilizable para páginas institucionales y legales (`/info`, `/terminos`).
  Incluye botón de regreso al catálogo, migas de pan semánticas y bloque hero Neo-Pop
  compatible con modo claro/oscuro y navegación accesible por teclado.
  @satisfies RF-01, RF-20, RNF-05
-->
<script setup lang="ts">
import { CalendarClock } from 'lucide-vue-next';
import CatalogBreadcrumbNav from '~/components/CatalogBreadcrumbNav.vue';

export interface InfoPageHeaderProps {
    /** Etiqueta superior de categoría temática. */
    eyebrow: string;
    /** Título principal H1 de la página. */
    title: string;
    /** Subtítulo descriptivo de apoyo. */
    subtitle: string;
    /** Nombre actual mostrado en las migas de pan. */
    breadcrumbLabel: string;
    /** Texto de metadato opcional (por ejemplo, fecha de última actualización). */
    metaText?: string;
}

withDefaults(defineProps<InfoPageHeaderProps>(), {
    metaText: undefined,
});
</script>

<template>
    <div class="space-y-5">
        <CatalogBreadcrumbNav breadcrumbs-test-id="static-page-breadcrumbs">
            <li aria-hidden="true">›</li>
            <li
                class="font-semibold text-zinc-900 dark:text-slate-200"
                aria-current="page"
            >
                {{ breadcrumbLabel }}
            </li>
        </CatalogBreadcrumbNav>

        <header
            class="rounded-2xl bg-gradient-to-r from-blue-50/70 via-white to-pink-50/70 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 border-2 border-brand-texto dark:border-slate-700 p-4 sm:p-8 shadow-hard dark:shadow-[4px_4px_0px_rgba(0,0,0,0.6)] space-y-2.5 sm:space-y-3 transition-colors"
        >
            <span
                class="inline-flex items-center px-3 py-1 rounded-full bg-brand-acento text-zinc-950 font-mono text-xs font-bold uppercase tracking-wider border border-zinc-950"
                data-testid="info-page-eyebrow"
            >
                {{ eyebrow }}
            </span>

            <h1
                class="font-display font-extrabold text-2xl sm:text-4xl text-zinc-900 dark:text-slate-100 tracking-tight leading-tight"
                data-testid="info-page-title"
            >
                {{ title }}
            </h1>

            <p class="font-sans text-sm sm:text-base text-zinc-700 dark:text-slate-300 max-w-3xl leading-relaxed">
                {{ subtitle }}
            </p>

            <p
                v-if="metaText"
                class="inline-flex items-center gap-1.5 pt-1 font-mono text-xs font-semibold text-zinc-600 dark:text-slate-400"
                data-testid="info-page-meta"
            >
                <CalendarClock class="w-3.5 h-3.5 text-brand-secundario shrink-0" aria-hidden="true" />
                <span>{{ metaText }}</span>
            </p>
        </header>
    </div>
</template>
