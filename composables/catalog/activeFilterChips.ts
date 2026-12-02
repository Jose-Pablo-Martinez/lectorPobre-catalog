/**
 * @file composables/catalog/activeFilterChips.ts
 * @description Pure helpers to build removable active filter chips, count active filters,
 * and format UI labels for the catalog search toolbar and mobile filter sheet.
 * Decoupled from Vue/DOM to ensure high cohesion, zero duplication, and deterministic testing.
 * @satisfies RF-04, RF-18, RNF-05
 */

import {
    PRESET_MAX_PRICE,
    sanitizarPrecioLimite,
    type CriterioOrdenCatalogo,
    type FiltroPrecioPreset,
} from '~/composables/catalog/catalogFilters';
import type { Categoria, Subcategoria } from '~/types/sanity';

export const PRICE_PRESET_OPTIONS: ReadonlyArray<{
    id: FiltroPrecioPreset;
    label: string;
    shortLabel: string;
}> = [
    { id: 'todos', label: 'Cualquier precio', shortLabel: 'Todos' },
    { id: 'lt50', label: 'Menos de $50', shortLabel: 'Hasta $50' },
    { id: 'lt100', label: 'Menos de $100', shortLabel: 'Hasta $100' },
    { id: 'lt200', label: 'Menos de $200', shortLabel: 'Hasta $200' },
];

export type ActiveFilterChipKind = 'search' | 'category' | 'subcategory' | 'price' | 'sort';
export type PriceBoundInput = string | number | null;

export interface ActiveFilterChip {
    /** Stable unique identifier for Vue keying and test selectors. */
    id: string;
    /** Filter dimension represented by this chip. */
    kind: ActiveFilterChipKind;
    /** Human-readable text shown inside the pill. */
    label: string;
    /** Underlying value used when removing this chip (e.g. subcategory slug). */
    value: string;
    /** Accessible aria-label describing the removal action. */
    removeAriaLabel: string;
}

export interface ActiveFiltersInput {
    searchQuery: string;
    selectedCategory: string;
    categories?: readonly Categoria[];
    selectedSubcategories: readonly string[];
    activeSubcategories?: readonly Subcategoria[];
    pricePreset: FiltroPrecioPreset;
    priceActive: boolean;
    minPrice?: PriceBoundInput;
    maxPrice?: PriceBoundInput;
    sortOrder?: CriterioOrdenCatalogo;
    defaultSortOrder?: CriterioOrdenCatalogo;
}

const PRESET_SHORT_LABELS: Readonly<Record<'lt50' | 'lt100' | 'lt200', string>> = {
    lt50: `Hasta $${PRESET_MAX_PRICE.lt50}`,
    lt100: `Hasta $${PRESET_MAX_PRICE.lt100}`,
    lt200: `Hasta $${PRESET_MAX_PRICE.lt200}`,
};

const SORT_CHIP_LABELS: Readonly<Record<CriterioOrdenCatalogo, string>> = {
    aleatorio: 'Aleatorio',
    recientes: 'Más recientes',
    alfabetico_asc: 'Nombre A – Z',
    alfabetico_desc: 'Nombre Z – A',
    precio_asc: 'Menor a mayor precio',
    precio_desc: 'Mayor a menor precio',
};

function formatCustomPriceRange(
    minRaw?: PriceBoundInput,
    maxRaw?: PriceBoundInput
): string {
    const min = sanitizarPrecioLimite(minRaw);
    const max = sanitizarPrecioLimite(maxRaw);

    if (min !== null && max !== null) {
        return `$${min} – $${max}`;
    }
    if (min !== null) {
        return `Desde $${min}`;
    }
    if (max !== null) {
        return `Hasta $${max}`;
    }
    return 'Rango personalizado';
}

/**
 * Formats a concise human-readable label for the active price preset or custom range.
 *
 * @satisfies RF-04
 */
export function formatPriceFilterLabel(
    preset: FiltroPrecioPreset,
    minRaw?: PriceBoundInput,
    maxRaw?: PriceBoundInput
): string {
    if (preset === 'todos') {
        return '';
    }
    if (preset === 'lt50' || preset === 'lt100' || preset === 'lt200') {
        return PRESET_SHORT_LABELS[preset];
    }
    return formatCustomPriceRange(minRaw, maxRaw);
}

/**
 * Resolves the display name of a category from its slug or name fallback.
 *
 * @satisfies RF-04
 */
