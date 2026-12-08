/**
 * @file productVariants.test.ts
 * @description Pruebas unitarias para la lógica pura de variantes/subproductos
 * (`composables/catalog/productVariants.ts`) y las utilidades de validación de esquemas
 * Sanity (`product.ts`, `productVariant.ts`, `variantAttribute.ts`).
 * @satisfies UT-VAR-01, RF-01, RF-02, RF-03, RF-11, RF-12, RF-14
 */

import { describe, expect, it, vi } from 'vitest';
import {
    extractAttributeDimensions,
    findBestInitialVariant,
    getActiveVariants,
    getProductPriceSummary,
    getProductTotalStock,
    getVariantStock,
    hasProductVariants,
    resolveNextVariantForAttribute,
    resolveVariantImage,
} from '~/composables/catalog/productVariants';
import { schemaTypes } from '~/sanity/schemaTypes';
import { productVariant, SKU_FORMAT_RE } from '~/sanity/schemaTypes/objects/productVariant';
import { variantAttribute } from '~/sanity/schemaTypes/objects/variantAttribute';
import {
    hasVariantsInDocument,
    validateGlobalSkuUniqueness,
} from '~/sanity/schemaTypes/product';
import type { Producto, ProductoVariante, SanityImage } from '~/types/sanity';

const IMG_PADRE: SanityImage = {
    _type: 'image',
    asset: { _type: 'reference', _ref: 'image-padre-600x600-png' },
};

const IMG_HOLO: SanityImage = {
    _type: 'image',
    asset: { _type: 'reference', _ref: 'image-holo-600x600-png' },
};

function crearVariante(
    key: string,
    overrides: Partial<ProductoVariante> = {}
): ProductoVariante {
    return {
        _key: key,
        sku: `STK-${key.toUpperCase()}`,
        nombre: `Variante ${key}`,
        precio: 25,
        stock: 4,
        activo: true,
        ...overrides,
    };
}

function crearProductoVariantes(
    variantes: ProductoVariante[],
    overrides: Partial<Producto> = {}
): Producto {
    return {
        _id: 'prod-var-1',
        _type: 'producto',
        _createdAt: '2026-01-01T00:00:00Z',
        _updatedAt: '2026-01-01T00:00:00Z',
        _rev: '1',
        nombre: 'Sticker Psycho Clown',
        slug: { _type: 'slug', current: 'sticker-psycho-clown' },
        categoria: { nombre: 'Stickers', slug: { _type: 'slug', current: 'stickers' } },
        imagenPrincipal: IMG_PADRE,
        stock: 0,
        activo: true,
        variantes,
        ...overrides,
    };
}

const MATRIZ_LUCHADOR: ProductoVariante[] = [
    crearVariante('chico-normal', {
        sku: 'STK-PSY-CN',
        nombre: 'Chico · Normal',
        precio: 10,
        stock: 0,
        atributos: [
            { nombre: 'Tamaño', valor: 'Chico' },
            { nombre: 'Acabado', valor: 'Normal' },
        ],
    }),
    crearVariante('chico-holo', {
        sku: 'STK-PSY-CH',
        nombre: 'Chico · Holográfico',
        precio: 15,
        stock: 5,
        atributos: [
            { nombre: 'Tamaño', valor: 'Chico' },
            { nombre: 'Acabado', valor: 'Holográfico' },
        ],
    }),
    crearVariante('grande-normal', {
        sku: 'STK-PSY-GN',
        nombre: 'Grande · Normal',
        precio: 20,
        stock: 3,
        atributos: [
            { nombre: 'Tamaño', valor: 'Grande' },
            { nombre: 'Acabado', valor: 'Normal' },
        ],
    }),
    crearVariante('grande-holo', {
        sku: 'STK-PSY-GH',
        nombre: 'Grande · Holográfico',
        precio: 25,
        stock: 2,
        imagen: IMG_HOLO,
        atributos: [
            { nombre: 'Tamaño', valor: 'Grande' },
            { nombre: 'Acabado', valor: 'Holográfico' },
        ],
    }),
];

