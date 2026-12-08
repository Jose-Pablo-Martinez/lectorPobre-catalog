/**
 * @file variantAttribute.ts
 * @description Esquema de objeto Sanity para representar un atributo estructurado de variante
 * (por ejemplo, Tamaño = Grande, Acabado = Holográfico, Herraje = Estrella).
 * Permite agrupar selectores por dimensión en la interfaz sin acoplarlos a una sola categoría.
 * @satisfies RF-02 - Vista de detalle con selección clara de opciones.
 * @satisfies RF-11 - Edición de variantes desde Sanity Studio.
 */

import { defineField, defineType } from 'sanity';

export const variantAttribute = defineType({
    name: 'varianteAtributo',
    title: 'Atributo de variante',
    type: 'object',
    fields: [
        defineField({
            name: 'nombre',
            title: 'Dimensión / Atributo',
            type: 'string',
            description: 'Ej. Tamaño, Acabado, Herraje, Papel',
            validation: (Rule) => Rule.required().min(2).max(60),
        }),
        defineField({
            name: 'valor',
            title: 'Valor',
            type: 'string',
            description: 'Ej. Chico, Grande, Normal, Holográfico',
            validation: (Rule) => Rule.required().min(1).max(80),
        }),
    ],
    preview: {
        select: {
            title: 'nombre',
            subtitle: 'valor',
        },
        prepare: ({ title, subtitle }) => ({
            title: `${title ?? 'Atributo'}: ${subtitle ?? ''}`,
        }),
    },
});
