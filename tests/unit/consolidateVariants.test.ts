/**
 * @file consolidateVariants.test.ts
 * @description Pruebas unitarias deterministas sin mocks para el script idempotente de
 * consolidación de variantes (`scripts/migrations/consolidate-variants.mjs`), el manifiesto
 * real `variants-manifest.json` y la coherencia 1-a-1 de redirecciones 301 en `vercel.json`.
 * @satisfies RF-02, RF-06, RF-11, RF-12, RF-14, RF-20
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
    buildGroupSubcategories,
    buildRedirectsList,
    buildVariantPayloads,
    mergeProductKeywords,
    planConsolidation,
    validateManifest,
} from '~/scripts/migrations/consolidate-variants.mjs';

const ROOT = resolve(import.meta.dirname, '../..');

function createSampleManifest() {
    return {
        version: '1.9.0',
        obsoleteSubcategoryIds: ['sub-grandes', 'sub-pequenos'],
        groups: [
            {
                parentId: 'prod-sh-g-blanco',
                newName: 'Sticker de Shanghai Kid',
                newSlug: 'sticker-de-shanghai-kid',
                newDescription: 'Descripción unificada de Shanghai Kid.',
                preservedSubcategoryIds: ['sub-locales'],
                variants: [
                    {
                        sourceProductId: 'prod-sh-p-blanco',
                        sourceSlug: 'sticker-p-de-shanghai-blanco',
                        key: 'blanco-pequeno-clasico',
                        sku: 'STK-SHK-BP',
                        label: 'Blanco · Pequeño · Clásico',
                        atributos: [
                            { nombre: 'Color', valor: 'Blanco' },
                            { nombre: 'Tamaño', valor: 'Pequeño' },
                            { nombre: 'Acabado', valor: 'Clásico' },
                        ],
                    },
                    {
                        sourceProductId: 'prod-sh-g-blanco',
                        sourceSlug: 'sticker-g-de-shanghai-blanco',
                        key: 'blanco-grande-clasico',
                        sku: 'STK-SHK-BG',
                        label: 'Blanco · Grande · Clásico',
                        atributos: [
                            { nombre: 'Color', valor: 'Blanco' },
                            { nombre: 'Tamaño', valor: 'Grande' },
                            { nombre: 'Acabado', valor: 'Clásico' },
                        ],
                    },
                    {
                        sourceProductId: 'prod-sh-g-rojo',
                        sourceSlug: 'sticker-g-de-shanghai-rojo',
                        key: 'rojo-grande-holografico',
                        sku: 'STK-SHK-RGH',
                        label: 'Rojo · Grande · Holográfico',
                        atributos: [
                            { nombre: 'Color', valor: 'Rojo' },
                            { nombre: 'Tamaño', valor: 'Grande' },
                            { nombre: 'Acabado', valor: 'Holográfico' },
                        ],
                    },
                ],
            },
        ],
    };
}

function createSampleDocsMap() {
    const imgBlanco = {
        _type: 'image',
        asset: { _type: 'reference', _ref: 'image-shanghai-blanco-2480x2480-png' },
    };
    const imgRojo = {
        _type: 'image',
        asset: { _type: 'reference', _ref: 'image-shanghai-rojo-2480x2480-png' },
    };

    return new Map([
        [
            'prod-sh-p-blanco',
            {
                _id: 'prod-sh-p-blanco',
                nombre: 'Sticker P de Shanghai Blanco',
                slug: { current: 'sticker-p-de-shanghai-blanco' },
                precio: 4,
                stock: 7,
                activo: true,
                palabrasClave: ['Sticker', 'Pequeño', 'Blanco', 'Local'],
                imagenPrincipal: imgBlanco,
            },
        ],
        [
            'prod-sh-g-blanco',
            {
                _id: 'prod-sh-g-blanco',
                nombre: 'Sticker G de Shanghai Blanco',
                slug: { current: 'sticker-g-de-shanghai-blanco' },
                precio: 10,
                stock: 3,
                activo: true,
                palabrasClave: ['Sticker', 'Grande', 'Blanco', 'Yucatán'],
                imagenPrincipal: imgBlanco,
            },
        ],
        [
            'prod-sh-g-rojo',
            {
                _id: 'prod-sh-g-rojo',
                nombre: 'Sticker GH de Shanghai Rojo',
                slug: { current: 'sticker-g-de-shanghai-rojo' },
                precio: 15,
                stock: 5,
                activo: true,
                palabrasClave: ['Rojo', 'Holográfico', 'yucatan'],
                imagenPrincipal: imgRojo,
            },
        ],
    ]);
}

describe('consolidate-variants.mjs: lógica pura de consolidación e idempotencia', () => {
    it('valida estructura de manifiesto y rechaza SKUs o parentId duplicados o ausentes', () => {
        const valid = createSampleManifest();
        expect(() => validateManifest(valid)).not.toThrow();

        const dupSku = createSampleManifest();
        dupSku.groups[0]!.variants[1]!.sku = 'STK-SHK-BP';
        expect(() => validateManifest(dupSku)).toThrow(/SKU duplicado/);

        const missingParentInVariants = createSampleManifest();
        missingParentInVariants.groups[0]!.parentId = 'otro-id';
        expect(() => validateManifest(missingParentInVariants)).toThrow(/debe figurar en variants/);

        expect(() => validateManifest({ groups: [] })).toThrow(/arreglo no vacío/);
    });

    it('fusiona palabras clave deduplicando acentos/mayúsculas y conserva herencia automática de imágenes', () => {
        const manifest = createSampleManifest();
        const docsById = createSampleDocsMap();
        const group = manifest.groups[0]!;
        const parentDoc = docsById.get(group.parentId)!;

        const mergedKeywords = mergeProductKeywords(
            Array.from(docsById.values()),
            group.variants
        );
        // 'yucatan' no duplica 'Yucatán'; además añade 'Clásico' por atributo presente
        expect(mergedKeywords).toEqual([
            'Sticker',
            'Pequeño',
            'Blanco',
            'Local',
            'Grande',
            'Yucatán',
            'Rojo',
            'Holográfico',
            'Clásico',
        ]);

        const payloads = buildVariantPayloads(group, docsById, parentDoc);
        expect(payloads).toHaveLength(3);
        // Variantes Blanco comparten asset._ref con el padre -> omiten imagen (herencia)
        expect(payloads[0]?.imagen).toBeUndefined();
        expect(payloads[1]?.imagen).toBeUndefined();
        // Variante Rojo tiene asset distinto -> conserva su imagen propia
        expect(payloads[2]?.imagen?.asset?._ref).toBe('image-shanghai-rojo-2480x2480-png');

        const subs = buildGroupSubcategories(group);
        expect(subs).toHaveLength(1);
        expect(subs[0]?._ref).toBe('sub-locales');
    });

    it('preserva stock total exacto, re-apunta comentarios/calificaciones y detecta re-ejecución idempotente', () => {
        const manifest = createSampleManifest();
        const docsById = createSampleDocsMap();
        const incomingRefs = [
            { _id: 'com-1', _type: 'comentario', productoId: 'prod-sh-p-blanco' },
            { _id: 'cal-1', _type: 'calificacion', productoId: 'prod-sh-g-rojo' },
            { _id: 'com-2', _type: 'comentario', productoId: 'prod-sh-g-blanco' }, // ya en padre
        ];

        const plan = planConsolidation(manifest, docsById, incomingRefs, []);
        expect(plan.summary.canExecute).toBe(true);
        expect(plan.summary.readyGroups).toBe(1);
        expect(plan.summary.totalStockBefore).toBe(15);
        expect(plan.summary.totalStockAfter).toBe(15);
        expect(plan.summary.stockPreserved).toBe(true);
        expect(plan.summary.totalAbsorbed).toBe(2);
        expect(plan.summary.totalRepoints).toBe(2);
        expect(plan.summary.totalOwnImages).toBe(1);
        expect(plan.summary.totalInheritedImages).toBe(2);

        const groupPlan = plan.groupPlans[0]!;
        expect(groupPlan.patch?.set.subcategorias).toHaveLength(1);
        expect(groupPlan.patch?.unset).toEqual(['precio', 'stock', 'sku']);

        // Simular estado posterior ya migrado (solo padre con variantes y sin absorbidos/refs pendientes)
        const postMigrationDocs = new Map([
            [
                'prod-sh-g-blanco',
                {
                    _id: 'prod-sh-g-blanco',
                    nombre: 'Sticker de Shanghai Kid',
                    slug: { current: 'sticker-de-shanghai-kid' },
                    precio: null,
                    stock: null,
                    sku: null,
                    imagenPrincipal: docsById.get('prod-sh-g-blanco')!.imagenPrincipal,
                    variantes: groupPlan.patch!.set.variantes,
                },
            ],
        ]);

        const idempotentPlan = planConsolidation(manifest, postMigrationDocs, [], []);
        expect(idempotentPlan.summary.alreadyMigratedGroups).toBe(1);
        expect(idempotentPlan.summary.readyGroups).toBe(0);
        expect(idempotentPlan.summary.totalStockBefore).toBe(15);
        expect(idempotentPlan.summary.totalStockAfter).toBe(15);
        expect(idempotentPlan.summary.canExecute).toBe(true);

        const redirects = buildRedirectsList(manifest, docsById);
        expect(redirects).toEqual([
            {
                source: '/product/sticker-g-de-shanghai-blanco',
                destination: '/product/sticker-de-shanghai-kid?variante=blanco-grande-clasico',
                permanent: true,
            },
            {
                source: '/product/sticker-g-de-shanghai-rojo',
                destination: '/product/sticker-de-shanghai-kid?variante=rojo-grande-holografico',
                permanent: true,
            },
            {
                source: '/product/sticker-p-de-shanghai-blanco',
                destination: '/product/sticker-de-shanghai-kid?variante=blanco-pequeno-clasico',
                permanent: true,
            },
        ]);
    });

    it('bloquea ejecución si faltan documentos o existen drafts pendientes en Studio', () => {
        const manifest = createSampleManifest();
        const docsById = createSampleDocsMap();
        const planWithDraft = planConsolidation(manifest, docsById, [], ['drafts.prod-sh-p-blanco']);
        expect(planWithDraft.summary.totalDraftConflicts).toBe(1);
        expect(planWithDraft.summary.canExecute).toBe(false);

        docsById.delete('prod-sh-g-rojo');
        const planMissing = planConsolidation(manifest, docsById, [], []);
        expect(planMissing.summary.missingGroups).toBe(1);
        expect(planMissing.summary.canExecute).toBe(false);
    });
});

describe('Artefactos reales v1.9.0: variants-manifest.json, redirects-v1.9.0.json y vercel.json', () => {
    it('el manifiesto real consolida 88 stickers en 21 grupos con Shanghai Kid unificado, 0 llaveros y 88 redirects 301 en vercel.json', () => {
        const manifest = JSON.parse(
            readFileSync(resolve(ROOT, 'scripts/migrations/variants-manifest.json'), 'utf8')
        ) as ReturnType<typeof createSampleManifest>;
        const redirectsFile = JSON.parse(
            readFileSync(resolve(ROOT, 'scripts/migrations/redirects-v1.9.0.json'), 'utf8')
        ) as Array<{ source: string; destination: string; permanent: boolean }>;
        const vercelConfig = JSON.parse(
            readFileSync(resolve(ROOT, 'vercel.json'), 'utf8')
        ) as { redirects?: Array<{ source: string; destination: string; permanent: boolean }> };

        expect(() => validateManifest(manifest)).not.toThrow();
        expect(manifest.groups).toHaveLength(21);
        expect(manifest.obsoleteSubcategoryIds).toHaveLength(2);

        const totalVariants = manifest.groups.reduce((acc, g) => acc + g.variants.length, 0);
        expect(totalVariants).toBe(88);

        const shanghaiGroup = manifest.groups.find((g) => g.newSlug === 'sticker-de-shanghai-kid');
        expect(shanghaiGroup).toBeDefined();
        expect(shanghaiGroup?.variants).toHaveLength(8);
        expect(shanghaiGroup?.preservedSubcategoryIds).toEqual([
            '460b4980-4f9a-43eb-80ad-4539b7134eef',
        ]);

        // Verificar que Bandido conserva su slug legado exacto ("sticker-grande-de-bandido")
        const bandidoGroup = manifest.groups.find((g) => g.newSlug === 'sticker-de-bandido');
        expect(
            bandidoGroup?.variants.some((v) => v.sourceSlug === 'sticker-grande-de-bandido')
        ).toBe(true);

        // Coherencia 1-a-1 entre redirects-v1.9.0.json y vercel.json
        expect(redirectsFile).toHaveLength(88);
        expect(vercelConfig.redirects).toEqual(redirectsFile);
        expect(
            vercelConfig.redirects?.some(
                (r) =>
                    r.source === '/product/sticker-grande-de-bandido' &&
                    r.destination === '/product/sticker-de-bandido?variante=grande-clasico' &&
                    r.permanent === true
            )
        ).toBe(true);
        expect(
            vercelConfig.redirects?.some(
                (r) =>
                    r.source === '/product/sticker-gh-de-shanghai-rojo' &&
                    r.destination ===
                        '/product/sticker-de-shanghai-kid?variante=rojo-grande-holografico' &&
                    r.permanent === true
            )
        ).toBe(true);
    });
});
