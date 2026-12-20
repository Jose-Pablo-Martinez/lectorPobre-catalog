<!--
  @file [slug].vue
  @description Vista de detalle de producto (`/product/[slug]`) optimizada Mobile-First.
  Presenta galería 1:1 sincronizada con variantes (`coalesce(variante.imagen, padre.imagenPrincipal)`),
  selector táctil `VariantSelector` (`radiogroup`), Buy Box prioritario above-the-fold antes de
  descripción y etiquetas colapsables, deep-linking bidireccional `?variante=`, barra sticky móvil
  (`< lg`) controlada por `IntersectionObserver`, verificación de stock en tiempo real por variante,
  reseñas (`StarRating`, `CommentForm`), similares y vistos recientemente.
  Compatible con Dark Mode (RF-15, RNF-05).
  @satisfies RF-02, RF-03, RF-06, RF-07, RF-14, RF-15, RF-17, RF-20, RF-21, RF-22, RNF-05
-->
<script setup lang="ts">
import {
    computed,
    onBeforeUnmount,
    onMounted,
    ref,
    useTemplateRef,
    watch,
} from 'vue';
import {
    Check,
    CircleAlert,
    ShoppingBag,
    Tag,
} from 'lucide-vue-next';
import CatalogBreadcrumbNav from '~/components/CatalogBreadcrumbNav.vue';
import CommentForm, { type RatingUpdatedPayload } from '~/components/CommentForm.vue';
import ProductDetailSkeleton from '~/components/ProductDetailSkeleton.vue';
import ProductGallery from '~/components/ProductGallery.vue';
import ProductMobileStickyBar from '~/components/ProductMobileStickyBar.vue';
import ProductSecondaryInfo from '~/components/ProductSecondaryInfo.vue';
import QuantityStepper from '~/components/QuantityStepper.vue';
import RecentlyViewed from '~/components/RecentlyViewed.vue';
import SimilarProducts from '~/components/SimilarProducts.vue';
import StarRating from '~/components/StarRating.vue';
import StockIndicator from '~/components/StockIndicator.vue';
import TermsNoticeLink from '~/components/TermsNoticeLink.vue';
import VariantSelector from '~/components/VariantSelector.vue';
import WhatsAppButton from '~/components/WhatsAppButton.vue';
import { getProductSubcategories } from '~/composables/catalog/catalogFilters';
import { applyOptimisticRatingUpdate } from '~/composables/catalog/productRatingState';
import {
    findBestInitialVariant,
    getActiveVariants,
    getVariantStock,
    hasProductVariants,
    resolveVariantImage,
} from '~/composables/catalog/productVariants';
import { useAnalytics } from '~/composables/useAnalytics';
import { obtenerClasesBotonPedido, useCart } from '~/composables/useCart';
import { useCartFeedback } from '~/composables/useCartFeedback';
import {
    CATALOG_PRODUCTS_QUERY,
    PRODUCTO_GROQ_FIELDS,
    PUBLIC_COMMENTS_GROQ_FIELDS,
} from '~/composables/useCatalog';
import { useRecentlyViewed } from '~/composables/useRecentlyViewed';
import { useSanityImage } from '~/composables/useSanityImage';
import { useStock } from '~/composables/useStock';
import { buildProductJsonLd } from '~/composables/useStructuredData';
import { useVariantQuickSelect } from '~/composables/useVariantQuickSelect';
import {
    construirUrlWhatsApp,
    formatearPrecioMXN,
} from '~/composables/useWhatsApp';
import type {
    Comentario,
    ConfiguracionGlobal,
    Producto,
    ProductoVariante,
    SanityImage,
} from '~/types/sanity';

export interface ProductDetailPageProps {
    initialProducto?: Producto | null;
    initialComentarios?: Comentario[];
    initialConfig?: Partial<ConfiguracionGlobal> | null;
    initialCatalogo?: Producto[];
    initialVariantKey?: string;
    initialPending?: boolean;
}

const {
    initialProducto = undefined,
    initialComentarios = undefined,
    initialConfig = undefined,
    initialCatalogo = undefined,
    initialVariantKey = undefined,
    initialPending = false,
} = defineProps<ProductDetailPageProps>();