export function resolveCategoryLabel(
    value: string,
    categories: readonly Categoria[] = []
): string {
    const normalized = value.trim().toLowerCase();
    if (!normalized) return '';
    const found = categories.find((cat) => {
        const slug = cat.slug?.current?.trim().toLowerCase() ?? '';
        const name = cat.nombre.trim().toLowerCase();
        return slug === normalized || name === normalized;
    });
    return found?.nombre ?? value.trim();
}

/**
 * Resolves the display name of a subcategory from its slug or name fallback.
 *
 * @satisfies RF-04
 */
export function resolveSubcategoryLabel(
    value: string,
    activeSubcategories: readonly Subcategoria[] = []
): string {
    const normalized = value.trim().toLowerCase();
    if (!normalized) return '';
    const found = activeSubcategories.find((sub) => {
        const slug = sub.slug?.current?.trim().toLowerCase() ?? '';
        const name = sub.nombre.trim().toLowerCase();
        return slug === normalized || name === normalized;
    });
    return found?.nombre ?? value.trim();
}

/**
 * Formats a concise natural-language label when a non-default sort order is active.
 *
 * @satisfies RF-04
 */
export function formatSortFilterLabel(
    sortOrder?: CriterioOrdenCatalogo,
    defaultSortOrder: CriterioOrdenCatalogo = 'aleatorio'
): string {
    if (!sortOrder || sortOrder === defaultSortOrder) {
        return '';
    }
    return SORT_CHIP_LABELS[sortOrder] ?? '';
}

/**
 * Builds the ordered list of removable active filter pills shown under the search toolbar.
 *
 * @satisfies RF-04, RF-18, RNF-05
 */
export function buildActiveFilterChips(input: ActiveFiltersInput): ActiveFilterChip[] {
    const chips: ActiveFilterChip[] = [];
    const cleanQuery = input.searchQuery.trim();

    if (cleanQuery.length > 0) {
        chips.push({
            id: 'search',
            kind: 'search',
            label: `"${cleanQuery}"`,
            value: cleanQuery,
            removeAriaLabel: `Quitar búsqueda "${cleanQuery}"`,
        });
    }

    const cleanCategory = input.selectedCategory.trim();
    if (cleanCategory.length > 0) {
        const categoryName = resolveCategoryLabel(cleanCategory, input.categories);
        chips.push({
            id: `cat-${cleanCategory}`,
            kind: 'category',
            label: categoryName,
            value: cleanCategory,
            removeAriaLabel: `Quitar categoría ${categoryName}`,
        });
    }

    for (const subValue of input.selectedSubcategories) {
        const cleanSub = subValue.trim();
        if (!cleanSub) continue;
        const subName = resolveSubcategoryLabel(cleanSub, input.activeSubcategories);
        chips.push({
            id: `sub-${cleanSub}`,
            kind: 'subcategory',
            label: subName,
            value: cleanSub,
            removeAriaLabel: `Quitar subcategoría ${subName}`,
        });
    }

    if (input.priceActive) {
        const priceLabel = formatPriceFilterLabel(
            input.pricePreset,
            input.minPrice,
            input.maxPrice
        );
        if (priceLabel) {
            chips.push({
                id: 'price',
                kind: 'price',
                label: priceLabel,
                value: input.pricePreset,
                removeAriaLabel: `Quitar filtro de precio ${priceLabel}`,
            });
        }
    }

    const sortLabel = formatSortFilterLabel(input.sortOrder, input.defaultSortOrder);
    if (sortLabel) {
        chips.push({
            id: 'sort',
            kind: 'sort',
            label: sortLabel,
            value: input.sortOrder as string,
            removeAriaLabel: `Restablecer orden (${sortLabel})`,
        });
    }

    return chips;
}

/**
 * Counts active catalog filters (category, subcategories, price, and custom sort) for compact badges.
 *
 * @satisfies RF-04, RNF-05
 */
export function countActiveFilters(input: ActiveFiltersInput): number {
    let count = 0;
    if (input.selectedCategory.trim().length > 0) {
        count += 1;
    }
    count += input.selectedSubcategories.filter((s) => s.trim().length > 0).length;
    if (input.priceActive) {
        count += 1;
    }
    if (formatSortFilterLabel(input.sortOrder, input.defaultSortOrder).length > 0) {
        count += 1;
    }
    return count;
}

/**
 * Formats the primary CTA text inside the mobile filter sheet.
 *
 * @satisfies RF-04, RNF-05
 */
export function formatResultsCtaLabel(count: number): string {
    if (count <= 0) {
        return 'Sin coincidencias';
    }
    return count === 1 ? 'Ver 1 pieza' : `Ver ${count} piezas`;
}
