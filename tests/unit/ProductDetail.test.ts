/**
 * @file ProductDetail.test.ts
 * @description Pruebas unitarias de la vista de detalle `pages/product/[slug].vue` y de
 * `useWhatsApp.ts` (generación de URL individual y de Lista de Pedido codificada sin emojis).
 * @satisfies UT-VUE-06, UT-VUE-07, RF-02, RF-03, RF-17
 */

import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCart } from '~/composables/useCart';
import { useVariantQuickSelect } from '~/composables/useVariantQuickSelect';
import {
    construirUrlWhatsApp,
    construirUrlWhatsAppCarrito,
    sanitizarNumeroWhatsApp,
    verificarIntegridadNumeroWhatsApp,
} from '~/composables/useWhatsApp';
import ProductDetailPage from '~/pages/product/[slug].vue';
import type { Producto, SanityImage } from '~/types/sanity';

const DETALLE_PRODUCTO: Producto = {
    _id: 'prod-det-1',
    _type: 'producto',
    _createdAt: '2026-01-01T00:00:00Z',
    _updatedAt: '2026-01-01T00:00:00Z',
    _rev: '1',
    nombre: 'Pin Goku Ultra Instinto',
    slug: { _type: 'slug', current: 'pin-goku-ultra-instinto' },
    descripcion: 'Pin esmaltado duro de 38mm con acabado brillante.',
    categoria: { nombre: 'Pins', slug: { _type: 'slug', current: 'pins' } },
    stock: 4,
    precio: 65,
    activo: true,
    calificacionPromedio: 4.5,
    ratingCount: 10,
    rating5Count: 6,
    rating4Count: 3,
    rating3Count: 1,
    palabrasClave: ['goku', 'anime'],
};

