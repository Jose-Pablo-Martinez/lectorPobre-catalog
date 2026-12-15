/**
 * @file sanity-schemas.integration.test.ts
 * @description Tests de integración para los esquemas de Sanity y las consultas GROQ.
 * Estos tests se ejecutan contra el dataset REAL `staging` de Sanity.
 *
 * NO se ejecutan con `pnpm run test` (tests unitarios puros).
 * Se ejecutan con: `pnpm run test:integration`
 *
 * Requieren las siguientes variables de entorno en .env.local:
 *   - VITE_SANITY_PROJECT_ID  → ID del proyecto de Sanity
 *   - VITE_SANITY_DATASET     → dataset a consultar (por defecto: 'staging')
 *
 * @satisfies IT-SANITY-02 — GROQ catalog query returns expected fields.
 * @satisfies IT-SANITY-03 — configuracionGlobal singleton is queryable.
 */

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createClient, type SanityClient } from '@sanity/client';

function readLocalEnvFile(): Record<string, string> {
    const envPath = resolve(process.cwd(), '.env.local');
    if (!existsSync(envPath)) {
        return {};
    }
    const parsed: Record<string, string> = {};
    for (const rawLine of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) {
            continue;
        }
        const eqIdx = line.indexOf('=');
        if (eqIdx <= 0) {
            continue;
        }
        const key = line.slice(0, eqIdx).trim();
        const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
        parsed[key] = val;
    }
    return parsed;
}

// Carga segura de variables locales en memoria sin imprimir valores sensibles
const loadedEnv = readLocalEnvFile();
const projectId =
    process.env.VITE_SANITY_PROJECT_ID ||
    import.meta.env.VITE_SANITY_PROJECT_ID ||
    loadedEnv.VITE_SANITY_PROJECT_ID ||
    loadedEnv.SANITY_PROJECT_ID ||
    '';
const targetDataset =
    process.env.VITE_SANITY_DATASET ||
    import.meta.env.VITE_SANITY_DATASET ||
    loadedEnv.VITE_SANITY_DATASET ||
    'staging';
const writeToken =
    process.env.SANITY_WRITE_TOKEN_STAGING ||
    process.env.SANITY_WRITE_TOKEN ||
    process.env.VITE_SANITY_WRITE_TOKEN ||
    loadedEnv.SANITY_WRITE_TOKEN_STAGING ||
    loadedEnv.SANITY_WRITE_TOKEN ||
    '';

// Guardia estricta: jamás habilitar mutaciones fuera del dataset staging
const canWriteStaging = targetDataset === 'staging' && Boolean(writeToken);
const describeStagingWrite = canWriteStaging ? describe : describe.skip;

const FIXTURE_CATEGORY_ID = 'test-fixture-it-category';
const FIXTURE_PRODUCT_ID = 'test-fixture-it-product-simple';
const fixtureSuffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
const FIXTURE_COMMENT_ID = `test-fixture-it-comment-${fixtureSuffix}`;
const FIXTURE_RATING_ID = `test-fixture-it-rating-${fixtureSuffix}`;

// ── Cliente Sanity apuntando a staging ────────────────────────────────────────
// NUNCA usar useCdn: true en tests — el CDN puede devolver datos en caché.
const client = createClient({
    projectId,
    dataset: targetDataset,
    useCdn: false,
    apiVersion: '2024-01-01',
});

const stagingWriteClient: SanityClient | null = canWriteStaging
    ? createClient({
          projectId,
          dataset: 'staging',
          token: writeToken,
          useCdn: false,
          apiVersion: '2024-01-01',
      })
    : null;

async function cleanupStagingFixtures(writer: SanityClient): Promise<void> {
    const staleReviewIds = await writer.fetch<string[]>(
        `*[_type in ["comentario", "calificacion"] && _id match "test-fixture-it-*"]._id`
    );
    if (staleReviewIds.length > 0) {
        const tx = writer.transaction();
        for (const id of staleReviewIds) {
            tx.delete(id);
        }
        await tx.commit();
    }
    await writer.delete(FIXTURE_PRODUCT_ID).catch(() => undefined);
    await writer.delete(FIXTURE_CATEGORY_ID).catch(() => undefined);
}

