<!--
  @file CommentForm.vue
  @description Componente unificado para reseñas de clientes: selector interactivo de estrellas (1-5),
  comentario opcional con moderación previa, dirty-checking por dispositivo, filtrado por estrellas
  y límite inicial de 4 comentarios con paginación/scroll.
  Compatible con Dark Mode (RF-15, RNF-05).
  @satisfies RF-06, RF-07, RF-15, RNF-04, RNF-05
-->
<script setup lang="ts">
import {
    computed,
    onBeforeUnmount,
    onMounted,
    ref,
    useTemplateRef,
    watch,
} from 'vue';
import {
    AlertCircle,
    ArrowUpDown,
    CheckCircle2,
    ChevronRight,
    MessageSquare,
    Send,
    Star,
} from 'lucide-vue-next';
import BaseSelect from '~/components/BaseSelect.vue';
import CommentFilterBar from '~/components/CommentFilterBar.vue';
import CommentItemCard from '~/components/CommentItemCard.vue';
import PrimaryButton from '~/components/PrimaryButton.vue';
import { defineAsyncOverlay } from '~/composables/ui/asyncOverlay';

const CommentsModal = defineAsyncOverlay(() => import('~/components/CommentsModal.vue'));
import {
    COMMENT_PREVIEW_LIMIT,
    COMMENT_SORT_OPTIONS,
    countCommentsByRating,
    filterAndSortComments,
    getApprovedComments,
    getEmptyFilterMessage,
    type CommentRatingFilter,
    type CommentSortOrder,
} from '~/composables/comments/commentFilters';
import { COMMENT_MAX_LENGTH, COMMENT_MIN_LENGTH } from '~/composables/useComment';
import { REVIEW_MESSAGES } from '~/composables/ui/userMessages';
import {
    getOrCreateUserId,
    getStoredUserReview,
    saveStoredUserReview,
    type StoredUserReview,
} from '~/composables/useReviewStorage';
import type {
    ApiResponse,
    CommentPayload,
    RatingPayload,
    StarRatingValue,
} from '~/types/api';
import type { Comentario } from '~/types/sanity';

export interface CommentFormProps {
    productoId: string;
    comentarios?: Comentario[];
    calificacionPromedio?: number | null;
    ratingCount?: number | null;
    ratingFetcher?: (payload: RatingPayload) => Promise<ApiResponse>;
    commentFetcher?: (payload: CommentPayload) => Promise<ApiResponse>;
    fetcher?: (payload: CommentPayload | RatingPayload) => Promise<ApiResponse>;
}

export interface RatingUpdatedPayload {
    nuevoValor: number;
    valorPrevio?: number | null;
    eraModificacion: boolean;
}

const props = withDefaults(defineProps<CommentFormProps>(), {
    comentarios: () => [],
    calificacionPromedio: null,
    ratingCount: null,
    ratingFetcher: undefined,
    commentFetcher: undefined,
    fetcher: undefined,
});

const emit = defineEmits<{
    (e: 'rating-updated', payload: RatingUpdatedPayload | number): void;
}>();

// Estado del formulario interactivo
const estrellaSeleccionada = ref<number>(0);
const hoverEstrella = ref<number>(0);
const textoComentario = ref<string>('');
const savedRating = ref<number | null>(null);
const savedComment = ref<string>('');
const savedReviewId = ref<string | undefined>(undefined);
const enviando = ref<boolean>(false);

// Retroalimentación independiente con auto-cierre en 7 segundos
const feedbackEstrellas = ref<string | null>(null);
const feedbackComentario = ref<string | null>(null);
const errorGeneral = ref<string | null>(null);

let timeoutEstrellas: ReturnType<typeof setTimeout> | null = null;
let timeoutComentario: ReturnType<typeof setTimeout> | null = null;

const mostrarFeedbackEstrellas = (mensaje: string): void => {
    if (timeoutEstrellas) clearTimeout(timeoutEstrellas);
    feedbackEstrellas.value = mensaje;
    timeoutEstrellas = setTimeout(() => {
        feedbackEstrellas.value = null;
        timeoutEstrellas = null;
    }, 7000);
};

