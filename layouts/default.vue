<!--
  @file default.vue
  @description Layout público principal del catálogo "Lector Pobre" bajo la dirección
  "Neo-Pop Limpio con Carácter de Taller" y arquitectura Mobile-First.
  Incluye barra de anuncios superior refinada, encabezado tipográfico limpio,
  botón conmutador de tema claro/oscuro (RF-15, RNF-05),
  botón táctil de acceso a la Lista de Pedido con contador en Amarillo Cempasúchil,
  contenedor centrado `max-w-7xl`, pie de página con enlaces a redes sociales
  (Instagram, Facebook y YouTube — RF-05) y el cajón global `CartDrawer.vue`.
  @satisfies RF-01, RF-05, RF-15, RF-16, RF-17, RNF-05
-->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { Moon, ShoppingBag, Sparkles, Sun } from 'lucide-vue-next';
import { defineAsyncOverlay } from '~/composables/ui/asyncOverlay';
import { useCart } from '~/composables/useCart';
import { sanitizarUrlRed } from '~/composables/useSafeUrl';
import { isDomDarkThemeActive, useTheme } from '~/composables/useTheme';
import { useVariantQuickSelect } from '~/composables/useVariantQuickSelect';
import { resolverTokensPaleta } from '~/plugins/palette';
import { resolverClaseVariante, VARIANTES_PERMITIDAS } from '~/plugins/variant';
import type { ConfiguracionGlobal } from '~/types/sanity';

const CartDrawer = defineAsyncOverlay(() => import('~/components/CartDrawer.vue'));
const VariantQuickSelectModal = defineAsyncOverlay(
    () => import('~/components/VariantQuickSelectModal.vue')
);

const { totalItems, toggleCart, isOpen: isCartOpen } = useCart();
const { isOpen: isQuickSelectOpen } = useVariantQuickSelect();
const { isDark, toggleTheme, initTheme } = useTheme();

const hasOpenedCart = ref<boolean>(isCartOpen.value);
const hasOpenedQuickSelect = ref<boolean>(isQuickSelectOpen.value);

watch(
    isCartOpen,
    (open) => {
        if (open) hasOpenedCart.value = true;
    },
    { immediate: true, flush: 'sync' }
);

watch(
    isQuickSelectOpen,
    (open) => {
        if (open) hasOpenedQuickSelect.value = true;
    },
    { immediate: true, flush: 'sync' }
);

const configGlobal = ref<Partial<ConfiguracionGlobal> | null>(null);

const syncChangedCssTokens = (tokens: Record<string, string>): void => {
    if (typeof document === 'undefined') return;
    const rootStyle = document.documentElement.style;
    for (const [key, propVal] of Object.entries(tokens)) {
        if (rootStyle.getPropertyValue(key) !== propVal) {
            rootStyle.setProperty(key, propVal);
        }
    }
};

const aplicarTokensTema = (dark: boolean): void => {
    syncChangedCssTokens(resolverTokensPaleta(configGlobal.value, dark));
};

// Sincronización síncrona de tokens CSS dentro del mismo fotograma que .dark
watch(
    () => isDark.value,
    (dark) => {
        aplicarTokensTema(dark);
    },
    { flush: 'sync' }
);

onMounted(() => {
    initTheme();
    aplicarTokensTema(isDark.value);
});

try {
    const sanity = useSanity();
    const asyncConfig = useAsyncData('layout-global-config', () =>
        sanity.fetch<Partial<ConfiguracionGlobal> | null>(
            `*[_type == "configuracionGlobal"][0]{
                nombreSitio,
                numeroWhatsApp,
                urlInstagram,
                urlFacebook,
                urlTikTok,
                urlYouTube,
                patronDecorativoActivo,
                varianteVisual,
                paletaActiva,
                paletaCustomPrimario,
                paletaCustomSecundario,
                paletaCustomAcento,
                paletaCustomFondo,
                paletaCustomTexto
            }`
        )
    );
    watch(
        () => asyncConfig.data.value,
        (val) => {
            if (val) {
                configGlobal.value = val;
                if (typeof document !== 'undefined') {
                    // Sincronización reactiva inmediata de variante visual
                    const clase = resolverClaseVariante(val.varianteVisual);
                    VARIANTES_PERMITIDAS.forEach((v) => {
                        document.documentElement.classList.remove(`variante-${v}`);
                    });
                    document.documentElement.classList.add(clase);

                    // Sincronización reactiva inmediata de tokens de paleta respetando .dark pre-aplicado
                    const effectiveDark = isDark.value || isDomDarkThemeActive();
                    syncChangedCssTokens(resolverTokensPaleta(val, effectiveDark));
                }
            }
        },
        { immediate: true, flush: 'sync' }
    );
} catch {
    // Fallback seguro fuera de Nuxt runtime
}

