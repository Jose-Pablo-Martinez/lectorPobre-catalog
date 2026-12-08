/**
 * @file commentFilters.ts
 * @description Lógica pura compartida para conteo, filtrado, ordenamiento, resumen de estrellas
 * y formateo de fechas de reseñas y comentarios aprobados (`CommentForm` y `CommentsModal`).
 * @satisfies RF-06, RF-07
 */

import type { BaseSelectOption } from '~/components/BaseSelect.vue';
import type { Comentario } from '~/types/sanity';

export type CommentSortOrder = 'recientes' | 'antiguos';
export type CommentRatingFilter = number | 'unrated' | null;

export interface CommentRatingCounts {
    byStar: Record<number, number>;
    unrated: number;
}

export interface RatingAggregateInput {
    calificacionPromedio?: number | null;
    ratingCount?: number | null;
}

export interface RatingSummaryResult {
    average: number | null;
    totalRatings: number;
}

export const COMMENT_PREVIEW_LIMIT = 4;
export const COMMENT_STAR_LEVELS = [5, 4, 3, 2, 1] as const;

export const COMMENT_SORT_OPTIONS: readonly BaseSelectOption[] = [
    { value: 'recientes', label: 'Más recientes primero' },
    { value: 'antiguos', label: 'Más antiguos primero' },
];

/**
 * Indica si un comentario tiene una calificación entera válida de 1 a 5 estrellas.
 */
export function isValidStarRating(calificacion: unknown): calificacion is number {
    return typeof calificacion === 'number' && calificacion >= 1 && calificacion <= 5;
}

/**
 * Devuelve únicamente comentarios aprobados o sin estado explícito (compatibilidad histórica).
 */
export function getApprovedComments(comments: readonly Comentario[]): Comentario[] {
    return comments.filter((c) => !c.estado || c.estado === 'aprobado');
}

/**
 * Cuenta cuántos comentarios corresponden a cada nivel (1..5) y cuántos no tienen estrellas.
 */
export function countCommentsByRating(comments: readonly Comentario[]): CommentRatingCounts {
    const byStar: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let unrated = 0;

    for (const comment of comments) {
        if (isValidStarRating(comment.calificacion)) {
            byStar[comment.calificacion] = (byStar[comment.calificacion] ?? 0) + 1;
        } else {
            unrated += 1;
        }
    }

    return { byStar, unrated };
}

/**
 * Filtra comentarios por estrella o "sin calificación" y los ordena cronológicamente.
 */
export function filterAndSortComments(
    comments: readonly Comentario[],
    filter: CommentRatingFilter,
    sortOrder: CommentSortOrder
): Comentario[] {
    const filtered = comments.filter((c) => {
        if (filter === null) return true;
        if (filter === 'unrated') return !isValidStarRating(c.calificacion);
        return c.calificacion === filter;
    });

    return [...filtered].sort((a, b) => {
        const timeA = new Date(a.fechaCreacion ?? a._createdAt ?? 0).getTime();
        const timeB = new Date(b.fechaCreacion ?? b._createdAt ?? 0).getTime();
        return sortOrder === 'recientes' ? timeB - timeA : timeA - timeB;
    });
}

/**
 * Formatea una fecha ISO de comentario para UI en español (`es-MX`), devolviendo `''` si es inválida.
 */
export function formatCommentDate(iso?: string): string {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('es-MX', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

/**
 * Construye el resumen compacto de calificaciones (promedio y total).
 * Prioriza los agregados de Sanity si existen y usa comentarios calificados como respaldo.
 */
export function buildRatingSummary(
    aggregates: RatingAggregateInput,
    comments: readonly Comentario[]
): RatingSummaryResult {
    const aggregateTotal = Math.max(0, aggregates.ratingCount ?? 0);
    if (aggregateTotal > 0) {
        const average =
            typeof aggregates.calificacionPromedio === 'number'
                ? aggregates.calificacionPromedio
                : null;
        return {
            average,
            totalRatings: aggregateTotal,
        };
    }

    const { byStar } = countCommentsByRating(comments);
    let ratedTotal = 0;
    let ratedSum = 0;
    for (const star of COMMENT_STAR_LEVELS) {
        const count = byStar[star] ?? 0;
        ratedTotal += count;
        ratedSum += star * count;
    }

    return {
        average: ratedTotal > 0 ? ratedSum / ratedTotal : null,
        totalRatings: ratedTotal,
    };
}

/**
 * Devuelve el mensaje vacío contextual según el filtro activo de comentarios.
 */
export function getEmptyFilterMessage(filter: CommentRatingFilter): string {
    if (filter === 'unrated') {
        return 'No hay comentarios sin estrellas aún.';
    }
    if (typeof filter === 'number') {
        const unit = filter === 1 ? 'estrella' : 'estrellas';
        return `No hay comentarios con ${filter} ${unit} aún.`;
    }
    return 'Aún no hay comentarios publicados para esta pieza. Sé la primera persona en dejar tu opinión.';
}
