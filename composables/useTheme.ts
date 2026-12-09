/**
 * @file useTheme.ts
 * @description Composable para gestión del Modo Oscuro (Dark Mode) en Lector Pobre.
 * Desactivado por defecto (modo claro), con persistencia en localStorage ('lp:theme')
 * y sincronización de clase 'dark' en el elemento raíz (<html>).
 * Funciona en paralelo con la paleta activa configurada por el administrador en Sanity.
 * @satisfies RF-15, RNF-05
 */

import { readonly, ref } from 'vue';
import {
    readLocalStorageSafe,
    writeLocalStorageSafe,
} from '~/composables/useRecentlyViewed';

export const THEME_STORAGE_KEY = 'lp:theme';

// Estado singleton reactivo compartido entre todas las instancias del composable
const isDark = ref<boolean>(false);
const initialized = ref<boolean>(false);

const THEME_SWITCHING_CLASS = 'theme-switching';
let pendingSwitchFrameId: number | null = null;

function cancelPendingSwitchFrame(): void {
    if (
        pendingSwitchFrameId !== null &&
        typeof globalThis.cancelAnimationFrame === 'function'
    ) {
        globalThis.cancelAnimationFrame(pendingSwitchFrameId);
    }
    pendingSwitchFrameId = null;
}

function scheduleThemeSwitchCleanup(root: HTMLElement): void {
    cancelPendingSwitchFrame();
    if (typeof globalThis.requestAnimationFrame !== 'function') {
        root.classList.remove(THEME_SWITCHING_CLASS);
        return;
    }
    pendingSwitchFrameId = globalThis.requestAnimationFrame(() => {
        pendingSwitchFrameId = globalThis.requestAnimationFrame(() => {
            root.classList.remove(THEME_SWITCHING_CLASS);
            pendingSwitchFrameId = null;
        });
    });
}

function applyThemeClass(dark: boolean, suppressTransitions = false): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (suppressTransitions) {
        root.classList.add(THEME_SWITCHING_CLASS);
    }
    if (dark) {
        root.classList.add('dark');
    } else {
        root.classList.remove('dark');
    }
    if (suppressTransitions) {
        scheduleThemeSwitchCleanup(root);
    }
}

/**
 * Indica si el elemento raíz `<html>` ya posee la clase `.dark` aplicada en DOM
 * (por ejemplo desde el script síncrono pre-pintado antes de montar `onMounted`).
 */
export function isDomDarkThemeActive(): boolean {
    return (
        typeof document !== 'undefined' &&
        document.documentElement.classList.contains('dark')
    );
}

/**
 * Inicializa el tema leyendo la preferencia almacenada en localStorage.
 * Por defecto está desactivado (modo claro).
 */
export function initTheme(): void {
    const saved = readLocalStorageSafe(THEME_STORAGE_KEY);
    const shouldBeDark = saved === 'dark';
    isDark.value = shouldBeDark;
    applyThemeClass(shouldBeDark);
    initialized.value = true;
}

/**
 * Alterna el tema actual entre claro y oscuro, persistiendo el cambio en localStorage.
 */
export function toggleTheme(): void {
    const next = !isDark.value;
    applyThemeClass(next, true);
    isDark.value = next;
    writeLocalStorageSafe(THEME_STORAGE_KEY, next ? 'dark' : 'light');
}

/**
 * Establece explícitamente el tema activo (claro u oscuro).
 *
 * @param dark True para modo oscuro, false para modo claro.
 */
export function setTheme(dark: boolean): void {
    applyThemeClass(dark, true);
    isDark.value = dark;
    writeLocalStorageSafe(THEME_STORAGE_KEY, dark ? 'dark' : 'light');
}

/**
 * Hook composable para acceder al estado y controles del Modo Oscuro.
 * No lee localStorage de forma síncrona durante setup() para preservar la paridad
 * entre SSR e hidratación inicial en cliente (`isDark === false`); los consumidores
 * sincronizan la preferencia persistida en `onMounted()` invocando `initTheme()`.
 */
export function useTheme() {
    return {
        isDark: readonly(isDark),
        initialized: readonly(initialized),
        toggleTheme,
        setTheme,
        initTheme,
    };
}

