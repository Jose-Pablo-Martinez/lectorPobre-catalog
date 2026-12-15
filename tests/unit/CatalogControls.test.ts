/**
 * @file CatalogControls.test.ts
 * @description Pruebas de componente de UI para `pages/index.vue`: selector de
 * ordenación dinámica, presets de presupuesto (`< $50`, `< $100`, `< $200`),
 * rango personalizado `De $X a $Y` y validación de rangos inválidos (`PC-ST-CAT-01`).
 * @satisfies PC-ST-CAT-01, PC-ST-SRCH-01, RF-01, RF-04
 */

import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import {
    OPCIONES_ORDEN_CATALOGO,
} from '~/composables/catalog/catalogFilters';
import CatalogPage from '~/pages/index.vue';
import type { Categoria, Producto, Subcategoria } from '~/types/sanity';

const mockCatalogState = {
    productos: ref<Producto[]>([
        {
            _id: 'prod-1',
            _type: 'producto',
            _createdAt: '2026-01-01T00:00:00Z',
            _updatedAt: '2026-01-01T00:00:00Z',
            _rev: '1',
            nombre: 'Llavero Místico',
            slug: { _type: 'slug', current: 'llavero-mistico' },
            categoria: { nombre: 'Llaveros', slug: { _type: 'slug', current: 'llaveros' } },
            stock: 2,
            precio: 90,
            activo: true,
        },
        {
            _id: 'prod-2',
            _type: 'producto',
            _createdAt: '2026-01-02T00:00:00Z',
            _updatedAt: '2026-01-02T00:00:00Z',
            _rev: '1',
            nombre: 'Sticker G de Bandido',
            slug: { _type: 'slug', current: 'sticker-g-de-bandido' },
            categoria: { nombre: 'Stickers', slug: { _type: 'slug', current: 'stickers' } },
            stock: 3,
            precio: 10,
            activo: true,
        },
    ]),
    categorias: ref<Categoria[]>([]),
    subcategoriasActivas: ref<Subcategoria[]>([]),
    configGlobal: ref({ umbralStockBajo: 1 }),
    productoRecomendado: ref(null),
    estrategiaDestacado: ref('aleatorio' as const),
    obtenerExplicacionRecomendacion: vi.fn(() => ''),
    categoriaSeleccionada: ref(''),
    subcategoriasSeleccionadas: ref<string[]>([]),
    criterioOrden: ref('aleatorio'),
    filtroPrecioPreset: ref('todos'),
    filtroPrecioActivo: ref(false),
    seleccionarCategoria: vi.fn(),
    seleccionarSubcategoria: vi.fn((val: string | readonly string[]) => {
        if (Array.isArray(val)) {
            mockCatalogState.subcategoriasSeleccionadas.value = [...val];
            return;
        }
        const clean = (val as string).trim();
        if (!clean) {
            mockCatalogState.subcategoriasSeleccionadas.value = [];
            return;
        }
        const exists = mockCatalogState.subcategoriasSeleccionadas.value.includes(clean);
        mockCatalogState.subcategoriasSeleccionadas.value = exists
            ? mockCatalogState.subcategoriasSeleccionadas.value.filter((s) => s !== clean)
            : [...mockCatalogState.subcategoriasSeleccionadas.value, clean];
    }),
    limpiarSubcategorias: vi.fn(() => {
        mockCatalogState.subcategoriasSeleccionadas.value = [];
    }),
    seleccionarOrden: vi.fn((val: string) => {
        mockCatalogState.criterioOrden.value = val;
    }),
    seleccionarPresetPrecio: vi.fn((preset: string) => {
        mockCatalogState.filtroPrecioPreset.value = preset;
        mockCatalogState.filtroPrecioActivo.value = preset !== 'todos';
    }),
    aplicarRangoPrecioPersonalizado: vi.fn((min: unknown, max: unknown) => {
        if (Number(min) > Number(max)) return false;
        mockCatalogState.filtroPrecioPreset.value = 'custom';
        mockCatalogState.filtroPrecioActivo.value = true;
        return true;
    }),
    limpiarFiltroPrecio: vi.fn(() => {
        mockCatalogState.filtroPrecioPreset.value = 'todos';
        mockCatalogState.filtroPrecioActivo.value = false;
    }),
    searchQuery: ref(''),
    sugerencias: ref([{ type: 'producto', label: 'Llavero Místico', slug: 'llavero-mistico' }]),
    sugeridosEstadoVacio: ref([]),
    busquedaConfirmada: ref(''),
    sugerenciasConfirmadas: ref([] as Array<{ type: string; label: string; slug?: string }>),
    confirmarBusqueda: vi.fn((q?: string) => {
        const clean = (q ?? mockCatalogState.searchQuery.value).trim();
        mockCatalogState.busquedaConfirmada.value = clean;
        mockCatalogState.sugerenciasConfirmadas.value = [...mockCatalogState.sugerencias.value];
    }),
    cargarIndiceBusqueda: vi.fn(async () => {}),
    limpiarBusqueda: vi.fn(() => {
        mockCatalogState.searchQuery.value = '';
        mockCatalogState.busquedaConfirmada.value = '';
        mockCatalogState.sugerenciasConfirmadas.value = [];
    }),
    productosFiltrados: ref<Producto[]>([]),
    productosPaginados: ref<Producto[]>([]),
    paginaActual: ref(1),
    totalPaginas: ref(1),
    pending: ref(false),
};

