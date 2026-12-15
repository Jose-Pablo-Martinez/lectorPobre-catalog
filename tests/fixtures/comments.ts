/**
 * @file comments.ts
 * @description Fábricas tipadas de comentarios moderados (`aprobado`, `pendiente`, `rechazado`).
 * @satisfies RF-07
 */

import type { Comentario } from '~/types/sanity';

const FIXTURE_TIMESTAMP = '2026-01-01T00:00:00Z';

/**
 * Construye un documento `Comentario` base en estado `aprobado`.
 */
export function buildComment(overrides: Partial<Comentario> = {}): Comentario {
    return {
        _id: 'test-fixture-comment-approved',
        _type: 'comentario',
        _createdAt: FIXTURE_TIMESTAMP,
        _updatedAt: FIXTURE_TIMESTAMP,
        _rev: '1',
        texto: 'Excelente acabado de resina y colores muy vivos.',
        calificacion: 5,
        producto: {
            _type: 'reference',
            _ref: 'test-fixture-product-simple',
        },
        fechaCreacion: FIXTURE_TIMESTAMP,
        estado: 'aprobado',
        ...overrides,
    } satisfies Comentario;
}

/**
 * Construye un comentario en estado `pendiente` de moderación.
 */
export function buildPendingComment(overrides: Partial<Comentario> = {}): Comentario {
    return buildComment({
        _id: 'test-fixture-comment-pending',
        estado: 'pendiente',
        ...overrides,
    });
}
