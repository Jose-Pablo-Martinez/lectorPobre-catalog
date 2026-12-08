#!/usr/bin/env node
/**
 * @file scripts/migrations/consolidate-variants.mjs
 * @description Script idempotente de migración para consolidar productos simples repetidos
 * (p. ej. 4 tamaños/acabados de stickers o colores de un mismo diseño) en un único
 * documento padre `producto` con `variantes[]`, re-apuntando reseñas (`comentario` /
 * `calificacion`), limpiando subcategorías obsoletas y emitiendo redirecciones 301.
 *
 * Opera en `--dry-run` (solo lectura) por defecto. Requiere `--execute` para escribir.
 *
 * Uso:
 *   node scripts/migrations/consolidate-variants.mjs --dataset=production --dry-run
 *   node scripts/migrations/consolidate-variants.mjs --dataset=staging --execute
 *
 * @satisfies RF-02, RF-06, RF-11, RF-12, RF-14, RF-20
 */

import { createClient } from '@sanity/client';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..', '..');
const DEFAULT_MANIFEST_PATH = resolve(__dirname, 'variants-manifest.json');

/**
 * Carga variables de entorno desde `.env.local` sin dependencias externas,
 * dando prioridad a `process.env`.
 */
export function loadEnv() {
    const envFile = resolve(ROOT, '.env.local');
    const fileVars = existsSync(envFile)
        ? Object.fromEntries(
              readFileSync(envFile, 'utf8')
                  .split(/\r?\n/)
                  .filter((line) => /^[A-Z0-9_]+=.+/.test(line.trim()))
                  .map((line) => {
                      const [key, ...rest] = line.split('=');
                      const cleanVal = rest.join('=').trim().replaceAll(/^["']|["']$/g, '');
                      return [key.trim(), cleanVal];
                  })
          )
        : {};
    return { ...fileVars, ...process.env };
}

/**
 * Normaliza un token para comparaciones insensibles a acentos y mayúsculas.
 */
function normalizeToken(raw) {
    return String(raw ?? '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replaceAll(/[\u0300-\u036f]/g, '');
}

/**
 * Sanitiza un monto numérico finito no negativo.
 */
function sanitizeNonNegativeNumber(raw) {
    return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? raw : 0;
}

/**
 * Valida la integridad estructural y unicidad de claves/SKUs de un manifiesto `v1.9.0`.
 * Lanza un `Error` descriptivo si existe duplicidad o inconsistencia.
 */
export function validateManifest(manifest) {
    if (!manifest || !Array.isArray(manifest.groups) || manifest.groups.length === 0) {
        throw new Error('El manifiesto debe contener un arreglo no vacío "groups".');
    }

    const seenParents = new Set();
    const seenSources = new Set();
    const seenSkus = new Set();
    const seenSlugs = new Set();

    for (const group of manifest.groups) {
        validateGroupEntry(group, seenParents, seenSources, seenSkus, seenSlugs);
    }
}

function validateVariantEntry(variant, group, seenSources, seenSkus, groupKeys) {
    if (!variant?.sourceProductId || !variant.key || !variant.sku || !variant.label) {
        throw new Error(`Variante incompleta en "${group.newName}": ${JSON.stringify(variant)}`);
    }
    if (seenSources.has(variant.sourceProductId)) {
        throw new Error(`sourceProductId duplicado en manifiesto: ${variant.sourceProductId}`);
    }
    seenSources.add(variant.sourceProductId);

    const normSku = variant.sku.trim().toUpperCase();
    if (seenSkus.has(normSku)) {
        throw new Error(`SKU duplicado en manifiesto: ${variant.sku}`);
    }
    seenSkus.add(normSku);

    if (groupKeys.has(variant.key)) {
        throw new Error(`Clave _key duplicada "${variant.key}" en grupo "${group.newName}".`);
    }
    groupKeys.add(variant.key);

    return variant.sourceProductId === group.parentId;
}

function validateGroupEntry(group, seenParents, seenSources, seenSkus, seenSlugs) {
    if (!group?.parentId || !group.newName || !group.newSlug) {
        throw new Error(`Grupo inválido en manifiesto: ${JSON.stringify(group)}`);
    }
    if (!Array.isArray(group.variants) || group.variants.length === 0) {
        throw new Error(`El grupo "${group.newName}" no define variantes.`);
    }
    if (seenParents.has(group.parentId)) {
        throw new Error(`parentId duplicado en manifiesto: ${group.parentId}`);
    }
    seenParents.add(group.parentId);

    if (seenSlugs.has(group.newSlug)) {
        throw new Error(`newSlug duplicado en manifiesto: ${group.newSlug}`);
    }
    seenSlugs.add(group.newSlug);

    let parentIncluded = false;
    const groupKeys = new Set();

    for (const variant of group.variants) {
        if (validateVariantEntry(variant, group, seenSources, seenSkus, groupKeys)) {
            parentIncluded = true;
        }
    }

    if (!parentIncluded) {
        throw new Error(`El parentId "${group.parentId}" debe figurar en variants[] de "${group.newName}".`);
    }
}

/**
 * Fusiona y deduplica las palabras clave de los documentos origen conservando
 * el formato legible original y añadiendo `"Clásico"` si alguna variante lo usa.
 */
export function mergeProductKeywords(sourceDocs, groupVariants = []) {
    const seen = new Set();
    const merged = [];

    const appendTag = (raw) => {
        const clean = typeof raw === 'string' ? raw.trim() : '';
        if (!clean) return;
        const key = normalizeToken(clean);
        if (!key || seen.has(key)) return;
        seen.add(key);
        merged.push(clean);
    };

    for (const doc of sourceDocs) {
        for (const tag of doc?.palabrasClave ?? []) {
            appendTag(tag);
        }
    }

    const usesClassic = groupVariants.some((v) =>
        (v.atributos ?? []).some((attr) => normalizeToken(attr.valor) === 'clasico')
    );
    if (usesClassic) {
        appendTag('Clásico');
    }

    return merged;
}

function resolveVariantSource(spec, docsById, parentDoc, existingByKey) {
    const sourceDoc = docsById.get(spec.sourceProductId);
    const existingVariant = existingByKey.get(spec.key);
    const isMigratedParentSelf =
        Boolean(sourceDoc) &&
        sourceDoc._id === parentDoc?._id &&
        sourceDoc.precio == null &&
        sourceDoc.stock == null &&
        Boolean(existingVariant);

    if (isMigratedParentSelf) {
        return {
            sourceRef: existingVariant,
            imageCandidate: existingVariant?.imagen ?? parentDoc?.imagenPrincipal ?? null,
        };
    }

    return {
        sourceRef: sourceDoc ?? existingVariant,
        imageCandidate: sourceDoc?.imagenPrincipal ?? existingVariant?.imagen ?? null,
    };
}

/**
 * Construye el arreglo `variantes[]` para el documento padre, activando herencia automática
 * de imagen cuando la variante comparte el mismo `asset._ref` que `parentDoc.imagenPrincipal`.
 */
export function buildVariantPayloads(group, docsById, parentDoc) {
    const parentImgRef = parentDoc?.imagenPrincipal?.asset?._ref ?? null;
    const existingByKey = new Map(
        (parentDoc?.variantes ?? []).map((item) => [item._key, item])
    );

    return group.variants.map((spec) => {
        const { sourceRef, imageCandidate } = resolveVariantSource(
            spec,
            docsById,
            parentDoc,
            existingByKey
        );

        const atributos = (spec.atributos ?? []).map((attr, idx) => ({
            _key: `${spec.key}-attr-${idx}`,
            _type: 'varianteAtributo',
            nombre: attr.nombre,
            valor: attr.valor,
        }));

        const payload = {
            _key: spec.key,
            _type: 'productoVariante',
            sku: spec.sku,
            nombre: spec.label,
            atributos,
            precio: sanitizeNonNegativeNumber(sourceRef?.precio),
            stock: sanitizeNonNegativeNumber(sourceRef?.stock),
            activo: sourceRef?.activo !== false,
        };

        const candidateRef = imageCandidate?.asset?._ref ?? null;
        if (candidateRef && candidateRef !== parentImgRef) {
            payload.imagen = imageCandidate;
        }

        return payload;
    });
}

/**
 * Construye la lista de referencias `subcategorias[]` preservadas para el grupo.
 */
export function buildGroupSubcategories(group) {
    const ids = Array.isArray(group.preservedSubcategoryIds)
        ? group.preservedSubcategoryIds.filter((id) => typeof id === 'string' && id.trim().length > 0)
        : [];
    return ids.map((id, idx) => ({
        _key: `sub-${idx}-${id.slice(0, 8)}`,
        _type: 'reference',
        _ref: id,
    }));
}

/**
 * Genera el mapa ordenado y deduplicado de redirecciones permanentes (301/308).
 */
export function buildRedirectsList(manifest, docsById) {
    const redirects = [];
    const seenSources = new Set();

    for (const group of manifest.groups) {
        for (const variant of group.variants) {
            const liveSlug = docsById.get(variant.sourceProductId)?.slug?.current;
            const sourceSlug = liveSlug || variant.sourceSlug;
            if (!sourceSlug) continue;

            const sourcePath = `/product/${sourceSlug}`;
            if (seenSources.has(sourcePath)) continue;
            seenSources.add(sourcePath);

            redirects.push({
                source: sourcePath,
                destination: `/product/${group.newSlug}?variante=${variant.key}`,
                permanent: true,
            });
        }
    }

    redirects.sort((a, b) => a.source.localeCompare(b.source));
    return redirects;
}

function collectGroupIncomingRepoints(group, incomingRefs) {
    const absorbedSet = new Set(
        group.variants
            .map((v) => v.sourceProductId)
            .filter((id) => id !== group.parentId)
    );

    return (incomingRefs ?? [])
        .filter((refDoc) => absorbedSet.has(refDoc.productoId))
        .map((refDoc) => ({
            docId: refDoc._id,
            docType: refDoc._type,
            fromProductId: refDoc.productoId,
            toProductId: group.parentId,
        }));
}

function hasParentAlreadyMigrated(parentDoc, group) {
    if (!Array.isArray(parentDoc?.variantes) || parentDoc.variantes.length !== group.variants.length) {
        return false;
    }
    const existingKeys = new Set(parentDoc.variantes.map((v) => v._key));
    const allKeysMatch = group.variants.every((v) => existingKeys.has(v.key));
    const hasRootStockOrPrice =
        parentDoc.precio != null ||
        parentDoc.stock != null ||
        parentDoc.sku != null;
    return allKeysMatch && !hasRootStockOrPrice && parentDoc.slug?.current === group.newSlug;
}

function resolveGroupStatus(group, docsById, parentDoc, repoints) {
    if (!parentDoc) {
        return {
            status: 'missing_docs',
            missingIds: group.variants.map((v) => v.sourceProductId).filter((id) => !docsById.has(id)),
        };
    }

    const existingVariantKeys = new Set((parentDoc.variantes ?? []).map((v) => v._key));
    const missingIds = [];

    for (const spec of group.variants) {
        const hasSource = docsById.has(spec.sourceProductId);
        const alreadyOnParent = existingVariantKeys.has(spec.key);
        if (!hasSource && !alreadyOnParent) {
            missingIds.push(spec.sourceProductId);
        }
    }

    if (missingIds.length > 0) {
        return { status: 'missing_docs', missingIds };
    }

    const remainingAbsorbed = group.variants
        .map((v) => v.sourceProductId)
        .filter((id) => id !== group.parentId && docsById.has(id));

    if (
        hasParentAlreadyMigrated(parentDoc, group) &&
        remainingAbsorbed.length === 0 &&
        repoints.length === 0
    ) {
        return { status: 'already_migrated', missingIds: [] };
    }

    return { status: 'ready', missingIds: [] };
}

function computeGroupStockBefore(group, docsById, parentDoc) {
    const existingByKey = new Map(
        (parentDoc?.variantes ?? []).map((v) => [v._key, v])
    );

    let total = 0;
    for (const spec of group.variants) {
        const { sourceRef } = resolveVariantSource(spec, docsById, parentDoc, existingByKey);
        if (sourceRef) {
            total += sanitizeNonNegativeNumber(sourceRef.stock);
        }
    }
    return total;
}

/**
 * Planifica de manera pura y determinista todas las operaciones de migración
 * (parches a padres, re-apuntado de referencias, eliminaciones seguras y redirecciones).
 */
export function planConsolidation(manifest, docsById, incomingRefs = [], draftIds = []) {
    validateManifest(manifest);
    const draftSet = new Set(draftIds);
    const groupPlans = [];

    for (const group of manifest.groups) {
        const parentDoc = docsById.get(group.parentId) ?? null;
        const repoints = collectGroupIncomingRepoints(group, incomingRefs);
        const { status, missingIds } = resolveGroupStatus(group, docsById, parentDoc, repoints);

        const groupDraftConflicts = group.variants
            .map((v) => v.sourceProductId)
            .filter((id) => draftSet.has(`drafts.${id}`));

        if (status === 'missing_docs') {
            groupPlans.push({
                parentId: group.parentId,
                newName: group.newName,
                newSlug: group.newSlug,
                status,
                missingIds,
                draftConflicts: groupDraftConflicts,
                variantCount: group.variants.length,
                ownImagesCount: 0,
                inheritedImagesCount: 0,
                stockBefore: 0,
                stockAfter: 0,
                absorbedIds: [],
                repoints,
                patch: null,
            });
            continue;
        }

        const sourceDocs = group.variants
            .map((v) => docsById.get(v.sourceProductId))
            .filter(Boolean);
        const variantes = buildVariantPayloads(group, docsById, parentDoc);
        const stockBefore = computeGroupStockBefore(group, docsById, parentDoc);
        const stockAfter = variantes.reduce((acc, v) => acc + v.stock, 0);
        const ownImagesCount = variantes.filter((v) => Boolean(v.imagen)).length;
        const inheritedImagesCount = variantes.length - ownImagesCount;
        const subcategorias = buildGroupSubcategories(group);
        const palabrasClave = mergeProductKeywords(sourceDocs, group.variants);
        const absorbedIds = group.variants
            .map((v) => v.sourceProductId)
            .filter((id) => id !== group.parentId && docsById.has(id));

        const unsetFields = ['precio', 'stock', 'sku'];
        if (subcategorias.length === 0) {
            unsetFields.push('subcategorias');
        }
        const setFields = {
            nombre: group.newName,
            slug: { _type: 'slug', current: group.newSlug },
            palabrasClave,
            variantes,
            ...(group.newDescription ? { descripcion: group.newDescription } : {}),
            ...(subcategorias.length > 0 ? { subcategorias } : {}),
        };

        groupPlans.push({
            parentId: group.parentId,
            newName: group.newName,
            newSlug: group.newSlug,
            status,
            missingIds: [],
            draftConflicts: groupDraftConflicts,
            variantCount: variantes.length,
            ownImagesCount,
            inheritedImagesCount,
            stockBefore,
            stockAfter,
            absorbedIds,
            repoints,
            patch: {
                set: setFields,
                unset: unsetFields,
            },
        });
    }

    const totalStockBefore = groupPlans.reduce((acc, p) => acc + p.stockBefore, 0);
    const totalStockAfter = groupPlans.reduce((acc, p) => acc + p.stockAfter, 0);
    const totalAbsorbed = groupPlans.reduce((acc, p) => acc + p.absorbedIds.length, 0);
    const totalRepoints = groupPlans.reduce((acc, p) => acc + p.repoints.length, 0);
    const totalDraftConflicts = groupPlans.reduce((acc, p) => acc + p.draftConflicts.length, 0);
    const hasMissing = groupPlans.some((p) => p.status === 'missing_docs');

    return {
        groupPlans,
        redirects: buildRedirectsList(manifest, docsById),
        obsoleteSubcategoryIds: manifest.obsoleteSubcategoryIds ?? [],
        summary: {
            totalGroups: groupPlans.length,
            readyGroups: groupPlans.filter((p) => p.status === 'ready').length,
            alreadyMigratedGroups: groupPlans.filter((p) => p.status === 'already_migrated').length,
            missingGroups: groupPlans.filter((p) => p.status === 'missing_docs').length,
            totalVariants: groupPlans.reduce((acc, p) => acc + p.variantCount, 0),
            totalOwnImages: groupPlans.reduce((acc, p) => acc + p.ownImagesCount, 0),
            totalInheritedImages: groupPlans.reduce((acc, p) => acc + p.inheritedImagesCount, 0),
            totalAbsorbed,
            totalRepoints,
            totalDraftConflicts,
            totalStockBefore,
            totalStockAfter,
            stockPreserved: totalStockBefore === totalStockAfter,
            canExecute: !hasMissing && totalDraftConflicts === 0 && totalStockBefore === totalStockAfter,
        },
    };
}

function parseCliArgs(argv) {
    const execute = argv.includes('--execute');
    const datasetArg = argv.find((a) => a.startsWith('--dataset='))?.split('=')[1];
    const manifestArg = argv.find((a) => a.startsWith('--manifest='))?.split('=')[1];
    const redirectsArg = argv.find((a) => a.startsWith('--write-redirects='))?.split('=')[1];
    return {
        execute,
        dataset: datasetArg || 'staging',
        manifestPath: manifestArg ? resolve(ROOT, manifestArg) : DEFAULT_MANIFEST_PATH,
        writeRedirectsPath: redirectsArg ? resolve(ROOT, redirectsArg) : null,
    };
}

function printPlanReport(plan, dataset, execute, existingSubIds) {
    const modeLabel = execute ? 'EXECUTE (ESCRITURA REAL)' : 'DRY-RUN (SOLO LECTURA)';
    console.log(`\n=== Migración de Variantes v1.9.0 — Dataset: ${dataset} [${modeLabel}] ===`);
    console.log('─'.repeat(78));

    for (const gp of plan.groupPlans) {
        const stockFlag = gp.stockBefore === gp.stockAfter ? 'OK' : 'MISMATCH';
        console.log(
            `  [${gp.status.toUpperCase()}] ${gp.newName} (${gp.newSlug}) | ` +
                `variantes=${gp.variantCount} (propias=${gp.ownImagesCount}, heredadas=${gp.inheritedImagesCount}) | ` +
                `stock=${gp.stockBefore}->${gp.stockAfter} [${stockFlag}] | ` +
                `absorber=${gp.absorbedIds.length} | refs=${gp.repoints.length}`
        );
        if (gp.missingIds.length > 0) {
            console.log(`    ! IDs faltantes: ${gp.missingIds.join(', ')}`);
        }
        if (gp.draftConflicts.length > 0) {
            console.log(`    ! Drafts pendientes en Studio: ${gp.draftConflicts.join(', ')}`);
        }
    }

    const activeObsoleteSubs = plan.obsoleteSubcategoryIds.filter((id) => existingSubIds.has(id));
    console.log('─'.repeat(78));
    console.log(`Resumen:`);
    console.log(`  • Grupos listos:            ${plan.summary.readyGroups}/${plan.summary.totalGroups}`);
    console.log(`  • Ya migrados:              ${plan.summary.alreadyMigratedGroups}`);
    console.log(`  • Con documentos faltantes: ${plan.summary.missingGroups}`);
    console.log(`  • Variantes resultantes:    ${plan.summary.totalVariants} (imagen propia=${plan.summary.totalOwnImages}, heredada=${plan.summary.totalInheritedImages})`);
    console.log(`  • Docs absorbidos a borrar: ${plan.summary.totalAbsorbed}`);
    console.log(`  • Reseñas a re-apuntar:     ${plan.summary.totalRepoints}`);
    console.log(`  • Subcategorías obsoletas:  ${activeObsoleteSubs.length} activas de ${plan.obsoleteSubcategoryIds.length}`);
    console.log(`  • Redirecciones 301/308:    ${plan.redirects.length}`);
    console.log(`  • Stock total preservado:   ${plan.summary.totalStockBefore} -> ${plan.summary.totalStockAfter} (${plan.summary.stockPreserved ? 'INVARIABLE OK' : 'ERROR'})`);
    console.log(`  • Apto para --execute:      ${plan.summary.canExecute ? 'SÍ' : 'NO'}`);
}

async function verifyZeroReferences(client, ids, label) {
    if (ids.length === 0) return;
    const conflicted = await client.fetch(
        `*[_id in $ids]{ _id, "refCount": count(*[references(^._id)]) }[refCount > 0]`,
        { ids }
    );
    if (conflicted.length > 0) {
        const summary = conflicted.map((d) => `${d._id} (${d.refCount})`).join(', ');
        throw new Error(`Abortando borrado de ${label}: referencias activas en ${summary}.`);
    }
}

async function applyPlanMutations(client, plan, existingSubIds) {
    const readyPlans = plan.groupPlans.filter((gp) => gp.status === 'ready' && gp.patch);

    // 1. Parchear todos los documentos padre en una sola transacción atómica
    if (readyPlans.length > 0) {
        let patchTx = client.transaction();
        for (const gp of readyPlans) {
            patchTx = patchTx.patch(gp.parentId, (p) => p.set(gp.patch.set).unset(gp.patch.unset));
        }
        await patchTx.commit();
    }

    // 2. Re-apuntar todas las reseñas (`comentario` y `calificacion`) en transacción
    const allRepoints = readyPlans.flatMap((gp) => gp.repoints);
    if (allRepoints.length > 0) {
        let repointTx = client.transaction();
        for (const repoint of allRepoints) {
            repointTx = repointTx.patch(repoint.docId, (p) =>
                p.set({ producto: { _type: 'reference', _ref: repoint.toProductId } })
            );
        }
        await repointTx.commit();
    }

    // 3. Verificar cero referencias entrantes en una consulta y borrar productos absorbidos
    const allAbsorbedIds = readyPlans.flatMap((gp) => gp.absorbedIds);
    await verifyZeroReferences(client, allAbsorbedIds, 'productos absorbidos');
    if (allAbsorbedIds.length > 0) {
        let deleteProdTx = client.transaction();
        for (const absorbedId of allAbsorbedIds) {
            deleteProdTx = deleteProdTx.delete(absorbedId);
        }
        await deleteProdTx.commit();
    }

    // 4. Verificar cero referencias y eliminar subcategorías obsoletas activas
    const activeObsoleteSubIds = plan.obsoleteSubcategoryIds.filter((subId) =>
        existingSubIds.has(subId)
    );
    await verifyZeroReferences(client, activeObsoleteSubIds, 'subcategorías obsoletas');
    if (activeObsoleteSubIds.length > 0) {
        let deleteSubTx = client.transaction();
        for (const subId of activeObsoleteSubIds) {
            deleteSubTx = deleteSubTx.delete(subId);
        }
        await deleteSubTx.commit();
    }
}

async function main() {
    const { execute, dataset, manifestPath, writeRedirectsPath } = parseCliArgs(process.argv.slice(2));
    const env = loadEnv();
    const projectId = env.NUXT_PUBLIC_SANITY_PROJECT_ID || env.SANITY_PROJECT_ID;
    const token = env.SANITY_WRITE_TOKEN;

    if (!projectId || !token) {
        console.error('Faltan credenciales: define NUXT_PUBLIC_SANITY_PROJECT_ID y SANITY_WRITE_TOKEN en .env.local');
        process.exit(1);
    }

    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    validateManifest(manifest);

    const allSourceIds = manifest.groups.flatMap((g) => g.variants.map((v) => v.sourceProductId));
    const allDraftIds = allSourceIds.map((id) => `drafts.${id}`);
    const obsoleteSubIds = manifest.obsoleteSubcategoryIds ?? [];

    const client = createClient({
        projectId,
        dataset,
        apiVersion: '2024-01-01',
        token,
        useCdn: false,
    });

    const [products, incomingRefs, drafts, existingSubs] = await Promise.all([
        client.fetch(
            `*[_type == "producto" && _id in $ids]{
                _id, _rev, nombre, slug, descripcion, palabrasClave,
                precio, stock, sku, activo, imagenPrincipal, variantes
            }`,
            { ids: allSourceIds }
        ),
        client.fetch(
            `*[_type in ["comentario", "calificacion"] && producto._ref in $ids]{
                _id, _type, "productoId": producto._ref
            }`,
            { ids: allSourceIds }
        ),
        client.fetch(`*[_id in $draftIds]{ _id }`, { draftIds: allDraftIds }),
        obsoleteSubIds.length > 0
            ? client.fetch(`*[_type == "subcategoria" && _id in $subIds]{ _id, nombre }`, {
                  subIds: obsoleteSubIds,
              })
            : Promise.resolve([]),
    ]);

    const docsById = new Map(products.map((doc) => [doc._id, doc]));
    const draftIds = drafts.map((d) => d._id);
    const existingSubIds = new Set(existingSubs.map((s) => s._id));

    const plan = planConsolidation(manifest, docsById, incomingRefs, draftIds);
    printPlanReport(plan, dataset, execute, existingSubIds);

    if (writeRedirectsPath) {
        writeFileSync(writeRedirectsPath, `${JSON.stringify(plan.redirects, null, 2)}\n`, 'utf8');
        console.log(`\nMapa de redirecciones escrito en: ${writeRedirectsPath}`);
    }

    if (!execute) {
        console.log('\nModo --dry-run finalizado: no se escribió ningún cambio en Sanity.\n');
        return;
    }

    if (!plan.summary.canExecute) {
        console.error('\nNo se puede ejecutar la migración: resuelve documentos faltantes, drafts o discrepancias de stock.\n');
        process.exit(1);
    }

    console.log('\nAplicando mutaciones en Sanity...');
    await applyPlanMutations(client, plan, existingSubIds);
    console.log('Migración ejecutada correctamente.\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    try {
        await main();
    } catch (err) {
        console.error('Error fatal en consolidación de variantes:', err);
        process.exit(1);
    }
}
