/**
 * @file productVariant.ts
 * @description Esquema de objeto Sanity para una variante o subproducto vendible dentro de un producto padre.
 * Cada variante define su propio SKU único global, precio, stock, estado activo e imagen opcional
 * con herencia automática desde la imagen principal del producto padre.
 * @satisfies RF-01 - Listado unificado por diseño padre.
 * @satisfies RF-02 - Selector de variantes en ficha de producto.
 * @satisfies RF-11 - Gestión unificada de variantes en Sanity Studio.
 * @satisfies RF-12 - Imagen opcional por variante con herencia automática.
 * @satisfies RF-14 - Stock independiente por variante.
 */

import { defineArrayMember, defineField, defineType } from 'sanity';

/** Patrón estricto para códigos SKU compatibles con CSV POS y Meta Commerce. */
export const SKU_FORMAT_RE = /^[A-Z0-9_-]{3,40}$/;

export const productVariant = defineType({
    name: 'productoVariante',
    title: 'Variante / Subproducto',
    type: 'object',
    fields: [
        defineField({
            name: 'sku',
            title: 'SKU único',
            type: 'string',
            description:
                'Código único en mayúsculas, números, "-" o "_" (3–40 chars). Obligatorio para CSV POS y Meta.',
            validation: (Rule) =>
                Rule.required()
                    .regex(SKU_FORMAT_RE, { name: 'SKU válido (A-Z, 0-9, -, _)' })
                    .error(
                        'El SKU debe tener entre 3 y 40 caracteres en mayúsculas, números, "-" o "_".'
                    ),
        }),
        defineField({
            name: 'nombre',
            title: 'Etiqueta visible de la variante',
            type: 'string',
            description: 'Ej. "Grande · Holográfico" o "Argolla Estrella".',
            validation: (Rule) => Rule.required().min(2).max(120),
        }),
        defineField({
            name: 'atributos',
            title: 'Atributos estructurados',
            type: 'array',
            description:
                'Dimensiones físicas vendibles (NO temáticas de subcategoría). Ej. Tamaño=Grande, Acabado=Holográfico.',
            of: [defineArrayMember({ type: 'varianteAtributo' })],
            validation: (Rule) => Rule.max(6),
        }),
        defineField({
            name: 'precio',
            title: 'Precio (MXN)',
            type: 'number',
            validation: (Rule) => Rule.required().min(0),
        }),
        defineField({
            name: 'stock',
            title: 'Stock disponible',
            type: 'number',
            initialValue: 0,
            validation: (Rule) => Rule.required().min(0).max(99999).integer(),
        }),
        defineField({
            name: 'activo',
            title: 'Variante visible / activa',
            type: 'boolean',
            initialValue: true,
        }),
        defineField({
            name: 'imagen',
            title: 'Imagen propia (opcional)',
            type: 'image',
            description:
                'Si se deja vacía, hereda automáticamente la imagen principal del producto padre.',
            options: { hotspot: true },
        }),
    ],
    preview: {
        select: {
            title: 'nombre',
            sku: 'sku',
            precio: 'precio',
            stock: 'stock',
            media: 'imagen',
        },
        prepare: ({ title, sku, precio, stock, media }) => ({
            title: title ?? 'Variante sin nombre',
            subtitle: `${sku ?? 'Sin SKU'} · $${Number(precio ?? 0).toFixed(2)} MXN · Stock: ${stock ?? 0}`,
            media,
        }),
    },
});
