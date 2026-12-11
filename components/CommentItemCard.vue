<!--
  @file CommentItemCard.vue
  @description Tarjeta atómica reutilizable para renderizar un comentario aprobado con su
  calificación opcional en estrellas y fecha formateada. Compartida entre vista previa y modal.
  Compatible con Dark Mode (RF-15, RNF-05).
  @satisfies RF-07, RF-15, RNF-04, RNF-05
-->
<script setup lang="ts">
import { computed } from 'vue';
import { Star } from 'lucide-vue-next';
import { formatCommentDate, isValidStarRating } from '~/composables/comments/commentFilters';
import type { Comentario } from '~/types/sanity';

const { comment, testId = 'comment-item' } = defineProps<{
    comment: Comentario;
    testId?: string;
}>();

const formattedDate = computed<string>(() =>
    formatCommentDate(comment.fechaCreacion ?? comment._createdAt)
);
</script>

<template>
    <article
        class="p-4 bg-white dark:bg-slate-800/90 rounded-xl border border-zinc-200 dark:border-slate-700/80 shadow-sm space-y-1.5 overflow-hidden transition-colors"
        :data-testid="testId"
    >
        <!-- Calificación de la reseña si el cliente incluyó estrellas -->
        <div
            v-if="isValidStarRating(comment.calificacion)"
            class="inline-flex items-center gap-0.5 mb-1"
            role="img"
            :aria-label="`${comment.calificacion} de 5 estrellas`"
            data-testid="comment-stars"
        >
            <Star
                v-for="s in 5"
                :key="s"
                class="w-3.5 h-3.5"
                :class="
                    s <= comment.calificacion
                        ? 'fill-brand-acento text-amber-500 dark:text-amber-400'
                        : 'fill-transparent text-zinc-300 dark:text-slate-600'
                "
                aria-hidden="true"
            />
        </div>

        <p
            class="font-sans text-sm text-zinc-800 dark:text-slate-100 leading-relaxed break-words [overflow-wrap:anywhere] whitespace-pre-line"
        >
            {{ comment.texto }}
        </p>

        <time
            v-if="formattedDate"
            :datetime="comment.fechaCreacion ?? comment._createdAt"
            class="block font-sans text-xs text-zinc-500 dark:text-slate-400"
        >
            {{ formattedDate }}
        </time>
    </article>
</template>
