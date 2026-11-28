<!--
  @file terminos.vue
  @description Página pública `/terminos` de Lector Pobre con diseño escaneable
  (tarjetas resumen TL;DR, tabla de contenidos responsiva y cláusulas claras) alineada
  con las disposiciones obligatorias de la LFPC / PROFECO para ventas a distancia.
  @satisfies RF-01, RF-17, RF-20, RNF-05
-->
<script setup lang="ts">
import { computed, ref } from 'vue';
import { ArrowRight, ChevronDown, Info } from 'lucide-vue-next';
import InfoPageHeader from '~/components/InfoPageHeader.vue';
import LegalTocNav from '~/components/LegalTocNav.vue';
import {
    buildTermsTocItems,
    TERMS_LEGAL_DISCLAIMER,
    TERMS_LAST_UPDATED,
    TERMS_SECTIONS,
    TERMS_SEO,
    TERMS_SUMMARY_HIGHLIGHTS,
} from '~/composables/content/legalTermsContent';
import { buildStaticPageJsonLd, removeTrailingSlash } from '~/composables/useStructuredData';

const tocItems = computed(() => buildTermsTocItems(TERMS_SECTIONS));
const activeSectionId = ref<string>(TERMS_SECTIONS[0]?.id ?? '');
const expandedSectionId = ref<string | null>(TERMS_SECTIONS[0]?.id ?? null);
const expandedFaqId = ref<string | null>(null);

const handleSelectSection = (sectionId: string): void => {
    activeSectionId.value = sectionId;
    expandedSectionId.value = sectionId;
};

const toggleSectionDetail = (sectionId: string): void => {
    expandedSectionId.value =
        expandedSectionId.value === sectionId ? null : sectionId;
};

const toggleFaq = (sectionId: string): void => {
    expandedFaqId.value = expandedFaqId.value === sectionId ? null : sectionId;
};

try {
    const runtimeConfig = useRuntimeConfig();
    const siteUrl = removeTrailingSlash(
        runtimeConfig.public.siteUrl || 'https://lectorpobre.vercel.app'
    );
    const canonicalUrl = `${siteUrl}/terminos`;
    const jsonLd = buildStaticPageJsonLd({
        siteUrl,
        path: '/terminos',
        title: TERMS_SEO.title,
        description: TERMS_SEO.description,
        breadcrumbLabel: 'Términos y Condiciones',
        pageType: 'WebPage',
    });

    useSeoMeta({
        title: TERMS_SEO.title,
        description: TERMS_SEO.description,
        ogTitle: TERMS_SEO.title,
        ogDescription: TERMS_SEO.description,
        ogUrl: canonicalUrl,
        ogType: 'website',
        twitterCard: 'summary_large_image',
    });

    useHead({
        link: [{ rel: 'canonical', href: canonicalUrl }],
        script: [
            {
                type: 'application/ld+json',
                innerHTML: JSON.stringify(jsonLd),
            },
        ],
    });
} catch {
    // Fallback seguro fuera del runtime de Nuxt en pruebas unitarias
}
</script>

