<!--
  @file TermsNoticeLink.vue
  @description Aviso informativo reutilizable con enlace directo a `/terminos` para
  mostrar junto a los botones de cotización por WhatsApp en el carrito y la ficha
  de producto, cumpliendo transparencia previa ante PROFECO/LFPC sin alterar las URLs wa.me.
  @satisfies RF-17, RNF-05
-->
<script setup lang="ts">
import { ShieldCheck } from 'lucide-vue-next';

export interface TermsNoticeLinkProps {
    /** Contexto donde se muestra el aviso para adaptar el copy ligeramente. */
    context?: 'cart' | 'product';
}

withDefaults(defineProps<TermsNoticeLinkProps>(), {
    context: 'cart',
});

const emit = defineEmits<{
    /** Se emite cuando el usuario hace clic en el enlace hacia `/terminos`. */
    navigate: [];
}>();

const handleLinkClick = (): void => {
    emit('navigate');
};
</script>

<template>
    <div
        class="flex items-start gap-2 rounded-lg border border-zinc-200 dark:border-slate-700/80 bg-zinc-50 dark:bg-slate-800/70 px-3 py-2 text-xs text-zinc-600 dark:text-slate-300 transition-colors"
        :data-testid="`terms-notice-${context}`"
    >
        <ShieldCheck
            class="w-4 h-4 text-brand-secundario dark:text-sky-400 shrink-0 mt-0.5"
            aria-hidden="true"
        />
        <p class="font-sans leading-relaxed">
            <span>
                {{
                    context === 'cart'
                        ? 'Al enviar tu lista por WhatsApp confirmamos disponibilidad de stock del(los) producto(s), entrega y garantía.'
                        : 'Antes de confirmar tu compra por WhatsApp, revisa nuestras condiciones.'
                }}
            </span>
            {{ ' ' }}
            <NuxtLink
                to="/terminos"
                class="font-semibold text-brand-secundario dark:text-sky-300 underline underline-offset-2 hover:text-brand-primario dark:hover:text-pink-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario rounded"
                data-testid="terms-notice-link"
                @click="handleLinkClick"
            >
                Ver Términos y Condiciones
            </NuxtLink>
        </p>
    </div>
</template>