vi.mock('~/composables/useCatalog', () => ({
    useCatalog: () => mockCatalogState,
}));

describe('PC-ST-CAT-01 & PC-ST-SRCH-01: Controles de Ordenación, Presupuesto y Enter en pages/index.vue', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockCatalogState.categorias.value = [];
        mockCatalogState.subcategoriasActivas.value = [];
        mockCatalogState.categoriaSeleccionada.value = '';
        mockCatalogState.subcategoriasSeleccionadas.value = [];
        mockCatalogState.criterioOrden.value = 'aleatorio';
        mockCatalogState.filtroPrecioPreset.value = 'todos';
        mockCatalogState.filtroPrecioActivo.value = false;
        mockCatalogState.searchQuery.value = '';
        mockCatalogState.busquedaConfirmada.value = '';
        mockCatalogState.sugerenciasConfirmadas.value = [];
        mockCatalogState.productosFiltrados.value = mockCatalogState.productos.value;
        mockCatalogState.productosPaginados.value = mockCatalogState.productos.value;
    });

    it('PC-ST-CAT-01: renderiza el selector de 6 órdenes visible y colapsa/despliega filtros de presupuesto bajo "Más filtros"', async () => {
        const wrapper = mount(CatalogPage);

        const sortTrigger = wrapper.find('[data-testid="catalog-sort-trigger"]');
        expect(sortTrigger.exists()).toBe(true);
        expect(sortTrigger.text()).toContain('Aleatorio');

        await sortTrigger.trigger('click');
        const sortPanel = wrapper.find('[data-testid="catalog-sort-panel"]');
        expect(sortPanel.exists()).toBe(true);
        const options = sortPanel.findAll('[data-select-option]');
        expect(options).toHaveLength(OPCIONES_ORDEN_CATALOGO.length);
        expect(options[0]?.text()).toBe('Aleatorio');

        await wrapper.find('[data-testid="catalog-sort-option-alfabetico_asc"]').trigger('click');
        expect(mockCatalogState.seleccionarOrden).toHaveBeenCalledWith('alfabetico_asc');

        // Por defecto los filtros de precio están ocultos detrás de "Más filtros"
        const moreFiltersBtn = wrapper.find('[data-testid="toggle-more-filters-button"]');
        expect(moreFiltersBtn.exists()).toBe(true);
        expect(moreFiltersBtn.attributes('aria-expanded')).toBe('false');
        expect(wrapper.find('[data-testid="price-filter-bar"]').exists()).toBe(false);

        // Al dar clic se despliegan los filtros de precio
        await moreFiltersBtn.trigger('click');
        expect(moreFiltersBtn.attributes('aria-expanded')).toBe('true');
        expect(wrapper.find('[data-testid="price-filter-bar"]').exists()).toBe(true);

        // Presets de presupuesto
        expect(wrapper.find('[data-testid="price-preset-lt50"]').text()).toContain('$50');
        expect(wrapper.find('[data-testid="price-preset-lt100"]').text()).toContain('$100');
        expect(wrapper.find('[data-testid="price-preset-lt200"]').text()).toContain('$200');

        await wrapper.find('[data-testid="price-preset-lt50"]').trigger('click');
        expect(mockCatalogState.seleccionarPresetPrecio).toHaveBeenCalledWith('lt50');
        expect(wrapper.find('[data-testid="price-filter-clear"]').exists()).toBe(true);

        // Rango invertido muestra alerta accesible con lenguaje natural (sin símbolos <=)
        await wrapper.find('[data-testid="price-min-input"]').setValue('200');
        await wrapper.find('[data-testid="price-max-input"]').setValue('50');
        await wrapper.find('[data-testid="price-custom-apply"]').trigger('click');
        const priceErrorEl = wrapper.find('[data-testid="price-error-message"]');
        expect(priceErrorEl.exists()).toBe(true);
        expect(priceErrorEl.text()).toContain('precio mínimo no puede ser mayor');
        expect(priceErrorEl.text()).not.toContain('<=');

        // Rango válido limpia error, aplica y muestra indicador activo al colapsar
        await wrapper.find('[data-testid="price-min-input"]').setValue('50');
        await wrapper.find('[data-testid="price-max-input"]').setValue('150');
        await wrapper.find('[data-testid="price-custom-apply"]').trigger('click');
        expect(wrapper.find('[data-testid="price-error-message"]').exists()).toBe(false);
        expect(mockCatalogState.aplicarRangoPrecioPersonalizado).toHaveBeenLastCalledWith(50, 150);

        await moreFiltersBtn.trigger('click');
        expect(wrapper.find('[data-testid="price-filter-bar"]').exists()).toBe(false);
        expect(wrapper.find('[data-testid="active-price-filter-badge"]').exists()).toBe(true);

        await moreFiltersBtn.trigger('click');
        await wrapper.find('[data-testid="price-filter-clear"]').trigger('click');
        expect(mockCatalogState.limpiarFiltroPrecio).toHaveBeenCalled();
    });

    it('PC-ST-SRCH-01: al presionar Enter cierra dropdown y conserva sugerencias relacionadas visibles', async () => {
        const wrapper = mount(CatalogPage);
        const searchInput = wrapper.find('[data-testid="search-input"]');

        await searchInput.trigger('focus');
        await searchInput.setValue('llavero mistico');
        expect(wrapper.find('[data-testid="search-suggestions"]').exists()).toBe(true);

        await searchInput.trigger('keydown', { key: 'Enter' });
        expect(mockCatalogState.confirmarBusqueda).toHaveBeenCalledWith('llavero mistico');
        expect(wrapper.find('[data-testid="search-suggestions"]').exists()).toBe(false);
        expect(wrapper.find('[data-testid="confirmed-search-suggestions"]').exists()).toBe(true);
    });

    it('PC-ST-SUB-01: renderiza bandeja conectada en desktop y drill-down en móvil para subcategorías activas', async () => {
        const catLlaveros = {
            _id: 'cat-llaveros',
            _type: 'categoria' as const,
            _createdAt: '2026-01-01T00:00:00Z',
            _updatedAt: '2026-01-01T00:00:00Z',
            _rev: '1',
            nombre: 'Llaveros',
            slug: { _type: 'slug' as const, current: 'llaveros' },
        };
        mockCatalogState.categorias.value = [catLlaveros];
        mockCatalogState.categoriaSeleccionada.value = 'llaveros';
        mockCatalogState.subcategoriasActivas.value = [
            {
                _id: 'sub-resina',
                _type: 'subcategoria',
                _createdAt: '2026-01-01T00:00:00Z',
                _updatedAt: '2026-01-01T00:00:00Z',
                _rev: '1',
                nombre: 'Resina',
                slug: { _type: 'slug', current: 'resina' },
                categoriaPadre: {
                    _id: 'cat-llaveros',
                    nombre: 'Llaveros',
                    slug: { _type: 'slug', current: 'llaveros' },
                },
            },
            {
                _id: 'sub-acrilico',
                _type: 'subcategoria',
                _createdAt: '2026-01-01T00:00:00Z',
                _updatedAt: '2026-01-01T00:00:00Z',
                _rev: '1',
                nombre: 'Acrílico',
                slug: { _type: 'slug', current: 'acrilico' },
                categoriaPadre: {
                    _id: 'cat-llaveros',
                    nombre: 'Llaveros',
                    slug: { _type: 'slug', current: 'llaveros' },
                },
            },
        ];

        const wrapper = mount(CatalogPage);

        // Desktop: bandeja conectada (Opción 1)
        const desktopTray = wrapper.find('[data-testid="subcategory-nested-tray"]');
        expect(desktopTray.exists()).toBe(true);
        expect(desktopTray.text()).toContain('En Llaveros:');
        await wrapper.find('[data-testid="subcategory-chip-resina"]').trigger('click');
        expect(mockCatalogState.seleccionarSubcategoria).toHaveBeenCalledWith('resina');

        // Móvil: drill-down con breadcrumb (Opción 2)
        const mobileDrilldown = wrapper.find('[data-testid="mobile-subcategory-drilldown"]');
        expect(mobileDrilldown.exists()).toBe(true);
        expect(wrapper.find('[data-testid="mobile-drilldown-parent"]').text()).toContain('Llaveros');

        await wrapper.find('[data-testid="mobile-subcategory-chip-acrilico"]').trigger('click');
        expect(mockCatalogState.seleccionarSubcategoria).toHaveBeenCalledWith('acrilico');

        await wrapper.find('[data-testid="mobile-drilldown-parent"]').trigger('click');
        expect(mockCatalogState.seleccionarSubcategoria).toHaveBeenCalledWith('');

        await wrapper.find('[data-testid="mobile-drilldown-back"]').trigger('click');
        expect(mockCatalogState.seleccionarCategoria).toHaveBeenCalledWith('');
    });

    it('PC-ST-MSUB-01: permite combinar múltiples chips de subcategoría (AND), alternarlos y limpiar desde estado vacío', async () => {
        mockCatalogState.categorias.value = [
            {
                _id: 'cat-stickers',
                _type: 'categoria',
                _createdAt: '2026-01-01T00:00:00Z',
                _updatedAt: '2026-01-01T00:00:00Z',
                _rev: '1',
                nombre: 'Stickers',
                slug: { _type: 'slug', current: 'stickers' },
            },
        ];
        mockCatalogState.categoriaSeleccionada.value = 'stickers';
        mockCatalogState.subcategoriasActivas.value = [
            {
                _id: 'sub-locales',
                _type: 'subcategoria',
                _createdAt: '2026-01-01T00:00:00Z',
                _updatedAt: '2026-01-01T00:00:00Z',
                _rev: '1',
                nombre: 'Locales',
                slug: { _type: 'slug', current: 'locales' },
                categoriaPadre: {
                    _id: 'cat-stickers',
                    nombre: 'Stickers',
                    slug: { _type: 'slug', current: 'stickers' },
                },
            },
            {
                _id: 'sub-grandes',
                _type: 'subcategoria',
                _createdAt: '2026-01-01T00:00:00Z',
                _updatedAt: '2026-01-01T00:00:00Z',
                _rev: '1',
                nombre: 'Grandes',
                slug: { _type: 'slug', current: 'tamano-grande' },
                categoriaPadre: {
                    _id: 'cat-stickers',
                    nombre: 'Stickers',
                    slug: { _type: 'slug', current: 'stickers' },
                },
            },
        ];
        mockCatalogState.productosFiltrados.value = [];
        mockCatalogState.productosPaginados.value = [];

        const wrapper = mount(CatalogPage);

        await wrapper.find('[data-testid="subcategory-chip-locales"]').trigger('click');
        await wrapper.find('[data-testid="subcategory-chip-tamano-grande"]').trigger('click');

        expect(mockCatalogState.subcategoriasSeleccionadas.value).toEqual([
            'locales',
            'tamano-grande',
        ]);
        expect(
            wrapper.find('[data-testid="subcategory-chip-locales"]').attributes('aria-pressed')
        ).toBe('true');
        expect(
            wrapper
                .find('[data-testid="subcategory-chip-tamano-grande"]')
                .attributes('aria-pressed')
        ).toBe('true');
        expect(
            wrapper.find('[data-testid="subcategory-chip-all"]').attributes('aria-pressed')
        ).toBe('false');

        // Botón de limpieza en estado vacío cuando hay > 1 subcategorías combinadas
        const clearBtn = wrapper.find('[data-testid="empty-clear-subcategories"]');
        expect(clearBtn.exists()).toBe(true);
        await clearBtn.trigger('click');
        expect(mockCatalogState.limpiarSubcategorias).toHaveBeenCalledTimes(1);
        expect(mockCatalogState.subcategoriasSeleccionadas.value).toEqual([]);
    });

    it('UI/UX Opción 1 + 2: soporta botón explícito Buscar, chips removibles, Bottom Sheet móvil y oculta destacado al filtrar', async () => {
        mockCatalogState.productoRecomendado.value = mockCatalogState.productos.value[0] as never;
        mockCatalogState.categorias.value = [
            {
                _id: 'cat-stickers',
                _type: 'categoria',
                _createdAt: '2026-01-01T00:00:00Z',
                _updatedAt: '2026-01-01T00:00:00Z',
                _rev: '1',
                nombre: 'Stickers',
                slug: { _type: 'slug', current: 'stickers' },
            },
        ];

        const wrapper = mount(CatalogPage);

        // Sin filtros activos, Opción A: el destacado aparece ANTES del buscador en el DOM
        const pageHtml = wrapper.html();
        const featuredIdx = pageHtml.indexOf('data-testid="featured-product-section"');
        const toolbarIdx = pageHtml.indexOf('data-testid="catalog-search-toolbar"');
        expect(featuredIdx).toBeGreaterThan(-1);
        expect(toolbarIdx).toBeGreaterThan(featuredIdx);

        // Botón explícito "Buscar" dispara confirmación y muestra chip removible
        await wrapper.find('[data-testid="search-input"]').setValue('bandido');
        await wrapper.find('[data-testid="search-submit-button"]').trigger('click');
        expect(mockCatalogState.confirmarBusqueda).toHaveBeenCalledWith('bandido');

        // Al haber filtro/búsqueda activa se oculta el destacado y aparece chip removible
        expect(wrapper.find('[data-testid="featured-product-section"]').exists()).toBe(false);
        const searchChip = wrapper.find('[data-testid="active-filter-chip-search"]');
        expect(searchChip.exists()).toBe(true);

        // Quitar chip de búsqueda limpia el término y vuelve a mostrar el destacado
        await searchChip.trigger('click');
        expect(mockCatalogState.limpiarBusqueda).toHaveBeenCalled();
        expect(wrapper.find('[data-testid="featured-product-section"]').exists()).toBe(true);

        // Cambiar orden a precio_asc oculta el destacado, muestra chip removible y permite restablecer
        await wrapper.find('[data-testid="catalog-sort-trigger"]').trigger('click');
        await wrapper.find('[data-testid="catalog-sort-option-precio_asc"]').trigger('click');
        expect(wrapper.find('[data-testid="featured-product-section"]').exists()).toBe(false);
        const sortChip = wrapper.find('[data-testid="active-filter-chip-sort"]');
        expect(sortChip.exists()).toBe(true);
        expect(sortChip.text()).toContain('Menor a mayor precio');
        await sortChip.trigger('click');
        expect(mockCatalogState.seleccionarOrden).toHaveBeenLastCalledWith('aleatorio');

        // Botón móvil de filtros abre MobileFilterSheet ("Filtros") y permite cerrarlo
        expect(wrapper.find('[data-testid="mobile-filter-sheet"]').exists()).toBe(false);
        await wrapper.find('[data-testid="mobile-open-filters-button"]').trigger('click');
        await vi.waitFor(() => {
            expect(wrapper.find('[data-testid="mobile-filter-sheet"]').exists()).toBe(true);
        });
        expect(wrapper.find('#mobile-filter-sheet-title').text()).toBe('Filtros');
        await wrapper.find('[data-testid="mobile-filter-sheet-apply"]').trigger('click');
        expect(wrapper.find('[data-testid="mobile-filter-sheet"]').exists()).toBe(false);
    });
});
