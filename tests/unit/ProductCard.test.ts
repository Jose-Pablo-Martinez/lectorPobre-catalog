/**
 * @file ProductCard.test.ts
 * @description Pruebas unitarias de `ProductCard.vue` (renderizado, placeholder 1:1, stock y lista de pedido).
 * @satisfies UT-VUE-04, UT-VUE-05, RF-01, RF-03, RF-14, RF-17
 */

import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it } from 'vitest';
import ProductCard from '~/components/ProductCard.vue';
import { useCart } from '~/composables/useCart';
import type { Producto } from '~/types/sanity';

const BASE_PRODUCTO: Producto = {
    _id: 'prod-card-1',
    _type: 'producto',
    _createdAt: '2026-01-01T00:00:00Z',
    _updatedAt: '2026-01-01T00:00:00Z',
    _rev: '1',
    nombre: 'Llavero Totoro Esmaltado',
    slug: { _type: 'slug', current: 'llavero-totoro' },
    descripcion: 'Llavero metálico con diseño de Totoro.',
    categoria: { nombre: 'Llaveros', slug: { _type: 'slug', current: 'llaveros' } },
    stock: 8,
    precio: 120,
    activo: true,
    calificacionPromedio: 4.9,
};

describe('UT-VUE-04 & UT-VUE-05: ProductCard.vue', () => {
    beforeEach(() => {
        const { clearCart } = useCart();
        clearCart();
    });

    it('UT-VUE-04: renderiza nombre, categoría, precio, placeholder 1:1 y permite agregar a la lista de pedido', async () => {
        const wrapper = mount(ProductCard, {
            props: {
                producto: BASE_PRODUCTO,
            },
        });

        expect(wrapper.text()).toContain('Llavero Totoro Esmaltado');
        expect(wrapper.text()).toContain('Llaveros');
        expect(wrapper.find('[data-testid="product-price"]').text()).toBe('$120.00 MXN');
        const placeholder = wrapper.find('[data-testid="product-image-placeholder"]');
        expect(placeholder.exists()).toBe(true);
        expect(placeholder.classes()).toContain('text-zinc-600');
        const ratingBadge = wrapper.find('[data-testid="product-rating-badge"]');
        expect(ratingBadge.exists()).toBe(true);
        expect(ratingBadge.attributes('role')).toBeUndefined();
        expect(ratingBadge.find('.sr-only').text()).toBe('Calificación promedio 4.9 de 5');
        expect(wrapper.find('[data-testid="stock-disponible"]').exists()).toBe(false);

        const addBtn = wrapper.find('[data-testid="add-to-order-button"]');
        expect(addBtn.attributes('disabled')).toBeUndefined();
        expect(addBtn.text()).toContain('Agregar al carrito');

        await addBtn.trigger('click');
        expect(wrapper.emitted('agregar')).toBeTruthy();

        const { totalItems } = useCart();
        expect(totalItems.value).toBe(1);
    });

    it('UT-VUE-05: muestra estado Agotado y deshabilita el botón cuando stock es 0', () => {
        const wrapper = mount(ProductCard, {
            props: {
                producto: {
                    ...BASE_PRODUCTO,
                    _id: 'prod-card-agotado',
                    stock: 0,
                },
            },
        });

        expect(wrapper.find('[data-testid="stock-agotado"]').exists()).toBe(true);
        const addBtn = wrapper.find('[data-testid="add-to-order-button"]');
        expect(addBtn.attributes('disabled')).toBeDefined();
        expect(addBtn.text()).toBe('Agotado');
    });

    it('muestra retroalimentación "Stock máximo en carrito" y bloquea cuando ya se alcanzó todo el stock disponible', async () => {
        const wrapper = mount(ProductCard, {
            props: {
                producto: {
                    ...BASE_PRODUCTO,
                    _id: 'prod-card-stock-1',
                    stock: 1,
                },
            },
        });

        const addBtn = wrapper.find('[data-testid="add-to-order-button"]');

        // Primer clic agrega la única unidad disponible
        await addBtn.trigger('click');
        expect(addBtn.text()).toContain('Agregado a mi carrito');

        // Segundo clic ya no puede agregar más, muestra límite y deshabilita el CTA
        await addBtn.trigger('click');
        expect(addBtn.text()).toContain('Stock máximo en carrito');
        expect(addBtn.attributes('disabled')).toBeDefined();

        // Una nueva tarjeta del mismo producto nace deshabilitada con el límite ya reflejado
        const secondCard = mount(ProductCard, {
            props: {
                producto: {
                    ...BASE_PRODUCTO,
                    _id: 'prod-card-stock-1',
                    stock: 1,
                },
            },
        });
        const secondBtn = secondCard.find('[data-testid="add-to-order-button"]');
        expect(secondBtn.text()).toContain('Stock máximo en carrito');
        expect(secondBtn.attributes('disabled')).toBeDefined();
    });

    it('prioriza descarga LCP (loading=eager y fetchpriority=high) solo cuando priority es true', () => {
        const productoConImagen: Producto = {
            ...BASE_PRODUCTO,
            _id: 'prod-card-img',
            imagenPrincipal: {
                _type: 'image',
                asset: {
                    _type: 'reference',
                    _ref: 'image-Tb9Ew8CXIwaY6R1kjMvI0uRR-600x600-jpg',
                },
            },
        };

        const lazyCard = mount(ProductCard, {
            props: { producto: productoConImagen },
        });
        expect(lazyCard.classes()).toContain('transition-transform');
        expect(lazyCard.classes()).not.toContain('transition-all');

        const lazyImg = lazyCard.find('img');
        expect(lazyImg.exists()).toBe(true);
        expect(lazyImg.attributes('loading')).toBe('lazy');
        expect(lazyImg.attributes('fetchpriority')).toBeUndefined();
        expect(lazyImg.attributes('srcset')).toContain('360w');
        expect(lazyImg.attributes('srcset')).toContain('600w');
        expect(lazyImg.attributes('sizes')).toContain('46vw');

        const eagerCard = mount(ProductCard, {
            props: { producto: productoConImagen, priority: true },
        });
        const eagerImg = eagerCard.find('img');
        expect(eagerImg.exists()).toBe(true);
        expect(eagerImg.attributes('loading')).toBe('eager');
        expect(eagerImg.attributes('fetchpriority')).toBe('high');
    });
});
