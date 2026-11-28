<!--
  @file PurchaseFlowDiagram.vue
  @description Diagrama vectorial SVG interactivo y panel de detalle progresivo que explica
  el proceso de compra de Lector Pobre (explorar catálogo, armar pedido, cotizar por WhatsApp
  y recibir/revisar bajo respaldo LFPC). En escritorio muestra el SVG y un único panel de
  detalle para el paso seleccionado; en móvil muestra una línea de tiempo vertical accesible.
  @satisfies RF-01, RF-15, RF-17, RNF-05
-->
<script setup lang="ts">
import { computed, ref } from 'vue';
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';
import {
    computePurchaseFlowNodes,
    FLOW_CARD_HEIGHT,
    FLOW_CARD_TOP_Y,
    FLOW_CARD_WIDTH,
    FLOW_DIAGRAM_VIEWBOX_HEIGHT,
    FLOW_DIAGRAM_VIEWBOX_WIDTH,
    PURCHASE_FLOW_STEPS,
    type FlowAccentToken,
    type PurchaseFlowNode,
    type PurchaseFlowStep,
} from '~/composables/content/storeInfoContent';

export interface PurchaseFlowDiagramProps {
    /** Pasos del flujo de compra a renderizar. */
    steps?: readonly PurchaseFlowStep[];
}

const props = withDefaults(defineProps<PurchaseFlowDiagramProps>(), {
    steps: () => PURCHASE_FLOW_STEPS,
});

const ACCENT_STYLE_MAP: Record<
    FlowAccentToken,
    { fill: string; inkOnFill: string; badgeClass: string }
> = {
    primario: {
        fill: 'var(--color-brand-primario, #e4007c)',
        inkOnFill: '#ffffff',
        badgeClass: 'bg-brand-primario text-white',
    },
    secundario: {
        fill: 'var(--color-brand-secundario, #0091d5)',
        inkOnFill: '#ffffff',
        badgeClass: 'bg-brand-secundario text-white',
    },
    whatsapp: {
        fill: '#25D366',
        inkOnFill: '#18181b',
        badgeClass: 'bg-whatsapp text-zinc-950',
    },
    acento: {
        fill: 'var(--color-brand-acento, #ffd000)',
        inkOnFill: '#18181b',
        badgeClass: 'bg-brand-acento text-zinc-950',
    },
};

const flowNodes = computed<PurchaseFlowNode[]>(() =>
    computePurchaseFlowNodes(props.steps)
);

const activeStepId = ref<string>(props.steps[0]?.id ?? '');

const activeIndex = computed<number>(() => {
    if (flowNodes.value.length === 0) return -1;
    const foundIndex = flowNodes.value.findIndex(
        (node) => node.id === activeStepId.value
    );
    return Math.max(0, foundIndex);
});

const activeNode = computed<PurchaseFlowNode | null>(() =>
    activeIndex.value >= 0 ? (flowNodes.value[activeIndex.value] ?? null) : null
);

const canGoPrev = computed<boolean>(() => activeIndex.value > 0);
const canGoNext = computed<boolean>(
    () => activeIndex.value >= 0 && activeIndex.value < flowNodes.value.length - 1
);

const selectStep = (stepId: string): void => {
    activeStepId.value = stepId;
};

const goToPreviousStep = (): void => {
    if (!canGoPrev.value) return;
    const prevNode = flowNodes.value[activeIndex.value - 1];
    if (prevNode) activeStepId.value = prevNode.id;
};

const goToNextStep = (): void => {
    if (!canGoNext.value) return;
    const nextNode = flowNodes.value[activeIndex.value + 1];
    if (nextNode) activeStepId.value = nextNode.id;
};

const getAccentStyle = (token: FlowAccentToken) => ACCENT_STYLE_MAP[token];
</script>

