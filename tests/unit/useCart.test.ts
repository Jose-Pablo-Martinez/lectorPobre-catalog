/**
 * @file useCart.test.ts
 * @description Pruebas unitarias para el carrito multi-variante (`useCart.ts`),
 * migración de `localStorage`, reconciliación contra catálogo (`V-08`), renderizado en
 * `CartDrawer.vue` y formateo de mensajes WhatsApp con variantes (`useWhatsApp.ts`).
 * @satisfies UT-VAR-03, RF-14, RF-17, V-08
 */

import { defineComponent, effectScope } from 'vue';
import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CartDrawer from '~/components/CartDrawer.vue';
import {
    buildCartLineId,
    CART_STORAGE_KEY,
    isValidCartItem,
    useCart,
} from '~/composables/useCart';
import { useCartFeedback } from '~/composables/useCartFeedback';
import {
    construirUrlWhatsApp,
    construirUrlWhatsAppCarrito,
    formatWhatsAppProductLabel,
} from '~/composables/useWhatsApp';
import type { Producto, ProductoVariante, SanityImage } from '~/types/sanity';

const IMG_PADRE: SanityImage = {
    _type: 'image',
    asset: { _type: 'reference', _ref: 'image-padre-600x600-png' },
};

const IMG_GRANDE_HOLO: SanityImage = {
    _type: 'image',
    asset: { _type: 'reference', _ref: 'image-grande-holo-600x600-png' },
};

const VAR_CHICO_HOLO: ProductoVariante = {
    _key: 'chico-holo',
    sku: 'STK-PSY-CH',
    nombre: 'Chico · Holográfico',
    precio: 15,
    stock: 4,
    activo: true,
};

const VAR_GRANDE_HOLO: ProductoVariante = {
    _key: 'grande-holo',
    sku: 'STK-PSY-GH',
    nombre: 'Grande · Holográfico',
    precio: 25,
    stock: 2,
    activo: true,
    imagen: IMG_GRANDE_HOLO,
};

const VAR_AGOTADA: ProductoVariante = {
    _key: 'chico-normal',
    sku: 'STK-PSY-CN',
    nombre: 'Chico · Normal',
    precio: 10,
    stock: 0,
    activo: true,
};

const PRODUCTO_VARIANTES: Producto = {
    _id: 'prod-psycho',
    _type: 'producto',
    _createdAt: '2026-01-01T00:00:00Z',
    _updatedAt: '2026-01-01T00:00:00Z',
    _rev: '1',
    nombre: 'Sticker de Psycho Clown',
    slug: { _type: 'slug', current: 'sticker-de-psycho-clown' },
    categoria: { nombre: 'Stickers', slug: { _type: 'slug', current: 'stickers' } },
    imagenPrincipal: IMG_PADRE,
    stock: 0,
    activo: true,
    variantes: [VAR_CHICO_HOLO, VAR_GRANDE_HOLO, VAR_AGOTADA],
};

const PRODUCTO_SIMPLE: Producto = {
    _id: 'prod-pin-simple',
    _type: 'producto',
    _createdAt: '2026-01-01T00:00:00Z',
    _updatedAt: '2026-01-01T00:00:00Z',
    _rev: '1',
    nombre: 'Pin Goku Ultra Instinto',
    slug: { _type: 'slug', current: 'pin-goku' },
    categoria: { nombre: 'Pins', slug: { _type: 'slug', current: 'pins' } },
    imagenPrincipal: IMG_PADRE,
    stock: 5,
    precio: 65,
    activo: true,
};

