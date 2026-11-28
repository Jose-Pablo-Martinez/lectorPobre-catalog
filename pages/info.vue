<!--
  @file info.vue
  @description Página pública `/info` que presenta el emprendimiento Lector Pobre,
  aclara su giro de arte e ilustración independiente (no librería), muestra el diagrama
  visual SVG del flujo de compra por WhatsApp y detalla cuidados básicos de las piezas.
  @satisfies RF-01, RF-05, RF-15, RF-17, RF-20, RNF-05
-->
<script setup lang="ts">
import { type Component } from 'vue';
import {
    ArrowRight,
    MapPin,
    MessageCircle,
    Palette,
    ShieldCheck,
    Sparkles,
} from 'lucide-vue-next';
import ActionLinkButton from '~/components/ActionLinkButton.vue';
import ExpandableInfoCard from '~/components/ExpandableInfoCard.vue';
import InfoPageHeader from '~/components/InfoPageHeader.vue';
import PurchaseFlowDiagram from '~/components/PurchaseFlowDiagram.vue';
import {
    BRAND_HIGHLIGHTS,
    BRAND_STORY_PARAGRAPHS,
    CARE_GUIDELINES,
    STORE_INFO_SEO,
    type BrandHighlightIcon,
} from '~/composables/content/storeInfoContent';
import { useStaticPageSeo } from '~/composables/useStructuredData';

const HIGHLIGHT_ICONS: Record<BrandHighlightIcon, Component> = {
    palette: Palette,
    sparkles: Sparkles,
    mapPin: MapPin,
    messageCircle: MessageCircle,
};

useStaticPageSeo({
    path: '/info',
    title: STORE_INFO_SEO.title,
    description: STORE_INFO_SEO.description,
    breadcrumbLabel: 'Sobre Lector Pobre',
    pageType: 'AboutPage',
});
</script>

<template>
    <div class="space-y-7 sm:space-y-10" data-testid="info-page">
        <InfoPageHeader
            eyebrow="Sobre el taller"
            title="Conoce Lector Pobre"
            subtitle="Arte independiente, ilustración original y piezas hechas con detalle desde Yucatán. Descubre quién está detrás del catálogo y cómo funciona tu pedido por WhatsApp."
            breadcrumb-label="Sobre Lector Pobre"
        />

        <!-- Historia del emprendimiento y atributos de marca -->
        <section aria-labelledby="about-story-heading" class="space-y-5 sm:space-y-6">
            <div class="rounded-2xl bg-white dark:bg-slate-900/90 border border-zinc-200 dark:border-slate-800 p-5 sm:p-8 shadow-sm flex flex-col md:flex-row items-center gap-5 sm:gap-6 transition-colors">
                <div
                    class="w-24 h-24 sm:w-28 sm:h-28 mx-auto md:mx-0 rounded-2xl bg-brand-fondo dark:bg-slate-950 border-2 border-brand-texto dark:border-slate-700 p-2 flex items-center justify-center shrink-0"
                    data-testid="info-brand-logo-box"
                >
                    <img
                        src="/logo.png"
                        alt="Logotipo del taller Lector Pobre"
                        width="104"
                        height="96"
                        loading="lazy"
                        class="w-full h-full object-contain"
                    />
                </div>

                <div class="space-y-3">
                    <h2
                        id="about-story-heading"
                        class="font-display font-bold text-xl sm:text-2xl text-zinc-900 dark:text-slate-100 text-center md:text-left"
                    >
                        Qué es este proyecto
                    </h2>
                    <p
                        v-for="(paragraph, idx) in BRAND_STORY_PARAGRAPHS"
                        :key="idx"
                        class="font-sans text-sm sm:text-base text-zinc-700 dark:text-slate-300 leading-relaxed"
                    >
                        {{ paragraph }}
                    </p>
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <ExpandableInfoCard
                    v-for="item in BRAND_HIGHLIGHTS"
                    :key="item.id"
                    :card-id="item.id"
                    :badge="item.badge"
                    :title="item.title"
                    :description="item.description"
                    always-open-from="sm"
                    :data-testid="`highlight-card-${item.id}`"
                >
                    <template #icon>
                        <component
                            :is="HIGHLIGHT_ICONS[item.iconKey]"
                            class="w-5 h-5 text-brand-primario"
                            aria-hidden="true"
                        />
                    </template>
                </ExpandableInfoCard>
            </div>
        </section>

        <!-- Flujo visual de compra con diagrama SVG -->
        <section aria-labelledby="how-to-buy-heading" class="space-y-4 sm:space-y-5">
            <div class="space-y-1.5">
                <h2
                    id="how-to-buy-heading"
                    class="font-display font-bold text-xl sm:text-2xl text-zinc-900 dark:text-slate-100"
                >
                    Cómo funciona tu compra
                </h2>
                <p class="font-sans text-sm sm:text-base text-zinc-600 dark:text-slate-300 max-w-2xl">
                    Selecciona cualquier paso del diagrama para consultar los detalles de nuestro proceso de cotización y entrega.
                </p>
            </div>

            <PurchaseFlowDiagram />
        </section>

        <!-- Cuidados básicos de las piezas -->
        <section aria-labelledby="care-heading" class="space-y-3 sm:space-y-4">
            <h2
                id="care-heading"
                class="font-display font-bold text-xl sm:text-2xl text-zinc-900 dark:text-slate-100"
            >
                Cuidados básicos de tus piezas
            </h2>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                <ExpandableInfoCard
                    v-for="guide in CARE_GUIDELINES"
                    :key="guide.id"
                    :card-id="guide.id"
                    :title="guide.category"
                    :description="guide.recommendation"
                    always-open-from="md"
                    :data-testid="`care-card-${guide.id}`"
                />
            </div>
        </section>

        <!-- Acciones finales -->
        <section
            aria-label="Siguientes pasos"
            class="rounded-2xl bg-white dark:bg-slate-900/90 border-2 border-brand-texto dark:border-slate-700 p-5 sm:p-6 shadow-hard dark:shadow-[4px_4px_0px_rgba(0,0,0,0.6)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4"
        >
            <div class="space-y-1">
                <h2 class="font-display font-bold text-lg text-zinc-900 dark:text-slate-100">
                    ¿Listo para explorar el catálogo?
                </h2>
                <p class="font-sans text-xs sm:text-sm text-zinc-600 dark:text-slate-300">
                    Descubre las piezas disponibles o revisa nuestras condiciones de compra conforme a la LFPC.
                </p>
            </div>

            <div class="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
                <ActionLinkButton
                    href="/"
                    variant="primary"
                    :full-width-mobile="true"
                    data-testid="info-cta-catalog"
                >
                    <span>Explorar el catálogo</span>
                    <template #icon-right>
                        <ArrowRight class="w-4 h-4" aria-hidden="true" />
                    </template>
                </ActionLinkButton>

                <ActionLinkButton
                    href="/terminos"
                    variant="secondary"
                    :full-width-mobile="true"
                    data-testid="info-cta-terms"
                >
                    <template #icon-left>
                        <ShieldCheck class="w-4 h-4" aria-hidden="true" />
                    </template>
                    <span>Términos y Condiciones</span>
                </ActionLinkButton>
            </div>
        </section>
    </div>
</template>
