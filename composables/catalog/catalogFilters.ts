/**
 * @file composables/catalog/catalogFilters.ts
 * @description Módulo puro de ordenación dinámica y filtrado por rango de precios
 * para el catálogo (Fase P0.0-C). Desacoplado de Vue/Nuxt para garantizar alta cohesión,
 * bajo acoplamiento, validación defensiva (`V-08`) e inmutabilidad en ordenamientos.
 * @satisfies RF-01, RF-04, RF-15, V-08
 */

import {
    getActiveVariants,
    getProductPriceSummary,
    getVariantStock,
    hasProductVariants,
} from '~/composables/catalog/productVariants';
import { PRICE_FILTER_MESSAGES } from '~/composables/ui/userMessages';
import type {
    CriterioOrdenCatalogo,
    Producto,
    ProductoSubcategoriaRef,
} from '~/types/sanity';

export type { CriterioOrdenCatalogo };

export type FiltroPrecioPreset = 'todos' | 'lt50' | 'lt100' | 'lt200' | 'custom';

export interface RangoPrecio {
    min: number | null;
    max: number | null;
}

export const CRITERIOS_ORDEN_VALIDOS: ReadonlySet<CriterioOrdenCatalogo> = new Set([
    'aleatorio',
    'recientes',
    'alfabetico_asc',
    'alfabetico_desc',
    'precio_asc',
    'precio_desc',
]);

export const OPCIONES_ORDEN_CATALOGO: ReadonlyArray<{
    value: CriterioOrdenCatalogo;
    label: string;
}> = [
        { value: 'aleatorio', label: 'Aleatorio' },
        { value: 'recientes', label: 'Más recientes' },
        { value: 'alfabetico_asc', label: 'Nombre: A - Z' },
        { value: 'alfabetico_desc', label: 'Nombre: Z - A' },
        { value: 'precio_asc', label: 'Precio: menor a mayor' },
        { value: 'precio_desc', label: 'Precio: mayor a menor' },
    ];

export const PRESET_MAX_PRICE: Readonly<Record<'lt50' | 'lt100' | 'lt200', number>> = {
    lt50: 50,
    lt100: 100,
    lt200: 200,
};

export const MAX_SUBCATEGORY_FILTERS = 10;
const SAFE_SUBCATEGORY_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SUBCATEGORY_TOKEN_LEN = 80;

/**
 * Valida un criterio de orden contra la lista blanca cerrada; aplica fallback
 * seguro a `'aleatorio'` ante cualquier valor ausente o desconocido.
 */
export function resolverCriterioOrden(valor: unknown): CriterioOrdenCatalogo {
    if (
        typeof valor === 'string' &&
        CRITERIOS_ORDEN_VALIDOS.has(valor as CriterioOrdenCatalogo)
    ) {
        return valor as CriterioOrdenCatalogo;
    }
    return 'aleatorio';
}

/**
 * Sanitiza un límite de precio aceptando únicamente números finitos `>= 0` (`V-08`).
 * Devuelve `null` si viene vacío, negativo, `NaN` o `Infinity`.
 */
export function sanitizarPrecioLimite(valor: unknown): number | null {
    if (typeof valor === 'number') {
        return Number.isFinite(valor) && valor >= 0 ? valor : null;
    }
    if (typeof valor === 'string') {
        const trimmed = valor.trim();
        if (trimmed.length === 0) return null;
        const parsed = Number(trimmed);
        return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
    }
    return null;
}

function tieneValorNoVacio(valor: unknown): boolean {
    if (valor === null || valor === undefined) return false;
    return typeof valor === 'string' ? valor.trim().length > 0 : true;
}

/**
 * Valida un rango de precio personalizado y devuelve un mensaje claro para el usuario
 * si algún monto es inválido o si el mínimo supera al máximo; retorna `null` si es válido.
 */
export function validatePriceRange(minRaw: unknown, maxRaw: unknown): string | null {
    const hasMin = tieneValorNoVacio(minRaw);
    const hasMax = tieneValorNoVacio(maxRaw);
    const min = sanitizarPrecioLimite(minRaw);
    const max = sanitizarPrecioLimite(maxRaw);

    if ((hasMin && min === null) || (hasMax && max === null)) {
        return PRICE_FILTER_MESSAGES.invalidAmount;
    }
    if (min !== null && max !== null && min > max) {
        return PRICE_FILTER_MESSAGES.minGreaterThanMax;
    }
    return null;
}

/**
 * Detecta si un rango personalizado contiene límites no válidos, negativos o invertidos (`min > max`).
 */
export function esRangoPrecioInvalido(minRaw: unknown, maxRaw: unknown): boolean {
    return validatePriceRange(minRaw, maxRaw) !== null;
}

