/**
 * @file errorResponses.ts
 * @description Fábricas tipadas de respuestas de error estándar sincronizadas con `types/api.ts`.
 * @satisfies RNF-04
 */

import type { ApiResponse, ErrorCode } from '~/types/api';

/**
 * Construye una respuesta estándar `ApiResponse<never>` para aserciones de contrato API.
 */
export function buildApiErrorResponse(
    code: ErrorCode,
    error = 'Ocurrió un error al procesar la solicitud'
): ApiResponse<never> {
    return {
        ok: false,
        error,
        code,
    } satisfies ApiResponse<never>;
}