const producto = ref<Producto | null>(initialProducto ?? null);
const comentarios = ref<Comentario[]>(initialComentarios ?? []);
const configGlobal = ref<Partial<ConfiguracionGlobal> | null>(
    initialConfig ?? null
);
const catalogoProductos = ref<Producto[]>(initialCatalogo ?? []);
const pendingDetalle = ref<boolean>(initialPending);

interface CachedCatalogPayload {
    productos?: Producto[];
    configGlobal?: Partial<ConfiguracionGlobal> | null;
}

const hydrateFromCatalogCache = (targetSlug: string): boolean => {
    if (typeof useNuxtData !== 'function') {
        return false;
    }
    try {
        const cached = useNuxtData<CachedCatalogPayload | null>(
            'catalogo-lectorpobre'
        ).data.value;
        if (!cached?.productos?.length) {
            return false;
        }
        if (catalogoProductos.value.length === 0) {
            catalogoProductos.value = cached.productos;
        }
        if (!configGlobal.value && cached.configGlobal) {
            configGlobal.value = cached.configGlobal;
        }
        const cachedProduct = cached.productos.find(
            (p) => p.slug?.current === targetSlug && p.activo !== false
        );
        if (!cachedProduct) {
            return false;
        }
        producto.value = cachedProduct;
        pendingDetalle.value = false;
        return true;
    } catch {
        return false;
    }
};

// Consulta en entorno Nuxt cuando no se inyectan props de prueba
if (initialProducto === undefined) {
    try {
        const route = useRoute();
        const slugParam = computed(() => String(route.params.slug ?? ''));
        const sanity = useSanity();

        if (!hydrateFromCatalogCache(slugParam.value)) {
            pendingDetalle.value = true;
        }

        const { data, pending } = useAsyncData(
            () => `producto-detalle-${slugParam.value}`,
            async () => {
                const catalogPromise =
                    catalogoProductos.value.length > 0
                        ? Promise.resolve(catalogoProductos.value)
                        : sanity.fetch<Producto[]>(CATALOG_PRODUCTS_QUERY);

                const [prod, cfg, todos] = await Promise.all([
                    sanity.fetch<(Producto & { comentarios?: Comentario[] }) | null>(
                        `*[_type == "producto" && activo == true && slug.current == $slug][0]{
                            ${PRODUCTO_GROQ_FIELDS},
                            "comentarios": *[_type == "comentario" && producto._ref == ^._id && estado == "aprobado"] | order(fechaCreacion desc){
                                ${PUBLIC_COMMENTS_GROQ_FIELDS}
                            }
                        }`,
                        { slug: slugParam.value }
                    ),
                    sanity.fetch<Partial<ConfiguracionGlobal> | null>(
                        `*[_type == "configuracionGlobal"][0]{
                            nombreSitio,
                            numeroWhatsApp,
                            mensajeWhatsApp,
                            umbralStockBajo
                        }`
                    ),
                    catalogPromise,
                ]);

                return {
                    producto: prod ?? null,
                    comentarios: prod?.comentarios ?? [],
                    config: cfg ?? null,
                    catalogo: todos ?? [],
                };
            },
            {
                lazy: true,
                watch: [slugParam],
            }
        );

        watch(slugParam, (nextSlug, prevSlug) => {
            if (nextSlug && nextSlug !== prevSlug) {
                comentarios.value = [];
                if (!hydrateFromCatalogCache(nextSlug)) {
                    producto.value = null;
                    pendingDetalle.value = true;
                }
            }
        });

        watch(
            () => data.value,
            (val) => {
                if (val) {
                    producto.value = val.producto;
                    comentarios.value = val.comentarios;
                    configGlobal.value = val.config;
                    catalogoProductos.value = val.catalogo;
                }
            },
            { immediate: true, flush: 'sync' }
        );

        watch(
            () => pending.value,
            (isPending) => {
                // Evita mostrar skeleton cuando la ficha ya se hidrató desde la caché del catálogo
                pendingDetalle.value = Boolean(isPending) && !producto.value;
            },
            { immediate: true, flush: 'sync' }
        );
    } catch {
        // Fallback seguro en entorno de pruebas unitarias
    }
}

