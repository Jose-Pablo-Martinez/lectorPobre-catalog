# Plan de Implementación — Versión `1.9.0`: Productos con Variantes / Subproductos y Renovación UI/UX Mobile-First

> **Versión del plan:** 2.0 *(Especificación técnica detallada lista para ejecución)*  
> **Versión objetivo del catálogo:** `v1.9.0` *(Minor Pre-Panel — parte desde `v1.7.2` en `main`, prerrequisito directo para `v2.0.0` Panel de Control y `lectorpobre-pos`)*  
> **Repositorio destino:** `c:\Users\j_pab\Documents\dev\lectorPobre`  
> **Flujo de ramas:** `feat/product-variants` → `develop` → `release/1.9.0` → `main`  
> **Documentos base y relacionados:** [ERS_LectorPobre.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/ERS_LectorPobre.md) (v1.4) · [Arquitectura_Tecnica_Detallada_LectorPobre.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/Arquitectura_Tecnica_Detallada_LectorPobre.md) (v2.3) · [Explicacion_BaseDatos_NoSQL_Esquemas_LectorPobre.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/Explicacion_BaseDatos_NoSQL_Esquemas_LectorPobre.md) (v2.0) · [panelControlImplementacion.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/panelControlImplementacion.md) (v2.3) · [DEVELOPMENT_GUIDELINES.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/DEVELOPMENT_GUIDELINES.md) · [VyV_LectorPobre.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/VyV_LectorPobre.md) (v1.3) · [contextoIADisenio.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/contextoIADisenio.md)

---

## Tabla de Contenido

