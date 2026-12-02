# LectorPobre Studio (Sanity CMS)

Workspace de **Sanity Content Studio v3** (`sanity ^6.25.0`, `@sanity/locale-es-es`, `@sanity/vision`, React 19 y TypeScript 5.8) que funciona como sistema de gestión de contenido (CMS Headless) para el catálogo público de **LectorPobre**.

> En el **Release 1** (`v1.6.3`), toda la administración del catálogo se realiza desde este Studio. En el **Release 2** (`v2.0.0`), el Panel de Control propio (`admin/` + `admin-api/`) operará sobre los mismos esquemas de Sanity Content Lake, manteniendo Sanity Studio como respaldo operativo (ver `docs/panelControlImplementacion.md`).

---

## 1. Estructura del directorio

```text
sanity/
├── sanity.config.ts        # Configuración de Studio, Desk Structure en español y reglas singleton/read-only
├── sanity.cli.ts           # Configuración CLI (projectId, dataset, autoUpdates)
├── package.json            # Dependencias y scripts de Sanity Studio
├── tsconfig.json           # Configuración TypeScript del workspace
├── eslint.config.mjs       # Reglas ESLint para Studio
└── schemaTypes/
    ├── index.ts            # Registro central (`schemaTypes`) de los 6 esquemas
    ├── product.ts          # `producto` — Artículos del catálogo, stock, galería, subcategorías y contadores de rating
    ├── category.ts         # `categoria` — Categorías principales y orden de menú
    ├── subcategory.ts      # `subcategoria` — Subcategorías jerárquicas vinculadas a `categoriaPadre`
    ├── comment.ts          # `comentario` — Comentarios de usuarios con moderación previa
    ├── rating.ts           # `calificacion` — Registro inmutable de calificaciones (1–5)
    └── globalConfig.ts     # `configuracionGlobal` — Documento singleton de marca, WhatsApp, temas y búsqueda
```

---

## 2. Configuración del Studio (`sanity.config.ts`)

- **Localización:** Interfaz en español mediante `esESLocale()` (`@sanity/locale-es-es`), título `LectorPobre Studio`.
- **Estructura de navegación (`structureTool`):**
  1. `Productos` (`producto`)
  2. `Categorías` (`categoria`)
  3. `Subcategorías` (`subcategoria`)
  4. `Comentarios` (`comentario`)
  5. `Calificaciones` (`calificacion`)
  6. Divisor → `Configuración Global` (vinculado directamente al documento singleton fijo `global-config`).
- **Herramienta Vision (`@sanity/vision`):** Se habilita **únicamente** cuando `SANITY_STUDIO_DATASET !== 'production'` para probar consultas GROQ en desarrollo/`staging` sin exponer el inspector en producción.
- **Protección Singleton (`configuracionGlobal`):**
  - Se filtra de `schema.templates` para impedir crear documentos duplicados.
  - Solo permite acciones `publish`, `discardChanges` y `restore` (sin `delete` ni `duplicate`).
- **Protección Solo Lectura (`calificacion`):**
  - Se filtra de `schema.templates` para impedir creación manual en Studio.
  - Solo permite acciones `delete`, `discardChanges` y `restore` para moderación/limpieza de spam; el alta de calificaciones ocurre exclusivamente mediante mutaciones atómicas desde las funciones Go (`/api/rating`).

---

## 3. Esquemas implementados (`schemaTypes/`)