describe('UT-VUE-06 & UT-VUE-07: Detalle de Producto y Enlaces de WhatsApp', () => {
    beforeEach(() => {
        const { clearCart, closeCart } = useCart();
        const { closeQuickSelect } = useVariantQuickSelect();
        clearCart();
        closeCart();
        closeQuickSelect({ restoreFocus: false });
    });

    it('UT-VUE-06: renderiza correctamente los datos del producto en pages/product/[slug].vue', () => {
        const wrapper = mount(ProductDetailPage, {
            props: {
                initialProducto: DETALLE_PRODUCTO,
                initialConfig: {
                    numeroWhatsApp: '5219991234567',
                    mensajeWhatsApp: 'Hola, me interesa el producto {{nombre}} ({{precio}})',
                    umbralStockBajo: 5,
                },
                initialComentarios: [],
                initialCatalogo: [DETALLE_PRODUCTO],
            },
        });

        expect(wrapper.find('[data-testid="detail-title"]').text()).toBe(
            'Pin Goku Ultra Instinto'
        );
        expect(wrapper.find('[data-testid="detail-category"]').text()).toContain('Pins');
        expect(wrapper.find('[data-testid="detail-price"]').text()).toBe('$65.00 MXN');
        expect(wrapper.find('[data-testid="detail-description"]').text()).toContain(
            'Pin esmaltado duro de 38mm'
        );
        expect(wrapper.find('[data-testid="stock-bajo"]').exists()).toBe(true);

        const waButton = wrapper.find('[data-testid="whatsapp-button"]');
        expect(waButton.exists()).toBe(true);
        expect(waButton.attributes('href')).toContain('https://wa.me/5219991234567?text=');
        expect(decodeURIComponent(waButton.attributes('href') ?? '')).toContain(
            'Pin Goku Ultra Instinto'
        );

        const termsNotice = wrapper.find('[data-testid="terms-notice-product"]');
        expect(termsNotice.exists()).toBe(true);
        expect(termsNotice.find('[data-testid="terms-notice-link"]').attributes('href')).toBe(
            '/terminos'
        );
    });

    it('UT-VUE-07: genera URLs de WhatsApp válidas tanto para producto individual como para la Lista de Pedido', () => {
        const urlIndividual = construirUrlWhatsApp(
            '+52 (999) 123-4567',
            'Llavero Gato Kawaii',
            'Hola, quiero cotizar {{nombre}} de {{precio}}',
            85
        );

        expect(urlIndividual.startsWith('https://wa.me/529991234567?text=')).toBe(true);
        const decodedInd = decodeURIComponent(urlIndividual.split('?text=')[1] ?? '');
        expect(decodedInd).toBe('Hola, quiero cotizar Llavero Gato Kawaii de $85.00 MXN');

        const urlDefault = construirUrlWhatsApp(
            '5219991234567',
            'Llavero Gato Kawaii',
            undefined,
            85,
            2
        );
        const decodedDefault = decodeURIComponent(urlDefault.split('?text=')[1] ?? '');
        expect(decodedDefault).toContain(
            'Hola Lector Pobre, me interesa consultar disponibilidad de esta pieza del catálogo web:'
        );
        expect(decodedDefault).toContain('- 2x Llavero Gato Kawaii — $85.00 MXN');
        expect(decodedDefault).toContain('entrega en Mérida? ¡Gracias!');

        const urlCarrito = construirUrlWhatsAppCarrito(
            '5219991234567',
            [
                { id: '1', nombre: 'Llavero Gato Kawaii', cantidad: 2, precio: 85 },
                { id: '2', nombre: 'Sticker Pack Anime', cantidad: 1, precio: 40 },
            ],
            210
        );

        const decodedCart = decodeURIComponent(urlCarrito.split('?text=')[1] ?? '');
        expect(decodedCart).toContain(
            'Hola Lector Pobre, me gustaría consultar disponibilidad y cotizar las siguientes piezas del catálogo web:'
        );
        expect(decodedCart).toContain('- 2x Llavero Gato Kawaii — $170.00 MXN');
        expect(decodedCart).toContain('- 1x Sticker Pack Anime — $40.00 MXN');
        expect(decodedCart).toContain('*Subtotal de piezas:* $210.00 MXN');
        expect(decodedCart).toContain('Plaza Diamante');
    });

    it('UT-VUE-08: maneja actualización de reseña en [slug].vue sin incrementar ratingCount ni generar negativos', async () => {
        const wrapper = mount(ProductDetailPage, {
            props: {
                initialProducto: {
                    ...DETALLE_PRODUCTO,
                    ratingCount: 1,
                    calificacionPromedio: 5.0,
                    rating5Count: 1,
                    rating1Count: 0,
                },
                initialConfig: null,
                initialComentarios: [],
                initialCatalogo: [],
            },
        });

        // Simular emisión de modificación de estrellas (de 5 a 1)
        const commentFormComponent = wrapper.findComponent({ name: "CommentForm" });
        commentFormComponent.vm.$emit("rating-updated", {
            nuevoValor: 1,
            valorPrevio: 5,
            eraModificacion: true,
        });
        await wrapper.vm.$nextTick();

        // El número total de reseñas NO debe aumentar (sigue siendo 1)
        expect(wrapper.find('[data-testid="rating-count"]').text()).toBe("1 reseña");

        // El promedio se recalculó a 1.0
        expect(wrapper.find('[data-testid="rating-average"]').text()).toBe("1.0");
    });

    it('V-07: sanitizarNumeroWhatsApp exige entre 10 y 15 dígitos y verificarIntegridadNumeroWhatsApp detecta cambios no autorizados', () => {
        expect(sanitizarNumeroWhatsApp('+52 (999) 123-4567')).toBe('529991234567');
        expect(sanitizarNumeroWhatsApp('9991234567')).toBe('9991234567'); // 10 dígitos
        expect(sanitizarNumeroWhatsApp('123456789012345')).toBe('123456789012345'); // 15 dígitos

        // Números fuera de rango (<10 o >15 dígitos) se descartan devolviendo ''
        expect(sanitizarNumeroWhatsApp('12345')).toBe('');
        expect(sanitizarNumeroWhatsApp('1234567890123456')).toBe('');
        expect(sanitizarNumeroWhatsApp('')).toBe('');

        // Cuando el número es inválido (<10 dígitos), construirUrlWhatsApp usa el fallback sin número
        const urlConNumeroCorto = construirUrlWhatsApp('123', 'Llavero Gato');
        expect(urlConNumeroCorto.startsWith('https://wa.me/?text=')).toBe(true);

        // Verificación de integridad en prebuild (EXPECTED_WHATSAPP_NUMBER)
        expect(() => verificarIntegridadNumeroWhatsApp('5219991234567', undefined)).not.toThrow();
        expect(() => verificarIntegridadNumeroWhatsApp('5219991234567', '   ')).not.toThrow();
        expect(() =>
            verificarIntegridadNumeroWhatsApp('+52 1 999 123 4567', '5219991234567')
        ).not.toThrow();

        expect(() =>
            verificarIntegridadNumeroWhatsApp('5215559998888', '5219991234567')
        ).toThrow(/\[V-07 SEGURIDAD\]/);
        expect(() => verificarIntegridadNumeroWhatsApp('', '5219991234567')).toThrow(
            /\[V-07 SEGURIDAD\]/
        );
    });

    it('M-1: construirUrlWhatsApp no interpreta tokens especiales de reemplazo ($&, $`) en nombreProducto', () => {
        const url = construirUrlWhatsApp(
            '5219991234567',
            'Pin $& Especial',
            'Me interesa {{nombre}} por {{precio}}',
            120
        );
        const decoded = decodeURIComponent(url.split('?text=')[1] ?? '');
        expect(decoded).toBe('Me interesa Pin $& Especial por $120.00 MXN');
        expect(decoded).not.toContain('{{nombre}}');
    });

    it('muestra retroalimentación "Stock máximo en carrito" en el botón de detalle cuando se alcanza el stock disponible', async () => {
        const wrapper = mount(ProductDetailPage, {
            props: {
                initialProducto: {
                    ...DETALLE_PRODUCTO,
                    _id: 'prod-det-limit',
                    stock: 1,
                },
                initialConfig: null,
                initialComentarios: [],
                initialCatalogo: [],
            },
        });

        const addBtn = wrapper.find('[data-testid="detail-add-to-order"]');
        await addBtn.trigger('click');
        expect(addBtn.text()).toContain('Agregado a mi carrito');

        await addBtn.trigger('click');
        expect(addBtn.text()).toContain('Stock máximo en carrito');
    });

    it('P0.0-B: renderiza subcategoría y migas de pan de 4 niveles en la ficha de producto', () => {
        const wrapperConSub = mount(ProductDetailPage, {
            props: {
                initialProducto: {
                    ...DETALLE_PRODUCTO,
                    subcategorias: [
                        {
                            nombre: 'Esmaltados',
                            slug: { _type: 'slug', current: 'esmaltados' },
                        },
                    ],
                },
                initialConfig: null,
                initialComentarios: [],
                initialCatalogo: [],
            },
        });

        expect(wrapperConSub.find('[data-testid="detail-subcategory"]').text()).toBe('Esmaltados');
        const crumbs = wrapperConSub.find('[data-testid="detail-breadcrumbs"]');
        expect(crumbs.text()).toContain('Catálogo');
        expect(crumbs.text()).toContain('Pins');
        expect(crumbs.text()).toContain('Esmaltados');
        expect(crumbs.text()).toContain('Pin Goku Ultra Instinto');

        const wrapperSinSub = mount(ProductDetailPage, {
            props: {
                initialProducto: DETALLE_PRODUCTO,
                initialConfig: null,
                initialComentarios: [],
                initialCatalogo: [],
            },
        });
        expect(wrapperSinSub.find('[data-testid="detail-subcategory"]').exists()).toBe(false);

        // v1.5.0: múltiples subcategorías de la misma categoría
        const wrapperMultiSub = mount(ProductDetailPage, {
            props: {
                initialProducto: {
                    ...DETALLE_PRODUCTO,
                    subcategorias: [
                        {
                            nombre: 'Esmaltados',
                            slug: { _type: 'slug', current: 'esmaltados' },
                            categoriaPadreSlug: 'pins',
                        },
                        {
                            nombre: 'Edición Limitada',
                            slug: { _type: 'slug', current: 'edicion-limitada' },
                            categoriaPadreSlug: 'pins',
                        },
                    ],
                },
                initialConfig: null,
                initialComentarios: [],
                initialCatalogo: [],
            },
        });
        const subBadges = wrapperMultiSub.findAll('[data-testid="detail-subcategory"]');
        expect(subBadges).toHaveLength(2);
        expect(subBadges[0]?.text()).toBe('Esmaltados');
        expect(subBadges[0]?.attributes('href')).toBe('/?cat=pins&sub=esmaltados');
        expect(subBadges[1]?.text()).toBe('Edición Limitada');
        expect(subBadges[1]?.attributes('href')).toBe('/?cat=pins&sub=edicion-limitada');
    });

    describe('IT-VAR-02: Ficha de producto con variantes, jerarquía Mobile-First y barra sticky', () => {
        afterEach(() => {
            vi.unstubAllGlobals();
        });

        const IMG_PADRE: SanityImage = {
            _type: 'image',
            asset: { _type: 'reference', _ref: 'image-padre-800x800-png' },
        };
        const IMG_EXTRA: SanityImage = {
            _type: 'image',
            asset: { _type: 'reference', _ref: 'image-extra-800x800-png' },
        };
        const IMG_HOLO: SanityImage = {
            _type: 'image',
            asset: { _type: 'reference', _ref: 'image-holo-800x800-png' },
        };

        const DETALLE_VARIANTES: Producto = {
            ...DETALLE_PRODUCTO,
            _id: 'prod-det-var',
            nombre: 'Sticker de Psycho Clown',
            slug: { _type: 'slug', current: 'sticker-de-psycho-clown' },
            imagenPrincipal: IMG_PADRE,
            imagenes: [IMG_EXTRA],
            stock: 0,
            precio: undefined,
            palabrasClave: ['tag1', 'tag2', 'tag3', 'tag4', 'tag5', 'tag6', 'tag7', 'tag8'],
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
                    _key: 'grande-holo',
                    sku: 'STK-PSY-GH',
                    nombre: 'Grande · Holográfico',
                    precio: 25,
                    stock: 2,
                    activo: true,
                    imagen: IMG_HOLO,
                    atributos: [
                        { nombre: 'Tamaño', valor: 'Grande' },
                        { nombre: 'Acabado', valor: 'Holográfico' },
                    ],
                },
            ],
        };

        it('posiciona Buy Box antes de descripción/tags colapsables, sincroniza galería sin parpadeo y controla barra sticky con IntersectionObserver', async () => {
            let ioCallback: ((entries: IntersectionObserverEntry[]) => void) | null = null;
            const disconnectSpy = vi.fn();
            const observeSpy = vi.fn();

            vi.stubGlobal(
                'IntersectionObserver',
                class {
                    constructor(cb: (entries: IntersectionObserverEntry[]) => void) {
                        ioCallback = cb;
                    }
                    observe = observeSpy;
                    disconnect = disconnectSpy;
                    unobserve = vi.fn();
                }
            );

            const wrapper = mount(ProductDetailPage, {
                props: {
                    initialProducto: DETALLE_VARIANTES,
                    initialConfig: {
                        numeroWhatsApp: '5219991234567',
                        umbralStockBajo: 5,
                    },
                    initialComentarios: [],
                    initialCatalogo: [DETALLE_VARIANTES],
                },
            });

            // Jerarquía DOM: variant-selector y detail-buy-box aparecen antes de detail-secondary-info
            const html = wrapper.html();
            const posSelector = html.indexOf('data-testid="variant-selector"');
            const posBuyBox = html.indexOf('data-testid="detail-buy-box"');
            const posSecondary = html.indexOf('data-testid="detail-secondary-info"');
            expect(posSelector).toBeGreaterThan(-1);
            expect(posBuyBox).toBeGreaterThan(posSelector);
            expect(posSecondary).toBeGreaterThan(posBuyBox);

            // Etiquetas colapsadas a 6 inicialmente con botón "+2 etiquetas más"
            expect(wrapper.findAll('[data-testid="detail-tag-chip"]')).toHaveLength(6);
            const tagsToggle = wrapper.find('[data-testid="detail-tags-toggle"]');
            expect(tagsToggle.text()).toContain('+2 etiquetas más');
            await tagsToggle.trigger('click');
            expect(wrapper.findAll('[data-testid="detail-tag-chip"]')).toHaveLength(8);
            expect(tagsToggle.text()).toContain('Ver menos');

            // Preselecciona primera variante con stock (Chico · Holográfico = $15.00 MXN)
            expect(wrapper.find('[data-testid="detail-price"]').text()).toBe('$15.00 MXN');
            expect(wrapper.find('[data-testid="detail-selected-variant"]').text()).toBe(
                'Chico · Holográfico'
            );

            // Usuario navega a la 2.ª imagen de galería (IMG_EXTRA)
            const thumbs = wrapper.findAll('[data-testid="detail-thumbnails"] button');
            expect(thumbs).toHaveLength(2);
            await thumbs[1]!.trigger('click');
            expect(wrapper.find('[data-testid="detail-main-image"]').attributes('src')).toContain(
                'extra'
            );

            // Al seleccionar Chico · Normal (que hereda IMG_PADRE igual que Chico · Holográfico), NO reinicia la galería
            await wrapper.find('[data-testid="variant-option-1-0"] input[type="radio"]').setValue(true);
            expect(wrapper.find('[data-testid="detail-price"]').text()).toBe('$10.00 MXN');
            expect(wrapper.find('[data-testid="stock-agotado"]').exists()).toBe(true);
            expect(wrapper.find('[data-testid="detail-main-image"]').attributes('src')).toContain(
                'extra'
            );

            // Al seleccionar Grande · Holográfico (foto propia IMG_HOLO), reinicia galería al índice 0 mostrando IMG_HOLO
            await wrapper.find('[data-testid="variant-option-0-1"] input[type="radio"]').setValue(true);
            await wrapper.find('[data-testid="variant-option-1-1"] input[type="radio"]').setValue(true);
            await flushPromises();
            expect(wrapper.find('[data-testid="detail-price"]').text()).toBe('$25.00 MXN');
            expect(wrapper.find('[data-testid="detail-main-image"]').attributes('src')).toContain(
                'holo'
            );
            expect(
                decodeURIComponent(
                    wrapper.find('[data-testid="whatsapp-button"]').attributes('href') ?? ''
                )
            ).toContain('Sticker de Psycho Clown (Grande · Holográfico)');

            // IntersectionObserver: al salir Buy Box del viewport, aparece barra sticky móvil
            expect(observeSpy).toHaveBeenCalledTimes(1);
            expect(wrapper.find('[data-testid="mobile-sticky-cta"]').exists()).toBe(false);
            ioCallback!([{ isIntersecting: false } as IntersectionObserverEntry]);
            await flushPromises();
            const stickyBar = wrapper.find('[data-testid="mobile-sticky-cta"]');
            expect(stickyBar.exists()).toBe(true);
            expect(stickyBar.text()).toContain('Grande · Holográfico');
            expect(stickyBar.text()).toContain('$25.00 MXN');

            // Agregar desde barra sticky añade la variante activa y abre el carrito (ocultando barra sticky)
            await wrapper.find('[data-testid="mobile-sticky-add-button"]').trigger('click');
            await flushPromises();
            const { items, isOpen } = useCart();
            expect(items.value[0]?.cartLineId).toBe('prod-det-var::grande-holo');
            expect(isOpen.value).toBe(true);
            expect(wrapper.find('[data-testid="mobile-sticky-cta"]').exists()).toBe(false);

            // Desmontar limpia IntersectionObserver
            wrapper.unmount();
            expect(disconnectSpy).toHaveBeenCalledTimes(1);
        });

        it('descuenta piezas ya agregadas al carrito del stepper y oculta barra sticky móvil al entrar el footer en viewport', async () => {
            const { addItem } = useCart();
            // Ya hay 2 piezas de chico-holo (stock total 4) en carrito -> solo debe permitir 2 más
            addItem(DETALLE_VARIANTES, 2, DETALLE_VARIANTES.variantes![1]!);

            const footerEl = document.createElement('footer');
            document.body.appendChild(footerEl);

            const callbacks: Array<(entries: IntersectionObserverEntry[]) => void> = [];
            const disconnectSpy = vi.fn();

            vi.stubGlobal(
                'IntersectionObserver',
                class {
                    constructor(cb: (entries: IntersectionObserverEntry[]) => void) {
                        callbacks.push(cb);
                    }
                    observe = vi.fn();
                    disconnect = disconnectSpy;
                    unobserve = vi.fn();
                }
            );

            try {
                const wrapper = mount(ProductDetailPage, {
                    props: {
                        initialProducto: {
                            ...DETALLE_VARIANTES,
                            imagenPrincipal: undefined,
                            imagenes: [],
                        },
                        initialConfig: {
                            numeroWhatsApp: '5219991234567',
                            umbralStockBajo: 5,
                        },
                        initialComentarios: [],
                        initialCatalogo: [DETALLE_VARIANTES],
                    },
                    attachTo: document.body,
                });

                expect(wrapper.find('[data-testid="detail-cart-remaining"]').text()).toContain(
                    'Ya tienes 2 en tu carrito (puedes agregar hasta 2 más)'
                );

                // Stepper topado a 2 restantes
                await wrapper.find('[data-testid="detail-increase-qty"]').trigger('click');
                await wrapper.find('[data-testid="detail-increase-qty"]').trigger('click');
                expect(wrapper.find('[data-testid="detail-qty-value"]').text()).toBe('2');

                // Al cambiar a variante con imagen propia cuando el padre no tiene imagenPrincipal, la muestra
                expect(wrapper.find('[data-testid="detail-image-placeholder"]').exists()).toBe(true);
                await wrapper.find('[data-testid="variant-option-0-1"] input[type="radio"]').setValue(true);
                await wrapper.find('[data-testid="variant-option-1-1"] input[type="radio"]').setValue(true);
                await flushPromises();
                expect(wrapper.find('[data-testid="detail-main-image"]').attributes('src')).toContain(
                    'holo'
                );

                // Buy Box sale -> sticky visible; footer entra -> sticky se oculta para no tapar Términos/Redes
                expect(callbacks).toHaveLength(2);
                callbacks[0]!([{ isIntersecting: false } as IntersectionObserverEntry]);
                await flushPromises();
                expect(wrapper.find('[data-testid="mobile-sticky-cta"]').exists()).toBe(true);

                callbacks[1]!([{ isIntersecting: true } as IntersectionObserverEntry]);
                await flushPromises();
                expect(wrapper.find('[data-testid="mobile-sticky-cta"]').exists()).toBe(false);

                wrapper.unmount();
                expect(disconnectSpy).toHaveBeenCalledTimes(2);
            } finally {
                footerEl.remove();
            }
        });

        it('resuelve deterministamente la primera variante con stock cuando el producto llega tras setup (SSR/hidratación consistente)', async () => {
            const { ref } = await import('vue');
            const asyncDataRef = ref<{
                producto: Producto | null;
                comentarios: never[];
                config: { numeroWhatsApp: string; umbralStockBajo: number } | null;
                catalogo: Producto[];
            } | null>(null);

            const asyncPendingRef = ref<boolean>(true);

            vi.stubGlobal('useRoute', () => ({
                params: { slug: 'sticker-psycho' },
                query: {},
            }));
            vi.stubGlobal('useSanity', () => ({
                fetch: vi.fn().mockResolvedValue(null),
            }));
            vi.stubGlobal('useAsyncData', () => ({
                data: asyncDataRef,
                pending: asyncPendingRef,
            }));

            try {
                // Durante el setup inicial data es null y pending es true -> muestra skeleton sin falso error
                const wrapper = mount(ProductDetailPage, {
                    attachTo: document.body,
                });
                expect(wrapper.find('[data-testid="product-detail-skeleton"]').exists()).toBe(true);
                expect(wrapper.find('[data-testid="product-not-found"]').exists()).toBe(false);

                // Simulamos resolución posterior (como ocurre en SSR/navegación cliente de Nuxt)
                asyncDataRef.value = {
                    producto: {
                        ...DETALLE_VARIANTES,
                        calificacionPromedio: 4.5,
                        ratingCount: 6,
                        rating5Count: 4,
                        rating4Count: 2,
                    },
                    comentarios: [],
                    config: {
                        numeroWhatsApp: '5219991234567',
                        umbralStockBajo: 5,
                    },
                    catalogo: [DETALLE_VARIANTES],
                };
                asyncPendingRef.value = false;
                await flushPromises();

                // Debe seleccionar Chico · Holográfico (primera con stock > 0), NO Chico · Normal (stock 0)
                expect(wrapper.find('[data-testid="detail-selected-variant"]').text()).toBe(
                    'Chico · Holográfico'
                );
                expect(wrapper.find('[data-testid="detail-price"]').text()).toBe('$15.00 MXN');

                wrapper.unmount();
            } finally {
                vi.unstubAllGlobals();
            }
        });

        it('UT-SKEL-03: renderiza ProductDetailSkeleton cuando initialPending es true y evita falso product-not-found', () => {
            const loadingWrapper = mount(ProductDetailPage, {
                props: {
                    initialProducto: null,
                    initialPending: true,
                    initialConfig: null,
                    initialComentarios: [],
                    initialCatalogo: [],
                },
            });

            expect(loadingWrapper.find('[data-testid="product-detail-skeleton"]').exists()).toBe(true);
            expect(loadingWrapper.find('[data-testid="product-not-found"]').exists()).toBe(false);
            loadingWrapper.unmount();

            const notFoundWrapper = mount(ProductDetailPage, {
                props: {
                    initialProducto: null,
                    initialPending: false,
                    initialConfig: null,
                    initialComentarios: [],
                    initialCatalogo: [],
                },
            });

            expect(notFoundWrapper.find('[data-testid="product-detail-skeleton"]').exists()).toBe(false);
            expect(notFoundWrapper.find('[data-testid="product-not-found"]').exists()).toBe(true);
            notFoundWrapper.unmount();
        });

        it('hidrata de inmediato desde useNuxtData cuando el catálogo ya está cacheado y reutiliza la lista en memoria', async () => {
            const { ref } = await import('vue');
            const slugRef = ref('sticker-de-psycho-clown');
            const sanityFetch = vi.fn().mockResolvedValue(null);
            const asyncDataRef = ref<{
                producto: Producto | null;
                comentarios: never[];
                config: { numeroWhatsApp: string; umbralStockBajo: number } | null;
                catalogo: Producto[];
            } | null>(null);
            const asyncPendingRef = ref<boolean>(true);
            const asyncFactories: Array<() => Promise<unknown>> = [];

            vi.stubGlobal('useRoute', () => ({
                params: {
                    get slug() {
                        return slugRef.value;
                    },
                },
                query: {},
            }));
            vi.stubGlobal('useSanity', () => ({
                fetch: sanityFetch,
            }));
            vi.stubGlobal('useNuxtData', (key: string) => ({
                data: ref(
                    key === 'catalogo-lectorpobre'
                        ? {
                              productos: [DETALLE_VARIANTES],
                              configGlobal: { numeroWhatsApp: '5219991234567' },
                          }
                        : null
                ),
            }));
            vi.stubGlobal('useAsyncData', (_key: unknown, handler: () => Promise<unknown>) => {
                asyncFactories.push(handler);
                return {
                    data: asyncDataRef,
                    pending: asyncPendingRef,
                };
            });

            try {
                const wrapper = mount(ProductDetailPage, {
                    attachTo: document.body,
                });

                // Aunque useAsyncData siga pendiente, ya renderiza el producto desde caché sin skeleton ni falso error
                expect(wrapper.find('[data-testid="product-detail-skeleton"]').exists()).toBe(false);
                expect(wrapper.find('[data-testid="product-not-found"]').exists()).toBe(false);
                expect(wrapper.find('[data-testid="detail-title"]').text()).toBe('Sticker de Psycho Clown');

                // Al ejecutar el fetcher en segundo plano solo hace 2 fetches (detalle + config), reutilizando catálogo
                expect(asyncFactories).toHaveLength(1);
                sanityFetch.mockClear();
                await asyncFactories[0]?.();
                expect(sanityFetch).toHaveBeenCalledTimes(2);

                // Si navega por NuxtLink a un slug no cacheado, limpia el producto anterior y muestra skeleton
                slugRef.value = 'otro-producto-no-cacheado';
                await flushPromises();
                expect(wrapper.find('[data-testid="product-detail-skeleton"]').exists()).toBe(true);

                wrapper.unmount();
            } finally {
                vi.unstubAllGlobals();
            }
        });
    });
});
