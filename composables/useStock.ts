/**
 * @file useStock.ts
 * @description Composable para consultar la disponibilidad de stock en tiempo real
 * desde el CDN/API pública de lectura de Sanity (sin exponer tokens secretos).
 * Soporta tanto productos simples como mapas de stock por variante (`_key`).
 * Permite combinar la velocidad del HTML estático (SSG) con disponibilidad actualizada.
 * @satisfies RF-03, RF-14, RNF-03, RNF-04
 */

import { computed, getCurrentInstance, onMounted, ref } from 'vue';
import { STOCK_MESSAGES } from '~/composables/ui/userMessages';
import type { ProductoVariante } from '~/types/sanity';

export interface LiveStockVariantItem {
    _key: string;
    sku?: string;
    stock?: number;
    activo?: boolean;
}

export interface LiveStockPayload {
    stock?: number;
    variantes?: LiveStockVariantItem[] | null;
}

export interface UseStockOptions {
    /** Valor inicial de stock proveniente del build estático (SSG). */
    initialStock?: number;
    /** Variantes iniciales provenientes del build estático (SSG) para poblar `stockPorVariante`. */
    initialVariants?: readonly ProductoVariante[] | null;
    /** Umbral configurado en Sanity para considerar pocas unidades (por defecto 5). */
    umbralStockBajo?: number;
    /** Si es true, ejecuta la consulta automáticamente en `onMounted`. */
    autoFetch?: boolean;
    /** Función inyectable para pruebas unitarias. */
    fetcher?: (productId: string) => Promise<LiveStockPayload | null>;
}

function buildVariantStockState(variantes: readonly LiveStockVariantItem[]): {
    map: Record<string, number>;
    total: number;
} {
    const map: Record<string, number> = {};
    let total = 0;

    for (const item of variantes) {
        if (!item || typeof item._key !== 'string' || item._key.length === 0) {
            continue;
        }
        const safeStock =
            typeof item.stock === 'number' && Number.isFinite(item.stock)
                ? Math.max(0, item.stock)
                : 0;
        map[item._key] = safeStock;
        if (item.activo !== false) {
            total += safeStock;
        }
    }

    return { map, total };
}

function resolveInitialStockValue(
    initialVariantState: { total: number } | null,
    initialStock?: number
): number | null {
    if (initialVariantState) {
        return initialVariantState.total;
    }
    return typeof initialStock === 'number' ? initialStock : null;
}

/**
 * Consulta en tiempo real el stock de un producto (y sus variantes si existen)
 * por su `_id` de Sanity.
 *
 * @param productoId Identificador `_id` del documento de producto en Sanity.
 * @param options Opciones de configuración y fallback inicial.
 */
export function useStock(productoId: string, options: UseStockOptions = {}) {
    const initialVariantState =
        Array.isArray(options.initialVariants) && options.initialVariants.length > 0
            ? buildVariantStockState(options.initialVariants)
            : null;

    const activeProductId = ref<string>(productoId);
    const stockPorVariante = ref<Record<string, number>>(
        initialVariantState?.map ?? {}
    );
    const stock = ref<number | null>(
        resolveInitialStockValue(initialVariantState, options.initialStock)
    );
    const cargando = ref(false);
    const error = ref<string | null>(null);
    const umbral = options.umbralStockBajo ?? 5;
    let requestSeq = 0;

    const defaultFetcher = (id: string): Promise<LiveStockPayload | null> => {
        const sanity = useSanity();
        return sanity.fetch<LiveStockPayload | null>(
            `*[_type == "producto" && _id == $id][0]{ stock, variantes[]{ _key, sku, stock, activo } }`,
            { id }
        );
    };

    const syncTargetProductId = (nuevoProductoId?: string): string => {
        if (typeof nuevoProductoId !== 'string') {
            return activeProductId.value;
        }
        const cleanId = nuevoProductoId.trim();
        if (cleanId.length > 0 && cleanId !== activeProductId.value) {
            activeProductId.value = cleanId;
            stockPorVariante.value = {};
            stock.value = null;
        }
        return activeProductId.value;
    };

    const applyLiveStockPayload = (resultado: LiveStockPayload | null): void => {
        if (Array.isArray(resultado?.variantes) && resultado.variantes.length > 0) {
            const nextState = buildVariantStockState(resultado.variantes);
            stockPorVariante.value = nextState.map;
            stock.value = nextState.total;
            return;
        }
        if (typeof resultado?.stock === 'number' && Number.isFinite(resultado.stock)) {
            stockPorVariante.value = {};
            stock.value = Math.max(0, resultado.stock);
        }
    };

    const consultarStock = async (
        nuevoProductoId?: string,
        fetchOptions?: { silent?: boolean }
    ): Promise<number | null> => {
        const targetId = syncTargetProductId(nuevoProductoId);
        if (!targetId) {
            return stock.value;
        }

        const hasExistingValue =
            stock.value !== null || Object.keys(stockPorVariante.value).length > 0;
        const seq = ++requestSeq;
        if (!(fetchOptions?.silent && hasExistingValue)) {
            cargando.value = true;
        }
        error.value = null;

        try {
            const runFetch = options.fetcher ?? defaultFetcher;
            const resultado = await runFetch(targetId);
            if (seq === requestSeq) {
                applyLiveStockPayload(resultado);
            }
            return stock.value;
        } catch {
            if (seq === requestSeq) {
                error.value = STOCK_MESSAGES.fetchError;
            }
            return stock.value;
        } finally {
            if (seq === requestSeq) {
                cargando.value = false;
            }
        }
    };

    const getStockForVariant = (variantKey?: string | null): number => {
        if (typeof variantKey === 'string' && variantKey.length > 0) {
            return Object.hasOwn(stockPorVariante.value, variantKey)
                ? (stockPorVariante.value[variantKey] ?? 0)
                : 0;
        }
        return Math.max(0, stock.value ?? 0);
    };

    if (options.autoFetch !== false && getCurrentInstance()) {
        onMounted(() => {
            consultarStock(undefined, { silent: true }).catch(() => null);
        });
    }

    const disponible = computed(() => (stock.value ?? 0) > 0);
    const pocasUnidades = computed(
        () => (stock.value ?? 0) > 0 && (stock.value ?? 0) <= umbral
    );

    return {
        stock,
        stockPorVariante,
        cargando,
        error,
        disponible,
        pocasUnidades,
        consultarStock,
        getStockForVariant,
    };
}