/**
 * Resuelve el rango efectivo `{ min, max }` según el preset activo o límites personalizados.
 */
export function resolverRangoPrecio(
    preset: FiltroPrecioPreset,
    minRaw: unknown = null,
    maxRaw: unknown = null
): RangoPrecio {
    if (preset === 'lt50' || preset === 'lt100' || preset === 'lt200') {
        return { min: 0, max: PRESET_MAX_PRICE[preset] };
    }
    if (preset !== 'custom' || esRangoPrecioInvalido(minRaw, maxRaw)) {
        return { min: null, max: null };
    }
    return {
        min: sanitizarPrecioLimite(minRaw),
        max: sanitizarPrecioLimite(maxRaw),
    };
}

function isPriceInRange(precio: unknown, rango: RangoPrecio): boolean {
    if (typeof precio !== 'number' || !Number.isFinite(precio)) {
        return false;
    }
    if (rango.min !== null && precio < rango.min) return false;
    if (rango.max !== null && precio > rango.max) return false;
    return true;
}

/**
 * Evalúa si un producto cumple el rango de precio activo.
 * Para productos con variantes, evalúa sus variantes activas con stock > 0
 * (o todas las activas si están agotadas) y retorna `true` si al menos una cumple.
 */
export function matchesPriceFilter(
    producto: Producto,
    rango: RangoPrecio
): boolean {
    if (rango.min === null && rango.max === null) return true;
    if (hasProductVariants(producto)) {
        const activas = getActiveVariants(producto);
        if (activas.length === 0) return false;
        const conStock = activas.filter((v) => getVariantStock(v) > 0);
        const candidatas = conStock.length > 0 ? conStock : activas;
        return candidatas.some((v) => isPriceInRange(v.precio, rango));
    }
    return isPriceInRange(producto.precio, rango);
}

/**
 * Hash FNV-1a de 32 bits determinista que combina la semilla SSR con el `_id` del producto
 * para garantizar un orden aleatorio estable entre renderizado en servidor e hidratación cliente.
 */
export function hashSeedConId(semilla: number, id: string): number {
    let hash = (2166136261 ^ Math.trunc(semilla)) >>> 0;
    for (let i = 0; i < id.length; i++) {
        hash ^= id.codePointAt(i) ?? 0;
        hash = Math.imul(hash, 16777619) >>> 0;
    }
    return hash;
}

function compararPorPrecio(a: Producto, b: Producto, asc: boolean): number {
    const resumenA = getProductPriceSummary(a);
    const resumenB = getProductPriceSummary(b);
    const valA = asc ? resumenA.minPrice : resumenA.maxPrice;
    const valB = asc ? resumenB.minPrice : resumenB.maxPrice;

    if (valA === null && valB === null) return 0;
    if (valA === null) return 1;
    if (valB === null) return -1;
    return asc ? valA - valB : valB - valA;
}

function compararPorFechaCreacionDesc(a: Producto, b: Producto): number {
    const fechaA = a._createdAt ?? '';
    const fechaB = b._createdAt ?? '';
    return fechaB.localeCompare(fechaA);
}

/**
 * Compara dos productos según el criterio elegido usando comparación lexicográfica completa
 * en español para orden alfabético (p. ej. `"Llavero Místico"` antes de `"Llavero Xibalba"`).
 */
export function compararProductos(
    a: Producto,
    b: Producto,
    criterio: CriterioOrdenCatalogo,
    semilla = 0
): number {
    switch (criterio) {
        case 'alfabetico_asc':
            return a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' });
        case 'alfabetico_desc':
            return b.nombre.localeCompare(a.nombre, 'es', { sensitivity: 'base' });
        case 'precio_asc':
            return compararPorPrecio(a, b, true);
        case 'precio_desc':
            return compararPorPrecio(a, b, false);
        case 'recientes':
            return compararPorFechaCreacionDesc(a, b);
        case 'aleatorio':
        default:
            return hashSeedConId(semilla, a._id) - hashSeedConId(semilla, b._id);
    }
}

/**
 * Devuelve una nueva lista ordenada de forma inmutable sin alterar el arreglo fuente.
 */
export function ordenarProductos(
    productos: readonly Producto[],
    criterio: CriterioOrdenCatalogo,
    semilla = 0
): Producto[] {
    const copia = [...productos];
    copia.sort((a, b) => compararProductos(a, b, criterio, semilla));
    return copia;
}

/**
 * Resuelve de forma uniforme y deduplicada las subcategorías válidas de un producto
 * a partir del arreglo `subcategorias`, filtrando defensivamente las que no
 * correspondan a su categoría padre.
 *
 * @param producto - Producto con categoría y referencias de subcategorías.
 * @returns Arreglo deduplicado de subcategorías válidas pertenecientes a la categoría del producto.
 * @satisfies RF-04
 */
