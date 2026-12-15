/**
 * @file commentPayloads.ts
 * @description Payloads tipados para pruebas de `/api/comment` (válidos, faltantes, campos extra y > 8 KB).
 * @satisfies RF-07, RNF-04
 */

import type { CommentPayload } from '~/types/api';

/**
 * Construye un payload válido de comentario tipado contra `CommentPayload`.
 */
export function buildCommentPayload(
    overrides: Partial<CommentPayload> = {}
): CommentPayload {
    return {
        productId: 'test-fixture-product-simple',
        text: 'Muy buena calidad de impresión y resina brillante.',
        rating: 5,
        userId: '11111111-1111-4111-8111-111111111111',
        ...overrides,
    } satisfies CommentPayload;
}

/**
 * Genera payloads límite e inválidos para validar rechazo estricto en Go y frontend.
 */
export const COMMENT_PAYLOAD_CASES = {
    valid: buildCommentPayload(),
    missingText: {
        productId: 'test-fixture-product-simple',
        text: '  ',
    },
    unknownField: {
        ...buildCommentPayload(),
        extraField: 'no-permitido',
    },
    oversizedBody: JSON.stringify({
        productId: 'test-fixture-product-simple',
        text: 'A'.repeat(9000),
    }),
} as const;
