<!--
  @file BottomSheetDialog.vue
  @description Primitiva estandarizada de diálogo / bottom sheet de Lector Pobre (WCAG 2.2 AA).
  Unifica backdrop accesible, estilo Neo-Pop de Opciones en móvil (con viñeta interactiva
  `SheetDragHandle` que permite cerrar al tocar o deslizar), adaptabilidad responsiva en
  escritorio (`centered`, `drawer-right` o `sheet`), focus trap y cierre con `Escape`.
  @satisfies RF-04, RF-15, RF-17, RNF-05
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue';
import SheetDragHandle from '~/components/SheetDragHandle.vue';
import { acquireBodyScrollLock } from '~/composables/ui/bodyScrollLock';
import { handleFocusTrapTab } from '~/composables/ui/focusTrap';

export type BottomSheetDesktopVariant = 'centered' | 'drawer-right' | 'sheet';

export interface BottomSheetDialogProps {
    open: boolean;
    labelledBy: string;
    closeLabel: string;
    desktopVariant?: BottomSheetDesktopVariant;
    panelMaxWidthClass?: string;
    panelMaxHeightClass?: string;
    panelClass?: string;
    dialogTestId?: string;
    backdropTestId?: string;
    panelTestId?: string;
    handleTestId?: string;
    trapFocus?: boolean;
    lockBodyScroll?: boolean;
    showHandle?: boolean;
}

const {
    open,
    labelledBy,
    closeLabel,
    desktopVariant = 'centered',
    panelMaxWidthClass = 'tablet:max-w-[600px] desktop:max-w-md',
    panelMaxHeightClass = 'max-h-[88dvh] short:h-[100dvh] short:max-h-[100dvh]',
    panelClass = '',
    dialogTestId = undefined,
    backdropTestId = undefined,
    panelTestId = undefined,
    handleTestId = undefined,
    trapFocus = true,
    lockBodyScroll = true,
    showHandle = true,
} = defineProps<BottomSheetDialogProps>();

const emit = defineEmits<{
    close: [];
}>();

const panelRef = useTemplateRef<HTMLElement>('panelRef');
const dragOffset = ref<number>(0);

let releaseBodyScrollLock: (() => void) | null = null;

defineExpose({ panelRef });

const transitionName = computed<string>(() => {
    if (desktopVariant === 'drawer-right') return 'lp-drawer';
    if (desktopVariant === 'sheet') return 'lp-sheet';
    return 'lp-modal';
});

const dialogAlignmentClass = computed<string>(() => {
    if (desktopVariant === 'drawer-right') {
        return 'justify-center desktop:justify-end items-end desktop:items-stretch p-0';
    }
    if (desktopVariant === 'sheet') {
        return 'items-end justify-center p-0';
    }
    return 'items-end desktop:items-center justify-center p-0 desktop:p-4';
});

const panelChromeClass = computed<string>(() => {
    if (desktopVariant === 'drawer-right') {
        return 'lp-drawer-panel desktop:max-h-none rounded-t-2xl short:rounded-none desktop:rounded-none border-t-2 border-x-2 short:border-0 desktop:border-t-0 desktop:border-r-0 desktop:border-l-2 shadow-2xl';
    }
    if (desktopVariant === 'sheet') {
        return 'lp-sheet-panel rounded-t-2xl short:rounded-none border-t-2 border-x-2 short:border-0 shadow-2xl';
    }
    return 'lp-modal-panel rounded-t-2xl short:rounded-none desktop:rounded-2xl border-t-2 border-x-2 short:border-0 desktop:border-2 shadow-2xl';
});

const handleVisibility = computed<'desktop' | 'none'>(() =>
    desktopVariant === 'sheet' ? 'none' : 'desktop'
);

const panelInlineStyle = computed<Record<string, string> | undefined>(() => {
    if (dragOffset.value <= 0) return undefined;
    return {
        transform: `translateY(${dragOffset.value}px)`,
        transition: 'none',
    };
});

const releaseScrollLock = (): void => {
    if (!releaseBodyScrollLock) return;
    releaseBodyScrollLock();
    releaseBodyScrollLock = null;
};

const syncScrollLock = (shouldLock: boolean): void => {
    if (shouldLock) {
        releaseBodyScrollLock ??= acquireBodyScrollLock();
        return;
    }
    releaseScrollLock();
};

watch(
    () => open,
    () => {
        dragOffset.value = 0;
    }
);

watch(
    [() => open, () => lockBodyScroll],
    ([isOpened, shouldLockBody]) => {
        syncScrollLock(Boolean(isOpened && shouldLockBody));
    },
    { immediate: true }
);

const handleKeydown = (ev: KeyboardEvent): void => {
    if (!open) return;
    if (ev.key === 'Escape' && !ev.defaultPrevented) {
        ev.preventDefault();
        emit('close');
        return;
    }
    if (trapFocus && ev.key === 'Tab') {
        handleFocusTrapTab(ev, panelRef.value);
    }
};

onMounted(() => {
    if (typeof globalThis.addEventListener === 'function') {
        globalThis.addEventListener('keydown', handleKeydown);
    }
});

onBeforeUnmount(() => {
    if (typeof globalThis.removeEventListener === 'function') {
        globalThis.removeEventListener('keydown', handleKeydown);
    }
    releaseScrollLock();
});
</script>

<template>
    <Transition :name="transitionName">
        <dialog
            v-if="open"
            open
            aria-modal="true"
            :aria-labelledby="labelledBy"
            :class="[
                dialogAlignmentClass,
                'fixed inset-0 z-50 !m-0 flex w-full h-full max-w-none max-h-none bg-transparent border-0 overscroll-contain',
            ]"
            :data-testid="dialogTestId"
        >
            <button
                type="button"
                tabindex="-1"
                :aria-label="closeLabel"
                class="lp-overlay-backdrop fixed inset-0 bg-zinc-950/50 backdrop-blur-[2px] cursor-default touch-none"
                :data-testid="backdropTestId"
                @click="emit('close')"
            />

            <aside
                ref="panelRef"
                :style="panelInlineStyle"
                :class="[
                    panelChromeClass,
                    panelMaxWidthClass,
                    panelMaxHeightClass,
                    panelClass,
                    'relative z-10 w-full min-w-0 bg-white dark:bg-slate-900 text-brand-texto dark:text-slate-100 border-brand-texto dark:border-slate-600 flex flex-col overflow-hidden transition-colors',
                ]"
                :data-testid="panelTestId"
            >
                <SheetDragHandle
                    v-if="showHandle"
                    :aria-label="closeLabel"
                    :test-id="handleTestId"
                    :hide-on-desktop="handleVisibility"
                    @close="emit('close')"
                    @drag-offset="dragOffset = $event"
                />

                <slot />
            </aside>
        </dialog>
    </Transition>
</template>