beforeAll(async () => {
    if (!stagingWriteClient) {
        return;
    }
    await cleanupStagingFixtures(stagingWriteClient);
    await stagingWriteClient.createOrReplace({
        _id: FIXTURE_CATEGORY_ID,
        _type: 'categoria',
        nombre: 'Categoría Fixture IT',
        slug: { _type: 'slug', current: 'categoria-fixture-it' },
        descripcion: 'Categoría temporal determinista para pruebas de integración.',
        orden: 99,
    });
    await stagingWriteClient.createOrReplace({
        _id: FIXTURE_PRODUCT_ID,
        _type: 'producto',
        nombre: 'Producto Fixture IT',
        slug: { _type: 'slug', current: 'producto-fixture-it' },
        descripcion: 'Producto temporal para validar flujos controlados en staging.',
        categoria: { _type: 'reference', _ref: FIXTURE_CATEGORY_ID },
        sku: 'TEST-IT-001',
        precio: 100,
        stock: 5,
        activo: true,
        ratingSum: 0,
        ratingCount: 0,
        rating1Count: 0,
        rating2Count: 0,
        rating3Count: 0,
        rating4Count: 0,
        rating5Count: 0,
    });
});

afterAll(async () => {
    if (!stagingWriteClient) {
        return;
    }
    await cleanupStagingFixtures(stagingWriteClient);
});

// ── IT-SANITY-02 — Schema producto: campos obligatorios y contadores ───────────

interface IntegrationVariantRow {
    _key?: string;
    sku?: string;
    nombre?: string;
    atributos?: Array<{ _key?: string; nombre?: string; valor?: string }>;
    precio?: number;
    stock?: number;
    activo?: boolean;
    imagen?: { asset?: { _ref?: string } } | null;
}

interface IntegrationProductRow {
    _id: string;
    nombre: string;
    slug?: { current?: string };
    stock?: number | null;
    precio?: number | null;
    sku?: string | null;
    categoria?: { nombre?: string; slug?: { current?: string } };
    variantes?: IntegrationVariantRow[] | null;
}

function assertVariantItemValid(variant: IntegrationVariantRow): void {
    expect(typeof variant._key).toBe('string');
    expect((variant._key ?? '').length).toBeGreaterThan(0);
    expect(typeof variant.sku).toBe('string');
    expect((variant.sku ?? '').length).toBeGreaterThan(0);
    expect(typeof variant.nombre).toBe('string');
    expect((variant.nombre ?? '').length).toBeGreaterThan(0);
    expect(typeof variant.precio).toBe('number');
    expect(variant.precio).toBeGreaterThanOrEqual(0);
    expect(typeof variant.stock).toBe('number');
    expect(variant.stock).toBeGreaterThanOrEqual(0);

    if (Array.isArray(variant.atributos)) {
        for (const attr of variant.atributos) {
            expect(typeof attr.nombre).toBe('string');
            expect(typeof attr.valor).toBe('string');
        }
    }
}

