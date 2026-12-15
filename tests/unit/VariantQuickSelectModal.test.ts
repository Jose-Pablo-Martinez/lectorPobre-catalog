/**
 * @file VariantQuickSelectModal.test.ts
 * @description Pruebas de integración para `ProductCard.vue` con variantes y el modal
 * rápido global único `VariantQuickSelectModal.vue` (focus trap, Escape, retorno de foco,
 * stock en vivo, stepper, alta al carrito y limpieza al desmontar).
 * @satisfies IT-VAR-01, RF-01, RF-02, RF-03, RF-14, RNF-05
 */

import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import CartDrawer from '~/components/CartDrawer.vue';
import ProductCard from '~/components/ProductCard.vue';
import VariantQuickSelectModal from '~/components/VariantQuickSelectModal.vue';
import {
    getActiveBodyScrollLocks,
    resetBodyScrollLocks,
} from '~/composables/ui/bodyScrollLock';
import { useCart } from '~/composables/useCart';
import { useVariantQuickSelect } from '~/composables/useVariantQuickSelect';
import type { Producto } from '~/types/sanity';

const PRODUCTO_CON_VARIANTES: Producto = {
    _id: 'prod-card-var',
    _type: 'producto',
    _createdAt: '2026-01-01T00:00:00Z',
    _updatedAt: '2026-01-01T00:00:00Z',
    _rev: '1',
    nombre: 'Sticker de Psycho Clown',
    slug: { _type: 'slug', current: 'sticker-de-psycho-clown' },
    categoria: { nombre: 'Stickers', slug: { _type: 'slug', current: 'stickers' } },
    stock: 0,
    activo: true,
    variantes: [
        {
            _key: 'chico-normal',
            sku: 'STK-PSY-CN',
            nombre: 'Chico · Normal',
            precio: 10,
            stock: 0,
            activo: true,
            atributos: [
                { nombre: 'Tamaño', valor: 'Chico' },
                { nombre: 'Acabado', valor: 'Normal' },
            ],
        },
        {
            _key: 'chico-holo',
            sku: 'STK-PSY-CH',
            nombre: 'Chico · Holográfico',
            precio: 15,
            stock: 4,
            activo: true,
            atributos: [
                { nombre: 'Tamaño', valor: 'Chico' },
                { nombre: 'Acabado', valor: 'Holográfico' },
            ],
        },
        {
            _key: 'grande-normal',
            sku: 'STK-PSY-GN',
            nombre: 'Grande · Normal',
            precio: 20,
            stock: 2,
            activo: true,
            atributos: [
                { nombre: 'Tamaño', valor: 'Grande' },
                { nombre: 'Acabado', valor: 'Normal' },
            ],
        },
        {
            _key: 'grande-holo',
            sku: 'STK-PSY-GH',
            nombre: 'Grande · Holográfico',
            precio: 25,
            stock: 3,
            activo: true,
            atributos: [
                { nombre: 'Tamaño', valor: 'Grande' },
                { nombre: 'Acabado', valor: 'Holográfico' },
            ],
        },
    ],
};

