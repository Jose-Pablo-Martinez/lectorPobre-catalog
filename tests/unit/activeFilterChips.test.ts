/**
 * @file activeFilterChips.test.ts
 * @description Unit tests for activeFilterChips helpers (chips construction, price labels,
 * category/subcategory resolution, filter count, and mobile CTA formatting).
 * @satisfies RF-04, RF-18, RNF-05
 */

import { describe, expect, it } from 'vitest';
import {
    buildActiveFilterChips,
    countActiveFilters,
    formatPriceFilterLabel,
    formatResultsCtaLabel,
    formatSortFilterLabel,
    resolveCategoryLabel,
    resolveSubcategoryLabel,
} from '~/composables/catalog/activeFilterChips';
import type { Categoria, Subcategoria } from '~/types/sanity';

const CATEGORIES: Categoria[] = [
    {
        _id: 'cat-1',
        _type: 'categoria',
        _createdAt: '2026-01-01T00:00:00Z',
        _updatedAt: '2026-01-01T00:00:00Z',
        _rev: '1',
        nombre: 'Stickers',
        slug: { _type: 'slug', current: 'stickers' },
    },
];

const SUBCATEGORIES: Subcategoria[] = [
    {
        _id: 'sub-1',
        _type: 'subcategoria',
        _createdAt: '2026-01-01T00:00:00Z',
        _updatedAt: '2026-01-01T00:00:00Z',
        _rev: '1',
        nombre: 'Locales',
        slug: { _type: 'slug', current: 'locales' },
        categoriaPadre: { nombre: 'Stickers', slug: { _type: 'slug', current: 'stickers' } },
    },
    {
        _id: 'sub-2',
        _type: 'subcategoria',
        _createdAt: '2026-01-01T00:00:00Z',
        _updatedAt: '2026-01-01T00:00:00Z',
        _rev: '1',
        nombre: 'Grandes',
        slug: { _type: 'slug', current: 'tamano-grande' },
        categoriaPadre: { nombre: 'Stickers', slug: { _type: 'slug', current: 'stickers' } },
    },
];

describe('activeFilterChips helpers', () => {
    it('formats price presets and custom ranges cleanly', () => {
        expect(formatPriceFilterLabel('todos')).toBe('');
        expect(formatPriceFilterLabel('lt50')).toBe('Hasta $50');
        expect(formatPriceFilterLabel('lt100')).toBe('Hasta $100');
        expect(formatPriceFilterLabel('lt200')).toBe('Hasta $200');
        expect(formatPriceFilterLabel('custom', '50', '150')).toBe('$50 – $150');
        expect(formatPriceFilterLabel('custom', '40', '')).toBe('Desde $40');
        expect(formatPriceFilterLabel('custom', '', '180')).toBe('Hasta $180');
        expect(formatPriceFilterLabel('custom', '', '')).toBe('Rango personalizado');
    });

    it('resolves category and subcategory display labels with safe fallbacks', () => {
        expect(resolveCategoryLabel('', CATEGORIES)).toBe('');
        expect(resolveCategoryLabel('stickers', CATEGORIES)).toBe('Stickers');
        expect(resolveCategoryLabel('llaveros', CATEGORIES)).toBe('llaveros');

        expect(resolveSubcategoryLabel('', SUBCATEGORIES)).toBe('');
        expect(resolveSubcategoryLabel('tamano-grande', SUBCATEGORIES)).toBe('Grandes');
        expect(resolveSubcategoryLabel('Locales', SUBCATEGORIES)).toBe('Locales');
        expect(resolveSubcategoryLabel('holografico', SUBCATEGORIES)).toBe('holografico');
    });

    it('builds ordered removable chips and counts active filters accurately', () => {
        const input = {
            searchQuery: '  dragon lee ',
            selectedCategory: 'stickers',
            categories: CATEGORIES,
            selectedSubcategories: ['locales', 'tamano-grande', '  '],
            activeSubcategories: SUBCATEGORIES,
            pricePreset: 'custom' as const,
            priceActive: true,
            minPrice: '20',
            maxPrice: '120',
        };

        const chips = buildActiveFilterChips(input);
        expect(chips.map((c) => c.kind)).toEqual([
            'search',
            'category',
            'subcategory',
            'subcategory',
            'price',
        ]);
        expect(chips[0]?.label).toBe('"dragon lee"');
        expect(chips[1]?.label).toBe('Stickers');
        expect(chips[2]?.label).toBe('Locales');
        expect(chips[3]?.label).toBe('Grandes');
        expect(chips[4]?.label).toBe('$20 – $120');

        expect(countActiveFilters(input)).toBe(4);
    });

    it('omits empty chips and formats CTA labels for zero, one, and many results', () => {
        const emptyChips = buildActiveFilterChips({
            searchQuery: '   ',
            selectedCategory: '',
            selectedSubcategories: [],
            pricePreset: 'todos',
            priceActive: false,
        });
        expect(emptyChips).toEqual([]);
        expect(
            countActiveFilters({
                searchQuery: 'llavero',
                selectedCategory: '',
                selectedSubcategories: [],
                pricePreset: 'todos',
                priceActive: false,
            })
        ).toBe(0);

        expect(formatResultsCtaLabel(0)).toBe('Sin coincidencias');
        expect(formatResultsCtaLabel(1)).toBe('Ver 1 pieza');
        expect(formatResultsCtaLabel(14)).toBe('Ver 14 piezas');
    });

    it('adds a removable sort chip only when sortOrder differs from defaultSortOrder', () => {
        expect(formatSortFilterLabel(undefined, 'aleatorio')).toBe('');
        expect(formatSortFilterLabel('aleatorio', 'aleatorio')).toBe('');
        expect(formatSortFilterLabel('precio_asc', 'aleatorio')).toBe('Menor a mayor precio');

        const withDefaultSort = buildActiveFilterChips({
            searchQuery: '',
            selectedCategory: '',
            selectedSubcategories: [],
            pricePreset: 'todos',
            priceActive: false,
            sortOrder: 'aleatorio',
            defaultSortOrder: 'aleatorio',
        });
        expect(withDefaultSort).toEqual([]);

        const withCustomSort = buildActiveFilterChips({
            searchQuery: '',
            selectedCategory: '',
            selectedSubcategories: [],
            pricePreset: 'todos',
            priceActive: false,
            sortOrder: 'precio_asc',
            defaultSortOrder: 'aleatorio',
        });
        expect(withCustomSort).toEqual([
            {
                id: 'sort',
                kind: 'sort',
                label: 'Menor a mayor precio',
                value: 'precio_asc',
                removeAriaLabel: 'Restablecer orden (Menor a mayor precio)',
            },
        ]);
        expect(
            countActiveFilters({
                searchQuery: '',
                selectedCategory: '',
                selectedSubcategories: [],
                pricePreset: 'todos',
                priceActive: false,
                sortOrder: 'precio_asc',
                defaultSortOrder: 'aleatorio',
            })
        ).toBe(1);
    });
});
