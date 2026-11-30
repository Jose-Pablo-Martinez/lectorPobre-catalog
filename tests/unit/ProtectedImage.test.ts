/**
 * @file ProtectedImage.test.ts
 * @description Pruebas unitarias para `components/ProtectedImage.vue` y las utilidades
 * de proxy de imágenes en `composables/useSanityImage.ts` (v1.6.3).
 * @satisfies RF-01, RF-02, RNF-02, RNF-04, RNF-05
 */

import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ProtectedImage from '~/components/ProtectedImage.vue';
import {
    buildProtectedImageUrl,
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
                alt: 'Sticker de prueba',
                width: 600,
                height: 600,
                imgTestId: 'sample-protected-img',
            },
        });

        const img = wrapper.find('[data-testid="sample-protected-img"]');
        expect(img.exists()).toBe(true);
        expect(img.attributes('src')).toBe('/media?t=abc&p=card');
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

    it('resuelve presets cerrados y construye URLs relativas y absolutas sin exponer Sanity', () => {
        expect(resolveImagePreset({ width: 140 })).toBe('thumb');
        expect(resolveImagePreset({ width: 600 })).toBe('card');
        expect(resolveImagePreset({ width: 800 })).toBe('detail');
        expect(resolveImagePreset({ width: 1200 })).toBe('og');
        expect(resolveImagePreset({ width: 1200, preset: 'detail' })).toBe('detail');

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
});
