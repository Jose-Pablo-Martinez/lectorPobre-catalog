/**
 * @file palette.test.ts
 * @description Pruebas unitarias del sistema de paletas dinámicas (RF-15).
 * @satisfies UT-VUE-14, UT-VUE-15, RF-15
 */

import { describe, expect, it, vi } from 'vitest';
import defaultPalettePlugin, {
    ejecutarPluginPaleta,
    generarCssVariablesRoot,
    hasHydratedPaletteStyle,
    normalizarHexToken,
    PALETAS_PREDEFINIDAS,
    resolverTokensPaleta,
} from '~/plugins/palette';

describe('UT-VUE-14 & UT-VUE-15: Plugin de Paleta de Colores (RF-15)', () => {
    it('contiene las 5 paletas mexicanas predefinidas con los 5 tokens obligatorios', () => {
        const clavesEsperadas = [
            'identidad',
            'cenote',
            'luchaLibre',
            'nocheFiesta',
            'meridaPastel',
        ];

        for (const clave of clavesEsperadas) {
            const paleta = PALETAS_PREDEFINIDAS[clave];
            expect(paleta).toBeDefined();
            expect(paleta?.['--color-brand-primario']).toMatch(/^#[0-9a-fA-F]{6}$/);
            expect(paleta?.['--color-brand-secundario']).toMatch(/^#[0-9a-fA-F]{6}$/);
            expect(paleta?.['--color-brand-acento']).toMatch(/^#[0-9a-fA-F]{6}$/);
            expect(paleta?.['--color-brand-fondo']).toMatch(/^#[0-9a-fA-F]{6}$/);
            expect(paleta?.['--color-brand-texto']).toMatch(/^#[0-9a-fA-F]{6}$/);
        }
    });

    it('resuelve correctamente una paleta predefinida y usa identidad como fallback', () => {
        const cenoteTokens = resolverTokensPaleta({ paletaActiva: 'cenote' });
        expect(cenoteTokens['--color-brand-primario']).toBe('#0f766e');

        const fallbackTokens = resolverTokensPaleta(null);
        expect(fallbackTokens['--color-brand-primario']).toBe('#e4007c');
    });

    it('resuelve la paleta custom usando los campos hexadecimales personalizados y fallback por campo', () => {
        const customTokens = resolverTokensPaleta({
            paletaActiva: 'custom',
            paletaCustomPrimario: '#112233',
            paletaCustomSecundario: '#445566',
            paletaCustomAcento: '#778899',
            paletaCustomFondo: '#fafafa',
            paletaCustomTexto: '#101010',
        });

        expect(customTokens['--color-brand-primario']).toBe('#112233');
        expect(customTokens['--color-brand-secundario']).toBe('#445566');
        expect(customTokens['--color-brand-acento']).toBe('#778899');
        expect(customTokens['--color-brand-fondo']).toBe('#fafafa');
        expect(customTokens['--color-brand-texto']).toBe('#101010');

        // Soporte de hex sin almohadilla y auto-normalización
        const sinAlmohadilla = resolverTokensPaleta({
            paletaActiva: 'custom',
            paletaCustomPrimario: 'ff0099',
            paletaCustomSecundario: '00aaff',
        });
        expect(sinAlmohadilla['--color-brand-primario']).toBe('#ff0099');
        expect(sinAlmohadilla['--color-brand-secundario']).toBe('#00aaff');

        const partialCustom = resolverTokensPaleta({
            paletaActiva: 'custom',
        });
        expect(partialCustom['--color-brand-primario']).toBe('#e4007c');

        const cssRule = generarCssVariablesRoot(customTokens);
        expect(cssRule).toContain(':root {');
        expect(cssRule).toContain('--color-brand-primario:#112233');
    });

    it('normalizarHexToken maneja entradas válidas, incompletas, formatos funcionales y bloquea inyecciones CSS/HTML (V-05)', () => {
        expect(normalizarHexToken('e4007c', '#000000')).toBe('#e4007c');
        expect(normalizarHexToken('#e4007c', '#000000')).toBe('#e4007c');
        expect(normalizarHexToken('   #fff  ', '#000000')).toBe('#fff');
        expect(normalizarHexToken('rgb(255, 0, 128)', '#000000')).toBe('rgb(255, 0, 128)');
        expect(normalizarHexToken('rgba(0, 0, 0, 0.5)', '#000000')).toBe('rgba(0, 0, 0, 0.5)');
        expect(normalizarHexToken('rgb(255 0 0 / 50%)', '#000000')).toBe('rgb(255 0 0 / 50%)');
        expect(normalizarHexToken('hsl(120, 100%, 50%)', '#000000')).toBe('hsl(120, 100%, 50%)');
        expect(normalizarHexToken('hsla(210deg 50% 40% / .5)', '#000000')).toBe('hsla(210deg 50% 40% / .5)');
        expect(normalizarHexToken('', '#000000')).toBe('#000000');
        expect(normalizarHexToken(undefined, '#000000')).toBe('#000000');
        expect(normalizarHexToken('invalid-color', '#000000')).toBe('#000000');

        // Payloads maliciosos de inyección CSS y ruptura de etiqueta <style> (V-05)
        expect(
            normalizarHexToken('rgb(1)}</style><script>alert(1)</script><style>a{b:c(1)', '#000000')
        ).toBe('#000000');
        expect(
            normalizarHexToken('rgb(0,0,0);} body{display:none} x{y:z(1)', '#000000')
        ).toBe('#000000');
        expect(normalizarHexToken('rgb(1, 2)', '#000000')).toBe('#000000');
        expect(normalizarHexToken('rgb(1, 2, 3, 4, 5)', '#000000')).toBe('#000000');
        expect(normalizarHexToken('rgb(1, var(--x), 3)', '#000000')).toBe('#000000');

        // Defensa en profundidad en generarCssVariablesRoot
        const cssSeguro = generarCssVariablesRoot({
            '--color-brand-primario': '#e4007c',
            '--color-brand-secundario': '#000; } body { display: none',
            'propiedad-invalida': '#ffffff',
        });
        expect(cssSeguro).toBe(':root { --color-brand-primario:#e4007c }');
    });

    it('ejecutarPluginPaleta obtiene la configuración, inyecta CSS y sincroniza el DOM', async () => {
        const applyHead = vi.fn();
        const css = await ejecutarPluginPaleta({
            fetchConfig: async () => ({ paletaActiva: 'nocheFiesta' }),
            applyHead,
        });

        expect(css).toContain('--color-brand-primario:#6d28d9');
        expect(applyHead).toHaveBeenCalledTimes(1);
        expect(document.documentElement.style.getPropertyValue('--color-brand-primario')).toBe('#6d28d9');

        // Si fetchConfig lanza error, aplica identidad por defecto sin fallar
        const cssFallback = await ejecutarPluginPaleta({
            fetchConfig: async () => {
                throw new Error('offline');
            },
            applyHead,
        });
        expect(cssFallback).toContain('--color-brand-primario:#e4007c');
    });

    it('export por defecto es invocable como función o plugin', async () => {
        expect(typeof defaultPalettePlugin).toBe('function');
        const css = await (defaultPalettePlugin as any)({
            fetchConfig: async () => ({ paletaActiva: 'cenote' }),
        });
        expect(css).toContain('--color-brand-primario:#0f766e');
    });

    it('hasHydratedPaletteStyle detecta si la etiqueta de estilo SSG/SSR ya fue inyectada', () => {
        document.getElementById('lector-pobre-palette')?.remove();
        expect(hasHydratedPaletteStyle()).toBe(false);

        const styleEl = document.createElement('style');
        styleEl.id = 'lector-pobre-palette';
        document.head.appendChild(styleEl);

        try {
            expect(hasHydratedPaletteStyle()).toBe(true);
        } finally {
            styleEl.remove();
        }
    });

    it('el plugin Nuxt evita bloquear el arranque cuando la paleta ya está hidratada', async () => {
        vi.resetModules();
        vi.stubGlobal('defineNuxtPlugin', (cb: () => Promise<void>) => cb);
        const styleEl = document.createElement('style');
        styleEl.id = 'lector-pobre-palette';
        document.head.appendChild(styleEl);
        localStorage.setItem('lp:theme', 'dark');

        try {
            const { default: nuxtPlugin } = await import('~/plugins/palette');
            await expect((nuxtPlugin as unknown as () => Promise<void>)()).resolves.toBeUndefined();
            expect(document.documentElement.classList.contains('dark')).toBe(true);

            styleEl.remove();
            await expect((nuxtPlugin as unknown as () => Promise<void>)()).resolves.toBeUndefined();

            // También resiste errores de acceso a localStorage sin bloquear hidratación
            const getItemSpy = vi
                .spyOn(Storage.prototype, 'getItem')
                .mockImplementation(() => {
                    throw new Error('blocked');
                });
            try {
                await expect(
                    (nuxtPlugin as unknown as () => Promise<void>)()
                ).resolves.toBeUndefined();
            } finally {
                getItemSpy.mockRestore();
            }
        } finally {
            styleEl.remove();
            localStorage.removeItem('lp:theme');
            document.documentElement.classList.remove('dark');
            vi.unstubAllGlobals();
            vi.resetModules();
        }
    });

    it('el plugin Nuxt ejecuta la inyección síncrona completa en SSR preservando runWithContext cuando window es undefined', async () => {
        vi.resetModules();
        const useHeadMock = vi.fn();
        const runWithContextMock = vi.fn((fn: () => unknown) => fn());
        vi.stubGlobal('defineNuxtPlugin', (cb: (app: { runWithContext: typeof runWithContextMock }) => Promise<void>) => cb);
        vi.stubGlobal('window', undefined);
        vi.stubGlobal('document', undefined);
        vi.stubGlobal('useHead', useHeadMock);

        try {
            const { default: nuxtPlugin, hasHydratedPaletteStyle: hasHydratedInSsr } = await import(
                '~/plugins/palette'
            );
            expect(hasHydratedInSsr()).toBe(false);
            await expect(
                (nuxtPlugin as unknown as (app: { runWithContext: typeof runWithContextMock }) => Promise<void>)({
                    runWithContext: runWithContextMock,
                })
            ).resolves.toBeUndefined();
            expect(runWithContextMock).toHaveBeenCalledTimes(1);
            expect(useHeadMock).toHaveBeenCalledTimes(1);
        } finally {
            vi.unstubAllGlobals();
            vi.resetModules();
        }
    });
});
