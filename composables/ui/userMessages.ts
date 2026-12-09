/**
 * @file userMessages.ts
 * @description Diccionario centralizado de mensajes orientados al usuario en Lector Pobre.
 * Evita cadenas dispersas y notación técnica interna (`<=`, `>=`, rangos con corchetes),
 * manteniendo lenguaje natural, consistente y accesible para lectores de pantalla.
 * @satisfies RF-04, RF-06, RF-07, RNF-04, RNF-05
 */

export const PRICE_FILTER_MESSAGES = {
    invalidAmount: 'Ingresa precios válidos a partir de $0.',
    minGreaterThanMax: 'El precio mínimo no puede ser mayor que el precio máximo.',
} as const;

export const REVIEW_MESSAGES = {
    invalidProduct: 'No pudimos identificar este producto. Recarga la página e inténtalo de nuevo.',
    ratingRequired: 'Selecciona una calificación entre 1 y 5 estrellas.',
    ratingRange: 'La calificación debe ser entre 1 y 5 estrellas.',
    ratingDuplicate: 'Ya calificaste este producto con la misma puntuación.',
    ratingSaveError: 'No pudimos guardar tu calificación. Inténtalo de nuevo.',
    ratingNetworkError:
        'No fue posible conectar para guardar tu calificación. Inténtalo más tarde.',
    commentEmpty: 'Escribe un comentario antes de enviarlo.',
    commentTooShort: (min: number): string =>
        `Tu comentario debe tener al menos ${min} caracteres.`,
    commentTooLong: (max: number): string =>
        `Tu comentario no puede superar los ${max} caracteres.`,
    commentSaveError: 'No pudimos enviar tu comentario. Inténtalo de nuevo.',
    commentNetworkError: 'No fue posible conectar con el servidor. Inténtalo más tarde.',
} as const;

export const STOCK_MESSAGES = {
    fetchError: 'No se pudo verificar el stock en tiempo real.',
} as const;