const { urlFor } = useSanityImage();
const {
    addItem,
    openCart,
    isOpen: isCartOpen,
    getItemQuantity,
    reconcileWithCatalog,
} = useCart();
const { isOpen: isQuickSelectOpen } = useVariantQuickSelect();
const { addProduct: registrarVistoReciente } = useRecentlyViewed();
const { trackProductView, trackRatingSubmitted } = useAnalytics();
const {
    recentlyAdded: recienAgregado,
    stockLimitReached: limiteStockDetalle,
    triggerAdded,
    triggerStockLimit,
    resetFeedback,
} = useCartFeedback();

watch(
    catalogoProductos,
    (lista) => {
        if (Array.isArray(lista) && lista.length > 0) {
            reconcileWithCatalog(lista);
        }
    },
    { immediate: true }
);

const umbralStockBajo = computed<number>(
    () => configGlobal.value?.umbralStockBajo ?? 5
);

// Stock en tiempo real para simples y por variante (RF-03)
const {
    stock: stockTiempoReal,
    stockPorVariante,
    cargando: cargandoStock,
    consultarStock,
} = useStock(producto.value?._id ?? '', {
    initialStock: producto.value?.stock,
    initialVariants: producto.value?.variantes,
    umbralStockBajo: umbralStockBajo.value,
    autoFetch: initialProducto === undefined,
});

const tieneVariantes = computed<boolean>(() =>
    hasProductVariants(producto.value)
);

const variantesActivas = computed<ProductoVariante[]>(() =>
    getActiveVariants(producto.value)
);

// Inicialización determinista SSR-safe (sin leer route.query en setup)
const selectedVariantKey = ref<string>(
    findBestInitialVariant(producto.value, initialVariantKey ?? null)?._key ?? ''
);

const varianteActiva = computed<ProductoVariante | null>(() => {
    if (!tieneVariantes.value) return null;
    if (selectedVariantKey.value) {
        const matched = variantesActivas.value.find(
            (v) => v._key === selectedVariantKey.value
        );
        if (matched) return matched;
    }
    return findBestInitialVariant(producto.value, initialVariantKey ?? null);
});

const stockActual = computed<number>(() => {
    if (tieneVariantes.value) {
        return getVariantStock(varianteActiva.value, stockPorVariante.value);
    }
    return stockTiempoReal.value ?? producto.value?.stock ?? 0;
});

const agotado = computed<boolean>(() => stockActual.value <= 0);

const cantidadEnCarrito = computed<number>(() => {
    if (!producto.value) return 0;
    return tieneVariantes.value
        ? getItemQuantity(producto.value._id, varianteActiva.value?._key)
        : getItemQuantity(producto.value._id);
});

const stockRestanteParaAgregar = computed<number>(() =>
    Math.max(0, stockActual.value - cantidadEnCarrito.value)
);

const limiteCarritoDetalle = computed<boolean>(
    () => !agotado.value && stockRestanteParaAgregar.value <= 0
);

const mostrarLimiteDetalle = computed<boolean>(
    () => limiteStockDetalle.value || (limiteCarritoDetalle.value && !recienAgregado.value)
);

const botonDetalleDeshabilitado = computed<boolean>(
    () => agotado.value || (limiteCarritoDetalle.value && !recienAgregado.value)
);

const subcategoriasProducto = computed(() =>
    producto.value ? getProductSubcategories(producto.value) : []
);
const subcategoriaPrincipal = computed(
    () => subcategoriasProducto.value[0] ?? null
);

const appendUniqueImage = (
    lista: SanityImage[],
    img: SanityImage | null | undefined
): void => {
    if (!img) return;
    const refId = img.asset?._ref;
    if (refId && lista.some((existente) => existente.asset?._ref === refId)) {
        return;
    }
    lista.push(img);
};

// Galería 1:1 sincronizada: antepone foto propia de variante solo si difiere de la principal
const galeriaImagenes = computed<SanityImage[]>(() => {
    if (!producto.value) return [];
    const lista: SanityImage[] = [];
    const principalRef = producto.value.imagenPrincipal?.asset?._ref;
    const variantImg = varianteActiva.value?.imagen;

    if (variantImg?.asset?._ref && variantImg.asset._ref !== principalRef) {
        appendUniqueImage(lista, variantImg);
    }
    appendUniqueImage(lista, producto.value.imagenPrincipal);
    if (Array.isArray(producto.value.imagenes)) {
        for (const img of producto.value.imagenes) {
            appendUniqueImage(lista, img);
        }
    }
    return lista;
});

