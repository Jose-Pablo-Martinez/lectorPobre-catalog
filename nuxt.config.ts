// https://nuxt.com/docs/api/configuration/nuxt-config
import { registerProductPrerenderRoutes } from './server/utils/sitemap';

const GOOGLE_FONTS_URL =
    'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@500;600;700;800;900&family=Space+Grotesk:wght@500;600;700&display=swap';

export default defineNuxtConfig({
    compatibilityDate: '2024-04-03',
    devtools: { enabled: false },
    // Evita errores de pre-transformación "#app-manifest" en Nuxt 3.21 + Vite 7 durante `nuxt dev` sin afectar el build SSG
    experimental: { appManifest: false },
    modules: ['@nuxtjs/tailwindcss', '@nuxtjs/sanity'],

    tailwindcss: {
        cssPath: '~/assets/css/global.css',
    },

    // Excluir subdirectorios del monorepo (como sanity/node_modules con miles de archivos)
    // y archivos placeholder vacíos para evitar bloqueos del watcher y fallos EPIPE en esbuild.
    ignore: [
        'sanity/**',
        'api/**',
        'internal/**',
        'pkg/**',
        'tests/**',
        'coverage/**',
        'scripts/**',
        'docs/**',
        'playwright-report/**',
        'test-results/**',
        'layouts/admin.vue',
        'pages/admin/**',
        'middleware/auth.ts',
    ],

    watchers: {
        chokidar: {
            ignored: [
                /[\\/]node_modules[\\/]/,
                /[\\/]\.git[\\/]/,
                /[\\/]\.nuxt[\\/]/,
                /[\\/]sanity[\\/]/,
                /[\\/]api[\\/]/,
                /[\\/]internal[\\/]/,
                /[\\/]pkg[\\/]/,
                /[\\/]coverage[\\/]/,
                /[\\/]tests[\\/]/,
                /[\\/]scripts[\\/]/,
                /[\\/]docs[\\/]/,
            ],
        },
    },

    vite: {
        optimizeDeps: {
            include: ['lucide-vue-next', 'fuse.js'],
        },
        server: {
            watch: {
                ignored: [
                    '**/sanity/**',
                    '**/api/**',
                    '**/internal/**',
                    '**/pkg/**',
                    '**/coverage/**',
                    '**/tests/**',
                    '**/scripts/**',
                    '**/docs/**',
                ],
            },
        },
    },

    sanity: {
        projectId: process.env.NUXT_PUBLIC_SANITY_PROJECT_ID || 'rbrk7xv9',
        dataset: process.env.NUXT_PUBLIC_SANITY_DATASET || 'staging',
        useCdn: false, // En compilación SSG siempre consultar la API en vivo sin caché para garantizar datos frescos
        apiVersion: '2024-01-01',
    },

    nitro: {
        preset: 'vercel-static', // Prepara el proyecto como Static Site Generation (SSG) en Vercel
        prerender: {
            crawlLinks: process.env.NODE_ENV === 'production',
            routes: ['/', '/info', '/terminos', '/sitemap.xml'],
        },
    },

    hooks: {
        async 'prerender:routes'(ctx) {
            await registerProductPrerenderRoutes(ctx.routes);
        },
    },

    runtimeConfig: {
        public: {
            siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://lectorpobre.vercel.app',
            useImageProxy:
                process.env.NUXT_PUBLIC_USE_IMAGE_PROXY !== undefined
                    ? process.env.NUXT_PUBLIC_USE_IMAGE_PROXY !== 'false'
                    : process.env.NODE_ENV === 'production',
            googleSiteVerification: process.env.NUXT_PUBLIC_GOOGLE_SITE_VERIFICATION || '',
            plausibleDomain: process.env.NUXT_PUBLIC_PLAUSIBLE_DOMAIN || '',
        },
    },

    app: {
        head: {
            htmlAttrs: { lang: 'es' },
            meta: [
                { name: 'viewport', content: 'width=device-width, initial-scale=1' },
                { name: 'robots', content: 'index, follow' },
                { property: 'og:site_name', content: 'Lector Pobre' },
                { property: 'og:type', content: 'website' },
                {
                    property: 'og:image',
                    content: `${process.env.NUXT_PUBLIC_SITE_URL || 'https://lectorpobre.vercel.app'}/logo.png`,
                },
                {
                    name: 'twitter:image',
                    content: `${process.env.NUXT_PUBLIC_SITE_URL || 'https://lectorpobre.vercel.app'}/logo.png`,
                },
                ...(process.env.NUXT_PUBLIC_GOOGLE_SITE_VERIFICATION
                    ? [
                          {
                              name: 'google-site-verification',
                              content: process.env.NUXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
                          },
                      ]
                    : []),
            ],
            style: [
                {
                    id: 'lector-pobre-dark-base',
                    innerHTML:
                        'html.dark{color-scheme:dark;background-color:#0f1217;color:#f1f5f9;--color-brand-fondo:#0f1217;--color-brand-texto:#f1f5f9}',
                },
            ],
            script: [
                {
                    id: 'lector-pobre-theme-init',
                    innerHTML:
                        "(function(){try{if(localStorage.getItem('lp:theme')==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();",
                },
                ...(process.env.NUXT_PUBLIC_PLAUSIBLE_DOMAIN
                    ? [
                          {
                              defer: true,
                              'data-domain': process.env.NUXT_PUBLIC_PLAUSIBLE_DOMAIN,
                              src: 'https://plausible.io/js/script.tagged-events.js',
                          },
                      ]
                    : []),
            ],
            link: [
                { rel: 'icon', type: 'image/png', href: '/favicon.png' },
                { rel: 'shortcut icon', href: '/favicon.ico' },
                { rel: 'apple-touch-icon', href: '/favicon.png' },
                { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
                {
                    rel: 'preconnect',
                    href: 'https://fonts.gstatic.com',
                    crossorigin: '',
                },
                {
                    rel: 'preload',
                    as: 'style',
                    href: GOOGLE_FONTS_URL,
                },
                {
                    rel: 'stylesheet',
                    href: GOOGLE_FONTS_URL,
                    media: 'print',
                    onload: "this.media='all'",
                },
            ],
            noscript: [
                {
                    innerHTML: `<link rel="stylesheet" href="${GOOGLE_FONTS_URL}">`,
                },
            ],
        },
    },
});