describe('UT-VAR-03: Carrito Multi-Variante, CartDrawer y WhatsApp', () => {
    beforeEach(() => {
        globalThis.localStorage.clear();
        const { clearCart, closeCart } = useCart();
        clearCart();
        closeCart();
    });

    it('permite agregar múltiples variantes del mismo producto como líneas independientes y rechaza llamadas sin variante o agotadas', () => {
        const {
            items,
            addItem,
            updateQuantity,
            removeItem,
            getItemQuantity,
            totalItems,
            totalAmount,
        } = useCart();

        // Producto con variantes sin variante explícita o con variante agotada es rechazado
        expect(addItem(PRODUCTO_VARIANTES, 1)).toBe(false);
        expect(addItem(PRODUCTO_VARIANTES, 1, VAR_AGOTADA)).toBe(false);
        expect(
            addItem(PRODUCTO_VARIANTES, 1, { ...VAR_CHICO_HOLO, activo: false })
        ).toBe(false);

        // Agregar dos variantes distintas del mismo producto padre
        expect(addItem(PRODUCTO_VARIANTES, 2, VAR_CHICO_HOLO)).toBe(true);
        expect(addItem(PRODUCTO_VARIANTES, 1, VAR_GRANDE_HOLO)).toBe(true);

        expect(items.value).toHaveLength(2);
        expect(items.value[0]?.cartLineId).toBe('prod-psycho::chico-holo');
        expect(items.value[0]?.imagenPrincipal).toEqual(IMG_PADRE);
        expect(items.value[1]?.cartLineId).toBe('prod-psycho::grande-holo');
        expect(items.value[1]?.imagenPrincipal).toEqual(IMG_GRANDE_HOLO);

        expect(totalItems.value).toBe(3);
        expect(totalAmount.value).toBe(55);
        expect(getItemQuantity('prod-psycho', 'chico-holo')).toBe(2);
        expect(getItemQuantity('prod-psycho', 'grande-holo')).toBe(1);
        expect(getItemQuantity('prod-psycho')).toBe(3);

        // Actualizar solo una variante no afecta a la hermana
        updateQuantity('prod-psycho::chico-holo', 3);
        expect(getItemQuantity('prod-psycho', 'chico-holo')).toBe(3);
        expect(getItemQuantity('prod-psycho', 'grande-holo')).toBe(1);

        // Quitar una variante conserva la otra
        removeItem('prod-psycho::chico-holo');
        expect(items.value).toHaveLength(1);
        expect(items.value[0]?.cartLineId).toBe('prod-psycho::grande-holo');
    });

    it('migra registros legados de localStorage sin cartLineId y valida coherencia V-08', () => {
        const legacyPayload = [
            {
                id: 'prod-pin-simple',
                nombre: 'Pin Goku',
                slug: 'pin-goku',
                categoria: 'Pins',
                precio: 65,
                cantidad: 2,
                stockMax: 5,
            },
            {
                // Inconsistente: variantKey no coincide con cartLineId
                cartLineId: 'prod-psycho',
                id: 'prod-psycho',
                variantKey: 'grande-holo',
                nombre: 'Manipulado',
                slug: 'sticker-de-psycho-clown',
                categoria: 'Stickers',
                precio: 1,
                cantidad: 1,
                stockMax: 5,
            },
        ];

        globalThis.localStorage.setItem(
            CART_STORAGE_KEY,
            JSON.stringify(legacyPayload)
        );

        const { hydrateCart, items } = useCart();
        hydrateCart();

        expect(items.value).toHaveLength(1);
        expect(items.value[0]?.cartLineId).toBe('prod-pin-simple');

        expect(
            isValidCartItem({
                cartLineId: buildCartLineId('prod-psycho', 'grande-holo'),
                id: 'prod-psycho',
                variantKey: 'grande-holo',
                variantLabel: 'Grande · Holográfico',
                variantSku: 'STK-PSY-GH',
                nombre: 'Sticker de Psycho Clown',
                slug: 'sticker-de-psycho-clown',
                categoria: 'Stickers',
                precio: 25,
                cantidad: 1,
                stockMax: 2,
            })
        ).toBe(true);
        expect(
            isValidCartItem({
                cartLineId: 'prod-a',
                id: 'prod-a',
                variantKey: 'bad key!',
                nombre: 'X',
                slug: 'x',
                categoria: 'Y',
                precio: 10,
                cantidad: 1,
                stockMax: 1,
            })
        ).toBe(false);
    });

    it('reconcileWithCatalog actualiza variante, descarta variantes desactivadas y limpia líneas legadas migradas a variantes (V-08)', () => {
        const { items, addItem, reconcileWithCatalog } = useCart();

        // Escenario 1: simple pasa a ser multi-variante -> línea sin variantKey se descarta
        addItem(PRODUCTO_SIMPLE, 2);
        // Escenario 2: dos variantes en carrito; una sigue viva (con nuevo precio) y la otra se desactiva
        addItem(PRODUCTO_VARIANTES, 2, VAR_CHICO_HOLO);
        addItem(PRODUCTO_VARIANTES, 1, VAR_GRANDE_HOLO);

        const simpleMigradoAVariantes: Producto = {
            ...PRODUCTO_SIMPLE,
            stock: 0,
            variantes: [
                {
                    _key: 'unica',
                    sku: 'PIN-GOKU-1',
                    nombre: 'Dorado',
                    precio: 70,
                    stock: 4,
                    activo: true,
                },
            ],
        };

        const variantesActualizadas: Producto = {
            ...PRODUCTO_VARIANTES,
            variantes: [
                {
                    ...VAR_CHICO_HOLO,
                    precio: 18,
                    stock: 1,
                    activo: true,
                },
                {
                    ...VAR_GRANDE_HOLO,
                    activo: false,
                },
            ],
        };

        reconcileWithCatalog([simpleMigradoAVariantes, variantesActualizadas]);

        expect(items.value).toHaveLength(1);
        expect(items.value[0]).toMatchObject({
            cartLineId: 'prod-psycho::chico-holo',
            precio: 18,
            cantidad: 1,
            stockMax: 1,
            variantSku: 'STK-PSY-CH',
        });
    });

    it('CartDrawer renderiza la etiqueta de variante, enlaza a ?variante= y genera URL WhatsApp con variantes', async () => {
        const { addItem, openCart, items } = useCart();
        addItem(PRODUCTO_VARIANTES, 2, VAR_GRANDE_HOLO);
        openCart();

        const wrapper = mount(CartDrawer, {
            props: { numeroWhatsApp: '5219991234567' },
        });

        expect(wrapper.find('[data-testid="cart-item-variant"]').text()).toBe(
            'Grande · Holográfico'
        );
        const link = wrapper.find('a[href*="/product/sticker-de-psycho-clown"]');
        expect(link.attributes('href')).toBe(
            '/product/sticker-de-psycho-clown?variante=grande-holo'
        );

        const waBtn = wrapper.find('a[href^="https://wa.me/"]');
        const decodedWa = decodeURIComponent(waBtn.attributes('href') ?? '');
        expect(decodedWa).toContain('2x Sticker de Psycho Clown (Grande · Holográfico)');

        await wrapper.find('[data-testid="decrease-qty"]').trigger('click');
        expect(items.value[0]?.cantidad).toBe(1);

        // El botón cerrar cumple objetivo táctil >= 44px y la viñeta cierra el drawer
        const closeBtn = wrapper.find('[data-testid="close-cart-button"]');
        expect(closeBtn.classes()).toContain('min-h-[44px]');
        expect(closeBtn.classes()).toContain('min-w-[44px]');

        await wrapper.find('[data-testid="cart-drawer-handle"]').trigger('click');
        expect(wrapper.find('[data-testid="cart-drawer"]').exists()).toBe(false);
    });

    it('useWhatsApp formatea variantes con plantilla por defecto, token {{variante}} y carrito', () => {
        expect(formatWhatsAppProductLabel('Sticker', 'Chico · Normal')).toBe(
            'Sticker (Chico · Normal)'
        );
        expect(formatWhatsAppProductLabel('Pin Simple')).toBe('Pin Simple');

        const urlDefault = construirUrlWhatsApp(
            '5219991234567',
            'Sticker de Psycho Clown',
            undefined,
            25,
            2,
            'Grande · Holográfico'
        );
        expect(decodeURIComponent(urlDefault)).toContain(
            '2x Sticker de Psycho Clown (Grande · Holográfico) — $25.00 MXN'
        );

        const urlTokenVariante = construirUrlWhatsApp(
            '5219991234567',
            'Sticker de Psycho Clown',
            'Hola, quiero {{cantidad}}x {{nombre}} [{{variante}}] en {{precio}}',
            15,
            1,
            'Chico · Holográfico'
        );
        expect(decodeURIComponent(urlTokenVariante)).toContain(
            'text=Hola, quiero 1x Sticker de Psycho Clown [Chico · Holográfico] en $15.00 MXN'
        );

        const urlCarrito = construirUrlWhatsAppCarrito(
            '5219991234567',
            [
                {
                    id: 'prod-psycho',
                    nombre: 'Sticker de Psycho Clown',
                    varianteLabel: 'Grande · Holográfico',
                    sku: 'STK-PSY-GH',
                    cantidad: 2,
                    precio: 25,
                },
            ],
            50
        );
        expect(decodeURIComponent(urlCarrito)).toContain(
            '- 2x Sticker de Psycho Clown (Grande · Holográfico) — $50.00 MXN'
        );
    });

    it('persiste migración de carrito legado en localStorage y aplica reconciliación diferida al hidratar', async () => {
        globalThis.localStorage.setItem(
            CART_STORAGE_KEY,
            JSON.stringify([
                {
                    id: 'prod-pin-simple',
                    nombre: 'Pin Viejo',
                    slug: 'pin-goku',
                    categoria: 'Pins',
                    precio: 1,
                    cantidad: 2,
                    stockMax: 5,
                },
            ])
        );

        // Simular lectura y migración desde localStorage
        const { hydrateCart, items } = useCart();
        hydrateCart();
        expect(items.value[0]?.cartLineId).toBe('prod-pin-simple');

        const persisted = JSON.parse(
            globalThis.localStorage.getItem(CART_STORAGE_KEY) ?? '[]'
        ) as Array<{ cartLineId?: string }>;
        expect(persisted[0]?.cartLineId).toBe('prod-pin-simple');

        // Verificar que useCart en componente ejecutando reconcileWithCatalog en setup mantiene consistencia
        const Host = defineComponent({
            setup() {
                const cart = useCart();
                cart.reconcileWithCatalog([PRODUCTO_SIMPLE]);
                return () => null;
            },
        });
        mount(Host);
        expect(items.value[0]?.precio).toBe(65);
    });

    it('useCartFeedback alterna estados temporales y limpia timers pendientes al desmontar scope', () => {
        vi.useFakeTimers();
        const scope = effectScope();
        let feedback!: ReturnType<typeof useCartFeedback>;

        scope.run(() => {
            feedback = useCartFeedback();
        });

        feedback.triggerAdded(1000);
        expect(feedback.recentlyAdded.value).toBe(true);
        expect(feedback.stockLimitReached.value).toBe(false);
        vi.advanceTimersByTime(1000);
        expect(feedback.recentlyAdded.value).toBe(false);

        feedback.triggerStockLimit(1500);
        expect(feedback.recentlyAdded.value).toBe(false);
        expect(feedback.stockLimitReached.value).toBe(true);
        vi.advanceTimersByTime(1500);
        expect(feedback.stockLimitReached.value).toBe(false);

        feedback.triggerStockLimit(1500);
        scope.stop();
        vi.advanceTimersByTime(2000);
        // No debe mutar ni lanzar errores tras detener el scope
        expect(feedback.stockLimitReached.value).toBe(true);
        vi.useRealTimers();
    });

    it('CartDrawer ubica Vaciar lista fuera del footer solo con >= 2 artículos y exige confirmación en 2 pasos', async () => {
        const { addItem, openCart, closeCart, items } = useCart();
        addItem(PRODUCTO_VARIANTES, 1, VAR_CHICO_HOLO);
        openCart();

        const wrapper = mount(CartDrawer, {
            props: { numeroWhatsApp: '5219991234567' },
        });

        // Con 1 solo artículo no compite en pantalla (ya existe eliminar individual en su fila)
        expect(wrapper.find('[data-testid="clear-cart-button"]').exists()).toBe(false);

        // Con 2 líneas aparece encima de la lista, nunca dentro del footer de conversión
        addItem(PRODUCTO_VARIANTES, 1, VAR_GRANDE_HOLO);
        await wrapper.vm.$nextTick();

        const clearBtn = wrapper.find('[data-testid="clear-cart-button"]');
        expect(clearBtn.exists()).toBe(true);
        expect(wrapper.find('footer [data-testid="clear-cart-button"]').exists()).toBe(false);

        // Paso 1: solicitar confirmación sin vaciar todavía
        await clearBtn.trigger('click');
        expect(items.value).toHaveLength(2);
        expect(wrapper.find('[data-testid="clear-cart-confirm"]').exists()).toBe(true);

        // Cancelar conserva las piezas
        await wrapper.find('[data-testid="clear-cart-cancel"]').trigger('click');
        expect(items.value).toHaveLength(2);
        expect(wrapper.find('[data-testid="clear-cart-confirm"]').exists()).toBe(false);

        // Cerrar drawer reinicia confirmación activa si estaba abierta
        await wrapper.find('[data-testid="clear-cart-button"]').trigger('click');
        expect(wrapper.find('[data-testid="clear-cart-confirm"]').exists()).toBe(true);
        closeCart();
        await wrapper.vm.$nextTick();
        openCart();
        await wrapper.vm.$nextTick();
        expect(wrapper.find('[data-testid="clear-cart-confirm"]').exists()).toBe(false);

        // Paso 2: confirmar vaciado limpia todo y muestra el estado vacío
        await wrapper.find('[data-testid="clear-cart-button"]').trigger('click');
        await wrapper.find('[data-testid="clear-cart-confirm-button"]').trigger('click');
        expect(items.value).toHaveLength(0);
        expect(wrapper.find('[data-testid="cart-empty-state"]').exists()).toBe(true);
    });
});
