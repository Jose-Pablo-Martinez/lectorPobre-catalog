/**
 * @file product.ts
 * @description Esquema de Sanity para los productos del catálogo.
 * @satisfies RF-01 - Listado en catálogo.
 * @satisfies RF-02 - Vista de detalle de producto.
 * @satisfies RF-11 - Edición de productos desde Sanity Studio.
 * @satisfies RF-12 - Gestión de imágenes (imagen principal + galería).
 * @satisfies RF-13 - Creación y eliminación de productos.
 * @satisfies RF-14 - Gestión de stock y alerta de stock bajo.
 * @satisfies RF-23 - Palabras clave para búsqueda y metadatos de recomendación.
 */

import { defineArrayMember, defineField, defineType } from 'sanity';

interface ReferenceLike {
    _ref?: string;
}

export interface SubcategoryFilterContext {
    document?: Record<string, unknown>;
}

export interface SubcategoryValidationContext {
    document?: Record<string, unknown>;
    getClient: (options: { apiVersion: string }) => {
        fetch: (
            query: string,
            params?: Record<string, unknown>
        ) => Promise<number>;
    };
}

function extractCategoryRef(document?: Record<string, unknown>): string {
    const categoria = document?.categoria as ReferenceLike | undefined;
    return typeof categoria?._ref === 'string' ? categoria._ref.trim() : '';
}

/**
 * Filtra el selector de referencias de subcategoría para mostrar únicamente
 * aquellas cuya `categoriaPadre` coincide con la categoría elegida en el producto.
 */
export function buildSubcategoryReferenceFilter(
    context: SubcategoryFilterContext
): { filter: string; params?: Record<string, string> } {
    const categoriaId = extractCategoryRef(context.document);
    return categoriaId
        ? { filter: 'categoriaPadre._ref == $categoriaId', params: { categoriaId } }
        : { filter: '_id == ""' };
}

/**
 * Valida que todas las subcategorías asignadas a un producto sean únicas y
 * pertenezcan obligatoriamente a la misma categoría padre seleccionada.
 */
export async function validateProductSubcategories(
    value: unknown,
    context: SubcategoryValidationContext
): Promise<true | string> {
    if (!Array.isArray(value) || value.length === 0) {
        return true;
    }

    const categoriaId = extractCategoryRef(context.document);
    if (!categoriaId) {
        return 'Debes seleccionar una categoría antes de asignar subcategorías.';
    }

    const ids = value
        .map((item) => (item as ReferenceLike | null | undefined)?._ref?.trim() ?? '')
        .filter((id) => id.length > 0);

    if (new Set(ids).size !== ids.length) {
        return 'No puedes repetir la misma subcategoría en un producto.';
    }

    if (ids.length === 0) {
        return true;
    }

    const client = context.getClient({ apiVersion: '2024-01-01' });
    const mismatchedCount = await client.fetch(
        'count(*[_type == "subcategoria" && _id in $ids && categoriaPadre._ref != $categoriaId])',
        { ids, categoriaId }
    );

    return mismatchedCount > 0
        ? 'Todas las subcategorías deben pertenecer a la misma categoría del producto.'
        : true;
}

