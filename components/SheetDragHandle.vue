<!--
  @file SheetDragHandle.vue
  @description Viñeta superior interactiva y accesible para bottom sheets móviles de Lector Pobre.
  Permite cerrar tanto con un toque/clic (WCAG 2.2 AA 2.5.7) como deslizando hacia abajo
  (touch y pointer events), cancelando el cierre si el usuario no supera el umbral de arrastre.
  @satisfies RF-04, RF-15, RNF-05
-->
<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue';

const SWIPE_DISMISS_THRESHOLD_PX = 56;
const DRAG_INTENT_THRESHOLD_PX = 8;
const SYNTHETIC_CLICK_GUARD_MS = 80;

export interface SheetDragHandleProps {
    ariaLabel?: string;
    testId?: string;
    hideOnDesktop?: 'md' | 'sm' | 'desktop' | 'none';
}

const {
    ariaLabel = 'Cerrar panel',
    testId = undefined,
    hideOnDesktop = 'desktop',
} = defineProps<SheetDragHandleProps>();

const emit = defineEmits<{
    close: [];
    dragOffset: [offsetPx: number];
}>();

const visibilityClass = computed<string>(() => {
    if (hideOnDesktop === 'none') return 'flex';
    if (hideOnDesktop === 'sm') return 'flex sm:hidden';
    if (hideOnDesktop === 'md') return 'flex md:hidden';
    return 'flex desktop:hidden';
});

let activeSource: 'touch' | 'pointer' | null = null;
let startY: number | null = null;
let lastDeltaY = 0;
let hasDragged = false;
let suppressNextClick = false;
let suppressTimer: ReturnType<typeof setTimeout> | null = null;

const scheduleClickGuardReset = (): void => {
    if (suppressTimer !== null) {
        clearTimeout(suppressTimer);
    }
    suppressTimer = setTimeout(() => {
        suppressNextClick = false;
        suppressTimer = null;
    }, SYNTHETIC_CLICK_GUARD_MS);
};

const resetGesture = (): void => {
    activeSource = null;
    startY = null;
    lastDeltaY = 0;
    hasDragged = false;
    emit('dragOffset', 0);
};

const beginGesture = (source: 'touch' | 'pointer', clientY: number): void => {
    if (activeSource !== null) return;
    activeSource = source;
    startY = clientY;
    lastDeltaY = 0;
    hasDragged = false;
    suppressNextClick = false;
};

const moveGesture = (source: 'touch' | 'pointer', clientY: number): void => {
    if (activeSource !== source || startY === null) return;
    const dy = Math.max(0, clientY - startY);
    lastDeltaY = dy;
    if (dy >= DRAG_INTENT_THRESHOLD_PX) {
        hasDragged = true;
        emit('dragOffset', dy);
    }
};

const finishGesture = (source: 'touch' | 'pointer', rawEvent?: Event): void => {
    if (activeSource !== source || startY === null) return;
    const shouldDismiss = lastDeltaY >= SWIPE_DISMISS_THRESHOLD_PX;
    const dragged = hasDragged;
    resetGesture();

    if (dragged) {
        if (rawEvent?.cancelable) {
            rawEvent.preventDefault();
        }
        suppressNextClick = true;
        scheduleClickGuardReset();
    }

    if (shouldDismiss) {
        emit('close');
    }
};

const cancelGesture = (source: 'touch' | 'pointer'): void => {
    if (activeSource !== source) return;
    resetGesture();
};

const handleTouchStart = (ev: TouchEvent): void => {
    const touch = ev.touches[0];
    if (touch) {
        beginGesture('touch', touch.clientY);
    }
};

const handleTouchMove = (ev: TouchEvent): void => {
    const touch = ev.touches[0];
    if (touch) {
        moveGesture('touch', touch.clientY);
    }
};

const handlePointerDown = (ev: PointerEvent): void => {
    beginGesture('pointer', ev.clientY);
};

const handlePointerMove = (ev: PointerEvent): void => {
    moveGesture('pointer', ev.clientY);
};

const handleClick = (): void => {
    if (suppressNextClick) {
        suppressNextClick = false;
        return;
    }
    emit('close');
};

onBeforeUnmount(() => {
    if (suppressTimer !== null) {
        clearTimeout(suppressTimer);
        suppressTimer = null;
    }
});
</script>

<template>
    <button
        type="button"
        :class="[
            visibilityClass,
            'group w-full min-h-[44px] short:hidden items-center justify-center pt-2 pb-1.5 px-4 shrink-0 cursor-pointer touch-none select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-secundario',
        ]"
        :aria-label="ariaLabel"
        :data-testid="testId"
        @touchstart.passive="handleTouchStart"
        @touchmove.passive="handleTouchMove"
        @touchend="finishGesture('touch', $event)"
        @touchcancel="cancelGesture('touch')"
        @pointerdown="handlePointerDown"
        @pointermove="handlePointerMove"
        @pointerup="finishGesture('pointer', $event)"
        @pointercancel="cancelGesture('pointer')"
        @click="handleClick"
    >
        <span
            class="h-1.5 w-10 rounded-full bg-zinc-300 dark:bg-slate-600 group-hover:bg-zinc-400 dark:group-hover:bg-slate-500 transition-colors"
            aria-hidden="true"
        />
    </button>
</template>
