/**
 * @file CommentsModal.test.ts
 * @description Pruebas unitarias de `CommentsModal.vue`, `CommentFilterBar.vue`,
 * `CommentItemCard.vue`, `composables/comments/commentFilters.ts` y `composables/ui/focusTrap.ts`.
 * Ejecuta componentes y funciones reales en `happy-dom` sin mocks de lógica crítica.
 * @satisfies RF-06, RF-07, RNF-05
 */

import { ref } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import CommentsModal from '~/components/CommentsModal.vue';
import {
    buildRatingSummary,
    countCommentsByRating,
    filterAndSortComments,
    formatCommentDate,
    getApprovedComments,
    getEmptyFilterMessage,
    type CommentRatingFilter,
    type CommentSortOrder,
} from '~/composables/comments/commentFilters';
import { getFocusableElements, handleFocusTrapTab } from '~/composables/ui/focusTrap';
import type { Comentario } from '~/types/sanity';

const crearComentario = (
    id: string,
    overrides: Partial<Comentario> = {}
): Comentario => ({
    _id: id,
    _type: 'comentario',
    _createdAt: '2026-10-10T10:00:00Z',
    _updatedAt: '2026-10-10T10:00:00Z',
    _rev: '1',
    texto: `Comentario ${id}`,
    producto: { _type: 'reference', _ref: 'prod-1' },
    fechaCreacion: '2026-10-10T10:00:00Z',
    estado: 'aprobado',
    ...overrides,
});

const COMENTARIOS_MIX: Comentario[] = [
    crearComentario('c-5a', {
        texto: 'Excelente sticker holográfico.',
        calificacion: 5,
        fechaCreacion: '2026-10-15T12:00:00Z',
    }),
    crearComentario('c-4a', {
        texto: 'Muy buen tamaño y corte limpio.',
        calificacion: 4,
        fechaCreacion: '2026-10-12T12:00:00Z',
    }),
    crearComentario('c-unrated', {
        texto: '¿Habrá reposición del acabado clásico?',
        calificacion: undefined,
        fechaCreacion: '2026-10-20T12:00:00Z',
    }),
    crearComentario('c-pendiente', {
        texto: 'No debe mostrarse si está pendiente.',
        calificacion: 1,
        estado: 'pendiente',
    }),
];

describe('commentFilters: helpers puros compartidos de comentarios', () => {
    it('filtra aprobados, cuenta estrellas y comentarios sin estrellas', () => {
        const aprobados = getApprovedComments(COMENTARIOS_MIX);
        expect(aprobados).toHaveLength(3);

        const conteos = countCommentsByRating(aprobados);
        expect(conteos.byStar[5]).toBe(1);
        expect(conteos.byStar[4]).toBe(1);
        expect(conteos.byStar[1]).toBe(0);
        expect(conteos.unrated).toBe(1);
    });

    it('filtra por estrellas, por sin-estrellas y ordena recientes/antiguos', () => {
        const aprobados = getApprovedComments(COMENTARIOS_MIX);

        const soloSinEstrellas = filterAndSortComments(aprobados, 'unrated', 'recientes');
        expect(soloSinEstrellas.map((c) => c._id)).toEqual(['c-unrated']);

        const soloCuatro = filterAndSortComments(aprobados, 4, 'recientes');
        expect(soloCuatro.map((c) => c._id)).toEqual(['c-4a']);

        const ordenAntiguos = filterAndSortComments(aprobados, null, 'antiguos');
        expect(ordenAntiguos.map((c) => c._id)).toEqual(['c-4a', 'c-5a', 'c-unrated']);
    });

    it('formatea fechas válidas e ignora cadenas vacías o inválidas', () => {
        expect(formatCommentDate('')).toBe('');
        expect(formatCommentDate(undefined)).toBe('');
        expect(formatCommentDate('fecha-invalida')).toBe('');
        expect(formatCommentDate('2026-10-20T12:00:00Z')).toMatch(/2026/);
    });

    it('calcula resumen desde agregados Sanity y usa respaldo desde comentarios cuando faltan agregados', () => {
        const conAgregados = buildRatingSummary(
            {
                calificacionPromedio: 4.2,
                ratingCount: 5,
            },
            COMENTARIOS_MIX
        );
        expect(conAgregados.average).toBe(4.2);
        expect(conAgregados.totalRatings).toBe(5);

        const desdeComentarios = buildRatingSummary({}, getApprovedComments(COMENTARIOS_MIX));
        expect(desdeComentarios.totalRatings).toBe(2);
        expect(desdeComentarios.average).toBe(4.5);

        const sinCalificaciones = buildRatingSummary({}, []);
        expect(sinCalificaciones.totalRatings).toBe(0);
        expect(sinCalificaciones.average).toBeNull();
    });

    it('devuelve mensajes contextuales de estado vacío en singular, plural, sin estrellas y global', () => {
        expect(getEmptyFilterMessage('unrated')).toBe('No hay comentarios sin estrellas aún.');
        expect(getEmptyFilterMessage(1)).toBe('No hay comentarios con 1 estrella aún.');
        expect(getEmptyFilterMessage(3)).toBe('No hay comentarios con 3 estrellas aún.');
        expect(getEmptyFilterMessage(null)).toContain('Aún no hay comentarios publicados');
    });
});

