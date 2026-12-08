<!--
  @file ActionLinkButton.vue
  @description Enlace táctil reutilizable con estética Neo-Pop ("Taller Urbano")
  para acciones de navegación primarias y secundarias en el catálogo y páginas
  informativas/legales (`/info`, `/terminos`, detalle de producto).
  Garantiza altura mínima táctil >= 44px, contraste accesible y soporte Dark Mode.
  @satisfies RF-01, RF-15, RNF-05
-->
<script setup lang="ts">
import { computed } from 'vue';

export interface ActionLinkButtonProps {
    /** Ruta o URL destino del enlace. */
    href: string;
    /** Variante visual Neo-Pop (`primary` destacado, `secondary` neutro). */
    variant?: 'primary' | 'secondary';
    /** Tamaño tipográfico del botón (`sm` compacto o `md` estándar). */
    size?: 'sm' | 'md';
    /** Si es true, ocupa el ancho completo en pantallas móviles. */
    fullWidthMobile?: boolean;
}

const props = withDefaults(defineProps<ActionLinkButtonProps>(), {
    variant: 'secondary',
    size: 'md',
    fullWidthMobile: false,
});

const VARIANT_CLASSES: Record<'primary' | 'secondary', string> = {
    primary:
        'bg-brand-primario hover:opacity-95 text-white border-brand-texto dark:border-slate-400',
    secondary:
        'bg-white dark:bg-slate-800 hover:bg-brand-acento dark:hover:bg-brand-acento text-brand-texto dark:text-slate-100 hover:text-zinc-950 dark:hover:text-zinc-950 border-brand-texto dark:border-slate-600',
};

const SIZE_CLASSES: Record<'sm' | 'md', string> = {
    sm: 'px-4 py-2 text-xs',
    md: 'px-4 py-2.5 text-xs sm:text-sm',
};

const isInternalRoute = computed<boolean>(() => props.href.startsWith('/'));

const computedClasses = computed<string[]>(() => [
    'min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg font-display font-bold border-2 transition-all',
    'shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)]',
    'active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario',
    VARIANT_CLASSES[props.variant],
    SIZE_CLASSES[props.size],
    props.fullWidthMobile ? 'w-full sm:w-auto' : 'w-auto',
]);
</script>

<template>
    <NuxtLink
        v-if="isInternalRoute"
        :to="href"
        :class="computedClasses"
    >
        <slot name="icon-left" />
        <slot />
        <slot name="icon-right" />
    </NuxtLink>
    <a
        v-else
        :href="href"
        :class="computedClasses"
    >
        <slot name="icon-left" />
        <slot />
        <slot name="icon-right" />
    </a>
</template>
