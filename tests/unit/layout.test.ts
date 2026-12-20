/**
 * @file layout.test.ts
 * @description Pruebas unitarias del layout principal default.vue y conmutador de Dark Mode (RF-15, RNF-05).
 * @satisfies RF-01, RF-05, RF-15, RNF-05
 */

import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it } from 'vitest';
import DefaultLayout from '~/layouts/default.vue';
import { PALETA_DARK_BASE } from '~/plugins/palette';
import { sanitizarHrefWhatsApp, sanitizarUrlRed } from '~/composables/useSafeUrl';
import { setTheme, THEME_STORAGE_KEY, useTheme } from '~/composables/useTheme';

const STUBS_DEFAULT = {
    CartDrawer: true,
};

describe('Layout default.vue: Header y Conmutador Dark Mode (RF-15, RNF-05)', () => {
    beforeEach(() => {
        localStorage.clear();
        document.documentElement.classList.remove('dark');
        setTheme(false);
    });

    it('renderiza el conmutador de tema con icono Moon y aria-label accesible por defecto', () => {
        const wrapper = mount(DefaultLayout, {
            global: {
                stubs: STUBS_DEFAULT,
            },
        });

        const toggleBtn = wrapper.find('[data-testid="theme-toggle-button"]');
        expect(toggleBtn.exists()).toBe(true);
        expect(toggleBtn.attributes('aria-label')).toBe('Cambiar a modo oscuro');
        expect(toggleBtn.attributes('title')).toBe('Cambiar a modo oscuro');
        expect(document.documentElement.classList.contains('dark')).toBe(false);

        // Ambos iconos (Sun y Moon) están presentes en el DOM con clases CSS dark: para evitar hydration mismatch
        const svgs = toggleBtn.findAll('svg');
        expect(svgs).toHaveLength(2);
        expect(svgs[0]?.classes()).toContain('dark:block');
        expect(svgs[0]?.classes()).toContain('text-amber-400');
        expect(svgs[1]?.classes()).toContain('dark:hidden');
    });

    it('conmuta a modo oscuro al presionar el botón en el header', async () => {
        const wrapper = mount(DefaultLayout, {
            global: {
                stubs: STUBS_DEFAULT,
            },
        });

        const toggleBtn = wrapper.find('[data-testid="theme-toggle-button"]');
        await toggleBtn.trigger('click');

        const { isDark } = useTheme();
        expect(isDark.value).toBe(true);
        expect(document.documentElement.classList.contains('dark')).toBe(true);
        expect(toggleBtn.attributes('aria-label')).toBe('Cambiar a modo claro');

        await toggleBtn.trigger('click');
        expect(isDark.value).toBe(false);
        expect(document.documentElement.classList.contains('dark')).toBe(false);
        expect(toggleBtn.attributes('aria-label')).toBe('Cambiar a modo oscuro');
    });

    it('sincroniza aria-label y title en modo oscuro tras montar (onMounted -> initTheme) sin romper hidratación', async () => {
        localStorage.setItem(THEME_STORAGE_KEY, 'dark');

        const wrapper = mount(DefaultLayout, {
            global: {
                stubs: STUBS_DEFAULT,
            },
        });

        await wrapper.vm.$nextTick();

        const toggleBtn = wrapper.find('[data-testid="theme-toggle-button"]');
        expect(document.documentElement.classList.contains('dark')).toBe(true);
        expect(toggleBtn.attributes('aria-label')).toBe('Cambiar a modo claro');
        expect(toggleBtn.attributes('title')).toBe('Cambiar a modo claro');
    });

    it('preserva tokens oscuros cuando html.dark ya venía aplicado antes de montar (anti-FOUC)', () => {
        localStorage.setItem(THEME_STORAGE_KEY, 'dark');
        document.documentElement.classList.add('dark');
        document.documentElement.style.setProperty(
            '--color-brand-fondo',
            PALETA_DARK_BASE['--color-brand-fondo']
        );

        mount(DefaultLayout, {
            global: {
                stubs: STUBS_DEFAULT,
            },
        });

        expect(document.documentElement.classList.contains('dark')).toBe(true);
        expect(document.documentElement.style.getPropertyValue('--color-brand-fondo')).toBe(
            PALETA_DARK_BASE['--color-brand-fondo']
        );
    });

    it('renderiza enlaces de redes sociales y carrito con contraste accesible', () => {
        const wrapper = mount(DefaultLayout, {
            global: {
                stubs: STUBS_DEFAULT,
            },
        });

        const cartBtn = wrapper.find('[data-testid="open-cart-button"]');
        expect(cartBtn.exists()).toBe(true);

        const socialLinks = wrapper.find('[data-testid="social-links"]');
        expect(socialLinks.exists()).toBe(true);

        // v1.5.0: enlaces a /info y /terminos en footer, sin saturar el header
        const headerHtml = wrapper.find('header').html();
        expect(headerHtml).not.toContain('/info');
        expect(headerHtml).not.toContain('/terminos');

        const infoLink = wrapper.find('[data-testid="footer-info-link"]');
        const termsLink = wrapper.find('[data-testid="footer-terms-link"]');
        expect(infoLink.attributes('href')).toBe('/info');
        expect(termsLink.attributes('href')).toBe('/terminos');
    });

    it('V-06: sanitizarUrlRed valida esquema https y host oficial por red social y bloquea javascript:/phishing', () => {
        const fbFallback = 'https://www.facebook.com/profile.php?id=61594042757515';
        const igFallback = 'https://www.instagram.com/lector_pobre';
        const ytFallback = 'https://www.youtube.com/@lectorpobre';
        const ttFallback = 'https://www.tiktok.com/@lectorpobre';

        // URLs legítimas aceptadas
        expect(sanitizarUrlRed('https://www.instagram.com/lector_pobre_arte', 'instagram', igFallback)).toBe(
            'https://www.instagram.com/lector_pobre_arte'
        );
        expect(sanitizarUrlRed('https://fb.com/lectorpobre', 'facebook', fbFallback)).toBe(
            'https://fb.com/lectorpobre'
        );
        expect(sanitizarUrlRed('https://m.facebook.com/lectorpobre', 'facebook', fbFallback)).toBe(
            'https://m.facebook.com/lectorpobre'
        );
        expect(sanitizarUrlRed('https://youtu.be/dQw4w9WgXcQ', 'youtube', ytFallback)).toBe(
            'https://youtu.be/dQw4w9WgXcQ'
        );
        expect(sanitizarUrlRed('https://www.tiktok.com/@lector_pobre', 'tiktok', ttFallback)).toBe(
            'https://www.tiktok.com/@lector_pobre'
        );

        // Esquemas peligrosos o no-HTTPS rechazados -> devuelve fallback
        expect(sanitizarUrlRed('javascript:alert(1)', 'instagram', igFallback)).toBe(igFallback);
        expect(sanitizarUrlRed('data:text/html,<script>alert(1)</script>', 'facebook', fbFallback)).toBe(
            fbFallback
        );
        expect(sanitizarUrlRed('http://www.instagram.com/lector_pobre', 'instagram', igFallback)).toBe(
            igFallback
        );

        // Dominios de phishing o cruzados rechazados -> devuelve fallback
        expect(sanitizarUrlRed('https://instagram.com.evil.example/phish', 'instagram', igFallback)).toBe(
            igFallback
        );
        expect(sanitizarUrlRed('https://notinstagram.com/lector_pobre', 'instagram', igFallback)).toBe(
            igFallback
        );
        expect(sanitizarUrlRed('https://www.youtube.com/@lectorpobre', 'instagram', igFallback)).toBe(
            igFallback
        );

        // Valores vacíos, nulos o malformados -> devuelve fallback
        expect(sanitizarUrlRed('', 'youtube', ytFallback)).toBe(ytFallback);
        expect(sanitizarUrlRed('   ', 'youtube', ytFallback)).toBe(ytFallback);
        expect(sanitizarUrlRed(null, 'youtube', ytFallback)).toBe(ytFallback);
        expect(sanitizarUrlRed(undefined, 'youtube', ytFallback)).toBe(ytFallback);
        expect(sanitizarUrlRed(':::url-invalida:::', 'youtube', ytFallback)).toBe(ytFallback);
    });

    it('V-06: sanitizarHrefWhatsApp acepta solo https://wa.me/ con formato seguro', () => {
        expect(sanitizarHrefWhatsApp('https://wa.me/5219991234567?text=Hola%20mundo')).toBe(
            'https://wa.me/5219991234567?text=Hola%20mundo'
        );
        expect(sanitizarHrefWhatsApp('https://wa.me/?text=Hola')).toBe('https://wa.me/?text=Hola');

        expect(sanitizarHrefWhatsApp('javascript:alert(1)')).toBeUndefined();
        expect(sanitizarHrefWhatsApp('https://evil.com/5219991234567?text=Hola')).toBeUndefined();
        expect(sanitizarHrefWhatsApp('http://wa.me/5219991234567?text=Hola')).toBeUndefined();
        expect(sanitizarHrefWhatsApp('https://wa.me/123?text=Hola')).toBeUndefined();
        expect(sanitizarHrefWhatsApp('https://wa.me/5219991234567?text=con espacio')).toBeUndefined();
        expect(sanitizarHrefWhatsApp(null)).toBeUndefined();
        expect(sanitizarHrefWhatsApp(undefined)).toBeUndefined();
    });

    it('UT-RESP-02: compacta header sticky en short y reserva controles de escritorio para desktop', () => {
        const wrapper = mount(DefaultLayout, {
            global: {
                stubs: STUBS_DEFAULT,
            },
        });

        const headerContainer = wrapper.find('header > div');
        expect(headerContainer.classes()).toContain('short:min-h-[3.25rem]');
        expect(headerContainer.classes()).toContain('desktop:min-h-[6rem]');

        const logoImg = wrapper.find('header img');
        expect(logoImg.classes()).toContain('short:h-9');
        expect(logoImg.classes()).toContain('tablet:h-24');
        expect(logoImg.classes()).toContain('desktop:h-28');

        const catalogLink = wrapper
            .findAll('header a')
            .find((a) => a.text().includes('Catálogo'));
        expect(catalogLink?.classes()).toContain('hidden');
        expect(catalogLink?.classes()).toContain('desktop:inline-flex');

        const cartBtn = wrapper.find('[data-testid="open-cart-button"]');
        expect(cartBtn.classes()).toContain('tablet:min-h-[50px]');

        const cartTextSpan = cartBtn
            .findAll('span')
            .find((s) => s.text() === 'Carrito de Compras');
        expect(cartTextSpan?.classes()).toContain('hidden');
        expect(cartTextSpan?.classes()).toContain('tablet:inline');
        expect(cartTextSpan?.classes()).toContain('desktop:inline');
    });
});