describe('focusTrap: utilidades de foco en contenedores modales', () => {
    it('devuelve lista vacía para null y envuelve Tab / Shift+Tab entre primero y último', () => {
        expect(getFocusableElements(null)).toEqual([]);

        const container = document.createElement('div');
        const btnFirst = document.createElement('button');
        btnFirst.textContent = 'Primero';
        const btnLast = document.createElement('button');
        btnLast.textContent = 'Último';
        container.append(btnFirst, btnLast);
        document.body.appendChild(container);

        try {
            handleFocusTrapTab(new KeyboardEvent('keydown', { key: 'Tab' }), null);

            btnLast.focus();
            const forwardEv = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true });
            handleFocusTrapTab(forwardEv, container);
            expect(forwardEv.defaultPrevented).toBe(true);
            expect(document.activeElement).toBe(btnFirst);

            btnFirst.focus();
            const backEv = new KeyboardEvent('keydown', {
                key: 'Tab',
                shiftKey: true,
                cancelable: true,
            });
            handleFocusTrapTab(backEv, container);
            expect(backEv.defaultPrevented).toBe(true);
            expect(document.activeElement).toBe(btnLast);
        } finally {
            container.remove();
        }
    });
});

describe('CommentsModal: modal completo móvil/escritorio con resumen, filtros y ordenamiento', () => {
    it('muestra resumen por estrellas, filtra por barra/chips/sin-estrellas, ordena con BaseSelect y gestiona cierre + retorno de foco', async () => {
        const triggerBtn = document.createElement('button');
        triggerBtn.textContent = 'Abrir reseñas';
        document.body.appendChild(triggerBtn);
        triggerBtn.focus();

        const open = ref(false);
        const filter = ref<CommentRatingFilter>(null);
        const sort = ref<CommentSortOrder>('recientes');
        const aprobados = getApprovedComments(COMENTARIOS_MIX);

        const wrapper = mount(CommentsModal, {
            props: {
                open: open.value,
                'onUpdate:open': (v: boolean) => {
                    open.value = v;
                    void wrapper.setProps({ open: v });
                },
                filter: filter.value,
                'onUpdate:filter': (v: CommentRatingFilter) => {
                    filter.value = v;
                    void wrapper.setProps({ filter: v });
                },
                sort: sort.value,
                'onUpdate:sort': (v: CommentSortOrder) => {
                    sort.value = v;
                    void wrapper.setProps({ sort: v });
                },
                comments: aprobados,
                calificacionPromedio: 4.5,
                ratingCount: 2,
                triggerElement: triggerBtn,
            },
            attachTo: document.body,
        });

        try {
            // Al abrir, bloquea scroll, enfoca botón cerrar y muestra el resumen discreto + 3 comentarios aprobados
            open.value = true;
            await wrapper.setProps({ open: true });
            await flushPromises();

            expect(document.body.style.overflow).toBe('hidden');
            const closeBtn = wrapper.find('[data-testid="comments-modal-close"]');
            expect(document.activeElement).toBe(closeBtn.element);
            expect(wrapper.find('[data-testid="comments-modal-average"]').text()).toBe('4.5');
            expect(wrapper.find('[data-testid="comments-modal-summary"]').text()).toContain(
                '2 calificaciones'
            );
            expect(wrapper.findAll('[data-testid="modal-comment-item"]')).toHaveLength(3);
            const firstStars = wrapper.find('[data-testid="comment-stars"]');
            expect(firstStars.exists()).toBe(true);
            expect(firstStars.attributes('role')).toBeUndefined();
            expect(firstStars.find('.sr-only').text()).toMatch(/de 5 estrellas$/);

            // Filtrar por 5 estrellas mediante el chip táctil y volver a Todos
            await wrapper.find('[data-testid="modal-filter-star-5"]').trigger('click');
            await flushPromises();
            expect(wrapper.findAll('[data-testid="modal-comment-item"]')).toHaveLength(1);
            await wrapper.find('[data-testid="modal-filter-star-all"]').trigger('click');
            await flushPromises();
            expect(wrapper.findAll('[data-testid="modal-comment-item"]')).toHaveLength(3);

            // Filtrar por "Sin estrellas"
            await wrapper.find('[data-testid="modal-filter-star-unrated"]').trigger('click');
            await flushPromises();
            expect(wrapper.findAll('[data-testid="modal-comment-item"]')).toHaveLength(1);
            expect(wrapper.find('[data-testid="modal-comment-item"]').text()).toContain(
                '¿Habrá reposición del acabado clásico?'
            );

            // Filtrar por 1 estrella (sin coincidencias) muestra estado vacío
            await wrapper.find('[data-testid="modal-filter-star-1"]').trigger('click');
            await flushPromises();
            expect(wrapper.find('[data-testid="comments-modal-empty"]').text()).toContain(
                'No hay comentarios con 1 estrella aún.'
            );

            // Volver a Todos y cambiar orden con BaseSelect a "Más antiguos primero"
            await wrapper.find('[data-testid="modal-filter-star-all"]').trigger('click');
            await wrapper.find('[data-testid="modal-comment-sort-trigger"]').trigger('click');
            await wrapper.find('[data-testid="modal-comment-sort-option-antiguos"]').trigger('click');
            await flushPromises();

            const itemsAntiguos = wrapper.findAll('[data-testid="modal-comment-item"]');
            expect(itemsAntiguos[0]?.text()).toContain('Muy buen tamaño y corte limpio.');

            // Tab desde el último elemento enfocable atrapa foco dentro del modal
            globalThis.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));

            // Escape cierra modal, restaura overflow y devuelve foco al botón disparador
            globalThis.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
            await flushPromises();
            expect(open.value).toBe(false);
            expect(document.body.style.overflow).toBe('');
            expect(document.activeElement).toBe(triggerBtn);

            // Reabrir y cerrar mediante backdrop y mediante viñeta superior
            open.value = true;
            await wrapper.setProps({ open: true });
            await flushPromises();
            await wrapper.find('[data-testid="comments-modal-backdrop"]').trigger('click');
            await flushPromises();
            expect(open.value).toBe(false);

            open.value = true;
            await wrapper.setProps({ open: true });
            await flushPromises();
            await wrapper.find('[data-testid="comments-modal-handle"]').trigger('click');
            await flushPromises();
            expect(open.value).toBe(false);
        } finally {
            wrapper.unmount();
            triggerBtn.remove();
            document.body.style.overflow = '';
        }
    });
});