const resolvedActiveImageRef = computed<string | null>(
    () =>
        resolveVariantImage(producto.value, varianteActiva.value)?.asset?._ref ??
        null
);

const precioActivo = computed<number | undefined>(() =>
    tieneVariantes.value ? varianteActiva.value?.precio : producto.value?.precio
);

const precioFormateado = computed<string>(() =>
    formatearPrecioMXN(precioActivo.value, 'Precio por cotizar')
);

const cantidadSeleccionada = ref(1);

watch(stockRestanteParaAgregar, (maxDisponible) => {
    if (maxDisponible > 0 && cantidadSeleccionada.value > maxDisponible) {
        cantidadSeleccionada.value = maxDisponible;
    } else if (cantidadSeleccionada.value < 1) {
        cantidadSeleccionada.value = 1;
    }
});

const extractFirstQueryValue = (rawParam: unknown): string | null => {
    if (typeof rawParam === 'string') {
        return rawParam;
    }
    if (Array.isArray(rawParam) && typeof rawParam[0] === 'string') {
        return rawParam[0];
    }
    return null;
};

const syncVariantFromRouteParam = (rawParam: unknown): void => {
    if (!producto.value || !tieneVariantes.value) return;
    const requested = extractFirstQueryValue(rawParam);
    const best = findBestInitialVariant(producto.value, requested);
    if (best && best._key !== selectedVariantKey.value) {
        selectedVariantKey.value = best._key;
    }
};

const replaceVariantQueryParam = (variantKey: string): void => {
    try {
        const route = useRoute();
        const router = useRouter();
        if (!route || !router) return;
        const nextQuery: Record<string, string | string[] | null | undefined> = {
            ...(route.query as Record<string, string | string[] | null | undefined>),
            variante: variantKey,
        };
        void router.replace({ query: nextQuery });
    } catch {
        // Fallback seguro fuera del runtime de Vue Router
    }
};

const manejarSeleccionVariante = (nextKey: string): void => {
    if (!nextKey || nextKey === selectedVariantKey.value) return;
    selectedVariantKey.value = nextKey;
    resetFeedback();
    const maxDisponible = stockRestanteParaAgregar.value;
    if (maxDisponible > 0 && cantidadSeleccionada.value > maxDisponible) {
        cantidadSeleccionada.value = maxDisponible;
    }
    replaceVariantQueryParam(nextKey);
};

// Enlace directo de WhatsApp con variante y cantidad seleccionadas (RF-02, RF-17)
const urlWhatsApp = computed<string>(() => {
    if (!producto.value) return '';
    return construirUrlWhatsApp(
        configGlobal.value?.numeroWhatsApp ?? '',
        producto.value.nombre,
        configGlobal.value?.mensajeWhatsApp,
        precioActivo.value,
        cantidadSeleccionada.value,
        varianteActiva.value?.nombre
    );
});

const clasesBotonDetallePedido = computed<string>(() =>
    obtenerClasesBotonPedido(
        agotado.value,
        recienAgregado.value,
        'hard',
        mostrarLimiteDetalle.value
    )
);

const estadoAnuncioCompra = computed<string>(() => {
    if (mostrarLimiteDetalle.value) {
        return 'Stock máximo alcanzado en tu carrito.';
    }
    if (recienAgregado.value) {
        return 'Pieza agregada a tu carrito.';
    }
    return '';
});

const manejarAgregarLista = (): void => {
    if (!producto.value || agotado.value) return;
    if (
        limiteCarritoDetalle.value ||
        cantidadSeleccionada.value > stockRestanteParaAgregar.value
    ) {
        triggerStockLimit(2000);
        return;
    }

    const exito = tieneVariantes.value && varianteActiva.value
        ? addItem(producto.value, cantidadSeleccionada.value, {
              ...varianteActiva.value,
              stock: stockActual.value,
          })
        : addItem(
              { ...producto.value, stock: stockActual.value },
              cantidadSeleccionada.value
          );

    if (exito) {
        triggerAdded(1200);
        openCart();
    } else {
        triggerStockLimit(2000);
    }
};

