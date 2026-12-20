/**
 * @file CatalogSkeletons.test.ts
 * @description Pruebas unitarias de accesibilidad, geometría Mobile-First, Dark Mode y ausencia de
 * emojis en `ProductCardSkeleton.vue` y `ProductDetailSkeleton.vue`.
 * @satisfies UT-SKEL-02, RF-01, RF-02, RNF-02, RNF-05
 */

import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import AsyncOverlayFallback from '~/components/AsyncOverlayFallback.vue';
import ProductCardSkeleton from '~/components/ProductCardSkeleton.vue';
import ProductDetailSkeleton from '~/components/ProductDetailSkeleton.vue';
import { defineAsyncOverlay } from '~/composables/ui/asyncOverlay';

const UNICODE_EMOJI_RE = /[\u{1F300}-\u{1FAFF}]/u;

describe('UT-SKEL-02: Skeletons estructurales de catálogo y detalle de producto', () => {
    it('ProductCardSkeleton replica la anatomía de ProductCard con motion-safe, Dark Mode y min-h-[44px]', () => {
        const wrapper = mount(ProductCardSkeleton);

        const root = wrapper.find('[data-testid="product-card-skeleton"]');
        expect(root.exists()).toBe(true);
        expect(root.attributes('aria-hidden')).toBe('true');
        expect(root.classes()).toContain('tarjeta-producto');

        const html = wrapper.html();
        expect(html).toContain('aspect-square');
        expect(html).toContain('lp-skeleton-shimmer');
        expect(html).toContain('dark:bg-slate-700/60');
        expect(html).toContain('min-h-[44px]');
        expect(UNICODE_EMOJI_RE.test(wrapper.text())).toBe(false);

        wrapper.unmount();
    });

    it('ProductDetailSkeleton expone estado accesible aria-busy, Split Layout desktop:col-span-6, Dark Mode y cero emojis', () => {
        const wrapper = mount(ProductDetailSkeleton);

        const root = wrapper.find('[data-testid="product-detail-skeleton"]');
        expect(root.exists()).toBe(true);
        expect(root.element.tagName).toBe('SECTION');
        expect(root.attributes('aria-busy')).toBe('true');
        expect(root.attributes('aria-label')).toBe('Cargando detalle del producto');

        const liveStatus = wrapper.find('output.sr-only');
        expect(liveStatus.exists()).toBe(true);
        expect(liveStatus.text()).toContain('Cargando detalle de la pieza');

        const columns = wrapper.findAll('.desktop\\:col-span-6');
        expect(columns).toHaveLength(2);

        const html = wrapper.html();
        expect(html).toContain('aspect-square');
        expect(html).toContain('lp-skeleton-shimmer');
        expect(html).toContain('dark:bg-slate-800/80');
        expect(html).toContain('min-h-[44px]');
        expect(UNICODE_EMOJI_RE.test(wrapper.text())).toBe(false);

        wrapper.unmount();
    });

    it('AsyncOverlayFallback y defineAsyncOverlay proveen feedback accesible ligero en overlays diferidos', async () => {
        const wrapper = mount(AsyncOverlayFallback);
        const root = wrapper.find('[data-testid="async-overlay-fallback"]');
        expect(root.exists()).toBe(true);
        expect(root.element.tagName).toBe('OUTPUT');
        expect(root.attributes('role')).toBeUndefined();
        expect(root.attributes('aria-live')).toBe('polite');
        expect(wrapper.find('.sr-only').text()).toContain('Cargando panel');
        expect(wrapper.html()).toContain('lp-skeleton-shimmer');
        expect(UNICODE_EMOJI_RE.test(wrapper.text())).toBe(false);
        wrapper.unmount();

        const AsyncComp = defineAsyncOverlay(async () => ProductCardSkeleton);
        expect(AsyncComp).toBeDefined();
    });
});
