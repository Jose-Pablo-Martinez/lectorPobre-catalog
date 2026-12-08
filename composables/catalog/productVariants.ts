/**
 * @file productVariants.ts
 * @description Módulo puro de lógica de dominio para productos simples y productos
 * con variantes/subproductos (`v1.9.0`). Desacoplado de Vue/Nuxt para garantizar
 * alta cohesión, reutilización transversal (catálogo, filtros, carrito, modal, PDP)
 * y cobertura determinista sin mocks.
 * @satisfies RF-01, RF-02, RF-03, RF-04, RF-12, RF-14
 */

import { formatearPrecioMXN } from '~/composables/useWhatsApp';
import type { Producto, ProductoVariante, SanityImage } from '~/types/sanity';

export interface ProductPriceSummary {
    minPrice: number | null;
    maxPrice: number | null;
    isRange: boolean;
    formatted: string;
}

export interface VariantDimensionValue {
    value: string;
    available: boolean;
    exists: boolean;
}

export interface VariantDimensionGroup {
    name: string;
    values: VariantDimensionValue[];
}

/**
 * Normaliza un nombre o valor de atributo para comparaciones insensibles a
 * espacios extremos y mayúsculas/minúsculas.
 */
function normalizeAttrToken(raw: string): string {
    return raw.trim().toLowerCase();
}

/**
 * Indica si un producto define variantes/subproductos embebidos.
 * Un arreglo vacío o ausente se trata como producto simple.
 */
export function hasProductVariants(
    producto: Pick<Producto, 'variantes'> | null | undefined
): boolean {
    return Array.isArray(producto?.variantes) && producto.variantes.length > 0;
}

/**
 * Devuelve únicamente las variantes activas (`activo !== false`) de un producto.
 */
export function getActiveVariants(
    producto: Pick<Producto, 'variantes'> | null | undefined
): ProductoVariante[] {
    if (!Array.isArray(producto?.variantes)) {
        return [];
    }
    return producto.variantes.filter(
        (variante): variante is ProductoVariante =>
            Boolean(variante) && variante.activo !== false
    );
}

/**
 * Resuelve la imagen efectiva de una variante aplicando herencia automática:
 * usa `variante.imagen` si tiene referencia de asset válida; de lo contrario,
 * hereda `producto.imagenPrincipal`.
 */
export function resolveVariantImage(
    producto: Pick<Producto, 'imagenPrincipal'> | null | undefined,
    variante?: Pick<ProductoVariante, 'imagen'> | null
): SanityImage | null {
    if (variante?.imagen?.asset?._ref) {
        return variante.imagen;
    }
    return producto?.imagenPrincipal ?? null;
}

/**
 * Obtiene el stock disponible de una variante, priorizando el mapa de stock en vivo
 * cuando se provee una lectura actualizada para su `_key`.
 */
export function getVariantStock(
    variante?: (Pick<ProductoVariante, 'stock'> & { _key?: string }) | null,
    liveStockMap?: Record<string, number>
): number {
    if (!variante) return 0;
    const hasLiveStock =
        typeof variante._key === 'string' &&
        liveStockMap !== undefined &&
        Object.hasOwn(liveStockMap, variante._key);
    const rawStock = hasLiveStock ? liveStockMap[variante._key!] : variante.stock;
    if (typeof rawStock !== 'number' || !Number.isFinite(rawStock)) {
        return 0;
    }
    return Math.max(0, rawStock);
}

/**
 * Calcula el stock total disponible de un producto.
 * Para productos con variantes suma el stock de sus variantes activas; para
 * productos simples devuelve el stock raíz sanitizado.
 */
export function getProductTotalStock(
    producto: Pick<Producto, 'stock' | 'variantes'> | null | undefined,
    liveStockMap?: Record<string, number>
): number {
    if (!producto) return 0;
    if (hasProductVariants(producto)) {
        return getActiveVariants(producto).reduce(
            (total, variante) => total + getVariantStock(variante, liveStockMap),
            0
        );
    }
    if (typeof producto.stock !== 'number' || !Number.isFinite(producto.stock)) {
        return 0;
    }
    return Math.max(0, producto.stock);
}

/**
 * Construye el resumen de precio para tarjetas, ordenamiento y fichas:
 * - Producto simple: `"$65.00 MXN"` o `fallbackText`.
 * - Variantes con precios iguales: `"$25.00 MXN"` (`isRange: false`).
 * - Variantes con precios distintos: `"Desde $10.00 MXN"` (`isRange: true`),
 *   calculado sobre variantes activas con stock > 0 (o todas las activas si están agotadas).
 */