<template>
    <div class="space-y-8 sm:space-y-10" data-testid="terms-page">
        <InfoPageHeader
            eyebrow="Políticas de compra y marco según la LFPC"
            title="Términos y Condiciones"
            subtitle="Reglas claras y transparentes aplicadasa pedidos realizados mediante el catálogo web y concretados por WhatsApp, conforme a la Ley Federal de Protección al Consumidor en México."
            breadcrumb-label="Términos y Condiciones"
            :meta-text="`Última actualización: ${TERMS_LAST_UPDATED}`"
        />

        <!-- Tarjetas de resumen rápido (TL;DR) con carrusel móvil y grid desktop -->
        <section aria-labelledby="terms-summary-heading" class="space-y-3">
            <h2
                id="terms-summary-heading"
                class="font-display font-bold text-lg sm:text-xl text-zinc-900 dark:text-slate-100"
            >
                En resumen
            </h2>

            <div class="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1 -mx-4 px-4 no-scrollbar md:grid md:grid-cols-3 md:gap-4 md:mx-0 md:px-0 md:overflow-visible">
                <a
                    v-for="item in TERMS_SUMMARY_HIGHLIGHTS"
                    :key="item.id"
                    :href="`#${item.anchorId}`"
                    class="min-w-[245px] shrink-0 snap-start md:min-w-0 rounded-xl bg-white dark:bg-slate-900/90 border-2 border-zinc-200 dark:border-slate-800 hover:border-brand-secundario dark:hover:border-sky-400 p-4 md:p-5 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario block"
                    :data-testid="`summary-card-${item.id}`"
                    @click="handleSelectSection(item.anchorId)"
                >
                    <p class="font-mono font-extrabold text-xl text-brand-primario">
                        {{ item.metric }}
                    </p>
                    <h3 class="font-display font-bold text-base text-zinc-900 dark:text-slate-100 mt-1">
                        {{ item.label }}
                    </h3>
                    <p class="font-sans text-xs sm:text-sm text-zinc-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                        {{ item.detail }}
                    </p>
                </a>
            </div>
        </section>

        <!-- Índice lateral + cláusulas completas -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            <div class="lg:col-span-4">
                <LegalTocNav
                    :items="tocItems"
                    :active-id="activeSectionId"
                    @select="handleSelectSection"
                />
            </div>

            <div class="lg:col-span-8 space-y-4 sm:space-y-6">
                <section
                    v-for="section in TERMS_SECTIONS"
                    :id="section.id"
                    :key="section.id"
                    class="scroll-mt-28 rounded-2xl bg-white dark:bg-slate-900/90 border border-zinc-200 dark:border-slate-800 p-4 sm:p-7 shadow-sm space-y-3 sm:space-y-4 transition-colors"
                    :aria-labelledby="`term-heading-${section.id}`"
                    :data-testid="`term-section-${section.id}`"
                >
                    <h2
                        :id="`term-heading-${section.id}`"
                        class="font-display font-bold text-lg sm:text-xl text-zinc-900 dark:text-slate-100"
                    >
                        {{ section.number }}. {{ section.title }}
                    </h2>

                    <p class="rounded-lg bg-zinc-50 dark:bg-slate-800/70 border-l-4 border-brand-secundario px-3.5 py-2.5 font-sans text-xs sm:text-sm font-semibold text-zinc-800 dark:text-slate-200 leading-relaxed">
                        {{ section.summary }}
                    </p>

                    <button
                        type="button"
                        class="md:hidden w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-zinc-50 dark:bg-slate-800 border border-zinc-200 dark:border-slate-700 font-display font-bold text-xs text-brand-secundario dark:text-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer"
                        :aria-expanded="expandedSectionId === section.id"
                        :aria-controls="`term-detail-${section.id}`"
                        :data-testid="`term-detail-toggle-${section.id}`"
                        @click="toggleSectionDetail(section.id)"
                    >
                        <span>
                            {{
                                expandedSectionId === section.id
                                    ? 'Ocultar detalle completo'
                                    : 'Leer detalle completo'
                            }}
                        </span>
                        <ChevronDown
                            class="w-4 h-4 shrink-0 transition-transform duration-200"
                            :class="{ 'rotate-180': expandedSectionId === section.id }"
                            aria-hidden="true"
                        />
                    </button>

                    <div
                        :id="`term-detail-${section.id}`"
                        :class="expandedSectionId === section.id ? 'block' : 'hidden md:block'"
                        class="space-y-4"
                        :data-testid="`term-detail-body-${section.id}`"
                    >
                        <div class="space-y-3">
                            <p
                                v-for="(paragraph, idx) in section.paragraphs"
                                :key="idx"
                                class="font-sans text-sm sm:text-base text-zinc-700 dark:text-slate-300 leading-relaxed"
                            >
                                {{ paragraph }}
                            </p>
                        </div>

                        <ul
                            v-if="section.bullets && section.bullets.length > 0"
                            class="list-disc pl-5 space-y-1.5 font-sans text-sm text-zinc-700 dark:text-slate-300"
                        >
                            <li
                                v-for="(bullet, bIdx) in section.bullets"
                                :key="bIdx"
                                class="leading-relaxed"
                            >
                                {{ bullet }}
                            </li>
                        </ul>

                        <!-- Aclaración desplegable opcional accesible -->
                        <div
                            v-if="section.faqQuestion && section.faqAnswer"
                            class="pt-2 border-t border-zinc-100 dark:border-slate-800"
                        >
                            <button
                                type="button"
                                class="w-full min-h-[44px] flex items-center justify-between gap-3 py-2 text-left font-display font-semibold text-sm text-brand-secundario dark:text-sky-300 hover:text-brand-primario focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario rounded cursor-pointer"
                                :aria-expanded="expandedFaqId === section.id"
                                :aria-controls="`faq-panel-${section.id}`"
                                :data-testid="`faq-toggle-${section.id}`"
                                @click="toggleFaq(section.id)"
                            >
                                <span>{{ section.faqQuestion }}</span>
                                <ChevronDown
                                    class="w-4 h-4 shrink-0 transition-transform duration-200"
                                    :class="{ 'rotate-180': expandedFaqId === section.id }"
                                    aria-hidden="true"
                                />
                            </button>

                            <div
                                v-show="expandedFaqId === section.id"
                                :id="`faq-panel-${section.id}`"
                                class="mt-1.5 rounded-lg bg-zinc-50 dark:bg-slate-800/60 p-3.5 font-sans text-xs sm:text-sm text-zinc-700 dark:text-slate-300 leading-relaxed"
                                :data-testid="`faq-panel-${section.id}`"
                            >
                                {{ section.faqAnswer }}
                            </div>
                        </div>
                    </div>
                </section>

                <!-- Aviso orientativo y navegación cruzada -->
                <div class="rounded-2xl bg-zinc-100/80 dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 p-5 space-y-4">
                    <div class="flex items-start gap-2.5 text-xs sm:text-sm text-zinc-600 dark:text-slate-400">
                        <Info class="w-4 h-4 text-brand-secundario shrink-0 mt-0.5" aria-hidden="true" />
                        <p class="font-sans leading-relaxed">
                            {{ TERMS_LEGAL_DISCLAIMER }}
                        </p>
                    </div>

                    <div class="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
                        <a
                            href="/info"
                            class="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-brand-acento dark:hover:bg-brand-acento text-brand-texto dark:text-slate-100 hover:text-zinc-950 dark:hover:text-zinc-950 font-display text-xs sm:text-sm font-bold border-2 border-brand-texto dark:border-slate-600 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                            data-testid="terms-to-info-link"
                        >
                            <span>Conoce más sobre Lector Pobre</span>
                            <ArrowRight class="w-4 h-4" aria-hidden="true" />
                        </a>

                        <a
                            href="/"
                            class="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-brand-primario text-white font-display text-xs sm:text-sm font-bold border-2 border-brand-texto dark:border-slate-400 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                        >
                            <span>Volver al catálogo</span>
                        </a>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>
