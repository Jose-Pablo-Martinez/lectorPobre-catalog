/**
 * @file globalConfig.ts
 * @description Fábricas tipadas para el singleton `configuracionGlobal` de Sanity.
 * @satisfies RF-05, RF-15, RF-16, RF-17, RF-19, RF-23
 */

import type { ConfiguracionGlobal } from '~/types/sanity';

const FIXTURE_TIMESTAMP = '2026-01-01T00:00:00Z';

/**
 * Construye una configuración global completa para pruebas de catálogo, paletas y búsqueda.
 */
export function buildGlobalConfig(
    overrides: Partial<ConfiguracionGlobal> = {}
): ConfiguracionGlobal {
    return {
        _id: 'test-fixture-global-config',
        _type: 'configuracionGlobal',
        _createdAt: FIXTURE_TIMESTAMP,
        _updatedAt: FIXTURE_TIMESTAMP,
        _rev: '1',
        nombreSitio: 'Lector Pobre',
        numeroWhatsApp: '5219991234567',
        mensajeWhatsApp: 'Hola, me interesa cotizar {{nombre}} ({{precio}}).',
        urlInstagram: 'https://www.instagram.com/lector_pobre',
        urlFacebook: 'https://www.facebook.com/profile.php?id=61594042757515',
        urlYouTube: 'https://www.youtube.com/@lectorpobre',
        paletaActiva: 'identidad',
        varianteVisual: 'moderno',
        patronDecorativoActivo: false,
        umbralStockBajo: 5,
        productosPorPagina: 24,
        criterioOrdenDefault: 'aleatorio',
        sinonimos: [
            { _key: 'syn-1', terminos: ['llavero', 'colgante', 'keychain'] },
            { _key: 'syn-2', terminos: ['sticker', 'calcomanía', 'calca'] },
        ],
        ...overrides,
    } satisfies ConfiguracionGlobal;
}

/**
 * Construye una configuración global mínima válida sin sinónimos ni URLs opcionales.
 */
export function buildMinimalGlobalConfig(
    overrides: Partial<ConfiguracionGlobal> = {}
): ConfiguracionGlobal {
    return buildGlobalConfig({
        sinonimos: undefined,
        urlInstagram: undefined,
        urlFacebook: undefined,
        urlTikTok: undefined,
        urlYouTube: undefined,
        ...overrides,
    });
}