| Esquema (`name`) | Archivo | Propósito y reglas clave |
|---|---|---|
| `producto` | `product.ts` | `nombre` (2–120 chars), `slug` (requerido, fuente `nombre`), `descripcion`, `imagenPrincipal` (hotspot), `imagenes[]` (galería), `categoria` (referencia requerida a `categoria`), `subcategorias[]` (referencias únicas filtradas por `categoriaPadre._ref == $categoriaId` mediante `buildSubcategoryReferenceFilter` y `validateProductSubcategories`), `stock` (entero `>= 0`), `precio` (opcional), `activo` (`boolean`, default `true`), contadores `readOnly` actualizados atómicamente por Go (`ratingSum`, `ratingCount`, `rating1Count`–`rating5Count`) y `palabrasClave[]` (`tags` para búsqueda difusa y recomendaciones RF-23). *(Nota: en `v2.0.0` P6.5-C se contempla añadir campo opcional `sku` para sincronización CSV con la app externa de ventas).* |
| `categoria` | `category.ts` | `nombre` (requerido), `slug`, `descripcion`, `orden` (numérico para ordenamiento en filtros del catálogo). |
| `subcategoria` | `subcategory.ts` | `nombre` (2–80 chars), `slug` validado con regex estricta `^[a-z0-9]+(?:-[a-z0-9]+)*$`, `categoriaPadre` (referencia requerida a `categoria`), `descripcion` y `orden` (entero `>= 0`). |
| `comentario` | `comment.ts` | `texto` (requerido, máx. 1000 chars), `calificacion` (1–5), `usuarioId` (hash anónimo HMAC), `producto` (referencia requerida a `producto`), `fechaCreacion`, `estado` (`pendiente` \| `aprobado` \| `rechazado`, inicial `pendiente`). Solo los `aprobado` son visibles en la tienda pública. |
| `calificacion` | `rating.ts` | Documento `readOnly: true` como registro de auditoría (`valor` 1–5, `usuarioId`, `producto`, `fechaCreacion`). Cada envío actualiza con `patch.inc` los contadores del producto padre sin condiciones de carrera. |
| `configuracionGlobal` | `globalConfig.ts` | Singleton `global-config`: `nombreSitio`, `numeroWhatsApp` (`^\d{10,15}$`), `mensajeWhatsApp` (variables `{{cantidad}}`, `{{nombre}}`, `{{precio}}`), redes (`urlInstagram`, `urlFacebook`, `urlYouTube`), `paletaActiva` (`identidad`, `cenote`, `luchaLibre`, `nocheFiesta`, `meridaPastel`, `custom` + 5 campos `paletaCustom*`), `varianteVisual` (`clasico`, `moderno`, `minimalista`), `patronDecorativoActivo` / `patronDecorativo`, `umbralStockBajo` (default `5`), `productosPorPagina` (default `24`), `criterioOrdenDefault` (`aleatorio`, `recientes`, `alfabetico_asc`, `alfabetico_desc`, `precio_asc`, `precio_desc`) y `sinonimos[]` (`grupoSinonimos` con mínimo 2 términos). |

---

## 4. Variables de entorno

Las variables se definen de forma local en `sanity/.env.development` y `sanity/.env.development.local` (nunca se suben secretos ni tokens privados al repositorio):

| Variable | Descripción | Valor por defecto en config |
|---|---|---|
| `SANITY_STUDIO_PROJECT_ID` | ID del proyecto en Sanity.io | `rbrk7xv9` |
| `SANITY_STUDIO_DATASET` | Dataset activo (`staging` o `production`) | `production` (se recomienda `staging` en desarrollo local) |

---

## 5. Comandos útiles

Desde `sanity/`:

```bash
# Levantar Sanity Studio en modo desarrollo local
pnpm dev

# Compilar Studio para producción
pnpm build

# Desplegar Studio alojado en Sanity (*.sanity.studio)
pnpm deploy

# Extraer esquema y regenerar tipos TypeScript (verificado en CI por IT-SANITY-01)
pnpm exec sanity schema extract
pnpm exec sanity typegen generate
```

Desde la raíz del monorepo (`../`):

```bash
# Poblar o inicializar datos de prueba en el dataset staging
pnpm run seed:staging

# Ejecutar pruebas de integración contra staging (IT-SANITY-02, IT-SANITY-03)
pnpm run test:integration
```

---

## 6. Datasets, webhooks y relación con el sitio público

- **`staging`:** utilizado para desarrollo local, Vercel Preview y pruebas automatizadas (`test:integration` y `ci.yml`).
- **`production`:** utilizado únicamente por la tienda pública en producción (`nuxt generate` en Vercel).
- **Reconstrucción automática (SSG):** al publicar o modificar documentos publicados en Sanity Studio, un webhook firmado con HMAC invoca `POST /api/webhook/rebuild`, que aplica cooldown y dispara el *Deploy Hook* de Vercel para regenerar el sitio estático y actualizar el índice de búsqueda (`search-index.json`) y las recomendaciones (`recommendations.json`). El stock en la ficha de producto (`useStock.ts`) se consulta además en tiempo real.