const mostrarFeedbackComentario = (mensaje: string): void => {
    if (timeoutComentario) clearTimeout(timeoutComentario);
    feedbackComentario.value = mensaje;
    timeoutComentario = setTimeout(() => {
        feedbackComentario.value = null;
        timeoutComentario = null;
    }, 7000);
};

onBeforeUnmount(() => {
    if (timeoutEstrellas) clearTimeout(timeoutEstrellas);
    if (timeoutComentario) clearTimeout(timeoutComentario);
});

// Filtrado, orden y modal de comentarios completos
const orden = ref<CommentSortOrder>('recientes');
const filtroEstrella = ref<CommentRatingFilter>(null);
const modalComentariosAbierto = ref<boolean>(false);
const toggleCommentsButtonRef = useTemplateRef<HTMLButtonElement>('toggleCommentsButtonRef');

const caracteresRestantes = computed(
    () => COMMENT_MAX_LENGTH - textoComentario.value.length
);

const cargarEstadoLocal = (): void => {
    savedRating.value = null;
    estrellaSeleccionada.value = 0;
    savedComment.value = '';
    textoComentario.value = '';
    savedReviewId.value = undefined;

    if (!props.productoId) return;
    const stored = getStoredUserReview(props.productoId);
    if (stored?.rating && stored.rating >= 1 && stored.rating <= 5) {
        savedRating.value = stored.rating;
        estrellaSeleccionada.value = stored.rating;
    }
    if (stored?.comment) {
        savedComment.value = stored.comment;
        textoComentario.value = stored.comment;
    }
    if (stored?.reviewId) {
        savedReviewId.value = stored.reviewId;
    }
};

onMounted(() => {
    cargarEstadoLocal();
});

watch(
    () => props.productoId,
    () => {
        cargarEstadoLocal();
    }
);

// Comentarios reactivos locales sincronizados con props
const comentariosLocales = ref<Comentario[]>([]);

watch(
    () => props.comentarios,
    (nuevos) => {
        comentariosLocales.value = (nuevos ?? []).map((c) => ({ ...c }));
    },
    { immediate: true, deep: true }
);

// Comentarios aprobados globales
const comentariosAprobados = computed<Comentario[]>(() =>
    getApprovedComments(comentariosLocales.value)
);

// Conteo por estrella y comentarios sin estrellas para los botones de filtro
const conteoPorRating = computed(() =>
    countCommentsByRating(comentariosAprobados.value)
);

// Comentarios ordenados y filtrados
const comentariosFiltrados = computed<Comentario[]>(() =>
    filterAndSortComments(
        comentariosAprobados.value,
        filtroEstrella.value,
        orden.value
    )
);

// Vista previa limitada en línea; el listado completo se consulta en CommentsModal
const comentariosVisibles = computed<Comentario[]>(() =>
    comentariosFiltrados.value.slice(0, COMMENT_PREVIEW_LIMIT)
);

// Dirty checking y estado dinámico del botón
const tieneEstrellas = computed(
    () => estrellaSeleccionada.value >= 1 && estrellaSeleccionada.value <= 5
);

const comentarioLimpio = computed(() => textoComentario.value.trim());

const comentarioVacio = computed(() => comentarioLimpio.value.length === 0);

const cambiaronEstrellas = computed(
    () =>
        tieneEstrellas.value &&
        estrellaSeleccionada.value !== savedRating.value
);

const cambioComentario = computed(
    () =>
        !comentarioVacio.value &&
        comentarioLimpio.value !== savedComment.value.trim()
);

const sinCambios = computed(
    () =>
        savedRating.value !== null &&
        !cambiaronEstrellas.value &&
        !cambioComentario.value
);

