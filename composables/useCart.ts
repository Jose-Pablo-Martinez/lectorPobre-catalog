/**
 * @file useCart.ts
 * @description Composable de estado reactivo para la "Lista de Pedido" (carrito de cotización
 * estilo Steam sin pasarela de pago). Soporta tanto productos simples como múltiples
 * variantes independientes de un mismo producto padre (`cartLineId`), persiste en `localStorage`
 * con migración retrocompatible y reconcilia precios/stock/variantes contra el catálogo (V-08).
 * @satisfies RF-14, RF-17, V-08
 */

import { computed, getCurrentInstance, onMounted, ref } from 'vue';
import {
    getActiveVariants,
    hasProductVariants,
    resolveVariantImage,
} from '~/composables/catalog/productVariants';
import {
    readLocalStorageSafe,
    writeLocalStorageSafe,
} from '~/composables/useRecentlyViewed';
import type { Producto, ProductoVariante, SanityImage } from '~/types/sanity';

export const CART_STORAGE_KEY = 'lectorpobre-carrito';

export const CART_LINE_ID_RE = /^[\w-]{1,128}(?:::[\w-]{1,64})?$/;
const SLUG_OR_ID_RE = /^[\w-]{1,128}$/;
const VARIANT_KEY_RE = /^[\w-]{1,64}$/;
const MAX_CART_QTY = 99;
const MAX_CART_PRICE = 1_000_000;

export interface CartItem {
    /** Identificador único de línea: `producto._id` (simple) o `${producto._id}::${variante._key}` (variante). */
    cartLineId: string;
    /** Identificador `_id` del producto padre en Sanity. */
    id: string;
    /** Clave `_key` de la variante elegida cuando el producto tiene variantes. */
    variantKey?: string;
    /** Etiqueta legible de la variante (ej. "Grande · Holográfico"). */
    variantLabel?: string;
    /** Código SKU de la variante seleccionada. */
    variantSku?: string;
    nombre: string;
    slug: string;
    categoria: string;
    precio: number;
    cantidad: number;
    stockMax: number;
    imagenPrincipal?: SanityImage;
}

const cartItems = ref<CartItem[]>([]);
const cartDrawerOpen = ref(false);
let hydrated = false;
let pendingCatalog: Producto[] | null = null;

/**
 * Construye el identificador único de línea de carrito para un producto simple o variante.
 */
export function buildCartLineId(
    productId: string,
    variantKey?: string | null
): string {
    const cleanKey = typeof variantKey === 'string' ? variantKey.trim() : '';
    return cleanKey.length > 0 ? `${productId}::${cleanKey}` : productId;
}

/**
 * Calcula las clases visuales táctiles del botón "Agregar a mi lista de pedido" según su estado,
 * estandarizando la respuesta mecánica con el botón de WhatsApp y evitando ternarios anidados.
 */
export function obtenerClasesBotonPedido(
    agotado: boolean,
    recienAgregado: boolean,
    sombra: 'hard' | 'hard-sm' = 'hard-sm',
    limiteStock = false
): string {
    const shadowClass =
        sombra === 'hard'
            ? 'shadow-hard dark:shadow-[3px_3px_0px_rgba(0,0,0,0.6)]'
            : 'shadow-hard-sm dark:shadow-[2px_2px_0px_rgba(0,0,0,0.6)]';
    if (agotado) {
        return 'bg-zinc-200 dark:bg-slate-800 text-zinc-500 dark:text-slate-500 border-2 border-zinc-400 dark:border-slate-700 cursor-not-allowed';
    }
    if (limiteStock) {
        return `bg-amber-400 text-zinc-950 border-2 border-zinc-950 ${shadowClass}`;
    }
    if (recienAgregado) {
        return `bg-emerald-400 text-zinc-950 border-2 border-zinc-950 ${shadowClass}`;
    }
    return `bg-brand-primario text-white border-2 border-brand-texto dark:border-slate-400 ${shadowClass} hover:opacity-95 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none`;
}

