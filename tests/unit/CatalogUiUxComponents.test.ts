/**
 * @file CatalogUiUxComponents.test.ts
 * @description Comprehensive unit tests for modular search and filter UI components:
 * PriceFilterPanel, ActiveFilterChips, MobileFilterSheet, MobileFloatingFilterBar,
 * and CatalogSearchToolbar (aiming > 90% coverage across every new file).
 * @satisfies RF-04, RF-18, RF-23, RNF-05
 */

import { nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import ActiveFilterChips from '~/components/ActiveFilterChips.vue';
import ActionLinkButton from '~/components/ActionLinkButton.vue';
import CatalogSearchToolbar from '~/components/CatalogSearchToolbar.vue';
import MobileFilterSheet from '~/components/MobileFilterSheet.vue';
import MobileFloatingFilterBar from '~/components/MobileFloatingFilterBar.vue';
import NumericStepperInput from '~/components/NumericStepperInput.vue';
import PriceFilterPanel from '~/components/PriceFilterPanel.vue';
import type { ActiveFilterChip } from '~/composables/catalog/activeFilterChips';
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
    {
        _id: 'cat-2',
        _type: 'categoria',
        _createdAt: '2026-01-01T00:00:00Z',
        _updatedAt: '2026-01-01T00:00:00Z',
        _rev: '1',
        nombre: 'Llaveros',
        slug: { _type: 'slug', current: 'llaveros' },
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
];

describe('NumericStepperInput.vue', () => {
    it('supports direct numeric typing, empty clearing, step increment/decrement within bounds, and enter', async () => {
        const wrapper = mount(NumericStepperInput, {
            props: {
                id: 'test-num',
                modelValue: '',
                label: 'Precio mínimo',
                min: 0,
                max: 25,
                step: 10,
                testId: 'num-step',
            },
        });

        const input = wrapper.find('[data-testid="num-step"]');
        await input.setValue('18');
        expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([18]);

        // Increments from empty default (0 -> 10)
        await wrapper.find('[data-testid="num-step-inc"]').trigger('click');
        expect(wrapper.emitted('update:modelValue')?.[1]).toEqual([10]);

        // Clamps to max when incrementing from 20 -> 25
        await wrapper.setProps({ modelValue: 20 });
        await wrapper.find('[data-testid="num-step-inc"]').trigger('click');
        expect(wrapper.emitted('update:modelValue')?.[2]).toEqual([25]);

        // Clamps to min when decrementing from 5 -> 0
        await wrapper.setProps({ modelValue: '5' });
        await wrapper.find('[data-testid="num-step-dec"]').trigger('click');
        expect(wrapper.emitted('update:modelValue')?.[3]).toEqual([0]);

        // Clearing to empty emits ''
        await input.setValue('');
        expect(wrapper.emitted('update:modelValue')?.[4]).toEqual(['']);

        await input.trigger('keydown', { key: 'Enter' });
        expect(wrapper.emitted('enter')).toHaveLength(1);
    });
});

describe('PriceFilterPanel.vue', () => {
    it('emits preset, custom range updates, enter apply, clear, and renders alert error', async () => {
        const wrapper = mount(PriceFilterPanel, {
            props: {
                preset: 'lt50',
                priceActive: true,
                minValue: '10',
                maxValue: '100',
                errorMessage: 'Rango inválido',
                testIdPrefix: 'sheet-price',
            },
        });

        expect(wrapper.find('[data-testid="sheet-price-error-message"]').text()).toBe('Rango inválido');

        await wrapper.find('[data-testid="sheet-price-preset-lt100"]').trigger('click');
        expect(wrapper.emitted('selectPreset')?.[0]).toEqual(['lt100']);

        await wrapper.find('[data-testid="sheet-price-min-input"]').setValue('25');
        expect(wrapper.emitted('update:minValue')?.[0]).toEqual([25]);

        await wrapper.find('[data-testid="sheet-price-max-input"]').setValue('150');
        expect(wrapper.emitted('update:maxValue')?.[0]).toEqual([150]);

        await wrapper.find('[data-testid="sheet-price-max-input"]').trigger('keydown', { key: 'Enter' });
        await wrapper.find('[data-testid="sheet-price-custom-apply"]').trigger('click');
        expect(wrapper.emitted('applyCustom')).toHaveLength(2);

        await wrapper.find('[data-testid="sheet-price-filter-clear"]').trigger('click');
        expect(wrapper.emitted('clear')).toHaveLength(1);
    });
});

describe('ActiveFilterChips.vue', () => {
    it('displays summary count, removable chips, and global reset', async () => {
        const chips: ActiveFilterChip[] = [
            {
                id: 'search',
                kind: 'search',
                label: '"mistico"',
                value: 'mistico',
                removeAriaLabel: 'Quitar búsqueda "mistico"',
            },
            {
                id: 'sort',
                kind: 'sort',
                label: 'Menor a mayor precio',
                value: 'precio_asc',
                removeAriaLabel: 'Restablecer orden (Menor a mayor precio)',
            },
            {
                id: 'price',
                kind: 'price',
                label: 'Hasta $100',
                value: 'lt100',
                removeAriaLabel: 'Quitar filtro de precio Hasta $100',
            },
        ];

        const wrapper = mount(ActiveFilterChips, {
            props: { chips, totalFiltered: 8, totalShown: 8 },
        });

        expect(wrapper.find('[data-testid="results-count"]').text()).toContain('Mostrando 8 de 8');
        await wrapper.find('[data-testid="active-filter-chip-search"]').trigger('click');
        expect(wrapper.emitted('remove')?.[0]?.[0]).toEqual(chips[0]);

        await wrapper.find('[data-testid="reset-filters-button"]').trigger('click');
        expect(wrapper.emitted('resetAll')).toHaveLength(1);
    });
});

describe('MobileFilterSheet.vue', () => {
    it('supports category, subcategory, price, sort, reset, escape, backdrop, and CTA close', async () => {
        const wrapper = mount(MobileFilterSheet, {
            props: {
                open: true,
                categorias: CATEGORIES,
                selectedCategory: 'stickers',
                subcategoriasActivas: SUBCATEGORIES,
                selectedSubcategories: ['locales'],
                sortValue: 'aleatorio',
                pricePreset: 'lt100',
                priceActive: true,
                minPrice: '20',
                maxPrice: '80',
                priceError: '',
                resultsCount: 5,
                activeFilterCount: 3,
            },
        });

        expect(wrapper.find('#mobile-filter-sheet-title').text()).toBe('Filtros');
        expect(wrapper.find('[data-testid="mobile-filter-sheet-count"]').text()).toBe('3');
        expect(wrapper.find('[data-testid="mobile-filter-sheet-apply"]').text()).toBe('Ver 5 piezas');
        expect(wrapper.find('[data-testid="sheet-sort-precio_asc"]').classes()).toContain('min-w-0');

        await wrapper.find('[data-testid="sheet-category-all"]').trigger('click');
        await wrapper.find('[data-testid="sheet-category-llaveros"]').trigger('click');
        expect(wrapper.emitted('selectCategory')).toEqual([[''], ['llaveros']]);

        await wrapper.find('[data-testid="sheet-subcategory-chip-locales"]').trigger('click');
        expect(wrapper.emitted('selectSubcategory')?.[0]).toEqual(['locales']);

        await wrapper.find('[data-testid="sheet-price-preset-lt50"]').trigger('click');
        expect(wrapper.emitted('selectPricePreset')?.[0]).toEqual(['lt50']);

        await wrapper.find('[data-testid="sheet-price-min-input"]').setValue('15');
        await wrapper.find('[data-testid="sheet-price-max-input"]').setValue('90');
        await wrapper.find('[data-testid="sheet-price-custom-apply"]').trigger('click');
        await wrapper.find('[data-testid="sheet-price-filter-clear"]').trigger('click');
        expect(wrapper.emitted('update:minPrice')?.[0]).toEqual([15]);
        expect(wrapper.emitted('update:maxPrice')?.[0]).toEqual([90]);
        expect(wrapper.emitted('applyPriceRange')).toHaveLength(1);
        expect(wrapper.emitted('clearPrice')).toHaveLength(1);

        await wrapper.find('[data-testid="sheet-sort-precio_asc"]').trigger('click');
        expect(wrapper.emitted('selectSort')?.[0]).toEqual(['precio_asc']);

        await wrapper.find('[data-testid="mobile-filter-sheet-reset"]').trigger('click');
        expect(wrapper.emitted('resetAll')).toHaveLength(1);

        expect(wrapper.find('[data-testid="mobile-filter-sheet-close"]').classes()).toContain('min-h-[44px]');

        await wrapper.find('[data-testid="mobile-filter-sheet-apply"]').trigger('click');
        await wrapper.find('[data-testid="mobile-filter-sheet-close"]').trigger('click');
        await wrapper.find('[data-testid="mobile-filter-sheet-handle"]').trigger('click');
        await wrapper.find('[data-testid="mobile-filter-sheet-backdrop"]').trigger('click');
        globalThis.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

        expect(wrapper.emitted('close')).toHaveLength(5);
        wrapper.unmount();
    });
});

describe('MobileFloatingFilterBar.vue', () => {
    it('renders badge and dot when active and emits focusSearch / openFilters', async () => {
        const hiddenWrapper = mount(MobileFloatingFilterBar, {
            props: { visible: false, activeFilterCount: 0, hasSearchQuery: false },
        });
        expect(hiddenWrapper.find('[data-testid="mobile-floating-bar"]').exists()).toBe(false);

        const wrapper = mount(MobileFloatingFilterBar, {
            props: { visible: true, activeFilterCount: 2, hasSearchQuery: true },
        });
        const pill = wrapper.find('[data-testid="mobile-floating-bar"]');
        expect(pill.classes()).toContain('desktop:hidden');
        expect(pill.classes()).toContain('short:bottom-[calc(0.625rem+env(safe-area-inset-bottom,0px))]');
        expect(wrapper.find('[data-testid="floating-search-active-dot"]').exists()).toBe(true);
        expect(wrapper.find('[data-testid="floating-filter-count"]').text()).toBe('2');

        await wrapper.find('[data-testid="floating-search-button"]').trigger('click');
        await wrapper.find('[data-testid="floating-filter-button"]').trigger('click');
        expect(wrapper.emitted('focusSearch')).toHaveLength(1);
        expect(wrapper.emitted('openFilters')).toHaveLength(1);
    });
});

describe('CatalogSearchToolbar.vue', () => {
    const baseProps = {
        searchQuery: 'llavero',
        sugerencias: [
            { type: 'producto' as const, label: 'Llavero Místico', slug: 'llavero-mistico' },
            { type: 'categoria' as const, label: 'Llaveros', slug: 'llaveros' },
        ],
        busquedaConfirmada: 'llavero',
        sugerenciasConfirmadas: [
            { type: 'producto' as const, label: 'Llavero Místico', slug: 'llavero-mistico' },
            { type: 'categoria' as const, label: 'Llaveros', slug: 'llaveros' },
        ],
        categorias: CATEGORIES,
        categoriaSeleccionada: '',
        subcategoriasActivas: [],
        subcategoriasSeleccionadas: [],
        criterioOrden: 'aleatorio' as const,
        filtroPrecioPreset: 'todos' as const,
        filtroPrecioActivo: false,
        inputPrecioMin: '',
        inputPrecioMax: '',
        errorRangoPrecio: '',
        mostrarMasFiltros: false,
        activeChips: [
            {
                id: 'search',
                kind: 'search' as const,
                label: '"llavero"',
                value: 'llavero',
                removeAriaLabel: 'Quitar búsqueda "llavero"',
            },
        ],
        activeFilterCount: 1,
        totalFiltered: 2,
        totalShown: 2,
    };

    it('handles explicit submit button, keyboard navigation, suggestions, clear, and mobile sheet trigger', async () => {
        vi.useFakeTimers();
        // Keyboard shortcut hint shows inside input when empty, hides when typing
        const emptyWrapper = mount(CatalogSearchToolbar, {
            props: { ...baseProps, searchQuery: '', busquedaConfirmada: '', activeChips: [] },
        });
        expect(emptyWrapper.find('[data-testid="search-shortcut-hint"]').text()).toBe('Ctrl K');
        expect(emptyWrapper.find('[data-testid="search-shortcut-hint"]').classes()).toContain(
            'desktop-keyboard:inline-flex'
        );
        expect(emptyWrapper.find('[data-testid="mobile-open-filters-button"]').classes()).toContain(
            'desktop:hidden'
        );
        expect(emptyWrapper.find('[data-testid="category-chip-all"]').classes()).toContain(
            'pointer-coarse:min-h-[44px]'
        );
        expect(emptyWrapper.find('[data-testid="mobile-search-submit-button"]').exists()).toBe(false);

        const wrapper = mount(CatalogSearchToolbar, { props: baseProps });
        const input = wrapper.find('[data-testid="search-input"]');
        expect(wrapper.find('[data-testid="search-shortcut-hint"]').exists()).toBe(false);
        expect(wrapper.find('[data-testid="mobile-search-submit-button"]').exists()).toBe(true);

        await input.trigger('focus');
        expect(wrapper.emitted('focusSearch')).toHaveLength(1);
        expect(wrapper.find('[data-testid="search-suggestions"]').exists()).toBe(true);

        // Keyboard navigation through listbox
        await input.trigger('keydown', { key: 'ArrowDown' });
        await input.trigger('keydown', { key: 'ArrowUp' });
        await input.trigger('keydown', { key: 'ArrowDown' });
        await input.trigger('keydown', { key: 'Enter' });
        expect(wrapper.emitted('applySuggestion')?.[0]?.[0]).toEqual(baseProps.sugerencias[0]);

        // Escape closes dropdown when open; Escape when closed clears query
        await input.trigger('focus');
        await input.trigger('keydown', { key: 'Escape' });
        expect(wrapper.find('[data-testid="search-suggestions"]').exists()).toBe(false);
        await input.trigger('keydown', { key: 'Escape' });
        expect(wrapper.emitted('clearSearch')).toHaveLength(1);

        // Input update & explicit Buscar button
        await input.setValue('stickers');
        expect(wrapper.emitted('update:searchQuery')?.[0]).toEqual(['stickers']);
        await wrapper.find('[data-testid="search-submit-button"]').trigger('click');
        expect(wrapper.emitted('submitSearch')).toHaveLength(1);

        // Category selection, clear button, saved suggestion button & mobile sheet open
        await wrapper.find('[data-testid="category-chip-all"]').trigger('click');
        await wrapper.find('[data-testid="category-chip-stickers"]').trigger('click');
        expect(wrapper.emitted('selectCategory')).toEqual([[''], ['stickers']]);

        await wrapper.find('[data-testid="clear-search-button"]').trigger('click');
        expect(wrapper.emitted('clearSearch')).toHaveLength(2);

        const savedCatBtn = wrapper
            .find('[data-testid="confirmed-search-suggestions"]')
            .find('button');
        await savedCatBtn.trigger('click');
        expect(wrapper.emitted('applySuggestion')?.[1]?.[0]).toEqual(
            baseProps.sugerenciasConfirmadas[1]
        );

        await wrapper.find('[data-testid="mobile-open-filters-button"]').trigger('click');
        expect(wrapper.emitted('openMobileFilters')).toHaveLength(1);

        // Blur timeout closes dropdown cleanly
        await input.trigger('focus');
        await input.trigger('blur');
        vi.advanceTimersByTime(200);
        await nextTick();
        expect(wrapper.find('[data-testid="search-suggestions"]').exists()).toBe(false);

        // Compact mobile submit button triggers submitSearch
        await wrapper.find('[data-testid="mobile-search-submit-button"]').trigger('click');
        expect(wrapper.emitted('submitSearch')).toHaveLength(2);

        // Exposed focus helper executes cleanly
        (wrapper.vm as unknown as { focusSearchInput: () => void }).focusSearchInput();
        vi.useRealTimers();
    });
});

describe('ActionLinkButton.vue', () => {
    it('renderiza rutas internas mediante NuxtLink y externas con anchor estándar conservando min-h-[44px]', () => {
        const internalWrapper = mount(ActionLinkButton, {
            props: {
                href: '/',
                variant: 'secondary',
                size: 'sm',
            },
            slots: {
                default: 'Volver al catálogo',
            },
        });

        const internalLink = internalWrapper.find('a');
        expect(internalLink.exists()).toBe(true);
        expect(internalLink.attributes('href')).toBe('/');
        expect(internalLink.classes()).toContain('min-h-[44px]');
        internalWrapper.unmount();

        const externalWrapper = mount(ActionLinkButton, {
            props: {
                href: 'https://instagram.com/lector_pobre',
                variant: 'primary',
                fullWidthMobile: true,
            },
            slots: {
                default: 'Visitar Instagram',
            },
        });

        const externalLink = externalWrapper.find('a');
        expect(externalLink.exists()).toBe(true);
        expect(externalLink.attributes('href')).toBe('https://instagram.com/lector_pobre');
        expect(externalLink.classes()).toContain('min-h-[44px]');
        externalWrapper.unmount();
    });
});
