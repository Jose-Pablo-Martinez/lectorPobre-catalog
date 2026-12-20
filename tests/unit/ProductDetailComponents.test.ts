/**
 * @file ProductDetailComponents.test.ts
 * @description Pruebas unitarias de `composables/catalog/productRatingState.ts` y de los
 * componentes extraídos de `pages/product/[slug].vue`: `ProductGallery.vue`,
 * `ProductSecondaryInfo.vue` y `ProductMobileStickyBar.vue`.
 * @satisfies UT-REF-05, UT-REF-06, UT-REF-07, UT-REF-08, RF-02, RF-06, RF-12, RF-14, RF-23, RNF-02, RNF-05
 */

import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import ProductGallery from '~/components/ProductGallery.vue';
import ProductMobileStickyBar from '~/components/ProductMobileStickyBar.vue';
import ProductSecondaryInfo from '~/components/ProductSecondaryInfo.vue';
import ProtectedImage from '~/components/ProtectedImage.vue';
import { applyOptimisticRatingUpdate } from '~/composables/catalog/productRatingState';
import type { Producto, SanityImage } from '~/types/sanity';

function makeSanityImage(ref: string): SanityImage {
    return {
        _type: 'image',
        asset: {
            _ref: ref,
            _type: 'reference',
        },
    };
}

const IMG_ID_1 = 'Tb9Ew8CXIwaY6R1kjMvI0uRR';
const IMG_ID_2 = 'Ab2Cd3EFGhiJ4K5lmNoP6qRS';
const IMG_ID_3 = 'Xy9Za8BCDefG7H6ijKlM5nOP';
const IMG_REF_1 = `image-${IMG_ID_1}-800x800-png`;
const IMG_REF_2 = `image-${IMG_ID_2}-800x800-png`;
const IMG_REF_3 = `image-${IMG_ID_3}-800x800-png`;

function createBaseProduct(overrides: Partial<Producto> = {}): Producto {
    return {
        _id: 'prod-detail-ref-1',
        _type: 'producto',
        _createdAt: '2026-01-01T00:00:00Z',
        _updatedAt: '2026-01-01T00:00:00Z',
        _rev: '1',
        nombre: 'Llavero Totoro',
        slug: { _type: 'slug', current: 'llavero-totoro' },
        descripcion: 'Pieza artesanal de estudio.',
        categoria: { nombre: 'Llaveros', slug: { _type: 'slug', current: 'llaveros' } },
        stock: 5,
        precio: 150,
        activo: true,
        ...overrides,
    };
}

