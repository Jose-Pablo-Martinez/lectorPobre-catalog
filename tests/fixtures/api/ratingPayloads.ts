/**
 * @file ratingPayloads.ts
 * @description Payloads tipados para pruebas de `/api/rating` (1–5, fuera de rango y campos desconocidos).
 * @satisfies RF-06, RNF-04
 */

import type { RatingPayload } from '~/types/api';

/**
 * Construye un payload válido de calificación tipado contra `RatingPayload`.
 */
export function buildRatingPayload(
    overrides: Partial<RatingPayload> = {}
): RatingPayload {
    return {
        productId: 'test-fixture-product-simple',
        value: 5,
        userId: '22222222-2222-4222-8222-222222222222',
        ...overrides,
    } satisfies RatingPayload;
}

/**
 * Casos válidos, fuera de rango y malformados para pruebas de calificación.
 */
export const RATING_PAYLOAD_CASES = {
    valid: buildRatingPayload(),
    update: buildRatingPayload({ value: 4, previousValue: 5 }),
    outOfRangeLow: { productId: 'test-fixture-product-simple', value: 0 },
    outOfRangeHigh: { productId: 'test-fixture-product-simple', value: 6 },
    unknownField: {
        ...buildRatingPayload(),
        injectedRole: 'admin',
    },
} as const;
