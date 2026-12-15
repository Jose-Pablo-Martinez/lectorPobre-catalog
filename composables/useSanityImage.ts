/**
 * @file useSanityImage.ts
 * @description Composable utilitario para resolver URLs e imágenes responsivas (`srcset`/`sizes`)
 * almacenadas en Sanity o servidas vía el proxy `/media` sin incluir `@sanity/image-url` en el
 * bundle inicial del cliente.
 * @satisfies RF-01, RF-02, RF-16, RF-20, RNF-02
 */

import type { ConfiguracionGlobal, SanityImage } from '~/types/sanity';

export type ImagePreset = 'thumb' | 'card_sm' | 'card' | 'detail_sm' | 'detail' | 'og';
export type ResponsiveImageVariant = 'card' | 'featured' | 'detail';

export interface SanityImageOptions {
    width?: number;
    height?: number;
    quality?: number;
    preset?: ImagePreset;
    absolute?: boolean;
}

export interface ResponsiveImageAttrs {
    src: string;
    srcset: string;
    sizes: string;
}

export interface UseSanityImageConfig {
    useProxy?: boolean;
    siteUrl?: string;
}

const DEFAULT_PROJECT_ID = 'rbrk7xv9';
const DEFAULT_DATASET = 'staging';
const SANITY_ASSET_REF_RE =
    /^image-([A-Za-z0-9]{10,80})-(\d{1,5}x\d{1,5})-(jpg|jpeg|png|webp|avif|gif)$/;
const SANITY_CDN_ASSET_REF_RE =
    /^image-([A-Za-z0-9]+)-(\d{1,5}x\d{1,5})-(jpg|jpeg|png|webp|avif|gif)$/;

export const RESPONSIVE_IMAGE_SIZES: Readonly<Record<ResponsiveImageVariant, string>> = {
    card: '(max-width: 639px) 46vw, (max-width: 1023px) 31vw, 280px',
    featured: '(max-width: 639px) 112px, (max-width: 767px) 144px, 224px',
    detail: '(max-width: 1023px) 92vw, 580px',
};

const RESPONSIVE_PRESET_PAIR: Readonly<
    Record<
        ResponsiveImageVariant,
        { small: { preset: ImagePreset; width: number }; large: { preset: ImagePreset; width: number } }
    >
> = {
    card: {
        small: { preset: 'card_sm', width: 360 },
        large: { preset: 'card', width: 600 },
    },
    featured: {
        small: { preset: 'card_sm', width: 360 },
        large: { preset: 'card', width: 600 },
    },
    detail: {
        small: { preset: 'detail_sm', width: 540 },
        large: { preset: 'detail', width: 800 },
    },
};

function parseSanityAssetFilename(
    ref: string | undefined | null,
    pattern: RegExp = SANITY_ASSET_REF_RE
): string | null {
    if (!ref) {
        return null;
    }
    const match = pattern.exec(ref.trim());
    if (!match) {
        return null;
    }
    return `${match[1]}-${match[2]}.${match[3]}`;
}

/**
 * Codifica una referencia `image-...` de Sanity en token Base64URL sin exponer
 * el projectId, dataset ni dominio de Sanity CDN.
 */
export function encodeSanityAssetToken(ref: string): string | null {
    const filename = parseSanityAssetFilename(ref);
    if (!filename) {
        return null;
    }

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
    if (dimension <= 400) return 'card_sm';
    if (dimension <= 650) return 'card';
    if (dimension <= 700) return 'detail_sm';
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
 * Construye una URL de Sanity CDN a partir de un objeto `SanityImage` sin dependencias externas.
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
    const filename = parseSanityAssetFilename(
        source?.asset?._ref,
        SANITY_CDN_ASSET_REF_RE
    );
    if (!filename) {
        return null;
    }

    const effectiveProjectId =
        projectId.trim().length > 0 ? projectId.trim() : DEFAULT_PROJECT_ID;
    const effectiveDataset =
        dataset.trim().length > 0 ? dataset.trim() : DEFAULT_DATASET;
    const quality = options.quality ?? 80;

    const params = new URLSearchParams({
        auto: 'format',
        fit: 'max',
        q: String(quality),
    });

    if (options.width) {
        params.set('w', String(options.width));
    }
    if (options.height) {
        params.set('h', String(options.height));
    }

    return `https://cdn.sanity.io/images/${encodeURIComponent(effectiveProjectId)}/${encodeURIComponent(effectiveDataset)}/${filename}?${params.toString()}`;
}

/**
 * Construye atributos responsivos (`src`, `srcset`, `sizes`) para tarjeta o detalle,
 * compatibles tanto con el proxy `/media` como con URLs directas de Sanity CDN.
 */
export function buildResponsiveImageAttrs(
    source: SanityImage | null | undefined,
    variant: ResponsiveImageVariant,
    config: {
        useProxy: boolean;
        projectId?: string;
        dataset?: string;
        siteUrl?: string;
    }
): ResponsiveImageAttrs | null {
    const pair = RESPONSIVE_PRESET_PAIR[variant];
    const resolveUrl = (preset: ImagePreset, width: number): string | null => {
        if (config.useProxy) {
            return buildProtectedImageUrl(source, { preset, width }, config.siteUrl ?? '');
        }
        return buildSanityImageUrl(source, config.projectId, config.dataset, {
            width,
            height: width,
        });
    };

    const smallUrl = resolveUrl(pair.small.preset, pair.small.width);
    const largeUrl = resolveUrl(pair.large.preset, pair.large.width);
    if (!smallUrl || !largeUrl) {
        return null;
    }

    return {
        src: largeUrl,
        srcset: `${smallUrl} ${pair.small.width}w, ${largeUrl} ${pair.large.width}w`,
        sizes: RESPONSIVE_IMAGE_SIZES[variant],
    };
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

    const responsiveFor = (
        source: SanityImage | null | undefined,
        variant: ResponsiveImageVariant
    ): ResponsiveImageAttrs | null =>
        buildResponsiveImageAttrs(source, variant, {
            useProxy,
            projectId,
            dataset,
            siteUrl,
        });

    return {
        urlFor,
        responsiveFor,
    };
}
