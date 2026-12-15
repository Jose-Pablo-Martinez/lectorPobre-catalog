<!--
  @file ProtectedImage.vue
  @description Contenedor de imagen protegido con capa escudo transparente, bloqueo de eventos
  contextuales/arrastre y shimmer skeleton cache-safe (`opacity-0` -> `opacity-100`) para evitar
  rectángulos vacíos en redes lentas manteniendo `CLS = 0`.
  @satisfies RF-01, RF-02, RNF-02, RNF-04, RNF-05
-->
<script setup lang="ts">
import {
    computed,
    nextTick,
    onMounted,
    ref,
    useTemplateRef,
    watch,
} from 'vue';

export interface ProtectedImageProps {
    /** URL de origen de la imagen (preferentemente proxied vía `/media`). */
    src: string;
    /** Texto alternativo accesible de la imagen. */
    alt: string;
    /** Ancho intrínseco para prevenir Cumulative Layout Shift (CLS). */
    width?: number | string;
    /** Alto intrínseco para prevenir Cumulative Layout Shift (CLS). */
    height?: number | string;
    /** Estrategia de carga nativa (`lazy` por defecto). */
    loading?: 'lazy' | 'eager';
    /** Estrategia de decodificación (`async` por defecto). */
    decoding?: 'async' | 'sync' | 'auto';
    /** Clases adicionales aplicadas directamente al elemento `<img>`. */
    imgClass?: string;
    /** Identificador `data-testid` opcional para el elemento `<img>`. */
    imgTestId?: string;
    /** Sugerencia de prioridad de descarga para LCP (`high`, `low`, `auto`). */
    fetchpriority?: 'high' | 'low' | 'auto';
    /** Controla si se muestra el shimmer mientras descarga la imagen (`true` por defecto). */
    showSkeleton?: boolean;
    /** Lista de fuentes responsivas `srcset`. */
    srcset?: string;
    /** Regla responsiva `sizes` asociada a `srcset`. */
    sizes?: string;
}

const {
    src,
    alt,
    width = undefined,
    height = undefined,
    loading = 'lazy',
    decoding = 'async',
    imgClass = 'w-full h-full object-cover',
    imgTestId = undefined,
    fetchpriority = undefined,
    showSkeleton = true,
    srcset = undefined,
    sizes = undefined,
} = defineProps<ProtectedImageProps>();

const emit = defineEmits<{
    /** Propaga el evento de error de carga de la imagen para activar fallbacks. */
    error: [event: Event];
}>();

const imgEl = useTemplateRef<HTMLImageElement>('imgEl');
const isLoaded = ref<boolean>(false);
const hasError = ref<boolean>(false);
const hasSwappedSrc = ref<boolean>(false);

// En el primer pintado LCP (`fetchpriority="high"`) omitimos el nodo DOM del skeleton y nunca
// ocultamos la imagen con `opacity-0` para no retrasar Largest Contentful Paint ni crear capas extra;
// en lazy o al cambiar `src` por variante sí mostramos shimmer y transición.
const isSkeletonVisible = computed<boolean>(
    () =>
        showSkeleton &&
        !isLoaded.value &&
        !hasError.value &&
        (fetchpriority !== 'high' || hasSwappedSrc.value)
);

const shouldHideImage = computed<boolean>(() => isSkeletonVisible.value);

/**
 * Sincroniza el estado cuando el navegador ya tiene la imagen en caché al montar o cambiar `src`.
 */
const syncImageLoadedState = (): void => {
    if (imgEl.value?.complete && imgEl.value.naturalWidth > 0) {
        isLoaded.value = true;
    }
};

const handleLoad = (): void => {
    isLoaded.value = true;
};

const handleError = (event: Event): void => {
    hasError.value = true;
    isLoaded.value = true;
    emit('error', event);
};

onMounted(() => {
    syncImageLoadedState();
});

watch(
    () => src,
    async () => {
        hasSwappedSrc.value = true;
        hasError.value = false;
        isLoaded.value = false;
        await nextTick();
        syncImageLoadedState();
    }
);
</script>

<template>
    <div
        class="relative w-full h-full overflow-hidden protected-image-surface select-none"
        data-testid="protected-image-wrapper"
        @contextmenu.prevent
        @dragstart.prevent
    >
        <div
            v-if="isSkeletonVisible"
            class="absolute inset-0 z-0 bg-zinc-200/80 dark:bg-slate-800/80 lp-skeleton-shimmer"
            aria-hidden="true"
            data-testid="protected-image-skeleton"
        />

        <img
            ref="imgEl"
            :src="src"
            :srcset="srcset"
            :sizes="sizes"
            :alt="alt"
            :width="width"
            :height="height"
            :loading="loading"
            :decoding="decoding"
            :fetchpriority="fetchpriority"
            :data-testid="imgTestId"
            draggable="false"
            class="relative z-[1] pointer-events-none select-none transition-[opacity,transform] duration-200 motion-reduce:transition-none"
            :class="[imgClass, shouldHideImage ? 'opacity-0' : 'opacity-100']"
            @contextmenu.prevent
            @dragstart.prevent
            @load="handleLoad"
            @error="handleError"
        />
        <div
            class="absolute inset-0 z-[2] bg-transparent protected-image-surface"
            aria-hidden="true"
            data-testid="protected-image-shield"
            @contextmenu.prevent
            @dragstart.prevent
        />
    </div>
</template>
