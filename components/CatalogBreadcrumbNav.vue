<!--
  @file CatalogBreadcrumbNav.vue
  @description Barra superior compartida con botón táctil de retorno al catálogo y migas de pan accesibles.
  Centraliza el patrón de navegación superior usado en detalle de producto, `/info` y `/terminos`.
  @satisfies RF-01, RF-20, RNF-05
-->
<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next';
import ActionLinkButton from '~/components/ActionLinkButton.vue';

export interface CatalogBreadcrumbNavProps {
    /** Controla si se muestra la ruta de migas de pan a la derecha. */
    showBreadcrumbs?: boolean;
    /** Identificador `data-testid` aplicado al elemento `<ol>` de migas de pan. */
    breadcrumbsTestId?: string;
}

withDefaults(defineProps<CatalogBreadcrumbNavProps>(), {
    showBreadcrumbs: true,
    breadcrumbsTestId: 'breadcrumbs',
});
</script>

<template>
    <nav
        aria-label="Ruta de navegación"
        class="flex flex-wrap items-center justify-between gap-3"
    >
        <ActionLinkButton
            href="/"
            size="sm"
            data-testid="back-to-catalog-link"
        >
            <template #icon-left>
                <ArrowLeft class="w-4 h-4" aria-hidden="true" />
            </template>
            <span>Volver al catálogo</span>
        </ActionLinkButton>

        <ol
            v-if="showBreadcrumbs"
            class="flex flex-wrap items-center gap-1.5 font-sans text-xs text-zinc-600 dark:text-slate-400"
            :data-testid="breadcrumbsTestId"
        >
            <li>
                <NuxtLink
                    to="/"
                    class="hover:text-brand-secundario hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario rounded px-1"
                >
                    Catálogo
                </NuxtLink>
            </li>
            <slot />
        </ol>
    </nav>
</template>