function hasValidOptionalVariantFields(candidate: CartItem): boolean {
    if (candidate.variantKey !== undefined) {
        if (
            typeof candidate.variantKey !== 'string' ||
            !VARIANT_KEY_RE.test(candidate.variantKey)
        ) {
            return false;
        }
        if (candidate.cartLineId !== `${candidate.id}::${candidate.variantKey}`) {
            return false;
        }
    } else if (
        candidate.cartLineId !== undefined &&
        candidate.cartLineId !== candidate.id
    ) {
        return false;
    }

    if (
        candidate.variantLabel !== undefined &&
        (typeof candidate.variantLabel !== 'string' ||
            candidate.variantLabel.trim().length === 0 ||
            candidate.variantLabel.length > 120)
    ) {
        return false;
    }

    if (
        candidate.variantSku !== undefined &&
        (typeof candidate.variantSku !== 'string' || candidate.variantSku.length > 64)
    ) {
        return false;
    }

    return true;
}

export function isValidCartItem(entry: unknown): entry is CartItem {
    if (!entry || typeof entry !== 'object') return false;
    const candidate = entry as CartItem;
    const effectiveLineId = candidate.cartLineId ?? candidate.id;
    const hasRequiredFields =
        typeof effectiveLineId === 'string' &&
        CART_LINE_ID_RE.test(effectiveLineId) &&
        typeof candidate.id === 'string' &&
        SLUG_OR_ID_RE.test(candidate.id) &&
        typeof candidate.nombre === 'string' &&
        candidate.nombre.trim().length > 0 &&
        candidate.nombre.length <= 200 &&
        typeof candidate.slug === 'string' &&
        SLUG_OR_ID_RE.test(candidate.slug) &&
        typeof candidate.categoria === 'string' &&
        candidate.categoria.length <= 100 &&
        Number.isInteger(candidate.cantidad) &&
        candidate.cantidad > 0 &&
        candidate.cantidad <= MAX_CART_QTY &&
        Number.isFinite(candidate.precio) &&
        candidate.precio >= 0 &&
        candidate.precio <= MAX_CART_PRICE &&
        Number.isInteger(candidate.stockMax) &&
        candidate.stockMax >= 1;

    return hasRequiredFields && hasValidOptionalVariantFields(candidate);
}

/**
 * Migra registros legados de `localStorage` (previos a `v1.9.0`) que carecen de
 * `cartLineId`, asignándoles `cartLineId = id` sin descartar carritos simples previos.
 */
function normalizeLegacyCartEntry(entry: unknown): unknown {
    if (!entry || typeof entry !== 'object') return entry;
    const raw = entry as Record<string, unknown>;
    if (raw.cartLineId === undefined && typeof raw.id === 'string') {
        return { ...raw, cartLineId: raw.id };
    }
    return entry;
}

function readCartStorage(): CartItem[] {
    const raw = readLocalStorageSafe(CART_STORAGE_KEY);
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw) as unknown;
        if (!Array.isArray(parsed)) return [];
        let migrated = false;
        const normalized = parsed.map((entry) => {
            const next = normalizeLegacyCartEntry(entry);
            if (next !== entry) {
                migrated = true;
            }
            return next;
        });
        const validItems = normalized.filter(isValidCartItem);
        if (migrated) {
            writeCartStorage(validItems);
        }
        return validItems;
    } catch {
        return [];
    }
}

function writeCartStorage(items: CartItem[]): void {
    writeLocalStorageSafe(CART_STORAGE_KEY, JSON.stringify(items));
}

function sanitizeCartPrice(rawPrice: unknown): number {
    if (typeof rawPrice === 'number' && Number.isFinite(rawPrice) && rawPrice >= 0) {
        return Math.min(MAX_CART_PRICE, rawPrice);
    }
    return 0;
}

function sanitizeStockMax(rawStock: number): number {
    return Math.min(MAX_CART_QTY, Math.max(1, Math.floor(rawStock)));
}

interface ResolvedCartTarget {
    cartLineId: string;
    variantKey?: string;
    variantLabel?: string;
    variantSku?: string;
    stock: number;
    precio?: number;
    imagen?: SanityImage;
}

function resolveCartTarget(
    producto: Producto,
    variante?: ProductoVariante
): ResolvedCartTarget | null {
    if (hasProductVariants(producto)) {
        if (!variante || typeof variante._key !== 'string' || !variante._key.trim()) {
            return null;
        }
        const activeVariant = getActiveVariants(producto).find(
            (v) => v._key === variante._key
        );
        if (!activeVariant || variante.activo === false || variante.stock <= 0) {
            return null;
        }
        return {
            cartLineId: buildCartLineId(producto._id, activeVariant._key),
            variantKey: activeVariant._key,
            variantLabel: variante.nombre || activeVariant.nombre,
            variantSku: variante.sku || activeVariant.sku,
            stock: variante.stock,
            precio: variante.precio,
            imagen: resolveVariantImage(producto, variante) ?? producto.imagenPrincipal,
        };
    }

    if (producto.stock <= 0) {
        return null;
    }

    return {
        cartLineId: buildCartLineId(producto._id),
        stock: producto.stock,
        precio: producto.precio,
        imagen: producto.imagenPrincipal,
    };
}

