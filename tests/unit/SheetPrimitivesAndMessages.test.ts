/**
 * @file SheetPrimitivesAndMessages.test.ts
 * @description Pruebas unitarias de los componentes estandarizados (`CloseButton.vue`,
 * `SheetDragHandle.vue`, `BottomSheetDialog.vue`) y del diccionario centralizado de
 * mensajes de usuario (`composables/ui/userMessages.ts` + `validatePriceRange`).
 * @satisfies UT-UI-SHEET-01, UT-UI-SHEET-02, UT-UI-SHEET-03, UT-UI-SHEET-04, RF-04, RF-06, RF-07, RF-15, RNF-05
 */

import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BottomSheetDialog from '~/components/BottomSheetDialog.vue';
import CloseButton from '~/components/CloseButton.vue';
import SheetDragHandle from '~/components/SheetDragHandle.vue';
import { validatePriceRange } from '~/composables/catalog/catalogFilters';
import {
    acquireBodyScrollLock,
    getActiveBodyScrollLocks,
    resetBodyScrollLocks,
} from '~/composables/ui/bodyScrollLock';
import {
    PRICE_FILTER_MESSAGES,
    REVIEW_MESSAGES,
    STOCK_MESSAGES,
} from '~/composables/ui/userMessages';

describe('UT-UI-SHEET-01..04: Primitivas de Bottom Sheet, Botón Cerrar y Mensajes', () => {
    afterEach(() => {
        resetBodyScrollLocks();
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
        document.documentElement.style.overflow = '';
        vi.useRealTimers();
    });

    describe('UT-UI-SHEET-01: CloseButton.vue', () => {
        it('cumple objetivo táctil >= 44x44 px, soporta tamaños md/sm, expone focus() y emite click', async () => {
            const wrapper = mount(CloseButton, {
                attachTo: document.body,
                props: {
                    ariaLabel: 'Cerrar panel de prueba',
                    testId: 'std-close-btn',
                },
            });

            const btn = wrapper.find('[data-testid="std-close-btn"]');
            expect(btn.exists()).toBe(true);
            expect(btn.attributes('aria-label')).toBe('Cerrar panel de prueba');
            expect(btn.classes()).toContain('min-h-[44px]');
            expect(btn.classes()).toContain('min-w-[44px]');
            expect(btn.find('svg').classes()).toContain('w-5');

            (wrapper.vm as unknown as { focus: () => void }).focus();
            expect(document.activeElement).toBe(btn.element);

            await btn.trigger('click');
            expect(wrapper.emitted('click')).toHaveLength(1);

            await wrapper.setProps({ size: 'sm' });
            expect(btn.find('svg').classes()).toContain('w-4');
            wrapper.unmount();
        });
    });

    describe('UT-UI-SHEET-02: SheetDragHandle.vue', () => {
        it('cierra al tocar/clic y soporta deslizamiento hacia abajo (pointer/touch) cancelando gestos cortos', async () => {
            vi.useFakeTimers();

            const wrapper = mount(SheetDragHandle, {
                props: {
                    ariaLabel: 'Deslizar o pulsar para cerrar',
                    testId: 'drag-handle',
                    hideOnDesktop: 'none',
                },
            });

            const handle = wrapper.find('[data-testid="drag-handle"]');
            expect(handle.classes()).toContain('flex');
            expect(handle.classes()).toContain('min-h-[44px]');

            // Clic simple emite close (alternativa táctil WCAG 2.5.7)
            await handle.trigger('click');
            expect(wrapper.emitted('close')).toHaveLength(1);

            // Deslizamiento corto por pointer (< 56 px) restaura dragOffset(0) sin cerrar (WCAG 2.5.2)
            await handle.trigger('pointerdown', { clientY: 100 });
            await handle.trigger('pointermove', { clientY: 124 });
            expect(wrapper.emitted('dragOffset')?.[0]).toEqual([24]);
            await handle.trigger('pointerup');
            expect(wrapper.emitted('dragOffset')?.at(-1)).toEqual([0]);
            expect(wrapper.emitted('close')).toHaveLength(1);

            // El guard bloquea click sintético inmediato tras arrastre y se restablece tras timer
            await handle.trigger('click');
            expect(wrapper.emitted('close')).toHaveLength(1);
            vi.advanceTimersByTime(100);

            // Deslizamiento completo por touch (>= 56 px) emite close
            await handle.trigger('touchstart', { touches: [{ clientY: 50 }] });
            await handle.trigger('touchmove', { touches: [{ clientY: 120 }] });
            expect(wrapper.emitted('dragOffset')?.at(-1)).toEqual([70]);
            await handle.trigger('touchend');
            expect(wrapper.emitted('dragOffset')?.at(-1)).toEqual([0]);
            expect(wrapper.emitted('close')).toHaveLength(2);

            // Cancelación de gesto limpia desplazamiento sin cerrar
            vi.advanceTimersByTime(100);
            await handle.trigger('pointerdown', { clientY: 10 });
            await handle.trigger('pointermove', { clientY: 30 });
            await handle.trigger('pointercancel');
            expect(wrapper.emitted('dragOffset')?.at(-1)).toEqual([0]);
            expect(wrapper.emitted('close')).toHaveLength(2);

            // Arrastre y eventos huérfanos (< 8 px o sin inicio) no alteran estado ni emiten errores
            vi.advanceTimersByTime(100);
            await handle.trigger('pointermove', { clientY: 99 });
            await handle.trigger('pointerdown', { clientY: 100 });
            await handle.trigger('pointermove', { clientY: 103 });
            await handle.trigger('pointerup');

            // Dos gestos rápidos consecutivos limpian timer pendiente y cancelación touch reinicia desplazamiento
            vi.advanceTimersByTime(100);
            await handle.trigger('touchstart', { touches: [{ clientY: 10 }] });
            await handle.trigger('touchmove', { touches: [{ clientY: 25 }] });
            await handle.trigger('touchcancel');
            expect(wrapper.emitted('dragOffset')?.at(-1)).toEqual([0]);

            await handle.trigger('touchstart', { touches: [{ clientY: 10 }] });
            await handle.trigger('touchmove', { touches: [{ clientY: 25 }] });
            await handle.trigger('touchend');
            await handle.trigger('pointerdown', { clientY: 10 });
            await handle.trigger('pointermove', { clientY: 25 });
            await handle.trigger('pointerup');

            await wrapper.setProps({ hideOnDesktop: 'sm' });
            expect(handle.classes()).toContain('sm:hidden');

            await wrapper.setProps({ hideOnDesktop: 'md' });
            expect(handle.classes()).toContain('md:hidden');

            await wrapper.setProps({ hideOnDesktop: 'desktop' });
            expect(handle.classes()).toContain('desktop:hidden');
            expect(handle.classes()).toContain('short:hidden');

            wrapper.unmount();
        });
    });

    describe('UT-UI-SHEET-03: BottomSheetDialog.vue', () => {
        it('gestiona apertura/cierre, variantes visuales, bloqueo de scroll por defecto, focus trap y arrastre desde la viñeta', async () => {
            vi.useFakeTimers();
            const wrapper = mount(BottomSheetDialog, {
                attachTo: document.body,
                props: {
                    open: false,
                    labelledBy: 'sheet-demo-title',
                    closeLabel: 'Cerrar diálogo demo',
                    desktopVariant: 'centered',
                    dialogTestId: 'sheet-dialog',
                    backdropTestId: 'sheet-backdrop',
                    panelTestId: 'sheet-panel',
                    handleTestId: 'sheet-handle',
                },
                slots: {
                    default: '<h2 id="sheet-demo-title">Título</h2><button type="button" data-testid="inner-btn">Acción</button>',
                },
            });

            expect(wrapper.find('[data-testid="sheet-dialog"]').exists()).toBe(false);
            expect(getActiveBodyScrollLocks()).toBe(0);

            await wrapper.setProps({ open: true });
            expect(getActiveBodyScrollLocks()).toBe(1);
            expect(document.body.style.overflow).toBe('hidden');
            expect(document.documentElement.style.overflow).toBe('hidden');

            const dialog = wrapper.find('[data-testid="sheet-dialog"]');
            const backdrop = wrapper.find('[data-testid="sheet-backdrop"]');
            expect(dialog.classes()).toContain('overscroll-contain');
            expect(backdrop.classes()).toContain('touch-none');

            const panel = wrapper.find('[data-testid="sheet-panel"]');
            expect(panel.exists()).toBe(true);
            expect(panel.classes()).toContain('lp-modal-panel');
            expect(panel.classes()).toContain('tablet:max-w-[600px]');
            expect(panel.classes()).toContain('desktop:max-w-md');
            expect(panel.classes()).toContain('short:h-[100dvh]');
            expect(panel.classes()).toContain('short:max-h-[100dvh]');

            // Arrastre de la viñeta actualiza transform inline en tiempo real y luego se limpia al soltar
            const handle = wrapper.find('[data-testid="sheet-handle"]');
            await handle.trigger('pointerdown', { clientY: 100 });
            await handle.trigger('pointermove', { clientY: 130 });
            expect(panel.attributes('style')).toContain('translateY(30px)');
            await handle.trigger('pointerup');
            expect(panel.attributes('style') ?? '').not.toContain('translateY');
            vi.advanceTimersByTime(100);

            // Focus trap con Tab desde el último botón regresa al primero (viñeta)
            const innerBtn = wrapper.find('[data-testid="inner-btn"]');
            (innerBtn.element as HTMLElement).focus();
            const tabEv = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true });
            globalThis.dispatchEvent(tabEv);
            expect(tabEv.defaultPrevented).toBe(true);
            expect(document.activeElement).toBe(handle.element);

            // Clic en viñeta y backdrop emiten close
            await handle.trigger('click');
            await wrapper.find('[data-testid="sheet-backdrop"]').trigger('click');
            expect(wrapper.emitted('close')).toHaveLength(2);

            // Escape emite close salvo que otro listener marque defaultPrevented
            const preventedEsc = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
            preventedEsc.preventDefault();
            globalThis.dispatchEvent(preventedEsc);
            expect(wrapper.emitted('close')).toHaveLength(2);

            globalThis.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
            expect(wrapper.emitted('close')).toHaveLength(3);

            // Variantes drawer-right y sheet aplican clases esperadas
            await wrapper.setProps({ desktopVariant: 'drawer-right' });
            expect(wrapper.find('[data-testid="sheet-panel"]').classes()).toContain('lp-drawer-panel');

            await wrapper.setProps({ desktopVariant: 'sheet' });
            expect(wrapper.find('[data-testid="sheet-panel"]').classes()).toContain('lp-sheet-panel');

            // Desmontar abierto restaura document.body.style.overflow y document.documentElement.style.overflow
            wrapper.unmount();
            expect(getActiveBodyScrollLocks()).toBe(0);
            expect(document.body.style.overflow).toBe('');
            expect(document.documentElement.style.overflow).toBe('');
        });

        it('bloquea al montar con open=true, respeta lockBodyScroll=false y evita condiciones de carrera entre dos diálogos', async () => {
            const firstDialog = mount(BottomSheetDialog, {
                attachTo: document.body,
                props: {
                    open: true,
                    labelledBy: 'sheet-first-title',
                    closeLabel: 'Cerrar primer diálogo',
                    dialogTestId: 'sheet-first-dialog',
                },
                slots: { default: '<h2 id="sheet-first-title">Primero</h2>' },
            });

            expect(getActiveBodyScrollLocks()).toBe(1);
            expect(document.body.style.overflow).toBe('hidden');

            const optOutDialog = mount(BottomSheetDialog, {
                attachTo: document.body,
                props: {
                    open: true,
                    lockBodyScroll: false,
                    labelledBy: 'sheet-optout-title',
                    closeLabel: 'Cerrar diálogo sin bloqueo',
                    dialogTestId: 'sheet-optout-dialog',
                },
                slots: { default: '<h2 id="sheet-optout-title">Opt-out</h2>' },
            });

            // El diálogo con opt-out no suma un token adicional
            expect(getActiveBodyScrollLocks()).toBe(1);
            optOutDialog.unmount();
            expect(getActiveBodyScrollLocks()).toBe(1);
            expect(document.body.style.overflow).toBe('hidden');

            // Un segundo diálogo superpuesto mantiene el bloqueo cuando el primero se cierra
            const secondDialog = mount(BottomSheetDialog, {
                attachTo: document.body,
                props: {
                    open: true,
                    labelledBy: 'sheet-second-title',
                    closeLabel: 'Cerrar segundo diálogo',
                    dialogTestId: 'sheet-second-dialog',
                },
                slots: { default: '<h2 id="sheet-second-title">Segundo</h2>' },
            });

            expect(getActiveBodyScrollLocks()).toBe(2);
            await firstDialog.setProps({ open: false });
            expect(getActiveBodyScrollLocks()).toBe(1);
            expect(document.body.style.overflow).toBe('hidden');
            expect(document.documentElement.style.overflow).toBe('hidden');

            // Cambiar dinámicamente lockBodyScroll a false libera solo el token del diálogo activo
            await secondDialog.setProps({ lockBodyScroll: false });
            expect(getActiveBodyScrollLocks()).toBe(0);
            expect(document.body.style.overflow).toBe('');
            expect(document.documentElement.style.overflow).toBe('');

            firstDialog.unmount();
            secondDialog.unmount();
        });
    });

    describe('UT-UI-SHEET-05: bodyScrollLock.ts (bloqueo con conteo de referencias)', () => {
        it('administra múltiples tokens en orden solapado y garantiza liberación idempotente', () => {
            document.body.style.overflow = 'auto';
            document.documentElement.style.overflow = 'scroll';

            // Orden: abrir A -> abrir B -> cerrar A -> cerrar B
            const releaseA = acquireBodyScrollLock();
            expect(getActiveBodyScrollLocks()).toBe(1);
            expect(document.body.style.overflow).toBe('hidden');
            expect(document.documentElement.style.overflow).toBe('hidden');

            const releaseB = acquireBodyScrollLock();
            expect(getActiveBodyScrollLocks()).toBe(2);

            releaseA();
            releaseA(); // Llamada duplicada idempotente no debe liberar a B
            expect(getActiveBodyScrollLocks()).toBe(1);
            expect(document.body.style.overflow).toBe('hidden');

            releaseB();
            expect(getActiveBodyScrollLocks()).toBe(0);
            expect(document.body.style.overflow).toBe('auto');
            expect(document.documentElement.style.overflow).toBe('scroll');

            // Orden secuencial sin fuga: abrir C -> cerrar C -> abrir D -> cerrar D
            const releaseC = acquireBodyScrollLock();
            releaseC();
            const releaseD = acquireBodyScrollLock();
            expect(getActiveBodyScrollLocks()).toBe(1);
            expect(document.body.style.overflow).toBe('hidden');
            releaseD();
            expect(document.body.style.overflow).toBe('auto');
            expect(document.documentElement.style.overflow).toBe('scroll');
        });

        it('compensa el ancho de la barra de scroll y lo restaura incluso con padding previo', () => {
            const innerWidthDesc = Object.getOwnPropertyDescriptor(window, 'innerWidth');
            const clientWidthDesc = Object.getOwnPropertyDescriptor(
                document.documentElement,
                'clientWidth'
            );

            try {
                Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
                Object.defineProperty(document.documentElement, 'clientWidth', {
                    configurable: true,
                    value: 1265,
                });

                // Caso 1: sin paddingRight previo -> asigna 15px
                const releaseNoPad = acquireBodyScrollLock();
                expect(document.body.style.paddingRight).toBe('15px');
                releaseNoPad();
                expect(document.body.style.paddingRight).toBe('');

                // Caso 2: con paddingRight previo -> preserva con calc() y luego restaura
                document.body.style.paddingRight = '8px';
                const releaseWithPad = acquireBodyScrollLock();
                expect(document.body.style.paddingRight).toBe('calc(8px + 15px)');
                resetBodyScrollLocks();
                expect(getActiveBodyScrollLocks()).toBe(0);
                expect(document.body.style.paddingRight).toBe('8px');
                releaseWithPad();
                resetBodyScrollLocks(); // No-op seguro cuando ya está en 0
            } finally {
                if (innerWidthDesc) {
                    Object.defineProperty(window, 'innerWidth', innerWidthDesc);
                }
                if (clientWidthDesc) {
                    Object.defineProperty(
                        document.documentElement,
                        'clientWidth',
                        clientWidthDesc
                    );
                }
            }
        });
    });

    describe('UT-UI-SHEET-04: userMessages.ts y validatePriceRange', () => {
        it('mantiene mensajes naturales sin símbolos técnicos y valida montos/rangos de precio', () => {
            const staticMessages = [
                PRICE_FILTER_MESSAGES.invalidAmount,
                PRICE_FILTER_MESSAGES.minGreaterThanMax,
                REVIEW_MESSAGES.invalidProduct,
                REVIEW_MESSAGES.ratingRequired,
                REVIEW_MESSAGES.ratingRange,
                REVIEW_MESSAGES.ratingDuplicate,
                REVIEW_MESSAGES.ratingSaveError,
                REVIEW_MESSAGES.ratingNetworkError,
                REVIEW_MESSAGES.commentEmpty,
                REVIEW_MESSAGES.commentTooShort(3),
                REVIEW_MESSAGES.commentTooLong(500),
                REVIEW_MESSAGES.commentSaveError,
                REVIEW_MESSAGES.commentNetworkError,
                STOCK_MESSAGES.fetchError,
            ];

            for (const msg of staticMessages) {
                expect(msg.length).toBeGreaterThan(10);
                expect(msg).not.toMatch(/<=|>=|\[1,\s*5\]|productoId|userId/i);
            }

            expect(validatePriceRange(200, 50)).toBe(PRICE_FILTER_MESSAGES.minGreaterThanMax);
            expect(validatePriceRange(-5, 50)).toBe(PRICE_FILTER_MESSAGES.invalidAmount);
            expect(validatePriceRange(10, 'abc')).toBe(PRICE_FILTER_MESSAGES.invalidAmount);
            expect(validatePriceRange(20, 100)).toBeNull();
            expect(validatePriceRange('', '')).toBeNull();
        });
    });
});
