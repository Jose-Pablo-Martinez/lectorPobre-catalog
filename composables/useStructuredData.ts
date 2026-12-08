/**
 * @file useStructuredData.ts
 * @description Generador de datos estructurados Schema.org (JSON-LD) para optimizar
 * el posicionamiento en Google (Rich Snippets, Breadcrumbs y Schema de Producto/Comercio).
 * @satisfies RF-20 (SEO y metadatos)
 */

import { getProductSubcategories } from '~/composables/catalog/catalogFilters';
import {
    getActiveVariants,
    getProductPriceSummary,
    getVariantStock,
    hasProductVariants,
    resolveVariantImage,
} from '~/composables/catalog/productVariants';
import type { Comentario, Producto, ProductoVariante, SanityImage } from '~/types/sanity';

export interface WebsiteSchemaOptions {
    siteUrl: string;
    siteName?: string;
    description?: string;
    logoUrl?: string;
}

export interface StaticPageSchemaOptions {
    siteUrl: string;
    path: string;
    title: string;
    description: string;
    breadcrumbLabel: string;
    pageType?: 'AboutPage' | 'WebPage';
    siteName?: string;
}

export interface ProductSchemaOptions {
    producto: Producto;
    siteUrl: string;
    imageUrl?: string | null;
    stockActual?: number;
    stockPorVariante?: Record<string, number>;
    resolveImageUrl?: (image: SanityImage | null | undefined) => string | null;
    comentarios?: Comentario[];
}

/**
 * Remueve diagonales finales de una URL de forma segura sin usar expresiones regulares
 * para evitar problemas de backtracking y rendimiento superlineal (SonarQube S5852).
 */
export function removeTrailingSlash(url: string): string {
    let clean = url;
    while (clean.endsWith('/')) {
        clean = clean.slice(0, -1);
    }
    return clean;
}

/**
 * Genera el JSON-LD de WebSite y Store (Organización) para la página principal.
 */
export function buildWebsiteJsonLd(options: WebsiteSchemaOptions): Record<string, any> {
    const siteUrl = removeTrailingSlash(options.siteUrl);
    const siteName = options.siteName || 'Lector Pobre';
    const description =
        options.description ||
        'Catálogo de arte, llaveros, pines y stickers ilustrados del taller Lector Pobre.';
    const logoUrl = options.logoUrl || `${siteUrl}/logo.png`;

    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'WebSite',
                '@id': `${siteUrl}/#website`,
                url: siteUrl,
                name: siteName,
                description,
                inLanguage: 'es',
            },
            {
                '@type': 'Store',
                '@id': `${siteUrl}/#store`,
                name: siteName,
                url: siteUrl,
                logo: logoUrl,
                image: logoUrl,
                description,
                priceRange: '$$',
            },
        ],
    };
}

function normalizeRoutePath(path: string): string {
    return path.startsWith('/') ? path : `/${path}`;
}

/**
 * Genera el JSON-LD para páginas institucionales o legales estáticas (`/info`, `/terminos`),
 * vinculando la ruta con `WebSite`, `Store` y `BreadcrumbList`.
 *
 * @param options - Metadatos de la página estática a describir en Schema.org.
 * @returns Objeto JSON-LD listo para serializar en etiqueta script `application/ld+json`.
 * @satisfies RF-20 (SEO y metadatos)
 */
export function buildStaticPageJsonLd(
    options: StaticPageSchemaOptions
): Record<string, unknown> {
    const siteUrl = removeTrailingSlash(options.siteUrl);
    const pageUrl = `${siteUrl}${normalizeRoutePath(options.path)}`;
    const pageType = options.pageType ?? 'WebPage';

    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'BreadcrumbList',
                itemListElement: [
                    {
                        '@type': 'ListItem',
                        position: 1,
                        name: 'Catálogo',
                        item: `${siteUrl}/`,
                    },
                    {
                        '@type': 'ListItem',
                        position: 2,
                        name: options.breadcrumbLabel,
                        item: pageUrl,
                    },
                ],
            },
            {
                '@type': pageType,
                '@id': `${pageUrl}#webpage`,
                url: pageUrl,
                name: options.title,
                description: options.description,
                inLanguage: 'es',
                isPartOf: {
                    '@id': `${siteUrl}/#website`,
                },
                about: {
                    '@id': `${siteUrl}/#store`,
                },
            },
        ],
    };
}

/**
 * Registra metadatos SEO (`useSeoMeta`), enlace canónico y JSON-LD para una página
 * estática de Nuxt, aplicando fallback seguro fuera del runtime (pruebas unitarias).
 *
 * @param options - Metadatos de la página estática sin `siteUrl`.
 * @satisfies RF-20 (SEO y metadatos)
 */