const textoBoton = computed<string>(() => {
    if (!tieneEstrellas.value) {
        return 'Selecciona una calificación';
    }
    if (sinCambios.value) {
        return 'Reseña enviada';
    }
    if (comentarioVacio.value) {
        return savedRating.value !== null
            ? 'Actualizar calificación'
            : 'Enviar calificación';
    }
    if (savedRating.value !== null || savedComment.value) {
        if (cambiaronEstrellas.value && cambioComentario.value) {
            return 'Actualizar reseña';
        }
        if (cambiaronEstrellas.value) {
            return 'Actualizar calificación';
        }
        return 'Actualizar comentario';
    }
    return 'Enviar reseña';
});

const botonDeshabilitado = computed<boolean>(() => {
    if (enviando.value || !tieneEstrellas.value || sinCambios.value) {
        return true;
    }
    return !cambiaronEstrellas.value && !cambioComentario.value;
});

const estrellaFormActiva = (indice: number): boolean => {
    if (hoverEstrella.value > 0) {
        return indice <= hoverEstrella.value;
    }
    return indice <= estrellaSeleccionada.value;
};

const ejecutarFetchRating = async (
    payload: RatingPayload
): Promise<ApiResponse> => {
    if (props.ratingFetcher) return await props.ratingFetcher(payload);
    if (props.fetcher) return await props.fetcher(payload);
    return await $fetch<ApiResponse>('/api/rating', {
        method: 'POST',
        body: payload,
    });
};

const ejecutarFetchComment = async (
    payload: CommentPayload
): Promise<ApiResponse> => {
    if (props.commentFetcher) return await props.commentFetcher(payload);
    if (props.fetcher) return await props.fetcher(payload);
    return await $fetch<ApiResponse>('/api/comment', {
        method: 'POST',
        body: payload,
    });
};

const validarEnvio = (): string | null => {
    if (!tieneEstrellas.value) {
        return REVIEW_MESSAGES.ratingRequired;
    }
    if (!comentarioVacio.value) {
        if (comentarioLimpio.value.length < COMMENT_MIN_LENGTH) {
            return REVIEW_MESSAGES.commentTooShort(COMMENT_MIN_LENGTH);
        }
        if (comentarioLimpio.value.length > COMMENT_MAX_LENGTH) {
            return REVIEW_MESSAGES.commentTooLong(COMMENT_MAX_LENGTH);
        }
    }
    return null;
};

const procesarEnvioRating = async (
    userId: string,
    reviewData: StoredUserReview
): Promise<boolean> => {
    const debeEnviarRating =
        cambiaronEstrellas.value || savedRating.value === null;
    if (!debeEnviarRating) {
        return true;
    }

    const resRating = await ejecutarFetchRating({
        productId: props.productoId,
        value: estrellaSeleccionada.value as StarRatingValue,
        previousValue: savedRating.value
            ? (savedRating.value as StarRatingValue)
            : undefined,
        userId,
    });

    if (!resRating?.ok) {
        errorGeneral.value =
            resRating?.error ?? REVIEW_MESSAGES.ratingSaveError;
        return false;
    }

    const eraModificacion = savedRating.value !== null;
    const valorPrevio = savedRating.value;
    savedRating.value = estrellaSeleccionada.value;
    reviewData.rating = estrellaSeleccionada.value as StarRatingValue;
    reviewData.updatedAt = new Date().toISOString();
    saveStoredUserReview(props.productoId, reviewData);
    sincronizarComentarioLocal(estrellaSeleccionada.value);
    const mensajeRating = eraModificacion
        ? `Calificación actualizada a ${estrellaSeleccionada.value} estrellas.`
        : `Tu calificación de ${estrellaSeleccionada.value} estrellas se registró correctamente.`;
    mostrarFeedbackEstrellas(mensajeRating);
    emit('rating-updated', {
        nuevoValor: estrellaSeleccionada.value,
        valorPrevio,
        eraModificacion,
    });
    return true;
};

const sincronizarComentarioLocal = (
    rating: number,
    nuevoEstado?: 'pendiente'
): void => {
    if (!savedReviewId.value) return;
    const propio = comentariosLocales.value.find(
        (c) => c._id === savedReviewId.value
    );
    if (propio) {
        propio.calificacion = rating;
        if (nuevoEstado) {
            propio.estado = nuevoEstado;
        }
    }
};

