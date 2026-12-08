/**
 * @file catalogFilters.test.ts
 * @description Pruebas unitarias para ordenación dinámica configurable y filtros de
 * rango de precio por presupuesto (`composables/catalog/catalogFilters.ts`).
 * @satisfies PC-UT-ORD-01, PC-UT-ORD-02, PC-UT-ORD-03, PC-UT-ORD-04, PC-UT-PRC-01, PC-UT-PRC-02, PC-UT-PRC-03, V-08
 */

import { describe, expect, it } from 'vitest';
import {
    esRangoPrecioInvalido,
    hashSeedConId,
    isSubcategorySelected,
    matchesPriceFilter,
    matchesSubcategoryFilters,
    MAX_SUBCATEGORY_FILTERS,
    normalizeSubcategoryFilterList,
    OPCIONES_ORDEN_CATALOGO,
    ordenarProductos,
    parseSubcategoryFilterParam,
    resolverCriterioOrden,
    resolverRangoPrecio,
    sanitizarPrecioLimite,
    toggleSubcategorySelection,
} from '~/composables/catalog/catalogFilters';
import type { Producto } from '~/types/sanity';

function crearProducto(
    id: string,
    nombre: string,
    precio?: number,
    createdAt = '2026-01-01T00:00:00Z'
): Producto {
    return {
        _id: id,
        _type: 'producto',
        _createdAt: createdAt,
        _updatedAt: createdAt,
        _rev: '1',
        nombre,
        slug: { _type: 'slug', current: id },
        categoria: { nombre: 'Llaveros', slug: { _type: 'slug', current: 'llaveros' } },
        stock: 3,
        precio,
        activo: true,
    };
}