export function useStaticPageSeo(
    options: Omit<StaticPageSchemaOptions, 'siteUrl'>
): void {
    try {
        const runtimeConfig = useRuntimeConfig();
        const siteUrl = removeTrailingSlash(
            runtimeConfig.public.siteUrl || 'https://lectorpobre.vercel.app'
        );
        const canonicalUrl = `${siteUrl}${normalizeRoutePath(options.path)}`;
        const jsonLd = buildStaticPageJsonLd({ ...options, siteUrl });

        useSeoMeta({
            title: options.title,
            description: options.description,
            ogTitle: options.title,
            ogDescription: options.description,
            ogUrl: canonicalUrl,
            ogType: 'website',
            twitterCard: 'summary_large_image',
        });

        useHead({
            link: [{ rel: 'canonical', href: canonicalUrl }],
            script: [
                {
                    type: 'application/ld+json',
                    innerHTML: JSON.stringify(jsonLd),
                },
            ],
        });
    } catch {
        // Fallback seguro fuera del runtime de Nuxt en pruebas unitarias
    }
}

/**
 * Construye la ruta de migas de pan Schema.org (`Catálogo › Categoría › Subcategoría › Producto`).
 */
export function buildProductBreadcrumbs(
    prod: Producto,
    siteUrl: string,
    currentUrl: string
): Array<{ '@type': 'ListItem'; position: number; name: string; item: string }> {
    const items: Array<{ name: string; item: string }> = [
        { name: 'Catálogo', item: `${siteUrl}/` },
    ];

    const catSlug = prod.categoria?.slug?.current ?? prod.categoria?.nombre ?? '';
    if (prod.categoria?.nombre && catSlug) {
        const catUrl = `${siteUrl}/?cat=${encodeURIComponent(catSlug)}`;
        items.push({ name: prod.categoria.nombre, item: catUrl });
    }

    const primarySub = getProductSubcategories(prod)[0];
    const subSlug = primarySub?.slug?.current ?? primarySub?.nombre ?? '';
    if (primarySub?.nombre && subSlug) {
        const encodedSub = encodeURIComponent(subSlug);
        const subUrl = catSlug
            ? `${siteUrl}/?cat=${encodeURIComponent(catSlug)}&sub=${encodedSub}`
            : `${siteUrl}/?sub=${encodedSub}`;
        items.push({ name: primarySub.nombre, item: subUrl });
    }

    items.push({ name: prod.nombre, item: currentUrl });

    return items.map((entry, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: entry.name,
        item: entry.item,
    }));
}

function attachRatingsAndReviews(
    targetNode: Record<string, unknown>,
    prod: Producto,
    comentarios?: Comentario[]
): void {
    if (
        typeof prod.ratingCount === 'number' &&
        prod.ratingCount > 0 &&
        typeof prod.calificacionPromedio === 'number' &&
        prod.calificacionPromedio > 0
    ) {
        targetNode.aggregateRating = {
            '@type': 'AggregateRating',
            ratingValue: prod.calificacionPromedio,
            reviewCount: prod.ratingCount,
            bestRating: 5,
            worstRating: 1,
        };
    }

    const approvedReviews = (comentarios || [])
        .filter((c) => typeof c.calificacion === 'number' && c.texto)
        .map((c) => ({
            '@type': 'Review',
            reviewRating: {
                '@type': 'Rating',
                ratingValue: c.calificacion,
                bestRating: 5,
                worstRating: 1,
            },
            reviewBody: c.texto,
            datePublished: c.fechaCreacion ?? c._createdAt,
            author: {
                '@type': 'Person',
                name: 'Cliente verificado',
            },
        }));

    if (approvedReviews.length > 0) {
        targetNode.review = approvedReviews;
    }
}

function buildVariantOfferNode(
    prod: Producto,
    variante: ProductoVariante,
    currentUrl: string,
    mainImage: string,
    options: ProductSchemaOptions
): Record<string, unknown> {
    const resolvedImg = resolveVariantImage(prod, variante);
    const customUrl = options.resolveImageUrl?.(resolvedImg);
    const variantImage = customUrl || mainImage;
    const variantStock = getVariantStock(variante, options.stockPorVariante);

    return {
        '@type': 'Product',
        name: `${prod.nombre} (${variante.nombre})`,
        sku: variante.sku,
        image: variantImage ? [variantImage] : [],
        offers: {
            '@type': 'Offer',
            url: `${currentUrl}?variante=${encodeURIComponent(variante._key)}`,
            priceCurrency: 'MXN',
            price: variante.precio ?? 0,
            availability:
                variantStock > 0
                    ? 'https://schema.org/InStock'
                    : 'https://schema.org/OutOfStock',
            itemCondition: 'https://schema.org/NewCondition',
            seller: {
                '@type': 'Organization',
                name: 'Lector Pobre',
            },
        },
    };
}