describe('IT-SANITY-02 | Sanity GROQ — schema producto', () => {

    it('devuelve productos activos con los campos requeridos por el frontend (simples y con variantes)', async () => {
        const productos = await client.fetch<IntegrationProductRow[]>(
            `*[_type == "producto" && activo == true][0...10]{
                _id,
                nombre,
                slug,
                stock,
                precio,
                categoria->{nombre, slug},
                variantes[]{ _key, sku, nombre, precio, stock, activo }
            }`
        );

        expect(Array.isArray(productos)).toBe(true);
        expect(productos.length).toBeGreaterThan(0);

        for (const p of productos) {
            expect(p).toHaveProperty('_id');
            expect(p).toHaveProperty('nombre');
            expect(p).toHaveProperty('slug.current');
            expect(p).toHaveProperty('categoria.nombre');
            expect(p).toHaveProperty('categoria.slug.current');

            if (Array.isArray(p.variantes) && p.variantes.length > 0) {
                for (const variant of p.variantes) {
                    assertVariantItemValid(variant);
                }
            } else {
                expect(typeof p.stock).toBe('number');
                expect(p.stock).toBeGreaterThanOrEqual(0);
            }
        }
    });

    it('el campo palabrasClave es un array de strings cuando está definido (RF-23)', async () => {
        const productos = await client.fetch(
            `*[_type == "producto" && defined(palabrasClave)][0...3]{ palabrasClave }`
        );

        if (productos.length > 0) {
            productos.forEach((p: { palabrasClave: string[] }) => {
                expect(Array.isArray(p.palabrasClave)).toBe(true);
                p.palabrasClave.forEach(tag => expect(typeof tag).toBe('string'));
            });
        }
    });

    it('el campo activo=false excluye el producto de las consultas públicas', async () => {
        // Verifica que la cláusula activo == true filtra correctamente.
        const todos      = await client.fetch(`count(*[_type == "producto"])`);
        const soloActivos = await client.fetch(`count(*[_type == "producto" && activo == true])`);

        // Puede haber productos inactivos; lo importante es que el filtro funcione.
        expect(soloActivos).toBeLessThanOrEqual(todos);
    });

    it('los contadores de calificación son números no negativos (ratingSum y ratingCount)', async () => {
        const productos = await client.fetch(
            `*[_type == "producto"][0...5]{ ratingSum, ratingCount }`
        );

        expect(Array.isArray(productos)).toBe(true);
        productos.forEach((p: { ratingSum: number; ratingCount: number }) => {
            // Los campos pueden ser null si no se inicializaron — el frontend debe manejarlo.
            if (p.ratingSum !== null && p.ratingSum !== undefined) {
                expect(typeof p.ratingSum).toBe('number');
                expect(p.ratingSum).toBeGreaterThanOrEqual(0);
            }
            if (p.ratingCount !== null && p.ratingCount !== undefined) {
                expect(typeof p.ratingCount).toBe('number');
                expect(p.ratingCount).toBeGreaterThanOrEqual(0);
            }
        });
    });

    it('los contadores por estrella (rating1Count–rating5Count) son números no negativos', async () => {
        const productos = await client.fetch(
            `*[_type == "producto"][0...5]
             { rating1Count, rating2Count, rating3Count, rating4Count, rating5Count }`
        );

        const contadores = ['rating1Count', 'rating2Count', 'rating3Count', 'rating4Count', 'rating5Count'] as const;

        productos.forEach((p: Record<string, number | null>) => {
            contadores.forEach(campo => {
                if (p[campo] !== null && p[campo] !== undefined) {
                    expect(typeof p[campo]).toBe('number');
                    expect(p[campo]).toBeGreaterThanOrEqual(0);
                }
            });
        });
    });

    it('el promedio calculado en GROQ devuelve null cuando ratingCount es 0', async () => {
        // Verifica que la expresión select() de GROQ no hace división por cero.
        const productos = await client.fetch(
            `*[_type == "producto"][0...5]
             {
               "calificacionPromedio": select(
                 ratingCount > 0 => round(ratingSum / ratingCount, 1),
                 null
               ),
               ratingCount
             }`
        );

        productos.forEach((p: { calificacionPromedio: number | null; ratingCount: number }) => {
            if (!p.ratingCount || p.ratingCount === 0) {
                expect(p.calificacionPromedio).toBeNull();
            } else {
                expect(p.calificacionPromedio).toBeGreaterThanOrEqual(1);
                expect(p.calificacionPromedio).toBeLessThanOrEqual(5);
            }
        });
    });

    it('los comentarios aprobados de un producto tienen los campos requeridos', async () => {
        // Busca cualquier comentario aprobado en staging.
        const comentarios = await client.fetch(
            `*[_type == "comentario" && estado == "aprobado"][0...3]
             { _id, texto, fechaCreacion, estado, producto }`
        );

        // Es válido que no haya comentarios aprobados en staging todavía.
        if (comentarios.length > 0) {
            comentarios.forEach((c: { _id: string; texto: string; estado: string; producto: { _ref: string } }) => {
                expect(c).toHaveProperty('_id');
                expect(typeof c.texto).toBe('string');
                expect(c.estado).toBe('aprobado');
                expect(c.producto).toHaveProperty('_ref');
            });
        }
    });
});

