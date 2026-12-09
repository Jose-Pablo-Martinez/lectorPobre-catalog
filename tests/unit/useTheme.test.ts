/**
 * @file useTheme.test.ts
 * @description Pruebas unitarias para el composable useTheme y la integración de tokens de Dark Mode (RF-15).
 * @satisfies RF-15, RNF-05
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    initTheme,
    isDomDarkThemeActive,
    setTheme,
    THEME_STORAGE_KEY,
    toggleTheme,
    useTheme,
} from '~/composables/useTheme';
import {
    PALETA_DARK_BASE,
    resolverTokensPaleta,
} from '~/plugins/palette';

describe('useTheme: Gestión del Modo Oscuro (RF-15, RNF-05)', () => {
    beforeEach(() => {
        localStorage.clear();
        document.documentElement.classList.remove('dark');
        setTheme(false);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('inicia desactivado por defecto (modo claro)', () => {
        const { isDark } = useTheme();
        expect(isDark.value).toBe(false);
        expect(document.documentElement.classList.contains('dark')).toBe(false);
    });

    it('conmuta a modo oscuro al llamar toggleTheme() y persiste en localStorage', () => {
        const { isDark } = useTheme();
        expect(isDark.value).toBe(false);

        toggleTheme();
        expect(isDark.value).toBe(true);
        expect(document.documentElement.classList.contains('dark')).toBe(true);
        expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

        toggleTheme();
        expect(isDark.value).toBe(false);
        expect(document.documentElement.classList.contains('dark')).toBe(false);
        expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    });

    it('suprime transiciones con theme-switching en toggleTheme() y la retira tras 2 frames de rAF', () => {
        const queuedCallbacks: FrameRequestCallback[] = [];
        vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
            queuedCallbacks.push(cb);
            return queuedCallbacks.length;
        });
        const cancelSpy = vi.fn();
        vi.stubGlobal('cancelAnimationFrame', cancelSpy);

        toggleTheme();
        expect(document.documentElement.classList.contains('dark')).toBe(true);
        expect(document.documentElement.classList.contains('theme-switching')).toBe(true);

        // Si se vuelve a alternar antes de completar los frames, cancela el rAF previo
        cancelSpy.mockClear();
        toggleTheme();
        expect(cancelSpy).toHaveBeenCalledTimes(1);
        expect(document.documentElement.classList.contains('dark')).toBe(false);
        expect(document.documentElement.classList.contains('theme-switching')).toBe(true);

        // Ejecutar el primer y segundo rAF limpia theme-switching
        queuedCallbacks.at(-1)?.(16);
        expect(document.documentElement.classList.contains('theme-switching')).toBe(true);
        queuedCallbacks.at(-1)?.(32);
        expect(document.documentElement.classList.contains('theme-switching')).toBe(false);

        // Fallback cuando requestAnimationFrame no existe en el entorno
        vi.stubGlobal('requestAnimationFrame', undefined);
        toggleTheme();
        expect(document.documentElement.classList.contains('theme-switching')).toBe(false);
    });

    it('establece explícitamente el tema con setTheme()', () => {
        const { isDark } = useTheme();

        setTheme(true);
        expect(isDark.value).toBe(true);
        expect(document.documentElement.classList.contains('dark')).toBe(true);
        expect(isDomDarkThemeActive()).toBe(true);

        setTheme(false);
        expect(isDark.value).toBe(false);
        expect(document.documentElement.classList.contains('dark')).toBe(false);
        expect(isDomDarkThemeActive()).toBe(false);
    });

    it('resolverTokensPaleta aplica tokens oscuros sin alterar los colores de marca de Sanity', () => {
        // En modo claro (isDark = false)
        const tokensClaro = resolverTokensPaleta({ paletaActiva: 'cenote' }, false);
        expect(tokensClaro['--color-brand-primario']).toBe('#0f766e');
        expect(tokensClaro['--color-brand-fondo']).toBe('#f0fdfa');
        expect(tokensClaro['--color-brand-texto']).toBe('#0f172a');

        // En modo oscuro (isDark = true)
        const tokensOscuro = resolverTokensPaleta({ paletaActiva: 'cenote' }, true);
        // El color primario de la paleta se preserva
        expect(tokensOscuro['--color-brand-primario']).toBe('#0f766e');
        // El fondo y texto cambian a la escala de elevación oscura sin negros puros
        expect(tokensOscuro['--color-brand-fondo']).toBe(PALETA_DARK_BASE['--color-brand-fondo']);
        expect(tokensOscuro['--color-brand-texto']).toBe(PALETA_DARK_BASE['--color-brand-texto']);
        expect(tokensOscuro['--color-brand-fondo']).not.toBe('#000000');
    });

    it('preserva paridad SSR/hidratación en useTheme() y sincroniza localStorage solo al llamar initTheme()', () => {
        localStorage.setItem(THEME_STORAGE_KEY, 'dark');

        const { isDark, initialized } = useTheme();
        // Antes de onMounted/initTheme(), debe coincidir con el estado SSR (false)
        expect(isDark.value).toBe(false);
        expect(document.documentElement.classList.contains('dark')).toBe(false);

        // Tras inicializar en montaje, aplica la preferencia persistida
        initTheme();
        expect(initialized.value).toBe(true);
        expect(isDark.value).toBe(true);
        expect(document.documentElement.classList.contains('dark')).toBe(true);

        // Si localStorage está vacío o en claro, initTheme() mantiene/restaura modo claro
        localStorage.setItem(THEME_STORAGE_KEY, 'light');
        initTheme();
        expect(isDark.value).toBe(false);
        expect(document.documentElement.classList.contains('dark')).toBe(false);

        localStorage.removeItem(THEME_STORAGE_KEY);
        initTheme();
        expect(isDark.value).toBe(false);
        expect(document.documentElement.classList.contains('dark')).toBe(false);
    });
});

