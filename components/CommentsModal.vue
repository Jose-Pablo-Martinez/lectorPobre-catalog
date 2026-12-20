<!--
  @file CommentsModal.vue
  @description Modal responsivo de reseñas completas (Bottom Sheet en móvil < md y modal
  centrado en escritorio md+) con resumen compacto por estrellas, filtros táctiles y ordenamiento
  vía BaseSelect. Implementa focus trap, cierre con Escape y retorno de foco WAI-ARIA APG.
  Compatible con Dark Mode (RF-15, RNF-05).
  @satisfies RF-06, RF-07, RF-15, RNF-05
-->
<script setup lang="ts">
import { computed, nextTick, useId, useTemplateRef, watch } from 'vue';
import { ArrowUpDown, MessageSquare, Star } from 'lucide-vue-next';
import BaseSelect from '~/components/BaseSelect.vue';
import BottomSheetDialog from '~/components/BottomSheetDialog.vue';
import CloseButton from '~/components/CloseButton.vue';
import CommentFilterBar from '~/components/CommentFilterBar.vue';
import CommentItemCard from '~/components/CommentItemCard.vue';
import {
    COMMENT_SORT_OPTIONS,
    buildRatingSummary,
    countCommentsByRating,
    filterAndSortComments,
    getEmptyFilterMessage,
    type CommentRatingFilter,
    type CommentSortOrder,
} from '~/composables/comments/commentFilters';
import type { Comentario } from '~/types/sanity';

const isOpen = defineModel<boolean>('open', { required: true });
const selectedFilter = defineModel<CommentRatingFilter>('filter', { required: true });
const sortOrder = defineModel<CommentSortOrder>('sort', { required: true });

const {
    comments,
    calificacionPromedio = null,
    ratingCount = null,
    triggerElement = null,
} = defineProps<{
    comments: readonly Comentario[];
    calificacionPromedio?: number | null;
    ratingCount?: number | null;
    triggerElement?: HTMLElement | null;
}>();

const titleId = useId();
const closeButtonRef = useTemplateRef<{ focus: () => void }>('closeButtonRef');

const ratingCounts = computed(() => countCommentsByRating(comments));

const filteredComments = computed<Comentario[]>(() =>
    filterAndSortComments(comments, selectedFilter.value, sortOrder.value)
);

const ratingSummary = computed(() =>
    buildRatingSummary(
        {
            calificacionPromedio,
            ratingCount,
        },
        comments
    )
);

const formattedAverage = computed<string>(() =>
    ratingSummary.value.average !== null
        ? ratingSummary.value.average.toFixed(1)
        : '0.0'
);

const ratingsSummarySubtitle = computed<string>(() => {
    const ratingsWord =
        ratingSummary.value.totalRatings === 1 ? 'calificación' : 'calificaciones';
    return `${ratingSummary.value.totalRatings} ${ratingsWord}`;
});

const filteredStatusText = computed<string>(() => {
    if (selectedFilter.value !== null) {
        return `Mostrando ${filteredComments.value.length} de ${comments.length}`;
    }
    const unit = comments.length === 1 ? 'comentario' : 'comentarios';
    return `${comments.length} ${unit}`;
});

const closeModal = (): void => {
    isOpen.value = false;
};

watch(isOpen, async (opened) => {
    if (opened) {
        await nextTick();
        closeButtonRef.value?.focus();
        return;
    }

    await nextTick();
    triggerElement?.focus();
});
</script>

