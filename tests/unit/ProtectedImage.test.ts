/**
 * @file ProtectedImage.test.ts
 * @description Pruebas unitarias para `components/ProtectedImage.vue` y las utilidades
 * de proxy de imágenes en `composables/useSanityImage.ts` (v1.6.3).
 * @satisfies RF-01, RF-02, RNF-02, RNF-04, RNF-05
 */

import { nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ProtectedImage from '~/components/ProtectedImage.vue';
import {
    buildProtectedImageUrl,
    buildResponsiveImageAttrs,
    encodeSanityAssetToken,
    resolveImagePreset,
    useSanityImage,
} from '~/composables/useSanityImage';
import type { SanityImage } from '~/types/sanity';

const SAMPLE_IMAGE: SanityImage = {
    _type: 'image',
    asset: {
        _type: 'reference',
        _ref: 'image-Tb9Ew8CXIwaY6R1kjMvI0uRR-600x600-jpg',
    },
};

describe('ProtectedImage.vue y proxy /media', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('renderiza imagen con escudo transparente, bloquea contextmenu/dragstart y propaga errores', async () => {
        const wrapper = mount(ProtectedImage, {
            props: {
                src: '/media?t=abc&p=card',
                srcset: '/media?t=abc&p=card_sm 360w, /media?t=abc&p=card 600w',
                sizes: '(max-width: 639px) 46vw, 280px',
                alt: 'Sticker de prueba',
                width: 600,
                height: 600,
                imgTestId: 'sample-protected-img',
            },
        });

        const img = wrapper.find('[data-testid="sample-protected-img"]');
        expect(img.exists()).toBe(true);
        expect(img.attributes('src')).toBe('/media?t=abc&p=card');
        expect(img.attributes('srcset')).toContain('p=card_sm 360w');
        expect(img.attributes('sizes')).toBe('(max-width: 639px) 46vw, 280px');
        expect(img.attributes('alt')).toBe('Sticker de prueba');
        expect(img.attributes('draggable')).toBe('false');
        expect(img.classes()).toContain('pointer-events-none');
        expect(img.classes()).toContain('select-none');

        const shield = wrapper.find('[data-testid="protected-image-shield"]');
        expect(shield.exists()).toBe(true);
        expect(shield.attributes('aria-hidden')).toBe('true');

        const ctxEvent = new MouseEvent('contextmenu', { cancelable: true, bubbles: true });
        shield.element.dispatchEvent(ctxEvent);
        expect(ctxEvent.defaultPrevented).toBe(true);

        const dragEvent = new Event('dragstart', { cancelable: true, bubbles: true });
        wrapper.find('[data-testid="protected-image-wrapper"]').element.dispatchEvent(dragEvent);
        expect(dragEvent.defaultPrevented).toBe(true);

        await img.trigger('error');
        expect(wrapper.emitted('error')).toHaveLength(1);
    });

    it('codifica tokens Base64URL válidos y rechaza referencias malformadas', () => {
        const token = encodeSanityAssetToken('image-Tb9Ew8CXIwaY6R1kjMvI0uRR-600x600-jpg');
        expect(token).toBeTruthy();
        expect(token).not.toContain('=');
        expect(token).not.toContain('+');
        expect(token).not.toContain('/');

        expect(encodeSanityAssetToken('')).toBeNull();
        expect(encodeSanityAssetToken('image-bad-ref')).toBeNull();
        expect(encodeSanityAssetToken('image-Tb9Ew8CXIwaY6R1kjMvI0uRR-600x600-svg')).toBeNull();
    });

    it('resuelve presets cerrados y construye URLs relativas, absolutas y srcset sin exponer Sanity', () => {
        expect(resolveImagePreset({ width: 140 })).toBe('thumb');
        expect(resolveImagePreset({ width: 360 })).toBe('card_sm');
        expect(resolveImagePreset({ width: 540, preset: 'detail_sm' })).toBe('detail_sm');
        expect(resolveImagePreset({ width: 600 })).toBe('card');
        expect(resolveImagePreset({ width: 800 })).toBe('detail');
        expect(resolveImagePreset({ width: 1200 })).toBe('og');
        expect(resolveImagePreset({ width: 1200, preset: 'detail' })).toBe('detail');

        const responsiveProxy = buildResponsiveImageAttrs(SAMPLE_IMAGE, 'card', {
            useProxy: true,
        });
        expect(responsiveProxy).not.toBeNull();
        expect(responsiveProxy?.src).toMatch(/^\/media\?t=[A-Za-z0-9_-]+&p=card$/);
        expect(responsiveProxy?.srcset).toContain('p=card_sm 360w');
        expect(responsiveProxy?.srcset).toContain('p=card 600w');

        const responsiveFeatured = buildResponsiveImageAttrs(SAMPLE_IMAGE, 'featured', {
            useProxy: true,
        });
        expect(responsiveFeatured?.sizes).toContain('112px');

        const responsiveDetailCdn = buildResponsiveImageAttrs(SAMPLE_IMAGE, 'detail', {
            useProxy: false,
            projectId: 'proj1234',
            dataset: 'production',
        });
        expect(responsiveDetailCdn?.srcset).toContain('w=540');
        expect(responsiveDetailCdn?.srcset).toContain('w=800');
        expect(buildResponsiveImageAttrs(null, 'card', { useProxy: true })).toBeNull();

        const cardUrl = buildProtectedImageUrl(SAMPLE_IMAGE, { width: 600 });
        expect(cardUrl).toMatch(/^\/media\?t=[A-Za-z0-9_-]+&p=card$/);
        expect(cardUrl).not.toContain('cdn.sanity.io');
        expect(cardUrl).not.toContain('rbrk7xv9');

        const ogUrl = buildProtectedImageUrl(
            SAMPLE_IMAGE,
            { preset: 'og', absolute: true },
            'https://lectorpobre.vercel.app///'
        );
        expect(ogUrl).toMatch(/^https:\/\/lectorpobre\.vercel\.app\/media\?t=[A-Za-z0-9_-]+&p=og$/);

        expect(buildProtectedImageUrl(null)).toBeNull();
        expect(
            buildProtectedImageUrl({
                _type: 'image',
                asset: { _type: 'reference', _ref: 'invalid' },
            })
        ).toBeNull();
    });

    it('useSanityImage usa /media cuando useImageProxy es true en runtimeConfig o override', () => {
        const { urlFor } = useSanityImage({
            useProxy: true,
            siteUrl: 'https://lectorpobre.vercel.app/',
        });

        const proxied = urlFor(SAMPLE_IMAGE, { width: 800, height: 800, preset: 'detail' });
        expect(proxied).toMatch(/^\/media\?t=[A-Za-z0-9_-]+&p=detail$/);

        const absoluteOg = urlFor(SAMPLE_IMAGE, { preset: 'og', absolute: true });
        expect(absoluteOg).toMatch(/^https:\/\/lectorpobre\.vercel\.app\/media\?t=[A-Za-z0-9_-]+&p=og$/);

        vi.stubGlobal('useRuntimeConfig', () => ({
            public: {
                useImageProxy: true,
                siteUrl: 'https://tienda.lectorpobre.mx',
            },
        }));
        const runtimeImage = useSanityImage().urlFor(SAMPLE_IMAGE, {
            preset: 'og',
            absolute: true,
        });
        expect(runtimeImage).toMatch(/^https:\/\/tienda\.lectorpobre\.mx\/media\?t=[A-Za-z0-9_-]+&p=og$/);

        // Verifica ruta de navegador con btoa sin Buffer y remoción lineal de '='
        vi.stubGlobal('Buffer', undefined);
        const browserToken = encodeSanityAssetToken('image-abcdefghij12-100x100-jpg');
        expect(browserToken).toBeTruthy();
        expect(browserToken).not.toContain('=');

        // Verifica lectura de projectId/dataset desde useSanity cuando el proxy está desactivado
        vi.stubGlobal('useSanity', () => ({
            config: { projectId: 'proj1234', dataset: 'production' },
        }));
        vi.stubGlobal('useRuntimeConfig', () => ({
            public: { useImageProxy: false, siteUrl: 'https://lectorpobre.vercel.app' },
        }));
        const directUrl = useSanityImage().urlFor(SAMPLE_IMAGE, { width: 320 });
        expect(directUrl).toContain('cdn.sanity.io/images/proj1234/production/');
    });

    it('UT-SKEL-01: gestiona shimmer skeleton, @load, cambio de src, caché complete, showSkeleton=false y @error', async () => {
        // 1. Estado inicial: muestra skeleton y la imagen comienza oculta con opacity-0
        const wrapper = mount(ProtectedImage, {
            props: {
                src: '/media?t=var1&p=detail',
                alt: 'Sticker Psycho Clown',
                width: 800,
                height: 800,
                imgTestId: 'skel-img',
            },
        });

        expect(wrapper.find('[data-testid="protected-image-skeleton"]').exists()).toBe(true);
        expect(wrapper.find('[data-testid="skel-img"]').classes()).toContain('opacity-0');

        // 2. Disparar @load oculta el skeleton y muestra la imagen con opacity-100
        await wrapper.find('[data-testid="skel-img"]').trigger('load');
        expect(wrapper.find('[data-testid="protected-image-skeleton"]').exists()).toBe(false);
        expect(wrapper.find('[data-testid="skel-img"]').classes()).toContain('opacity-100');

        // 3. Cambiar src (simulación de cambio de variante) reactiva el shimmer hasta completar @load
        await wrapper.setProps({ src: '/media?t=var2&p=detail' });
        await nextTick();
        expect(wrapper.find('[data-testid="protected-image-skeleton"]').exists()).toBe(true);
        expect(wrapper.find('[data-testid="skel-img"]').classes()).toContain('opacity-0');

        await wrapper.find('[data-testid="skel-img"]').trigger('load');
        expect(wrapper.find('[data-testid="protected-image-skeleton"]').exists()).toBe(false);

        // 4. Si ocurre @error oculta skeleton y emite evento error
        await wrapper.setProps({ src: '/media?t=broken&p=detail' });
        await nextTick();
        expect(wrapper.find('[data-testid="protected-image-skeleton"]').exists()).toBe(true);
        await wrapper.find('[data-testid="skel-img"]').trigger('error');
        expect(wrapper.find('[data-testid="protected-image-skeleton"]').exists()).toBe(false);
        expect(wrapper.emitted('error')).toHaveLength(1);
        wrapper.unmount();

        // 5. showSkeleton=false desactiva completamente el shimmer desde el inicio
        const noSkelWrapper = mount(ProtectedImage, {
            props: {
                src: '/media?t=noskel&p=card',
                alt: 'Sin shimmer',
                imgTestId: 'noskel-img',
                showSkeleton: false,
            },
        });
        expect(noSkelWrapper.find('[data-testid="protected-image-skeleton"]').exists()).toBe(false);
        expect(noSkelWrapper.find('[data-testid="noskel-img"]').classes()).toContain('opacity-100');
        noSkelWrapper.unmount();

        // 6. Imagen ya presente en caché del navegador (complete=true y naturalWidth>0) al montar
        const proto = HTMLImageElement.prototype;
        const origComplete = Object.getOwnPropertyDescriptor(proto, 'complete');
        const origNaturalWidth = Object.getOwnPropertyDescriptor(proto, 'naturalWidth');
        try {
            Object.defineProperty(proto, 'complete', { configurable: true, get: () => true });
            Object.defineProperty(proto, 'naturalWidth', { configurable: true, get: () => 600 });

            const cachedWrapper = mount(ProtectedImage, {
                props: {
                    src: '/media?t=cached&p=card',
                    alt: 'Imagen cacheada',
                    imgTestId: 'cached-img',
                },
            });
            await nextTick();
            expect(cachedWrapper.find('[data-testid="protected-image-skeleton"]').exists()).toBe(false);
            expect(cachedWrapper.find('[data-testid="cached-img"]').classes()).toContain('opacity-100');
            cachedWrapper.unmount();
        } finally {
            if (origComplete) Object.defineProperty(proto, 'complete', origComplete);
            if (origNaturalWidth) Object.defineProperty(proto, 'naturalWidth', origNaturalWidth);
        }

        // 7. Imagen LCP (fetchpriority="high"): omite el nodo skeleton en primer pintado y nunca bloquea con opacity-0,
        // pero sí muestra skeleton y transición al cambiar src (p. ej. cambio de variante)
        const lcpWrapper = mount(ProtectedImage, {
            props: {
                src: '/media?t=lcp1&p=detail',
                alt: 'Imagen principal LCP',
                fetchpriority: 'high',
                loading: 'eager',
                imgTestId: 'lcp-img',
            },
        });
        expect(lcpWrapper.find('[data-testid="protected-image-skeleton"]').exists()).toBe(false);
        expect(lcpWrapper.find('[data-testid="lcp-img"]').classes()).toContain('opacity-100');

        await lcpWrapper.find('[data-testid="lcp-img"]').trigger('load');
        expect(lcpWrapper.find('[data-testid="protected-image-skeleton"]').exists()).toBe(false);

        await lcpWrapper.setProps({ src: '/media?t=lcp2&p=detail' });
        await nextTick();
        expect(lcpWrapper.find('[data-testid="protected-image-skeleton"]').exists()).toBe(true);
        expect(lcpWrapper.find('[data-testid="lcp-img"]').classes()).toContain('opacity-0');

        await lcpWrapper.find('[data-testid="lcp-img"]').trigger('load');
        expect(lcpWrapper.find('[data-testid="protected-image-skeleton"]').exists()).toBe(false);
        expect(lcpWrapper.find('[data-testid="lcp-img"]').classes()).toContain('opacity-100');
        lcpWrapper.unmount();
    });
});
