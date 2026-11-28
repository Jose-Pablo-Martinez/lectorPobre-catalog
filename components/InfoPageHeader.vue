<!--
  @file InfoPageHeader.vue
  @description Encabezado reutilizable para páginas institucionales y legales (`/info`, `/terminos`).
  Incluye botón de regreso al catálogo, migas de pan semánticas y bloque hero Neo-Pop
  compatible con modo claro/oscuro y navegación accesible por teclado.
  @satisfies RF-01, RF-20, RNF-05
-->
<script setup lang="ts">
import { ArrowLeft, CalendarClock } from 'lucide-vue-next';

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
        <nav
            aria-label="Ruta de navegación"
            class="flex flex-wrap items-center justify-between gap-3"
        >
            <a
                href="/"
                class="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-brand-acento dark:hover:bg-brand-acento text-brand-texto dark:text-slate-100 hover:text-zinc-950 dark:hover:text-zinc-950 font-display text-xs font-bold border-2 border-brand-texto dark:border-slate-600 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                data-testid="back-to-catalog-link"
            >
                <ArrowLeft class="w-4 h-4" aria-hidden="true" />
                <span>Volver al catálogo</span>
            </a>

            <ol
                class="flex flex-wrap items-center gap-1.5 font-sans text-xs text-zinc-600 dark:text-slate-400"
                data-testid="static-page-breadcrumbs"
            >
                <li>
                    <a
                        href="/"
                        class="hover:text-brand-secundario hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario rounded px-1"
                    >
                        Catálogo
                    </a>
                </li>
                <li aria-hidden="true">›</li>
                <li
                    class="font-semibold text-zinc-900 dark:text-slate-200"
                    aria-current="page"
                >
                    {{ breadcrumbLabel }}
                </li>
            </ol>
        </nav>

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
