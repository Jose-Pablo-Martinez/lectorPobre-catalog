/**
 * @file components.test.ts
 * @description Pruebas unitarias de los componentes atómicos, moleculares, organismos y
 * composables auxiliares (`StockIndicator`, `WhatsAppButton`, `PrimaryButton`, `StarRating`,
 * `CommentForm`, `CartDrawer`, `useStock`, `useSanityImage`, `useRating`, `useComment`).
 * @satisfies UT-VUE-08, UT-VUE-09, UT-VUE-10, UT-VUE-11, UT-VUE-12, UT-VUE-13
 */

import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CartDrawer from '~/components/CartDrawer.vue';
import CommentForm from '~/components/CommentForm.vue';
import PrimaryButton from '~/components/PrimaryButton.vue';
import StarRating from '~/components/StarRating.vue';
import StockIndicator from '~/components/StockIndicator.vue';
import WhatsAppButton from '~/components/WhatsAppButton.vue';
import { REVIEW_MESSAGES, STOCK_MESSAGES } from '~/composables/ui/userMessages';
import { CART_STORAGE_KEY, isValidCartItem, useCart } from '~/composables/useCart';
import { getApprovedComments } from '~/composables/comments/commentFilters';
import {
    COMMENT_MAX_LENGTH,
    COMMENT_MIN_LENGTH,
    useComment,
} from '~/composables/useComment';
import { PUBLIC_COMMENTS_GROQ_FIELDS } from '~/composables/useCatalog';
import { useRating } from '~/composables/useRating';
import {
    getOrCreateUserId,
    getStoredUserReview,
    saveStoredUserReview,
} from '~/composables/useReviewStorage';
import { buildSanityImageUrl, useSanityImage } from '~/composables/useSanityImage';
import { useStock } from '~/composables/useStock';
import { useWhatsApp } from '~/composables/useWhatsApp';