export function getProductSubcategories(
    producto: Pick<Producto, 'categoria' | 'subcategorias'>
): ProductoSubcategoriaRef[] {
    const rawList: Array<ProductoSubcategoriaRef | null | undefined> = Array.isArray(
        producto.subcategorias
    )
        ? producto.subcategorias
        : [];

    const parentSlug = producto.categoria?.slug?.current?.trim().toLowerCase() ?? '';
    const seenKeys = new Set<string>();
    const result: ProductoSubcategoriaRef[] = [];

    for (const item of rawList) {
        if (!item?.nombre) continue;
        const itemParent = item.categoriaPadreSlug?.trim().toLowerCase() ?? '';
        if (parentSlug && itemParent && itemParent !== parentSlug) continue;
        const key = (item.slug?.current || item.nombre).trim().toLowerCase();
        if (!key || seenKeys.has(key)) continue;
        seenKeys.add(key);
        result.push(item);
    }

    return result;
}

/**
 * Normaliza una o varias subcategorías eliminando espacios, vacíos y duplicados
 * (insensible a mayúsculas), acotando el resultado a `MAX_SUBCATEGORY_FILTERS`.
 *
 * @satisfies RF-04
 */
export function normalizeSubcategoryFilterList(
    input: string | readonly string[] | null | undefined
): string[] {
    if (!input) return [];
    const rawItems = typeof input === 'string' ? [input] : input;
    const seen = new Set<string>();
    const result: string[] = [];

    for (const item of rawItems) {
        if (typeof item !== 'string') continue;
        const clean = item.trim().slice(0, MAX_SUBCATEGORY_TOKEN_LEN);
        const key = clean.toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        result.push(clean);
        if (result.length >= MAX_SUBCATEGORY_FILTERS) break;
    }

    return result;
}

/**
 * Parsea y sanitiza el parámetro `?sub=` desde la URL (uno o varios slugs separados
 * por coma), descartando valores malformados y limitando a `MAX_SUBCATEGORY_FILTERS`.
 *
 * @satisfies RF-04, M-2
 */
export function parseSubcategoryFilterParam(raw: unknown): string[] {
    let rawList: string[] = [];
    if (typeof raw === 'string') {
        rawList = raw.split(',');
    } else if (Array.isArray(raw)) {
        rawList = raw
            .filter((v): v is string => typeof v === 'string')
            .flatMap((v) => v.split(','));
    }

    const candidates = rawList
        .map((token) => token.trim().toLowerCase())
        .filter(
            (token) =>
                token.length > 0 &&
                token.length <= MAX_SUBCATEGORY_TOKEN_LEN &&
                SAFE_SUBCATEGORY_SLUG_RE.test(token)
        );

    return normalizeSubcategoryFilterList(candidates);
}

/**
 * Alterna una subcategoría dentro de la selección activa (`AND`); pasar `''`
 * limpia todas las subcategorías seleccionadas ("Todas").
 *
 * @satisfies RF-04
 */
export function toggleSubcategorySelection(
    current: readonly string[],
    value: string
): string[] {
    const clean = value.trim().slice(0, MAX_SUBCATEGORY_TOKEN_LEN);
    if (!clean) return [];

    const target = clean.toLowerCase();
    const exists = current.some((item) => item.trim().toLowerCase() === target);
    if (exists) {
        return current.filter((item) => item.trim().toLowerCase() !== target);
    }

    if (current.length >= MAX_SUBCATEGORY_FILTERS) {
        return [...current];
    }

    return [...current, clean];
}

/**
 * Indica si un chip de subcategoría (o `''` para "Todas") está activo.
 */
export function isSubcategorySelected(
    selected: readonly string[],
    candidate: string
): boolean {
    const target = candidate.trim().toLowerCase();
    if (!target) return selected.length === 0;
    return selected.some((item) => item.trim().toLowerCase() === target);
}

/**
 * Evalúa si un producto pertenece simultáneamente a todas las subcategorías
 * seleccionadas (lógica combinable `AND`) usando slug o nombre.
 *
 * @satisfies RF-04
 */
export function matchesSubcategoryFilters(
    producto: Pick<Producto, 'categoria' | 'subcategorias'>,
    filters: string | readonly string[]
): boolean {
    const tokens = normalizeSubcategoryFilterList(filters).map((t) => t.toLowerCase());
    if (tokens.length === 0) return true;

    const productSubs = getProductSubcategories(producto);
    return tokens.every((token) =>
        productSubs.some((sub) => {
            const slugSub = sub.slug?.current?.toLowerCase() ?? '';
            const nombreSub = sub.nombre?.toLowerCase() ?? '';
            return slugSub === token || nombreSub === token;
        })
    );
}
