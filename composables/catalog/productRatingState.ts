/**
 * @file productRatingState.ts
 * @description Función pura y utilidades de apoyo para calcular la actualización optimista del
 * promedio y el desglose 1–5 estrellas en la vista de detalle de producto (`pages/product/[slug].vue`).
 * @satisfies RF-06
 */

import type { RatingUpdatedPayload } from '~/components/CommentForm.vue';
import type { Producto } from '~/types/sanity';

export interface RatingUpdateResult {
    productoActualizado: Producto;
    nuevoValor: number;
}

interface ParsedRatingEvent {
    nuevoValor: number;
    valorPrevio: number | null;
    eraModificacion: boolean;
}

function parseRatingEvent(evento: number | RatingUpdatedPayload): ParsedRatingEvent {
    if (typeof evento === 'number') {
        return {
            nuevoValor: evento,
            valorPrevio: null,
            eraModificacion: false,
        };
    }
    return {
        nuevoValor: evento.nuevoValor,
        valorPrevio: evento.valorPrevio ?? null,
        eraModificacion: evento.eraModificacion,
    };
}

function extractStarCounts(producto: Producto): Record<number, number> {
    return {
        1: Math.max(0, producto.rating1Count ?? 0),
        2: Math.max(0, producto.rating2Count ?? 0),
        3: Math.max(0, producto.rating3Count ?? 0),
        4: Math.max(0, producto.rating4Count ?? 0),
        5: Math.max(0, producto.rating5Count ?? 0),
    };
}

function computePreviousWeightedSum(
    counts: Record<number, number>,
    count: number,
    promedioActual: number
): number {
    const totalDesglosePrevio =
        (counts[1] ?? 0) +
        (counts[2] ?? 0) +
        (counts[3] ?? 0) +
        (counts[4] ?? 0) +
        (counts[5] ?? 0);

    if (totalDesglosePrevio === count && count > 0) {
        return (
            (counts[1] ?? 0) * 1 +
            (counts[2] ?? 0) * 2 +
            (counts[3] ?? 0) * 3 +
            (counts[4] ?? 0) * 4 +
            (counts[5] ?? 0) * 5
        );
    }
    return promedioActual * count;
}

/**
 * Calcula de forma inmutable el siguiente estado de calificación del producto tras enviar o
 * modificar una reseña con estrellas, evitando contadores negativos o incrementos duplicados.
 */
export function applyOptimisticRatingUpdate(
    producto: Producto,
    evento: number | RatingUpdatedPayload
): RatingUpdateResult {
    const { nuevoValor, valorPrevio, eraModificacion } = parseRatingEvent(evento);
    const count = Math.max(0, producto.ratingCount ?? 0);
    const promActual = producto.calificacionPromedio ?? 0;
    const counts = extractStarCounts(producto);
    const sumaActual = computePreviousWeightedSum(counts, count, promActual);

    let nuevoCount = count;
    let nuevaSuma: number;

    const esModificacionValida =
        eraModificacion && valorPrevio !== null && valorPrevio >= 1 && valorPrevio <= 5;

    if (esModificacionValida && valorPrevio !== null) {
        if (count > 0) {
            nuevaSuma = Math.max(nuevoValor, sumaActual - valorPrevio + nuevoValor);
            counts[valorPrevio] = Math.max(0, (counts[valorPrevio] ?? 1) - 1);
        } else {
            nuevoCount = 1;
            nuevaSuma = nuevoValor;
            counts[valorPrevio] = 0;
        }
        counts[nuevoValor] = (counts[nuevoValor] ?? 0) + 1;
    } else {
        nuevoCount = count + 1;
        nuevaSuma = sumaActual + nuevoValor;
        counts[nuevoValor] = (counts[nuevoValor] ?? 0) + 1;
    }

    const nuevoPromedio = nuevoCount > 0 ? Number((nuevaSuma / nuevoCount).toFixed(1)) : null;

    return {
        nuevoValor,
        productoActualizado: {
            ...producto,
            ratingCount: nuevoCount,
            calificacionPromedio: nuevoPromedio,
            rating1Count: counts[1],
            rating2Count: counts[2],
            rating3Count: counts[3],
            rating4Count: counts[4],
            rating5Count: counts[5],
        },
    };
}