const procesarEnvioComentario = async (
    userId: string,
    reviewData: StoredUserReview,
    estrellasCambiaron = false
): Promise<boolean> => {
    const textoEfectivo = comentarioLimpio.value || savedComment.value.trim();
    const debeEnviarComentario =
        textoEfectivo.length > 0 &&
        (cambioComentario.value ||
            (!savedComment.value && !comentarioVacio.value) ||
            (estrellasCambiaron && Boolean(savedComment.value)));
    if (!debeEnviarComentario) {
        return true;
    }

    const resComment = await ejecutarFetchComment({
        productId: props.productoId,
        text: textoEfectivo,
        rating: estrellaSeleccionada.value as StarRatingValue,
        userId,
    });

    if (!resComment?.ok) {
        errorGeneral.value =
            resComment?.error ?? REVIEW_MESSAGES.commentSaveError;
        return false;
    }

    const returnedReviewId = (
        resComment.data as { reviewId?: string } | undefined
    )?.reviewId;
    if (returnedReviewId) {
        savedReviewId.value = returnedReviewId;
        reviewData.reviewId = returnedReviewId;
    }

    const eraModificacion = Boolean(savedComment.value);
    const soloCambiaronEstrellas =
        eraModificacion && !cambioComentario.value && estrellasCambiaron;

    savedComment.value = textoEfectivo;
    if (!comentarioVacio.value) {
        textoComentario.value = textoEfectivo;
    }
    reviewData.comment = textoEfectivo;
    sincronizarComentarioLocal(
        estrellaSeleccionada.value,
        soloCambiaronEstrellas ? undefined : 'pendiente'
    );

    if (soloCambiaronEstrellas) {
        // Al modificar únicamente las estrellas, el comentario conserva su estado
        // de moderación previo en backend y en interfaz sin pasar a "pendiente" (RF-07).
        // El feedback visual de la calificación ya se emitió en procesarEnvioRating.
    } else {
        reviewData.commentStatus = 'pendiente';
        const mensajeComentario = eraModificacion
            ? 'Comentario actualizado y enviado a revisión.'
            : 'Tu comentario fue enviado correctamente y quedará visible cuando sea aprobado por moderación.';
        mostrarFeedbackComentario(mensajeComentario);
    }
    return true;
};

const manejarSubmit = async (): Promise<void> => {
    errorGeneral.value = null;

    const errorValidacion = validarEnvio();
    if (errorValidacion) {
        errorGeneral.value = errorValidacion;
        return;
    }

    enviando.value = true;
    try {
        const userId = getOrCreateUserId();
        const stored: StoredUserReview = getStoredUserReview(props.productoId) ?? {
            rating: null,
            comment: undefined,
            commentStatus: undefined,
            updatedAt: new Date().toISOString(),
        };

        const estrellasCambiaron = cambiaronEstrellas.value;

        const ratingOk = await procesarEnvioRating(userId, stored);
        if (!ratingOk) return;

        const commentOk = await procesarEnvioComentario(userId, stored, estrellasCambiaron);
        if (!commentOk) return;

        stored.updatedAt = new Date().toISOString();
        saveStoredUserReview(props.productoId, stored);
    } catch {
        errorGeneral.value = REVIEW_MESSAGES.commentNetworkError;
    } finally {
        enviando.value = false;
    }
};
</script>

