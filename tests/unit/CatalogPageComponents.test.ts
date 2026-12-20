/**
 * @file CatalogPageComponents.test.ts
 * @description Pruebas unitarias de los componentes extraídos de `pages/index.vue`:
 * `FeaturedProductCard.vue`, `DesktopStickySearchBar.vue`, `CatalogPagination.vue`
 * y `CatalogEmptyState.vue`.
 * @satisfies UT-REF-01, UT-REF-02, UT-REF-03, UT-REF-04, RF-01, RF-04, RF-14, RF-17, RF-18, RF-19, RF-21, RNF-05
 */

import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it } from 'vitest';
import CatalogEmptyState from '~/components/CatalogEmptyState.vue';
import CatalogPagination from '~/components/CatalogPagination.vue';
import DesktopStickySearchBar from '~/components/DesktopStickySearchBar.vue';
import FeaturedProductCard from '~/components/FeaturedProductCard.vue';
import ProductCard from '~/components/ProductCard.vue';
import ProtectedImage from '~/components/ProtectedImage.vue';
import { useCart } from '~/composables/useCart';
import { useVariantQuickSelect } from '~/composables/useVariantQuickSelect';
import type { Producto } from '~/types/sanity';

const VALID_IMAGE = {
    _type: 'image' as const,
    asset: {
        _ref: 'image-Tb9Ew8CXIwaY6R1kjMvI0uRR-800x800-png',
        _type: 'reference' as const,
    },
};

const SECONDARY_IMAGE = {
    _type: 'image' as const,
    asset: {
        _ref: 'image-Xk2Ab1CXIwaY6R1kjMvI0uZZ-800x800-png',
        _type: 'reference' as const,
    },
};

function createSampleProduct(overrides: Partial<Producto> = {}): Producto {
    return {
        _id: 'prod-ref-1',
        _type: 'producto',
        _createdAt: '2026-01-01T00:00:00Z',
        _updatedAt: '2026-01-01T00:00:00Z',
        _rev: '1',
        nombre: 'Llavero Totoro Esmaltado',
        slug: { _type: 'slug', current: 'llavero-totoro-esmaltado' },
        descripcion: 'Llavero metálico con diseño original de taller.',
        categoria: { nombre: 'Llaveros', slug: { _type: 'slug', current: 'llaveros' } },
        imagenPrincipal: VALID_IMAGE,
        stock: 5,
        precio: 120,
        activo: true,
        ...overrides,
    };
}