describe('UT-VUE-08 a UT-VUE-13: Componentes y Composables del Frontend', () => {
    beforeEach(() => {
        globalThis.localStorage.clear();
        const { clearCart, closeCart } = useCart();
        clearCart();
        closeCart();
    });

    it('UT-VUE-08: StockIndicator muestra Disponibles, Quedan solo X, Agotado y Verificando disponibilidad sin iconos decorativos', () => {
        const loadingWrapper = mount(StockIndicator, {
            props: { stock: 10, cargando: true },
        });
        expect(loadingWrapper.find('[data-testid="stock-cargando"]').exists()).toBe(true);
        expect(loadingWrapper.find('svg').exists()).toBe(true);
        expect(loadingWrapper.text()).toContain('Verificando disponibilidad');

        const okWrapper = mount(StockIndicator, {
            props: { stock: 12, umbralStockBajo: 5, mostrarUnidades: true },
        });
        expect(okWrapper.find('[data-testid="stock-disponible"]').exists()).toBe(true);
        expect(okWrapper.find('svg').exists()).toBe(false);
        expect(okWrapper.text()).toContain('Disponibles');

        const lowWrapper = mount(StockIndicator, {
            props: { stock: 3, umbralStockBajo: 5, mostrarUnidades: true },
        });
        expect(lowWrapper.find('[data-testid="stock-bajo"]').exists()).toBe(true);
        expect(lowWrapper.find('svg').exists()).toBe(false);
        expect(lowWrapper.text()).toContain('Quedan solo 3');

        const lastUnitWrapper = mount(StockIndicator, {
            props: { stock: 1, umbralStockBajo: 5, mostrarUnidades: true },
        });
        expect(lastUnitWrapper.find('[data-testid="stock-bajo"]').exists()).toBe(true);
        expect(lastUnitWrapper.find('[data-testid="stock-bajo"]').attributes('aria-label')).toBe(
            'Disponibilidad: Queda solo 1'
        );
        expect(lastUnitWrapper.text()).toBe('Queda solo 1');

        const zeroWrapper = mount(StockIndicator, {
            props: { stock: 0, umbralStockBajo: 5 },
        });
        expect(zeroWrapper.find('[data-testid="stock-agotado"]').exists()).toBe(true);
        expect(zeroWrapper.find('svg').exists()).toBe(false);
        expect(zeroWrapper.text()).toBe('Agotado');
    });

    it('UT-VUE-09: WhatsAppButton y useWhatsApp manejan enlaces activos, vacíos y deshabilitados', () => {
        const active = mount(WhatsAppButton, {
            props: {
                href: 'https://wa.me/5219991234567?text=Hola',
                disabled: false,
                fullWidth: false,
            },
        });
        expect(active.find('[data-testid="whatsapp-button"]').exists()).toBe(true);
        expect(active.text()).toBe('Comprar por WhatsApp');

        const disabled = mount(WhatsAppButton, {
            props: {
                href: 'https://wa.me/5219991234567?text=Hola',
                disabled: true,
                fullWidth: false,
            },
        });
        expect(disabled.find('[data-testid="whatsapp-button-disabled"]').exists()).toBe(true);
        expect(disabled.text()).toBe('Agotado');

        // V-06: Un href con esquema javascript: o dominio ajeno a wa.me se bloquea y no renderiza <a>
        const unsafeHref = mount(WhatsAppButton, {
            props: {
                href: 'javascript:alert(document.domain)',
                disabled: false,
            },
        });
        expect(unsafeHref.find('[data-testid="whatsapp-button"]').exists()).toBe(false);
        expect(unsafeHref.find('[data-testid="whatsapp-button-disabled"]').exists()).toBe(true);

        const { construirUrlWhatsApp, construirUrlWhatsAppCarrito } = useWhatsApp();
        const urlSinVariable = construirUrlWhatsApp(
            '5219991234567',
            'Pin Retro',
            'Hola taller'
        );
        expect(decodeURIComponent(urlSinVariable)).toContain('Hola taller: Pin Retro');

        const urlCarritoVacio = construirUrlWhatsAppCarrito('5219991234567', [], 0);
        expect(decodeURIComponent(urlCarritoVacio)).toContain(
            'vi su catálogo web y me gustaría preguntar por disponibilidad de piezas'
        );
        expect(decodeURIComponent(urlCarritoVacio)).toContain('entrega en Mérida');

        const urlSinPrecio = construirUrlWhatsAppCarrito(
            '5219991234567',
            [{ id: '1', nombre: 'Pieza Especial', cantidad: 1 }],
            0
        );
        expect(decodeURIComponent(urlSinPrecio)).toContain(
            '- 1x Pieza Especial — Precio por confirmar'
        );
    });

    it('UT-VUE-10: PrimaryButton soporta todas las variantes (primario, secundario, acento, neutro) y estados', () => {
        for (const variant of ['primario', 'secundario', 'acento', 'neutro'] as const) {
            const btn = mount(PrimaryButton, {
                props: { variant, fullWidth: true },
                slots: { default: `Botón ${variant}` },
            });
            expect(btn.text()).toContain(`Botón ${variant}`);
        }

        const loadingBtn = mount(PrimaryButton, {
            props: { loading: true },
            slots: { default: 'Guardar' },
        });
        expect(loadingBtn.attributes('disabled')).toBeDefined();
        expect(loadingBtn.attributes('aria-busy')).toBe('true');
    });

    it('UT-VUE-11: StarRating como resumen de solo lectura y useRating valida rangos y errores', async () => {
        const mockFetcher = vi.fn().mockResolvedValue({ ok: true });
        const wrapper = mount(StarRating, {
            props: {
                productoId: 'prod-star-1',
                calificacionPromedio: 4.5,
                ratingCount: 4,
                rating5Count: 2,
                rating4Count: 2,
                mostrarDesglose: true,
                fetcher: mockFetcher,
            },
        });

        expect(wrapper.find('[data-testid="rating-average"]').text()).toBe('4.5');
        expect(wrapper.find('[data-testid="rating-breakdown"]').exists()).toBe(true);
        const ratingStars = wrapper.find('[data-testid="rating-stars"]');
        expect(ratingStars.attributes('role')).toBeUndefined();
        expect(ratingStars.find('.sr-only').text()).toBe('Calificación promedio: 4.5');

        // Protección contra conteos negativos en desglose
        const wrapperNegativo = mount(StarRating, {
            props: {
                productoId: 'prod-star-neg',
                calificacionPromedio: 1.0,
                ratingCount: 1,
                rating5Count: -1,
                rating1Count: 1,
                mostrarDesglose: true,
            },
        });
        expect(wrapperNegativo.text()).not.toContain('-1');

        // Validar casos de useRating directo
        const rValido = useRating('prod-star-1', { fetcher: mockFetcher });
        expect(await rValido.enviarCalificacion(5)).toBe(true);
        expect(mockFetcher).toHaveBeenCalledWith(
            expect.objectContaining({
                productId: 'prod-star-1',
                value: 5,
            })
        );

        const rInvalido = useRating('', { fetcher: mockFetcher });
        expect(await rInvalido.enviarCalificacion(5)).toBe(false);

        const rFueraRango = useRating('prod-star-2', { fetcher: mockFetcher });
        expect(await rFueraRango.enviarCalificacion(9)).toBe(false);

        const rFalloRed = useRating('prod-star-3', {
            fetcher: async () => {
                throw new Error('network error');
            },
        });
        expect(await rFalloRed.enviarCalificacion(4)).toBe(false);
        expect(rFalloRed.error.value).toBe(REVIEW_MESSAGES.ratingNetworkError);

        // Cubre envío duplicado y respuestas ok:false con y sin mensaje explícito en useRating
        const rDuplicado = useRating('prod-star-dup', { fetcher: mockFetcher });
        expect(await rDuplicado.enviarCalificacion(5)).toBe(true);
        expect(await rDuplicado.enviarCalificacion(5)).toBe(false);
        expect(rDuplicado.error.value).toBe(REVIEW_MESSAGES.ratingDuplicate);

        const rSinMsg = useRating('prod-star-fail', {
            fetcher: async () => ({ ok: false }),
        });
        expect(await rSinMsg.enviarCalificacion(3)).toBe(false);
        expect(rSinMsg.error.value).toBe(REVIEW_MESSAGES.ratingSaveError);

        const rConMsg = useRating('prod-star-fail-2', {
            fetcher: async () => ({ ok: false, error: 'Error remoto de rating' }),
        });
        expect(await rConMsg.enviarCalificacion(3)).toBe(false);
        expect(rConMsg.error.value).toBe('Error remoto de rating');
    });

    it('UT-VUE-12: CommentForm y useComment validan estrellas obligatorias, comentarios opcionales, filtros y límites', async () => {
        const mockFetcher = vi.fn().mockResolvedValue({ ok: true });
        const comentariosPrueba = [
            {
                _id: 'c1',
                _type: 'comentario' as const,
                _createdAt: '2026-09-01T10:00:00Z',
                _updatedAt: '2026-09-01T10:00:00Z',
                _rev: '1',
                texto: 'Primer comentario aprobado.',
                calificacion: 5,
                producto: { _type: 'reference' as const, _ref: 'prod-com-1' },
                fechaCreacion: '2026-09-01T10:00:00Z',
                estado: 'aprobado' as const,
            },
            {
                _id: 'c2',
                _type: 'comentario' as const,
                _createdAt: '2026-09-05T10:00:00Z',
                _updatedAt: '2026-09-05T10:00:00Z',
                _rev: '1',
                texto: 'Segundo comentario más reciente.',
                calificacion: 4,
                producto: { _type: 'reference' as const, _ref: 'prod-com-1' },
                fechaCreacion: '2026-09-05T10:00:00Z',
                estado: 'aprobado' as const,
            },
            {
                _id: 'c3',
                _type: 'comentario' as const,
                _createdAt: '2026-09-06T10:00:00Z',
                _updatedAt: '2026-09-06T10:00:00Z',
                _rev: '1',
                texto: 'Tercer comentario.',
                calificacion: 5,
                producto: { _type: 'reference' as const, _ref: 'prod-com-1' },
                fechaCreacion: '2026-09-06T10:00:00Z',
                estado: 'aprobado' as const,
            },
            {
                _id: 'c4',
                _type: 'comentario' as const,
                _createdAt: '2026-09-07T10:00:00Z',
                _updatedAt: '2026-09-07T10:00:00Z',
                _rev: '1',
                texto: 'Cuarto comentario.',
                calificacion: 3,
                producto: { _type: 'reference' as const, _ref: 'prod-com-1' },
                fechaCreacion: '2026-09-07T10:00:00Z',
                estado: 'aprobado' as const,
            },
            {
                _id: 'c5',
                _type: 'comentario' as const,
                _createdAt: '2026-09-08T10:00:00Z',
                _updatedAt: '2026-09-08T10:00:00Z',
                _rev: '1',
                texto: 'Quinto comentario.',
                calificacion: 5,
                producto: { _type: 'reference' as const, _ref: 'prod-com-1' },
                fechaCreacion: '2026-09-08T10:00:00Z',
                estado: 'aprobado' as const,
            },
        ];

        const wrapper = mount(CommentForm, {
            props: {
                productoId: 'prod-com-1',
                comentarios: comentariosPrueba,
                fetcher: mockFetcher,
            },
        });

        // Inicialmente muestra máximo 4 comentarios y botón para abrir modal completo
        expect(wrapper.findAll('[data-testid="comment-item"]')).toHaveLength(4);
        expect(wrapper.find('[data-testid="toggle-comments-button"]').exists()).toBe(true);

        // Abrir el modal completo de comentarios muestra todos (5) y permite cerrarlo
        await wrapper.find('[data-testid="toggle-comments-button"]').trigger('click');
        await vi.waitFor(() => {
            expect(wrapper.find('[data-testid="comments-modal"]').exists()).toBe(true);
        });
        expect(wrapper.findAll('[data-testid="modal-comment-item"]')).toHaveLength(5);
        await wrapper.find('[data-testid="comments-modal-close"]').trigger('click');
        expect(wrapper.find('[data-testid="comments-modal"]').exists()).toBe(false);

        // Filtrar por 4 estrellas (solo hay 1): no debe mostrar el botón "Ver todos los comentarios" (<= 4)
        await wrapper.find('[data-testid="filter-star-4"]').trigger('click');
        expect(wrapper.findAll('[data-testid="comment-item"]')).toHaveLength(1);
        expect(wrapper.find('[data-testid="toggle-comments-button"]').exists()).toBe(false);

        // Resetear a todos (5 activos > 4): vuelve a mostrar el botón y vista previa máxima de 4 inline
        await wrapper.find('[data-testid="filter-star-all"]').trigger('click');
        expect(wrapper.findAll('[data-testid="comment-item"]')).toHaveLength(4);
        expect(wrapper.find('[data-testid="toggle-comments-button"]').exists()).toBe(true);

        // Ordenar por antiguos mediante BaseSelect
        await wrapper.find('[data-testid="comment-sort-trigger"]').trigger('click');
        await wrapper.find('[data-testid="comment-sort-option-antiguos"]').trigger('click');
        expect(wrapper.findAll('[data-testid="comment-item"]')[0]?.text()).toContain(
            'Primer comentario aprobado.'
        );

        // Intento de envío sin estrellas -> bloqueado con error
        await wrapper.find('[data-testid="comment-form"]').trigger('submit.prevent');
        await flushPromises();
        expect(wrapper.find('[data-testid="comment-error"]').exists()).toBe(true);
        expect(wrapper.find('[data-testid="comment-error"]').text()).toBe(
            REVIEW_MESSAGES.ratingRequired
        );

        // Seleccionar 5 estrellas sin comentario -> botón "Enviar calificación"
        await wrapper.find('[data-testid="star-select-button-5"]').trigger('click');
        expect(wrapper.find('[data-testid="comment-submit-button"]').text()).toContain('Enviar calificación');
        await wrapper.find('[data-testid="comment-form"]').trigger('submit.prevent');
        await flushPromises();
        expect(wrapper.find('[data-testid="rating-success-message"]').exists()).toBe(true);

        // Escribir comentario válido -> botón cambia a reseña / actualización
        await wrapper
            .find('[data-testid="comment-textarea"]')
            .setValue('Me gustó mucho el detalle del broche.');
        await wrapper.find('[data-testid="comment-form"]').trigger('submit.prevent');
        await flushPromises();
        expect(wrapper.find('[data-testid="comment-success"]').exists()).toBe(true);

        // Modificación parcial: solo estrellas (de 5 a 4)
        await wrapper.find('[data-testid="star-select-button-4"]').trigger('click');
        expect(wrapper.find('[data-testid="comment-submit-button"]').text()).toContain('Actualizar calificación');
        await wrapper.find('[data-testid="comment-form"]').trigger('submit.prevent');
        await flushPromises();
        expect(wrapper.find('[data-testid="rating-success-message"]').text()).toContain('4 estrellas');
        // Al modificar solo estrellas teniendo un comentario previo, se envía la actualización al endpoint del comentario
        expect(mockFetcher).toHaveBeenCalledWith(
            expect.objectContaining({
                productId: 'prod-com-1',
                rating: 4,
                text: 'Me gustó mucho el detalle del broche.',
            })
        );

        // Modificación parcial: solo texto de comentario
        await wrapper
            .find('[data-testid="comment-textarea"]')
            .setValue('Comentario actualizado con más detalles.');
        expect(wrapper.find('[data-testid="comment-submit-button"]').text()).toContain('Actualizar comentario');
        await wrapper.find('[data-testid="comment-form"]').trigger('submit.prevent');
        await flushPromises();
        expect(wrapper.find('[data-testid="comment-success"]').text()).toContain('actualizado y enviado');

        // Sin cambios posteriores -> botón deshabilitado "Reseña enviada"
        expect(wrapper.find('[data-testid="comment-submit-button"]').text()).toContain('Reseña enviada');
        expect(wrapper.find('[data-testid="comment-submit-button"]').attributes('disabled')).toBeDefined();

        // Si el usuario borra el textarea opcional sin cambiar estrellas, el botón permanece deshabilitado ("Reseña enviada")
        await wrapper.find('[data-testid="comment-textarea"]').setValue('');
        expect(wrapper.find('[data-testid="comment-submit-button"]').text()).toContain('Reseña enviada');
        expect(wrapper.find('[data-testid="comment-submit-button"]').attributes('disabled')).toBeDefined();

        // Ajuste de texto largo ([overflow-wrap:anywhere] y contenedor sin desborde)
        expect(wrapper.find('[data-testid="comment-item"] p').classes()).toContain('[overflow-wrap:anywhere]');

        // Emisión de evento rating-updated con metadatos completos
        const emitsRating = wrapper.emitted('rating-updated');
        expect(emitsRating).toBeDefined();
        expect(emitsRating![0][0]).toEqual(
            expect.objectContaining({ nuevoValor: 5, eraModificacion: false })
        );
        expect(emitsRating![1][0]).toEqual(
            expect.objectContaining({ nuevoValor: 4, valorPrevio: 5, eraModificacion: true })
        );

        // Validaciones directas de useComment y ramas de error en CommentForm
        const cInvalido = useComment('', {
            fetcher: async () => ({ ok: true }),
        });
        expect(cInvalido.validarComentario('hola')).toBe(REVIEW_MESSAGES.invalidProduct);

        const cCorto = useComment('prod-com-2', {
            fetcher: async () => ({ ok: false, error: 'Rechazado' }),
        });
        expect(cCorto.validarComentario('   ', false)).toBe(REVIEW_MESSAGES.commentEmpty);
        expect(cCorto.validarComentario('   ', true)).toBeNull();
        cCorto.texto.value = 'ab';
        expect(await cCorto.enviarComentario()).toBe(false);
        expect(cCorto.error.value).toBe(REVIEW_MESSAGES.commentTooShort(COMMENT_MIN_LENGTH));

        cCorto.texto.value = 'x'.repeat(COMMENT_MAX_LENGTH + 1);
        expect(await cCorto.enviarComentario()).toBe(false);
        expect(cCorto.error.value).toBe(REVIEW_MESSAGES.commentTooLong(COMMENT_MAX_LENGTH));

        cCorto.texto.value = 'Comentario suficientemente largo';
        expect(await cCorto.enviarComentario()).toBe(false);
        expect(cCorto.error.value).toBe('Rechazado');

        const cSinMsg = useComment('prod-com-3', {
            fetcher: async () => ({ ok: false }),
        });
        cSinMsg.texto.value = 'Comentario de prueba';
        expect(await cSinMsg.enviarComentario()).toBe(false);
        expect(cSinMsg.error.value).toBe(REVIEW_MESSAGES.commentSaveError);

        const cRed = useComment('prod-com-4', {
            fetcher: async () => {
                throw new Error('timeout');
            },
        });
        cRed.texto.value = 'Comentario de prueba red';
        expect(await cRed.enviarComentario()).toBe(false);
        expect(cRed.error.value).toBe(REVIEW_MESSAGES.commentNetworkError);

        // CommentForm: validación de comentario corto/largo y fallos en rating/comment/red
        const formShort = mount(CommentForm, {
            props: {
                productoId: 'prod-cf-errors',
                ratingFetcher: async () => ({ ok: false }),
                commentFetcher: async () => ({ ok: false }),
            },
        });
        await formShort.find('[data-testid="star-select-button-5"]').trigger('click');
        await formShort.find('[data-testid="comment-textarea"]').setValue('ab');
        await formShort.find('[data-testid="comment-form"]').trigger('submit.prevent');
        expect(formShort.find('[data-testid="comment-error"]').text()).toBe(
            REVIEW_MESSAGES.commentTooShort(COMMENT_MIN_LENGTH)
        );

        await formShort
            .find('[data-testid="comment-textarea"]')
            .setValue('z'.repeat(COMMENT_MAX_LENGTH + 1));
        await formShort.find('[data-testid="comment-form"]').trigger('submit.prevent');
        expect(formShort.find('[data-testid="comment-error"]').text()).toBe(
            REVIEW_MESSAGES.commentTooLong(COMMENT_MAX_LENGTH)
        );

        // Fallo de rating sin mensaje explícito -> usa REVIEW_MESSAGES.ratingSaveError
        await formShort.find('[data-testid="comment-textarea"]').setValue('Excelente acabado.');
        await formShort.find('[data-testid="comment-form"]').trigger('submit.prevent');
        await flushPromises();
        expect(formShort.find('[data-testid="comment-error"]').text()).toBe(
            REVIEW_MESSAGES.ratingSaveError
        );

        // Rating exitoso + fallo de comentario con y sin error
        const formCommentFail = mount(CommentForm, {
            props: {
                productoId: 'prod-cf-comment-fail',
                ratingFetcher: async () => ({ ok: true }),
                commentFetcher: async () => ({ ok: false }),
            },
        });
        await formCommentFail.find('[data-testid="star-select-button-4"]').trigger('click');
        await formCommentFail.find('[data-testid="comment-textarea"]').setValue('Buen producto');
        await formCommentFail.find('[data-testid="comment-form"]').trigger('submit.prevent');
        await flushPromises();
        expect(formCommentFail.find('[data-testid="comment-error"]').text()).toBe(
            REVIEW_MESSAGES.commentSaveError
        );

        const formCommentCustomErr = mount(CommentForm, {
            props: {
                productoId: 'prod-cf-comment-custom',
                ratingFetcher: async () => ({ ok: true }),
                commentFetcher: async () => ({ ok: false, error: 'Comentario rechazado' }),
            },
        });
        await formCommentCustomErr.find('[data-testid="star-select-button-4"]').trigger('click');
        await formCommentCustomErr.find('[data-testid="comment-textarea"]').setValue('Buen producto');
        await formCommentCustomErr.find('[data-testid="comment-form"]').trigger('submit.prevent');
        await flushPromises();
        expect(formCommentCustomErr.find('[data-testid="comment-error"]').text()).toBe(
            'Comentario rechazado'
        );

        // Error de red en CommentForm -> usa REVIEW_MESSAGES.commentNetworkError
        const formNetworkErr = mount(CommentForm, {
            props: {
                productoId: 'prod-cf-net-fail',
                ratingFetcher: async () => {
                    throw new Error('network down');
                },
            },
        });
        await formNetworkErr.find('[data-testid="star-select-button-3"]').trigger('click');
        await formNetworkErr.find('[data-testid="comment-form"]').trigger('submit.prevent');
        await flushPromises();
        expect(formNetworkErr.find('[data-testid="comment-error"]').text()).toBe(
            REVIEW_MESSAGES.commentNetworkError
        );
    });

    it('UT-VUE-13: CartDrawer, useCart, useStock y useSanityImage cubren operaciones completas', async () => {
        const {
            addItem,
            updateQuantity,
            removeItem,
            toggleCart,
            hydrateCart,
            items,
        } = useCart();

        hydrateCart();
        // Producto sin stock no se agrega
        expect(
            addItem(
                {
                    _id: 'p-agotado',
                    _type: 'producto',
                    _createdAt: '2026-01-01T00:00:00Z',
                    _updatedAt: '2026-01-01T00:00:00Z',
                    _rev: '1',
                    nombre: 'Agotado',
                    slug: { _type: 'slug', current: 'agotado' },
                    categoria: { nombre: 'Pins', slug: { _type: 'slug', current: 'pins' } },
                    stock: 0,
                    activo: true,
                },
                1
            )
        ).toBe(false);

        const prodValido = {
            _id: 'p-cart-1',
            _type: 'producto' as const,
            _createdAt: '2026-01-01T00:00:00Z',
            _updatedAt: '2026-01-01T00:00:00Z',
            _rev: '1',
            nombre: 'Sticker Pack Anime',
            slug: { _type: 'slug' as const, current: 'sticker-pack-anime' },
            categoria: { nombre: 'Stickers', slug: { _type: 'slug' as const, current: 'stickers' } },
            stock: 5,
            precio: 40,
            activo: true,
        };

        addItem(prodValido, 1);
        addItem(prodValido, 1); // Incrementa existente a 2
        toggleCart();

        const wrapper = mount(CartDrawer, {
            props: { numeroWhatsApp: '5219991234567' },
        });

        expect(wrapper.find('[data-testid="item-qty"]').text()).toBe('2');
        await wrapper.find('[data-testid="decrease-qty"]').trigger('click');
        expect(wrapper.find('[data-testid="item-qty"]').text()).toBe('1');

        // Actualizar cantidad a 0 elimina el ítem
        updateQuantity('p-cart-1', 0);
        expect(items.value).toHaveLength(0);

        addItem(prodValido, 1);
        removeItem('p-cart-1');
        expect(items.value).toHaveLength(0);
        await wrapper.vm.$nextTick();

        // Estado vacío del carrito usa fondo oscuro válido en Dark Mode (dark:bg-slate-800/90)
        const emptyState = wrapper.find('[data-testid="cart-empty-state"]');
        expect(emptyState.exists()).toBe(true);
        expect(emptyState.classes()).toContain('dark:bg-slate-800/90');
        expect(emptyState.classes()).not.toContain('dark:bg-slate-850');

        // useStock en tiempo real
        const stockState = useStock('p-cart-1', {
            initialStock: 5,
            umbralStockBajo: 5,
            autoFetch: false,
            fetcher: async () => ({ stock: 2 }),
        });
        await stockState.consultarStock();
        expect(stockState.stock.value).toBe(2);
        expect(stockState.disponible.value).toBe(true);
        expect(stockState.pocasUnidades.value).toBe(true);

        const stockErrorState = useStock('p-cart-1', {
            initialStock: 5,
            autoFetch: false,
            fetcher: async () => {
                throw new Error('timeout');
            },
        });
        await stockErrorState.consultarStock();
        expect(stockErrorState.error.value).toBe(STOCK_MESSAGES.fetchError);

        // useSanityImage y buildSanityImageUrl
        const { urlFor } = useSanityImage();
        expect(urlFor(null)).toBeNull();
        const resolvedUrl = buildSanityImageUrl(
            {
                _type: 'image',
                asset: {
                    _type: 'reference',
                    _ref: 'image-Tb9Ew8CXIwaY6R1kjMvI0uRR-600x600-jpg',
                },
            },
            'rbrk7xv9',
            'staging',
            { width: 400, height: 400, quality: 85 }
        );
        expect(resolvedUrl).toContain('cdn.sanity.io');
        expect(resolvedUrl).toContain('w=400');
    });

    it('CommentForm descarta automáticamente los mensajes de éxito tras 7 segundos', async () => {
        vi.useFakeTimers();
        const mockFetcher = vi.fn().mockResolvedValue({ ok: true });
        const wrapper = mount(CommentForm, {
            props: {
                productoId: 'prod-timer-1',
                ratingFetcher: mockFetcher,
                commentFetcher: mockFetcher,
            },
        });

        await wrapper.find('[data-testid="star-select-button-5"]').trigger('click');
        await wrapper.find('[data-testid="comment-form"]').trigger('submit.prevent');
        await flushPromises();
        expect(wrapper.find('[data-testid="rating-success-message"]').exists()).toBe(true);

        // Avanzar 7 segundos (7000ms)
        vi.advanceTimersByTime(7000);
        await flushPromises();
        expect(wrapper.find('[data-testid="rating-success-message"]').exists()).toBe(false);
        vi.useRealTimers();
    });

    it('V-01: proyección pública GROQ no incluye usuarioId y CommentForm sincroniza mediante reviewId opaco', async () => {
        expect(PUBLIC_COMMENTS_GROQ_FIELDS).not.toContain('usuarioId');

        const uid1 = getOrCreateUserId();
        const uid2 = getOrCreateUserId();
        expect(uid1).toBe(uid2);
        expect(uid1.length).toBeGreaterThanOrEqual(20);

        // Probar fallback de getOrCreateUserId cuando randomUUID no está disponible
        globalThis.localStorage.clear();
        const spyUuid = vi
            .spyOn(globalThis.crypto, 'randomUUID')
            .mockReturnValue(undefined as unknown as `${string}-${string}-${string}-${string}-${string}`);
        const fallbackUid = getOrCreateUserId();
        expect(fallbackUid.startsWith('usr_')).toBe(true);
        spyUuid.mockRestore();

        // Guardar reseña previa con reviewId opaco y verificar sincronización local
        const opaqueReviewId = 'comentario-prod-v01-a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4';
        saveStoredUserReview('prod-v01', {
            rating: 5,
            comment: 'Comentario aprobado propio',
            reviewId: opaqueReviewId,
        });
        expect(getStoredUserReview('prod-v01')?.reviewId).toBe(opaqueReviewId);

        const mockRatingFetcher = vi.fn().mockResolvedValue({
            ok: true,
            data: { reviewId: 'calificacion-prod-v01-a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4' },
        });
        const mockCommentFetcher = vi.fn().mockResolvedValue({
            ok: true,
            data: { reviewId: opaqueReviewId },
        });

        const wrapper = mount(CommentForm, {
            props: {
                productoId: 'prod-v01',
                comentarios: [
                    {
                        _id: opaqueReviewId,
                        _type: 'comentario',
                        _createdAt: '2026-09-01T10:00:00Z',
                        _updatedAt: '2026-09-01T10:00:00Z',
                        _rev: '1',
                        texto: 'Comentario aprobado propio',
                        calificacion: 5,
                        producto: { _type: 'reference', _ref: 'prod-v01' },
                        fechaCreacion: '2026-09-01T10:00:00Z',
                        estado: 'aprobado',
                    },
                ],
                ratingFetcher: mockRatingFetcher,
                commentFetcher: mockCommentFetcher,
            },
        });

        await wrapper.find('[data-testid="star-select-button-3"]').trigger('click');
        await wrapper.find('[data-testid="comment-form"]').trigger('submit.prevent');
        await flushPromises();

        expect(mockCommentFetcher).toHaveBeenCalled();
        expect(getStoredUserReview('prod-v01')?.reviewId).toBe(opaqueReviewId);
    });

    it('V-08: isValidCartItem y reconcileWithCatalog bloquean precios/cantidades manipulados en localStorage', () => {
        const { hydrateCart, reconcileWithCatalog, items, totalAmount } = useCart();

        // 1. Validación estricta de estructura al hidratar desde localStorage
        expect(
            isValidCartItem({
                id: 'prod-1',
                nombre: 'Llavero',
                slug: 'llavero',
                categoria: 'Llaveros',
                precio: 85,
                cantidad: 2,
                stockMax: 5,
            })
        ).toBe(true);

        // Rechazar precios negativos/NaN, cantidades fraccionarias o >99, IDs con caracteres inválidos
        expect(
            isValidCartItem({
                id: 'prod-1',
                nombre: 'Llavero',
                slug: 'llavero',
                categoria: 'Llaveros',
                precio: -10,
                cantidad: 1,
                stockMax: 5,
            })
        ).toBe(false);
        expect(
            isValidCartItem({
                id: 'prod-1',
                nombre: 'Llavero',
                slug: 'llavero',
                categoria: 'Llaveros',
                precio: 50,
                cantidad: 150,
                stockMax: 200,
            })
        ).toBe(false);
        expect(
            isValidCartItem({
                id: 'prod/../../bad',
                nombre: 'Llavero',
                slug: 'llavero',
                categoria: 'Llaveros',
                precio: 50,
                cantidad: 1,
                stockMax: 5,
            })
        ).toBe(false);

        // 2. Reconciliación con el catálogo vigente sobrescribe precios adulterados y descarta inactivos/agotados
        globalThis.localStorage.setItem(
            CART_STORAGE_KEY,
            JSON.stringify([
                {
                    id: 'prod-real-1',
                    nombre: 'Nombre Adulterado',
                    slug: 'slug-adulterado',
                    categoria: 'Pines',
                    precio: 1, // Adulterado en localStorage ($1.00 en lugar de $120.00)
                    cantidad: 10, // Excede stock real (3)
                    stockMax: 50,
                },
                {
                    id: 'prod-inactivo',
                    nombre: 'Producto Descontinuado',
                    slug: 'prod-inactivo',
                    categoria: 'Pines',
                    precio: 50,
                    cantidad: 1,
                    stockMax: 5,
                },
            ])
        );

        hydrateCart();
        expect(items.value).toHaveLength(2);

        reconcileWithCatalog([
            {
                _id: 'prod-real-1',
                _type: 'producto',
                _createdAt: '2026-01-01T00:00:00Z',
                _updatedAt: '2026-01-01T00:00:00Z',
                _rev: '1',
                nombre: 'Llavero Totoro Original',
                slug: { _type: 'slug', current: 'llavero-totoro-original' },
                categoria: { nombre: 'Llaveros', slug: { _type: 'slug', current: 'llaveros' } },
                precio: 120,
                stock: 3,
                activo: true,
            },
            {
                _id: 'prod-inactivo',
                _type: 'producto',
                _createdAt: '2026-01-01T00:00:00Z',
                _updatedAt: '2026-01-01T00:00:00Z',
                _rev: '1',
                nombre: 'Producto Descontinuado',
                slug: { _type: 'slug', current: 'prod-inactivo' },
                categoria: { nombre: 'Pines', slug: { _type: 'slug', current: 'pines' } },
                precio: 50,
                stock: 5,
                activo: false,
            },
        ]);

        expect(items.value).toHaveLength(1);
        expect(items.value[0]?.nombre).toBe('Llavero Totoro Original');
        expect(items.value[0]?.precio).toBe(120);
        expect(items.value[0]?.cantidad).toBe(3);
        expect(items.value[0]?.stockMax).toBe(3);
        expect(totalAmount.value).toBe(360);
    });

    it('v1.5.0: CartDrawer muestra aviso de Términos y Condiciones y cierra el cajón al navegar', async () => {
        const { addItem, toggleCart, isOpen } = useCart();
        addItem(
            {
                _id: 'p-terms-1',
                _type: 'producto',
                _createdAt: '2026-01-01T00:00:00Z',
                _updatedAt: '2026-01-01T00:00:00Z',
                _rev: '1',
                nombre: 'Llavero Términos',
                slug: { _type: 'slug', current: 'llavero-terminos' },
                categoria: { nombre: 'Llaveros', slug: { _type: 'slug', current: 'llaveros' } },
                precio: 75,
                stock: 3,
                activo: true,
            },
            1
        );
        toggleCart();
        expect(isOpen.value).toBe(true);

        const wrapper = mount(CartDrawer, {
            props: { numeroWhatsApp: '5219991234567' },
        });
        const termsLink = wrapper.find('[data-testid="terms-notice-link"]');
        expect(termsLink.exists()).toBe(true);
        expect(termsLink.attributes('href')).toBe('/terminos');

        await termsLink.trigger('click');
        expect(isOpen.value).toBe(false);
    });
});