export function getProductPriceSummary(
    producto: Pick<Producto, 'precio' | 'variantes'> | null | undefined,
    fallbackText = 'Cotizar'
): ProductPriceSummary {
    if (!producto) {
        return { minPrice: null, maxPrice: null, isRange: false, formatted: fallbackText };
    }

    if (!hasProductVariants(producto)) {
        const precio = producto.precio;
        if (typeof precio === 'number' && Number.isFinite(precio) && precio > 0) {
            return {
                minPrice: precio,
                maxPrice: precio,
                isRange: false,
                formatted: formatearPrecioMXN(precio, fallbackText),
            };
        }
        return { minPrice: null, maxPrice: null, isRange: false, formatted: fallbackText };
    }

    const activas = getActiveVariants(producto);
    if (activas.length === 0) {
        return { minPrice: null, maxPrice: null, isRange: false, formatted: fallbackText };
    }

    const conStock = activas.filter((v) => getVariantStock(v) > 0);
    const candidatas = conStock.length > 0 ? conStock : activas;
    const preciosValidos = candidatas
        .map((v) => v.precio)
        .filter((p): p is number => typeof p === 'number' && Number.isFinite(p) && p > 0);

    if (preciosValidos.length === 0) {
        return { minPrice: null, maxPrice: null, isRange: false, formatted: fallbackText };
    }

    const minPrice = Math.min(...preciosValidos);
    const maxPrice = Math.max(...preciosValidos);
    const isRange = minPrice < maxPrice;
    const baseFormatted = formatearPrecioMXN(minPrice, fallbackText);

    return {
        minPrice,
        maxPrice,
        isRange,
        formatted: isRange ? `Desde ${baseFormatted}` : baseFormatted,
    };
}

/**
 * Selecciona la variante inicial óptima para mostrar en la ficha o modal rápido:
 * 1. Si se solicita `?variante=<_key|sku>`, busca coincidencia exacta entre activas.
 * 2. De lo contrario, prioriza la primera variante activa con `stock > 0`.
 * 3. Como respaldo, devuelve la primera variante activa o `null` si no hay activas.
 */
export function findBestInitialVariant(
    producto: Pick<Producto, 'variantes'> | null | undefined,
    requestedKeyOrSku?: string | null
): ProductoVariante | null {
    const activas = getActiveVariants(producto);
    if (activas.length === 0) return null;

    const requested = typeof requestedKeyOrSku === 'string' ? requestedKeyOrSku.trim() : '';
    if (requested.length > 0) {
        const byKey = activas.find((v) => v._key === requested);
        if (byKey) return byKey;

        const normalizedReq = requested.toLowerCase();
        const bySku = activas.find(
            (v) => typeof v.sku === 'string' && v.sku.trim().toLowerCase() === normalizedReq
        );
        if (bySku) return bySku;
    }

    return activas.find((v) => getVariantStock(v) > 0) ?? activas[0] ?? null;
}

/**
 * Verifica si una variante posee un atributo específico con el valor esperado.
 */
function variantHasAttributeValue(
    variante: ProductoVariante,
    dimensionName: string,
    targetValue: string
): boolean {
    if (!Array.isArray(variante.atributos)) return false;
    const normDim = normalizeAttrToken(dimensionName);
    const normVal = normalizeAttrToken(targetValue);
    return variante.atributos.some(
        (attr) =>
            normalizeAttrToken(attr.nombre) === normDim &&
            normalizeAttrToken(attr.valor) === normVal
    );
}

/**
 * Construye un mapa de los atributos seleccionados en una variante por nombre normalizado.
 */
function buildSelectedAttributesMap(
    selectedVariant: ProductoVariante | null
): Map<string, string> {
    const map = new Map<string, string>();
    if (!selectedVariant || !Array.isArray(selectedVariant.atributos)) {
        return map;
    }
    for (const attr of selectedVariant.atributos) {
        const dimKey = normalizeAttrToken(attr.nombre);
        const val = attr.valor.trim();
        if (dimKey && val && !map.has(dimKey)) {
            map.set(dimKey, val);
        }
    }
    return map;
}

/**
 * Verifica si una variante coincide con todas las dimensiones seleccionadas distintas
 * a `excludedDimension`.
 */
function matchesOtherSelectedDimensions(
    variante: ProductoVariante,
    selectedAttrs: ReadonlyMap<string, string>,
    excludedDimension: string
): boolean {
    const normExcluded = normalizeAttrToken(excludedDimension);
    for (const [dimKey, val] of selectedAttrs.entries()) {
        if (dimKey === normExcluded) continue;
        if (!variantHasAttributeValue(variante, dimKey, val)) {
            return false;
        }
    }
    return true;
}