describe('UT-REF-01..04: Componentes extraídos de pages/index.vue', () => {
    beforeEach(() => {
        useCart().clearCart();
        useVariantQuickSelect().closeQuickSelect({ restoreFocus: false });
    });

    describe('UT-REF-01: FeaturedProductCard.vue', () => {
        it('renderiza producto simple con badge, precio, enlaces SPA, imagen LCP y feedback al carrito', async () => {
            const producto = createSampleProduct({ stock: 1 });
            const wrapper = mount(FeaturedProductCard, {
                props: {
                    producto,
                    motivoRecomendacion: 'Coincide con tus intereses recientes en llaveros.',
                },
            });

            expect(wrapper.find('[data-testid="featured-product-badge"]').text()).toContain(
                'Me lo dijo un periquito...'
            );
            expect(wrapper.text()).toContain('Llaveros');
            expect(wrapper.text()).toContain('Llavero Totoro Esmaltado');
            expect(wrapper.find('[data-testid="featured-product-price"]').text()).toBe(
                '$120.00 MXN'
            );

            const links = wrapper.findAll('a');
            expect(links).toHaveLength(3);
            for (const link of links) {
                expect(link.attributes('href')).toBe('/product/llavero-totoro-esmaltado');
            }
            expect(wrapper.find('[data-testid="featured-detail-link"]').exists()).toBe(true);

            const protectedImg = wrapper.findComponent(ProtectedImage);
            expect(protectedImg.exists()).toBe(true);
            expect(protectedImg.props('loading')).toBe('eager');
            expect(protectedImg.props('fetchpriority')).toBe('high');

            const addBtn = wrapper.find('[data-testid="featured-add-to-order"]');
            expect(addBtn.attributes('disabled')).toBeUndefined();

            await addBtn.trigger('click');
            expect(useCart().totalItems.value).toBe(1);
            expect(addBtn.text()).toContain('Agregado a mi carrito');
            expect(wrapper.find('output[aria-live="polite"]').text()).toBe(
                'Pieza agregada a tu carrito.'
            );

            // Al exceder el stock mientras el feedback temporal sigue activo, dispara triggerStockLimit
            await addBtn.trigger('click');
            expect(useCart().totalItems.value).toBe(1);
            expect(addBtn.text()).toContain('Stock máximo en carrito');
            expect(wrapper.find('output[aria-live="polite"]').text()).toBe(
                'Stock máximo alcanzado en tu carrito.'
            );
        });

        it('muestra botón deshabilitado cuando el carrito ya contiene el stock máximo previo al montaje', () => {
            const producto = createSampleProduct({ _id: 'prod-preloaded', stock: 1 });
            useCart().addItem(producto, 1);

            const wrapper = mount(FeaturedProductCard, {
                props: {
                    producto,
                    motivoRecomendacion: 'Recomendado por popularidad.',
                },
            });

            const addBtn = wrapper.find('[data-testid="featured-add-to-order"]');
            expect(addBtn.attributes('disabled')).toBeDefined();
            expect(addBtn.text()).toContain('Stock máximo en carrito');
        });

        it('muestra placeholder cuando falta imagen o ocurre @error y reinicia estado al cambiar producto._id', async () => {
            const sinImagen = createSampleProduct({
                _id: 'prod-no-img',
                imagenPrincipal: undefined,
            });
            const wrapperSinImg = mount(FeaturedProductCard, {
                props: {
                    producto: sinImagen,
                    motivoRecomendacion: 'Motivo inicial.',
                },
            });

            expect(
                wrapperSinImg.find('[data-testid="featured-product-placeholder"]').exists()
            ).toBe(true);

            const conImagen = createSampleProduct({ _id: 'prod-with-img-1' });
            const wrapper = mount(FeaturedProductCard, {
                props: {
                    producto: conImagen,
                    motivoRecomendacion: 'Motivo inicial.',
                },
            });

            await wrapper.find('[data-testid="featured-reason-trigger"]').trigger('click');
            expect(wrapper.find('[data-testid="featured-product-reason"]').exists()).toBe(true);

            await wrapper.findComponent(ProtectedImage).vm.$emit('error');
            expect(wrapper.find('[data-testid="featured-product-placeholder"]').exists()).toBe(
                true
            );

            await wrapper.setProps({
                producto: createSampleProduct({ _id: 'prod-with-img-2' }),
                motivoRecomendacion: 'Nuevo motivo.',
            });

            expect(wrapper.find('[data-testid="featured-product-placeholder"]').exists()).toBe(
                false
            );
            expect(wrapper.findComponent(ProtectedImage).exists()).toBe(true);
            expect(wrapper.find('[data-testid="featured-product-reason"]').exists()).toBe(false);
        });

        it('muestra precio "Desde" y abre useVariantQuickSelect() en productos con variantes activas', async () => {
            const productoVariantes = createSampleProduct({
                _id: 'prod-variants-1',
                precio: undefined,
                stock: undefined,
                variantes: [
                    {
                        _key: 'v-a',
                        sku: 'SKU-TOT-AZUL',
                        nombre: 'Azul',
                        precio: 150,
                        stock: 4,
                        activo: true,
                        imagen: VALID_IMAGE,
                    },
                    {
                        _key: 'v-b',
                        sku: 'SKU-TOT-DORADO',
                        nombre: 'Dorado',
                        precio: 185,
                        stock: 2,
                        activo: true,
                        imagen: SECONDARY_IMAGE,
                    },
                ],
            });

            const wrapper = mount(FeaturedProductCard, {
                props: {
                    producto: productoVariantes,
                    motivoRecomendacion: 'Tiene variantes activas.',
                },
            });

            expect(wrapper.find('[data-testid="featured-product-price"]').text()).toBe(
                'Desde $150.00 MXN'
            );
            expect(wrapper.find('[data-testid="featured-options-count"]').text()).toContain(
                '2 opciones'
            );

            const addBtn = wrapper.find('[data-testid="featured-add-to-order"]');
            expect(addBtn.text()).toContain('Elegir opción');

            await addBtn.trigger('click');
            const quickSelect = useVariantQuickSelect();
            expect(quickSelect.isOpen.value).toBe(true);
            expect(quickSelect.activeProduct.value?._id).toBe('prod-variants-1');
            expect(useCart().totalItems.value).toBe(0);
        });

        it('deshabilita botón y muestra "Agotado" cuando el stock total es 0', async () => {
            const agotado = createSampleProduct({ _id: 'prod-agotado', stock: 0 });
            const wrapper = mount(FeaturedProductCard, {
                props: {
                    producto: agotado,
                    motivoRecomendacion: 'Pieza agotada.',
                },
            });

            const addBtn = wrapper.find('[data-testid="featured-add-to-order"]');
            expect(addBtn.attributes('disabled')).toBeDefined();
            expect(addBtn.text()).toBe('Agotado');

            await addBtn.trigger('click');
            expect(useCart().totalItems.value).toBe(0);
            expect(useVariantQuickSelect().isOpen.value).toBe(false);
        });

        it('abre y cierra el tooltip de explicabilidad con hover, focus, click y Escape', async () => {
            const producto = createSampleProduct();
            const motivo = 'Comparte etiquetas clave con tu búsqueda actual.';
            const wrapper = mount(FeaturedProductCard, {
                props: {
                    producto,
                    motivoRecomendacion: motivo,
                },
            });

            const trigger = wrapper.find('[data-testid="featured-reason-trigger"]');
            expect(trigger.attributes('aria-expanded')).toBe('false');
            expect(wrapper.find('[data-testid="featured-product-reason"]').exists()).toBe(false);

            await trigger.trigger('mouseenter');
            expect(trigger.attributes('aria-expanded')).toBe('true');
            expect(wrapper.find('[data-testid="featured-product-reason"]').text()).toContain(motivo);

            await trigger.trigger('mouseleave');
            expect(wrapper.find('[data-testid="featured-product-reason"]').exists()).toBe(false);

            await trigger.trigger('focus');
            expect(wrapper.find('[data-testid="featured-product-reason"]').exists()).toBe(true);

            await trigger.trigger('blur');
            expect(wrapper.find('[data-testid="featured-product-reason"]').exists()).toBe(false);

            await trigger.trigger('click');
            expect(wrapper.find('[data-testid="featured-product-reason"]').exists()).toBe(true);

            await trigger.trigger('keydown.escape');
            expect(wrapper.find('[data-testid="featured-product-reason"]').exists()).toBe(false);
        });
    });

    describe('UT-REF-02: DesktopStickySearchBar.vue', () => {
        it('permanece oculta cuando visible=false y muestra estado inicial sin filtros ni chips', () => {
            const wrapper = mount(DesktopStickySearchBar, {
                props: {
                    visible: false,
                    searchQuery: '',
                    activeFilterCount: 0,
                    hasActiveChips: false,
                },
            });

            expect(wrapper.find('[data-testid="desktop-smart-sticky-bar"]').exists()).toBe(false);

            const visibleWrapper = mount(DesktopStickySearchBar, {
                props: {
                    visible: true,
                    searchQuery: '',
                    activeFilterCount: 0,
                    hasActiveChips: false,
                },
            });

            expect(
                visibleWrapper.find('[data-testid="desktop-smart-sticky-bar"]').exists()
            ).toBe(true);
            const stickyBar = visibleWrapper.find('[data-testid="desktop-smart-sticky-bar"]');
            expect(stickyBar.classes()).toContain('hidden');
            expect(stickyBar.classes()).toContain('desktop:block');
            expect(stickyBar.classes()).toContain('top-[var(--lp-desktop-sticky-top,9.25rem)]');
            const shortcutHint = stickyBar.find('kbd');
            expect(shortcutHint.classes()).toContain('hidden');
            expect(shortcutHint.classes()).toContain('desktop-keyboard:inline-flex');
            expect(
                visibleWrapper.find('[data-testid="desktop-sticky-search-trigger"]').text()
            ).toContain('Buscar llaveros, pines, stickers...');
            expect(
                visibleWrapper.find('[data-testid="desktop-sticky-filters-trigger"]').text()
            ).toBe('Filtros');
            expect(visibleWrapper.find('[data-testid="desktop-sticky-reset"]').exists()).toBe(
                false
            );
        });

        it('muestra búsqueda activa, contador de filtros, botón restablecer y emite los eventos esperados', async () => {
            const wrapper = mount(DesktopStickySearchBar, {
                props: {
                    visible: true,
                    searchQuery: 'totoro',
                    activeFilterCount: 3,
                    hasActiveChips: true,
                },
            });

            const searchTrigger = wrapper.find('[data-testid="desktop-sticky-search-trigger"]');
            const filtersTrigger = wrapper.find('[data-testid="desktop-sticky-filters-trigger"]');
            const resetBtn = wrapper.find('[data-testid="desktop-sticky-reset"]');

            expect(searchTrigger.text()).toContain('Buscando: "totoro"');
            expect(filtersTrigger.text()).toBe('Filtros (3)');
            expect(resetBtn.exists()).toBe(true);

            await searchTrigger.trigger('click');
            await filtersTrigger.trigger('click');
            await resetBtn.trigger('click');

            expect(wrapper.emitted('focusSearch')).toHaveLength(1);
            expect(wrapper.emitted('openFilters')).toHaveLength(1);
            expect(wrapper.emitted('resetAll')).toHaveLength(1);
        });
    });

    describe('UT-REF-03: CatalogPagination.vue', () => {
        it('no se renderiza cuando totalPages <= 1', () => {
            const wrapper = mount(CatalogPagination, {
                props: {
                    currentPage: 1,
                    totalPages: 1,
                },
            });

            expect(wrapper.find('[data-testid="catalog-pagination"]').exists()).toBe(false);
        });

        it('controla límites de primera y última página y emite update:currentPage con objetivos >= 44px', async () => {
            const wrapper = mount(CatalogPagination, {
                props: {
                    currentPage: 1,
                    totalPages: 4,
                },
            });

            const nav = wrapper.find('[data-testid="catalog-pagination"]');
            expect(nav.exists()).toBe(true);
            expect(nav.text()).toContain('Página 1 de 4');

            const prevBtn = wrapper.find('button[aria-label="Página anterior"]');
            const nextBtn = wrapper.find('button[aria-label="Página siguiente"]');

            expect(prevBtn.attributes('disabled')).toBeDefined();
            expect(nextBtn.attributes('disabled')).toBeUndefined();
            expect(nextBtn.classes()).toContain('min-h-[44px]');

            await nextBtn.trigger('click');
            expect(wrapper.emitted('update:currentPage')?.[0]).toEqual([2]);

            await wrapper.setProps({ currentPage: 4 });
            expect(nextBtn.attributes('disabled')).toBeDefined();
            expect(prevBtn.attributes('disabled')).toBeUndefined();

            await prevBtn.trigger('click');
            expect(wrapper.emitted('update:currentPage')?.[1]).toEqual([3]);
        });
    });

    describe('UT-REF-04: CatalogEmptyState.vue', () => {
        it('oculta botón de subcategorías y sugerencias cuando hay <= 1 subcategoría y lista vacía', () => {
            const wrapper = mount(CatalogEmptyState, {
                props: {
                    suggestedProducts: [],
                    selectedSubcategoriesCount: 1,
                },
            });

            expect(wrapper.find('[data-testid="empty-search-state"]').exists()).toBe(true);
            expect(wrapper.find('[data-testid="empty-clear-subcategories"]').exists()).toBe(false);
            expect(wrapper.find('[data-testid="empty-state-suggestions"]').exists()).toBe(false);
        });

        it('muestra acción para limpiar múltiples subcategorías y renderiza tarjetas ProductCard sugeridas', async () => {
            const suggestions = [
                createSampleProduct({ _id: 'sug-1', nombre: 'Pin Periquito' }),
                createSampleProduct({
                    _id: 'sug-2',
                    nombre: 'Sticker Lectura',
                    slug: { _type: 'slug', current: 'sticker-lectura' },
                }),
            ];

            const wrapper = mount(CatalogEmptyState, {
                props: {
                    suggestedProducts: suggestions,
                    selectedSubcategoriesCount: 2,
                    umbralStockBajo: 4,
                },
            });

            const clearBtn = wrapper.find('[data-testid="empty-clear-subcategories"]');
            expect(clearBtn.exists()).toBe(true);
            await clearBtn.trigger('click');
            expect(wrapper.emitted('clearSubcategories')).toHaveLength(1);

            const grid = wrapper.find('[data-testid="empty-state-suggestions"]');
            expect(grid.exists()).toBe(true);
            const cards = wrapper.findAllComponents(ProductCard);
            expect(cards).toHaveLength(2);
            expect(cards[0]?.props('umbralStockBajo')).toBe(4);
        });
    });
});
