/**
 * @file categories.ts
 * @description Fábricas tipadas de categorías y subcategorías de prueba con prefijo `test-fixture-*`.
 * @satisfies RF-04, RF-13
 */

import type { Categoria, Subcategoria } from '~/types/sanity';

const FIXTURE_TIMESTAMP = '2026-01-01T00:00:00Z';

/**
 * Construye un documento `Categoria` válido para pruebas unitarias, de integración o E2E.
 */
export function buildCategory(overrides: Partial<Categoria> = {}): Categoria {
    return {
        _id: 'test-fixture-cat-llaveros',
        _type: 'categoria',
        _createdAt: FIXTURE_TIMESTAMP,
        _updatedAt: FIXTURE_TIMESTAMP,
        _rev: '1',
        nombre: 'Llaveros',
        slug: { _type: 'slug', current: 'llaveros' },
        descripcion: 'Llaveros acrílicos con resina protectora.',
        orden: 1,
        ...overrides,
    } satisfies Categoria;
}

/**
 * Construye un documento `Subcategoria` vinculado a una categoría padre.
 */
export function buildSubcategory(overrides: Partial<Subcategoria> = {}): Subcategoria {
    return {
        _id: 'test-fixture-sub-lucha-libre',
        _type: 'subcategoria',
        _createdAt: FIXTURE_TIMESTAMP,
        _updatedAt: FIXTURE_TIMESTAMP,
        _rev: '1',
        nombre: 'Lucha Libre',
        slug: { _type: 'slug', current: 'lucha-libre' },
        categoriaPadre: {
            _id: 'test-fixture-cat-llaveros',
            nombre: 'Llaveros',
            slug: { _type: 'slug', current: 'llaveros' },
        },
        descripcion: 'Piezas inspiradas en lucha libre mexicana.',
        orden: 1,
        ...overrides,
    } satisfies Subcategoria;
}