<template>
    <BottomSheetDialog
        :open="isOpen"
        :labelled-by="titleId"
        close-label="Cerrar ventana de comentarios"
        desktop-variant="centered"
        panel-max-width-class="tablet:max-w-[640px] desktop:max-w-3xl"
        panel-max-height-class="max-h-[92dvh] short:h-[100dvh] short:max-h-[100dvh] desktop:max-h-[86vh]"
        panel-class="desktop:shadow-hard desktop:dark:shadow-[4px_4px_0px_rgba(0,0,0,0.75)]"
        dialog-test-id="comments-modal"
        backdrop-test-id="comments-modal-backdrop"
        panel-test-id="comments-modal-panel"
        handle-test-id="comments-modal-handle"
        @close="closeModal"
    >
        <!-- Cabecera compacta: prioriza el título y mantiene las estrellas como dato discreto -->
        <header class="px-4 desktop:px-5 pt-1 short:pt-2 desktop:pt-3.5 pb-2.5 short:pb-1.5 border-b border-zinc-200 dark:border-slate-800 shrink-0 rounded-t-2xl">
            <div class="flex items-start justify-between gap-3">
                        <div class="min-w-0 space-y-0.5">
                            <div class="flex items-center gap-2 min-w-0">
                                <MessageSquare
                                    class="w-5 h-5 shrink-0 text-brand-secundario"
                                    aria-hidden="true"
                                />
                                <h2
                                    :id="titleId"
                                    class="font-display font-extrabold text-lg sm:text-xl text-zinc-900 dark:text-slate-100 truncate"
                                >
                                    Comentarios de clientes ({{ comments.length }})
                                </h2>
                            </div>

                            <p
                                v-if="ratingSummary.totalRatings > 0"
                                class="inline-flex items-center gap-1.5 pl-7 font-sans text-xs text-zinc-500 dark:text-slate-400"
                                data-testid="comments-modal-summary"
                            >
                                <Star
                                    class="w-3.5 h-3.5 shrink-0 fill-brand-acento text-amber-500 dark:text-amber-400"
                                    aria-hidden="true"
                                />
                                <span
                                    class="font-mono font-bold text-zinc-800 dark:text-slate-200"
                                    data-testid="comments-modal-average"
                                >
                                    {{ formattedAverage }}
                                </span>
                                <span>· {{ ratingsSummarySubtitle }}</span>
                            </p>
                        </div>

                        <CloseButton
                            ref="closeButtonRef"
                            aria-label="Cerrar comentarios"
                            test-id="comments-modal-close"
                            @click="closeModal"
                        />
                    </div>
                </header>

                <!-- Controles compactos: filtros a ancho completo sin recortes y fila inferior con conteo/ordenamiento -->
                <div class="px-4 desktop:px-5 py-2.5 short:py-1.5 space-y-2 short:space-y-1.5 border-b border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900 shrink-0">
                    <CommentFilterBar
                        v-model="selectedFilter"
                        :total-count="comments.length"
                        :counts="ratingCounts"
                        test-id-prefix="modal-filter-star"
                    />

                    <div class="flex items-center justify-between gap-2">
                        <span class="font-sans text-xs text-zinc-500 dark:text-slate-400">
                            {{ filteredStatusText }}
                        </span>

                        <div
                            v-if="comments.length > 1"
                            class="flex items-center gap-2 shrink-0"
                        >
                            <span class="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-zinc-600 dark:text-slate-300">
                                <ArrowUpDown
                                    class="w-3.5 h-3.5 text-zinc-500 dark:text-slate-400"
                                    aria-hidden="true"
                                />
                                <span>Ordenar:</span>
                            </span>
                            <BaseSelect
                                id="modal-comment-sort"
                                v-model="sortOrder"
                                :options="COMMENT_SORT_OPTIONS"
                                label="Ordenar comentarios"
                                aria-label="Ordenar comentarios"
                                test-id-prefix="modal-comment-sort"
                            />
                        </div>
                    </div>
                </div>

                <!-- Lista desplazable con margen seguro inferior para gestos en móviles -->
                <div
                    class="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 desktop:px-5 py-4 short:py-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3 rounded-b-none desktop:rounded-b-2xl"
                    data-testid="comments-modal-list"
                >
                    <template v-if="filteredComments.length > 0">
                        <CommentItemCard
                            v-for="com in filteredComments"
                            :key="com._id"
                            :comment="com"
                            test-id="modal-comment-item"
                        />
                    </template>

                    <p
                        v-else
                        class="p-4 bg-zinc-50 dark:bg-slate-800/80 rounded-xl border border-zinc-200 dark:border-slate-700 font-sans text-sm text-zinc-600 dark:text-slate-300 text-center"
                        data-testid="comments-modal-empty"
                    >
                        {{ getEmptyFilterMessage(selectedFilter) }}
                    </p>
                </div>
    </BottomSheetDialog>
</template>