describe('UT-VAR-01: Lógica pura de variantes (productVariants.ts)', () => {
    it('distingue productos simples de productos con variantes y filtra variantes activas', () => {
        expect(hasProductVariants({ variantes: undefined })).toBe(false);
        expect(hasProductVariants({ variantes: [] })).toBe(false);
        expect(hasProductVariants({ variantes: MATRIZ_LUCHADOR })).toBe(true);
        expect(hasProductVariants(null)).toBe(false);

        const mixtas = [
            crearVariante('v1', { activo: true }),
            crearVariante('v2', { activo: false }),
            crearVariante('v3', { activo: undefined }),
        ];
        expect(getActiveVariants({ variantes: mixtas }).map((v) => v._key)).toEqual([
            'v1',
            'v3',
        ]);
        expect(getActiveVariants(undefined)).toEqual([]);
    });

    it('aplica herencia automática de imagen desde imagenPrincipal cuando la variante no define imagen propia', () => {
        const padre = crearProductoVariantes(MATRIZ_LUCHADOR);
        expect(resolveVariantImage(padre, MATRIZ_LUCHADOR[3])).toEqual(IMG_HOLO);
        expect(resolveVariantImage(padre, MATRIZ_LUCHADOR[0])).toEqual(IMG_PADRE);
        expect(resolveVariantImage(padre, null)).toEqual(IMG_PADRE);
        expect(resolveVariantImage({ imagenPrincipal: undefined }, null)).toBeNull();
    });

    it('calcula stock por variante y stock total priorizando liveStockMap', () => {
        const padre = crearProductoVariantes([
            crearVariante('v1', { stock: 4, activo: true }),
            crearVariante('v2', { stock: 6, activo: true }),
            crearVariante('v3', { stock: 99, activo: false }),
        ]);

        expect(getVariantStock(null)).toBe(0);
        expect(getVariantStock({ stock: -3 })).toBe(0);
        expect(getVariantStock({ stock: Number.NaN })).toBe(0);
        expect(getProductTotalStock(padre)).toBe(10);
        expect(
            getProductTotalStock(padre, {
                v1: 0,
                v2: 8,
            })
        ).toBe(8);

        expect(getProductTotalStock({ stock: 7, variantes: [] })).toBe(7);
        expect(getProductTotalStock({ stock: -2 })).toBe(0);
        expect(getProductTotalStock(null)).toBe(0);
    });

    it('construye resúmenes de precio exactos: simple, uniforme, rango "Desde $X", mixto y todo inactivo', () => {
        expect(getProductPriceSummary({ precio: 65 })).toEqual({
            minPrice: 65,
            maxPrice: 65,
            isRange: false,
            formatted: '$65.00 MXN',
        });
        expect(getProductPriceSummary({ precio: undefined })).toEqual({
            minPrice: null,
            maxPrice: null,
            isRange: false,
            formatted: 'Cotizar',
        });
        expect(getProductPriceSummary(null)).toEqual({
            minPrice: null,
            maxPrice: null,
            isRange: false,
            formatted: 'Cotizar',
        });

        // Precios uniformes no deben mostrar "Desde"
        const uniformes = crearProductoVariantes([
            crearVariante('a', { precio: 25, stock: 2 }),
            crearVariante('b', { precio: 25, stock: 5 }),
        ]);
        expect(getProductPriceSummary(uniformes)).toEqual({
            minPrice: 25,
            maxPrice: 25,
            isRange: false,
            formatted: '$25.00 MXN',
        });

        // Mixto: Chico Normal ($10, stock 0) queda fuera cuando hay otras con stock > 0 -> mínimo $15
        const mixto = crearProductoVariantes(MATRIZ_LUCHADOR);
        expect(getProductPriceSummary(mixto)).toEqual({
            minPrice: 15,
            maxPrice: 25,
            isRange: true,
            formatted: 'Desde $15.00 MXN',
        });

        // Si todas las activas tienen stock 0, conserva rango sobre todas las activas
        const todoAgotado = crearProductoVariantes(
            MATRIZ_LUCHADOR.map((v) => ({ ...v, stock: 0 }))
        );
        expect(getProductPriceSummary(todoAgotado)).toEqual({
            minPrice: 10,
            maxPrice: 25,
            isRange: true,
            formatted: 'Desde $10.00 MXN',
        });

        // Todas inactivas -> sin precio disponible
        const todoInactivo = crearProductoVariantes(
            MATRIZ_LUCHADOR.map((v) => ({ ...v, activo: false }))
        );
        expect(getProductPriceSummary(todoInactivo)).toEqual({
            minPrice: null,
            maxPrice: null,
            isRange: false,
            formatted: 'Cotizar',
        });

        // Variantes activas con precio 0 / inválido
        const sinPrecioValido = crearProductoVariantes([
            crearVariante('zero', { precio: 0, stock: 3 }),
        ]);
        expect(getProductPriceSummary(sinPrecioValido).minPrice).toBeNull();
    });

    it('resuelve la variante inicial óptima por _key, SKU insensible a mayúsculas o primera con stock', () => {
        const padre = crearProductoVariantes(MATRIZ_LUCHADOR);
        expect(findBestInitialVariant(padre, 'grande-normal')?._key).toBe('grande-normal');
        expect(findBestInitialVariant(padre, 'stk-psy-gh')?._key).toBe('grande-holo');
        expect(findBestInitialVariant(padre, 'no-existe')?._key).toBe('chico-holo');
        expect(findBestInitialVariant(padre)?._key).toBe('chico-holo');

        const todoAgotado = crearProductoVariantes(
            MATRIZ_LUCHADOR.map((v) => ({ ...v, stock: 0 }))
        );
        expect(findBestInitialVariant(todoAgotado)?._key).toBe('chico-normal');
        expect(findBestInitialVariant({ variantes: [] })).toBeNull();
    });

    it('extrae dimensiones 2D ordenadas y resuelve transiciones preservando la otra dimensión o haciendo fallback', () => {
        const seleccionado = MATRIZ_LUCHADOR[1]!; // Chico · Holográfico
        const dims = extractAttributeDimensions(MATRIZ_LUCHADOR, seleccionado);

        expect(dims).toEqual([
            {
                name: 'Tamaño',
                values: [
                    { value: 'Chico', exists: true, available: true },
                    { value: 'Grande', exists: true, available: true },
                ],
            },
            {
                name: 'Acabado',
                values: [
                    { value: 'Normal', exists: true, available: false },
                    { value: 'Holográfico', exists: true, available: true },
                ],
            },
        ]);

        // Cambiar Acabado -> Normal manteniendo Tamaño = Chico (aunque Chico Normal tenga stock 0)
        const siguienteAgotado = resolveNextVariantForAttribute(
            MATRIZ_LUCHADOR,
            seleccionado,
            'Acabado',
            'Normal'
        );
        expect(siguienteAgotado?._key).toBe('chico-normal');

        // Cambiar Tamaño -> Grande manteniendo Acabado = Holográfico
        const siguienteGrandeHolo = resolveNextVariantForAttribute(
            MATRIZ_LUCHADOR,
            seleccionado,
            'Tamaño',
            'Grande'
        );
        expect(siguienteGrandeHolo?._key).toBe('grande-holo');

        // Matriz incompleta: "Extra · Normal" no existe, solo "Extra · Especial" -> fallback a "Extra · Especial"
        const incompleta: ProductoVariante[] = [
            ...MATRIZ_LUCHADOR,
            crearVariante('extra-especial', {
                sku: 'STK-PSY-EE',
                nombre: 'Extra · Especial',
                precio: 35,
                stock: 2,
                atributos: [
                    { nombre: 'Tamaño', valor: 'Extra' },
                    { nombre: 'Acabado', valor: 'Especial' },
                ],
            }),
        ];
        const fallbackIncompleta = resolveNextVariantForAttribute(
            incompleta,
            seleccionado,
            'Tamaño',
            'Extra'
        );
        expect(fallbackIncompleta?._key).toBe('extra-especial');

        // Valor inexistente mantiene variante actual
        const sinCambio = resolveNextVariantForAttribute(
            MATRIZ_LUCHADOR,
            seleccionado,
            'Tamaño',
            'Inexistente'
        );
        expect(sinCambio?._key).toBe('chico-holo');

        // Sin variantes activas o sin atributos
        expect(extractAttributeDimensions([], null)).toEqual([]);
        expect(
            extractAttributeDimensions([crearVariante('simple-opt', { atributos: undefined })], null)
        ).toEqual([]);
        expect(resolveNextVariantForAttribute([], null, 'Tamaño', 'Chico')).toBeNull();
    });

    it('valida esquemas Sanity de variantes, ocultamiento condicional y unicidad global de SKU', async () => {
        expect(schemaTypes.map((s) => s.name)).toContain('productoVariante');
        expect(schemaTypes.map((s) => s.name)).toContain('varianteAtributo');
        expect(variantAttribute.name).toBe('varianteAtributo');
        expect(productVariant.name).toBe('productoVariante');
        expect(SKU_FORMAT_RE.test('STK-PSY-GH')).toBe(true);
        expect(SKU_FORMAT_RE.test('bad sku!')).toBe(false);

        expect(hasVariantsInDocument(undefined)).toBe(false);
        expect(hasVariantsInDocument({ variantes: [] })).toBe(false);
        expect(hasVariantsInDocument({ variantes: [{ sku: 'ABC-123' }] })).toBe(true);

        const fetchMock = vi.fn().mockResolvedValue(0);
        const contextOk = {
            document: { _id: 'drafts.prod-123' },
            getClient: () => ({ fetch: fetchMock }),
        };

        expect(await validateGlobalSkuUniqueness([], contextOk)).toBe(true);
        expect(fetchMock).not.toHaveBeenCalled();

        expect(
            await validateGlobalSkuUniqueness(['STK-PSY-CN', 'STK-PSY-CN'], contextOk)
        ).toBe(true);
        expect(fetchMock).toHaveBeenCalledWith(
            expect.stringContaining('_type == "producto"'),
            expect.objectContaining({
                publishedId: 'prod-123',
                draftId: 'drafts.prod-123',
                skus: ['STK-PSY-CN'],
            })
        );

        const contextCollision = {
            document: { _id: 'prod-456' },
            getClient: () => ({ fetch: vi.fn().mockResolvedValue(1) }),
        };
        expect(
            await validateGlobalSkuUniqueness(['STK-DUP'], contextCollision)
        ).toContain('ya están registrados');
    });
});
