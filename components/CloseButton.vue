<!--
  @file CloseButton.vue
  @description Botón de cierre estandarizado de Lector Pobre para modales, drawers y bottom sheets.
  Adopta el estilo limpio del selector de opciones (objetivo táctil >= 44×44 px, contraste
  en claro/oscuro y anillo de foco WCAG 2.2 AA).
  @satisfies RF-15, RNF-05
-->
<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { X } from 'lucide-vue-next';

export interface CloseButtonProps {
    ariaLabel?: string;
    testId?: string;
    size?: 'md' | 'sm';
}

const {
    ariaLabel = 'Cerrar',
    testId = undefined,
    size = 'md',
} = defineProps<CloseButtonProps>();

const emit = defineEmits<{
    click: [event: MouseEvent];
}>();

const buttonRef = useTemplateRef<HTMLButtonElement>('buttonRef');

defineExpose({
    focus: (): void => {
        buttonRef.value?.focus();
    },
});
</script>

<template>
    <button
        ref="buttonRef"
        type="button"
        class="min-h-[44px] min-w-[44px] shrink-0 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
        :aria-label="ariaLabel"
        :data-testid="testId"
        @click="emit('click', $event)"
    >
        <X
            :class="size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'"
            aria-hidden="true"
        />
    </button>
</template>