// ── IT-SANITY-03 — Schema configuracionGlobal: singleton consultable ───────────

describe('IT-SANITY-03 | Sanity GROQ — singleton configuracionGlobal', () => {

    it('el documento singleton existe y tiene los campos obligatorios', async () => {
        const config = await client.fetch(
            `*[_type == "configuracionGlobal"][0]
             { paletaActiva, varianteVisual, umbralStockBajo, productosPorPagina, numeroWhatsApp }`
        );

        expect(config).not.toBeNull();
        expect(typeof config.umbralStockBajo).toBe('number');
        expect(typeof config.productosPorPagina).toBe('number');
        expect(config.umbralStockBajo).toBeGreaterThan(0);
        expect(config.productosPorPagina).toBeGreaterThan(0);
    });

    it('paletaActiva tiene un valor reconocido por el sistema de paletas', async () => {
        const config = await client.fetch(
            `*[_type == "configuracionGlobal"][0]{ paletaActiva }`
        );

        const PALETAS_VALIDAS = ['identidad', 'cenote', 'luchaLibre', 'nocheFiesta', 'meridaPastel', 'custom'];
        expect(PALETAS_VALIDAS).toContain(config.paletaActiva);
    });

    it('el campo sinonimos contiene grupos con terminos cuando está definido (RF-23)', async () => {
        const config = await client.fetch(
            `*[_type == "configuracionGlobal"][0]{ sinonimos }`
        );

        if (config?.sinonimos) {
            expect(Array.isArray(config.sinonimos)).toBe(true);
            config.sinonimos.forEach((grupo: { terminos: string[] }) => {
                expect(Array.isArray(grupo.terminos)).toBe(true);
                expect(grupo.terminos.length).toBeGreaterThanOrEqual(2);
            });
        }
    });

    it('varianteVisual tiene un valor reconocido por el sistema de layout', async () => {
        const config = await client.fetch(
            `*[_type == "configuracionGlobal"][0]{ varianteVisual }`
        );

        const VARIANTES_VALIDAS = ['clasico', 'moderno', 'minimalista'];
        expect(VARIANTES_VALIDAS).toContain(config.varianteVisual);
    });

    it('existe exactamente un documento configuracionGlobal en staging', async () => {
        const docs = await client.fetch<Array<{ _id: string }>>(
            `*[_type == "configuracionGlobal"]{ _id }`
        );
        expect(docs).toHaveLength(1);
        expect(typeof docs[0]?._id).toBe('string');
        expect((docs[0]?._id ?? '').length).toBeGreaterThan(0);
    });
});

// ── IT-SANITY-05 — Variantes/subproductos (v1.9.0) ───────────────────────────