const FOOTER_INFO_LINKS = [
    { href: '/info', label: 'Sobre Lector Pobre', testId: 'footer-info-link' },
    { href: '/terminos', label: 'Términos y Condiciones', testId: 'footer-terms-link' },
] as const;

const FALLBACK_INSTAGRAM_URL = 'https://www.instagram.com/lector_pobre';
const FALLBACK_FACEBOOK_URL = 'https://www.facebook.com/profile.php?id=61594042757515';
const FALLBACK_YOUTUBE_URL = 'https://www.youtube.com/@lectorpobre';

const nombreSitio = computed(() => configGlobal.value?.nombreSitio ?? 'Lector Pobre');
const numeroWhatsApp = computed(
    () => configGlobal.value?.numeroWhatsApp ?? ''
);
const urlInstagram = computed(() => {
    const val = configGlobal.value?.urlInstagram;
    if (val && !val.includes('instagram.com/lectorpobre')) {
        return sanitizarUrlRed(val, 'instagram', FALLBACK_INSTAGRAM_URL);
    }
    return FALLBACK_INSTAGRAM_URL;
});
const urlFacebook = computed(() => {
    const val = configGlobal.value?.urlFacebook;
    if (val && !val.includes('facebook.com/lectorpobre')) {
        return sanitizarUrlRed(val, 'facebook', FALLBACK_FACEBOOK_URL);
    }
    return FALLBACK_FACEBOOK_URL;
});
const urlYouTube = computed(() =>
    sanitizarUrlRed(configGlobal.value?.urlYouTube, 'youtube', FALLBACK_YOUTUBE_URL)
);
</script>