/**
 * Registra los atributos de una variante preservando el orden de aparición
 * de dimensiones y valores únicos.
 */
function registerAttributeEntries(
    variante: ProductoVariante,
    dimensionNames: Map<string, string>,
    valuesByDim: Map<string, Map<string, string>>
): void {
    if (!Array.isArray(variante.atributos)) return;
    for (const attr of variante.atributos) {
        const rawName = attr.nombre?.trim() ?? '';
        const rawValue = attr.valor?.trim() ?? '';
        const dimKey = normalizeAttrToken(rawName);
        const valKey = normalizeAttrToken(rawValue);
        if (!dimKey || !valKey) continue;

        if (!dimensionNames.has(dimKey)) {
            dimensionNames.set(dimKey, rawName);
            valuesByDim.set(dimKey, new Map());
        }
        const dimValues = valuesByDim.get(dimKey)!;
        if (!dimValues.has(valKey)) {
            dimValues.set(valKey, rawValue);
        }
    }
}

/**
 * Construye los estados de existencia y disponibilidad para cada valor
 * de una dimensión respecto a las demás dimensiones seleccionadas.
 */
function buildDimensionValues(
    activas: readonly ProductoVariante[],
    dimKey: string,
    dimValues: ReadonlyMap<string, string>,
    selectedAttrs: ReadonlyMap<string, string>,
    liveStockMap?: Record<string, number>
): VariantDimensionValue[] {
    const values: VariantDimensionValue[] = [];
    for (const displayValue of dimValues.values()) {
        const matching = activas.filter(
            (v) =>
                variantHasAttributeValue(v, dimKey, displayValue) &&
                matchesOtherSelectedDimensions(v, selectedAttrs, dimKey)
        );
        values.push({
            value: displayValue,
            exists: matching.length > 0,
            available: matching.some((v) => getVariantStock(v, liveStockMap) > 0),
        });
    }
    return values;
}

/**
 * Extrae las dimensiones ordenadas desde `variantes[].atributos[]` junto con la
 * existencia y disponibilidad de stock de cada valor respecto a la selección actual.
 */
export function extractAttributeDimensions(
    variantes: readonly ProductoVariante[],
    selectedVariant: ProductoVariante | null,
    liveStockMap?: Record<string, number>
): VariantDimensionGroup[] {
    const activas = variantes.filter((v) => Boolean(v) && v.activo !== false);
    if (activas.length === 0) return [];

    const dimensionNames = new Map<string, string>();
    const valuesByDim = new Map<string, Map<string, string>>();
    for (const variante of activas) {
        registerAttributeEntries(variante, dimensionNames, valuesByDim);
    }

    const selectedAttrs = buildSelectedAttributesMap(selectedVariant);
    return Array.from(dimensionNames.entries()).map(([dimKey, displayName]) => ({
        name: displayName,
        values: buildDimensionValues(
            activas,
            dimKey,
            valuesByDim.get(dimKey)!,
            selectedAttrs,
            liveStockMap
        ),
    }));
}

/**
 * Resuelve la siguiente variante al pulsar un valor `targetValue` en `dimensionName`:
 * 1. Mantiene los valores de las demás dimensiones de `currentVariant`.
 * 2. Si existe esa combinación exacta (incluso agotada), la selecciona para preservar contexto.
 * 3. Si no existe la combinación en catálogo, cae a la primera variante activa con `targetValue`
 *    priorizando aquellas con `stock > 0`.
 */
export function resolveNextVariantForAttribute(
    variantes: readonly ProductoVariante[],
    currentVariant: ProductoVariante | null,
    dimensionName: string,
    targetValue: string,
    liveStockMap?: Record<string, number>
): ProductoVariante | null {
    const activas = variantes.filter((v) => Boolean(v) && v.activo !== false);
    if (activas.length === 0) return null;

    const selectedAttrs = buildSelectedAttributesMap(currentVariant);
    const exactMatches = activas.filter(
        (v) =>
            variantHasAttributeValue(v, dimensionName, targetValue) &&
            matchesOtherSelectedDimensions(v, selectedAttrs, dimensionName)
    );

    if (exactMatches.length > 0) {
        return (
            exactMatches.find((v) => getVariantStock(v, liveStockMap) > 0) ??
            exactMatches[0] ??
            null
        );
    }

    const dimensionMatches = activas.filter((v) =>
        variantHasAttributeValue(v, dimensionName, targetValue)
    );

    if (dimensionMatches.length > 0) {
        return (
            dimensionMatches.find((v) => getVariantStock(v, liveStockMap) > 0) ??
            dimensionMatches[0] ??
            null
        );
    }

    return currentVariant ?? activas[0] ?? null;
}