describe('IT-VAR-01: ProductCard con variantes y VariantQuickSelectModal global', () => {
    beforeEach(() => {
        const { clearCart, closeCart } = useCart();
        const { closeQuickSelect } = useVariantQuickSelect();
        clearCart();
        closeCart();
        closeQuickSelect({ restoreFocus: false });
        resetBodyScrollLocks();
    });

    afterEach(() => {
        resetBodyScrollLocks();
    });

    it('ProductCard muestra "Desde $X", "4 opciones", "Elegir opción" y abre el modal global sin badge agotado si hay stock en variantes', async () => {
        const cardWrapper = mount(ProductCard, {
            props: { producto: PRODUCTO_CON_VARIANTES },
            attachTo: document.body,
        });
        const modalWrapper = mount(VariantQuickSelectModal, {
            attachTo: document.body,
        });

        expect(cardWrapper.find('[data-testid="product-price"]').text()).toBe(
            'Desde $15.00 MXN'
        );
        expect(cardWrapper.find('[data-testid="product-options-count"]').text()).toContain(
            '4 opciones'
        );
        expect(cardWrapper.find('[data-testid="stock-agotado"]').exists()).toBe(false);

        const ctaBtn = cardWrapper.find('[data-testid="add-to-order-button"]');
        expect(ctaBtn.text()).toContain('Elegir opción');
        expect(ctaBtn.attributes('disabled')).toBeUndefined();

        // Al pulsar "Elegir opción", abre el modal global con foco interno y permite agregar al carrito
        (ctaBtn.element as HTMLElement).focus();
        await ctaBtn.trigger('click');
        await flushPromises();

        const modal = modalWrapper.find('[data-testid="variant-quick-select-modal"]');
        expect(modal.exists()).toBe(true);
        expect(modalWrapper.find('[data-testid="quick-select-price"]').text()).toBe(
            '$15.00 MXN'
        );
        expect(
            modalWrapper.find('[data-testid="quick-select-detail-link"]').attributes('href')
        ).toBe('/product/sticker-de-psycho-clown?variante=chico-holo');

        // Focus trap: Tab desde el último elemento enfocable vuelve al primero; Shift+Tab desde el primero va al último
        const panel = modalWrapper.find('[data-testid="quick-select-panel"]');
        const focusables = panel.element.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled])'
        );
        const firstEl = focusables[0]!;
        const lastEl = focusables[focusables.length - 1]!;
        expect(panel.element.contains(document.activeElement)).toBe(true);

        firstEl.focus();
        window.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, cancelable: true })
        );
        expect(document.activeElement).toBe(lastEl);

        lastEl.focus();
        window.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Tab', shiftKey: false, cancelable: true })
        );
        expect(document.activeElement).toBe(firstEl);

        // Escape cierra el modal y restaura el foco al botón "Elegir opción" original
        window.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })
        );
        await flushPromises();
        expect(
            modalWrapper.find('[data-testid="variant-quick-select-modal"]').exists()
        ).toBe(false);
        expect(document.activeElement).toBe(ctaBtn.element);

        // Reabrir, cambiar a Grande · Holográfico ($25), subir cantidad a 2 y agregar al carrito
        await ctaBtn.trigger('click');
        await flushPromises();

        await modalWrapper.find('[data-testid="variant-option-0-1"]').trigger('click');
        expect(modalWrapper.find('[data-testid="quick-select-price"]').text()).toBe(
            '$25.00 MXN'
        );
        await modalWrapper.find('[data-testid="quick-select-increase-qty"]').trigger('click');
        await modalWrapper.find('[data-testid="quick-select-increase-qty"]').trigger('click');
        expect(modalWrapper.find('[data-testid="quick-select-qty-value"]').text()).toBe('3');
        await modalWrapper.find('[data-testid="quick-select-decrease-qty"]').trigger('click');
        expect(modalWrapper.find('[data-testid="quick-select-qty-value"]').text()).toBe('2');

        await modalWrapper.find('[data-testid="quick-select-add"]').trigger('click');
        await flushPromises();

        const { items, isOpen: isCartOpen } = useCart();
        expect(items.value).toHaveLength(1);
        expect(items.value[0]?.cartLineId).toBe('prod-card-var::grande-holo');
        expect(items.value[0]?.cantidad).toBe(2);
        expect(isCartOpen.value).toBe(true);
        expect(
            modalWrapper.find('[data-testid="variant-quick-select-modal"]').exists()
        ).toBe(false);

        cardWrapper.unmount();
        modalWrapper.unmount();
    });

    it('ProductCard marca Agotado cuando todas las variantes activas tienen stock 0', () => {
        const todoAgotado: Producto = {
            ...PRODUCTO_CON_VARIANTES,
            _id: 'prod-card-var-out',
            variantes: PRODUCTO_CON_VARIANTES.variantes!.map((v) => ({
                ...v,
                stock: 0,
            })),
        };

        const wrapper = mount(ProductCard, {
            props: { producto: todoAgotado },
        });

        expect(wrapper.find('[data-testid="stock-agotado"]').exists()).toBe(true);
        const btn = wrapper.find('[data-testid="add-to-order-button"]');
        expect(btn.attributes('disabled')).toBeDefined();
        expect(btn.text()).toBe('Agotado');
        wrapper.unmount();
    });

    it('VariantQuickSelectModal limita stepper al stock restante en carrito, bloquea al máximo y cierra al pulsar backdrop o enlace', async () => {
        const { addItem, clearCart } = useCart();
        const { openQuickSelect, closeQuickSelect } = useVariantQuickSelect();

        // Escenario parcial: chico-holo tiene stock 4 y ya hay 2 en carrito -> solo deja sumar hasta 2
        addItem(PRODUCTO_CON_VARIANTES, 2, PRODUCTO_CON_VARIANTES.variantes![1]!);

        const modalWrapper = mount(VariantQuickSelectModal, {
            attachTo: document.body,
        });

        openQuickSelect(PRODUCTO_CON_VARIANTES);
        await flushPromises();

        expect(
            modalWrapper.find('[data-testid="quick-select-cart-remaining"]').text()
        ).toContain('Ya tienes 2 en tu carrito (puedes agregar hasta 2 más)');

        await modalWrapper.find('[data-testid="quick-select-increase-qty"]').trigger('click');
        await modalWrapper.find('[data-testid="quick-select-increase-qty"]').trigger('click');
        expect(modalWrapper.find('[data-testid="quick-select-qty-value"]').text()).toBe('2');

        closeQuickSelect({ restoreFocus: false });
        clearCart();

        // Escenario al límite: 4 de 4 en carrito -> deshabilita stepper y botón con alerta
        addItem(PRODUCTO_CON_VARIANTES, 4, PRODUCTO_CON_VARIANTES.variantes![1]!);
        openQuickSelect(PRODUCTO_CON_VARIANTES);
        await flushPromises();

        expect(modalWrapper.find('[data-testid="quick-select-increase-qty"]').exists()).toBe(false);
        expect(
            modalWrapper.find('[data-testid="quick-select-limit-msg"]').exists()
        ).toBe(true);
        const addBtn = modalWrapper.find('[data-testid="quick-select-add"]');
        expect(addBtn.attributes('disabled')).toBeDefined();
        expect(addBtn.text()).toContain('Stock máximo en carrito');

        // Backdrop cierra modal
        await modalWrapper.find('[data-testid="quick-select-backdrop"]').trigger('click');
        expect(
            modalWrapper.find('[data-testid="variant-quick-select-modal"]').exists()
        ).toBe(false);

        // La viñeta superior también permite cerrar el modal en móvil
        openQuickSelect(PRODUCTO_CON_VARIANTES);
        await flushPromises();
        await modalWrapper.find('[data-testid="quick-select-handle"]').trigger('click');
        expect(
            modalWrapper.find('[data-testid="variant-quick-select-modal"]').exists()
        ).toBe(false);

        // Reabrir y pulsar "Ver ficha completa" cierra modal
        openQuickSelect(PRODUCTO_CON_VARIANTES);
        await flushPromises();
        await modalWrapper.find('[data-testid="quick-select-detail-link"]').trigger('click');
        expect(
            modalWrapper.find('[data-testid="variant-quick-select-modal"]').exists()
        ).toBe(false);

        modalWrapper.unmount();
    });

    it('mantiene el bloqueo de scroll sin condiciones de carrera al pasar de VariantQuickSelectModal a CartDrawer', async () => {
        const { openQuickSelect } = useVariantQuickSelect();
        const { isOpen: isCartOpen, closeCart } = useCart();

        const quickSelectWrapper = mount(VariantQuickSelectModal, {
            attachTo: document.body,
        });
        const cartDrawerWrapper = mount(CartDrawer, {
            props: { numeroWhatsApp: '5219991234567' },
            attachTo: document.body,
        });

        try {
            // Al abrir el modal rápido se bloquea el scroll del documento
            openQuickSelect(PRODUCTO_CON_VARIANTES);
            await flushPromises();

            expect(getActiveBodyScrollLocks()).toBe(1);
            expect(document.body.style.overflow).toBe('hidden');
            expect(document.documentElement.style.overflow).toBe('hidden');
            expect(
                quickSelectWrapper.find('[data-testid="quick-select-panel"] .overscroll-contain').exists()
            ).toBe(true);

            // Al agregar al carrito se cierra VariantQuickSelectModal y se abre CartDrawer en el mismo ciclo
            await quickSelectWrapper.find('[data-testid="quick-select-add"]').trigger('click');
            await flushPromises();

            expect(isCartOpen.value).toBe(true);
            expect(
                quickSelectWrapper.find('[data-testid="variant-quick-select-modal"]').exists()
            ).toBe(false);
            expect(cartDrawerWrapper.find('[data-testid="cart-drawer"]').exists()).toBe(true);
            expect(
                cartDrawerWrapper.find('[data-testid="cart-drawer-panel"] .overscroll-contain').exists()
            ).toBe(true);
            expect(getActiveBodyScrollLocks()).toBe(1);
            expect(document.body.style.overflow).toBe('hidden');
            expect(document.documentElement.style.overflow).toBe('hidden');

            // Al cerrar el carrito finalmente se restaura el scroll del documento
            closeCart();
            await flushPromises();

            expect(getActiveBodyScrollLocks()).toBe(0);
            expect(document.body.style.overflow).toBe('');
            expect(document.documentElement.style.overflow).toBe('');
        } finally {
            quickSelectWrapper.unmount();
            cartDrawerWrapper.unmount();
        }
    });
});