<template>
    <div
        class="min-h-screen flex flex-col bg-brand-fondo text-brand-texto font-sans transition-colors duration-200"
        :class="{ 'patron-decorativo-activo': configGlobal?.patronDecorativoActivo }"
    >
        <!-- Barra superior de anuncios del taller -->
        <div class="bg-zinc-900 dark:bg-slate-950 text-white border-b border-zinc-800 py-2 short:py-1 px-4">
            <div class="max-w-7xl mx-auto flex items-center justify-center gap-2 font-sans text-xs font-medium tracking-wide text-center">
                <Sparkles class="w-3.5 h-3.5 text-brand-acento shrink-0" aria-hidden="true" />
                <span>
                    Arte de Yucatán · ¡Llaveros, pines, stickers, prints, tote bags y mucho más! · Cotización directa por WhatsApp
                </span>
            </div>
        </div>

        <!-- Encabezado principal Mobile-First optimizado para liberar espacio above-the-fold en móvil -->
        <header class="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-zinc-200 dark:border-slate-800 transition-colors duration-200">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[4.25rem] short:min-h-[3.25rem] tablet:min-h-[5.75rem] desktop:min-h-[6rem] py-2 short:py-1 tablet:py-3 desktop:py-3 flex items-center justify-between gap-3 tablet:gap-4 desktop:gap-4">
                <!-- Identidad de marca con logotipo del periquito artesano y tipografía -->
                <NuxtLink
                    to="/"
                    class="inline-flex items-center gap-2.5 desktop:gap-4 min-h-[44px] py-0.5 short:py-0 desktop:py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario rounded-lg group"
                    aria-label="Ir al inicio del catálogo de Lector Pobre"
                >
                    <picture class="shrink-0">
                        <source srcset="/logo-122.webp 1x, /logo.webp 2x" type="image/webp" />
                        <img
                            src="/logo.png"
                            alt="Logotipo de Lector Pobre"
                            class="h-14 short:h-9 tablet:h-24 desktop:h-28 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
                            width="122"
                            height="112"
                            loading="eager"
                            decoding="async"
                        />
                    </picture>
                    <div class="flex flex-col justify-center">
                        <span class="font-display font-extrabold text-lg short:text-base tablet:text-2xl desktop:text-2xl tracking-tight text-zinc-900 dark:text-slate-100 leading-none group-hover:text-brand-primario transition-colors">
                            {{ nombreSitio }}
                        </span>
                        <span class="font-sans text-[11px] short:hidden tablet:text-sm tablet:mt-0.5 desktop:text-sm font-semibold text-brand-secundario dark:text-sky-400 tracking-wide mt-0.5 desktop:mt-1">
                            Arte &amp; Artesanías
                        </span>
                    </div>
                </NuxtLink>

                <!-- Acciones del Header: Navegación + Conmutador Dark Mode + Botón Táctil Lista de Pedido -->
                <div class="flex items-center gap-2.5 desktop:gap-4">
                    <NuxtLink
                        to="/"
                        class="hidden desktop:inline-flex items-center min-h-[44px] px-3 py-2 font-display font-bold text-sm text-brand-texto hover:text-brand-secundario transition-colors focus-visible:outline-none focus-visible:underline"
                    >
                        Catálogo
                    </NuxtLink>

                    <!-- Botón Conmutador de Modo Oscuro (RF-15, RNF-05) con contraste >= 4.5:1 -->
                    <button
                        type="button"
                        class="min-h-[44px] min-w-[44px] tablet:min-h-[50px] tablet:min-w-[50px] inline-flex items-center justify-center p-2.5 short:p-2 rounded-lg bg-white dark:bg-slate-800 text-zinc-800 dark:text-amber-400 border-2 border-zinc-900 dark:border-slate-600 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] hover:bg-zinc-100 dark:hover:bg-slate-700 transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer"
                        :aria-label="isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
                        :title="isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
                        data-testid="theme-toggle-button"
                        @click="toggleTheme"
                    >
                        <Sun class="hidden dark:block w-5 h-5 tablet:w-6 tablet:h-6 text-amber-400 transition-transform duration-200 rotate-0 hover:rotate-45" aria-hidden="true" />
                        <Moon class="block dark:hidden w-5 h-5 tablet:w-6 tablet:h-6 text-zinc-800 transition-transform duration-200 -rotate-12 hover:rotate-0" aria-hidden="true" />
                    </button>

                    <button
                        type="button"
                        class="min-h-[44px] tablet:min-h-[50px] inline-flex items-center gap-2 tablet:gap-2.5 desktop:gap-2.5 px-3.5 tablet:px-5 desktop:px-4 py-2 short:py-1.5 rounded-lg bg-brand-primario text-white font-display font-bold text-sm tablet:text-base desktop:text-sm border-2 border-brand-texto dark:border-slate-400 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                        aria-label="Abrir mi lista de pedido"
                        data-testid="open-cart-button"
                        @click="toggleCart"
                    >
                        <ShoppingBag class="w-4 h-4 tablet:w-5 tablet:h-5 desktop:w-4 desktop:h-4 shrink-0" aria-hidden="true" />
                        <span class="hidden tablet:inline desktop:inline">Carrito de Compras</span>
                        <span
                            class="inline-flex items-center justify-center min-w-[1.5rem] tablet:min-w-[1.625rem] h-6 px-1.5 rounded bg-brand-acento text-zinc-950 font-mono text-xs tablet:text-sm desktop:text-xs font-black border border-zinc-950"
                            data-testid="cart-badge-count"
                        >
                            {{ totalItems }}
                        </span>
                    </button>
                </div>
            </div>
        </header>

        <!-- Contenido principal centrado max-w-7xl con espaciado Mobile-First (RNF-05) -->
        <main class="flex-1 w-full max-w-7xl mx-auto px-4 py-4 short:py-3 sm:px-6 desktop:py-8 lg:px-8">
            <slot />
        </main>

        <!-- Pie de página con información, políticas y redes sociales (RF-05) -->
        <footer class="bg-white dark:bg-slate-900 border-t border-zinc-200 dark:border-slate-800 py-10 sm:py-12 mt-12 transition-colors duration-200">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div class="space-y-3 max-w-md">
                    <p class="font-display font-extrabold text-lg text-brand-texto">
                        {{ nombreSitio }} · Arte de Yucatán
                    </p>
                    <p class="font-sans text-sm text-zinc-600 dark:text-slate-400 leading-relaxed">
                        Llaveros acrílicos con protección de resina, pines, art prints, tote bags y stickers ilustrados. Diseños originales. Cotizaciones por WhatsApp.
                    </p>
                    <nav
                        aria-label="Información y políticas del sitio"
                        class="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1"
                        data-testid="footer-info-links"
                    >
                        <NuxtLink
                            v-for="footerLink in FOOTER_INFO_LINKS"
                            :key="footerLink.href"
                            :to="footerLink.href"
                            class="min-h-[44px] inline-flex items-center font-display text-xs sm:text-sm font-bold text-brand-secundario dark:text-sky-300 hover:text-brand-primario dark:hover:text-pink-300 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario rounded"
                            :data-testid="footerLink.testId"
                        >
                            {{ footerLink.label }}
                        </NuxtLink>
                    </nav>
                </div>

                <!-- Iconos vectoriales de redes sociales con estilo táctil (RF-05) -->
                <div class="flex flex-col sm:items-end gap-3">
                    <span class="font-mono text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-slate-300">
                        Síguenos en nuestras redes sociales
                    </span>
                    <div class="flex flex-wrap items-center gap-2.5" data-testid="social-links">
                        <a
                            v-if="urlInstagram"
                            :href="urlInstagram"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-brand-acento dark:hover:bg-brand-acento text-brand-texto dark:text-slate-100 hover:text-zinc-950 dark:hover:text-zinc-950 font-mono text-xs font-bold border-2 border-brand-texto dark:border-slate-600 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                            aria-label="Visitar Instagram de Lector Pobre"
                            data-testid="social-instagram"
                        >
                            <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                            </svg>
                            <span>Instagram</span>
                        </a>

                        <a
                            v-if="urlFacebook"
                            :href="urlFacebook"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-brand-acento dark:hover:bg-brand-acento text-brand-texto dark:text-slate-100 hover:text-zinc-950 dark:hover:text-zinc-950 font-mono text-xs font-bold border-2 border-brand-texto dark:border-slate-600 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                            aria-label="Visitar Facebook de Lector Pobre"
                            data-testid="social-facebook"
                        >
                            <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M22.675 0h-21.35c-.732 0-1.325.593-1.325 1.325v21.351c0 .731.593 1.324 1.325 1.324h11.495v-9.294h-3.128v-3.622h3.128v-2.671c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12v9.293h6.116c.73 0 1.323-.593 1.323-1.325v-21.35c0-.732-.593-1.325-1.325-1.325z"/>
                            </svg>
                            <span>Facebook</span>
                        </a>

                        <a
                            v-if="urlYouTube"
                            :href="urlYouTube"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-brand-acento dark:hover:bg-brand-acento text-brand-texto dark:text-slate-100 hover:text-zinc-950 dark:hover:text-zinc-950 font-mono text-xs font-bold border-2 border-brand-texto dark:border-slate-600 shadow-hard-sm dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)] transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                            aria-label="Visitar YouTube de Lector Pobre"
                            data-testid="social-youtube"
                        >
                            <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                            </svg>
                            <span>YouTube</span>
                        </a>
                    </div>
                </div>
            </div>
        </footer>

        <!-- Cajón lateral global de Lista de Pedido (carga diferida al primer clic) -->
        <CartDrawer v-if="hasOpenedCart" :numero-whats-app="numeroWhatsApp" />

        <!-- Modal rápido global único de selección de variantes (carga diferida al primer clic) -->
        <VariantQuickSelectModal v-if="hasOpenedQuickSelect" />
    </div>
</template>