describe('P0.0-C: Ordenación Dinámica y Filtros de Precio (catalogFilters.ts)', () => {
    it('PC-UT-ORD-01: ordena alfabéticamente A-Z y Z-A comparando cadenas completas (Llavero Místico antes de Llavero Xibalba)', () => {
        const entrada = [
            crearProducto('p-xib', 'Llavero Xibalba', 90),
            crearProducto('p-mis', 'Llavero Místico', 90),
            crearProducto('p-ban', 'Llavero Bandido', 90),
        ];

        const asc = ordenarProductos(entrada, 'alfabetico_asc');
        expect(asc.map((p) => p.nombre)).toEqual([
            'Llavero Bandido',
            'Llavero Místico',
            'Llavero Xibalba',
        ]);

        const desc = ordenarProductos(entrada, 'alfabetico_desc');
        expect(desc.map((p) => p.nombre)).toEqual([
            'Llavero Xibalba',
            'Llavero Místico',
            'Llavero Bandido',
        ]);

        // Inmutabilidad: no muta el arreglo original
        expect(entrada[0]?._id).toBe('p-xib');
    });

    it('PC-UT-ORD-02: ordena por precio ascendente/descendente (sin precio al final) y por recientes', () => {
        const entrada = [
            crearProducto('p-cotizar', 'Llavero Especial', undefined, '2026-01-05T00:00:00Z'),
            crearProducto('p-caro', 'Llavero Dorado', 180, '2026-01-02T00:00:00Z'),
            crearProducto('p-barato', 'Sticker P', 4, '2026-01-10T00:00:00Z'),
            crearProducto('p-medio', 'Pin Retro', 65, '2026-01-01T00:00:00Z'),
            crearProducto('p-cotizar-2', 'Llavero Custom', undefined, '2026-01-04T00:00:00Z'),
        ];

        const precioAsc = ordenarProductos(entrada, 'precio_asc');
        expect(precioAsc.slice(0, 3).map((p) => p._id)).toEqual([
            'p-barato',
            'p-medio',
            'p-caro',
        ]);
        expect(precioAsc.slice(3).map((p) => p.precio)).toEqual([undefined, undefined]);

        const precioDesc = ordenarProductos(entrada, 'precio_desc');
        expect(precioDesc.slice(0, 3).map((p) => p._id)).toEqual([
            'p-caro',
            'p-medio',
            'p-barato',
        ]);

        const recientes = ordenarProductos(entrada, 'recientes');
        expect(recientes[0]?._id).toBe('p-barato');
        expect(recientes[recientes.length - 1]?._id).toBe('p-medio');
    });

    it('PC-UT-ORD-03: orden aleatorio es determinista para una misma semilla SSR y distinto para otra semilla', () => {
        const entrada = Array.from({ length: 8 }, (_, idx) =>
            crearProducto(`prod-${idx}`, `Pieza ${idx}`, 50 + idx)
        );

        const corridaA = ordenarProductos(entrada, 'aleatorio', 4242);
        const corridaB = ordenarProductos(entrada, 'aleatorio', 4242);
        const otraSemilla = ordenarProductos(entrada, 'aleatorio', 9999);

        expect(corridaA.map((p) => p._id)).toEqual(corridaB.map((p) => p._id));
        expect(corridaA.map((p) => p._id)).not.toEqual(otraSemilla.map((p) => p._id));
        expect(hashSeedConId(123, 'abc')).toBe(hashSeedConId(123, 'abc'));
    });

    it('PC-UT-ORD-04: aplica fallback seguro a aleatorio cuando criterioOrdenDefault es nulo, vacío o desconocido', () => {
        expect(resolverCriterioOrden(undefined)).toBe('aleatorio');
        expect(resolverCriterioOrden(null)).toBe('aleatorio');
        expect(resolverCriterioOrden('')).toBe('aleatorio');
        expect(resolverCriterioOrden('inyeccion_desconocida')).toBe('aleatorio');
        expect(resolverCriterioOrden('alfabetico_asc')).toBe('alfabetico_asc');
        expect(OPCIONES_ORDEN_CATALOGO.find((o) => o.value === 'aleatorio')?.label).toBe(
            'Aleatorio'
        );
    });

    it('PC-UT-PRC-01 & PC-UT-PRC-02: filtra por presets (<50, <100, <200) y rango personalizado De X a Y', () => {
        const p4 = crearProducto('p4', 'Sticker', 4);
        const p50 = crearProducto('p50', 'Pin', 50);
        const p90 = crearProducto('p90', 'Llavero', 90);
        const p180 = crearProducto('p180', 'Print', 180);
        const p250 = crearProducto('p250', 'Tote', 250);
        const pSinPrecio = crearProducto('p0', 'Especial', undefined);
        const todos = [p4, p50, p90, p180, p250, pSinPrecio];

        expect(todos.filter((p) => matchesPriceFilter(p, resolverRangoPrecio('todos')))).toHaveLength(6);
        expect(todos.filter((p) => matchesPriceFilter(p, resolverRangoPrecio('lt50'))).map((p) => p._id)).toEqual([
            'p4',
            'p50',
        ]);
        expect(todos.filter((p) => matchesPriceFilter(p, resolverRangoPrecio('lt100'))).map((p) => p._id)).toEqual([
            'p4',
            'p50',
            'p90',
        ]);
        expect(todos.filter((p) => matchesPriceFilter(p, resolverRangoPrecio('lt200'))).map((p) => p._id)).toEqual([
            'p4',
            'p50',
            'p90',
            'p180',
        ]);

        // Rango personalizado completo, solo mínimo y solo máximo
        expect(
            todos
                .filter((p) => matchesPriceFilter(p, resolverRangoPrecio('custom', '50', '180')))
                .map((p) => p._id)
        ).toEqual(['p50', 'p90', 'p180']);
        expect(
            todos
                .filter((p) => matchesPriceFilter(p, resolverRangoPrecio('custom', '100', '')))
                .map((p) => p._id)
        ).toEqual(['p180', 'p250']);
        expect(
            todos
                .filter((p) => matchesPriceFilter(p, resolverRangoPrecio('custom', '', '50')))
                .map((p) => p._id)
        ).toEqual(['p4', 'p50']);
    });

    it('PC-UT-PRC-03 (V-08): sanitiza precios negativos, NaN, Infinity, tipos no numéricos y rangos invertidos', () => {
        expect(sanitizarPrecioLimite(-10)).toBeNull();
        expect(sanitizarPrecioLimite('-5')).toBeNull();
        expect(sanitizarPrecioLimite(Number.NaN)).toBeNull();
        expect(sanitizarPrecioLimite(Number.POSITIVE_INFINITY)).toBeNull();
        expect(sanitizarPrecioLimite('abc')).toBeNull();
        expect(sanitizarPrecioLimite({})).toBeNull();
        expect(sanitizarPrecioLimite('  0 ')).toBe(0);
        expect(sanitizarPrecioLimite(150)).toBe(150);

        expect(esRangoPrecioInvalido('-1', '100')).toBe(true);
        expect(esRangoPrecioInvalido('10', 'abc')).toBe(true);
        expect(esRangoPrecioInvalido('200', '100')).toBe(true);
        expect(esRangoPrecioInvalido('50', '200')).toBe(false);
        expect(esRangoPrecioInvalido('', '')).toBe(false);

        expect(resolverRangoPrecio('custom', '200', '100')).toEqual({
            min: null,
            max: null,
        });
    });

    it('PC-UT-MSUB-01: gestiona multi-selección AND, toggle, limpieza y límite máximo de subcategorías', () => {
        expect(normalizeSubcategoryFilterList(undefined)).toEqual([]);
        expect(normalizeSubcategoryFilterList([' Locales ', 'locales', '', 'Grandes'])).toEqual([
            'Locales',
            'Grandes',
        ]);

        let selection = toggleSubcategorySelection([], 'locales');
        expect(selection).toEqual(['locales']);
        selection = toggleSubcategorySelection(selection, 'grandes');
        expect(selection).toEqual(['locales', 'grandes']);
        expect(isSubcategorySelected(selection, 'Locales')).toBe(true);
        expect(isSubcategorySelected(selection, 'pequenos')).toBe(false);
        expect(isSubcategorySelected(selection, '')).toBe(false);

        // Toggle off individual y limpieza total con ""
        selection = toggleSubcategorySelection(selection, 'LOCALES');
        expect(selection).toEqual(['grandes']);
        selection = toggleSubcategorySelection(selection, '');
        expect(selection).toEqual([]);
        expect(isSubcategorySelected(selection, '')).toBe(true);

        // Tope máximo de subcategorías seleccionadas
        const maxed = Array.from({ length: MAX_SUBCATEGORY_FILTERS }, (_, i) => `sub-${i}`);
        expect(toggleSubcategorySelection(maxed, 'extra')).toHaveLength(MAX_SUBCATEGORY_FILTERS);

        const stickerLocalGrande: Producto = {
            ...crearProducto('st-lg', 'Sticker G Local', 40),
            categoria: { nombre: 'Stickers', slug: { _type: 'slug', current: 'stickers' } },
            subcategorias: [
                { nombre: 'Locales', slug: { _type: 'slug', current: 'locales' }, categoriaPadreSlug: 'stickers' },
                { nombre: 'Grandes', slug: { _type: 'slug', current: 'grandes' }, categoriaPadreSlug: 'stickers' },
            ],
        };
        const stickerSoloGrande: Producto = {
            ...crearProducto('st-g', 'Sticker G Bandido', 40),
            categoria: { nombre: 'Stickers', slug: { _type: 'slug', current: 'stickers' } },
            subcategorias: [
                { nombre: 'Grandes', slug: { _type: 'slug', current: 'grandes' }, categoriaPadreSlug: 'stickers' },
            ],
        };

        expect(matchesSubcategoryFilters(stickerLocalGrande, ['locales', 'grandes'])).toBe(true);
        expect(matchesSubcategoryFilters(stickerSoloGrande, ['locales', 'grandes'])).toBe(false);
        expect(matchesSubcategoryFilters(stickerSoloGrande, [])).toBe(true);
    });

    it('PC-UT-MSUB-02: parsea y sanitiza ?sub= con múltiples slugs separados por coma', () => {
        expect(parseSubcategoryFilterParam('locales, grandes, locales')).toEqual([
            'locales',
            'grandes',
        ]);
        expect(parseSubcategoryFilterParam(['locales,pequenos', 'bad slug!', '<script>'])).toEqual([
            'locales',
            'pequenos',
        ]);
        expect(parseSubcategoryFilterParam(null)).toEqual([]);

        const oversized = Array.from({ length: 15 }, (_, i) => `slug-${i}`).join(',');
        expect(parseSubcategoryFilterParam(oversized)).toHaveLength(MAX_SUBCATEGORY_FILTERS);
    });

    it('UT-VAR-02: filtra por rango de precios y ordena precio_asc/precio_desc sobre mezcla de simples y variantes', () => {
        const simple65 = crearProducto('simple-65', 'Pin Simple', 65);
        const variantesMix: Producto = {
            ...crearProducto('var-mix', 'Sticker Luchador', undefined),
            stock: 0,
            variantes: [
                {
                    _key: 'cn',
                    sku: 'STK-CN',
                    nombre: 'Chico Normal',
                    precio: 10,
                    stock: 0,
                    activo: true,
                },
                {
                    _key: 'ch',
                    sku: 'STK-CH',
                    nombre: 'Chico Holo',
                    precio: 45,
                    stock: 4,
                    activo: true,
                },
                {
                    _key: 'gh',
                    sku: 'STK-GH',
                    nombre: 'Grande Holo',
                    precio: 150,
                    stock: 2,
                    activo: true,
                },
            ],
        };
        const variantesInactivas: Producto = {
            ...crearProducto('var-off', 'Sticker Inactivo', undefined),
            variantes: [
                {
                    _key: 'off',
                    sku: 'STK-OFF',
                    nombre: 'Oculto',
                    precio: 30,
                    stock: 5,
                    activo: false,
                },
            ],
        };

        // En < $50: var-mix cumple porque Chico Holo ($45) tiene stock > 0
        expect(matchesPriceFilter(variantesMix, resolverRangoPrecio('lt50'))).toBe(true);
        // En [100, 200]: var-mix cumple porque Grande Holo ($150) está en el rango
        expect(
            matchesPriceFilter(variantesMix, resolverRangoPrecio('custom', '100', '200'))
        ).toBe(true);
        // En [0, 30]: var-mix NO cumple porque Chico Normal ($10) está agotado y las disponibles valen $45 y $150
        expect(
            matchesPriceFilter(variantesMix, resolverRangoPrecio('custom', '0', '30'))
        ).toBe(false);
        // Variantes todas inactivas no cumplen filtro de precio
        expect(matchesPriceFilter(variantesInactivas, resolverRangoPrecio('lt50'))).toBe(false);

        const lista = [variantesInactivas, simple65, variantesMix];
        // precio_asc usa minPrice ($45 para var-mix, $65 para simple65, null al final)
        expect(ordenarProductos(lista, 'precio_asc').map((p) => p._id)).toEqual([
            'var-mix',
            'simple-65',
            'var-off',
        ]);
        // precio_desc usa maxPrice ($150 para var-mix, $65 para simple65, null al final)
        expect(ordenarProductos(lista, 'precio_desc').map((p) => p._id)).toEqual([
            'var-mix',
            'simple-65',
            'var-off',
        ]);
    });
});