function buildUpdatedCartLine(
    current: CartItem,
    target: ResolvedCartTarget,
    safeQty: number,
    maxStock: number,
    safePrice: number
): CartItem | null {
    if (current.cantidad >= maxStock) {
        return null;
    }
    return {
        ...current,
        cantidad: Math.min(maxStock, current.cantidad + safeQty),
        stockMax: maxStock,
        precio: typeof target.precio === 'number' ? safePrice : current.precio,
        variantLabel: target.variantLabel ?? current.variantLabel,
        variantSku: target.variantSku ?? current.variantSku,
        imagenPrincipal: target.imagen ?? current.imagenPrincipal,
    };
}

function buildNewCartLine(
    producto: Producto,
    target: ResolvedCartTarget,
    safeQty: number,
    maxStock: number,
    safePrice: number
): CartItem {
    return {
        cartLineId: target.cartLineId,
        id: producto._id,
        ...(target.variantKey ? { variantKey: target.variantKey } : {}),
        ...(target.variantLabel ? { variantLabel: target.variantLabel } : {}),
        ...(target.variantSku ? { variantSku: target.variantSku } : {}),
        nombre: producto.nombre,
        slug: producto.slug?.current ?? producto._id,
        categoria: producto.categoria?.nombre ?? 'General',
        precio: safePrice,
        cantidad: Math.min(maxStock, safeQty),
        stockMax: maxStock,
        imagenPrincipal: target.imagen,
    };
}

function reconcileCartItem(item: CartItem, prod: Producto): CartItem | null {
    if (hasProductVariants(prod)) {
        if (!item.variantKey) {
            // Producto simple migrado a variantes: descarta línea ambigua heredada (V-08)
            return null;
        }
        const matched = getActiveVariants(prod).find(
            (v) => v._key === item.variantKey && v.stock > 0
        );
        if (!matched) {
            return null;
        }

        const maxStock = sanitizeStockMax(matched.stock);
        return {
            cartLineId: buildCartLineId(prod._id, matched._key),
            id: prod._id,
            variantKey: matched._key,
            variantLabel: matched.nombre,
            variantSku: matched.sku,
            nombre: prod.nombre,
            slug: prod.slug?.current ?? prod._id,
            categoria: prod.categoria?.nombre ?? item.categoria,
            precio: sanitizeCartPrice(matched.precio),
            cantidad: Math.min(maxStock, Math.max(1, Math.floor(item.cantidad))),
            stockMax: maxStock,
            imagenPrincipal: resolveVariantImage(prod, matched) ?? item.imagenPrincipal,
        };
    }

    if (item.variantKey || prod.stock <= 0) {
        return null;
    }

    const maxStock = sanitizeStockMax(prod.stock);
    return {
        cartLineId: buildCartLineId(prod._id),
        id: prod._id,
        nombre: prod.nombre,
        slug: prod.slug?.current ?? prod._id,
        categoria: prod.categoria?.nombre ?? item.categoria,
        precio: sanitizeCartPrice(prod.precio),
        cantidad: Math.min(maxStock, Math.max(1, Math.floor(item.cantidad))),
        stockMax: maxStock,
        imagenPrincipal: prod.imagenPrincipal ?? item.imagenPrincipal,
    };
}

/**
 * Composable reactivo para administrar la Lista de Pedido y el cajón lateral de cotización.
 */
