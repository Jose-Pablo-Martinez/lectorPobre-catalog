#!/usr/bin/env node
/**
 * @file scripts/seed-staging.mjs
 * @description Seed script that populates the Sanity `staging` dataset with
 * representative test data for local development and integration testing.
 *
 * What it creates (in order, respecting references):
 *  1. Configuración Global (singleton)
 *  2. Categorías  (3)
 *  3. Productos   (10 — 6 simples + 4 con variantes: 2D, 3D, plano uniforme y multi-variante agotado)
 *  4. Comentarios (5 — diferentes estados para moderación, incluyendo producto con variantes)
 *  5. Calificaciones (5 — triggers ratingSum/ratingCount patch on products)
 *
 * What it does NOT create:
 *  - Images (imagenPrincipal / imagenes): binary assets must be uploaded
 *    manually through Sanity Studio or via the Sanity Media API.
 *    All products will appear in Studio without a cover image until uploaded.
 *
 * Prerequisites:
 *  - .env.local must have SANITY_WRITE_TOKEN and NUXT_PUBLIC_SANITY_PROJECT_ID
 *  - The staging dataset must already exist:
 *      cd sanity && pnpm exec sanity dataset create staging
 *  - Run from the repository ROOT (not from sanity/):
 *      node scripts/seed-staging.mjs
 *
 * Idempotency:
 *  The script uses fixed _id values prefixed with "seed-" so running it twice
 *  will PATCH (update) existing documents instead of creating duplicates.
 *  To reset, delete all "seed-*" documents from Studio and re-run.
 *
 * @satisfies RF-01, RF-02, RF-03, RF-04, RF-06, RF-07, RF-14, RF-15, RF-16, RF-17, RF-19, RF-21, RF-22, RF-23
 */

import { createClient } from '@sanity/client';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT      = resolve(__dirname, '..');

// ── ANSI helpers (no external deps) ──────────────────────────────────────────
const c = {
    reset:  '\x1b[0m',
    bold:   '\x1b[1m',
    green:  '\x1b[32m',
    yellow: '\x1b[33m',
    cyan:   '\x1b[36m',
    red:    '\x1b[31m',
    dim:    '\x1b[2m',
};
const ok    = (msg) => console.log(`${c.green}✔${c.reset} ${msg}`);
const warn  = (msg) => console.log(`${c.yellow}⚠${c.reset}  ${msg}`);
const info  = (msg) => console.log(`${c.cyan}ℹ${c.reset}  ${msg}`);
const err   = (msg) => console.log(`${c.red}✗${c.reset} ${msg}`);
const head  = (msg) => console.log(`\n${c.bold}${c.cyan}▸ ${msg}${c.reset}`);

// ── Load .env.local manually (no dotenv dependency needed) ───────────────────
const ENV_FILE = resolve(ROOT, '.env.local');
if (!existsSync(ENV_FILE)) {
    err('.env.local not found. Run: pnpm run setup');
    process.exit(1);
}

