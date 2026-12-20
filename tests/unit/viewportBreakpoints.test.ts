/**
 * @file viewportBreakpoints.test.ts
 * @description Pruebas unitarias de las constantes y helper SSR-safe `isDesktopViewport`
 * que unifican el umbral de escritorio (`>= 1024×540 px`) entre CSS y lógica JS.
 * @satisfies UT-RESP-01, RNF-05
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    DESKTOP_KEYBOARD_MEDIA_QUERY,
    DESKTOP_MEDIA_QUERY,
    DESKTOP_MIN_HEIGHT_PX,
    DESKTOP_MIN_WIDTH_PX,
    SHORT_VIEWPORT_MAX_HEIGHT_PX,
    SHORT_VIEWPORT_MEDIA_QUERY,
    isDesktopViewport,
} from '~/composables/ui/viewportBreakpoints';

const originalWidthDesc = Object.getOwnPropertyDescriptor(window, 'innerWidth');
const originalHeightDesc = Object.getOwnPropertyDescriptor(window, 'innerHeight');

function setViewportSize(width: number, height: number): void {
    Object.defineProperty(window, 'innerWidth', {
        value: width,
        writable: true,
        configurable: true,
    });
    Object.defineProperty(window, 'innerHeight', {
        value: height,
        writable: true,
        configurable: true,
    });
}

describe('UT-RESP-01: viewportBreakpoints.ts', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        if (originalWidthDesc) {
            Object.defineProperty(window, 'innerWidth', originalWidthDesc);
        }
        if (originalHeightDesc) {
            Object.defineProperty(window, 'innerHeight', originalHeightDesc);
        }
    });

    it('expone constantes y media queries alineadas con tailwind.config.ts', () => {
        expect(DESKTOP_MIN_WIDTH_PX).toBe(1024);
        expect(DESKTOP_MIN_HEIGHT_PX).toBe(540);
        expect(SHORT_VIEWPORT_MAX_HEIGHT_PX).toBe(500);
        expect(DESKTOP_MEDIA_QUERY).toBe('(min-width: 1024px) and (min-height: 540px)');
        expect(SHORT_VIEWPORT_MEDIA_QUERY).toBe('(max-height: 500px)');
        expect(DESKTOP_KEYBOARD_MEDIA_QUERY).toBe(
            '(min-width: 1024px) and (min-height: 540px) and (hover: hover) and (pointer: fine)'
        );
    });

    it('retorna false en móvil vertical, móvil horizontal, tabletas y pantallas ultra-anchas cortas', () => {
        const nonDesktopCases: Array<[number, number]> = [
            [360, 800],
            [844, 390],
            [915, 412],
            [1100, 420],
            [1024, 500],
            [1024, 539],
            [768, 1024],
            [820, 1180],
            [1023, 900],
        ];

        for (const [width, height] of nonDesktopCases) {
            setViewportSize(width, height);
            expect(isDesktopViewport()).toBe(false);
        }
    });

    it('retorna true en la frontera exacta de escritorio (1024×540) y en desktop estándar (1280×800)', () => {
        setViewportSize(1024, 540);
        expect(isDesktopViewport()).toBe(true);

        setViewportSize(1280, 800);
        expect(isDesktopViewport()).toBe(true);
    });

    it('retorna false de forma segura en entorno SSR cuando window no está definido', () => {
        vi.stubGlobal('window', undefined);
        expect(isDesktopViewport()).toBe(false);
    });
});
