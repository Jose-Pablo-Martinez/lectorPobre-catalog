/**
 * @file structuredData.test.ts
 * @description Pruebas unitarias para la generación de datos estructurados Schema.org JSON-LD (RF-20).
 * @satisfies RF-20 (SEO y metadatos)
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    buildProductJsonLd,
    buildStaticPageJsonLd,
    buildWebsiteJsonLd,
    removeTrailingSlash,
    useStaticPageSeo,
} from '~/composables/useStructuredData';
import type { Comentario, Producto } from '~/types/sanity';

const PRODUCTO_MOCK: Producto = {
    _id: 'prod-seo-1',
    _type: 'producto',
    _createdAt: '2026-01-01T00:00:00Z',
    _updatedAt: '2026-01-01T00:00:00Z',
    _rev: '1',
    nombre: 'Llavero Gato Mágico',
    slug: { _type: 'slug', current: 'llavero-gato-magico' },
    descripcion: 'Llavero en resina epóxica con destellos holográficos.',
    categoria: { nombre: 'Llaveros', slug: { _type: 'slug', current: 'llaveros' } },
    stock: 5,
    precio: 95,
    activo: true,
    calificacionPromedio: 4.8,
    ratingCount: 12,
};

const COMENTARIOS_MOCK: Comentario[] = [
    {
        _id: 'com-1',
        _type: 'comentario',
        _createdAt: '2026-02-01T00:00:00Z',
        _updatedAt: '2026-02-01T00:00:00Z',
        _rev: '1',
        texto: 'Excelente calidad, el brillo es hermoso.',
        calificacion: 5,
        producto: { _type: 'reference', _ref: 'prod-seo-1' },
        fechaCreacion: '2026-02-01T00:00:00Z',
        estado: 'aprobado',
    },
];

describe('Datos Estructurados Schema.org JSON-LD (RF-20)', () => {
    it('buildWebsiteJsonLd genera el grafo WebSite y Store con URLs canónicas', () => {
        const jsonLd = buildWebsiteJsonLd({
            siteUrl: 'https://lectorpobre.vercel.app/',
            siteName: 'Lector Pobre',
        });

        expect(jsonLd['@context']).toBe('https://schema.org');
        expect(jsonLd['@graph']).toHaveLength(2);

        const websiteNode = jsonLd['@graph'].find((n: any) => n['@type'] === 'WebSite');
        expect(websiteNode.url).toBe('https://lectorpobre.vercel.app');
        expect(websiteNode.name).toBe('Lector Pobre');

        const storeNode = jsonLd['@graph'].find((n: any) => n['@type'] === 'Store');
        expect(storeNode.url).toBe('https://lectorpobre.vercel.app');
        expect(storeNode.logo).toBe('https://lectorpobre.vercel.app/logo.png');
    });

    it('buildProductJsonLd genera Product con ofertas, stock, aggregateRating y Breadcrumbs', () => {
        const jsonLd = buildProductJsonLd({
            producto: PRODUCTO_MOCK,
            siteUrl: 'https://lectorpobre.vercel.app',
            imageUrl: 'https://cdn.sanity.io/images/prod.jpg',
            stockActual: 5,
            comentarios: COMENTARIOS_MOCK,
        });

        expect(jsonLd['@context']).toBe('https://schema.org');
        const breadcrumbNode = jsonLd['@graph'].find((n: any) => n['@type'] === 'BreadcrumbList');
        expect(breadcrumbNode).toBeDefined();
        expect(breadcrumbNode.itemListElement).toHaveLength(3);
        expect(breadcrumbNode.itemListElement[1].name).toBe('Llaveros');
        expect(breadcrumbNode.itemListElement[1].item).toBe(
            'https://lectorpobre.vercel.app/?cat=llaveros'
        );
        expect(breadcrumbNode.itemListElement[2].name).toBe('Llavero Gato Mágico');
        expect(breadcrumbNode.itemListElement[2].item).toBe(
            'https://lectorpobre.vercel.app/product/llavero-gato-magico'
        );

        const productNode = jsonLd['@graph'].find((n: any) => n['@type'] === 'Product');
        expect(productNode.name).toBe('Llavero Gato Mágico');
        expect(productNode.offers.price).toBe(95);
        expect(productNode.offers.priceCurrency).toBe('MXN');
        expect(productNode.offers.availability).toBe('https://schema.org/InStock');
        expect(productNode.aggregateRating.ratingValue).toBe(4.8);
        expect(productNode.aggregateRating.reviewCount).toBe(12);
        expect(productNode.review).toHaveLength(1);
        expect(productNode.review[0].reviewRating.ratingValue).toBe(5);
    });

    it('buildProductJsonLd maneja correctamente productos agotados y sin calificaciones', () => {
        const productoSinCalificaciones: Producto = {
            ...PRODUCTO_MOCK,
            stock: 0,
            calificacionPromedio: null,
            ratingCount: 0,
        };

        const jsonLd = buildProductJsonLd({
            producto: productoSinCalificaciones,
            siteUrl: 'https://lectorpobre.vercel.app',
            stockActual: 0,
            comentarios: [],
        });

        const productNode = jsonLd['@graph'].find((n: any) => n['@type'] === 'Product');
        expect(productNode.offers.availability).toBe('https://schema.org/OutOfStock');
        expect(productNode.aggregateRating).toBeUndefined();
        expect(productNode.review).toBeUndefined();
    });

    it('removeTrailingSlash remueve de forma segura diagonales finales sin expresiones regulares', () => {
        expect(removeTrailingSlash('https://lectorpobre.vercel.app')).toBe('https://lectorpobre.vercel.app');
        expect(removeTrailingSlash('https://lectorpobre.vercel.app/')).toBe('https://lectorpobre.vercel.app');
        expect(removeTrailingSlash('https://lectorpobre.vercel.app///')).toBe('https://lectorpobre.vercel.app');
        expect(removeTrailingSlash('')).toBe('');
    });

    it('P0.0-B: buildProductJsonLd genera BreadcrumbList jerárquico de 4 niveles con subcategoría', () => {
        const productoConSubcategoria: Producto = {
            ...PRODUCTO_MOCK,
            subcategorias: [
                {
                    nombre: 'Resina',
                    slug: { _type: 'slug', current: 'resina' },
                    categoriaPadreSlug: 'llaveros',
                },
            ],
        };

        const jsonLd = buildProductJsonLd({
            producto: productoConSubcategoria,
            siteUrl: 'https://lectorpobre.vercel.app',
            stockActual: 5,
            comentarios: [],
        });

        const breadcrumbNode = jsonLd['@graph'].find((n: any) => n['@type'] === 'BreadcrumbList');
        expect(breadcrumbNode.itemListElement).toHaveLength(4);
        expect(breadcrumbNode.itemListElement[0].name).toBe('Catálogo');
        expect(breadcrumbNode.itemListElement[1].name).toBe('Llaveros');
        expect(breadcrumbNode.itemListElement[2].name).toBe('Resina');
        expect(breadcrumbNode.itemListElement[2].item).toBe(
            'https://lectorpobre.vercel.app/?cat=llaveros&sub=resina'
        );
        expect(breadcrumbNode.itemListElement[3].name).toBe('Llavero Gato Mágico');
    });

    it('v1.5.0: buildProductJsonLd soporta arreglo subcategorias[] en BreadcrumbList', () => {
        const productoConSubcategorias: Producto = {
            ...PRODUCTO_MOCK,
            subcategorias: [
                {
                    nombre: 'Acrílico',
                    slug: { _type: 'slug', current: 'acrilico' },
                    categoriaPadreSlug: 'llaveros',
                },
                {
                    nombre: 'Resina',
                    slug: { _type: 'slug', current: 'resina' },
                    categoriaPadreSlug: 'llaveros',
                },
            ],
        };

        const jsonLd = buildProductJsonLd({
            producto: productoConSubcategorias,
            siteUrl: 'https://lectorpobre.vercel.app',
            stockActual: 5,
            comentarios: [],
        });

        const breadcrumbNode = jsonLd['@graph'].find((n: any) => n['@type'] === 'BreadcrumbList');
        expect(breadcrumbNode.itemListElement).toHaveLength(4);
        expect(breadcrumbNode.itemListElement[2].name).toBe('Acrílico');
        expect(breadcrumbNode.itemListElement[2].item).toBe(
            'https://lectorpobre.vercel.app/?cat=llaveros&sub=acrilico'
        );
    });

    it('v1.5.0: buildStaticPageJsonLd genera AboutPage/WebPage con BreadcrumbList y normaliza rutas', () => {
        const aboutJsonLd = buildStaticPageJsonLd({
            siteUrl: 'https://lectorpobre.vercel.app/',
            path: '/info',
            title: 'Sobre Lector Pobre',
            description: 'Historia del taller y flujo de compra.',
            breadcrumbLabel: 'Sobre Lector Pobre',
            pageType: 'AboutPage',
        });

        const aboutGraph = aboutJsonLd['@graph'] as Array<Record<string, any>>;
        const aboutBreadcrumbs = aboutGraph.find((n) => n['@type'] === 'BreadcrumbList');
        const aboutPage = aboutGraph.find((n) => n['@type'] === 'AboutPage');

        expect(aboutBreadcrumbs?.itemListElement).toHaveLength(2);
        expect(aboutBreadcrumbs?.itemListElement[1].item).toBe('https://lectorpobre.vercel.app/info');
        expect(aboutPage?.url).toBe('https://lectorpobre.vercel.app/info');

        const termsJsonLd = buildStaticPageJsonLd({
            siteUrl: 'https://lectorpobre.vercel.app',
            path: 'terminos',
            title: 'Términos y Condiciones',
            description: 'Políticas LFPC.',
            breadcrumbLabel: 'Términos y Condiciones',
        });

        const termsGraph = termsJsonLd['@graph'] as Array<Record<string, any>>;
        const termsPage = termsGraph.find((n) => n['@type'] === 'WebPage');
        expect(termsPage?.url).toBe('https://lectorpobre.vercel.app/terminos');
    });

    describe('useStaticPageSeo', () => {
        afterEach(() => {
            vi.unstubAllGlobals();
        });

        it('configura SEO y JSON-LD con Nuxt runtime y aplica fallback seguro cuando falla', () => {
            const seoMetaSpy = vi.fn();
            const headSpy = vi.fn();

            vi.stubGlobal('useRuntimeConfig', () => ({
                public: { siteUrl: 'https://custom.lectorpobre.mx/' },
            }));
            vi.stubGlobal('useSeoMeta', seoMetaSpy);
            vi.stubGlobal('useHead', headSpy);

            useStaticPageSeo({
                title: 'Información',
                description: 'Guía de compra',
                path: 'info',
                breadcrumbLabel: 'Información',
            });

            expect(seoMetaSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    title: 'Información',
                    ogUrl: 'https://custom.lectorpobre.mx/info',
                })
            );
            expect(headSpy).toHaveBeenCalledTimes(1);

            seoMetaSpy.mockClear();
            headSpy.mockClear();

            vi.stubGlobal('useRuntimeConfig', () => ({ public: {} }));
            useStaticPageSeo({
                title: 'Términos',
                description: 'Términos legales',
                path: '/terminos',
                breadcrumbLabel: 'Términos y Condiciones',
            });

            expect(seoMetaSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    ogUrl: 'https://lectorpobre.vercel.app/terminos',
                })
            );

            vi.stubGlobal('useRuntimeConfig', () => {
                throw new Error('Nuxt context unavailable');
            });

            expect(() =>
                useStaticPageSeo({
                    title: 'Fallback',
                    description: 'Sin runtime',
                    path: '/info',
                    breadcrumbLabel: 'Información',
                })
            ).not.toThrow();
        });
    });

    it('UT-VAR-04: buildProductJsonLd emite ProductGroup con variesBy, AggregateOffer y hasVariant para variantes', () => {
        const productoVariantes: Producto = {
            ...PRODUCTO_MOCK,
            _id: 'prod-group-1',
            nombre: 'Sticker de Psycho Clown',
            slug: { _type: 'slug', current: 'sticker-de-psycho-clown' },
            stock: 0,
            precio: undefined,
            variantes: [
                {
                    _key: 'chico-normal',
                    sku: 'STK-PSY-CN',
                    nombre: 'Chico · Normal',
                    atributos: [
                        { nombre: 'Tamaño', valor: 'Chico' },
                        { nombre: 'Acabado', valor: 'Normal' },
                    ],
                    precio: 10,
                    stock: 0,
                    activo: true,
                },
                {
                    _key: 'grande-holo',
                    sku: 'STK-PSY-GH',
                    nombre: 'Grande · Holográfico',
                    atributos: [
                        { nombre: 'Tamaño', valor: 'Grande' },
                        { nombre: 'Acabado', valor: 'Holográfico' },
                    ],
                    precio: 25,
                    stock: 3,
                    activo: true,
                    imagen: {
                        _type: 'image',
                        asset: { _type: 'reference', _ref: 'image-holo-600x600-png' },
                    },
                },
                {
                    _key: 'oculta',
                    sku: 'STK-PSY-OFF',
                    nombre: 'Oculta',
                    precio: 99,
                    stock: 10,
                    activo: false,
                },
            ],
        };

        const jsonLd = buildProductJsonLd({
            producto: productoVariantes,
            siteUrl: 'https://lectorpobre.vercel.app',
            imageUrl: 'https://cdn.sanity.io/images/padre.jpg',
            stockPorVariante: {
                'chico-normal': 0,
                'grande-holo': 3,
            },
            resolveImageUrl: (img) =>
                img?.asset?._ref === 'image-holo-600x600-png'
                    ? 'https://cdn.sanity.io/images/holo.jpg'
                    : null,
            comentarios: COMENTARIOS_MOCK,
        });

        const groupNode = jsonLd['@graph'].find((n: any) => n['@type'] === 'ProductGroup');
        expect(groupNode).toBeDefined();
        expect(groupNode.productGroupID).toBe('prod-group-1');
        expect(groupNode.variesBy).toEqual(['Tamaño', 'Acabado']);
        expect(groupNode.offers['@type']).toBe('AggregateOffer');
        expect(groupNode.offers.lowPrice).toBe(25);
        expect(groupNode.offers.highPrice).toBe(25);
        expect(groupNode.offers.offerCount).toBe(2);
        expect(groupNode.aggregateRating.ratingValue).toBe(4.8);
        expect(groupNode.review).toHaveLength(1);

        expect(groupNode.hasVariant).toHaveLength(2);
        expect(groupNode.hasVariant[0].sku).toBe('STK-PSY-CN');
        expect(groupNode.hasVariant[0].image).toEqual(['https://cdn.sanity.io/images/padre.jpg']);
        expect(groupNode.hasVariant[0].offers.availability).toBe('https://schema.org/OutOfStock');
        expect(groupNode.hasVariant[0].offers.url).toBe(
            'https://lectorpobre.vercel.app/product/sticker-de-psycho-clown?variante=chico-normal'
        );

        expect(groupNode.hasVariant[1].sku).toBe('STK-PSY-GH');
        expect(groupNode.hasVariant[1].image).toEqual(['https://cdn.sanity.io/images/holo.jpg']);
        expect(groupNode.hasVariant[1].offers.availability).toBe('https://schema.org/InStock');

        // Todas las variantes inactivas hace fallback seguro a Product agotado
        const todasInactivas: Producto = {
            ...productoVariantes,
            variantes: productoVariantes.variantes!.map((v) => ({ ...v, activo: false })),
        };
        const fallbackJsonLd = buildProductJsonLd({
            producto: todasInactivas,
            siteUrl: 'https://lectorpobre.vercel.app',
        });
        const fallbackProduct = fallbackJsonLd['@graph'].find((n: any) => n['@type'] === 'Product');
        expect(fallbackProduct).toBeDefined();
        expect(fallbackProduct.offers.availability).toBe('https://schema.org/OutOfStock');
    });
});