const manejarRatingActualizado = (evento: RatingUpdatedPayload | number): void => {
    if (!producto.value) return;
    const { productoActualizado, nuevoValor } = applyOptimisticRatingUpdate(
        producto.value,
        evento
    );
    producto.value = productoActualizado;
    trackRatingSubmitted(productoActualizado._id, nuevoValor);
};

// Barra sticky inferior exclusiva móvil (< lg) observando el Buy Box y el footer
const buyBoxRef = useTemplateRef<HTMLElement>('buyBoxRef');
const buyBoxOutOfView = ref(false);
const footerInView = ref(false);
let buyBoxObserver: IntersectionObserver | null = null;
let footerObserver: IntersectionObserver | null = null;

const mostrarBarraStickyMovil = computed<boolean>(
    () =>
        Boolean(producto.value) &&
        buyBoxOutOfView.value &&
        !footerInView.value &&
        !isCartOpen.value &&
        !isQuickSelectOpen.value &&
        !agotado.value &&
        !limiteCarritoDetalle.value
);

const etiquetaStickyMovil = computed<string>(() => {
    if (tieneVariantes.value && varianteActiva.value) {
        return varianteActiva.value.nombre;
    }
    return producto.value?.nombre ?? '';
});

onMounted(() => {
    if (producto.value) {
        registrarVistoReciente(producto.value);
        trackProductView(producto.value._id, producto.value.nombre);
    }

    try {
        const route = useRoute();
        if (route?.query) {
            syncVariantFromRouteParam(route.query.variante);
            watch(
                () => route.query.variante,
                (nextQueryVar) => {
                    syncVariantFromRouteParam(nextQueryVar);
                }
            );
        }
    } catch {
        // Fallback seguro en pruebas unitarias sin router
    }

    if (typeof globalThis.IntersectionObserver === 'function') {
        watch(
            buyBoxRef,
            (el) => {
                buyBoxObserver?.disconnect();
                buyBoxObserver = null;
                if (!el) {
                    buyBoxOutOfView.value = false;
                    return;
                }
                buyBoxObserver = new globalThis.IntersectionObserver(
                    (entries) => {
                        const entry = entries[0];
                        if (entry) {
                            buyBoxOutOfView.value = !entry.isIntersecting;
                        }
                    },
                    { threshold: 0.1 }
                );
                buyBoxObserver.observe(el);
            },
            { immediate: true }
        );

        const footerEl =
            typeof document !== 'undefined' ? document.querySelector('footer') : null;
        if (footerEl) {
            footerObserver = new globalThis.IntersectionObserver(
                (entries) => {
                    const entry = entries[0];
                    if (entry) {
                        footerInView.value = entry.isIntersecting;
                    }
                },
                { threshold: 0.05 }
            );
            footerObserver.observe(footerEl);
        }
    }
});

onBeforeUnmount(() => {
    buyBoxObserver?.disconnect();
    buyBoxObserver = null;
    footerObserver?.disconnect();
    footerObserver = null;
});

watch(
    () => producto.value?._id,
    (id) => {
        if (id && producto.value) {
            registrarVistoReciente(producto.value);
            trackProductView(producto.value._id, producto.value.nombre);
            selectedVariantKey.value =
                findBestInitialVariant(producto.value, initialVariantKey ?? null)?._key ?? '';
            if (initialProducto === undefined) {
                void consultarStock(id);
            }
        }
    }
);