<template>
    <div class="space-y-5" data-testid="purchase-flow-diagram">
        <figure class="space-y-3">
            <figcaption class="sr-only">
                Diagrama de flujo de compra en 4 pasos: explorar catálogo, armar pedido, confirmar por WhatsApp y recibir con revisión y garantía LFPC.
            </figcaption>

            <!-- Diagrama SVG responsivo visible en tablets y escritorio -->
            <div class="hidden md:block rounded-2xl bg-white dark:bg-slate-900/90 border-2 border-brand-texto dark:border-slate-700 p-4 sm:p-6 shadow-hard dark:shadow-[4px_4px_0px_rgba(0,0,0,0.6)] transition-colors">
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    :viewBox="`0 0 ${FLOW_DIAGRAM_VIEWBOX_WIDTH} ${FLOW_DIAGRAM_VIEWBOX_HEIGHT}`"
                    role="img"
                    aria-labelledby="purchase-flow-title purchase-flow-desc"
                    class="block w-full h-auto text-zinc-800 dark:text-slate-300"
                    data-testid="purchase-flow-svg"
                >
                    <title id="purchase-flow-title">
                        Flujo de compra y cotización por WhatsApp en Lector Pobre
                    </title>
                    <desc id="purchase-flow-desc">
                        Proceso en cuatro pasos: primero exploras el catálogo, luego agregas piezas al carrito o las pides desde su ficha, después confirmas stock y total en pesos mexicanos por WhatsApp y finalmente recibes y revisas tu pedido.
                    </desc>

                    <defs>
                        <marker
                            id="flow-arrow-head"
                            markerWidth="8"
                            markerHeight="8"
                            refX="6"
                            refY="4"
                            orient="auto"
                        >
                            <path d="M0,1 L7,4 L0,7 Z" fill="currentColor" />
                        </marker>
                    </defs>

                    <g
                        v-for="node in flowNodes"
                        :key="node.id"
                        class="cursor-pointer focus:outline-none"
                        role="button"
                        tabindex="0"
                        :aria-label="`Paso ${node.stepNumber}: ${node.title}`"
                        :aria-pressed="activeStepId === node.id"
                        :data-testid="`svg-flow-node-${node.id}`"
                        @click="selectStep(node.id)"
                        @keydown.enter.prevent="selectStep(node.id)"
                        @keydown.space.prevent="selectStep(node.id)"
                    >
                        <!-- Conector hacia el paso siguiente -->
                        <line
                            v-if="node.hasNext"
                            :x1="node.arrowStartX"
                            :y1="FLOW_CARD_TOP_Y + FLOW_CARD_HEIGHT / 2"
                            :x2="node.arrowEndX"
                            :y2="FLOW_CARD_TOP_Y + FLOW_CARD_HEIGHT / 2"
                            stroke="currentColor"
                            stroke-width="2.5"
                            stroke-dasharray="4 3"
                            marker-end="url(#flow-arrow-head)"
                        />

                        <!-- Sombra dura Neo-Pop -->
                        <rect
                            :x="node.x + 4"
                            :y="FLOW_CARD_TOP_Y + 4"
                            :width="FLOW_CARD_WIDTH"
                            :height="FLOW_CARD_HEIGHT"
                            rx="12"
                            class="fill-zinc-900 dark:fill-slate-950"
                        />

                        <!-- Tarjeta del nodo -->
                        <rect
                            :x="node.x"
                            :y="FLOW_CARD_TOP_Y"
                            :width="FLOW_CARD_WIDTH"
                            :height="FLOW_CARD_HEIGHT"
                            rx="12"
                            stroke-width="2.5"
                            :class="
                                activeStepId === node.id
                                    ? 'fill-amber-50 dark:fill-slate-800 stroke-brand-primario dark:stroke-brand-acento'
                                    : 'fill-white dark:fill-slate-900 stroke-zinc-900 dark:stroke-slate-500'
                            "
                        />

                        <!-- Insignia numérica del paso -->
                        <rect
                            :x="node.x + 12"
                            :y="FLOW_CARD_TOP_Y + 12"
                            width="34"
                            height="22"
                            rx="6"
                            :fill="getAccentStyle(node.accentToken).fill"
                        />
                        <text
                            :x="node.x + 29"
                            :y="FLOW_CARD_TOP_Y + 27"
                            text-anchor="middle"
                            font-family="Space Grotesk, monospace"
                            font-size="11"
                            font-weight="700"
                            :fill="getAccentStyle(node.accentToken).inkOnFill"
                        >
                            {{ node.stepNumber }}
                        </text>

                        <!-- Círculo con ícono vectorial -->
                        <circle
                            :cx="node.centerX"
                            :cy="FLOW_CARD_TOP_Y + 62"
                            r="24"
                            :fill="getAccentStyle(node.accentToken).fill"
                            stroke="#18181b"
                            stroke-width="2"
                        />
                        <g
                            :transform="`translate(${node.centerX - 12}, ${FLOW_CARD_TOP_Y + 50})`"
                            :fill="getAccentStyle(node.accentToken).inkOnFill"
                        >
                            <path :d="node.svgIconPath" />
                        </g>

                        <!-- Título y resumen del paso -->
                        <text
                            :x="node.centerX"
                            :y="FLOW_CARD_TOP_Y + 114"
                            text-anchor="middle"
                            font-family="Outfit, sans-serif"
                            font-size="17"
                            font-weight="800"
                            class="fill-zinc-900 dark:fill-slate-100"
                        >
                            {{ node.shortTitle }}
                        </text>
                        <text
                            :x="node.centerX"
                            :y="FLOW_CARD_TOP_Y + 138"
                            text-anchor="middle"
                            font-family="Inter, sans-serif"
                            font-size="12"
                            font-weight="500"
                            class="fill-zinc-600 dark:fill-slate-300"
                        >
                            {{ node.summary }}
                        </text>
                    </g>
                </svg>
            </div>
            <!-- Barra compacta Mobile-First con íconos SVG grandes seleccionables -->
            <fieldset
                class="grid grid-cols-4 gap-2 md:hidden m-0 p-0 border-0 min-w-0"
                aria-label="Pasos del proceso de compra"
                data-testid="mobile-flow-steps"
            >
                <button
                    v-for="node in flowNodes"
                    :key="`mobile-${node.id}`"
                    type="button"
                    class="min-h-[84px] flex flex-col items-center justify-center gap-1.5 p-2 rounded-xl border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer"
                    :class="
                        activeStepId === node.id
                            ? 'bg-amber-50/90 dark:bg-slate-800 border-brand-primario dark:border-brand-acento shadow-hard-sm dark:shadow-[2px_2px_0px_rgba(0,0,0,0.6)]'
                            : 'bg-white dark:bg-slate-900/90 border-zinc-200 dark:border-slate-700 hover:border-zinc-400 dark:hover:border-slate-500'
                    "
                    :aria-pressed="activeStepId === node.id"
                    :aria-label="`Paso ${node.stepNumber}: ${node.title}`"
                    :data-testid="`mobile-flow-node-${node.id}`"
                    @click="selectStep(node.id)"
                >
                    <span
                        class="px-1.5 py-0.5 rounded font-mono text-[10px] font-extrabold leading-none border border-zinc-950"
                        :class="getAccentStyle(node.accentToken).badgeClass"
                    >
                        {{ node.stepNumber }}
                    </span>

                    <span
                        class="w-11 h-11 rounded-full border-2 border-zinc-900 flex items-center justify-center shrink-0"
                        :style="{
                            backgroundColor: getAccentStyle(node.accentToken).fill,
                            color: getAccentStyle(node.accentToken).inkOnFill,
                        }"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            class="w-6 h-6 fill-current"
                            aria-hidden="true"
                        >
                            <path :d="node.svgIconPath" />
                        </svg>
                    </span>

                    <span class="font-display font-bold text-xs text-zinc-900 dark:text-slate-100 leading-tight text-center">
                        {{ node.shortTitle }}
                    </span>
                </button>
            </fieldset>
        </figure>

        <!-- Panel único de detalle del paso seleccionado (compartido en móvil y escritorio) -->
        <div
            v-if="activeNode"
            aria-live="polite"
            class="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-6 rounded-2xl bg-amber-50/70 dark:bg-slate-900/95 border-2 border-brand-primario dark:border-brand-acento p-4 sm:p-6 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] transition-colors"
            data-testid="active-step-detail-panel"
        >
            <div class="space-y-2 max-w-2xl">
                <div class="flex flex-wrap items-center gap-2.5">
                    <span
                        class="inline-flex items-center justify-center px-2.5 py-1 rounded-lg font-mono text-xs font-extrabold border border-zinc-950 shrink-0"
                        :class="getAccentStyle(activeNode.accentToken).badgeClass"
                    >
                        {{ activeNode.stepNumber }}
                    </span>
                    <span class="font-mono text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-slate-400">
                        Paso {{ activeIndex + 1 }} de {{ flowNodes.length }}
                    </span>
                    <span class="font-sans text-xs font-medium text-brand-secundario dark:text-sky-300">
                        · {{ activeNode.summary }}
                    </span>
                </div>

                <h3 class="font-display font-bold text-lg text-zinc-900 dark:text-slate-100">
                    {{ activeNode.title }}
                </h3>
                <p class="font-sans text-sm text-zinc-700 dark:text-slate-300 leading-relaxed">
                    {{ activeNode.detail }}
                </p>
            </div>

            <div class="grid grid-cols-2 md:flex items-center gap-2 w-full md:w-auto shrink-0">
                <button
                    type="button"
                    :disabled="!canGoPrev"
                    class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white dark:bg-slate-800 text-zinc-900 dark:text-slate-100 font-display text-xs font-bold border-2 border-zinc-900 dark:border-slate-600 hover:bg-brand-acento hover:text-zinc-950 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white dark:disabled:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer"
                    aria-label="Ir al paso anterior"
                    data-testid="flow-prev-step"
                    @click="goToPreviousStep"
                >
                    <ChevronLeft class="w-4 h-4" aria-hidden="true" />
                    <span>Anterior</span>
                </button>

                <button
                    type="button"
                    :disabled="!canGoNext"
                    class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-primario text-white font-display text-xs font-bold border-2 border-zinc-900 dark:border-slate-400 hover:opacity-95 disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer"
                    aria-label="Ir al paso siguiente"
                    data-testid="flow-next-step"
                    @click="goToNextStep"
                >
                    <span>Siguiente</span>
                    <ChevronRight class="w-4 h-4" aria-hidden="true" />
                </button>
            </div>
        </div>
    </div>
</template>