export const product = defineType({
    name: 'producto',
    title: 'Producto',
    type: 'document',
    fields: [
        defineField({
            name: 'nombre',
            title: 'Nombre',
            type: 'string',
            validation: Rule => Rule.required().min(2).max(120)
        }),
        defineField({
            name: 'slug',
            title: 'Slug (URL)',
            type: 'slug',
            // Es la base para el enrutamiento de pages/producto/[slug].vue
            options: { source: 'nombre', maxLength: 96 },
            validation: Rule => Rule.required()
        }),
        defineField({
            name: 'descripcion',
            title: 'Descripción',
            type: 'text',
            rows: 4
        }),
        defineField({
            name: 'imagenPrincipal',
            title: 'Imagen principal',
            type: 'image',
            options: { hotspot: true }
        }),
        defineField({
            name: 'imagenes',
            title: 'Galería de imagenes',
            type: 'array',
            of: [{type: 'image', options: {hotspot: true}}]
        }),
        defineField({
            name: 'categoria',
            title: 'Categoría',
            type: 'reference',
            to: [{type: 'categoria'}],
            validation: Rule => Rule.required()
        }),
        defineField({
            name: 'subcategorias',
            title: 'Subcategorías (opcional)',
            type: 'array',
            description: 'Puedes asignar una o varias subcategorías, siempre que todas pertenezcan a la misma categoría seleccionada. Independiente de las palabras clave.',
            of: [
                defineArrayMember({
                    type: 'reference',
                    to: [{ type: 'subcategoria' }],
                    options: {
                        filter: buildSubcategoryReferenceFilter,
                    },
                }),
            ],
            validation: (Rule) =>
                Rule.unique()
                    .error('No puedes repetir la misma subcategoría en un producto.')
                    .custom((value, context) =>
                        validateProductSubcategories(
                            value,
                            context as SubcategoryValidationContext
                        )
                    ),
        }),
        defineField({
            name: 'subcategoria',
            title: 'Subcategoría anterior (obsoleto)',
            type: 'reference',
            to: [{ type: 'subcategoria' }],
            deprecated: {
                reason: 'Usa el campo "Subcategorías (opcional)" para asignar una o varias subcategorías de la misma categoría.',
            },
            readOnly: true,
            hidden: ({ value }) => value === undefined,
            initialValue: undefined,
            options: {
                filter: buildSubcategoryReferenceFilter,
            },
        }),
        defineField({
            name: 'stock',
            title: 'Stock disponible',
            type: 'number',
            // umbralStockBajo es una configuración global que determina
            // cuándo se muestra la alerta de "pocas unidades" en el frontend
            validation: Rule => Rule.required().min(0).integer()
        }),
        defineField({
            name: 'precio',
            title: 'Precio (opcional)',
            type: 'number',
            // Opcional: utilizado únicamente en la plantilla del mensaje de WhatsApp (RF-17). No es precio de checkout.
        }),
        defineField({
            name: 'activo',
            title: 'Visible en catálogo',
            type: 'boolean',
            // Permite ocultar productos sin eliminarlos físicamente (RF-13).
            initialValue: true
        }),
        // No existe un campo 'calificacionPromedio' persistido. El promedio se deriva
        // en cada consulta GROQ como: round(ratingSum / ratingCount, 1).
        // Todos los contadores siguientes se actualizan de forma atómica desde el handler Go de calificación mediante patch.inc,
        // evitando condiciones de carrera de lectura-cálculo-escritura (ver cabecera de rating.ts).
        // rating1Count–rating5Count alimentan el panel de desglose por estrella en el frontend (RF-06).
        defineField({
            name: 'ratingSum',
            title: 'Suma de calificaciones (interno)',
            type: 'number',
            readOnly: true,
            initialValue: 0
        }),
        defineField({
            name: 'ratingCount',
            title: 'Total de calificaciones (interno)',
            type: 'number',
            readOnly: true,
            initialValue: 0
        }),
        defineField({
            name: 'rating1Count',
            title: 'Calificaciones de 1★ (interno)',
            type: 'number',
            readOnly: true,
            initialValue: 0
        }),
        defineField({
            name: 'rating2Count',
            title: 'Calificaciones de 2★ (interno)',
            type: 'number',
            readOnly: true,
            initialValue: 0
        }),
        defineField({
            name: 'rating3Count',
            title: 'Calificaciones de 3★ (interno)',
            type: 'number',
            readOnly: true,
            initialValue: 0
        }),
        defineField({
            name: 'rating4Count',
            title: 'Calificaciones de 4★ (interno)',
            type: 'number',
            readOnly: true,
            initialValue: 0
        }),
        defineField({
            name: 'rating5Count',
            title: 'Calificaciones de 5★ (interno)',
            type: 'number',
            readOnly: true,
            initialValue: 0
        }),
        // ── Búsqueda y Recomendaciones (RF-23) ────────────────────────────────
        defineField({
            name: 'palabrasClave',
            title: 'Palabras clave de búsqueda',
            type: 'array',
            of: [{ type: 'string' }],
            options: { layout: 'tags' },
            description: 'Términos, tags o palabras clave adicionales para potenciar el buscador difuso y los productos similares.'
        })
    ],
    preview: {
        select: {
            title: 'nombre',
            subtitle: 'categoria.nombre',
            media: 'imagenPrincipal'
        }
    }
});