// Metadatos SEO, Open Graph y Datos Estructurados JSON-LD (RF-20)
try {
    const siteUrl = 'https://lectorpobre.vercel.app';
    const canonicalUrl = computed(() => {
        const slug = producto.value?.slug?.current;
        return slug ? `${siteUrl}/product/${encodeURIComponent(slug)}` : siteUrl;
    });

    const ogImageUrl = computed<string | null>(() =>
        producto.value?.imagenPrincipal
            ? urlFor(producto.value.imagenPrincipal, {
                  width: 1200,
                  preset: 'og',
                  absolute: true,
              })
            : null
    );

    const schemaJsonLd = computed(() => {
        if (!producto.value) return null;
        return buildProductJsonLd({
            producto: producto.value,
            siteUrl,
            imageUrl: ogImageUrl.value,
            stockActual: stockActual.value,
            stockPorVariante: stockPorVariante.value,
            resolveImageUrl: (img) =>
                img
                    ? urlFor(img, {
                          width: 1200,
                          preset: 'og',
                          absolute: true,
                      })
                    : null,
            comentarios: comentarios.value,
        });
    });

    useSeoMeta({
        title: () =>
            producto.value
                ? `${producto.value.nombre} | Lector Pobre`
                : 'Detalle de pieza | Lector Pobre',
        description: () =>
            producto.value?.descripcion?.slice(0, 160) ??
            'Pieza ilustrada del taller Lector Pobre.',
        ogTitle: () => producto.value?.nombre ?? 'Lector Pobre',
        ogDescription: () => producto.value?.descripcion?.slice(0, 160) ?? '',
        ogUrl: () => canonicalUrl.value,
        ogImage: () => ogImageUrl.value ?? `${siteUrl}/logo.png`,
        twitterImage: () => ogImageUrl.value ?? `${siteUrl}/logo.png`,
        twitterCard: 'summary_large_image',
    });

    useHead({
        link: () => [
            {
                rel: 'canonical',
                href: canonicalUrl.value,
            },
        ],
        script: () =>
            schemaJsonLd.value
                ? [
                      {
                          type: 'application/ld+json',
                          innerHTML: JSON.stringify(schemaJsonLd.value),
                      },
                  ]
                : [],
    });
} catch {
    // Fallback seguro en entorno de pruebas unitarias
}
</script>

