/**
 * @file palette.ts
 * @description Plugin de Nuxt ejecutado en build time / SSR para inyectar los tokens CSS
 * de la paleta de colores activa configurada en Sanity Studio (`configuracionGlobal.paletaActiva`).
 * Soporta las 5 paletas mexicanas predefinidas (`identidad`, `cenote`, `luchaLibre`,
 * `nocheFiesta`, `meridaPastel`) más la paleta `custom` con valores hexadecimales individuales.
 * @satisfies RF-15
 */

import { fetchGlobalConfigSafe } from '~/composables/useSanityImage';
import type { ConfiguracionGlobal } from '~/types/sanity';

export const PALETA_IDENTIDAD: Readonly<Record<string, string>> = {
    '--color-brand-primario': '#e4007c',
    '--color-brand-secundario': '#0073a8',
    '--color-brand-acento': '#ffd000',
    '--color-brand-fondo': '#edf8f1',
    '--color-brand-texto': '#18181b',
};

export const PALETA_DARK_BASE: Readonly<Record<string, string>> = {
    '--color-brand-fondo': '#0f1217',
    '--color-brand-texto': '#f1f5f9',
};

export const PALETAS_PREDEFINIDAS: Record<string, Record<string, string>> = {
    identidad: { ...PALETA_IDENTIDAD },
    cenote: {
        '--color-brand-primario': '#0f766e',
        '--color-brand-secundario': '#0284c7',
        '--color-brand-acento': '#eab308',
        '--color-brand-fondo': '#f0fdfa',
        '--color-brand-texto': '#0f172a',
    },
    luchaLibre: {
        '--color-brand-primario': '#dc2626',
        '--color-brand-secundario': '#2563eb',
        '--color-brand-acento': '#f59e0b',
        '--color-brand-fondo': '#fffdf7',
        '--color-brand-texto': '#1c1917',
    },
    nocheFiesta: {
        '--color-brand-primario': '#6d28d9',
        '--color-brand-secundario': '#c2410c',
        '--color-brand-acento': '#eab308',
        '--color-brand-fondo': '#faf5ff',
        '--color-brand-texto': '#1e1b4b',
    },
    meridaPastel: {
        '--color-brand-primario': '#be185d',
        '--color-brand-secundario': '#047857',
        '--color-brand-acento': '#d97706',
        '--color-brand-fondo': '#fcf9f6',
        '--color-brand-texto': '#1c1917',
    },
};

const FUNC_WRAPPER_REGEX = /^(?:rgb|hsl)a?\(([^()]{1,50})\)$/i;
const NUM_ARG_REGEX = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:deg|%)?$/i;
const UNSAFE_CSS_CHARS_REGEX = /[<>{};\\]/;

function esFuncionColorSegura(clean: string): boolean {
    const match = FUNC_WRAPPER_REGEX.exec(clean);
    const inner = match?.[1]?.trim();
    if (!inner || !/^[0-9a-zA-Z.,%/\s-]+$/.test(inner)) {
        return false;
    }
    const args = inner.split(/[\s,/]+/).filter(Boolean);
    if (args.length < 3 || args.length > 4) {
        return false;
    }
    return args.every((arg) => NUM_ARG_REGEX.test(arg));
}

/**
 * Normaliza y valida un código de color hexadecimal o función CSS segura.
 * Soporta entradas con o sin '#' (ej: 'e4007c' -> '#e4007c', '#e4007c' -> '#e4007c').
 * Si el valor no es un color válido, retorna el fallback seguro (prevención de inyección CSS/HTML V-05).
 *
 * @param customValue Valor ingresado por el usuario o API.
 * @param fallbackValue Valor de respaldo garantizado.
 */
export function normalizarHexToken(
    customValue: string | undefined | null,
    fallbackValue: string
): string {
    if (!customValue) return fallbackValue;
    const clean = customValue.trim();
    if (!clean || UNSAFE_CSS_CHARS_REGEX.test(clean)) return fallbackValue;

    // Acepta formato hex sin '#' (ej: "e4007c" o "fff")
    if (/^[0-9a-fA-F]{3,8}$/.test(clean)) {
        return `#${clean}`;
    }

    // Acepta formato hex con '#' (ej: "#e4007c" o "#fff")
    if (/^#[0-9a-fA-F]{3,8}$/.test(clean)) {
        return clean;
    }

    // Acepta únicamente formatos funcionales numéricos seguros de CSS (rgb, rgba, hsl, hsla)
    if (esFuncionColorSegura(clean)) {
        return clean;
    }

    return fallbackValue;
}

/**
 * Resuelve el mapa de custom properties CSS correspondiente a la configuración global de Sanity.
 * Si la paleta es `'custom'`, emplea los campos `paletaCustom*` con normalización segura y respaldo en `identidad`.
 *
 * @param config Configuración global parcial o nula.
 * @returns Mapa de variables CSS `--color-brand-*`.
 */