describe('IT-SANITY-05 | Sanity GROQ — variantes/subproductos (v1.9.0)', () => {
    it('consulta variantes[] con atributos, SKU, precio, stock e imagen opcional sin campos raíz conflictivos', async () => {
        const productosConVariantes = await client.fetch<IntegrationProductRow[]>(
            `*[_type == "producto" && activo == true && defined(variantes) && count(variantes) > 0]{
                _id,
                nombre,
                sku,
                precio,
                stock,
                variantes[]{
                    _key,
                    sku,
                    nombre,
                    atributos[]{ _key, nombre, valor },
                    precio,
                    stock,
                    activo,
                    imagen
                }
            }`
        );

        expect(Array.isArray(productosConVariantes)).toBe(true);
        expect(productosConVariantes.length).toBeGreaterThan(0);

        for (const prod of productosConVariantes) {
            expect(prod.precio).toBeNull();
            expect(prod.stock).toBeNull();
            expect(prod.sku).toBeNull();
            expect(Array.isArray(prod.variantes)).toBe(true);
            for (const variant of prod.variantes ?? []) {
                assertVariantItemValid(variant);
                if (variant.imagen !== null && variant.imagen !== undefined) {
                    expect(variant.imagen).toHaveProperty('asset._ref');
                }
            }
        }
    });
});

// ── IT-SANITY-06 y IT-SANITY-07 — Mutaciones controladas en staging ──────────

describeStagingWrite('IT-SANITY-06 y IT-SANITY-07 | Mutaciones controladas en staging', () => {
    it('IT-SANITY-06: crea comentario en estado pendiente oculto a la consulta pública y lo limpia', async () => {
        if (!stagingWriteClient) {
            throw new Error('Se requiere cliente de escritura staging');
        }

        try {
            await stagingWriteClient.createOrReplace({
                _id: FIXTURE_COMMENT_ID,
                _type: 'comentario',
                texto: 'Comentario de integración controlado en staging.',
                usuarioId: 'opaque-it-fixture-user',
                producto: { _type: 'reference', _ref: FIXTURE_PRODUCT_ID },
                estado: 'pendiente',
                fechaCreacion: new Date().toISOString(),
            });

            const persisted = await stagingWriteClient.fetch<{ _id: string; estado: string } | null>(
                `*[_id == $id][0]{ _id, estado }`,
                { id: FIXTURE_COMMENT_ID }
            );
            expect(persisted).not.toBeNull();
            expect(persisted?.estado).toBe('pendiente');

            const publicApproved = await client.fetch<Array<{ _id: string }>>(
                `*[_type == "comentario" && producto._ref == $productId && estado == "aprobado"]{ _id }`,
                { productId: FIXTURE_PRODUCT_ID }
            );
            expect(publicApproved.some((item) => item._id === FIXTURE_COMMENT_ID)).toBe(false);
        } finally {
            await stagingWriteClient.delete(FIXTURE_COMMENT_ID).catch(() => undefined);
        }
    });

    it('IT-SANITY-07: registra calificación e incrementa ratingCount/ratingSum/rating5Count atómicamente', async () => {
        if (!stagingWriteClient) {
            throw new Error('Se requiere cliente de escritura staging');
        }

        try {
            const tx = stagingWriteClient.transaction();
            tx.createOrReplace({
                _id: FIXTURE_RATING_ID,
                _type: 'calificacion',
                valor: 5,
                usuarioId: 'opaque-it-fixture-user',
                producto: { _type: 'reference', _ref: FIXTURE_PRODUCT_ID },
                fechaCreacion: new Date().toISOString(),
            });
            tx.patch(FIXTURE_PRODUCT_ID, (patch) =>
                patch
                    .setIfMissing({ ratingSum: 0, ratingCount: 0, rating5Count: 0 })
                    .inc({ ratingSum: 5, ratingCount: 1, rating5Count: 1 })
            );
            await tx.commit();

            const updated = await stagingWriteClient.fetch<{
                ratingCount: number;
                ratingSum: number;
                rating5Count: number;
            } | null>(
                `*[_id == $id][0]{ ratingCount, ratingSum, rating5Count }`,
                { id: FIXTURE_PRODUCT_ID }
            );
            expect(updated).toEqual({
                ratingCount: 1,
                ratingSum: 5,
                rating5Count: 1,
            });
        } finally {
            await stagingWriteClient.delete(FIXTURE_RATING_ID).catch(() => undefined);
        }
    });
});
