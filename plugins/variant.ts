/**
 * @file variant.ts
 * @description Plugin de Nuxt ejecutado en build time / SSR para aplicar la clase de variante
 * visual (`variante-clasico`, `variante-moderno`, `variante-minimalista`) en el elemento `<html>`
 * y configurar opcionalmente el patrón decorativo repetitivo desde `configuracionGlobal`.
 * @satisfies RF-16
 */

import { buildSanityImageUrl, fetchGlobalConfigSafe } from '~/composables/useSanityImage';
import type { ConfiguracionGlobal } from '~/types/sanity';

export const VARIANTES_PERMITIDAS = ['clasico', 'moderno', 'minimalista'] as const;
export type VarianteVisual = (typeof VARIANTES_PERMITIDAS)[number];

/**
 * Devuelve la clase CSS de variante visual válida para aplicar en `<html>`.
 * Si el valor no es reconocido, retorna `'variante-moderno'` por defecto.
 *
 * @param variante Valor configurado en `configuracionGlobal.varianteVisual`.
 * @returns Clase CSS (`'variante-clasico' | 'variante-moderno' | 'variante-minimalista'`).
 */
export function resolverClaseVariante(variante?: string | null): string {
    const limpio = (variante ?? '').trim();
    if (VARIANTES_PERMITIDAS.includes(limpio as VarianteVisual)) {
        return `variante-${limpio}`;
    }
    return 'variante-moderno';
}

export interface VariantPluginDeps {
    fetchConfig?: () => Promise<Partial<ConfiguracionGlobal> | null>;
    applyHead?: (headObj: {
        htmlAttrs: { class: string };
        style?: Array<{ innerHTML: string; id?: string }>;
    }) => void;
    runWithContext?: (fn: () => void) => unknown;
}

/**
 * Devuelve la configuración de Sanity projectId y dataset si están disponibles.
 */
function extraerSanityConfig(): { projectId?: string; dataset?: string } {
    try {
        if (typeof useSanity === 'undefined') {
            return {};
        }
        const s = useSanity();
        const cfg = s?.client?.config ? s.client.config() : s?.config;
        return {
            projectId: cfg?.projectId,
            dataset: cfg?.dataset,
        };
    } catch {
        return {};
    }
}

/**
 * Resuelve los estilos de patrón decorativo si está activo en la configuración.
 */
export function resolverEstilosPatron(
    configData?: Partial<ConfiguracionGlobal> | null
): Array<{ innerHTML: string; id?: string }> {
    if (!configData?.patronDecorativoActivo || !configData.patronDecorativo) {
        return [];
    }

    const { projectId, dataset } = extraerSanityConfig();
    const urlPatron = buildSanityImageUrl(
        configData.patronDecorativo,
        projectId,
        dataset,
        { width: 240 }
    );

    if (!urlPatron) {
        return [];
    }

    return [
        {
            id: 'lector-pobre-patron-decorativo',
            innerHTML: `:root { --bg-patron-decorativo: url("${urlPatron}"); }`,
        },
    ];
}

async function aplicarHead(
    headPayload: {
        htmlAttrs: { class: string };
        style?: Array<{ innerHTML: string; id?: string }>;
    },
    applyHeadFn?: VariantPluginDeps['applyHead'],
    runWithContextFn?: VariantPluginDeps['runWithContext']
): Promise<void> {
    if (applyHeadFn) {
        applyHeadFn(headPayload);
    } else if (typeof useHead !== 'undefined') {
        const inject = () => {
            useHead(headPayload);
        };
        if (runWithContextFn) {
            await runWithContextFn(inject);
        } else {
            inject();
        }
    }
}

/**
 * Ejecuta la lógica de inicialización de variante visual con dependencias inyectables.
 */
export async function ejecutarPluginVariante(
    deps: VariantPluginDeps = {}
): Promise<{ claseVariante: string; estilosExtra: Array<{ innerHTML: string; id?: string }> }> {
    const configData = await fetchGlobalConfigSafe(
        'varianteVisual, patronDecorativoActivo, patronDecorativo',
        deps.fetchConfig
    );

    const claseVariante = resolverClaseVariante(configData?.varianteVisual);
    const estilosExtra = resolverEstilosPatron(configData);

    const headPayload = {
        htmlAttrs: { class: claseVariante },
        ...(estilosExtra.length > 0 ? { style: estilosExtra } : {}),
    };

    await aplicarHead(headPayload, deps.applyHead, deps.runWithContext);

    if (typeof document !== 'undefined') {
        VARIANTES_PERMITIDAS.forEach((v) => {
            document.documentElement.classList.remove(`variante-${v}`);
        });
        document.documentElement.classList.add(claseVariante);
    }

    return { claseVariante, estilosExtra };
}

/**
 * Indica si el elemento raíz `<html>` ya cuenta con una clase de variante aplicada en SSG/SSR.
 */
export function hasHydratedVariantClass(): boolean {
    if (typeof document === 'undefined') {
        return false;
    }
    return VARIANTES_PERMITIDAS.some((v) =>
        document.documentElement.classList.contains(`variante-${v}`)
    );
}

export default typeof defineNuxtPlugin !== 'undefined'
    ? defineNuxtPlugin(async (nuxtApp) => {
          const runWithContext =
              typeof nuxtApp?.runWithContext === 'function'
                  ? (fn: () => void) => nuxtApp.runWithContext(fn)
                  : undefined;

          if (hasHydratedVariantClass()) {
              return;
          }
          if (typeof window !== 'undefined') {
              // Refrescar en segundo plano en cliente sin bloquear el primer render en redes lentas
              void ejecutarPluginVariante({ runWithContext }).catch(() => null);
              return;
          }
          await ejecutarPluginVariante({ runWithContext });
      })
    : ejecutarPluginVariante;