export function useCart() {
    const hydrateCart = (): void => {
        if (globalThis.window !== undefined) {
            cartItems.value = readCartStorage();
            hydrated = true;
            if (pendingCatalog) {
                const catalogToReconcile = pendingCatalog;
                pendingCatalog = null;
                if (cartItems.value.length > 0) {
                    reconcileWithCatalog(catalogToReconcile);
                }
            }
        }
    };

    if (getCurrentInstance()) {
        onMounted(() => {
            if (!hydrated) {
                hydrateCart();
            }
        });
    } else if (!hydrated) {
        hydrateCart();
    }

    const addItem = (
        producto: Producto,
        cantidad = 1,
        variante?: ProductoVariante
    ): boolean => {
        if (!producto || cantidad <= 0) {
            return false;
        }

        const target = resolveCartTarget(producto, variante);
        if (!target) {
            return false;
        }

        const existingIndex = cartItems.value.findIndex(
            (i) => i.cartLineId === target.cartLineId
        );
        const maxStock = sanitizeStockMax(target.stock);
        const safeQty = Math.max(1, Math.floor(cantidad));
        const safePrice = sanitizeCartPrice(target.precio);

        if (existingIndex >= 0) {
            const current = cartItems.value[existingIndex];
            const updated = current
                ? buildUpdatedCartLine(current, target, safeQty, maxStock, safePrice)
                : null;
            if (!updated) {
                return false;
            }
            cartItems.value[existingIndex] = updated;
        } else {
            cartItems.value.push(
                buildNewCartLine(producto, target, safeQty, maxStock, safePrice)
            );
        }

        writeCartStorage(cartItems.value);
        return true;
    };

    /**
     * Reconcilia los artículos almacenados en el carrito contra el catálogo vigente (V-08).
     * Sustituye precio, etiqueta, SKU, stockMax e imagen resuelta por los valores reales del
     * catálogo y descarta productos o variantes eliminadas, inactivas o agotadas.
     */
    const reconcileWithCatalog = (catalogo: Producto[]): void => {
        if (!Array.isArray(catalogo) || catalogo.length === 0) {
            return;
        }
        if (globalThis.window !== undefined && !hydrated) {
            pendingCatalog = catalogo;
            return;
        }
        if (cartItems.value.length === 0) {
            return;
        }

        const catalogMap = new Map<string, Producto>();
        for (const prod of catalogo) {
            if (prod?._id && prod.activo !== false) {
                catalogMap.set(prod._id, prod);
            }
        }

        const reconciled: CartItem[] = [];
        for (const item of cartItems.value) {
            const prod = catalogMap.get(item.id);
            if (!prod) continue;
            const nextItem = reconcileCartItem(item, prod);
            if (nextItem) {
                reconciled.push(nextItem);
            }
        }

        cartItems.value = reconciled;
        writeCartStorage(cartItems.value);
    };

    const removeItem = (cartLineIdOrProductId: string): void => {
        cartItems.value = cartItems.value.filter(
            (item) => item.cartLineId !== cartLineIdOrProductId
        );
        writeCartStorage(cartItems.value);
    };

    const updateQuantity = (
        cartLineIdOrProductId: string,
        nuevaCantidad: number
    ): void => {
        if (nuevaCantidad <= 0) {
            removeItem(cartLineIdOrProductId);
            return;
        }

        const idx = cartItems.value.findIndex(
            (item) => item.cartLineId === cartLineIdOrProductId
        );
        const target = idx >= 0 ? cartItems.value[idx] : undefined;
        if (target) {
            const boundedQty = Math.min(
                target.stockMax,
                Math.floor(nuevaCantidad)
            );
            cartItems.value[idx] = {
                ...target,
                cantidad: boundedQty,
            };
            writeCartStorage(cartItems.value);
        }
    };

    const clearCart = (): void => {
        pendingCatalog = null;
        cartItems.value = [];
        writeCartStorage([]);
    };

    const openCart = (): void => {
        cartDrawerOpen.value = true;
    };

    const closeCart = (): void => {
        cartDrawerOpen.value = false;
    };

    const toggleCart = (): void => {
        cartDrawerOpen.value = !cartDrawerOpen.value;
    };

    const getItemQuantity = (productId: string, variantKey?: string): number => {
        if (!productId) return 0;
        if (typeof variantKey === 'string' && variantKey.trim().length > 0) {
            const lineId = buildCartLineId(productId, variantKey);
            const found = cartItems.value.find((item) => item.cartLineId === lineId);
            return found?.cantidad ?? 0;
        }
        return cartItems.value
            .filter((item) => item.id === productId)
            .reduce((acc, item) => acc + item.cantidad, 0);
    };

    const totalItems = computed(() =>
        cartItems.value.reduce((acc, item) => acc + item.cantidad, 0)
    );

    const totalAmount = computed(() =>
        cartItems.value.reduce(
            (acc, item) => acc + item.precio * item.cantidad,
            0
        )
    );

    return {
        items: cartItems,
        isOpen: cartDrawerOpen,
        totalItems,
        totalAmount,
        hydrateCart,
        reconcileWithCatalog,
        getItemQuantity,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        openCart,
        closeCart,
        toggleCart,
    };
}