const envVars = Object.fromEntries(
    readFileSync(ENV_FILE, 'utf8')
        .split('\n')
        .filter(l => /^[A-Z_]+=.+/.test(l))
        .map(l => {
            const [key, ...rest] = l.split('=');
            const rawVal = rest.join('=').trim();
            const cleanVal = rawVal.replace(/^["']|["']$/g, '');
            return [key.trim(), cleanVal];
        })
);

const PROJECT_ID = envVars['NUXT_PUBLIC_SANITY_PROJECT_ID'] ?? 'rbrk7xv9';
const TOKEN      = envVars['SANITY_WRITE_TOKEN'];
const DATASET    = 'staging';

if (!TOKEN) {
    err('SANITY_WRITE_TOKEN is not set in .env.local');
    err('Get it from: https://sanity.io/manage → your project → API → Tokens → Add API token (Editor)');
    process.exit(1);
}

// ── Sanity client ─────────────────────────────────────────────────────────────
const client = createClient({
    projectId: PROJECT_ID,
    dataset:   DATASET,
    token:     TOKEN,
    apiVersion: '2024-01-01',
    useCdn:    false, // always write to the live API
});

console.log(`\n${c.bold}LectorPobre — Seed Script${c.reset}`);
console.log('─'.repeat(40));
info(`Project:  ${PROJECT_ID}`);
info(`Dataset:  ${DATASET}`);
console.log('─'.repeat(40));

// ── Helper: createOrReplace uses fixed _id for idempotency ───────────────────
/**
 * Creates or replaces a document using its fixed seed _id.
 * Safe to run multiple times — existing documents are updated, not duplicated.
 * @param {object} doc - Sanity document object with _id and _type.
 * @returns {Promise<object>} The created/replaced document.
 */
async function upsert(doc) {
    return client.createOrReplace(doc);
}

// ── Helper: patch product rating counters ─────────────────────────────────────
/**
 * Atomically increments ratingSum and ratingCount on a product using patch.inc.
 * This mirrors what the Go /api/calificar handler does in production.
 * @param {string} productId - The product document _id.
 * @param {number} valor - Rating value (1–5).
 */
async function patchRatingAggregate(productId, stats) {
    await client
        .patch(productId)
        .setIfMissing({
            ratingSum: 0,
            ratingCount: 0,
            rating1Count: 0,
            rating2Count: 0,
            rating3Count: 0,
            rating4Count: 0,
            rating5Count: 0,
        })
        .inc(stats)
        .commit();
}

// ════════════════════════════════════════════════════════════════════════════════
// 1. CONFIGURACIÓN GLOBAL (singleton)
// ════════════════════════════════════════════════════════════════════════════════

head('1. Configuración Global');

await upsert({
    _id:   'global-config',           // fixed ID used by sanity.config.ts singleton
    _type: 'configuracionGlobal',
    nombreSitio:       'LectorPobre',
    numeroWhatsApp:    process.env.STORE_WHATSAPP_NUMBER || '5219990000000',
    mensajeWhatsApp:   'Hola, me interesa el producto {{nombre}}',
    urlInstagram:      'https://instagram.com/lectorpobre',
    urlFacebook:       'https://facebook.com/lectorpobre',
    urlTikTok:         'https://tiktok.com/@lectorpobre',

    // RF-15: palette selection — 'identidad' | 'cenote' | 'luchaLibre' | 'nocheFiesta' | 'meridaPastel' | 'custom'
    paletaActiva:      'identidad',
    // paletaCustom* fields are only used when paletaActiva === 'custom'.
    // They are left undefined here so the Studio shows the predefined palette by default.
    // To test the custom palette, set paletaActiva to 'custom' and fill these in:
    // paletaCustomPrimario:    '#e4007c',
    // paletaCustomSecundario:  '#0091d5',
    // paletaCustomAcento:      '#ffd000',
    // paletaCustomFondo:       '#edf8f1',
    // paletaCustomTexto:       '#18181b',

    // RF-16: visual variant and decorative pattern
    varianteVisual:          'moderno',
    patronDecorativoActivo:  false,    // set to true and add patronDecorativo image in Studio to test overlay
    // patronDecorativo: omitted — binary image assets must be uploaded via Sanity Studio.

    umbralStockBajo:   5,             // RF-03, RF-14: show "pocas unidades" alert
    productosPorPagina: 24,           // RF-19: catalog page size

    // RF-23: global search synonyms
    sinonimos: [
        {
            _key: 'seed-sin-1',
            _type: 'grupoSinonimos',
            terminos: ['llavero', 'keychain', 'yavero']
        },
        {
            _key: 'seed-sin-2',
            _type: 'grupoSinonimos',
            terminos: ['pin', 'broche', 'prendedor', 'badge']
        },
        {
            _key: 'seed-sin-3',
            _type: 'grupoSinonimos',
            terminos: ['sticker', 'calcomanía', 'pegatina', 'pegostle']
        }
    ],
});
ok('Configuración Global creada (singleton id: global-config)');

// ════════════════════════════════════════════════════════════════════════════════
// 2. CATEGORÍAS
// ════════════════════════════════════════════════════════════════════════════════

head('2. Categorías');

const categorias = [
    {
        _id:         'seed-cat-llaveros',
        _type:       'categoria',
        nombre:      'Llaveros',
        slug:        { _type: 'slug', current: 'llaveros' },
        descripcion: 'Llaveros artesanales y de colección de diversas temáticas.',
        orden:       1,
    },
    {
        _id:         'seed-cat-pins',
        _type:       'categoria',
        nombre:      'Pins',
        slug:        { _type: 'slug', current: 'pins' },
        descripcion: 'Pins esmaltados de personajes, series y cultura pop.',
        orden:       2,
    },
    {
        _id:         'seed-cat-stickers',
        _type:       'categoria',
        nombre:      'Stickers',
        slug:        { _type: 'slug', current: 'stickers' },
        descripcion: 'Stickers de vinilo resistentes al agua con diseños únicos.',
        orden:       3,
    },
];

await Promise.all(categorias.map((cat) => upsert(cat)));
for (const cat of categorias) {
    ok(`Categoría: ${cat.nombre}`);
}

// ════════════════════════════════════════════════════════════════════════════════
// 3. PRODUCTOS (2 por categoría)
// ════════════════════════════════════════════════════════════════════════════════

head('3. Productos');

const productos = [
    // ── Llaveros ──
    {
        _id:         'seed-prod-llavero-gato',
        _type:       'producto',
        nombre:      'Llavero Gato Kawaii',
        slug:        { _type: 'slug', current: 'llavero-gato-kawaii' },
        descripcion: 'Llavero de resina con diseño de gato kawaii en colores pastel. Hecho a mano, piezas únicas.',
        categoria:   { _type: 'reference', _ref: 'seed-cat-llaveros' },
        stock:       12,
        precio:      85,
        activo:      true,
        palabrasClave: ['gato', 'kawaii', 'resina', 'pastel', 'michi', 'hecho a mano'],
        ratingSum:   0,
        ratingCount: 0,
        rating1Count: 0,
        rating2Count: 0,
        rating3Count: 0,
        rating4Count: 0,
        rating5Count: 0,
    },
    {
        _id:         'seed-prod-llavero-studio-ghibli',
        _type:       'producto',
        nombre:      'Llavero Totoro',
        slug:        { _type: 'slug', current: 'llavero-totoro' },
        descripcion: 'Llavero metálico esmaltado con diseño de Totoro del Studio Ghibli. Incluye argolla de acero.',
        categoria:   { _type: 'reference', _ref: 'seed-cat-llaveros' },
        stock:       3,              // ← por debajo del umbral (5) → "pocas unidades" RF-14
        precio:      120,
        activo:      true,
        palabrasClave: ['totoro', 'ghibli', 'anime', 'metal', 'pelicula', 'bosque'],
        ratingSum:   0,
        ratingCount: 0,
        rating1Count: 0,
        rating2Count: 0,
        rating3Count: 0,
        rating4Count: 0,
        rating5Count: 0,
    },
    // ── Pins ──
    {
        _id:         'seed-prod-pin-dragon-ball',
        _type:       'producto',
        nombre:      'Pin Goku Ultra Instinto',
        slug:        { _type: 'slug', current: 'pin-goku-ultra-instinto' },
        descripcion: 'Pin esmaltado duro de 38mm con diseño de Goku en modo Ultra Instinto. Acabado brillante.',
        categoria:   { _type: 'reference', _ref: 'seed-cat-pins' },
        stock:       28,
        precio:      65,
        activo:      true,
        palabrasClave: ['goku', 'dragon ball', 'anime', 'manga', 'ultra instinto', 'saiyajin'],
        ratingSum:   0,
        ratingCount: 0,
        rating1Count: 0,
        rating2Count: 0,
        rating3Count: 0,
        rating4Count: 0,
        rating5Count: 0,
    },
    {
        _id:         'seed-prod-pin-mushroom',
        _type:       'producto',
        nombre:      'Pin Mushroom Retro',
        slug:        { _type: 'slug', current: 'pin-mushroom-retro' },
        descripcion: 'Pin esmaltado suave con diseño de hongo estilo pixel art de 8 bits. Mariposa de seguridad incluida.',
        categoria:   { _type: 'reference', _ref: 'seed-cat-pins' },
        stock:       0,              // ← sin stock → botón de contacto deshabilitado RF-03
        precio:      55,
        activo:      true,
        palabrasClave: ['hongo', 'mushroom', 'retro', 'pixel art', '8 bits', 'arcade'],
        ratingSum:   0,
        ratingCount: 0,
        rating1Count: 0,
        rating2Count: 0,
        rating3Count: 0,
        rating4Count: 0,
        rating5Count: 0,
    },
    // ── Stickers ──
    {
        _id:         'seed-prod-sticker-pack-anime',
        _type:       'producto',
        nombre:      'Sticker Pack Anime Mix',
        slug:        { _type: 'slug', current: 'sticker-pack-anime-mix' },
        descripcion: 'Pack de 10 stickers de vinilo con diseños de anime variados. Resistentes al agua y al sol.',
        categoria:   { _type: 'reference', _ref: 'seed-cat-stickers' },
        stock:       45,
        precio:      40,
        activo:      true,
        palabrasClave: ['anime', 'mix', 'vinilo', 'impermeable', 'otaku', 'pack'],
        ratingSum:   0,
        ratingCount: 0,
        rating1Count: 0,
        rating2Count: 0,
        rating3Count: 0,
        rating4Count: 0,
        rating5Count: 0,
    },
    {
        _id:         'seed-prod-sticker-bookish',
        _type:       'producto',
        nombre:      'Sticker "Read More Books"',
        slug:        { _type: 'slug', current: 'sticker-read-more-books' },
        descripcion: 'Sticker individual de vinilo mate con tipografía vintage. Perfecto para laptops y libretas.',
        categoria:   { _type: 'reference', _ref: 'seed-cat-stickers' },
        stock:       60,
        precio:      25,
        activo:      false,          // ← inactivo → no aparece en el catálogo público RF-13
        palabrasClave: ['libros', 'lectura', 'bookish', 'vintage', 'literatura'],
        ratingSum:   0,
        ratingCount: 0,
        rating1Count: 0,
        rating2Count: 0,
        rating3Count: 0,
        rating4Count: 0,
        rating5Count: 0,
    },
    // ── Producto con variantes 2D (v1.9.0) ──
    {
        _id:         'seed-prod-sticker-psycho-clown',
        _type:       'producto',
        nombre:      'Sticker de Psycho Clown',
        slug:        { _type: 'slug', current: 'sticker-de-psycho-clown' },
        descripcion: 'Sticker de vinilo resistente disponible en tamaño pequeño y grande (8x4 cm), con acabado clásico o holográfico con efecto de estrellas. Diseño de "Psycho Clown", el "Totalmente Payaso" y estandarte de la Potencia Mundial de la Lucha Libre.',
        categoria:   { _type: 'reference', _ref: 'seed-cat-stickers' },
        activo:      true,
        palabrasClave: ['psycho clown', 'lucha libre', 'mascara', 'sticker', 'holografico', 'clasico'],
        variantes: [
            {
                _key: 'pequeno-clasico',
                _type: 'productoVariante',
                sku: 'STK-PSY-P',
                nombre: 'Pequeño · Clásico',
                atributos: [
                    { _key: 'attr-1', _type: 'varianteAtributo', nombre: 'Tamaño', valor: 'Pequeño' },
                    { _key: 'attr-2', _type: 'varianteAtributo', nombre: 'Acabado', valor: 'Clásico' },
                ],
                precio: 4,
                stock: 0,
                activo: true,
            },
            {
                _key: 'pequeno-holografico',
                _type: 'productoVariante',
                sku: 'STK-PSY-PH',
                nombre: 'Pequeño · Holográfico',
                atributos: [
                    { _key: 'attr-1', _type: 'varianteAtributo', nombre: 'Tamaño', valor: 'Pequeño' },
                    { _key: 'attr-2', _type: 'varianteAtributo', nombre: 'Acabado', valor: 'Holográfico' },
                ],
                precio: 5,
                stock: 8,
                activo: true,
            },
            {
                _key: 'grande-clasico',
                _type: 'productoVariante',
                sku: 'STK-PSY-G',
                nombre: 'Grande · Clásico',
                atributos: [
                    { _key: 'attr-1', _type: 'varianteAtributo', nombre: 'Tamaño', valor: 'Grande' },
                    { _key: 'attr-2', _type: 'varianteAtributo', nombre: 'Acabado', valor: 'Clásico' },
                ],
                precio: 10,
                stock: 4,
                activo: true,
            },
            {
                _key: 'grande-holografico',
                _type: 'productoVariante',
                sku: 'STK-PSY-GH',
                nombre: 'Grande · Holográfico',
                atributos: [
                    { _key: 'attr-1', _type: 'varianteAtributo', nombre: 'Tamaño', valor: 'Grande' },
                    { _key: 'attr-2', _type: 'varianteAtributo', nombre: 'Acabado', valor: 'Holográfico' },
                ],
                precio: 15,
                stock: 6,
                activo: true,
            },
        ],
        ratingSum:   0,
        ratingCount: 0,
        rating1Count: 0,
        rating2Count: 0,
        rating3Count: 0,
        rating4Count: 0,
        rating5Count: 0,
    },
    // ── Producto con variantes 3D (Color × Tamaño × Acabado, 8 opciones) ──
    {
        _id:         'seed-prod-sticker-shanghai-kid',
        _type:       'producto',
        nombre:      'Sticker de Shanghai Kid',
        slug:        { _type: 'slug', current: 'sticker-de-shanghai-kid' },
        descripcion: 'Sticker de vinilo resistente disponible en tamaño pequeño y grande (8x4 cm), con acabado clásico o holográfico. Diseño de "Shanghai Kid" en máscara blanca o roja.',
        categoria:   { _type: 'reference', _ref: 'seed-cat-stickers' },
        activo:      true,
        palabrasClave: ['shanghai kid', 'blanco', 'rojo', 'lucha libre', 'local', 'yucatan', 'sticker'],
        variantes: [
            { color: 'Blanco', colorKey: 'blanco', code: 'B', tam: 'Pequeño', tamKey: 'pequeno', acab: 'Clásico', acabKey: 'clasico', skuSuffix: 'P', precio: 4, stock: 7 },
            { color: 'Blanco', colorKey: 'blanco', code: 'B', tam: 'Pequeño', tamKey: 'pequeno', acab: 'Holográfico', acabKey: 'holografico', skuSuffix: 'PH', precio: 5, stock: 7 },
            { color: 'Blanco', colorKey: 'blanco', code: 'B', tam: 'Grande', tamKey: 'grande', acab: 'Clásico', acabKey: 'clasico', skuSuffix: 'G', precio: 10, stock: 3 },
            { color: 'Blanco', colorKey: 'blanco', code: 'B', tam: 'Grande', tamKey: 'grande', acab: 'Holográfico', acabKey: 'holografico', skuSuffix: 'GH', precio: 15, stock: 3 },
            { color: 'Rojo', colorKey: 'rojo', code: 'R', tam: 'Pequeño', tamKey: 'pequeno', acab: 'Clásico', acabKey: 'clasico', skuSuffix: 'P', precio: 4, stock: 7 },
            { color: 'Rojo', colorKey: 'rojo', code: 'R', tam: 'Pequeño', tamKey: 'pequeno', acab: 'Holográfico', acabKey: 'holografico', skuSuffix: 'PH', precio: 5, stock: 7 },
            { color: 'Rojo', colorKey: 'rojo', code: 'R', tam: 'Grande', tamKey: 'grande', acab: 'Clásico', acabKey: 'clasico', skuSuffix: 'G', precio: 10, stock: 3 },
            { color: 'Rojo', colorKey: 'rojo', code: 'R', tam: 'Grande', tamKey: 'grande', acab: 'Holográfico', acabKey: 'holografico', skuSuffix: 'GH', precio: 15, stock: 3 },
        ].map((item) => ({
            _key: `${item.colorKey}-${item.tamKey}-${item.acabKey}`,
            _type: 'productoVariante',
            sku: `STK-SHK-${item.code}${item.skuSuffix}`,
            nombre: `${item.color} · ${item.tam} · ${item.acab}`,
            atributos: [
                { _key: 'attr-0', _type: 'varianteAtributo', nombre: 'Color', valor: item.color },
                { _key: 'attr-1', _type: 'varianteAtributo', nombre: 'Tamaño', valor: item.tam },
                { _key: 'attr-2', _type: 'varianteAtributo', nombre: 'Acabado', valor: item.acab },
            ],
            precio: item.precio,
            stock: item.stock,
            activo: true,
        })),
        ratingSum:   0,
        ratingCount: 0,
        rating1Count: 0,
        rating2Count: 0,
        rating3Count: 0,
        rating4Count: 0,
        rating5Count: 0,
    },
    // ── Fallback plano sin atributos[] y precio uniforme ($90 sin "Desde") ──
    {
        _id:         'seed-prod-llavero-edicion-especial',
        _type:       'producto',
        nombre:      'Llavero Colección Lucha',
        slug:        { _type: 'slug', current: 'llavero-coleccion-lucha' },
        descripcion: 'Llavero acrílico doble vista con argolla a elegir (sin atributos multidimensionales).',
        categoria:   { _type: 'reference', _ref: 'seed-cat-llaveros' },
        activo:      true,
        palabrasClave: ['llavero', 'lucha libre', 'acrilico', 'coleccion', 'argolla'],
        variantes: [
            { _key: 'argolla-clasica', _type: 'productoVariante', sku: 'LLV-COL-CL', nombre: 'Argolla Clásica', precio: 90, stock: 4, activo: true },
            { _key: 'argolla-estrella', _type: 'productoVariante', sku: 'LLV-COL-ES', nombre: 'Argolla Estrella', precio: 90, stock: 2, activo: true },
            { _key: 'argolla-corazon', _type: 'productoVariante', sku: 'LLV-COL-CR', nombre: 'Argolla Corazón', precio: 90, stock: 0, activo: true },
        ],
        ratingSum:   0,
        ratingCount: 0,
        rating1Count: 0,
        rating2Count: 0,
        rating3Count: 0,
        rating4Count: 0,
        rating5Count: 0,
    },
    // ── Multi-variante totalmente agotado (escenario 4) ──
    {
        _id:         'seed-prod-pin-edicion-agotada',
        _type:       'producto',
        nombre:      'Pin Edición Agotada',
        slug:        { _type: 'slug', current: 'pin-edicion-agotada' },
        descripcion: 'Pin metálico de colección con variantes actualmente agotadas para probar estado sin stock.',
        categoria:   { _type: 'reference', _ref: 'seed-cat-pins' },
        activo:      true,
        palabrasClave: ['pin', 'agotado', 'metalico', 'coleccion'],
        variantes: [
            {
                _key: 'acabado-mate',
                _type: 'productoVariante',
                sku: 'PIN-AGO-MT',
                nombre: 'Acabado Mate',
                atributos: [{ _key: 'attr-0', _type: 'varianteAtributo', nombre: 'Acabado', valor: 'Mate' }],
                precio: 75,
                stock: 0,
                activo: true,
            },
            {
                _key: 'acabado-brillante',
                _type: 'productoVariante',
                sku: 'PIN-AGO-BR',
                nombre: 'Acabado Brillante',
                atributos: [{ _key: 'attr-0', _type: 'varianteAtributo', nombre: 'Acabado', valor: 'Brillante' }],
                precio: 85,
                stock: 0,
                activo: true,
            },
        ],
        ratingSum:   0,
        ratingCount: 0,
        rating1Count: 0,
        rating2Count: 0,
        rating3Count: 0,
        rating4Count: 0,
        rating5Count: 0,
    },
];

await Promise.all(productos.map((prod) => upsert(prod)));
for (const prod of productos) {
    const totalStock = Array.isArray(prod.variantes)
        ? prod.variantes.reduce((acc, v) => acc + (v.stock ?? 0), 0)
        : (prod.stock ?? 0);
    let stockTag = `${c.green}stock ok${c.reset}`;
    if (totalStock === 0) {
        stockTag = `${c.red}sin stock${c.reset}`;
    } else if (totalStock <= 5) {
        stockTag = `${c.yellow}pocas unidades${c.reset}`;
    }
    const variantesTag = Array.isArray(prod.variantes)
        ? ` ${c.cyan}[${prod.variantes.length} variantes]${c.reset}`
        : '';
    const activoTag = prod.activo ? '' : ` ${c.dim}[inactivo]${c.reset}`;
    ok(`Producto: ${prod.nombre} — ${stockTag}${variantesTag}${activoTag}`);
}

// ════════════════════════════════════════════════════════════════════════════════
// 4. COMENTARIOS (distintos estados para probar el workflow de moderación)
// ════════════════════════════════════════════════════════════════════════════════

head('4. Comentarios');

const comentarios = [
    {
        _id:           'seed-comment-1',
        _type:         'comentario',
        texto:         '¡Me encantó el llavero! Llegó perfectamente empaquetado y el diseño es precioso. Definitivamente compraré más.',
        producto:      { _type: 'reference', _ref: 'seed-prod-llavero-gato' },
        fechaCreacion: new Date('2026-09-01T10:00:00Z').toISOString(),
        estado:        'aprobado',   // ← visible en catálogo público
    },
    {
        _id:           'seed-comment-2',
        _type:         'comentario',
        texto:         'El pin llegó con un pequeño raspón en el esmalte. Igual se ve bonito pero esperaba mejor calidad.',
        producto:      { _type: 'reference', _ref: 'seed-prod-pin-dragon-ball' },
        fechaCreacion: new Date('2026-09-05T14:30:00Z').toISOString(),
        estado:        'aprobado',
    },
    {
        _id:           'seed-comment-3',
        _type:         'comentario',
        texto:         '¿Tienen el llavero de Totoro en más colores? Me gustaría uno en azul.',
        producto:      { _type: 'reference', _ref: 'seed-prod-llavero-studio-ghibli' },
        fechaCreacion: new Date('2026-09-10T09:15:00Z').toISOString(),
        estado:        'pendiente',  // ← esperando moderación del admin
    },
    {
        _id:           'seed-comment-4',
        _type:         'comentario',
        texto:         'Spam message - buy cheap products at...',
        producto:      { _type: 'reference', _ref: 'seed-prod-sticker-pack-anime' },
        fechaCreacion: new Date('2026-09-12T18:00:00Z').toISOString(),
        estado:        'rechazado',  // ← rechazado por spam, nunca visible
    },
    {
        _id:           'seed-comment-5',
        _type:         'comentario',
        texto:         'El acabado holográfico grande brilla increíble en mi laptop.',
        producto:      { _type: 'reference', _ref: 'seed-prod-sticker-psycho-clown' },
        fechaCreacion: new Date('2026-10-01T12:00:00Z').toISOString(),
        estado:        'aprobado',
    },
];

await Promise.all(comentarios.map((com) => upsert(com)));
for (const com of comentarios) {
    let estadoTag = `${c.red}rechazado${c.reset}`;
    if (com.estado === 'aprobado') {
        estadoTag = `${c.green}aprobado${c.reset}`;
    } else if (com.estado === 'pendiente') {
        estadoTag = `${c.yellow}pendiente${c.reset}`;
    }
    ok(`Comentario en "${com.producto._ref.replace('seed-prod-', '')}" — ${estadoTag}`);
}

// ════════════════════════════════════════════════════════════════════════════════
// 5. CALIFICACIONES + patch en producto (replica comportamiento del handler Go)
// ════════════════════════════════════════════════════════════════════════════════

head('5. Calificaciones');

const calificaciones = [
    { _id: 'seed-rating-1', producto: 'seed-prod-llavero-gato',         valor: 5 },
    { _id: 'seed-rating-2', producto: 'seed-prod-llavero-gato',         valor: 4 },
    { _id: 'seed-rating-3', producto: 'seed-prod-pin-dragon-ball',      valor: 3 },
    { _id: 'seed-rating-4', producto: 'seed-prod-sticker-pack-anime',   valor: 5 },
    { _id: 'seed-rating-5', producto: 'seed-prod-sticker-psycho-clown', valor: 5 },
];

const ratingUpserts = calificaciones.map((cal) =>
    upsert({
        _id:           cal._id,
        _type:         'calificacion',
        valor:         cal.valor,
        producto:      { _type: 'reference', _ref: cal.producto },
        fechaCreacion: new Date().toISOString(),
    })
);
await Promise.all(ratingUpserts);

const ratingAggregates = new Map();
for (const cal of calificaciones) {
    const current = ratingAggregates.get(cal.producto) ?? { ratingSum: 0, ratingCount: 0 };
    current.ratingSum += cal.valor;
    current.ratingCount += 1;
    const starKey = `rating${cal.valor}Count`;
    current[starKey] = (current[starKey] ?? 0) + 1;
    ratingAggregates.set(cal.producto, current);
}

await Promise.all(
    Array.from(ratingAggregates.entries(), ([productId, stats]) =>
        patchRatingAggregate(productId, stats)
    )
);

for (const cal of calificaciones) {
    ok(`Calificación ${cal.valor}★ en "${cal.producto.replace('seed-prod-', '')}" (+ patch en producto)`);
}

// ════════════════════════════════════════════════════════════════════════════════
// Resumen final
// ════════════════════════════════════════════════════════════════════════════════

console.log(`\n${c.bold}${c.green}Seed completado exitosamente.${c.reset}`);
console.log('─'.repeat(40));
info('Studio: http://localhost:3333');
info('Verifica los documentos en el Studio antes de iniciar el desarrollo.');
warn('Las imágenes de los productos deben subirse manualmente desde el Studio.');
warn('Para resetear: elimina documentos "seed-*" en Studio y vuelve a correr este script.');
console.log();
