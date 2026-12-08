/**
 * @file normalize.ts
 * @description Etapa 1 del pipeline de recomendaciones: normalización de texto,
 * eliminación de stopwords, expansión de sinónimos y cálculo de frecuencias ponderadas
 * por campo (nombre 3x, palabrasClave 2x, categoría 1x, descripción 1x, variantes deduplicadas 1x).
 * Reutiliza el módulo compartido `composables/search/normalize.ts`.
 * @satisfies RF-21, RF-23, RNF-08
 */

import {
    buildSynonymMap,
    DEFAULT_SYNONYM_GROUPS,
    expandSynonyms,
    normalizeText,
    tokenize,
} from '../../composables/search/normalize';
import type { SynonymGroup } from '../../composables/search/types';
import type {
    NormalizedProductTokens,
    PipelineContext,
    PipelineStage,
    ProductDocument,
} from './types';

/**
 * Extrae y deduplica los tokens provenientes de las variantes activas del producto
 * (etiquetas y atributos) para ponderarlos con peso unitario (`1`) sin inflar TF por
 * cantidad de combinaciones.
 */
function collectUniqueVariantTokens(
    product: ProductDocument,
    synonymMap: Map<string, string[]>
): string[] {
    if (!Array.isArray(product.variantes) || product.variantes.length === 0) {
        return [];
    }

    const uniqueRawTokens = new Set<string>();
    for (const variante of product.variantes) {
        if (!variante || variante.activo === false) continue;

        const textPieces: string[] = [variante.nombre];
        for (const attr of variante.atributos ?? []) {
            if (attr?.valor) {
                textPieces.push(attr.valor);
            }
        }

        for (const piece of textPieces) {
            for (const token of tokenize(piece, true)) {
                uniqueRawTokens.add(token);
            }
        }
    }

    if (uniqueRawTokens.size === 0) {
        return [];
    }

    const expanded = expandSynonyms(Array.from(uniqueRawTokens), synonymMap);
    return Array.from(new Set(expanded));
}

function resolveNormalizedProductPrice(product: ProductDocument): number {
    if (typeof product.precioMin === 'number' && product.precioMin >= 0) {
        return product.precioMin;
    }
    if (typeof product.precio === 'number' && product.precio >= 0) {
        return product.precio;
    }

    const activePrices = (product.variantes ?? [])
        .filter((v) => v && v.activo !== false)
        .map((v) => v.precio)
        .filter((p): p is number => typeof p === 'number' && Number.isFinite(p) && p >= 0);

    return activePrices.length > 0 ? Math.min(...activePrices) : 0;
}

/**
 * Extrae y pondera los tokens de un conjunto de productos aplicando expansión de sinónimos.
 * Pesos de repetición por campo:
 * - nombre: 3
 * - palabrasClave: 2
 * - categoria: 1
 * - descripcion: 1
 * - variantes activas (tokens deduplicados): 1
 *
 * @param products Lista de productos activos del catálogo.
 * @param synonyms Grupos de sinónimos configurados en Sanity (o por defecto).
 * @returns Arreglo de productos con sus tokens y frecuencias de término.
 */
export function normalizeProducts(
    products: ProductDocument[],
    synonyms: SynonymGroup[] = DEFAULT_SYNONYM_GROUPS
): NormalizedProductTokens[] {
    const mergedSynonyms =
        synonyms.length > 0 ? synonyms : DEFAULT_SYNONYM_GROUPS;
    const synonymMap = buildSynonymMap(mergedSynonyms);

    return products.map((product) => {
        const termFreqs: Record<string, number> = {};
        const allTokens: string[] = [];

        const addWeightedText = (
            text: string | undefined,
            weight: number
        ): void => {
            if (!text) return;
            const rawTokens = tokenize(text, true);
            const expanded = expandSynonyms(rawTokens, synonymMap);
            for (const token of expanded) {
                termFreqs[token] = (termFreqs[token] ?? 0) + weight;
                allTokens.push(token);
            }
        };

        addWeightedText(product.nombre, 3);
        if ((product.palabrasClave?.length ?? 0) > 0) {
            addWeightedText(product.palabrasClave?.join(' '), 2);
        }
        addWeightedText(product.categoria, 1);
        addWeightedText(product.descripcion, 1);

        for (const variantToken of collectUniqueVariantTokens(product, synonymMap)) {
            termFreqs[variantToken] = (termFreqs[variantToken] ?? 0) + 1;
            allTokens.push(variantToken);
        }

        const rawCat = product.categoria?.trim() ?? '';
        const categoriaNorm = normalizeText(rawCat.length > 0 ? rawCat : 'general');
        const precioValido = resolveNormalizedProductPrice(product);

        return {
            productId: product._id,
            tokens: Array.from(new Set(allTokens)),
            termFreqs,
            categoria: categoriaNorm,
            precio: precioValido,
        };
    });
}

/**
 * Etapa 1 del pipeline ejecutable por el orquestador `build.ts`.
 */
export class NormalizeStage implements PipelineStage {
    public readonly name = 'normalize';

    public execute(ctx: PipelineContext): void {
        ctx.normalized = normalizeProducts(ctx.products, ctx.synonyms);
    }
}
