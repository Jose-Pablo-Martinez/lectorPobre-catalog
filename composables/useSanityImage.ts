/**
 * @file useSanityImage.ts
 * @description Composable utilitario para resolver URLs de imágenes almacenadas en Sanity CDN
 * mediante `@sanity/image-url`. Soporta redimensionado y recorte inteligente (hotspot/crop)
 * aplicando optimizaciones automáticas de compresión (auto=format&fit=max&q=80) y retorna `null`
 * de forma segura si la imagen no está disponible.
 * @satisfies RF-01, RF-02, RF-16, RF-20, RNF-02
 */

import { createImageUrlBuilder } from '@sanity/image-url';
import type { ConfiguracionGlobal, SanityImage } from '~/types/sanity';

export type ImagePreset = 'thumb' | 'card' | 'detail' | 'og';

export interface SanityImageOptions {
    width?: number;
    height?: number;
    quality?: number;
    preset?: ImagePreset;
    absolute?: boolean;
}

export interface UseSanityImageConfig {
    useProxy?: boolean;
    siteUrl?: string;
}

const DEFAULT_PROJECT_ID = 'rbrk7xv9';
const DEFAULT_DATASET = 'staging';
const SANITY_ASSET_REF_RE =
    /^image-([A-Za-z0-9]{10,80})-(\d{1,5}x\d{1,5})-(jpg|jpeg|png|webp|avif|gif)$/;

/**
 * Codifica una referencia `image-...` de Sanity en token Base64URL sin exponer
 * el projectId, dataset ni dominio de Sanity CDN.
 */
export function encodeSanityAssetToken(ref: string): string | null {
    const match = SANITY_ASSET_REF_RE.exec(ref.trim());
    if (!match) {
        return null;
    }

    const filename = `${match[1]}-${match[2]}.${match[3]}`;
    let base64: string;
    if (typeof Buffer !== 'undefined') {
        base64 = Buffer.from(filename, 'utf8').toString('base64');
    } else if (typeof btoa === 'function') {
        base64 = btoa(filename);
    } else {
        return null;
    }

    return stripTrailingChar(base64.replaceAll('+', '-').replaceAll('/', '_'), '=');
}

/**
 * Resuelve el preset cerrado del proxy según las opciones solicitadas.
 */
export function resolveImagePreset(options: SanityImageOptions = {}): ImagePreset {
    if (options.preset) {
        return options.preset;
    }
    const dimension = options.width ?? options.height ?? 600;
    if (dimension <= 200) return 'thumb';
    if (dimension <= 650) return 'card';
    if (dimension <= 1000) return 'detail';
    return 'og';
}

function stripTrailingChar(raw: string, char: string): string {
    let clean = raw.trim();
    while (clean.endsWith(char)) {
        clean = clean.slice(0, -1);
    }
    return clean;
}

/**
 * Construye una URL opaca apuntando al proxy `/media` del propio dominio.
 */
export function buildProtectedImageUrl(
    source: SanityImage | null | undefined,
    options: SanityImageOptions = {},
    siteUrl = ''
): string | null {
    const ref = source?.asset?._ref;
    if (!ref) {
        return null;
    }

    const token = encodeSanityAssetToken(ref);
    if (!token) {
        return null;
    }

    const preset = resolveImagePreset(options);
    const cleanSiteUrl = stripTrailingChar(siteUrl, '/');
    const prefix = options.absolute && cleanSiteUrl ? cleanSiteUrl : '';
    return `${prefix}/media?t=${token}&p=${preset}`;
}

/**
 * Construye una URL de Sanity CDN a partir de un objeto `SanityImage`.
 * Aplica auto=format, fit=max y calidad óptima (q=80 por defecto).
 *
 * @param source Objeto de imagen de Sanity.
 * @param projectId ID del proyecto de Sanity.
 * @param dataset Dataset de Sanity ('staging' | 'production').
 * @param options Opciones de transformación (ancho, alto, calidad).
 * @returns URL resuelta o `null` si la imagen no es válida.
 */
export function buildSanityImageUrl(
    source: SanityImage | null | undefined,
    projectId = DEFAULT_PROJECT_ID,
    dataset = DEFAULT_DATASET,
    options: SanityImageOptions = {}
): string | null {
    if (!source?.asset?._ref) {
        return null;
    }

    try {
        const effectiveProjectId =
            projectId.trim().length > 0 ? projectId : DEFAULT_PROJECT_ID;
        const effectiveDataset =
            dataset.trim().length > 0 ? dataset : DEFAULT_DATASET;

        const builder = createImageUrlBuilder({
            projectId: effectiveProjectId,
            dataset: effectiveDataset,
        });

        let imageBuilder = builder
            .image(source)
            .auto('format')
            .fit('max')
            .quality(options.quality ?? 80);

        if (options.width) {
            imageBuilder = imageBuilder.width(options.width);
        }
        if (options.height) {
            imageBuilder = imageBuilder.height(options.height);
        }

        return imageBuilder.url() ?? null;
    } catch {
        return null;
    }
}

/**
 * Consulta de forma segura campos de `configuracionGlobal` en Sanity para los plugins de build time.
 */
export async function fetchGlobalConfigSafe(
    projectionFields: string,
    customFetcher?: () => Promise<Partial<ConfiguracionGlobal> | null>
): Promise<Partial<ConfiguracionGlobal> | null> {
    try {
        if (customFetcher) {
            return await customFetcher();
        }
        const sanity = useSanity();
        return await sanity.fetch<Partial<ConfiguracionGlobal> | null>(
            `*[_type == "configuracionGlobal"][0]{ ${projectionFields} }`
        );
    } catch {
        return null;
    }
}

/**
 * Composable para transformar referencias `SanityImage` en URLs optimizadas del proxy `/media`
 * (producción/SSG) o directamente del CDN de Sanity en entorno local sin proxy.
 */
export function useSanityImage(overrideConfig?: UseSanityImageConfig) {
    let projectId = DEFAULT_PROJECT_ID;
    let dataset = DEFAULT_DATASET;
    let useProxy = false;
    let siteUrl = '';

    try {
        const sanity = useSanity();
        const config = sanity?.config;
        if (config?.projectId) projectId = config.projectId;
        if (config?.dataset) dataset = config.dataset;
    } catch {
        // Fallback seguro fuera de contexto Nuxt (ej. pruebas unitarias aisladas)
    }

    try {
        const runtime = useRuntimeConfig();
        const pub = runtime?.public as
            | { useImageProxy?: boolean; siteUrl?: string }
            | undefined;
        if (typeof pub?.useImageProxy === 'boolean') {
            useProxy = pub.useImageProxy;
        }
        if (typeof pub?.siteUrl === 'string') {
            siteUrl = pub.siteUrl;
        }
    } catch {
        // Fallback seguro cuando useRuntimeConfig no está disponible
    }

    if (typeof overrideConfig?.useProxy === 'boolean') {
        useProxy = overrideConfig.useProxy;
    }
    if (typeof overrideConfig?.siteUrl === 'string') {
        siteUrl = overrideConfig.siteUrl;
    }

    const urlFor = (
        source: SanityImage | null | undefined,
        options: SanityImageOptions = {}
    ): string | null => {
        if (useProxy) {
            return buildProtectedImageUrl(source, options, siteUrl);
        }
        return buildSanityImageUrl(source, projectId, dataset, options);
    };

    return {
        urlFor,
    };
}
