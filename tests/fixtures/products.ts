/**
 * @file products.ts
 * @description Fábricas tipadas de documentos `Producto` (simples, con variantes, agotados, stock bajo e inactivos).
 * @satisfies RF-01, RF-02, RF-03, RF-14
 */

import type { Producto } from '~/types/sanity';
import { buildStickerVariants } from './variants';

const FIXTURE_TIMESTAMP = '2026-01-01T00:00:00Z';

/**
 * Construye un producto base activo simple tipado contra `Producto`.
 */
export function buildProduct(overrides: Partial<Producto> = {}): Producto {
    return {
        _id: 'test-fixture-product-simple',
        _type: 'producto',
        _createdAt: FIXTURE_TIMESTAMP,
        _updatedAt: FIXTURE_TIMESTAMP,
        _rev: '1',
        nombre: 'Llavero de Prueba',
        slug: { _type: 'slug', current: 'llavero-de-prueba' },
        descripcion: 'Llavero acrílico ilustrado para pruebas automatizadas.',
        categoria: {
            nombre: 'Llaveros',
            slug: { _type: 'slug', current: 'llaveros' },
        },
        sku: 'TEST-LLV-01',
        stock: 8,
        precio: 120,
        activo: true,
        calificacionPromedio: 4.8,
        ratingCount: 4,
        rating5Count: 3,
        rating4Count: 1,
        palabrasClave: ['llavero', 'resina', 'original'],
        ...overrides,
    } satisfies Producto;
}

/**
 * Construye un producto simple disponible en inventario.
 */
export function buildSimpleProduct(overrides: Partial<Producto> = {}): Producto {
    return buildProduct(overrides);
}

/**
 * Construye un producto padre con variantes/subproductos sin campos planos de precio/stock/sku.
 */
export function buildVariantProduct(overrides: Partial<Producto> = {}): Producto {
    return buildProduct({
        _id: 'test-fixture-product-variants',
        nombre: 'Sticker Colección Variantes',
        slug: { _type: 'slug', current: 'sticker-coleccion-variantes' },
        categoria: {
            nombre: 'Stickers',
            slug: { _type: 'slug', current: 'stickers' },
        },
        sku: undefined,
        precio: undefined,
        stock: 0,
        variantes: buildStickerVariants(),
        ...overrides,
    });
}

/**
 * Construye un producto completamente agotado (`stock: 0`).
 */
export function buildOutOfStockProduct(overrides: Partial<Producto> = {}): Producto {
    return buildProduct({
        _id: 'test-fixture-product-out-of-stock',
        nombre: 'Pin Edición Agotada Prueba',
        slug: { _type: 'slug', current: 'pin-edicion-agotada-prueba' },
        stock: 0,
        ...overrides,
    });
}

/**
 * Construye un producto con pocas unidades disponibles (`stock: 2`).
 */
export function buildLowStockProduct(overrides: Partial<Producto> = {}): Producto {
    return buildProduct({
        _id: 'test-fixture-product-low-stock',
        nombre: 'Print Edición Limitada Prueba',
        slug: { _type: 'slug', current: 'print-edicion-limitada-prueba' },
        stock: 2,
        ...overrides,
    });
}

/**
 * Construye un producto inactivo (`activo: false`) que no debe aparecer en catálogo público.
 */
export function buildInactiveProduct(overrides: Partial<Producto> = {}): Producto {
    return buildProduct({
        _id: 'test-fixture-product-inactive',
        nombre: 'Producto Oculto Prueba',
        slug: { _type: 'slug', current: 'producto-oculto-prueba' },
        activo: false,
        ...overrides,
    });
}