1. [Resumen Ejecutivo, Problema y Alcance](#1-resumen-ejecutivo-problema-y-alcance)
2. [Mapa Completo de Archivos (Nuevos y Modificados)](#2-mapa-completo-de-archivos-nuevos-y-modificados)
3. [Modelo de Datos Completo (Sanity + TypeScript + Matriz de Estados)](#3-modelo-de-datos-completo-sanity--typescript--matriz-de-estados)
4. [Especificación Detallada UI/UX Mobile-First (Solo Cambios Necesarios)](#4-especificación-detallada-uiux-mobile-first-solo-cambios-necesarios)
5. [Fases de Implementación Detalladas (`V1` – `V7`)](#5-fases-de-implementación-detalladas-v1--v7)
6. [Runbook Operativo de Migración (`staging` → `production`) y SEO 301](#6-runbook-operativo-de-migración-staging--production-y-seo-301)
7. [Matriz de Trazabilidad, Riesgos, Commits y Checklist Final](#7-matriz-de-trazabilidad-riesgos-commits-y-checklist-final)

---

## 1. Resumen Ejecutivo, Problema y Alcance

### 1.1 Diagnóstico de la Situación Actual (`v1.7.2`)

Actualmente el ecosistema Lector Pobre modela **1 documento en Sanity = 1 ficha en el catálogo = 1 SKU/precio/stock**. Esto obliga a que piezas que comparten la misma ilustración base (como los stickers de luchadores con 4 combinaciones: *Chico Normal*, *Chico Holográfico*, *Grande Normal*, *Grande Holográfico*) existan como **4 documentos independientes** (~110 productos en lugar de ~44 diseños principales).

Impacto negativo observado:
1. **Ruido visual y fatiga en el grid:** en móvil de 2 columnas aparecen 4 tarjetas casi idénticas seguidas.
2. **Degradación de recomendaciones (`RF-21`) y búsqueda (`RF-18`):** `recommendations.json` (TF-IDF + similitud coseno) sugiere las otras 3 variantes del mismo luchador dentro de *"Piezas similares recomendadas"*, en lugar de promover diseños distintos.
3. **Reseñas fragmentadas y mantenimiento 4×:** calificaciones (`RF-06`), comentarios (`RF-07`) y ediciones se duplican entre 4 documentos.
4. **Fricción previa al Panel (`v2.0.0`), Meta (`P6.5-B`) y POS (`lectorpobre-pos`):** definir el contrato de variantes ahora evita migraciones complejas sobre historial de tickets, Kardex y rutas ya posicionadas.

### 1.2 Alcance de `v1.9.0`

- **Modelo híbrido limpio:** **Productos Simples** (sin variantes, compra en 1 clic) + **Productos con Variantes / Subproductos** (`variantes[]` embebidas en el documento `producto`).
- **Propiedades independientes por variante:** cada variante define su propio **`precio`**, **`stock`**, **`sku`** único global, **`activo`**, pares genéricos **`atributos[]`** (`Tamaño`, `Acabado`, `Herraje`, `Papel`, etc.) e **`imagen` opcional con herencia automática** (`coalesce(variante.imagen, producto.imagenPrincipal)`).
- **Renovación UI/UX Mobile-First (intervención mínima):**
  - Reorganización enfocada de `pages/product/[slug].vue` (Buy Box y selector táctil visible por encima de descripción/hashtags + galería sincronizada + barra sticky móvil `< lg`).
  - Ajustes mínimos en `components/ProductCard.vue` (precio `"Desde $XX.XX"`, micro-indicador `"N opciones"`, CTA `"Elegir opción"`) + modal rápido **global único** (`VariantQuickSelectModal.vue` montado en `layouts/default.vue`).
  - Ajuste equivalente en la tarjeta destacada `productoRecomendado` de `pages/index.vue`.
- **Migración segura y SEO:** consolidación ~110 → ~44 productos en Sanity (`staging` → `production`), re-apuntado de referencias de `comentario`/`calificacion`, recálculo de contadores (`reconcile-ratings.mjs`) y redirecciones HTTP 301 en `vercel.json`.

> [!IMPORTANT]
> **Qué NO cambia en `v1.9.0`:**
> - Se conserva íntegro el sistema visual *Neo-Pop Limpio con Carácter de Taller*, las 5 paletas + `custom` (`RF-15`), las 3 variantes visuales de layout (`RF-16`), el Dark Mode (`lp:theme`) y la regla estricta de **cero emojis** (solo Lucide SVG).
> - No cambian header, buscador `Ctrl+K`, barra de filtros de categoría/subcategorías `AND`, presets de precio, páginas `/info` y `/terminos`, ni las funciones serverless Go de comentarios/calificaciones/proxy `/media`.
> - El Panel de Control propio (`admin/` + `admin-api/`) permanece en `v2.0.0`.

---

## 2. Mapa Completo de Archivos (Nuevos y Modificados)

| Archivo | Acción | Fase | Responsabilidad |
|---|---|---|---|
| `sanity/schemaTypes/objects/variantAttribute.ts` | Crear | V1 | Objeto `{ nombre, valor }` genérico reutilizable por stickers, llaveros, prints o pines |
| `sanity/schemaTypes/objects/productVariant.ts` | Crear | V1 | Objeto variante con `sku`, `nombre`, `atributos[]`, `precio`, `stock`, `activo`, `imagen` opcional |
| `sanity/schemaTypes/product.ts` | Modificar | V1 | Añadir `sku` raíz opcional, `variantes[]`, ocultamiento condicional y validación asíncrona global de `sku` |
| `sanity/schemaTypes/index.ts` | Modificar | V1 | Registrar `variantAttribute` y `productVariant` |
| `types/sanity.ts` | Modificar | V1 | Interfaces `VarianteAtributo`, `ProductoVariante` y extensión de `Producto` |
| `composables/catalog/productVariants.ts` | Crear | V2 | Funciones puras: rango de precios, stock agregado, herencia de imagen, matriz de dimensiones y selección inicial |
| `composables/useCatalog.ts` | Modificar | V2 | Proyección GROQ `PRODUCTO_GROQ_FIELDS` con `sku` y `variantes[]`; `seleccionarProductoDestacado` con `getProductTotalStock` |
| `composables/catalog/catalogFilters.ts` | Modificar | V2 | `matchesPriceFilter` y `compararPorPrecio` compatibles con rango de precios de variantes |
| `composables/useStock.ts` | Modificar | V2 | Consulta única `{ stock, variantes[]{ _key, sku, stock, activo } }` y mapa `stockPorVariante` |
| `components/SimilarProducts.vue` | Modificar | V2 | Despriorizar agotados usando `getProductTotalStock(p) > 0` en lugar de `p.stock > 0` |
| `composables/useCart.ts` | Modificar | V3 | `CartItem` v2 con `cartLineId`, `variantKey`, `variantLabel`, `variantSku`, migración localStorage y reconciliación `V-08` |
| `components/CartDrawer.vue` | Modificar | V3 | Renderizar `variantLabel`, usar `:key="item.cartLineId"`, enlace `?variante=` |
| `composables/useWhatsApp.ts` | Modificar | V3 | Formateo con variante exacta (`"Nombre (Variante)"`) y token opcional `{{variante}}` |
| `composables/useStructuredData.ts` | Modificar | V3 | JSON-LD `ProductGroup` (`hasVariant` + `Offer` por variante) y `AggregateOffer` |
| `composables/search/types.ts` | Modificar | V4 | Campos `variantesResumen?: string[]` y `skus?: string[]` en `SearchableProduct` |
| `composables/search/fuseEngine.ts` | Modificar | V4 | Indexar `variantesWords` (peso `0.88`) y match exacto de SKU |
| `scripts/recommendations/types.ts` | Modificar | V4 | Añadir resumen compacto de variantes y `precioMin`/`precioMax` en `ProductDocument` |
| `scripts/recommendations/normalize.ts` | Modificar | V4 | Ponderar tokens únicos de variantes sin inflar frecuencia TF por repetición |
| `scripts/recommendations/build.ts` | Modificar | V4 | Consultar `variantes[]` en GROQ, poblar `variantesResumen`/`skus` en `search-index.json` y actualizar `FALLBACK_BUILD_PRODUCTS` |
| `composables/useVariantQuickSelect.ts` | Crear | V5 | Estado reactivo singleton del modal rápido global (`openQuickSelect`, `closeQuickSelect`, elemento origen para retorno de foco) |
| `components/VariantSelector.vue` | Crear | V5 | Selector WAI-ARIA `radiogroup` por dimensiones (`atributos[]`) con fallback plano, `min-h-[44px]`, icono `Check` y estado agotado visible |
| `components/VariantQuickSelectModal.vue` | Crear | V5 | Bottom Sheet móvil / modal desktop único global reutilizando `VariantSelector` + `NumericStepperInput` |
| `layouts/default.vue` | Modificar | V5 | Montar `<VariantQuickSelectModal />` una sola vez junto a `<CartDrawer />` |
| `components/ProductCard.vue` | Modificar | V5 | Precio `"Desde $X"`, indicador `"N opciones"`, stock agregado y CTA `"Elegir opción"` (simple conserva 1 toque) |
| `pages/index.vue` | Modificar | V5 | Actualizar tarjeta destacada `productoRecomendado` para usar `getProductPriceSummary`, `getProductTotalStock` y `openQuickSelect` cuando tiene variantes |
| `pages/product/[slug].vue` | Modificar | V5 | Nueva jerarquía Mobile-First, `VariantSelector`, galería sincronizada `coalesce`, tags colapsables debajo del Buy Box y barra sticky `< lg` |
| `scripts/migrations/consolidate-variants.mjs` | Crear | V6 | Script idempotente `--dry-run` que consolida 4→1, re-apunta `comentario`/`calificacion`, limpia duplicados y genera reglas 301 |
| `scripts/seed-staging.mjs` | Modificar | V6 | Sembrar mezcla de productos simples y con variantes (incluyendo variante con imagen propia y variantes con herencia) |
| `vercel.json` | Modificar | V6 | Bloque `"redirects"` HTTP 301 (`permanent: true`) desde los ~66 slugs antiguos |
| `tests/unit/*` & `tests/e2e/variants-mobile.spec.ts` | Crear/Modif. | V7 | Suite `UT-VAR-*`, `IT-VAR-*`, `ST-VAR-*` en `360×800` y `1280×800` |

---

## 3. Modelo de Datos Completo (Sanity + TypeScript + Matriz de Estados)

### 3.1 Esquemas Sanity

#### `sanity/schemaTypes/objects/variantAttribute.ts` *(nuevo)*

```typescript
import { defineField, defineType } from 'sanity';

export const variantAttribute = defineType({
    name: 'varianteAtributo',
    title: 'Atributo de variante',
    type: 'object',
    fields: [
        defineField({
            name: 'nombre',
            title: 'Dimensión / Atributo',
            type: 'string',
            description: 'Ej. Tamaño, Acabado, Herraje, Papel',
            validation: (Rule) => Rule.required().min(2).max(60),
        }),
        defineField({
            name: 'valor',
            title: 'Valor',
            type: 'string',
            description: 'Ej. Chico, Grande, Normal, Holográfico',
            validation: (Rule) => Rule.required().min(1).max(80),
        }),
    ],
    preview: {
        select: { title: 'nombre', subtitle: 'valor' },
        prepare: ({ title, subtitle }) => ({
            title: `${title ?? 'Atributo'}: ${subtitle ?? ''}`,
        }),
    },
});
```

#### `sanity/schemaTypes/objects/productVariant.ts` *(nuevo)*

```typescript
import { defineArrayMember, defineField, defineType } from 'sanity';

export const SKU_FORMAT_RE = /^[A-Z0-9_-]{3,40}$/;

export const productVariant = defineType({
    name: 'productoVariante',
    title: 'Variante / Subproducto',
    type: 'object',
    fields: [
        defineField({
            name: 'sku',
            title: 'SKU único',
            type: 'string',
            description: 'Código único en mayúsculas, números, "-" o "_" (3–40 chars). Obligatorio para CSV POS y Meta.',
            validation: (Rule) =>
                Rule.required()
                    .regex(SKU_FORMAT_RE, { name: 'SKU válido (A-Z, 0-9, -, _)' })
                    .error('El SKU debe tener entre 3 y 40 caracteres en mayúsculas, números, "-" o "_".'),
        }),
        defineField({
            name: 'nombre',
            title: 'Etiqueta visible de la variante',
            type: 'string',
            description: 'Ej. "Grande · Holográfico" o "Argolla Estrella".',
            validation: (Rule) => Rule.required().min(2).max(120),
        }),
        defineField({
            name: 'atributos',
            title: 'Atributos estructurados',
            type: 'array',
            description: 'Dimensiones físicas vendibles (NO temáticas de subcategoría). Ej. Tamaño=Grande, Acabado=Holográfico.',
            of: [defineArrayMember({ type: 'varianteAtributo' })],
            validation: (Rule) => Rule.max(6),
        }),
        defineField({
            name: 'precio',
            title: 'Precio (MXN)',
            type: 'number',
            validation: (Rule) => Rule.required().min(0),
        }),
        defineField({
            name: 'stock',
            title: 'Stock disponible',
            type: 'number',
            initialValue: 0,
            validation: (Rule) => Rule.required().min(0).max(99999).integer(),
        }),
        defineField({
            name: 'activo',
            title: 'Variante visible / activa',
            type: 'boolean',
            initialValue: true,
        }),
        defineField({
            name: 'imagen',
            title: 'Imagen propia (opcional)',
            type: 'image',
            description: 'Si se deja vacía, hereda automáticamente la imagen principal del producto padre.',
            options: { hotspot: true },
        }),
    ],
    preview: {
        select: {
            title: 'nombre',
            sku: 'sku',
            precio: 'precio',
            stock: 'stock',
            media: 'imagen',
        },
        prepare: ({ title, sku, precio, stock, media }) => ({
            title: title ?? 'Variante sin nombre',
            subtitle: `${sku ?? 'Sin SKU'} · $${Number(precio ?? 0).toFixed(2)} MXN · Stock: ${stock ?? 0}`,
            media,
        }),
    },
});
```

#### `sanity/schemaTypes/product.ts` *(modificaciones exactas)*

1. **Ocultamiento condicional en raíz (`hidden`):**
   - Helper puro exportable: `export const hasVariantsInDocument = (doc?: Record<string, unknown>): boolean => Array.isArray(doc?.variantes) && doc.variantes.length > 0;`
   - Aplicarlo como `hidden: ({ document }) => hasVariantsInDocument(document)` en `sku`, `stock` y `precio` raíz.
   - En `stock` raíz, reemplazar `Rule.required()` por validación condicional:
     ```typescript
     validation: (Rule) =>
         Rule.custom((value, context) => {
             const doc = context.document as Record<string, unknown> | undefined;
             if (hasVariantsInDocument(doc)) return true;
             if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 99999) {
                 return 'El stock debe ser un número entero entre 0 y 99,999 para productos simples.';
             }
             return true;
         })
     ```
2. **Validación asíncrona global de unicidad de `sku` (`validateGlobalSkuUniqueness`):**
   - En `variantes[]`: además de validar que no haya SKUs repetidos dentro del mismo arreglo, consulta GROQ (`apiVersion: '2024-01-01'`) excluyendo el `_id` actual (`drafts.` normalizado con `.replace(/^drafts\./, '')`):
     ```groq
     count(*[
       _type == "producto"
       && !(_id in [$publishedId, $draftId])
       && (sku in $skus || count(variantes[sku in $skus]) > 0)
     ])
     ```
   - Mismo chequeo recíproco en el campo `sku` raíz de un producto simple para evitar que colisione con el `sku` de cualquier variante en otro producto.
3. **Delimitación taxonómica en Studio:** actualizar `description` de `subcategorias` aclarando que son colecciones/temáticas (*Lucha Libre, Locales, Ediciones Especiales*) y no dimensiones vendibles (*Tamaño, Acabado*).

### 3.2 Contratos TypeScript (`types/sanity.ts`)

```typescript
export interface VarianteAtributo {
    _key?: string;
    nombre: string;
    valor: string;
}

export interface ProductoVariante {
    /** Clave inmutable autogenerada por Sanity en arreglos de objetos. */
    _key: string;
    /** Código único global para sincronización CSV POS y Meta Commerce. */
    sku: string;
    /** Etiqueta legible (ej. "Grande · Holográfico"). */
    nombre: string;
    /** Pares atributo/valor para renderizar selectores agrupados en UI. */
    atributos?: VarianteAtributo[];
    /** Precio de venta unitario en MXN. */
    precio: number;
    /** Existencias actuales de esta variante. */
    stock: number;
    /** Si es false, se oculta esta variante en el catálogo público. */
    activo?: boolean;
    /** Imagen propia opcional; si falta, hereda `producto.imagenPrincipal`. */
    imagen?: SanityImage;
}

// Extensión de interface Producto:
export interface Producto extends SanityDocument {
    // ... campos existentes ...
    /** SKU opcional para productos simples (oculto cuando `variantes.length > 0`). */
    sku?: string;
    /** Variantes/subproductos opcionales. Vacío u omitido = producto simple. */
    variantes?: ProductoVariante[];
}
```

### 3.3 Matriz de Comportamiento por Estado Canónico del Producto

| Escenario | Sanity Studio | Tarjeta (`ProductCard`) | Ficha (`[slug].vue`) | Carrito (`useCart`) & WhatsApp | Meta (`P6.5-B`) & CSV (`P6.5-C` v2) |
|---|---|---|---|---|---|
| **1. Simple con stock** (`variantes` vacío, `stock = 8`, `precio = 65`) | Edita `sku`, `precio`, `stock` en raíz | Muestra `$65.00 MXN`, sin indicador de opciones, CTA `"Agregar al carrito"` (**1 toque**) | Sin `VariantSelector`; muestra stock en vivo, stepper, CTAs directos | `cartLineId = _id`, sin `variantKey`; WhatsApp envía nombre simple | 1 fila/ítem: `id = _id`, `variant_key = ""` |
| **2. Simple agotado** (`variantes` vacío, `stock = 0`) | `stock = 0` | Badge `"Agotado"`, botón deshabilitado | `StockIndicator` en `"Agotado"`, botones deshabilitados | `reconcileWithCatalog` lo remueve si estaba en `localStorage` | `availability = "out of stock"`, `inventory = 0` |
| **3. Multi-variante mixto** (ej. 4 variantes: precios `$10`–`$25`, 3 con stock > 0 y 1 con `stock = 0`) | Campos raíz ocultos; edita cada variante con su `sku`, `precio`, `stock` e `imagen` opcional | Muestra `"Desde $10.00 MXN"`, `"4 opciones"`, **sin** badge agotado, CTA `"Elegir opción"` (abre modal rápido) | Muestra `VariantSelector`, preselecciona 1.ª con stock > 0; agotada visible tachada; galería usa `coalesce(variante.imagen, padre.imagenPrincipal)` | Cada combinación tiene su propia línea `cartLineId = "{_id}::{_key}"`; permite llevar 2 variantes del mismo diseño; WhatsApp detalla `Nombre (Variante)` | N ítems con `item_group_id = _id` y `retailer_id = "{_id}__{_key}"`; CSV exporta N filas con `variant_key = _key` |
| **4. Multi-variante totalmente agotado** (todas con `stock = 0` o `activo = false`) | Todas las variantes activas con `stock = 0` | Badge `"Agotado"`, muestra `"Desde $X"`, CTA `"Elegir opción"` o `"Agotado"` deshabilitado | `VariantSelector` permite inspeccionar opciones pero CTA muestra `"Agotado"` deshabilitado | Removido en reconciliación | Todas las variantes enviadas con `out of stock` |

---

## 4. Especificación Detallada UI/UX Mobile-First (Solo Cambios Necesarios)

Fundamentado en los **6 pilares Mobile-First** y en las referencias de **NN/G**, **Baymard Institute**, **uiFromMars**, **Bocau**, **Design4Users** y **Tubik Studio**:

### 4.1 Vista de Detalle (`pages/product/[slug].vue`)

1. **Corrección del problema actual (*above the fold* y ruido visual):**
   - Actualmente la descripción y ~10 `#tags` preceden al selector de cantidad y botones de compra, desplazando la conversión fuera del primer pantallazo en móvil (`360×800`).
   - En `v1.9.0`, el orden dentro del panel derecho es estricto:
     1. Categoría + Subcategorías temáticas + `StockIndicator` en vivo de la variante activa.
     2. `<h1>` Título (`Sticker de Psycho Clown`) + Precio exacto de la variante activa (`text-2xl font-mono font-extrabold text-brand-primario`).
     3. **`<VariantSelector />`** (solo si `hasProductVariants(producto)` es `true`).
     4. **Buy Box** (`buyBoxRef`): Stepper de cantidad (`NumericStepperInput` o controles `>= 44px`) + `"Agregar al carrito"` + `"Comprar por WhatsApp"` + `TermsNoticeLink`.
     5. **Información secundaria (debajo del Buy Box):** `descripcion` completa + `#palabrasClave` en estilo discreto (máximo **6** visibles inicialmente + botón `"+N etiquetas más"` para evitar el bloque visual pesado observado en la captura actual).
2. **Sincronización de Galería 1:1 sin parpadeos:**
   - Construir `galeriaImagenes` anteponiendo `varianteActiva.imagen` únicamente si existe y su `asset._ref` difiere de `producto.imagenPrincipal?.asset?._ref`; luego `producto.imagenPrincipal` y `producto.imagenes[]` deduplicadas por `asset._ref`.
   - Vigilar `resolvedActiveImageRef`: solo cuando cambie la imagen resuelta de la variante (es decir, cuando la variante tenga **foto propia distinta**), reiniciar `indiceImagenActiva = 0`; si hereda la misma foto, no interrumpir si el usuario está viendo la 2.ª foto de la galería.
3. **Deep-linking bidireccional (`?variante=`):**
   - Al montar o cambiar `route.query.variante`, buscar coincidencia por `_key` o `sku` mediante `findBestInitialVariant(producto, route.query.variante)`.
   - Al seleccionar manualmente otra variante, ejecutar `router.replace({ query: { ...route.query, variante: variante._key } })` (sin `router.push` para no ensuciar el botón *Atrás*).
4. **Barra Sticky Inferior Exclusiva Móvil (`< lg`):**
   - Observa `buyBoxRef` con `IntersectionObserver({ threshold: 0.1 })`.
   - Visible (`lg:hidden fixed bottom-0 inset-x-0 z-30`) **únicamente** cuando: `buyBoxOutOfView === true && !isCartOpen && !isQuickSelectOpen && !agotadoVarianteActiva`.
   - Incluye `pb-[max(0.75rem,env(safe-area-inset-bottom))]`, muestra en 1 fila compacta: etiqueta corta de variante + precio exacto + botón táctil `min-h-[44px]` `"Agregar"` (o hace scroll suave al Buy Box si el usuario quiere elegir cantidad/WhatsApp).

### 4.2 Selector de Variantes (`components/VariantSelector.vue`)

* **Props y Emits:**
  ```typescript
  export interface VariantSelectorProps {
      variantes: ProductoVariante[];
      modelValue: string; // `_key` de la variante seleccionada
      stockPorVariante?: Record<string, number>; // stock en vivo desde useStock
      compact?: boolean; // true dentro del modal rápido móvil
  }
  // emit: (e: 'update:modelValue', variantKey: string) => void
  ```
* **Algoritmo de selección en matrices 2D (p. ej. `Tamaño` × `Acabado`):**
  - Extrae dimensiones ordenadas desde `variantes[].atributos[]` (respetando orden de aparición en Sanity).
  - Si el usuario pulsa valor `V` en la dimensión `D`:
    1. Toma los atributos actualmente seleccionados de las demás dimensiones (`D' != D`).
    2. Busca una variante activa que cumpla `D == V` **y** todos los valores previos de `D' != D`.
    3. Si existe (aunque esté agotada), la selecciona para mantener el contexto y mostrar claramente `"Agotado"` sin mover sorpresivamente la otra dimensión.
    4. Si esa combinación ni siquiera existe en el catálogo, cae a la primera variante activa con `D == V` priorizando `stock > 0`.
  - Si las variantes no tienen `atributos[]` (p. ej. solo `nombre`), renderiza un único `role="radiogroup"` llamado `"Opciones"` con botones por `variante.nombre`.
* **Accesibilidad y estilo Neo-Pop:**
  - Contenedor por dimensión: `<fieldset>` + `<legend>` con valor seleccionado (`Tamaño: Grande`).
  - Cada botón: `min-h-[44px] px-3.5 py-2 rounded-lg border-2 font-sans text-xs sm:text-sm font-bold transition-all`, `role="radio"`, `:aria-checked="isSelected"`, `:aria-label="`${valor}${isOutOfStock ? ' (Agotado)' : ''}`"`.
  - **Seleccionado:** `border-brand-texto dark:border-sky-400 bg-brand-acento/25 dark:bg-sky-950/60 shadow-hard-sm` + icono `Check` (`w-3.5 h-3.5`).
  - **Agotado:** permanece clickeable para inspección transparente (`Baymard`), con `opacity-60 border-dashed line-through decoration-1` y micro-etiqueta `"(Agotado)"`.

### 4.3 Tarjetas (`ProductCard.vue`), Tarjeta Destacada (`pages/index.vue`) y Modal Rápido Global

* **Por qué un único modal global (`layouts/default.vue`):**
  - Con 24 tarjetas por página, montar `<VariantQuickSelectModal />` dentro de cada `ProductCard.vue` crearía 24 `<dialog>` en el DOM.
  - Se crea el composable singleton `composables/useVariantQuickSelect.ts` (`activeProduct`, `isOpen`, `openQuickSelect(producto, triggerEl?)`, `closeQuickSelect()`) y se monta `<VariantQuickSelectModal />` **una única vez** en `layouts/default.vue` junto a `<CartDrawer />`.
  - Así tanto `ProductCard.vue`, como `SimilarProducts.vue`, `RecentlyViewed.vue` y la tarjeta destacada `productoRecomendado` de `pages/index.vue` invocan `openQuickSelect(producto)` con cero duplicación de DOM.
* **Cambios exactos en `ProductCard.vue`:**
  - **Precio:** usar `getProductPriceSummary(producto).formatted` (`"Desde $10.00 MXN"` cuando `minPrice < maxPrice`, o `"$65.00 MXN"` cuando es simple o precio uniforme).
  - **Indicador de opciones:** si `getActiveVariants(producto).length > 1`, renderizar 1 línea discreta bajo la categoría o título: `<span class="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-zinc-500 dark:text-slate-400"><Layers class="w-3 h-3" /> {{ activeCount }} opciones</span>`.
  - **Badge `"Agotado"`:** se muestra únicamente si `getProductTotalStock(producto) <= 0`.
  - **Botón CTA:**
    - Si `!hasProductVariants(producto)` → exactamente igual que hoy: 1 toque llama `addItem(producto, 1)`.
    - Si `hasProductVariants(producto)` → muestra icono `SlidersHorizontal` o `ShoppingBag` + `"Elegir opción"` (deshabilitado solo si todas agotadas) y llama `openQuickSelect(props.producto, $event.currentTarget)`.
* **Anatomía de `VariantQuickSelectModal.vue`:**
  - `<dialog open aria-modal="true">` con backdrop `bg-zinc-900/50 backdrop-blur-[1px]`.
  - En móvil (`< md`): anclado abajo (`rounded-t-2xl max-h-[88vh]`), cómodo para el pulgar. En desktop (`>= md`): centrado (`max-w-md rounded-2xl`).
  - Cabecera: miniatura 64×64 sincronizada con `resolveVariantImage(producto, varianteActiva)`, título, rango/precio dinámico de la variante activa y `StockIndicator` en vivo (actualizado con `useStock` al abrir).
  - Cuerpo: `<VariantSelector compact />` + selector de cantidad (`NumericStepperInput`, máximo `stockVariante`).
  - Pie: botón primario `"Agregar al carrito"` (agrega la variante elegida, cierra el modal y abre `CartDrawer` o muestra confirmación táctil) + enlace secundario `"Ver ficha completa"` hacia `/product/${slug}?variante=${varianteActiva._key}`.

---

## 5. Fases de Implementación Detalladas (`V1` – `V7`)

### Fase V1 — Esquemas Sanity y Contratos TypeScript
* Implementar `variantAttribute.ts`, `productVariant.ts`, actualizar `product.ts`, `index.ts` y `types/sanity.ts` según §3.1 y §3.2.
* Ejecutar desde `sanity/`: `pnpm exec sanity schema extract` y validar que `sanity typegen generate` compila sin errores ni tipos `unknown`.

### Fase V2 — Lógica Pura (`productVariants.ts`), GROQ, Filtros y Stock en Vivo

1. **`composables/catalog/productVariants.ts` (firmas obligatorias y casos borde):**
   ```typescript
   export interface ProductPriceSummary {
       minPrice: number | null;
       maxPrice: number | null;
       isRange: boolean;
       formatted: string; // "$65.00 MXN" | "Desde $10.00 MXN" | "Cotizar"
   }

   export interface VariantDimensionGroup {
       name: string;
       values: Array<{
           value: string;
           available: boolean; // true si existe al menos 1 variante activa con stock > 0 para ese valor
           exists: boolean;    // true si existe combinación válida activa
       }>;
   }

   export function hasProductVariants(producto: Pick<Producto, 'variantes'>): boolean;
   export function getActiveVariants(producto: Pick<Producto, 'variantes'>): ProductoVariante[];
   export function resolveVariantImage(producto: Pick<Producto, 'imagenPrincipal'>, variante?: Pick<ProductoVariante, 'imagen'> | null): SanityImage | null;
   export function getVariantStock(variante?: Pick<ProductoVariante, 'stock'> | null, liveStockMap?: Record<string, number>): number;
   export function getProductTotalStock(producto: Pick<Producto, 'stock' | 'variantes'>, liveStockMap?: Record<string, number>): number;
   export function getProductPriceSummary(producto: Pick<Producto, 'precio' | 'variantes'>, fallbackText?: string): ProductPriceSummary;
   export function findBestInitialVariant(producto: Pick<Producto, 'variantes'>, requestedKeyOrSku?: string | null): ProductoVariante | null;
   export function extractAttributeDimensions(variantes: readonly ProductoVariante[], selectedVariant: ProductoVariante | null, liveStockMap?: Record<string, number>): VariantDimensionGroup[];
   export function resolveNextVariantForAttribute(variantes: readonly ProductoVariante[], currentVariant: ProductoVariante | null, dimensionName: string, targetValue: string, liveStockMap?: Record<string, number>): ProductoVariante | null;
   ```
   *Casos borde cubiertos:*
   - `variantes` = `[]` o `undefined` → tratado como producto simple.
   - Todas las variantes tienen `activo === false` → tratado como sin opciones disponibles (`totalStock = 0`, `minPrice = null`).
   - Variantes activas con precios iguales (ej. todas a `$25`) → `isRange = false`, muestra `"$25.00 MXN"` (no `"Desde $25.00"`).
   - Solo algunas variantes tienen `stock > 0` → `getProductPriceSummary` calcula mínimo sobre variantes activas con stock > 0 (y cae a todas las activas si todas tienen `stock === 0`).

2. **Proyección GROQ (`composables/useCatalog.ts`):**
   ```groq
   sku,
   variantes[]{
       _key,
       sku,
       nombre,
       atributos[]{ _key, nombre, valor },
       precio,
       stock,
       activo,
       imagen
   },
   ```
3. **Filtros y ordenamiento (`composables/catalog/catalogFilters.ts`):**
   - `matchesPriceFilter(producto, rango)`: si `hasProductVariants(producto)`, evalúa `getActiveVariants(producto)` (si hay variantes con stock > 0, evalúa sobre ellas; si todas agotadas, sobre todas las activas) y retorna `true` si **al menos una** cumple `[rango.min, rango.max]`.
   - `compararPorPrecio(a, b, asc)`: usa `getProductPriceSummary(p).minPrice` para `precio_asc` y `maxPrice` para `precio_desc` (colocando productos sin precio siempre al final).
4. **Stock en vivo (`composables/useStock.ts`):**
   - Consulta única: `*[_type == "producto" && _id == $id][0]{ stock, variantes[]{ _key, sku, stock, activo } }`.
   - Mantiene `stock` (número para simples o suma total para variantes) y expone `stockPorVariante: Ref<Record<string, number>>` mapeado por `_key` + helper `getStockForVariant(variantKey?)`.
   - Permite re-ejecutar `consultarStock(nuevoProductoId?)` para que `VariantQuickSelectModal.vue` consulte el stock fresco del producto al abrirse.

### Fase V3 — Carrito Multi-Variante, WhatsApp y JSON-LD

1. **`composables/useCart.ts`:**
   ```typescript
   export interface CartItem {
       cartLineId: string; // producto._id (simple) o `${producto._id}::${variante._key}` (variante)
       id: string;         // producto._id
       variantKey?: string;
       variantLabel?: string;
       variantSku?: string;
       nombre: string;
       slug: string;
       categoria: string;
       precio: number;
       cantidad: number;
       stockMax: number;
       imagenPrincipal?: SanityImage;
   }
   ```
   - `CART_LINE_ID_RE = /^[\w-]{1,128}(?:::[\w-]{1,64})?$/`.
   - `isValidCartItem`: si un registro viejo en `localStorage` no tiene `cartLineId`, se normaliza de forma segura como `cartLineId = candidate.id` en `readCartStorage()` (retrocompatibilidad sin borrar carritos simples previos).
   - `addItem(producto, cantidad = 1, variante?: ProductoVariante)`: si `hasProductVariants(producto)` y no se pasa `variante` válida/activa, retorna `false` (defensa contra llamadas accidentales sin variante).
   - `reconcileWithCatalog(catalogo)`: para ítems con `variantKey`, valida contra `prod.variantes?.find(v => v._key === item.variantKey && v.activo !== false && v.stock > 0)` y actualiza precio, etiqueta, SKU, `stockMax` e imagen resuelta (`resolveVariantImage`); si un producto simple pasó a tener variantes tras la migración y ya no coincide `variantKey`, lo descarta limpiamente (`V-08`).
2. **`composables/useWhatsApp.ts`:**
   - Añadir `varianteLabel?: string` y `sku?: string` a `WhatsAppOrderItem`.
   - En `construirUrlWhatsApp` y `construirUrlWhatsAppCarrito`: mostrar `item.varianteLabel ? `${item.nombre} (${item.varianteLabel})` : item.nombre`, y soportar reemplazo opcional de `{{variante}}` en la plantilla global.
3. **`composables/useStructuredData.ts`:**
   - Para productos simples: mantiene `Product` + `Offer` actual.
   - Para productos con variantes: emite `@type: 'ProductGroup'` (con `productGroupID: prod._id`, `variesBy` extraído de `atributos[].nombre`, y `hasVariant`: arreglo de `Product` individuales con `sku`, `image: [resolvedUrl]` y `Offer` con `url: ...?variante={_key}`, `price`, `availability` por variante). Esto es 100 % compatible con Google Rich Results para productos con variantes.

### Fase V4 — Búsqueda Difusa y Recomendaciones

1. **`composables/search/types.ts` y `fuseEngine.ts`:**
   - Añadir `variantesResumen?: string[]` y `skus?: string[]` a `SearchableProduct`.
   - En `FuseSearchEngine.hydrate()`: precomputar `variantesNorm` / `variantesWords` concatenando `variantesResumen` + `skus` y agregar `['variantesWords', 0.88]` a `FIELD_WEIGHTS`.
   - Añadir atajo de coincidencia exacta/prefijo por `sku` normalizado (p. ej. buscar `"STK-PSY-GH"` devuelve al padre en nivel 1).
2. **`scripts/recommendations/{types,normalize,build}.ts`:**
   - `build.ts` proyecta `variantes[]{ _key, sku, nombre, atributos[]{ nombre, valor }, precio, stock, activo }` en la consulta GROQ.
   - `normalize.ts` añade los tokens **deduplicados** (`Set`) de etiquetas y atributos de `variantes[]` con peso `1` (evitando que un diseño con 4 variantes que repiten `"sticker"` 4 veces distorsione el vector TF-IDF frente a un diseño simple).
   - `FALLBACK_BUILD_PRODUCTS` incluye al menos 1 producto con 4 variantes (`seed-prod-sticker-luchador`) para que CI siempre ejercite el pipeline híbrido sin conexión a Sanity.

### Fase V5 — Implementación UI (`V5`)

1. Implementar `composables/useVariantQuickSelect.ts`.
2. Implementar `components/VariantSelector.vue` (cuidando contraste WCAG AA, Light/Dark mode, `min-h-[44px]`, cero emojis, cero `v-html`).
3. Implementar `components/VariantQuickSelectModal.vue` y registrarlo en `layouts/default.vue`.
4. Actualizar `components/ProductCard.vue` y la tarjeta destacada de `pages/index.vue`.
5. Actualizar `pages/product/[slug].vue` siguiendo el layout exacto de §4.1 (incluyendo `IntersectionObserver` para la barra sticky `< lg`).

---

## 6. Runbook Operativo de Migración (`staging` → `production`) y SEO 301

### 6.1 Prerrequisitos y Respaldo Obligatorio

```bash
# 1. Exportar snapshot completo antes de cualquier mutación
npx sanity dataset export staging backups/staging-pre-v1.9.0.tar.gz
npx sanity dataset export production backups/production-pre-v1.9.0.tar.gz
```

### 6.2 Estructura del Manifiesto (`scripts/migrations/variants-manifest.json`)

```json
{
  "groups": [
    {
      "parentId": "id-sticker-g-psycho-clown",
      "newName": "Sticker de Psycho Clown",
      "newSlug": "sticker-de-psycho-clown",
      "newDescription": "Sticker resistente de Psycho Clown, disponible en distintos tamaños y acabados.",
      "variants": [
        {
          "sourceProductId": "id-sticker-c-normal",
          "key": "chico-normal",
          "sku": "STK-PSY-CN",
          "label": "Chico · Normal",
          "atributos": [
            { "nombre": "Tamaño", "valor": "Chico" },
            { "nombre": "Acabado", "valor": "Normal" }
          ]
        },
        {
          "sourceProductId": "id-sticker-g-psycho-clown",
          "key": "grande-normal",
          "sku": "STK-PSY-GN",
          "label": "Grande · Normal",
          "atributos": [
            { "nombre": "Tamaño", "valor": "Grande" },
            { "nombre": "Acabado", "valor": "Normal" }
          ]
        }
      ]
    }
  ]
}
```

### 6.3 Algoritmo Idempotente de `scripts/migrations/consolidate-variants.mjs`

El script acepta `--dataset=staging|production`, `--manifest=...` y `--dry-run` (por defecto activado si no se pasa `--execute`):

1. **Lectura y validación previa:** carga el manifiesto y obtiene de Sanity todos los productos implicados (`_id, _rev, nombre, slug, precio, stock, activo, imagenPrincipal`), además de todos los `comentario` y `calificacion` que referencian a cualquier `sourceProductId`. Verifica que no existan SKUs duplicados ni IDs faltantes.
2. **Construcción de `variantes[]` en el padre:** por cada entrada en `group.variants`, lee `precio`, `stock`, `activo` e `imagenPrincipal` del `sourceProductId` real en Sanity. Si la imagen difiere de la `imagenPrincipal` del padre, la guarda en `variante.imagen`; si es el mismo `asset._ref`, omite `variante.imagen` para activar la herencia automática sin duplicar referencias.
3. **Patch del producto padre:** actualiza `nombre`, `slug`, `descripcion`, `variantes[]` y limpia (`unset`) `precio`, `stock` y `sku` raíz del padre para mantener fuente única de verdad.
4. **Re-apuntado de referencias entrantes (crítico):** para cada `comentario` y `calificacion` cuyo `producto._ref` apuntaba a un documento absorbido, ejecuta `client.patch(doc._id).set({ producto: { _type: 'reference', _ref: group.parentId } })`.
5. **Verificación de cero referencias huérfanas y eliminación segura:** consulta `count(*[references($absorbedId)])` por cada documento absorbido; solo si es `0`, ejecuta `client.delete(absorbedId)` (y su `drafts.${absorbedId}` si existiera).
6. **Emisión del mapa de redirecciones 301:** escribe `scripts/migrations/redirects-v1.9.0.json` con pares `{ source: "/product/" + oldSlug, destination: "/product/" + newSlug + "?variante=" + variantKey, permanent: true }`.
7. **Reconciliación de calificaciones:**
   ```bash
   node scripts/reconcile-ratings.mjs --dataset=staging --dry-run
   node scripts/reconcile-ratings.mjs --dataset=staging
   ```

### 6.4 Redirecciones 301 en `vercel.json` y Plan de Rollback

* **En `vercel.json`:** añadir la clave `"redirects"` con todas las entradas generadas en `redirects-v1.9.0.json` (`"permanent": true` → HTTP 301/308 según Vercel, conservando posicionamiento SEO y enlaces de WhatsApp/Instagram).
* **Verificación post-migración en `staging`:** probar `curl -I https://<preview-url>/product/<old-slug>` verificando `HTTP 301/308` hacia `/product/<new-slug>?variante=<key>`, y verificar `pnpm run generate` completo.
* **Rollback de emergencia:** si algo fallara en `production`, restaurar el respaldo exportado en §6.1:
  ```bash
  npx sanity dataset import backups/production-pre-v1.9.0.tar.gz production --replace
  ```

---

## 7. Matriz de Trazabilidad, Riesgos, Commits y Checklist Final

### 7.1 Suite de Pruebas (`Modelo en V`)

| ID | Nivel | Archivo / Escenario | Aserciones clave |
|---|---|---|---|
| `UT-VAR-01` | Unitaria | `productVariants.test.ts` | Rango `"Desde $X"`, precio uniforme sin `"Desde"`, herencia `resolveVariantImage`, suma `getProductTotalStock`, matriz 2D `resolveNextVariantForAttribute` con fallback si combinación no existe |
| `UT-VAR-02` | Unitaria | `catalogFilters.test.ts` | Presets `< $50` / rango `[min, max]` y orden `precio_asc`/`precio_desc` sobre mezcla de simples y variantes |
| `UT-VAR-03` | Unitaria | `useCart.test.ts` & `useWhatsApp.test.ts` | Mismo producto padre con 2 variantes distintas (`cartLineId` único), migración de `localStorage` legado, `reconcileWithCatalog` descartando variante desactivada, WhatsApp con `"Nombre (Variante)"` |
| `UT-VAR-04` | Unitaria | `useStock.test.ts` & `useStructuredData.test.ts` | `stockPorVariante` en vivo y JSON-LD `ProductGroup` + `hasVariant` |
| `UT-VAR-05` | Unitaria | `fuseEngine.test.ts` & `recommendations.test.ts` | Búsqueda por atributo (`"holografico"`), SKU exacto (`"STK-PSY-GH"`) y deduplicación TF-IDF sin inflar frecuencia por número de variantes |
| `IT-VAR-01` | Integración | `ProductCard.test.ts` & `VariantQuickSelectModal.test.ts` | Simple agrega en 1 toque; con variantes muestra `"Desde $X"`, `"4 opciones"`, abre modal global con `VariantSelector`, suma al carrito y retorna foco |
| `IT-VAR-02` | Integración | `ProductDetail.test.ts` | Orden DOM (Buy Box antes de descripción y `#tags` colapsables a 6), cambio de variante actualiza precio/stock/imagen y `?variante=`, opciones agotadas tachadas pero visibles |
| `IT-SANITY-05` | Integración | `sanity-schemas.integration.test.ts` | Consulta GROQ en `staging` retorna `variantes[]`, `sku`, `atributos[]` e `imagen` opcional con herencia válida |
| `ST-VAR-01` | E2E Playwright | `variants-mobile.spec.ts` (`360×800`) | Catálogo → `"Elegir opción"` → modal → agregar → abrir ficha → cambiar variante → barra sticky visible tras scroll → carrito → enlace `wa.me`; 0 overflow horizontal y targets `>= 44px` |
| `ST-VAR-02` | E2E Playwright | `variants-mobile.spec.ts` (`1280×800`) | Split 50/50 limpio, barra sticky oculta, cambio de variante actualiza galería y breadcrumb |
| `UAT-VAR-01..04` | Aceptación | Hardware móvil y Studio | Fluidez en móvil real, edición en Studio (ocultamiento raíz + herencia imagen), redirecciones 301 activas y reseñas consolidadas |

### 7.2 Quality Gates para Liberar `v1.9.0`

- [ ] `pnpm exec nuxt typecheck` = 0 errores.
- [ ] `pnpm run test:coverage` = 100 % verde.
- [ ] `pnpm run generate` exitoso (`recommendations.json` y `search-index.json` actualizados).
- [ ] `pnpm exec playwright test` (`360×800` y `1280×800`) en verde.
- [ ] Lighthouse CI (`lighthouserc.json`): `performance >= 0.90`, `accessibility >= 0.90`, `seo >= 0.90`.
- [ ] SonarCloud: `0` code smells nuevos, `0.0 %` duplicación en código nuevo, `0` vulnerabilidades.
- [ ] Migración validada en `staging` → ejecutada en `production` + redirecciones 301 verificadas.

### 7.3 Secuencia Sugerida de Commits (`Conventional Commits`)

1. `feat(sanity): add productVariant and variantAttribute schemas with image inheritance [RF-11..RF-14]`
2. `feat(catalog): add pure variant utilities, GROQ projections and per-variant live stock [RF-01, RF-03, RF-04]`
3. `feat(cart): support multi-variant cart lines, WhatsApp messages and ProductGroup JSON-LD [RF-17, RF-20]`
4. `feat(search): index variant attributes/SKUs and deduplicate recommendations by parent product [RF-18, RF-21]`
5. `feat(ui): add mobile-first VariantSelector, global quick-select modal and redesigned PDP Buy Box [RF-02, RNF-05]`
6. `chore(migrations): add Sanity variant consolidation script, rating reconciliation and 301 redirects [RF-06, RF-20]`
7. `test(variants): add unit, integration and Playwright mobile/desktop E2E suites for v1.9.0`

---

*Plan v2.0 para `lectorpobre` `v1.9.0` — Diciembre 2026.*
