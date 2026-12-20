<!--
  @file ProductGallery.vue
  @description Galería 1:1 de producto extraída de `pages/product/[slug].vue`. Muestra la imagen
  principal (`800×800`) con prioridad LCP (`fetchpriority="high"`), placeholder cuando no hay
  fotografía y tira de miniaturas (`140×140`), reiniciando el índice únicamente cuando cambia la
  referencia visual resuelta de variante o el producto padre.
  Compatible con Dark Mode (RF-15, RNF-05).
  @satisfies RF-02, RF-12, RF-15, RNF-02, RNF-04, RNF-05
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { Image as ImageIcon } from 'lucide-vue-next';
import ProtectedImage from '~/components/ProtectedImage.vue';
import { useSanityImage } from '~/composables/useSanityImage';
import type { SanityImage } from '~/types/sanity';

export interface ProductGalleryProps {
    productId?: string;
    productName: string;
    activeVariantName?: string | null;
    images: readonly SanityImage[];
    activeImageRef?: string | null;
}

const {
    productId = undefined,
    productName,
    activeVariantName = null,
    images,
    activeImageRef = null,
} = defineProps<ProductGalleryProps>();

const { urlFor, responsiveFor } = useSanityImage();

const indiceImagenActiva = ref<number>(0);
const errorImagenActiva = ref<boolean>(false);

watch(
    [() => productId, () => activeImageRef],
    ([nextId, nextRef], [prevId, prevRef]) => {
        if (nextId !== prevId || nextRef !== prevRef) {
            indiceImagenActiva.value = 0;
            errorImagenActiva.value = false;
        }
    }
);

const imagenActivaAttrs = computed(() => {
    if (errorImagenActiva.value) return null;
    const imagen = images[indiceImagenActiva.value] ?? images[0];
    if (!imagen) return null;
    return responsiveFor(imagen, 'detail');
});

const imagenActivaUrl = computed<string | null>(() => imagenActivaAttrs.value?.src ?? null);
const imagenActivaSrcset = computed<string | undefined>(() => imagenActivaAttrs.value?.srcset);
const imagenActivaSizes = computed<string | undefined>(() => imagenActivaAttrs.value?.sizes);

const mainAltText = computed<string>(() =>
    activeVariantName ? `${productName} (${activeVariantName})` : productName
);

const obtenerMiniaturaGaleria = (img: SanityImage): string | null =>
    urlFor(img, { width: 140, height: 140, preset: 'thumb' });

const seleccionarMiniatura = (idx: number): void => {
    indiceImagenActiva.value = idx;
    errorImagenActiva.value = false;
};
</script>

<template>
    <!-- Columna izquierda: Galería 1:1 y miniaturas -->
    <div class="desktop:col-span-6 space-y-3 sm:space-y-4">
        <div class="aspect-square w-full bg-white dark:bg-slate-900/90 rounded-2xl border border-zinc-200 dark:border-slate-800 shadow-sm overflow-hidden flex items-center justify-center transition-colors">
            <ProtectedImage
                v-if="imagenActivaUrl"
                :src="imagenActivaUrl"
                :srcset="imagenActivaSrcset"
                :sizes="imagenActivaSizes"
                :alt="mainAltText"
                :width="800"
                :height="800"
                loading="eager"
                fetchpriority="high"
                img-test-id="detail-main-image"
                @error="errorImagenActiva = true"
            />
            <div
                v-else
                class="w-full h-full flex flex-col items-center justify-center gap-3 p-8 bg-zinc-50 dark:bg-slate-950 text-zinc-600 dark:text-slate-400"
                data-testid="detail-image-placeholder"
            >
                <ImageIcon class="w-16 h-16 stroke-[1.5]" aria-hidden="true" />
                <span class="font-sans text-sm font-medium tracking-wide">
                    ¡Ups! El periquito perdió la foto.
                </span>
            </div>
        </div>

        <!-- Tira de miniaturas si existen imágenes adicionales -->
        <fieldset
            v-if="images.length > 1"
            class="grid grid-cols-5 gap-2.5 sm:gap-3 m-0 p-0 border-0 min-w-0"
            aria-label="Miniaturas del producto"
            data-testid="detail-thumbnails"
        >
            <button
                v-for="(img, idx) in images"
                :key="img.asset?._ref ?? idx"
                type="button"
                class="min-h-[44px] aspect-square bg-white dark:bg-slate-900 rounded-lg border border-zinc-200 dark:border-slate-700 overflow-hidden transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secundario cursor-pointer"
                :class="
                    idx === indiceImagenActiva
                        ? 'ring-2 ring-brand-secundario border-brand-secundario shadow-sm'
                        : 'opacity-75 hover:opacity-100'
                "
                :aria-label="`Ver imagen ${idx + 1} de ${productName}`"
                @click="seleccionarMiniatura(idx)"
            >
                <ProtectedImage
                    v-if="obtenerMiniaturaGaleria(img)"
                    :src="obtenerMiniaturaGaleria(img) ?? ''"
                    :alt="`${productName} miniatura ${idx + 1}`"
                    :width="140"
                    :height="140"
                />
            </button>
        </fieldset>
    </div>
</template>
