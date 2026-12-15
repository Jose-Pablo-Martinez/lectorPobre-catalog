/**
 * @file variants.ts
 * @description Fábricas tipadas de variantes/subproductos y atributos vendibles (`RF-14`, `RF-16`).
 * @satisfies RF-01, RF-02, RF-14
 */

import type { ProductoVariante, VarianteAtributo } from '~/types/sanity';

/**
 * Construye un atributo dimensional de variante (`Tamaño`, `Acabado`, `Herraje`).
 */
export function buildVariantAttribute(
    nombre: string,
    valor: string,
    keySuffix = `${nombre.toLowerCase()}-${valor.toLowerCase()}`
): VarianteAtributo {
    return {
        _key: `attr-${keySuffix}`,
        nombre,
        valor,
    } satisfies VarianteAtributo;
}

/**
 * Construye una variante individual tipada contra `ProductoVariante`.
 */
export function buildVariant(overrides: Partial<ProductoVariante> = {}): ProductoVariante {
    return {
        _key: 'chico-clasico',
        sku: 'TEST-STK-CC',
        nombre: 'Chico · Clásico',
        atributos: [
            buildVariantAttribute('Tamaño', 'Chico', 'tam-chico'),
            buildVariantAttribute('Acabado', 'Clásico', 'acab-clasico'),
        ],
        precio: 25,
        stock: 6,
        activo: true,
        ...overrides,
    } satisfies ProductoVariante;
}

/**
 * Genera una matriz estándar de variantes (con variante disponible, holográfica y agotada).
 */
export function buildStickerVariants(): ProductoVariante[] {
    return [
        buildVariant({
            _key: 'chico-clasico',
            sku: 'TEST-STK-CC',
            nombre: 'Chico · Clásico',
            precio: 20,
            stock: 5,
            activo: true,
        }),
        buildVariant({
            _key: 'grande-holografico',
            sku: 'TEST-STK-GH',
            nombre: 'Grande · Holográfico',
            atributos: [
                buildVariantAttribute('Tamaño', 'Grande', 'tam-grande'),
                buildVariantAttribute('Acabado', 'Holográfico', 'acab-holo'),
            ],
            precio: 45,
            stock: 3,
            activo: true,
        }),
        buildVariant({
            _key: 'grande-agotado',
            sku: 'TEST-STK-GA',
            nombre: 'Grande · Dorado',
            atributos: [
                buildVariantAttribute('Tamaño', 'Grande', 'tam-grande-2'),
                buildVariantAttribute('Acabado', 'Dorado', 'acab-dorado'),
            ],
            precio: 50,
            stock: 0,
            activo: true,
        }),
    ];
}