describe('UT-REF-05..08: Módulo de calificación y componentes extraídos de pages/product/[slug].vue', () => {
    describe('UT-REF-05: applyOptimisticRatingUpdate (productRatingState.ts)', () => {
        it('calcula alta nueva desde 0 con evento numérico sin mutar el producto original', () => {
            const original = createBaseProduct({
                ratingCount: 0,
                calificacionPromedio: null,
            });
            const snapshot = { ...original };

            const result = applyOptimisticRatingUpdate(original, 5);

            expect(result.nuevoValor).toBe(5);
            expect(result.productoActualizado.ratingCount).toBe(1);
            expect(result.productoActualizado.calificacionPromedio).toBe(5);
            expect(result.productoActualizado.rating5Count).toBe(1);
            expect(result.productoActualizado.rating1Count).toBe(0);
            expect(original).toEqual(snapshot);
        });

        it('suma alta nueva con payload completo usando el desglose consistente existente', () => {
            const producto = createBaseProduct({
                ratingCount: 2,
                calificacionPromedio: 4,
                rating5Count: 1,
                rating3Count: 1,
            });

            const result = applyOptimisticRatingUpdate(producto, {
                nuevoValor: 4,
                valorPrevio: null,
                eraModificacion: false,
            });

            expect(result.nuevoValor).toBe(4);
            expect(result.productoActualizado.ratingCount).toBe(3);
            expect(result.productoActualizado.calificacionPromedio).toBe(4);
            expect(result.productoActualizado.rating5Count).toBe(1);
            expect(result.productoActualizado.rating4Count).toBe(1);
            expect(result.productoActualizado.rating3Count).toBe(1);
        });

        it('usa promedioActual * count como respaldo cuando el desglose no coincide con ratingCount', () => {
            const producto = createBaseProduct({
                ratingCount: 4,
                calificacionPromedio: 4.5,
            });

            const result = applyOptimisticRatingUpdate(producto, 2);

            // Suma previa = 4.5 * 4 = 18; nueva suma = 20; 20 / 5 = 4
            expect(result.productoActualizado.ratingCount).toBe(5);
            expect(result.productoActualizado.calificacionPromedio).toBe(4);
            expect(result.productoActualizado.rating2Count).toBe(1);
        });

        it('recalcula modificación de calificación manteniendo ratingCount y ajustando estrella previa y nueva', () => {
            const producto = createBaseProduct({
                ratingCount: 2,
                calificacionPromedio: 4,
                rating3Count: 1,
                rating5Count: 1,
            });

            const result = applyOptimisticRatingUpdate(producto, {
                nuevoValor: 5,
                valorPrevio: 3,
                eraModificacion: true,
            });

            expect(result.productoActualizado.ratingCount).toBe(2);
            expect(result.productoActualizado.calificacionPromedio).toBe(5);
            expect(result.productoActualizado.rating3Count).toBe(0);
            expect(result.productoActualizado.rating5Count).toBe(2);
        });

        it('normaliza modificación de borde cuando ratingCount es 0 evitando contadores negativos', () => {
            const producto = createBaseProduct({
                ratingCount: 0,
                calificacionPromedio: null,
            });

            const result = applyOptimisticRatingUpdate(producto, {
                nuevoValor: 4,
                valorPrevio: 2,
                eraModificacion: true,
            });

            expect(result.productoActualizado.ratingCount).toBe(1);
            expect(result.productoActualizado.calificacionPromedio).toBe(4);
            expect(result.productoActualizado.rating2Count).toBe(0);
            expect(result.productoActualizado.rating4Count).toBe(1);
        });
    });

    describe('UT-REF-06: ProductGallery.vue', () => {
        it('renderiza imagen principal LCP, miniaturas >= 44px, preserva índice si no cambia ref visual y reinicia al cambiar activeImageRef o productId', async () => {
            const images = [
                makeSanityImage(IMG_REF_1),
                makeSanityImage(IMG_REF_2),
                makeSanityImage(IMG_REF_3),
            ];

            const wrapper = mount(ProductGallery, {
                props: {
                    productId: 'prod-1',
                    productName: 'Llavero Totoro',
                    activeVariantName: 'Azul',
                    images,
                    activeImageRef: IMG_REF_1,
                },
            });

            const mainImg = wrapper.find('[data-testid="detail-main-image"]');
            expect(mainImg.exists()).toBe(true);
            expect(wrapper.find('.desktop\\:col-span-6').exists()).toBe(true);
            expect(mainImg.attributes('width')).toBe('800');
            expect(mainImg.attributes('height')).toBe('800');
            expect(mainImg.attributes('loading')).toBe('eager');
            expect(mainImg.attributes('fetchpriority')).toBe('high');
            expect(mainImg.attributes('alt')).toBe('Llavero Totoro (Azul)');
            expect(mainImg.attributes('src')).toContain(IMG_ID_1);
            expect(mainImg.attributes('srcset')).toContain('w=540');
            expect(mainImg.attributes('srcset')).toContain('w=800');
            expect(mainImg.attributes('sizes')).toContain('92vw');

            const thumbnails = wrapper.find('[data-testid="detail-thumbnails"]');
            expect(thumbnails.exists()).toBe(true);
            const thumbButtons = thumbnails.findAll('button');
            expect(thumbButtons).toHaveLength(3);
            expect(thumbButtons[0]?.classes()).toContain('min-h-[44px]');

            // Seleccionar miniatura 2
            await thumbButtons[1]!.trigger('click');
            expect(wrapper.find('[data-testid="detail-main-image"]').attributes('src')).toContain(
                IMG_ID_2
            );

            // Cambiar nombre de variante sin cambiar activeImageRef ni productId preserva el índice 1
            await wrapper.setProps({ activeVariantName: 'Rojo' });
            expect(wrapper.find('[data-testid="detail-main-image"]').attributes('alt')).toBe(
                'Llavero Totoro (Rojo)'
            );
            expect(wrapper.find('[data-testid="detail-main-image"]').attributes('src')).toContain(
                IMG_ID_2
            );

            // Cambiar activeImageRef reinicia la galería al índice 0
            await wrapper.setProps({
                activeImageRef: IMG_REF_3,
                activeVariantName: null,
            });
            expect(wrapper.find('[data-testid="detail-main-image"]').attributes('alt')).toBe(
                'Llavero Totoro'
            );
            expect(wrapper.find('[data-testid="detail-main-image"]').attributes('src')).toContain(
                IMG_ID_1
            );

            // Cambiar productId también reinicia tras seleccionar otra miniatura
            await thumbButtons[2]!.trigger('click');
            expect(wrapper.find('[data-testid="detail-main-image"]').attributes('src')).toContain(
                IMG_ID_3
            );
            await wrapper.setProps({ productId: 'prod-2' });
            expect(wrapper.find('[data-testid="detail-main-image"]').attributes('src')).toContain(
                IMG_ID_1
            );
        });

        it('muestra placeholder cuando images está vacío o al emitir @error y se recupera al elegir miniatura', async () => {
            const emptyWrapper = mount(ProductGallery, {
                props: {
                    productId: 'prod-empty',
                    productName: 'Llavero Sin Foto',
                    images: [],
                },
            });

            expect(emptyWrapper.find('[data-testid="detail-image-placeholder"]').exists()).toBe(
                true
            );
            expect(emptyWrapper.find('[data-testid="detail-thumbnails"]').exists()).toBe(false);

            const wrapper = mount(ProductGallery, {
                props: {
                    productId: 'prod-err',
                    productName: 'Llavero Con Fallback',
                    images: [makeSanityImage(IMG_REF_1), makeSanityImage(IMG_REF_2)],
                    activeImageRef: IMG_REF_1,
                },
            });

            const mainProtected = wrapper.findComponent(ProtectedImage);
            await mainProtected.vm.$emit('error');
            expect(wrapper.find('[data-testid="detail-image-placeholder"]').exists()).toBe(true);

            const thumbButtons = wrapper.findAll('[data-testid="detail-thumbnails"] button');
            await thumbButtons[1]!.trigger('click');
            expect(wrapper.find('[data-testid="detail-image-placeholder"]').exists()).toBe(false);
            expect(wrapper.find('[data-testid="detail-main-image"]').attributes('src')).toContain(
                IMG_ID_2
            );
        });
    });

    describe('UT-REF-07: ProductSecondaryInfo.vue', () => {
        it('no se renderiza sin descripción ni etiquetas', () => {
            const wrapper = mount(ProductSecondaryInfo, {
                props: {
                    description: '',
                    tags: [],
                },
            });

            expect(wrapper.find('[data-testid="detail-secondary-info"]').exists()).toBe(false);
        });

        it('colapsa etiquetas > 6, expande al hacer clic y reinicia estado al cambiar props', async () => {
            const tags = ['arte', 'llavero', 'totoro', 'ghibli', 'resina', 'regalo', 'mini', 'cute'];
            const wrapper = mount(ProductSecondaryInfo, {
                props: {
                    description: 'Pieza hecha a mano en tiraje limitado.',
                    tags,
                },
            });

            expect(wrapper.find('[data-testid="detail-description"]').text()).toBe(
                'Pieza hecha a mano en tiraje limitado.'
            );
            expect(wrapper.findAll('[data-testid="detail-tag-chip"]')).toHaveLength(6);

            const toggleBtn = wrapper.find('[data-testid="detail-tags-toggle"]');
            expect(toggleBtn.exists()).toBe(true);
            expect(toggleBtn.classes()).toContain('min-h-[44px]');
            expect(toggleBtn.attributes('aria-expanded')).toBe('false');
            expect(toggleBtn.text()).toBe('+2 etiquetas más');

            await toggleBtn.trigger('click');
            expect(wrapper.findAll('[data-testid="detail-tag-chip"]')).toHaveLength(8);
            expect(toggleBtn.attributes('aria-expanded')).toBe('true');
            expect(toggleBtn.text()).toBe('Ver menos');

            await wrapper.setProps({
                description: 'Nueva descripción de producto.',
                tags: [...tags, 'nuevo'],
            });
            expect(wrapper.findAll('[data-testid="detail-tag-chip"]')).toHaveLength(6);
            expect(toggleBtn.attributes('aria-expanded')).toBe('false');
            expect(toggleBtn.text()).toBe('+3 etiquetas más');
        });
    });

    describe('UT-REF-08: ProductMobileStickyBar.vue', () => {
        it('permanece oculta cuando visible=false y al activarse muestra resumen táctil y emite add', async () => {
            const wrapper = mount(ProductMobileStickyBar, {
                props: {
                    visible: false,
                    label: 'Llavero Totoro — Azul',
                    priceFormatted: '$150.00 MXN',
                },
            });

            expect(wrapper.find('[data-testid="mobile-sticky-cta"]').exists()).toBe(false);

            await wrapper.setProps({ visible: true });

            const bar = wrapper.find('[data-testid="mobile-sticky-cta"]');
            expect(bar.exists()).toBe(true);
            expect(bar.classes()).toContain('desktop:hidden');
            expect(bar.classes()).toContain('short:pt-1.5');
            expect(bar.text()).toContain('Llavero Totoro — Azul');
            expect(bar.text()).toContain('$150.00 MXN');

            const addBtn = wrapper.find('[data-testid="mobile-sticky-add-button"]');
            expect(addBtn.classes()).toContain('min-h-[44px]');

            await addBtn.trigger('click');
            expect(wrapper.emitted('add')).toHaveLength(1);
        });
    });
});