<template>
    <section
        class="space-y-6 pt-8 border-t border-zinc-200 dark:border-slate-800 transition-colors"
        aria-labelledby="comments-heading"
        data-testid="comment-section"
    >
        <!-- Encabezado y selector de orden Mobile-First -->
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div class="flex items-center gap-2">
                <MessageSquare
                    class="w-5 h-5 text-brand-secundario shrink-0"
                    aria-hidden="true"
                />
                <h2
                    id="comments-heading"
                    class="font-display font-bold text-xl text-zinc-900 dark:text-slate-100"
                >
                    Comentarios de clientes ({{ comentariosAprobados.length }})
                </h2>
            </div>

            <div
                v-if="comentariosAprobados.length > 1"
                class="flex items-center justify-between sm:justify-end gap-2 font-sans text-xs"
            >
                <span class="inline-flex items-center gap-1.5 font-semibold text-zinc-600 dark:text-slate-300 shrink-0">
                    <ArrowUpDown
                        class="w-3.5 h-3.5 text-zinc-500 dark:text-slate-400"
                        aria-hidden="true"
                    />
                    <span>Ordenar:</span>
                </span>
                <BaseSelect
                    id="comment-sort"
                    v-model="orden"
                    :options="COMMENT_SORT_OPTIONS"
                    label="Ordenar comentarios"
                    aria-label="Ordenar comentarios"
                    test-id-prefix="comment-sort"
                />
            </div>
        </div>

        <!-- Filtros táctiles por calificación (desplazamiento horizontal en móvil) -->
        <CommentFilterBar
            v-if="comentariosAprobados.length > 0"
            v-model="filtroEstrella"
            :total-count="comentariosAprobados.length"
            :counts="conteoPorRating"
            test-id-prefix="filter-star"
        />

        <!-- Vista previa en línea (máximo 4 comentarios sin scroll interno) -->
        <div
            v-if="comentariosVisibles.length > 0"
            class="space-y-3"
            data-testid="approved-comments-list"
        >
            <CommentItemCard
                v-for="com in comentariosVisibles"
                :key="com._id"
                :comment="com"
            />
        </div>

        <!-- Mensaje cuando no hay comentarios para el filtro o en general -->
        <p
            v-else
            class="p-4 bg-white dark:bg-slate-800/90 rounded-xl border border-zinc-200 dark:border-slate-700/80 shadow-sm font-sans text-sm text-zinc-600 dark:text-slate-300 transition-colors"
            data-testid="no-comments-message"
        >
            {{ getEmptyFilterMessage(filtroEstrella) }}
        </p>

        <!-- Botón táctil visible únicamente cuando hay más de 4 comentarios activos en la vista -->
        <div
            v-if="comentariosFiltrados.length > COMMENT_PREVIEW_LIMIT"
            class="flex justify-center"
        >
            <button
                ref="toggleCommentsButtonRef"
                type="button"
                class="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-zinc-50 dark:hover:bg-slate-700 border-2 border-brand-texto dark:border-slate-600 shadow-hard-sm dark:shadow-[2px_2px_0px_rgba(0,0,0,0.6)] font-sans text-xs font-bold text-brand-texto dark:text-slate-100 transition-all cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                data-testid="toggle-comments-button"
                @click="modalComentariosAbierto = true"
            >
                <span>Ver todos los comentarios ({{ comentariosFiltrados.length }})</span>
                <ChevronRight class="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
        </div>

        <!-- Modal responsivo completo con resumen discreto por estrellas, filtros y ordenamiento -->
        <CommentsModal
            v-if="modalComentariosAbierto"
            v-model:open="modalComentariosAbierto"
            v-model:filter="filtroEstrella"
            v-model:sort="orden"
            :comments="comentariosAprobados"
            :calificacion-promedio="props.calificacionPromedio"
            :rating-count="props.ratingCount"
            :trigger-element="toggleCommentsButtonRef"
        />

        <!-- Formulario unificado para dejar calificación y comentario -->
        <form
            class="p-5 sm:p-6 bg-white dark:bg-slate-900/90 rounded-xl border border-zinc-200 dark:border-slate-800 shadow-sm space-y-4 transition-colors"
            novalidate
            data-testid="comment-form"
            @submit.prevent="manejarSubmit"
        >
            <div class="space-y-1">
                <h3 class="font-display font-bold text-base text-zinc-900 dark:text-slate-100">
                    Tu opinión sobre este producto
                </h3>
                <p class="font-sans text-xs text-zinc-600 dark:text-slate-300">
                    Selecciona tu calificación con estrellas (obligatorio). Puedes incluir un comentario si deseas compartir detalles de tu experiencia.
                </p>
            </div>

            <!-- Selector interactivo de estrellas (1 a 5) -->
            <div class="space-y-1.5" data-testid="interactive-star-selector">
                <span
                    id="star-selector-label"
                    class="block font-sans text-xs font-semibold text-zinc-700 dark:text-slate-300"
                >
                    Calificación general:
                </span>
                <fieldset
                    class="inline-flex items-center gap-1.5 m-0 p-0 border-0"
                    aria-labelledby="star-selector-label"
                >
                    <button
                        v-for="n in 5"
                        :key="n"
                        type="button"
                        class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario/40 transition-transform hover:scale-110 cursor-pointer touch-manipulation"
                        :aria-label="`Calificar con ${n} de 5 estrellas`"
                        :data-testid="`star-select-button-${n}`"
                        @mouseenter="hoverEstrella = n"
                        @mouseleave="hoverEstrella = 0"
                        @click="estrellaSeleccionada = n"
                    >
                        <Star
                            class="w-6 h-6 stroke-[2]"
                            :class="
                                estrellaFormActiva(n)
                                    ? 'fill-brand-acento text-amber-500 dark:text-amber-400'
                                    : 'fill-transparent text-zinc-300 dark:text-slate-600'
                            "
                            aria-hidden="true"
                        />
                    </button>
                </fieldset>
                <span
                    v-if="estrellaSeleccionada > 0"
                    class="block font-sans text-xs font-medium text-zinc-500 dark:text-slate-400"
                    data-testid="selected-star-label"
                >
                    {{ estrellaSeleccionada }} de 5 estrellas
                </span>
            </div>

            <!-- Campo de texto para comentario (opcional) -->
            <div class="space-y-1.5">
                <label
                    for="comment-textarea"
                    class="block font-sans text-xs font-semibold text-zinc-700 dark:text-slate-300"
                >
                    Comentario (opcional):
                </label>
                <textarea
                    id="comment-textarea"
                    v-model="textoComentario"
                    rows="3"
                    :maxlength="COMMENT_MAX_LENGTH"
                    placeholder="Escribe qué te pareció el artículo, tu experiencia de compra, etc..."
                    class="w-full p-3 bg-zinc-50 dark:bg-slate-800 text-zinc-900 dark:text-slate-100 placeholder-zinc-400 dark:placeholder-slate-400 rounded-lg font-sans text-sm border border-zinc-300 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-brand-secundario focus:ring-2 focus:ring-brand-secundario/20 focus:outline-none transition-all"
                    data-testid="comment-textarea"
                />

                <div class="flex items-center justify-between font-sans text-xs text-zinc-500 dark:text-slate-400">
                    <span>Mínimo 3 caracteres si incluyes comentario</span>
                    <span data-testid="comment-char-counter">
                        {{ caracteresRestantes }} / {{ COMMENT_MAX_LENGTH }} caracteres restantes
                    </span>
                </div>
            </div>

            <!-- Alerta de error -->
            <div
                v-if="errorGeneral"
                class="flex items-center gap-2 p-3 bg-rose-50 dark:bg-rose-950/40 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-sans text-xs font-semibold"
                role="alert"
                data-testid="comment-error"
            >
                <AlertCircle class="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{{ errorGeneral }}</span>
            </div>

            <!-- Retroalimentación individual para estrellas -->
            <output
                v-if="feedbackEstrellas"
                class="flex items-center gap-2 p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 font-sans text-xs font-semibold"
                data-testid="rating-success-message"
            >
                <CheckCircle2 class="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{{ feedbackEstrellas }}</span>
            </output>

            <!-- Retroalimentación individual para comentario -->
            <output
                v-if="feedbackComentario"
                class="flex items-center gap-2 p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 font-sans text-xs font-semibold"
                data-testid="comment-success"
            >
                <CheckCircle2 class="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{{ feedbackComentario }}</span>
            </output>

            <div class="flex justify-end">
                <PrimaryButton
                    type="submit"
                    variant="primario"
                    :loading="enviando"
                    :disabled="botonDeshabilitado"
                    data-testid="comment-submit-button"
                >
                    <Send class="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{{ textoBoton }}</span>
                </PrimaryButton>
            </div>
        </form>
    </section>
</template>