<template>
    <div
        class="space-y-8 sm:space-y-10"
        :class="{ 'pb-24 desktop:pb-0': mostrarBarraStickyMovil }"
        data-testid="product-detail-page"
    >
        <!-- Navegación de regreso y migas de pan jerárquicas (P0.0-B) -->
        <CatalogBreadcrumbNav
            :show-breadcrumbs="Boolean(producto)"
            breadcrumbs-test-id="detail-breadcrumbs"
        >
            <template v-if="producto?.categoria?.nombre">
                <li aria-hidden="true">›</li>
                <li>
                    <NuxtLink
                        :to="`/?cat=${encodeURIComponent(producto.categoria.slug?.current ?? producto.categoria.nombre)}`"
                        class="hover:text-brand-secundario hover:underline"
                    >
                        {{ producto.categoria.nombre }}
                    </NuxtLink>
                </li>
            </template>
            <template v-if="subcategoriaPrincipal?.nombre">
                <li aria-hidden="true">›</li>
                <li>
                    <NuxtLink
                        :to="`/?cat=${encodeURIComponent(producto?.categoria?.slug?.current ?? producto?.categoria?.nombre ?? '')}&sub=${encodeURIComponent(subcategoriaPrincipal.slug?.current ?? subcategoriaPrincipal.nombre)}`"
                        class="hover:text-brand-secundario hover:underline"
                    >
                        {{ subcategoriaPrincipal.nombre }}
                    </NuxtLink>
                </li>
            </template>
            <li aria-hidden="true">›</li>
            <li class="font-semibold text-zinc-900 dark:text-slate-200 truncate max-w-[200px]" aria-current="page">
                {{ producto?.nombre }}
            </li>
        </CatalogBreadcrumbNav>

        <!-- Vista principal del producto -->
        <div
            v-if="producto"
            class="grid grid-cols-1 desktop:grid-cols-12 gap-6 desktop:gap-8 items-start"
        >
            <!-- Columna izquierda: Galería 1:1 y miniaturas -->
            <ProductGallery
                :product-id="producto._id"
                :product-name="producto.nombre"
                :active-variant-name="varianteActiva?.nombre"
                :images="galeriaImagenes"
                :active-image-ref="resolvedActiveImageRef"
            />

            <!-- Columna derecha: Conversión above-the-fold antes que descripción y tags -->
            <div class="desktop:col-span-6 space-y-6">
                <div class="p-5 sm:p-7 bg-white dark:bg-slate-900/90 rounded-2xl border border-zinc-200 dark:border-slate-800 shadow-sm space-y-5 transition-colors">
                    <!-- 1. Categoría, subcategorías temáticas y StockIndicator en vivo -->
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex flex-wrap items-center gap-2">
                            <span
                                v-if="producto.categoria?.nombre"
                                class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-secundario/10 dark:bg-sky-950/40 border border-brand-secundario/20 dark:border-sky-800/60 font-sans text-xs font-semibold text-brand-secundario dark:text-sky-300"
                                data-testid="detail-category"
                            >
                                <Tag class="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{{ producto.categoria.nombre }}</span>
                            </span>

                            <NuxtLink
                                v-for="sub in subcategoriasProducto"
                                :key="sub.slug?.current ?? sub.nombre"
                                :to="`/?cat=${encodeURIComponent(producto.categoria?.slug?.current ?? producto.categoria?.nombre ?? '')}&sub=${encodeURIComponent(sub.slug?.current ?? sub.nombre)}`"
                                class="inline-flex items-center px-3 py-1 rounded-full bg-brand-acento/25 dark:bg-amber-950/40 hover:bg-brand-acento/45 border border-brand-acento/60 dark:border-amber-700/60 font-sans text-xs font-semibold text-zinc-900 dark:text-amber-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario"
                                data-testid="detail-subcategory"
                            >
                                {{ sub.nombre }}
                            </NuxtLink>
                        </div>

                        <StockIndicator
                            :stock="stockActual"
                            :umbral-stock-bajo="umbralStockBajo"
                            :cargando="cargandoStock"
                            :mostrar-unidades="true"
                        />
                    </div>

                    <!-- 2. Título y precio exacto de la opción activa -->
                    <div class="space-y-1.5">
                        <h1
                            class="font-display font-extrabold text-2xl sm:text-3xl text-zinc-900 dark:text-slate-100 leading-tight"
                            data-testid="detail-title"
                        >
                            {{ producto.nombre }}
                        </h1>

                        <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <p
                                class="font-mono font-extrabold text-2xl text-brand-primario"
                                data-testid="detail-price"
                            >
                                {{ precioFormateado }}
                            </p>
                            <span
                                v-if="varianteActiva"
                                class="font-mono text-xs font-semibold text-zinc-500 dark:text-slate-400"
                                data-testid="detail-selected-variant"
                            >
                                {{ varianteActiva.nombre }}
                            </span>
                        </div>
                    </div>

                    <!-- 3. Selector táctil de variantes (solo si el producto tiene variantes) -->
                    <VariantSelector
                        v-if="tieneVariantes && (producto.variantes?.length ?? 0) > 0"
                        :model-value="varianteActiva?._key ?? ''"
                        :variantes="producto.variantes ?? []"
                        :stock-por-variante="stockPorVariante"
                        @update:model-value="manejarSeleccionVariante"
                    />

                    <!-- 4. Buy Box: Cantidad, Carrito y WhatsApp directo -->
                    <div
                        ref="buyBoxRef"
                        class="pt-4 border-t border-zinc-200 dark:border-slate-800 space-y-3"
                        data-testid="detail-buy-box"
                    >
                        <QuantityStepper
                            v-if="!agotado && !limiteCarritoDetalle"
                            v-model="cantidadSeleccionada"
                            :max="stockRestanteParaAgregar"
                            test-id-prefix="detail"
                        />

                        <p
                            v-if="!agotado && cantidadEnCarrito > 0 && stockRestanteParaAgregar > 0"
                            class="font-sans text-xs font-medium text-zinc-600 dark:text-slate-300"
                            data-testid="detail-cart-remaining"
                        >
                            Ya tienes {{ cantidadEnCarrito }} en tu carrito (puedes agregar hasta {{ stockRestanteParaAgregar }} más).
                        </p>

                        <!-- Botón Agregar al carrito -->
                        <button
                            type="button"
                            :disabled="botonDetalleDeshabilitado"
                            :aria-disabled="botonDetalleDeshabilitado"
                            :class="[
                                'min-h-[48px] w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-lg font-display font-bold text-base transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer touch-manipulation',
                                clasesBotonDetallePedido,
                            ]"
                            data-testid="detail-add-to-order"
                            @click="manejarAgregarLista"
                        >
                            <template v-if="agotado">
                                <span>Agotado</span>
                            </template>
                            <template v-else-if="mostrarLimiteDetalle">
                                <CircleAlert class="w-5 h-5 shrink-0" aria-hidden="true" />
                                <span>Stock máximo en carrito</span>
                            </template>
                            <template v-else-if="recienAgregado">
                                <Check class="w-5 h-5" aria-hidden="true" />
                                <span>Agregado a mi carrito</span>
                            </template>
                            <template v-else>
                                <ShoppingBag class="w-5 h-5" aria-hidden="true" />
                                <span>Agregar al carrito</span>
                            </template>
                        </button>

                        <!-- Botón directo de WhatsApp (RF-17) -->
                        <WhatsAppButton
                            :href="urlWhatsApp"
                            :disabled="agotado"
                            label="Comprar por WhatsApp"
                            :full-width="true"
                            :producto-id="producto?._id"
                            origen="product_detail"
                        />

                        <TermsNoticeLink context="product" />

                        <output
                            v-if="estadoAnuncioCompra"
                            class="sr-only"
                            aria-live="polite"
                        >
                            {{ estadoAnuncioCompra }}
                        </output>
                    </div>

                    <!-- 5. Información secundaria debajo del Buy Box: Descripción y etiquetas colapsables -->
                    <ProductSecondaryInfo
                        :description="producto.descripcion"
                        :tags="producto.palabrasClave"
                    />
                </div>

                <!-- Calificación por estrellas y desglose (RF-06) -->
                <StarRating
                    :producto-id="producto._id"
                    :calificacion-promedio="producto.calificacionPromedio"
                    :rating-count="producto.ratingCount"
                    :rating1-count="producto.rating1Count"
                    :rating2-count="producto.rating2Count"
                    :rating3-count="producto.rating3Count"
                    :rating4-count="producto.rating4Count"
                    :rating5-count="producto.rating5Count"
                    :mostrar-desglose="true"
                />
            </div>
        </div>

        <!-- Skeleton estructural mientras resuelve la carga asíncrona en cliente -->
        <ProductDetailSkeleton v-else-if="pendingDetalle" />

        <!-- Estado de producto no encontrado -->
        <div
            v-else
            class="p-8 bg-white dark:bg-slate-900/90 rounded-2xl border border-zinc-200 dark:border-slate-800 shadow-sm text-center space-y-3 transition-colors"
            data-testid="product-not-found"
        >
            <h1 class="font-display font-bold text-2xl text-zinc-900 dark:text-slate-100">
                Al periquito se le perdió la pieza.
            </h1>
            <p class="font-sans text-sm text-zinc-600 dark:text-slate-300">
                El producto que buscas no existe o ya no se encuentra activo en el catálogo.
            </p>
        </div>

        <!-- Secciones inferiores cuando el producto existe -->
        <template v-if="producto">
            <!-- Comentarios moderados (RF-07) -->
            <CommentForm
                :producto-id="producto._id"
                :comentarios="comentarios"
                :calificacion-promedio="producto.calificacionPromedio"
                :rating-count="producto.ratingCount"
                @rating-updated="manejarRatingActualizado"
            />

            <!-- Productos similares basados en contenido (RF-21) -->
            <SimilarProducts
                :producto-actual-id="producto._id"
                :catalogo-productos="catalogoProductos"
                :umbral-stock-bajo="umbralStockBajo"
            />

            <!-- Vistos recientemente (RF-22) -->
            <RecentlyViewed
                :catalogo-productos="catalogoProductos"
                :exclude-product-id="producto._id"
                :umbral-stock-bajo="umbralStockBajo"
            />
        </template>

        <!-- Barra sticky inferior exclusiva móvil (< lg) -->
        <ProductMobileStickyBar
            :visible="mostrarBarraStickyMovil"
            :label="etiquetaStickyMovil"
            :price-formatted="precioFormateado"
            @add="manejarAgregarLista"
        />
    </div>
</template>
