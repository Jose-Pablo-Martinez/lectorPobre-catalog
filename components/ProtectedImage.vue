<!--
  @file ProtectedImage.vue
  @description Contenedor de imagen protegido con capa escudo transparente y bloqueo de eventos
  contextuales/arrastre para disuadir la descarga o copia casual en móvil y escritorio.
  @satisfies RF-01, RF-02, RNF-04, RNF-05
-->
<script setup lang="ts">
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
}

withDefaults(defineProps<ProtectedImageProps>(), {
    width: undefined,
    height: undefined,
    loading: 'lazy',
    decoding: 'async',
    imgClass: 'w-full h-full object-cover',
    imgTestId: undefined,
    fetchpriority: undefined,
});

const emit = defineEmits<{
    /** Propaga el evento de error de carga de la imagen para activar fallbacks. */
    error: [event: Event];
}>();
</script>

<template>
    <div
        class="relative w-full h-full overflow-hidden protected-image-surface select-none"
        data-testid="protected-image-wrapper"
        @contextmenu.prevent
        @dragstart.prevent
    >
        <img
            :src="src"
            :alt="alt"
            :width="width"
            :height="height"
            :loading="loading"
            :decoding="decoding"
            :fetchpriority="fetchpriority"
            :data-testid="imgTestId"
            draggable="false"
            class="pointer-events-none select-none"
            :class="imgClass"
            @contextmenu.prevent
            @dragstart.prevent
            @error="emit('error', $event)"
        />
        <div
            class="absolute inset-0 z-[1] bg-transparent protected-image-surface"
            aria-hidden="true"
            data-testid="protected-image-shield"
            @contextmenu.prevent
            @dragstart.prevent
        />
    </div>
</template>