function extractVariesByNames(variantes: readonly ProductoVariante[]): string[] {
    const seen = new Set<string>();
    const names: string[] = [];
    for (const variante of variantes) {
        for (const attr of variante.atributos ?? []) {
            const clean = attr.nombre?.trim() ?? '';
            if (clean && !seen.has(clean)) {
                seen.add(clean);
                names.push(clean);
            }
        }
    }
    return names;
}

function buildProductGroupNode(
    prod: Producto,
    activeVariants: readonly ProductoVariante[],
    currentUrl: string,
    mainImage: string,
    options: ProductSchemaOptions
): Record<string, unknown> {
    const priceSummary = getProductPriceSummary(prod);
    const variesBy = extractVariesByNames(activeVariants);
    const description =
        prod.descripcion ||
        `Pieza artesanal ${prod.nombre} de diseño original en el taller Lector Pobre.`;

    const groupNode: Record<string, unknown> = {
        '@type': 'ProductGroup',
        '@id': `${currentUrl}#product`,
        productGroupID: prod._id,
        name: prod.nombre,
        description,
        url: currentUrl,
        image: mainImage ? [mainImage] : [],
        category: prod.categoria?.nombre || 'Arte y Artesanías',
        brand: {
            '@type': 'Brand',
            name: 'Lector Pobre',
        },
        ...(variesBy.length > 0 ? { variesBy } : {}),
        offers: {
            '@type': 'AggregateOffer',
            priceCurrency: 'MXN',
            lowPrice: priceSummary.minPrice ?? 0,
            highPrice: priceSummary.maxPrice ?? priceSummary.minPrice ?? 0,
            offerCount: activeVariants.length,
        },
        hasVariant: activeVariants.map((variante) =>
            buildVariantOfferNode(prod, variante, currentUrl, mainImage, options)
        ),
    };

    attachRatingsAndReviews(groupNode, prod, options.comentarios);
    return groupNode;
}

/**
 * Genera el JSON-LD para la ficha de producto y su ruta de navegación (BreadcrumbList).
 * Emite `Product` para productos simples o `ProductGroup` con `hasVariant` y `AggregateOffer`
 * para productos con variantes, optimizando Google Rich Results.
 */
export function buildProductJsonLd(options: ProductSchemaOptions): Record<string, any> {
    const siteUrl = removeTrailingSlash(options.siteUrl);
    const prod = options.producto;
    const slug = prod.slug?.current ?? prod._id;
    const currentUrl = `${siteUrl}/product/${encodeURIComponent(slug)}`;
    const mainImage = options.imageUrl || `${siteUrl}/logo.png`;
    const breadcrumbs = buildProductBreadcrumbs(prod, siteUrl, currentUrl);

    const activeVariants = hasProductVariants(prod) ? getActiveVariants(prod) : [];
    if (activeVariants.length > 0) {
        const productGroupNode = buildProductGroupNode(
            prod,
            activeVariants,
            currentUrl,
            mainImage,
            options
        );
        return {
            '@context': 'https://schema.org',
            '@graph': [
                {
                    '@type': 'BreadcrumbList',
                    itemListElement: breadcrumbs,
                },
                productGroupNode,
            ],
        };
    }

    let stock = 0;
    if (typeof options.stockActual === 'number') {
        stock = options.stockActual;
    } else if (!hasProductVariants(prod)) {
        stock = prod.stock;
    }

    const productNode: Record<string, unknown> = {
        '@type': 'Product',
        '@id': `${currentUrl}#product`,
        name: prod.nombre,
        description:
            prod.descripcion ||
            `Pieza artesanal ${prod.nombre} de diseño original en el taller Lector Pobre.`,
        image: mainImage ? [mainImage] : [],
        sku: prod.sku || prod._id,
        category: prod.categoria?.nombre || 'Arte y Artesanías',
        brand: {
            '@type': 'Brand',
            name: 'Lector Pobre',
        },
        offers: {
            '@type': 'Offer',
            url: currentUrl,
            priceCurrency: 'MXN',
            price: prod.precio ?? 0,
            availability:
                stock > 0
                    ? 'https://schema.org/InStock'
                    : 'https://schema.org/OutOfStock',
            itemCondition: 'https://schema.org/NewCondition',
            seller: {
                '@type': 'Organization',
                name: 'Lector Pobre',
            },
        },
    };

    attachRatingsAndReviews(productNode, prod, options.comentarios);

    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'BreadcrumbList',
                itemListElement: breadcrumbs,
            },
            productNode,
        ],
    };
}