export function resolverTokensPaleta(
    config?: Partial<ConfiguracionGlobal> | null,
    isDark = false
): Record<string, string> {
    const nombrePaleta = config?.paletaActiva ?? 'identidad';

    let tokens: Record<string, string>;
    if (nombrePaleta === 'custom') {
        tokens = {
            '--color-brand-primario': normalizarHexToken(
                config?.paletaCustomPrimario,
                PALETA_IDENTIDAD['--color-brand-primario']
            ),
            '--color-brand-secundario': normalizarHexToken(
                config?.paletaCustomSecundario,
                PALETA_IDENTIDAD['--color-brand-secundario']
            ),
            '--color-brand-acento': normalizarHexToken(
                config?.paletaCustomAcento,
                PALETA_IDENTIDAD['--color-brand-acento']
            ),
            '--color-brand-fondo': normalizarHexToken(
                config?.paletaCustomFondo,
                PALETA_IDENTIDAD['--color-brand-fondo']
            ),
            '--color-brand-texto': normalizarHexToken(
                config?.paletaCustomTexto,
                PALETA_IDENTIDAD['--color-brand-texto']
            ),
        };
    } else {
        tokens = { ...(PALETAS_PREDEFINIDAS[nombrePaleta] ?? PALETA_IDENTIDAD) };
    }

    if (isDark) {
        tokens['--color-brand-fondo'] = PALETA_DARK_BASE['--color-brand-fondo'];
        tokens['--color-brand-texto'] = PALETA_DARK_BASE['--color-brand-texto'];
    }

    return tokens;
}

/**
 * Convierte un mapa de tokens CSS en la regla `:root { ... }` para inyectar en el `<head>`,
 * descartando cualquier clave o valor con caracteres peligrosos de ruptura CSS/HTML (V-05).
 */
export function generarCssVariablesRoot(tokens: Record<string, string>): string {
    const declarations = Object.entries(tokens)
        .filter(([k, v]) => k.startsWith('--color-') && !UNSAFE_CSS_CHARS_REGEX.test(v))
        .map(([k, v]) => `${k}:${v}`)
        .join(';');
    return `:root { ${declarations} }`;
}

export interface PalettePluginDeps {
    fetchConfig?: () => Promise<Partial<ConfiguracionGlobal> | null>;
    applyHead?: (headObj: { style: Array<{ innerHTML: string; id?: string }> }) => void;
    runWithContext?: (fn: () => void) => unknown;
}

/**
 * Ejecuta la lógica de inicialización de paleta con dependencias inyectables para pruebas.
 */
function applyChangedCssVars(tokens: Record<string, string>): void {
    if (typeof document === 'undefined') return;
    const rootStyle = document.documentElement.style;
    for (const [key, value] of Object.entries(tokens)) {
        if (rootStyle.getPropertyValue(key) !== value) {
            rootStyle.setProperty(key, value);
        }
    }
}

function applyStoredDarkThemeQuickly(): void {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    try {
        if (localStorage.getItem('lp:theme') !== 'dark') return;
        document.documentElement.classList.add('dark');
        applyChangedCssVars(PALETA_DARK_BASE);
    } catch {
        // Ignorar si localStorage no está disponible
    }
}

export async function ejecutarPluginPaleta(deps: PalettePluginDeps = {}): Promise<string> {
    const configData = await fetchGlobalConfigSafe(
        'paletaActiva, paletaCustomPrimario, paletaCustomSecundario, paletaCustomAcento, paletaCustomFondo, paletaCustomTexto',
        deps.fetchConfig
    );

    let isDark = false;
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        try {
            isDark = localStorage.getItem('lp:theme') === 'dark';
        } catch {
            isDark = false;
        }
    }

    const tokens = resolverTokensPaleta(configData, isDark);
    const cssRule = generarCssVariablesRoot(tokens);

    const headPayload = { style: [{ innerHTML: cssRule, id: 'lector-pobre-palette' }] };
    if (deps.applyHead) {
        deps.applyHead(headPayload);
    } else if (typeof useHead !== 'undefined') {
        const inject = () => {
            useHead(headPayload);
        };
        if (deps.runWithContext) {
            await deps.runWithContext(inject);
        } else {
            inject();
        }
    }

    if (typeof document !== 'undefined') {
        if (isDark) {
            document.documentElement.classList.add('dark');
        }
        applyChangedCssVars(tokens);
    }

    return cssRule;
}

/**
 * Indica si el documento HTML ya cuenta con los tokens de paleta inyectados durante SSG/SSR.
 */
export function hasHydratedPaletteStyle(): boolean {
    return typeof document !== 'undefined' && Boolean(document.getElementById('lector-pobre-palette'));
}

export default typeof defineNuxtPlugin !== 'undefined'
    ? defineNuxtPlugin(async (nuxtApp) => {
          const runWithContext =
              typeof nuxtApp?.runWithContext === 'function'
                  ? (fn: () => void) => nuxtApp.runWithContext(fn)
                  : undefined;

          if (hasHydratedPaletteStyle()) {
              applyStoredDarkThemeQuickly();
              return;
          }
          if (typeof window !== 'undefined') {
              // En cliente no bloquear la hidratación ni el primer render con peticiones de red en 3G
              applyStoredDarkThemeQuickly();
              void ejecutarPluginPaleta({ runWithContext }).catch(() => null);
              return;
          }
          await ejecutarPluginPaleta({ runWithContext });
      })
    : ejecutarPluginPaleta;
