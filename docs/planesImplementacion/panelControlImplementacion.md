# Plan de Implementación — Panel de Control de LectorPobre (Release 2)

> **Versión del documento:** 2.4 (Hoja de ruta versionada desde `v1.7.2` actual → `v1.9.0` Variantes/Subproductos → `v1.9.6` Pruebas y Rendimiento Móvil → `v2.0.0`, incorporando soporte integral de productos con variantes en CRUD del panel, Meta Commerce Manager `P6.5-B`, puente CSV `P6.5-C` v2, escaneo OWASP DAST/SCA `P7.1.5` y complementos OWASP/E2E/CORS/Fixtures `P7.1.6`)
> **Versión actual del catálogo en producción:** `v1.7.2` *(incluye `P0.0-A`..`P0.0-D`, `P6.5-A` multi-subcategorías `AND`, proxy de imágenes `/media`, renovación UI/UX de búsqueda/filtros y corrección SSR de Dark Mode; ver plan de evolución previa `v1.9.0` en [planImplementacion_v1.9.0_variantes.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/planImplementacion_v1.9.0_variantes.md))*
> **Documentos base:** [ERS_LectorPobre.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/ERS_LectorPobre.md) · [Arquitectura_Tecnica_Detallada_LectorPobre.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/Arquitectura_Tecnica_Detallada_LectorPobre.md) · [Stack_Tecnologico_LectorPobre.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/Stack_Tecnologico_LectorPobre.md) · [DEVELOPMENT_GUIDELINES.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/DEVELOPMENT_GUIDELINES.md) · [VyV_LectorPobre.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/VyV_LectorPobre.md) · [implementationPlan.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/implementationPlan.md)
> **Repositorio destino:** `c:\Users\j_pab\Documents\dev\lectorPobre` (monorepo; el panel vive como aplicación separada dentro de la carpeta `admin/`)
> **Objetivo:** Planificar la entrega del Panel de Control propio (`v2.0.0`), alojado en un dominio distinto al de la tienda, que ofrezca **todas las funcionalidades de gestión que hoy ofrece Sanity Studio** (y más: métricas, stock, importación/sincronización CSV de inventario para puente con app externa de ventas en SQL, moderación y sincronización con Meta) sin que los clientes de la tienda puedan acceder ni descubrir su existencia.

---

## 1. Contexto y Alcance

### 1.1 Relación con el plan de la tienda

El desarrollo se divide en entregas secuenciales e independientes:

| Release | Versión | Contenido | Plan | Gestión de contenido |
|---|---|---|---|---|
| **Release 1** | `v1.1.2` *(actual en `main`)* | Tienda pública (Fases 0–5, 7 + SEO + Search Console) | [implementationPlan.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/implementationPlan.md) | Solo **Sanity Studio** |
| **Pre-Panel (Evolución Catálogo)** | `v1.2.0` → `v1.9.0` | Corrección de buscador (`P0.0-A`), subcategorías (`P0.0-B`), ordenación y filtros de precio (`P0.0-C`), páginas `/info` y `/terminos` (`P0.0-D`), filtros AND + `/media` (`v1.6.3`–`v1.7.2`) y **Productos con Variantes/Subproductos** (`v1.9.0`, [planImplementacion_v1.9.0_variantes.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/planImplementacion_v1.9.0_variantes.md)) | `panelControlImplementacion.md` + `planImplementacion_v1.9.0_variantes.md` | Solo **Sanity Studio** *(y textos iniciales `/info` y `/terminos` en código hasta `v2.0.0`)* |
| **Release 2** | `v2.0.0` | Panel de Control propio (`P0`–`P7`) | `panelControlImplementacion.md` | Panel propio **+** Sanity Studio como respaldo |

> [!IMPORTANT]
> **Prerrequisito de inicio:** las 7 fases activas del plan de la tienda deben estar terminadas y la tienda desplegada en producción (`v1.1.2`). La tienda nunca enlaza ni referencia al panel. Antes de construir el panel (`v2.0.0`), se ejecutan tres entregas incrementales sobre el catálogo y Sanity (`v1.2.0`, `v1.3.0` y `v1.4.0`) para corregir el comportamiento multi-término/Enter del buscador, incorporar subcategorías jerárquicas, habilitar la ordenación dinámica (con fallback aleatorio) y agregar filtros de precio por presupuesto, asegurando que el futuro panel nazca compatible con todas estas capacidades.

### 1.2 Qué incluye el Panel de Control

| Módulo | Descripción | Requisitos ERS |
|---|---|---|
| Autenticación | Login, logout con invalidación real, sesión protegida | RF-08, RF-09, RF-10 |
| Productos | Crear, editar, eliminar, publicar/despublicar, orden, asignación de subcategoría y **gestión de productos simples vs. productos con variantes/subproductos** (`sku`, etiqueta, `atributos[]`, precio, stock, estado e imagen opcional con herencia) | RF-11, RF-13 |
| Imágenes | Subir, reemplazar, eliminar y asignar imagen principal/galería del producto padre **e imagen opcional individual por variante** (con herencia automática de `imagenPrincipal` cuando se omite) | RF-12 |
| Stock | Vista y edición rápida de existencias **por producto simple o por cada variante/SKU**, alertas de bajo stock | RF-14 |
| Importación / Sincronización CSV de Stock | Carga de archivos `.csv` v2 con vista previa (*dry-run*), exportación de plantilla a nivel de unidad vendible (`sanity_id`, `variant_key`, `sku`, `imagen_url`, `imagen_variante_url`), actualización masiva por lotes agrupando mutaciones por documento padre hacia Sanity y puente evolutivo hacia la app externa de ventas en SQL (`lectorpobre-pos`) | RF-14 (ampliado), RNF-04 |
| Categorías y Subcategorías | CRUD de categorías y subcategorías jerárquicas, asignación múltiple (`subcategorias[]`), reordenamiento y filtros combinables (`AND`) en catálogo | RF-13 (ampliado), RF-04 (ampliado) |
| Configuración global | Paleta (RF-15), variantes visuales (RF-16), WhatsApp (RF-17), redes sociales (RF-05), sinónimos de búsqueda, criterio de orden predeterminado del catálogo | RF-15, RF-16, RF-17, RF-05, RF-04 (ampliado) |
| Páginas institucionales y legales (`/info` y `/terminos`) | Edición controlada de historia del emprendimiento, pasos/cuidados y cláusulas legales LFPC (respaldada por documento singleton en Sanity) sin tocar código fuente | RF-01, RF-17, RF-20 |
| Moderación | Aprobar/rechazar/eliminar comentarios y calificaciones | RF-06, RF-07 |
| Métricas y gráficas | Productos principales vs. variantes/SKUs vendibles más vistos, comentarios, calificaciones, stock y alertas por variante, resumen de tráfico | RF-14 (ampliado) / RNF-06 |
| Sincronización con Meta | Sincronización automática de stock, precios, imágenes y disponibilidad hacia Meta Commerce Manager (WhatsApp Business / catálogo Meta) con agrupación nativa de variantes (`item_group_id`) vía Data Feed programado y Catalog Batch API (`items_batch`) | RF-14 (ampliado), RF-17 |
| Escaneo de seguridad OWASP (DAST + SCA) | Pruebas dinámicas automatizadas con **OWASP ZAP** (Baseline pasivo en PR + API/Active Scan en `staging`) y **OWASP Dependency-Check** sobre `admin/` y `admin-api/` contra inyecciones, fallos de verificación/autenticación, cabeceras inseguras y CVEs | RNF-04 |

### 1.3 Fuera de alcance

- Pagos, carrito con cobro, usuarios finales con cuenta (RNF-01 se mantiene).
- Sustituir la base de datos: **Sanity sigue siendo el almacén de datos**; el panel solo la edita mediante API con token de escritura.

---

## 2. Resumen Ejecutivo — Hoja de Ruta y Fases

### 2.1 Hoja de Ruta de Versiones (SemVer y Flujo Git `develop` → `main`)

Partiendo de la versión **`v1.1.2`** actualmente desplegada en producción, cada bloque previo al panel se integra primero mediante Pull Request hacia `develop` y posteriormente se libera a `main` como una versión SemVer independiente:

| Versión | Tipo | Fase asociada | Alcance funcional y técnico | Flujo de ramas sugerido (`develop` → `main`) |
|---|---|---|---|---|
| **`v1.1.2`** | *Base actual* | Release 1 | Tienda pública en producción con SEO, JSON-LD y verificación en Google Search Console | `main` *(desplegada)* |
| **`v1.2.0`** | *Minor (Pre-Panel)* | **P0.0-A** | Mejora de relevancia multi-término en Fuse.js (sin falsos positivos OR) y UX al presionar `Enter` (retención de sugerencias como chips, scroll directo a resultados y sincronización `?q=`) | `feat/search-relevance-ux` → `develop` → `release/1.2.0` → `main` |
| **`v1.3.0`** | *Minor (Pre-Panel)* | **P0.0-B** | Subcategorías jerárquicas en Sanity (`subcategoria`) y catálogo (chips contextuales de 2.º nivel y breadcrumbs Schema.org), conviviendo sin migración con `palabrasClave` | `feat/catalog-subcategories` → `develop` → `release/1.3.0` → `main` |
| **`v1.4.0`** | *Minor (Pre-Panel)* | **P0.0-C** | Ordenación dinámica configurable (`criterioOrdenDefault` en Sanity con fallback `aleatorio` + selector de 6 opciones para el cliente) y filtros de presupuesto (`< $50`, `< $100`, `< $200` y rango `De $X a $Y`) | `feat/catalog-sorting-price-filters` → `develop` → `release/1.4.0` → `main` |
| **`v1.5.0`** | *Minor (Pre-Panel)* | **P0.0-D** | Páginas públicas `/info` (emprendimiento + diagrama de flujo de compra SVG) y `/terminos` (Términos y Condiciones mínimos obligatorios LFPC/PROFECO), enlaces en footer y avisos en cotizaciones WhatsApp, SEO/JSON-LD, `sitemap.xml`, soporte multi-subcategorías (`subcategorias[]` de la misma categoría) y saneamiento SonarQube/Go | `featinfo-politics` → `develop` → `release/1.5.0` → `main` |
| **`v1.6.3`** | *Consolidación / Parche* | `v1.6.x` | Consolidación de `P0.0-A`–`P0.0-D`, retiro de `subcategoria` heredado, filtros combinables `AND` (`P6.5-A`), corrección de dropdown desktop y protección Nivel 2 de imágenes vía `/media` | `main` *(histórica)* |
| **`v1.7.2`** *(actual)* | *Minor / Patch UI/UX* | `v1.7.x` | Renovación UI/UX de buscador (`Ctrl+K`) y filtros, selector numérico propio, bottom sheet y píldora flotante inteligente en móvil, barra fija sin *layout shift* en PC, tarjeta destacada intermedia en móvil y fix de hidratación SSR en Dark Mode | `improve-uiux` / `fixbugs-ui` → `develop` → `main` |
| **`v1.9.0`** *(prerrequisito directo del panel)* | *Minor (Pre-Panel)* | **Plan `v1.9.0`** | Modelo híbrido **Productos Simples + Productos con Variantes/Subproductos** en Sanity (`variantes[]`, `sku`, `atributos[]`, `precio`, `stock`, `imagen` opcional con herencia `coalesce`), consolidación de ~110 piezas a ~44 productos principales, redirecciones SEO 301, carrito multi-variante y renovación UI/UX Mobile-First de ficha de producto y tarjetas ([planImplementacion_v1.9.0_variantes.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/planImplementacion_v1.9.0_variantes.md)) | `feat/product-variants` → `develop` → `release/1.9.0` → `main` |
| **`v2.0.0`** | *Major (Release 2)* | **P0 – P7** *(incl. P6.5-B y P6.5-C)* | Panel de Control propio aislado (`admin/` + `admin-api/`), cierre de TODOs de autenticación en SonarCloud, CRUD completo (incluyendo variantes), moderación, métricas, sincronización automática de stock y variantes con Meta (`P6.5-B`), importación/sincronización automática de stock por CSV v2 para puente con app externa SQL (`P6.5-C`) y hardening | Hitos en `develop` (`2.0.0-alpha.1` P0–P2, `2.0.0-beta.1` P3–P5, `2.0.0-rc.1` P6–P7) → `release/2.0.0` → `main` |

### 2.2 Fases de Ejecución

| Fase | Versión objetivo | Nombre | Alcance | Entregables clave |
|---|---|---|---|---|
| **P0.0-A** | `v1.2.0` | Mejoras de buscador y UX al presionar Enter | Motor de búsqueda (`fuseEngine.ts`, `normalize.ts`) y barra (`index.vue`) | Búsqueda conjuntiva por entidad/niveles, umbral adaptativo, confirmación con `Enter`, chips de sugerencias guardadas y `?q=` |
| **P0.0-B** | `v1.3.0` | Subcategorías jerárquicas | Taxonomía Sanity y navegación en tienda | Esquema `subcategoria`, relación padre-hija, chips contextuales, breadcrumbs, convivencia total con etiquetas |
| **P0.0-C** | `v1.4.0` | Ordenación dinámica y filtros de precio | Configuración global Sanity + controles en catálogo | `criterioOrdenDefault` (fallback `aleatorio`), semilla SSR, selector cliente de 6 opciones, presets y rango de precio |
| **P0.0-D** | `v1.5.0` | Páginas públicas `/info` y `/terminos` | Frontend estático SSG, footer, avisos WhatsApp y `sitemap.xml` | `pages/info.vue` (con `PurchaseFlowDiagram.vue`), `pages/terminos.vue` (LFPC/PROFECO), `TermsNoticeLink.vue`, `LegalTocNav.vue`, rutas en `sitemap.xml` y prerender SSG |
| **V1–V7** | `v1.9.0` | Productos con Variantes / Subproductos | Esquema Sanity (`variantes[]`), UI Mobile-First ficha y tarjetas, búsqueda/recomendaciones, migración dataset + 301 | `productVariant.ts`, `variantAttribute.ts`, `VariantSelector.vue`, `VariantQuickSelectModal.vue`, carrito multi-variante, migración consolidada y redirecciones 301 |
| **P0** | `v2.0.0` | Prerrequisitos y aislamiento | Dominio, proyecto Vercel, tokens | Subdominio `admin.`, proyecto Vercel separado, token Sanity exclusivo del panel |
| **P1** | `v2.0.0` | Scaffolding del panel | App `admin/`, layout, CI | Nuxt (SPA/SSR sin SSG público), `pnpm-workspace`, CI, `noindex` |
| **P2** | `v2.0.0` | Autenticación y seguridad de acceso | RF-08, RF-09, RF-10 | Login bcrypt+JWT, cookie httpOnly, logout con JTI en KV, middleware, bloqueo por intentos |
| **P3** | `v2.0.0` | API de administración (Go) | Proxy seguro hacia Sanity | `/api/admin/*` con validación de JWT en cada función, capa de mutaciones |
| **P4** | `v2.0.0` | Gestión de catálogo | Productos, variantes, imágenes, stock | CRUD completo de productos simples y con variantes, subida de imágenes (padre + opcional por variante), edición rápida de stock por SKU/variante |
| **P5** | `v2.0.0` | Configuración global y moderación | Paleta, variantes, redes, comentarios | Formularios de configuración, bandeja de moderación |
| **P6** | `v2.0.0` | Métricas y gráficas | Dashboard | Gráficas y KPIs desde Sanity y analítica |
| **P6.5** | `v2.0.0` | Mejoras extras: filtros combinables (`P6.5-A` ✅), sincronización con Meta (`P6.5-B`) e importación CSV de stock (`P6.5-C`) | Catálogo público (`P6.5-A` ✅ en `11aa028`) + `admin-api` (`pkg/meta`, `pkg/stockcsv`) + panel `admin/` + esquema `sku` | Multi-selección AND (`?sub=locales,grandes`), Data Feed + `items_batch` Meta, exportación/importación CSV con vista previa *dry-run*, lotes Sanity y puente con app SQL |
| **P7** | `v2.0.0` | Hardening, pruebas y liberación | Seguridad, OWASP DAST/SCA, V&V, despliegue | Checklist de seguridad, **OWASP ZAP (DAST) + OWASP Dependency-Check (SCA)**, pruebas E2E, release, documentación para el cliente |

---

## 3. Decisiones Tomadas

| Decisión | Resolución | Impacto |
|---|---|---|
| Ubicación | **Mismo repositorio (monorepo), proyecto Vercel separado**, carpeta `admin/` | Reutiliza tipos, utilidades y esquemas sin duplicar repos; despliegue y secretos independientes |
| Dominio | Subdominio propio (p. ej. `admin.lectorpobre.com`) o dominio distinto | Aislamiento de origen, cookies y CORS; no se enlaza desde la tienda |
| Almacén de datos | Sanity (dataset `production`) vía API de mutaciones | Sin migración de datos; Studio sigue funcionando como respaldo |
| Token de Sanity | Token de escritura **exclusivo del panel**, distinto al de la tienda (que solo escribe comentarios/calificaciones) | Principio de mínimo privilegio; se revoca de forma independiente |
| Autenticación | Hash **bcrypt** en variable de entorno + **JWT** corto (8 h) en cookie `httpOnly`/`Secure`/`SameSite=Strict` | Sin base de datos de usuarios; compatible con serverless |
| Logout (RF-09) | **Invalidación real** mediante lista negra de JTI en Vercel KV con TTL = expiración | Cumple el criterio de aceptación; el token robado deja de ser válido |
| Validación | **Server-side en cada** función `/api/admin/*` (el middleware de Nuxt es solo UX) | Seguridad no depende del cliente |
| Aislamiento ante clientes | Sin enlaces ni código del panel en el bundle de la tienda, `noindex`, `robots.txt` sin pistas, respuesta **404** a no autenticados | Los clientes no pueden descubrir la ruta |
| Reflejo en la tienda | Cada mutación dispara el webhook de rebuild existente (Fase 4 de la tienda) | La tienda se actualiza en < 5 min |
| Gráficas | Librería ligera (p. ej. Chart.js vía `vue-chartjs`) | Sin dependencias pesadas; carga solo en el panel |
| Filtros de subcategorías en tienda | Multi-selección combinable con lógica **AND** (`?cat=stickers&sub=locales,grandes`) sobre `subcategorias[]` *(temática/colección, separada de los atributos físicos de variante)* | Permite cruzar atributos temáticos sin crear subcategorías compuestas ni duplicar dimensiones de variante (`Tamaño`, `Acabado`, `Herraje`) |
| Modelo de Productos Simples y Variantes (`v1.9.0`) | Arreglo embebido `variantes[]` dentro del documento `producto` (`_key` inmutable, `sku`, `nombre`, `atributos[]`, `precio`, `stock`, `activo`, `imagen` opcional con herencia `coalesce(variante.imagen, producto.imagenPrincipal)`) | Soporta productos simples y con subproductos bajo un único esquema, evita duplicar assets de imagen hoy y prepara fotos propias por variante sin migraciones futuras |
| Sincronización de stock con Meta | Integración desacoplada vía **Meta Commerce Manager** en 2 etapas progresivas: (1) Data Feed público programado cada 1 h y (2) Catalog Batch API (`items_batch`) desde `admin-api`, con agrupación de variantes mediante **`item_group_id = producto._id`** | Reconciliación garantizada sin tokens en etapa 1, agrupación limpia de variantes en Instagram/Facebook Shop y actualización casi en tiempo real desde el panel en etapa 2 |
| Importación CSV de stock (puente app SQL) | Flujo en **2 pasos (`preview` → `commit`)** sobre contrato **CSV v2** a nivel de unidad inventariable (`(sanity_id, variant_key)` y `sku` único como alterna), modo absoluto `set` idempotente, agrupación de patches por documento padre con `_rev` y reutilización del parser para futura API REST directa | Permite actualizar múltiples variantes de un mismo producto en una sola mutación atómica sin conflictos 409 entre variantes hermanas y sin transportar binarios por CSV |
| Escaneo de seguridad OWASP | **OWASP ZAP** (Baseline pasivo en PR sobre Preview + API/Active Scan autenticado únicamente contra `staging`, nunca contra `production`) + **OWASP Dependency-Check** (SCA) con reporte SARIF en GitHub Security y Quality Gate de 0 alertas `High`/`Critical` | Detecta inyecciones, fallos de verificación/acceso, cabeceras/cookies débiles y dependencias vulnerables antes de liberar a producción sin riesgo de dañar datos reales |
| V&V | Se **reutiliza** [VyV_LectorPobre.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/VyV_LectorPobre.md) y se extiende con IDs `PC-*` | Una sola fuente de reglas de verificación |

> [!NOTE]
> Los archivos stub de la Fase 1 de la tienda (`api/auth/login.go`, `api/auth/logout/logout.go`, `pages/admin/login.vue`, `layouts/admin.vue`, `middleware/auth.ts`) y las variables `ADMIN_PASSWORD_HASH` / `ADMIN_JWT_SECRET` del `.env.example` son los marcadores reservados para este plan. En la fase P1 se decide si se **migran** a `admin/` (recomendado) o se reutilizan; en ningún caso quedan referenciados desde la tienda.

---

### 3.1 Resolución de Deuda Técnica y TODOs de SonarCloud (Transición Release 1 → Release 2)

Durante el desarrollo del Release 1 (Tienda Online) se introdujeron comentarios `TODO` y handlers stub que SonarCloud/SonarLint identifica como tareas de mantenimiento abiertas. Estos marcadores fueron diseñados deliberadamente para preservar la compilación global del monorepo mientras se posponía la lógica administrativa al Release 2 (ver sección 1.1 y `DEVELOPMENT_GUIDELINES.md` §3.5).

> [!NOTE]
> Se distingue explícitamente entre la **deuda funcional/UX del catálogo** (motor de búsqueda multi-término y manejo de `Enter`, resuelta en **`v1.2.0`** antes del panel) y la **deuda técnica de autenticación y constantes de backend** (listada abajo, resuelta en **`v2.0.0`** durante las fases P1–P3 del panel).

A continuación se detalla la matriz canónica para sanear el 100% de estos issues al ejecutar las fases correspondientes de este plan:

| Issue SonarCloud | Archivo y Línea | Comentario Original | Requisito | Versión y Fase de Resolución | Acción Requerida |
|---|---|---|---|---|---|
| [`AaFemq538vtWdHVNHwwq`](https://sonarcloud.io/project/issues?open=AaFemq538vtWdHVNHwwq&id=Jose-Pablo-Martinez_lectorPobre-catalog) | `api/auth/login.go:6` | `// TODO(RF-08): Implement bcrypt password validation and JWT signing. Issue #8.` | RF-08, RNF-04 | **`v2.0.0` · Fase P2.1** | Reemplazar el handler stub que retorna HTTP 501 por la implementación completa de login con validación bcrypt en tiempo constante, emisión de JWT firmado en cookie `httpOnly` y rate limiting de 5 intentos por IP. Eliminar el comentario `TODO`. |
| [`AaFemq398vtWdHVNHwwi`](https://sonarcloud.io/project/issues?open=AaFemq398vtWdHVNHwwi&id=Jose-Pablo-Martinez_lectorPobre-catalog) | `api/auth/logout/logout.go:2` | `// TODO(RF-09): Implementar invalidación de JWT (expiración corta o denylist en memoria). Issue #9.` | RF-09, RNF-04 | **`v2.0.0` · Fase P2.2** | Reemplazar el handler stub por la invalidación real en Vercel KV insertando el identificador `jti` en la denylist con TTL equivalente a la expiración del token y eliminación de la cookie de sesión. Eliminar el comentario `TODO`. |
| [`AaFemq518vtWdHVNHwwj`](https://sonarcloud.io/project/issues?open=AaFemq518vtWdHVNHwwj&id=Jose-Pablo-Martinez_lectorPobre-catalog) | `pkg/constants/errorcodes.go:3` | `// TODO: Ampliar con códigos adicionales conforme se implementen nuevos handlers en la Fase 5.` | RNF-04 | **`v2.0.0` · Fase P1.1 / P3.1** | Consolidar la estructura canónica `ErrCodes` incorporando los códigos de error específicos del panel administrativo (`TokenExpired`, `TokenRevoked`, `Forbidden`, `RevConflict`) y retirar el comentario preventivo de la Fase 5. |

---

## 4. Arquitectura del Panel

```mermaid
graph LR
    A[Administrador] -->|HTTPS| B[admin.lectorpobre.com<br/>Nuxt panel]
    B -->|JWT en cookie httpOnly| C[Funciones Go /api/admin/*]
    C -->|Token de escritura del panel| D[(Sanity Content Lake)]
    C -->|JTI blacklist| E[(Vercel KV)]
    D -->|Webhook| F[Vercel rebuild de la tienda]
    F --> G[Tienda pública lectorpobre.com]
    H[Clientes] --> G
    H -. sin acceso / 404 .-> B
```

Estructura propuesta dentro del monorepo:

```text
lectorPobre/
├── admin/                    # App Nuxt del Panel de Control (proyecto Vercel propio)
│   ├── pages/                # login, dashboard, productos, categorías, stock, moderación, configuración
│   ├── layouts/              # admin.vue
│   ├── middleware/           # auth.ts (UX), 404 para no autenticados
│   ├── components/           # tablas, formularios, gráficas
│   ├── composables/          # useAdminApi, useAuth, useMetrics
│   └── tests/
├── admin-api/                # Funciones Go /api/admin/* y /api/auth/*
│   ├── auth/                 # login, logout, middleware JWT
│   ├── productos/ categorias/ imagenes/ stock/ config/ moderacion/ metricas/
│   └── pkg/                  # sanity client, jwt, kv, cors, ratelimit
├── sanity/                   # Esquemas compartidos (sin cambios)
└── pnpm-workspace.yaml       # Agrega admin/ y admin-api/
```

---

## Fases Previas al Panel — Deuda Funcional y Mejoras de Catálogo (`v1.2.0` – `v1.4.0`)

Antes de iniciar la construcción del panel administrativo (`v2.0.0`), se resuelven tres bloques evolutivos sobre el catálogo público y Sanity Studio, cada uno versionado y desplegado de forma independiente (`develop` → `main` partiendo desde `v1.1.2`).

---

### Fase P0.0-A (`v1.2.0`) — Mejora del Motor de Búsqueda y UX al Presionar Enter

**Objetivo:** Corregir la explosión de falsos positivos en búsquedas multi-término (por ejemplo, que buscar `"llavero de Dragon lee"` devuelva únicamente los productos de Dragon Lee ordenados por relevancia en lugar de ~92 piezas de otros luchadores) y completar el flujo interactivo al presionar `Enter` para conservar sugerencias útiles e ir directo a los resultados.

**Satisface:** RF-18 (Búsqueda difusa y autocompletado), RF-23 (Sinónimos y palabras clave), RNF-07, RNF-08.

#### Diagnóstico de Causa Raíz (Código Actual)

1. **Explosión OR y ruido en tokens cortos (`composables/search/fuseEngine.ts` L166–L194):** actualmente `search()` tokeniza la consulta, expande sinónimos en un `Set` plano y ejecuta una búsqueda independiente en Fuse.js por cada término, combinando los resultados con `Math.max`. Al buscar `"llavero de Dragon lee"`, el token genérico `"llavero"` arrastra todos los llaveros y el token corto `"lee"` (3 caracteres) con `threshold: 0.35` e `ignoreLocation: true` coincide difusamente con palabras como `"libre"`, `"lleva"` o `"leyenda"` dentro de descripciones de stickers de otros luchadores, produciendo decenas de falsos positivos. Además, `computeFieldWeightBoost` entrega el bono máximo de nombre si coincide *cualquier* token aislado.
2. **Flujo incompleto al presionar `Enter` (`pages/index.vue` L247–L252):** `manejarTecladoBuscador` solo actúa sobre `Enter` cuando el usuario navegó explícitamente con flechas (`indiceSugerenciaActiva >= 0`). Si el usuario escribe una búsqueda y presiona `Enter` directamente, el dropdown queda abierto obstruyendo el catálogo, las sugerencias mostradas desaparecen al perder el foco sin quedar disponibles para refinar, el teclado virtual móvil no se oculta y la vista no se desplaza a los resultados.

#### Cambios a Implementar (`v1.2.0`)

1. **Motor de búsqueda conjuntivo por niveles y corte de relevancia (`composables/search/fuseEngine.ts`, `composables/search/normalize.ts`):**
   - **Pre-filtrado de stopwords:** eliminar artículos y preposiciones (`STOPWORDS_ES`: `"de"`, `"del"`, `"la"`, `"el"`, etc.) antes de construir grupos de búsqueda.
   - **Grupos de sinónimos por token (sin aplanamiento OR global):** conservar la expansión de sinónimos agrupada por cada token fuente de la consulta para evaluar cuántos conceptos distintos de la búsqueda satisface cada producto.
   - **Umbral adaptativo por longitud:** aplicar `threshold: 0.25` para tokens de 4 o más caracteres y **coincidencia exacta de palabra o prefijo (`threshold: 0`, límite de palabra)** para tokens cortos de 3 o menos caracteres (`"lee"`, `"pin"`, `"la"`), evitando falsos positivos contra `"libre"`, `"lleva"` o descripciones largas.
   - **Separación de tokens genéricos vs. tokens de entidad:** clasificar modificadores de formato/categoría (`llavero`, `sticker`, `pin`, `grande`, `pequeno`, `holografico`, `mascara`, `retrato`, `acrilico`) como tokens de contexto, y los nombres propios o términos específicos (`dragon`, `lee`, `esfinge`, `mistico`) como tokens de entidad obligatoria.
   - **Ranking por niveles y umbral de corte (`score >= 0.55`):**
     - **Nivel 1 (Coincidencia total AND):** productos que satisfacen todos los grupos de tokens (ej. `"Llavero de Dragon Lee"` primero).
     - **Nivel 2 (Misma entidad en otro formato):** productos que satisfacen todos los tokens de entidad aunque difiera el tipo de producto (ej. `"Sticker G/GH/P/PH de Dragon Lee"`), mostrados inmediatamente después de los exactos.
     - **Descarte de ruido:** excluir productos que solo coincidan con el término genérico (`"llavero"`) o con coincidencias débiles aisladas en `descripcionNorm`.
   - **Bonificación proporcional en `computeFieldWeightBoost`:** escalar el puntaje de campo según el porcentaje de grupos de consulta cubiertos (`coverageRatio`), impidiendo que coincidir con una sola palabra genérica empate con una coincidencia completa.
2. **Confirmación de búsqueda con `Enter` y persistencia de sugerencias (`pages/index.vue`, `composables/search/useSearch.ts`):**
   - Si `indiceSugerenciaActiva >= 0`: `Enter` aplica la sugerencia resaltada y cierra el dropdown.
   - Si `indiceSugerenciaActiva === -1`: `Enter` ejecuta `ev.preventDefault()`, guarda un *snapshot* de las sugerencias relevantes actuales en estado reactivo (`sugerenciasConfirmadas`), cierra el listbox desplegable, aplica `blur()` al `<input>` para ocultar el teclado en móvil, hace scroll suave hacia el grid de productos (`#catalog-results-grid`), dispara `trackSearch` de inmediato cancelando el debounce pendiente y sincroniza `?q=<consulta>` en la URL con `router.replace`.
   - **Chips de sugerencias guardadas:** debajo de la barra de búsqueda, mientras exista una búsqueda confirmada con `Enter`, renderizar las `sugerenciasConfirmadas` (categorías o productos relacionados) como chips interactivos de un clic para navegar directo al producto o refinar sin perder el contexto.
   - Al ejecutar `limpiarBusqueda()`, vaciar `searchQuery`, limpiar `sugerenciasConfirmadas` y remover `?q` de la URL.

#### Tests (`v1.2.0` — Modelo en V)

| Sección | Tests | Origen |
|---|---|---|
| Motor de Búsqueda | `PC-UT-SRCH-01` (`"llavero de Dragon lee"` devuelve primero `Llavero de Dragon Lee` y luego solo productos de Dragon Lee, cero piezas de otros luchadores), `PC-UT-SRCH-02` (tokens cortos `<= 3` caracteres no hacen match espurio con palabras como `"libre"` en descripciones), `PC-UT-SRCH-03` (tolerancia a typos y sinónimos sigue activa, ej. `"yavero mistco"`) | Nuevos |
| UX Barra y Enter | `PC-ST-SRCH-01` (al presionar `Enter` sin selección activa se cierra el dropdown, se conservan visibles las sugerencias relacionadas guardadas, se sincroniza `?q=` y se muestran los resultados en pantalla) | Nuevos |

#### Verificación y Controles (`v1.2.0`)

- [ ] Búsqueda `"llavero de Dragon lee"` devuelve exclusivamente productos relacionados con Dragon Lee priorizando el llavero
- [ ] Presionar `Enter` cierra el dropdown, mantiene visibles las sugerencias guardadas como chips, oculta teclado móvil y desplaza a resultados
- [ ] Sin regresiones en tolerancia a acentos, typos razonables ni expansión de sinónimos (`useSearch.test.ts` + nuevos `PC-UT-SRCH-*` en verde)
- [ ] Commit sugerido: `feat(search): improve multi-token relevance ranking and commit search on Enter [RF-18, RF-23]`

---

### Fase P0.0-B (`v1.3.0`) — Subcategorías Jerárquicas en Sanity y Catálogo

**Objetivo:** Extender el modelo de datos en Sanity y la navegación del catálogo para soportar subcategorías jerárquicas vinculadas a categorías principales. Esto permite organizar de manera intuitiva nuevas líneas de productos de temáticas variadas (arte botánico, cultura pop diversa, artesanías locales, papelería de autor, etc.) sin depender de la lucha libre como eje único y dejando lista la taxonomía que administrará el panel de control.

**Satisface:** RF-04 (Filtrado por categoría y navegación en catálogo — ampliado), RF-13 (Gestión de catálogo).

#### Principio de No-Migración y Coexistencia con Etiquetas (`palabrasClave`)

> [!IMPORTANT]
> **Las subcategorías y las etiquetas son conceptos complementarios con propósitos técnicos distintos; NO se realiza migración de etiquetas a subcategorías:**
> 1. **Etiquetas (`palabrasClave`):** Siguen siendo términos libres no jerárquicos (vocabulario abierto). Se utilizan exclusivamente para:
>    - Ponderación en el motor de búsqueda difusa Fuse.js (`palabrasClaveNorm`).
>    - Expansión de sinónimos (`DEFAULT_SYNONYM_GROUPS`).
>    - Cálculo vectorial de similitud por contenido TF-IDF para piezas recomendadas (`SimilarProducts`).
> 2. **Subcategorías:** Representan una taxonomía estructurada y formal (vocabulario cerrado). Pertenecen obligatoriamente a una categoría principal padre (ej. Categoría: *Llaveros* → Subcategoría: *Acrílico*, *Resina*, *Locales*) y se utilizan exclusivamente para:
>    - Navegación visual y filtrado facetado en la interfaz de la tienda.
>    - Organización administrativa formal en el futuro panel de control.

#### Tareas (`v1.3.0`)

1. **Esquema de Sanity (`sanity/schemaTypes/subcategory.ts`):**
   - Definir documento `subcategoria` con campos: `nombre` (string, requerido), `slug` (slug generado desde nombre, requerido), `categoriaPadre` (referencia estricta a `categoria`, requerida), `descripcion` (texto opcional) y `orden` (número para ordenamiento determinista en menú).
   - Actualizar `sanity/schemaTypes/product.ts` agregando el campo opcional `subcategoria` como referencia a `subcategoria`, con filtro GROQ condicionado a que su categoría padre coincida con la categoría seleccionada en el producto (`options.filter: 'categoriaPadre._ref == $categoriaId'`).
2. **Consultas GROQ y Tipos TypeScript (`types/sanity.ts`, `composables/useCatalog.ts`):**
   - Incorporar interfaz `Subcategoria` en `types/sanity.ts` y actualizar `Producto` con `subcategoria?: { nombre: string; slug: { current: string } }`.
   - Crear consulta `CATALOG_SUBCATEGORIES_QUERY` y actualizar `PRODUCTO_GROQ_FIELDS` con `subcategoria->{nombre, slug, "categoriaPadreSlug": categoriaPadre->slug.current}`.
3. **Navegación y Filtrado en Frontend (`pages/index.vue`, `composables/useCatalog.ts`):**
   - Extender `useCatalog.ts` con estado reactivo `subcategoriaSeleccionada` y lógica de filtrado bidimensional (productos que coincidan con la categoría activa y, si aplica, con la subcategoría activa).
   - Al seleccionar una categoría principal en la barra superior de filtros, renderizar un segundo nivel de chips/pills contextuales con las subcategorías correspondientes y el chip `"Todas"`.
   - Limpiar automáticamente `subcategoriaSeleccionada` al cambiar de categoría principal o al ejecutar una búsqueda difusa libre.
4. **Ficha de Detalle de Producto (`pages/product/[slug].vue`):**
   - Actualizar el encabezado y las migas de pan Schema.org (`BreadcrumbList`) para reflejar la jerarquía: `Catálogo › Categoría › Subcategoría › Producto`.

#### Tests (`v1.3.0` — Modelo en V)

| Sección | Tests | Origen |
|---|---|---|
| Esquema y Filtros | `PC-UT-SUB-01` (validación de campos obligatorios y referencia `categoriaPadre` en `subcategoria`), `PC-IT-SUB-01` (filtrado bidimensional categoría + subcategoría en `useCatalog.ts` y limpieza al cambiar de categoría padre) | Nuevos |

#### Verificación y Controles (`v1.3.0`)

- [ ] Esquema `subcategoria` desplegado en Sanity con validación estricta de `categoriaPadre`
- [ ] Slugs de subcategorías sanitizados con regex cerrada `^[a-z0-9]+(?:-[a-z0-9]+)*$` evitando inyección de caracteres especiales (`M-2`)
- [ ] Consultas GROQ 100% parametrizadas con `$params` para subcategorías, sin concatenación dinámica de strings (`M-3`)
- [ ] Filtrado bidimensional en tienda verificado: la selección de subcategorías solo muestra piezas que pertenecen a la categoría padre activa
- [ ] Búsqueda difusa y recomendaciones por etiquetas (`palabrasClave`) operan con total normalidad sin degradación ni mezcla funcional
- [ ] Commit sugerido: `feat(catalog): add hierarchical subcategories in Sanity and storefront [RF-04, RF-13]`

---

### Fase P0.0-C (`v1.4.0`) — Ordenación Dinámica Configurable y Filtros de Rango de Precio

**Objetivo:** Incorporar un sistema de ordenación dinámica configurable desde Sanity (con fallback aleatorio por defecto) y controles de ordenación y presupuesto por rango de precios directamente en la barra de filtros del catálogo para el cliente.

**Satisface:** RF-01 (Listado en catálogo), RF-04 (Navegación en catálogo — ampliado), RF-15/RF-16 (Configuración global de catálogo).

#### Sistema de Ordenación Dinámica (Sanity + Cliente)

1. **Definición en Sanity (`sanity/schemaTypes/globalConfig.ts`):**
   - Agregar campo `criterioOrdenDefault` (string con lista cerrada de opciones) en `configuracionGlobal`:
     - `'aleatorio'` (**Valor por defecto** si el administrador no define ninguno o queda en blanco).
     - `'recientes'` (Novedades: `_createdAt desc`).
     - `'alfabetico_asc'` (Nombre A - Z: comparación lexicográfica completa en español `localeCompare('es')`, ordenando carácter por carácter de tal forma que *"Llavero Místico"* preceda a *"Llavero Xibalba"*).
     - `'alfabetico_desc'` (Nombre Z - A).
     - `'precio_asc'` (Precio: menor a mayor).
     - `'precio_desc'` (Precio: mayor a menor).
2. **Inicialización y Control del Cliente en la Tienda (`pages/index.vue`, `composables/useCatalog.ts`):**
   - La tienda lee `configGlobal.criterioOrdenDefault` y arranca con ese orden (fallback automático a `'aleatorio'` si no está configurado).
   - Para el criterio aleatorio, se genera una semilla SSR sincronizada (`useState('catalogo-sort-seed')`) para evitar *hydration mismatch* entre servidor y cliente.
   - En la interfaz del catálogo, junto a los filtros de categorías, se incorpora un menú desplegable accesible (`<select>` estilizado o listbox) con la etiqueta `"Ordenar por:"`, ofreciendo al cliente las 6 opciones completas para que pueda alternar libremente su preferencia de vista.
   - El cambio de orden recalcula reactivamente `productosPaginados` y reinicia la paginación a `paginaActual = 1`.

#### Filtros de Rango de Precio por Presupuesto

1. **Lógica en Composable (`composables/useCatalog.ts`):**
   - Variables reactivas: `filtroPrecioPreset` (`'todos' | 'lt50' | 'lt100' | 'lt200' | 'custom'`) y rango manual `precioMin` / `precioMax`.
   - Integración conjuntiva (AND) en `productosFiltrados`: además de coincidir con la búsqueda, categoría y subcategoría, el precio del producto debe cumplir `precio >= (precioMin ?? 0) && precio <= (precioMax ?? Infinity)`.
2. **Componente de Filtro de Precios en Tienda (`pages/index.vue`):**
   - Selector visual de presupuesto ubicado junto a los controles de navegación con dos modalidades:
     - **Presets rápidos de un clic:** *Cualquier precio* (sin restricción), *Menos de \$50 MXN* (`precio <= 50`), *Menos de \$100 MXN* (`precio <= 100`) y *Menos de \$200 MXN* (`precio <= 200`).
     - **Rango personalizado:** campos de entrada numéricos para precio mínimo y máximo (`De $X a $Y`) con botón de aplicar y validación en cliente (`X >= 0` y `Y >= X`).
   - Botón de limpieza rápida para reiniciar el filtro de precio a *Cualquier precio*.

#### Tests (`v1.4.0` — Modelo en V)

| Sección | Tests | Origen |
|---|---|---|
| Ordenación Catálogo | `PC-UT-ORD-01` (orden alfabético completo A-Z y Z-A comparando strings completos con `localeCompare`), `PC-UT-ORD-02` (orden por precio ascendente/descendente), `PC-UT-ORD-03` (orden aleatorio determinista mediante semilla SSR), `PC-UT-ORD-04` (fallback a aleatorio cuando `criterioOrdenDefault` es nulo o indefinido) | Nuevos |
| Filtro de Precios | `PC-UT-PRC-01` (filtrado por presets `< $50`, `< $100`, `< $200`), `PC-UT-PRC-02` (filtrado por rango personalizado min/max), `PC-UT-PRC-03` (validación y descarte de precios negativos o rangos invertidos) | Nuevos |
| Integración Combinada | `PC-IT-CAT-01` (filtrado simultáneo búsqueda + categoría + subcategoría + rango de precio + ordenación en `useCatalog.ts`), `PC-IT-CAT-02` (convivencia total y no interferencia con búsqueda difusa y sinónimos de etiquetas) | Nuevos |
| Interfaz Tienda | `PC-ST-CAT-01` (renderizado y conmutación de dropdown de orden y selector de presupuesto en `pages/index.vue`) | Nuevos |

#### Verificación y Controles (`v1.4.0`)

- [ ] Valores de ordenación restringidos a una lista blanca cerrada (`aleatorio`, `recientes`, `alfabetico_asc`, `alfabetico_desc`, `precio_asc`, `precio_desc`); cualquier valor desconocido aplica fallback a `aleatorio`
- [ ] Filtros de precios sanitizados validando números finitos `>= 0`; prevención de inyección o valores `NaN`/negativos (`V-08`)
- [ ] Semilla SSR de orden aleatorio verificada sin *hydration mismatch* en consola de Nuxt
- [ ] Commit sugerido: `feat(catalog): add configurable dynamic sorting and budget price filters [RF-01, RF-04, RF-15]`

---

### P0.0-BP — Buenas Prácticas de Programación para Mejoras Previas al Panel (`v1.2.0` – `v1.4.0`)

Para garantizar mantenibilidad, rendimiento en cliente y cumplimiento estricto de `DEVELOPMENT_GUIDELINES.md`, toda implementación de las fases `P0.0-A`, `P0.0-B` y `P0.0-C` debe respetar los siguientes lineamientos técnicos:

1. **Relevancia y Rendimiento en Búsqueda Difusa (Fuse.js + TypeScript):**
   - **Pre-filtrado de stopwords y umbral estricto:** eliminar artículos/preposiciones antes de buscar en Fuse.js y mantener `threshold` entre `0.2` y `0.3` para términos de 4 o más caracteres, exigiendo coincidencia exacta o de prefijo (`threshold: 0`) en tokens cortos (`<= 3` caracteres) para evitar falsos positivos masivos.
   - **Agrupación conjuntiva sin explosión OR:** expandir sinónimos por cada concepto/token original en lugar de mezclar todos los términos en un único conjunto OR plano; aplicar un *score cutoff* mínimo determinista antes de regresar resultados.
   - **Motor puro desacoplado:** `fuseEngine.ts` y `normalize.ts` deben mantenerse libres de APIs de Vue/DOM para permitir pruebas unitarias rápidas, deterministas y sin mocks complejos.
2. **UX de Buscador, Accesibilidad WAI-ARIA y Sincronización de URL (Vue 3 / Nuxt 3):**
   - **Patrón WAI-ARIA Editable Combobox:** conservar y completar `role="combobox"`, `aria-autocomplete="list"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, `role="listbox"` y `role="option"` conforme a la guía WAI-ARIA APG, gestionando `ArrowDown`, `ArrowUp`, `Enter` y `Escape` de forma consistente.
   - **Historial limpio con `router.replace`:** sincronizar la búsqueda confirmada (`?q=`) y filtros activos mediante `router.replace` (nunca `router.push` por cada tecla) para no contaminar el historial de navegación del botón *Atrás*.
   - **Limpieza de temporizadores y eventos:** cancelar cualquier `setTimeout` de debounce pendiente en `onBeforeUnmount` y al confirmar búsqueda con `Enter` para evitar eventos analíticos duplicados o fugas de memoria.
3. **Seguridad de Hidratación SSR y Estado Reactivo Inmutable:**
   - **Cero discrepancias SSR/CSR (*Hydration Mismatch*):** cualquier valor no determinista utilizado en el render inicial (como la semilla de ordenamiento aleatorio) debe nacer dentro de `useState()` de Nuxt para que servidor y cliente hidraten el mismo orden exacto.
   - **Ordenamiento y filtrado inmutables:** no mutar arreglos reactivos fuente in-place (`Array.prototype.sort` directo sobre `productos.value`); operar siempre sobre copias (`[...lista].sort(...)` o `.toSorted()`) en `computed` puros encadenados (`búsqueda → categoría/subcategoría → precio → orden → paginación`).
4. **Calidad de Código, SonarQube y Validación Defensiva:**
   - **Funciones pequeñas y SRP:** extraer funciones auxiliares puras (por ejemplo, `evaluarCoberturaGrupos`, `aplicarFiltroPrecio`, `compararProductos`) con baja complejidad ciclomática y retornos tempranos.
   - **Validación defensiva de query params:** validar `?q=`, `?sort=`, `?min=` y `?max=` al leer de `useRoute().query` usando listas blancas cerradas, acotando longitud de strings y verificando `Number.isFinite` y límites no negativos antes de aplicarlos.
   - **Expresiones regulares lineales:** evitar patrones regex con backtracking superlineal (regla aplicada tras el saneamiento en `useStructuredData.ts`); preferir manipulaciones de strings en tiempo lineal cuando aplique.

---

## 4.1 Puntos Críticos de Vulnerabilidad, Prevención de Backdoors y Buenas Prácticas de Seguridad del Panel (`v2.0.0`)

Al construir el Panel de Administración propio (`admin/` + `admin-api/`), cualquier falla de diseño en autenticación, autorización o cadena de suministro comprometería todo el contenido en `production` de Sanity. La siguiente matriz mapea los **puntos críticos de ataque (OWASP Top 10 / OWASP API Security Top 10 2023)**, las **malas prácticas prohibidas** y los **controles obligatorios** para esta arquitectura (`Nuxt 3 + Vercel Serverless + Go + Sanity + CI/CD`):

| Área Crítica | Vector de Ataque / Riesgo | Mala Práctica a Evitar | Control Obligatorio en `v2.0.0` (Dónde aplica) |
|---|---|---|---|
| **Autenticación y Sesión (`API2:2023`)** | Secuestro de token por XSS, ataque de algoritmo `alg: none`, enumeración de usuario o tokens revocados que siguen funcionando | Guardar JWT en `localStorage`/`sessionStorage`; aceptar cualquier algoritmo en `jwt.Parse`; omitir denylist o permitir acceso si Redis/KV falla | Cookie `__Host-admin_session` (`HttpOnly; Secure; SameSite=Strict; Path=/`); `jwt.WithValidMethods([]string{"HS256"})`; secreto CSPRNG `>= 32` bytes; `subtle.ConstantTimeCompare` + bcrypt dummy anti-timing; revocación de `jti` en Vercel KV en modo **Fail-Closed** (**P2**) |
| **Autorización y Mass Assignment (`API1 / API3 / API5:2023`)** | Llamadas directas por `curl`/Postman a `/api/admin/*` saltándose la UI de Nuxt; sobrescritura de `_type`, `global-config` o contadores `ratingSum`/`ratingCount` | Confiar solo en `middleware/auth.ts` de Nuxt; deserializar JSON a `map[string]any` y reenviarlo directo a Sanity; omitir validación de `_type` objetivo | Middleware Go `RequireAdmin` obligatorio en **cada** endpoint; DTOs tipados en Go con `json.Decoder` + `DisallowUnknownFields()`; validación de `_id` (`^[A-Za-z0-9_-]{1,100}$`), `_type` esperado y control de revisión `_rev` (**P2, P3**) |
| **CSRF y Aislamiento de Origen** | Peticiones forjadas desde sitios externos aprovechando que la cookie de sesión viaja automáticamente | Usar `Access-Control-Allow-Origin: *` con credenciales o aceptar peticiones `POST/PATCH/DELETE` sin validar `Origin` | Política multicapa: `SameSite=Strict` + verificación estricta `Origin == ALLOWED_ORIGIN` + exigencia de `Content-Type: application/json` (o cabecera custom) + CORS cerrado con `Vary: Origin` (**P0, P2, P3**) |
| **Inyección (GROQ, Blind Stored XSS, CSS, SSRF y Archivos)** | Inyección de filtros GROQ; cliente público deja comentario con `<script>` que se ejecuta al moderar (*Blind Stored XSS*); SVG con `<script>` disfrazado de `.png`; SSRF vía hook de rebuild o métricas | Concatenar `fmt.Sprintf` en queries GROQ; renderizar comentarios con `v-html`; confiar en extensión/MIME del cliente al subir fotos; aceptar URL de webhook desde el body | 100% queries GROQ con `$params`; prohibición total de `v-html` (usar `{{ texto }}`); validación de *magic bytes* (`http.DetectContentType`) bloqueando `image/svg+xml` y HTML; regex estricta en colores hex y URLs `https://`; URLs externas (`STORE_REBUILD_HOOK_URL`, Plausible API) leídas únicamente de entorno servidor (**P3, P4, P5, P6**) |
| **Abuso de Recursos y DoS Serverless (`API4:2023`)** | Fuerza bruta al login, saturación de memoria con payloads grandes, falsificación de IP con `X-Forwarded-For` o reconstrucciones masivas en Vercel | Leer la IP de `X-Forwarded-For` sin validar; omitir límites de body; disparar deploy hook en cada clic sin enfriamiento | `http.MaxBytesReader` (8 KB login, 64 KB JSON, 5 MB imágenes); rate limiting atómico en KV usando exclusivamente `X-Vercel-Forwarded-For`; contraseñas `<= 72` bytes para bcrypt; paginación acotada (`[0...100]`) y cooldown de 5 min en webhooks (**P2, P3, P6**) |
| **Prevención de Backdoors, Shadow APIs y Supply Chain (CI/CD)** | Puertas traseras ocultas (`SKIP_AUTH`, cabeceras mágicas); rutas admin expuestas en `lectorpobre.vercel.app`; paquetes comprometidos en npm/Go o GitHub Actions mutables | Dejar banderas de bypass para pruebas/dev; olvidar excluir `admin-api/` en la tienda pública; usar `@v4` en Actions sin SHA; exponer tokens en logs o PRs | Cero bypasses en código; revisión obligatoria en PR + SAST (SonarCloud); `.vercelignore` de tienda excluyendo `admin/`, `admin-api/` y `api/auth`; GitHub Actions fijados por **commit SHA completo** con `permissions: contents: read`; `pnpm install --frozen-lockfile`, `pnpm audit`, `go.sum` + `govulncheck` + `gitleaks`; registro de auditoría (*Audit Log*) sin secretos y rotación de `SANITY_ADMIN_WRITE_TOKEN` (**P0, P1, P7**) |

> [!WARNING]
> **5 Anti-Patrones Prohibidos en la Implementación del Panel (`v2.0.0`):**
> 1. **Cero puertas traseras o bypass de desarrollo:** prohibido incluir variables como `DISABLE_AUTH`, cabeceras secretas (`X-Debug-Admin`) o credenciales fijas de respaldo.
> 2. **Cero `v-html` en moderación:** todo contenido generado por usuarios finales debe renderizarse como texto plano interpolado.
> 3. **Cero `map[string]any` sin tipado hacia Sanity:** toda mutación debe pasar por structs Go estrictos con `DisallowUnknownFields()`.
> 4. **Cero `localStorage` para sesión y cero CORS `*`:** la sesión vive únicamente en cookie `__Host-` y los orígenes permitidos deben ser explícitos.
> 5. **Cero dependencias o Actions sin fijar:** prohibido instalar dependencias con scripts de post-instalación sin auditar o usar tags móviles en GitHub Actions críticos.

---

## Fase P0 — Prerrequisitos y Aislamiento

**Objetivo:** Preparar la infraestructura aislada antes de escribir código.

**Satisface:** RNF-04 (seguridad) · ERS tema abierto de protección de acceso

### P0.1 Acciones manuales

1. Definir el dominio/subdominio del panel y configurarlo en DNS.
2. Crear un **segundo proyecto en Vercel** apuntando al mismo repositorio con *Root Directory* `admin/`.
3. Crear en Sanity un **token de escritura nuevo** (rol Editor) exclusivo del panel.
4. Crear una base **Vercel KV** (o Upstash Redis) para la lista negra de JTI y el contador de intentos.
5. Generar secretos: hash bcrypt de la contraseña (costo ≥ 12) y `ADMIN_JWT_SECRET` de ≥ 32 bytes aleatorios.

### P0.2 Variables de entorno del proyecto del panel

| Variable | Ambiente | Valor |
|---|---|---|
| `NUXT_PUBLIC_SANITY_PROJECT_ID` | All | ID del proyecto Sanity |
| `NUXT_PUBLIC_SANITY_DATASET` | Production / Preview | `production` / `staging` |
| `SANITY_ADMIN_WRITE_TOKEN` | All | Token de escritura exclusivo del panel (nunca compartido con `SANITY_REVIEWS_TOKEN` de la tienda — `V-10`) |
| `ADMIN_USER` | All | Nombre de usuario del administrador |
| `ADMIN_PASSWORD_HASH` | All | Hash bcrypt (costo ≥ 12) |
| `ADMIN_JWT_SECRET` | All | Secreto del JWT (≥ 32 bytes CSPRNG en hex/base64) |
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` | All | Vercel KV |
| `STORE_REBUILD_HOOK_URL` | Production | Deploy Hook de la tienda |
| `ALLOWED_ORIGIN` | Production / Preview | `https://admin.lectorpobre.com` (prohibido usar `*`; en Preview usar origen exacto o validación estricta `https://*-*.vercel.app` — `V-09`) |
| `POS_SYNC_ENABLED` | All *(Fase P6.5-C Fase 2, opcional)* | `true` / `false` — Feature flag para habilitar endpoint máquina-a-máquina directo desde la app móvil/PC SQL |
| `POS_SYNC_API_TOKEN` | Production / Preview *(Fase P6.5-C Fase 2, opcional)* | Token rotativo dedicado (`>= 32` bytes CSPRNG) para sincronización directa desde app SQL sin sesión de navegador (nunca compartido con Sanity ni `NUXT_PUBLIC_*`) |
| `META_SYNC_ENABLED` | All *(Fase P6.5, opcional)* | `true` / `false` — Feature flag para activar o desactivar la sincronización push hacia Meta |
| `META_CATALOG_ID` | Production / Preview *(Fase P6.5, opcional)* | ID numérico del catálogo en Meta Commerce Manager (`^\d{5,30}$`) |
| `META_SYSTEM_USER_TOKEN` | Production / Preview *(Fase P6.5, opcional)* | Token permanente de System User con permiso `catalog_management`, estrictamente en servidor (`V-10`) |
| `META_GRAPH_API_VERSION` | All *(Fase P6.5, opcional)* | Versión objetivo de Graph API (ej. `v22.0`), validada con `^v\d+\.\d+$` para facilitar rotación anual |

### P0.3 Verificación y Controles de Seguridad

- [ ] Subdominio resuelve y sirve HTTPS válido
- [ ] Proyecto Vercel del panel separado del de la tienda y con **Vercel Authentication (Deployment Protection)** activo en entornos Preview (`M-9`)
- [ ] Token `SANITY_ADMIN_WRITE_TOKEN` distinto a `SANITY_REVIEWS_TOKEN` de la tienda; ninguno aparece en el repositorio ni en variables `NUXT_PUBLIC_*` (`V-10`)
- [ ] `ADMIN_JWT_SECRET` generado con CSPRNG (≥ 32 bytes) y `ALLOWED_ORIGIN` sin comodines `*` en producción (`V-09`)
- [ ] KV accesible desde una función de prueba con credenciales exclusivas de servidor

---

## Fase P1 — Scaffolding del Panel

**Objetivo:** Crear la aplicación del panel, su CI y sus convenciones.

**Satisface:** RNF-04 · DEVELOPMENT_GUIDELINES

### P1.1 Tareas

1. Crear `admin/` con Nuxt 3 + TypeScript + Tailwind, reutilizando `tailwind.config.ts` y los tipos de `types/sanity.ts` (vía alias de workspace).
2. Actualizar `pnpm-workspace.yaml` con `admin/` y `admin-api/`.
3. Decidir el destino de los stubs de la Fase 1 de la tienda y retirarlos del `ignore` de `nuxt.config.ts` solo si permanecen en el proyecto de la tienda (ver [Solucion_Error_Vite_EPIPE_Optimizacion_Watcher.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/Solucion_Error_Vite_EPIPE_Optimizacion_Watcher.md)).
4. Cabeceras globales en `admin/vercel.json`: `X-Robots-Tag: noindex, nofollow`, CSP estricta (`default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'`), `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer` y `Cache-Control: no-store` en `/api/(.*)` (`V-13`).
5. `robots.txt` del panel con `Disallow: /` y **sin** mencionar rutas; mantener en el `.vercelignore` de la tienda pública la exclusión de `admin/`, `admin-api/` y `api/auth` para evitar exponer rutas administrativas en el dominio de clientes (`V-12`).
6. GitHub Actions: lint, typecheck, pruebas unitarias del panel y flujo base `.github/workflows/admin-security-owasp.yml` para escaneos **OWASP ZAP** y **OWASP Dependency-Check**; fijar versiones exactas de dependencias críticas y Actions por SHA completo, declarar `permissions: contents: read` y verificar `SHA-256` de cualquier binario descargado en CI (`V-14`).
7. Saneamiento de constantes globales: depurar `pkg/constants/errorcodes.go` agregando los códigos de error requeridos por el panel administrativo (`TokenExpired`, `TokenRevoked`, `Forbidden`, `RevConflict`) y retirar el comentario preventivo `TODO` de la Fase 5 ([SonarCloud `AaFemq518vtWdHVNHwwj`](https://sonarcloud.io/project/issues?open=AaFemq518vtWdHVNHwwj&id=Jose-Pablo-Martinez_lectorPobre-catalog)).

### P1.2 Verificación y Controles de Seguridad

- [ ] `pnpm --filter admin dev` levanta el panel en un puerto distinto a la tienda
- [ ] Build del panel sin errores y sin importar código de la tienda pública
- [ ] El bundle y el despliegue de la tienda pública **no contienen** ninguna referencia al panel ni exponen `/api/auth/*` o `/api/admin/*` (`grep` de CI + `.vercelignore` — `V-12`)
- [ ] Cabeceras `Cache-Control: no-store` en `/api/*` y `frame-ancestors 'none'` verificadas (`V-13`)
- [ ] CI del panel en verde con permisos mínimos y verificación de integridad SHA-256 (`V-14`)
- [ ] Commit: `feat(admin): scaffold control panel app with isolated deployment`

---

## Fase P2 — Autenticación y Seguridad de Acceso

**Objetivo:** Implementar el acceso protegido al panel.

**Satisface:** RF-08, RF-09, RF-10 · RNF-04

### P2.1 Login (RF-08) — `POST /api/auth/login`

1. Recibe `{ usuario, password }` limitando el body a `8 KB` (`http.MaxBytesReader`) con `DisallowUnknownFields()` y rechazando contraseñas de más de 72 bytes (límite de `bcrypt` para prevenir truncamiento o DoS criptográfico — `V-09`).
2. Compara `usuario` contra `ADMIN_USER` con `subtle.ConstantTimeCompare` y valida siempre `password` con `bcrypt.CompareHashAndPassword` contra `ADMIN_PASSWORD_HASH` (o contra un hash bcrypt dummy precomputado si el usuario no coincide), garantizando tiempo de respuesta idéntico y evitando enumeración de usuario por *timing attack*.
3. Genera JWT (`HS256`) con `jti` (UUID v4 criptográfico), `sub`, `iss: "lectorpobre-admin"`, `aud: "lectorpobre-admin-api"`, `iat` y `exp` = 8 h, firmado con `ADMIN_JWT_SECRET` (fallando cerrado si el secreto tiene menos de 32 bytes — `V-01`).
4. Lo entrega en **cookie** `__Host-admin_session` con atributos `HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`.
5. Error: `{ ok: false, error: "credenciales inválidas" }` genérico, **sin revelar si el usuario existe**.
6. **Bloqueo por intentos:** tras 5 fallos por IP (leída exclusivamente de `X-Vercel-Forwarded-For`, nunca de `X-Forwarded-For` manipulable — `V-09`) o tras 15 fallos globales sobre la cuenta en ventana de 15 min, responde 429 (contador atómico en KV).
7. **Resolución SonarCloud:** Reemplaza el stub de `api/auth/login.go` y elimina el comentario `TODO(RF-08)` ([SonarCloud `AaFemq538vtWdHVNHwwq`](https://sonarcloud.io/project/issues?open=AaFemq538vtWdHVNHwwq&id=Jose-Pablo-Martinez_lectorPobre-catalog)).

### P2.2 Logout (RF-09) — `POST /api/auth/logout`

1. Inserta el `jti` en KV con TTL igual al tiempo restante del token y borra la cookie (`Max-Age=-1`). Toda petición posterior con ese token es rechazada (401). Si la escritura en KV falla, responde 500 sin confirmar cierre falso.
2. **Resolución SonarCloud:** Reemplaza el stub de `api/auth/logout/logout.go` y elimina el comentario `TODO(RF-09)` ([SonarCloud `AaFemq398vtWdHVNHwwi`](https://sonarcloud.io/project/issues?open=AaFemq398vtWdHVNHwwi&id=Jose-Pablo-Martinez_lectorPobre-catalog)).

### P2.3 Middleware (RF-10)

- **Nuxt (UX):** redirige a `/login` si no hay sesión.
- **Go (seguridad real):** `RequireAdmin` valida en **cada** función `/api/admin/*`:
  1. Algoritmo de firma restringido estrictamente a `HS256` (`jwt.WithValidMethods([]string{"HS256"})`) para bloquear ataques de confusión de algoritmo (`alg: none`).
  2. Claims obligatorios (`exp`, `iss`, `aud`, `jti`) y ausencia del `jti` en la denylist de KV (**política Fail-Closed**: si KV no responde o da error, se rechaza el acceso con 503/401, nunca se permite por defecto).
  3. Verificación CSRF en métodos de mutación (`POST`, `PATCH`, `DELETE`): la cabecera `Origin` debe estar presente y coincidir exactamente con `ALLOWED_ORIGIN`.
  4. Prohibido incluir banderas o cabeceras de bypass de autenticación para entornos de prueba o desarrollo.
- **Ocultamiento:** las rutas protegidas responden **404** (no 401/redirect revelador) a visitantes sin cookie válida; solo `/login` es visible y no se indexa.

### P2.4 Tests (Modelo en V)

| Sección | Tests | Origen |
|---|---|---|
| P2.1 login | ST-18, ST-19, PC-UT-01 (credenciales válidas → JWT), PC-UT-02 (error genérico), PC-UT-03 (bloqueo por intentos) | VyV §5.6 + nuevos |
| P2.2 logout | PC-UT-04 (JTI en lista negra), PC-IT-01 (token invalidado devuelve 401) | nuevos |
| P2.3 middleware | ST-20 (`/admin` sin token), ST-21 (JWT expirado), PC-SEC-01 (rutas protegidas devuelven 404 a anónimos) | VyV §5.6 + nuevos |

### P2.5 Verificación y Controles de Seguridad

- [ ] Login correcto emite cookie `__Host-admin_session` (`HttpOnly; Secure; SameSite=Strict`) y entra al panel (UAT-11)
- [ ] Credenciales incorrectas o usuario inexistente tardan el mismo tiempo (sin *timing leak*) y devuelven mensaje genérico (RF-08)
- [ ] Tokens con `alg: none` o algoritmo distinto a `HS256` son rechazados inmediatamente
- [ ] Logout invalida el token de inmediato en KV y si KV falla el middleware aplica *Fail-Closed* (RF-09)
- [ ] Peticiones `POST/PATCH/DELETE` con `Origin` distinto a `ALLOWED_ORIGIN` son bloqueadas con 403 (anti-CSRF)
- [ ] Acceso sin sesión no revela el panel (RF-10, NF-10) y el JWT expira a las 8 h
- [ ] Eliminados los comentarios TODO de autenticación en `login.go` y `logout.go` (cerrando issues de SonarCloud `AaFemq538vtWdHVNHwwq` y `AaFemq398vtWdHVNHwwi`)
- [ ] Commit: `feat(auth): implement admin login/logout with JWT, KV blacklist and protected routes [RF-08, RF-09, RF-10, RNF-04]`

---

## Fase P3 — API de Administración (Go)

**Objetivo:** Capa segura que concentra todas las mutaciones hacia Sanity.

**Satisface:** RF-11 a RF-16 (base) · RNF-04

### P3.1 Tareas

1. Cliente Sanity en Go (`pkg/sanity`) que usa **solo** `SANITY_ADMIN_WRITE_TOKEN`; el token nunca se expone al navegador.
2. **Prevención de inyección GROQ y Mass Assignment:**
   - **Prohibido concatenar strings en consultas GROQ** (equivalente a inyección SQL en Sanity). Toda consulta o filtro dinámico debe usar exclusivamente parámetros tipados (`$id`, `$slug`, `$estado`) en el mapa `params`, y los campos de ordenamiento deben validarse contra una lista blanca cerrada en Go (`M-3`).
   - Deserializar cuerpos JSON con `json.Decoder` + `DisallowUnknownFields()` sobre structs tipados en un solo idioma canónico (evitando ambigüedad de parámetros — `M-5`). Nunca reenviar `map[string]any` crudos del cliente a Sanity ni permitir que el cliente modifique `_type`, `_id` reservado (`global-config` fuera de `/api/admin/config`) o contadores calculados (`ratingSum`, `ratingCount`). Validar estrictamente el arreglo `variantes[]` (unicidad global de `sku` `^[A-Z0-9_-]{3,40}$`, longitud y formato de `nombre` y pares `atributos[]` sin caracteres de control, `precio >= 0`, `stock` en `[0, 99999]`, e `imagen` opcional válida cuando se especifique).
   - Verificar en servidor que el `_id` objetivo cumpla `^[A-Za-z0-9_-]{1,100}$` y corresponda al `_type` esperado antes de aplicar `patch` o `delete` (`V-03`).
3. Middleware global: CORS restringido estrictamente a `ALLOWED_ORIGIN` con `Vary: Origin`, rate limiting por acción usando `X-Vercel-Forwarded-For`, límite de tamaño de body (`http.MaxBytesReader`: 64 KB para JSON de catálogo, 5 MB solo en subida de imágenes), y mensajes de error genéricos sin filtrar detalles internos de GROQ o stack traces (`V-09`, `M-3`).
4. Tras cada mutación exitosa: llamar a `STORE_REBUILD_HOOK_URL` (desde servidor con timeout de 8 s, nunca recibiendo la URL por parámetro del cliente para evitar SSRF, y con cooldown/debounce de 5 min para agrupar ediciones en lote — `V-04`, `V-11`).
5. Manejo de conflictos: exigir `ifRevisionID` (`_rev`) en mutaciones de edición para concurrencia optimista y devolver 409 si cambió, evitando sobrescrituras silenciosas ante fallos de lectura (`M-6`).
6. Consolidar `pkg/constants/errorcodes.go` y su contraparte en TypeScript asegurando que no existan `TODO`s abiertos en SonarCloud ([SonarCloud `AaFemq518vtWdHVNHwwj`](https://sonarcloud.io/project/issues?open=AaFemq518vtWdHVNHwwj&id=Jose-Pablo-Martinez_lectorPobre-catalog)).

### P3.2 Endpoints

| Método | Ruta | Función |
|---|---|---|
| GET/POST | `/api/admin/productos` | Listar / crear (soporta producto simple y con `variantes[]`, validando `DisallowUnknownFields()` y unicidad global de `sku`) |
| PATCH/DELETE | `/api/admin/productos/{id}` | Editar / eliminar (incluyendo alta, edición o reordenamiento de `variantes[]`, `atributos[]` e `imagen` opcional por variante) |
| POST/DELETE | `/api/admin/imagenes` | Subir (asset Sanity para imagen principal, galería o imagen propia de variante) / eliminar |
| PATCH | `/api/admin/stock/{id}` | Ajustar existencias de producto simple o de una variante específica mediante `variantKey` (`variantes[_key == $key].stock`) |
| GET | `/api/admin/stock/export.csv` | Exportar plantilla CSV v2 segura por unidad vendible (`sanity_id`, `variant_key`, `sku`, `slug`, `nombre`, `variante`, `stock`, `precio`, `activo`, `imagen_url`, `imagen_variante_url` — `P6.5-C`) |
| POST | `/api/admin/stock/import/preview` | Validar CSV v2 (RFC 4180), emparejar por `(sanity_id, variant_key)` o `sku`, calcular diff contra Sanity y guardar plan temporal en KV (`P6.5-C`) |
| POST | `/api/admin/stock/import/commit` | Agrupar patches por `sanity_id` padre con `_rev` e idempotencia (evitando conflictos 409 entre variantes hermanas), 1 rebuild y sync Meta (`P6.5-C`) |
| GET/POST/PATCH/DELETE | `/api/admin/categorias` | CRUD de categorías principales |
| GET/POST/PATCH/DELETE | `/api/admin/subcategorias` | CRUD de subcategorías jerárquicas con validación de categoría padre |
| GET/PATCH | `/api/admin/config` | Configuración global |
| GET/PATCH/DELETE | `/api/admin/moderacion` | Comentarios y calificaciones |
| GET | `/api/admin/metricas` | Agregados para el dashboard |
| GET | `/api/admin/meta/status` | Estado de sincronización con Meta, último sync y errores por `retailer_id` (`P6.5`) |
| POST | `/api/admin/meta/sync` | Disparar sincronización manual / reintento de lote hacia Meta (`items_batch`, rate-limited, `P6.5`) |

### P3.3 Tests

- PC-UT-05..PC-UT-12: validación de entrada, rechazo sin JWT, rechazo con JTI en lista negra, `_rev` en conflicto.
- PC-IT-02..PC-IT-06: integración contra dataset `staging` (crear/editar/eliminar y verificar en Sanity).
- PC-SEC-02: el token de Sanity no aparece en ninguna respuesta ni log.

### P3.4 Verificación y Controles de Seguridad

- [ ] Todos los endpoints `/api/admin/*` devuelven 401/404 sin JWT válido
- [ ] Cero concatenación de strings en consultas GROQ (100% parametrizadas con `$params`) y validación de `_type` previa a cualquier `patch`/`delete` (`V-03`)
- [ ] `DisallowUnknownFields()` activo en todos los decoders JSON para impedir *Mass Assignment* (`M-5`)
- [ ] CORS solo permite `ALLOWED_ORIGIN` y `STORE_REBUILD_HOOK_URL` aplica cooldown anti-DoS de 5 min (`V-04`, `V-09`)
- [ ] Mutaciones reflejadas en Sanity con control de revisión `ifRevisionID` (`_rev`) y disparan rebuild de la tienda (< 5 min)
- [ ] Códigos de error centralizados y saneados en `pkg/constants/errorcodes.go` sin TODOs pendientes
- [ ] Commit: `feat(admin-api): add secured admin API layer over Sanity mutations [RF-11..RF-14, RNF-04]`

---

## Fase P4 — Gestión de Catálogo

**Objetivo:** Reemplazar en el panel las pantallas de Studio para productos, imágenes, categorías y stock.

**Satisface:** RF-11, RF-12, RF-13, RF-14

### P4.1 Pantallas y Reglas de Seguridad de Entrada

1. **Productos:** tabla con búsqueda, filtros (categoría, estado, stock) y paginación; formulario de creación/edición con conmutador **Producto Simple vs. Producto con Variantes/Subproductos** y vista previa de cómo se verá en la tienda (ocultando `sku`/`precio`/`stock` raíz cuando `variantes[]` tiene elementos). Tabla embebida CRUD de variantes con `sku` único global, `nombre`/etiqueta, pares `atributos[]` (`Tamaño`, `Acabado`, `Herraje`, etc.), `precio >= 0`, `stock` en `[0, 99999]`, estado `activo` e **imagen opcional por variante** (con badge *"Hereda imagen principal"* cuando no tiene foto propia). Validar en servidor `slug` con regex `^[a-z0-9]+(?:-[a-z0-9]+)*$` (evitando caracteres que rompan rutas o el sitemap XML — `M-2`), `precio` numérico finito `>= 0` (`V-08`) y `sku` único (`^[A-Z0-9_-]{3,40}$`) en `sanity/schemaTypes/product.ts` y `productVariant.ts` para enlazar con inventarios externos (`P6.5-C`).
2. **Imágenes:** subida con previsualización, recorte/hotspot básico, texto alternativo obligatorio (accesibilidad), reordenar galería del producto padre y **subida/reemplazo de imagen opcional individual por variante** (cuando una variante no tenga imagen propia, muestra automáticamente la `imagenPrincipal` heredada). **Seguridad de archivos (`POST /api/admin/imagenes`):** validar *magic bytes* en servidor con `http.DetectContentType` permitiendo únicamente `image/jpeg`, `image/png`, `image/webp` e `image/avif` (rechazar explícitamente `image/svg+xml` y HTML para prevenir Stored XSS), limitar tamaño a 5 MB y generar nombres de asset sanitizados sin usar rutas del cliente.
3. **Categorías y Subcategorías:** CRUD de categorías y subcategorías jerárquicas (establecidas en P0.0) con reordenamiento determinista; selector dependiente multi-selección de subcategorías temáticas en formulario de producto (`subcategorias[]`, validando en servidor que todas pertenezcan a la misma `categoriaPadre` seleccionada y manteniendo las dimensiones físicas vendibles en `variantes[].atributos[]`); impedir eliminar categorías o subcategorías que aún tengan productos referenciados sin reasignación previa.
4. **Stock:** vista rápida expandible o plana **por unidad vendible (producto simple o cada variante/SKU)** con edición en línea, indicador de bajo stock configurable, historial opcional de ajustes y acceso directo al flujo **"Importar / Exportar CSV de Stock"** (`P6.5-C`); validar en servidor que `stock` sea entero en rango `[0, 99999]` (y `variantKey` válido si aplica). Cuando `META_SYNC_ENABLED=true` (`P6.5-B`), guardar un ajuste de stock dispara de forma asíncrona/debounced la sincronización hacia Meta Commerce Manager por cada `retailer_id` afectado sin bloquear la escritura en Sanity.
5. Confirmación explícita al eliminar y estado "borrador/publicado".

### P4.2 Tests

- PC-ST-01..PC-ST-06: flujos E2E (crear producto simple y producto con variantes, editar variantes e imagen propia/heredada, subir imagen, ajustar stock por variante/SKU, eliminar).
- PC-SEC-03: rechazo de subida de archivos `.svg`/`.html` renombrados como `.png`, rechazo de slugs con caracteres especiales, precios negativos o SKUs duplicados entre variantes.
- UAT-12..UAT-15 (VyV §6.1.4) se **re-validan** en el panel propio.

### P4.3 Verificación y Controles de Seguridad

- [ ] CRUD de productos simples y con variantes (incluyendo herencia/reemplazo de imagen por variante y unicidad de `sku`) funciona de punta a punta y se refleja en la tienda
- [ ] Subida de imágenes verifica *magic bytes* en servidor, bloquea SVG/scripts y aplica límite de 5 MB
- [ ] Slugs, precios, SKUs y stock por variante validados en backend contra valores negativos, `NaN`, duplicados o caracteres fuera de formato (`V-08`, `M-2`)
- [ ] Equivalencia funcional con Sanity Studio verificada con una matriz comparativa
- [ ] Commit: `feat(admin): catalog management screens for products, images, categories and stock [RF-11..RF-14]`

---

## Fase P5 — Configuración Global y Moderación

**Objetivo:** Cubrir el resto de las funciones de Studio y la moderación.

**Satisface:** RF-15, RF-16, RF-17, RF-05, RF-06, RF-07

### P5.1 Pantallas y Controles de Integridad

1. **Paleta (RF-15):** selector con vista previa en vivo y validación de contraste WCAG antes de guardar. **Defensa anti-inyección CSS (`V-05`):** el backend Go debe validar cada color con regex estricta `^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$` (o `rgb/hsl` puros sin `{ } ; : < > \ " '`) antes de persistir en `global-config`.
2. **Variantes visuales (RF-16):** selección restringida en backend a la lista blanca cerrada de variantes definidas.
3. **Contacto y redes (RF-17, RF-05):**
   - Validar en backend que `numeroWhatsApp` contenga únicamente de 10 a 15 dígitos y alertar al administrador si debe actualizar `EXPECTED_WHATSAPP_NUMBER` en el entorno de la tienda (`V-07`).
   - Validar en backend que todos los enlaces de redes sociales usen esquema `https://` y no contengan esquemas peligrosos (`javascript:`, `data:`, `vbscript:` — `V-06`).
4. **Búsqueda:** administración de sinónimos del motor de búsqueda (rechazar metacaracteres GROQ `*[]{}"\|$` en términos de sinónimos — `M-3`).
5. **Moderación:** bandeja de comentarios pendientes con aprobar/rechazar/eliminar, y vista de calificaciones:
   - Renderizar el texto de comentarios exclusivamente como texto plano (`{{ comentario.texto }}`, prohibido `v-html`) para evitar *Blind Stored XSS* contra el administrador.
   - Al eliminar una calificación o comentario calificado, el backend Go debe leer primero el valor almacenado en Sanity y descontar atómicamente (`inc` negativo) `ratingSum`, `ratingCount` y `ratingXCount` en una sola transacción de mutación (`V-02`).
   - No exponer ni requerir identificadores crudos de dispositivo; operar sobre el `_id` opaco HMAC del documento (`V-01`).
6. **Páginas Institucionales y Legales (`/info` y `/terminos`):**
   - En `v1.5.0` (`P0.0-D`) el contenido vive en código (`composables/content/storeInfoContent.ts` y `composables/content/legalTermsContent.ts`) para despliegue inmediato antes del lanzamiento público.
   - En `v2.0.0` se habilita su edición controlada desde el Panel de Control (respaldada por un documento singleton en Sanity) para modificar historia del taller, pasos/cuidados y cláusulas legales LFPC sin editar código fuente, validando longitudes máximas y caracteres en el backend Go y renderizando estrictamente como texto estructurado sin `v-html` (prevención XSS) con fallback seguro a los textos base.

### P5.2 Tests

- PC-ST-07..PC-ST-10: cambio de paleta y verificación en la tienda, validación de contraste, moderación de comentarios.
- PC-UT-13..PC-UT-15: validación en backend de formatos y rechazo de payloads maliciosos (inyección CSS en colores, `javascript:` en URLs de redes, recálculo atómico al eliminar calificaciones).

### P5.3 Verificación y Controles de Seguridad

- [ ] Cambiar paleta/variante en el panel valida tokens en backend (bloqueando inyección CSS — `V-05`) y actualiza la tienda tras el rebuild
- [ ] Comentario pendiente aprobado aparece en la tienda; rechazado no; el panel nunca usa `v-html` para contenido de usuarios
- [ ] Eliminar una calificación actualiza atómicamente los contadores del producto en servidor (`V-02`)
- [ ] Redes (`https://`) y WhatsApp (10–15 dígitos + alineación con `EXPECTED_WHATSAPP_NUMBER`) validados en servidor antes de guardar (`V-06`, `V-07`)
- [ ] Edición de textos de `/info` y `/terminos` validada en servidor, renderizada sin `v-html` y reflejada en la tienda tras el rebuild
- [ ] Commit: `feat(admin): global settings and moderation modules [RF-05, RF-06, RF-07, RF-15, RF-16, RF-17]`

---

## Fase P6 — Métricas y Gráficas

**Objetivo:** Dashboard con indicadores útiles para el negocio.

**Satisface:** RF-14 (ampliado) · RNF-06

### P6.1 Indicadores

- KPIs: total de productos principales vs. total de variantes/SKUs vendibles, variantes/productos sin stock y en alerta de stock bajo, comentarios pendientes, calificación promedio global.
- Gráficas: calificaciones por producto, distribución de stock por categoría (agregando unidades de variantes activas), comentarios por periodo, productos mejor/peor evaluados.
- Tráfico: resumen desde la API de Plausible consumido exclusivamente desde el backend Go (`/api/admin/metricas`) con URL base fija en servidor (previniendo SSRF) y token de solo lectura mantenido en variable de entorno privada (nunca expuesto al navegador — `V-10`).
- Consultas de agregación GROQ parametrizadas y acotadas con límites (`[0...100]`) para evitar agotamiento de cuota o DoS por consultas masivas.
- Carga diferida de la librería de gráficas (solo en la ruta del dashboard).

### P6.2 Tests

- PC-UT-16..PC-UT-18: cálculo de agregados; PC-ST-11: render del dashboard con datos de prueba; accesibilidad de gráficas (alternativa textual).

### P6.3 Verificación y Controles de Seguridad

- [ ] Dashboard carga en < 3 s con el dataset de producción
- [ ] Cifras coinciden con los datos reales de Sanity y el token de Plausible no viaja al navegador (`V-10`)
- [ ] Parámetros de filtro de periodo validados contra lista cerrada (`7d`, `30d`, `12m`) sin interpolación libre en GROQ ni URLs externas (anti-SSRF)
- [ ] Commit: `feat(admin): metrics dashboard with charts and KPIs [RF-14, RNF-06]`

---

## Fase P6.5 — Mejoras Extras para `v2.0.0`: Filtros Combinables y Sincronización con Meta

**Objetivo:** Incorporar dos mejoras funcionales y de integración para la entrega `v2.0.0`: (A) combinación multi-selección de subcategorías en el catálogo público sin crear taxonomías artificiales, y (B) sincronización automatizada de inventario y disponibilidad hacia Meta Commerce Manager.

**Satisface:** RF-04 (ampliado), RF-14 (ampliado), RF-17, RNF-04, RNF-05

> [!NOTE]
> **Consolidación en `v2.0.0`:** La limpieza del campo heredado `subcategoria` (`refactor/remove-legacy-subcategoria`) se mantiene preparada para liberarse junto con **`v2.0.0`**, salvo que se requiera un parcheo urgente previo a `main`.

---

### P6.5-A — Filtros Combinables de Subcategorías en Catálogo Público (Multi-selección AND) *(✅ Completado — `11aa028`)*

**Estado:** Implementado y verificado (`Vitest` 20/20 archivos, 128/128 pruebas, `nuxt typecheck`, `nuxt generate` y 0.00 % duplicación en código nuevo).

**Alcance:** Permitir al visitante seleccionar múltiples chips de subcategorías dentro de una misma categoría principal (por ejemplo: `Stickers` → **`Locales` + `Grandes`**, o **`Locales` + `Pequeños`**) aplicando intersección lógica **AND** sobre `subcategorias[]`, sin tener que crear nuevas subcategorías compuestas en Sanity.

#### 1. Reglas funcionales y de UX

- **Activación por toggle:** hacer clic o tap en un chip de subcategoría lo agrega o lo retira de la selección activa (`subcategoriasSeleccionadas[]`).
- **Intersección lógica (`AND`):** cuando hay 2 o más subcategorías activas, solo se muestran productos cuyo arreglo `subcategorias[]` contenga **todas** las subcategorías seleccionadas.
- **Chip `"Todas"`:** limpia `subcategoriasSeleccionadas[]` y muestra todos los productos de la categoría padre.
- **Reinicio automático:** cambiar de categoría principal o ejecutar una búsqueda libre por palabras clave limpia `subcategoriasSeleccionadas[]` para evitar estados vacíos confusos.
- **Estado vacío asistido:** si una combinación (`Locales` + otra subcategoría) no arroja resultados, mostrar un botón directo `"Limpiar combinación de subcategorías"` en el estado vacío del catálogo.

#### 2. Cambios técnicos implementados

1. **Lógica pura (`composables/catalog/catalogFilters.ts`):**
   - `normalizeSubcategoryFilterList`, `parseSubcategoryFilterParam` (regex `^[a-z0-9]+(?:-[a-z0-9]+)*$` y límite `MAX_SUBCATEGORY_FILTERS = 10`), `toggleSubcategorySelection`, `isSubcategorySelected` y `matchesSubcategoryFilters` (lógica `AND`).
2. **Estado y filtrado (`composables/useCatalog.ts`):**
   - Evolucionado `subcategoriaSeleccionada` (`computed` de compatibilidad) → `subcategoriasSeleccionadas: Ref<string[]>`, exponiendo `seleccionarSubcategoria` (toggle / arreglo) y `limpiarSubcategorias()`.
3. **Componente DRY y vista (`components/SubcategoryChipsList.vue`, `pages/index.vue`):**
   - Extraído `SubcategoryChipsList.vue` reutilizado en barra móvil (`md`) y escritorio (`sm`) con icono `Check` y `aria-pressed` dentro de `<fieldset>` (sin `Web:S6819`), además de deep-linking `?sub=locales,grandes` y botón de limpieza en estado vacío.

#### 3. Tests (`Modelo en V`)

- [x] `PC-UT-MSUB-01` (`catalogFilters.test.ts`): intersección `AND` con múltiples subcategorías (`Locales` + `Grandes`, `Locales` + `Pequeños`), toggle individual, limpieza con `"Todas"` y tope de 10.
- [x] `PC-UT-MSUB-02` (`catalogFilters.test.ts`): parseo y sanitización defensiva de `?sub=locales,grandes` (deduplicación, rechazo de slugs inválidos y límite de 10 ítems).
- [x] `PC-UT-MSUB-03` (`useCatalog.test.ts`): multi-selección `AND`, toggle y limpieza explícita en `useCatalog`.
- [x] `PC-ST-MSUB-01` (`CatalogControls.test.ts`): flujo interactivo en `pages/index.vue` verificando `aria-pressed`, selección múltiple y botón de limpieza en estado vacío.

---

### P6.5-B — Integración y Sincronización Automática de Stock con Meta Commerce Manager

**Objetivo:** Mantener sincronizados de forma automática el stock (`inventory`) y la disponibilidad (`availability`) del catálogo de **Meta Commerce Manager** (que alimenta WhatsApp Business y canales de Meta) respecto a los datos reales de Sanity gestionados desde el Panel de Control (`v2.0.0`).

#### 1. Principio arquitectónico y dirección del flujo

- **Fuente única de verdad:** Sanity Content Lake (editado desde `admin/` → `admin-api`) es el único maestro de inventario y precios.
- **Dirección unidireccional (`Web / Panel → Meta`):** debido a que LectorPobre opera sin checkout en línea (`RNF-01`), cuando el administrador registra una venta o ajusta existencias en el panel (`P4`), el cambio se guarda en Sanity y se propaga automáticamente hacia Meta.
- **Regla de plataforma Meta:** Meta **no** expone una API pública para editar el catálogo local creado dentro de la app gratuita de WhatsApp Business en el celular; toda automatización debe pasar por un **Catálogo central en Meta Commerce Manager** vinculado a un Meta Business Portfolio.

```mermaid
flowchart LR
    Admin["Administrador (Panel admin/)"] -->|"1. Edita stock o producto"| Api["Backend Go (admin-api)"]
    Api -->|"2. Patch con _rev"| Sanity[("Sanity Content Lake")]
    Api -->|"3. Push items_batch (asincrono)"| MetaAPI["Meta Graph API (items_batch)"]
    Sanity -->|"4. Rebuild SSG /api/feeds/meta-catalog.csv"| Feed["Data Feed Publico (Pull cada 1 h)"]
    Feed -->|"Reconciliacion horaria"| Commerce["Meta Commerce Manager"]
    MetaAPI -->|"Actualizacion casi inmediata"| Commerce
    Commerce -->|"Catalogo conectado / WABA"| Channels["WhatsApp Business / Canales Meta"]
```

#### 2. Estrategia dual progresiva (híbrida recomendada)

Para combinar simplicidad operativa y respuesta rápida, la integración se diseña en dos capas complementarias:

| Aspecto | Etapa 1: Data Feed Programado *(Pull)* | Etapa 2: Catalog Batch API `items_batch` *(Push)* |
|---|---|---|
| **Mecanismo** | Endpoint público de solo lectura en la tienda (`GET /api/feeds/meta-catalog.csv` o `.tsv`) generado en build SSG o cacheado | Backend Go `admin-api/pkg/meta` envía `POST https://graph.facebook.com/<VERSION>/<CATALOG_ID>/items_batch` tras mutaciones de inventario |
| **Frecuencia de sync** | Automática cada **1 hora** (programada en Commerce Manager) | **Casi inmediata** (segundos después de guardar en el panel, con debounce corto) |
| **Dependencia de credenciales** | **Cero tokens** de Meta en servidor | Requiere `META_SYSTEM_USER_TOKEN` (`catalog_management`) y `META_CATALOG_ID` |
| **Rol en la arquitectura** | **Base segura y red de reconciliación** (corrige cualquier falla puntual de red o expiración de token) | **Acelerador en tiempo real** al editar stock, precios o activar/ocultar piezas |

> [!IMPORTANT]
> **Consideración operativa sobre WhatsApp Business (App gratuita vs. Cloud API):**
> - **Si se usa la App móvil gratuita de WhatsApp Business:** al conectar el catálogo de Commerce Manager ("Catálogo conectado"), la edición manual desde el teléfono queda deshabilitada, aplica el tope de **500 productos** (donde **cada variante/ítem individual enviado al catálogo cuenta como 1 producto**, por ejemplo ~110 variantes reales siguen holgadamente por debajo del límite) y Meta puede tardar **hasta 24 horas** en propagar cambios hacia la app móvil aunque Commerce Manager ya esté actualizado.
> - **Si se migra a WhatsApp Business Platform (Cloud API):** las actualizaciones vía `items_batch` se reflejan prácticamente al instante y los productos/variantes marcados como `out of stock` se remueven automáticamente de carritos activos en WhatsApp, a cambio de operar con un inbox/CRM externo y cubrir tarifas por conversaciones iniciadas por el negocio.

#### 3. Prerrequisitos en Meta Business Portfolio (Fase P0 / P6.5)

1. Contar con un **Meta Business Portfolio** verificado con la Página de Facebook y cuenta de WhatsApp Business vinculadas.
2. Crear un **Catálogo de tipo Comercio Electrónico (*Ecommerce*)** en Meta Commerce Manager con moneda predeterminada **`MXN`** y conectarlo como catálogo activo en WhatsApp Manager.
3. Crear una aplicación en **Meta for Developers** (modo Producción, con producto/permisos de catálogo) y registrar un **Usuario del Sistema (*System User*)** con rol Admin dentro del Business Portfolio.
4. Asignar al *System User* acceso de control total al Catálogo creado y generar un **token permanente** con el permiso **`catalog_management`**.
5. Configurar en el proyecto Vercel de `admin/` las variables privadas `META_SYNC_ENABLED`, `META_CATALOG_ID`, `META_SYSTEM_USER_TOKEN` y `META_GRAPH_API_VERSION`.

#### 4. Modelo de datos y mapeo Sanity ↔ Meta (`retailer_id` e `item_group_id` para variantes)

- **Granularidad por unidad vendible:**
  - **Producto simple** (`variantes` vacío): genera **1 ítem** en Meta con `id = producto._id` y sin `item_group_id`.
  - **Producto con variantes/subproductos** (`variantes.length > 0`): genera **N ítems** en Meta (uno por cada variante) agrupados nativamente mediante **`item_group_id = producto._id`**.
- **Identificador estable (`retailer_id`):** usar siempre `producto._id` para productos simples y **`"{producto._id}__{variante._key}"`** para variantes (inmutable aunque cambie `nombre`, `sku` o `slug`), evitando duplicados o pérdidas de historial en Meta.
- **Regla de precio obligatorio:** Meta Commerce Manager exige `price` válido en formato `"XX.XX MXN"`. Toda unidad vendible (producto simple o variante individual) sin `precio > 0` se **omite** de forma segura del envío/feed y se reporta como `"omitido por falta de precio"` en el panel sin bloquear el resto de variantes del mismo grupo.

| Campo Meta | Origen en Sanity (`producto` / `variantes[]`) | Transformación / Regla de Validación |
|---|---|---|
| `id` / `retailer_id` | `_id` (simple) o `_id + "__" + variante._key` (variante) | Identificador inmutable (`^[A-Za-z0-9_-]{1,100}$`); nunca usar `nombre` ni `slug` |
| `item_group_id` | `producto._id` *(solo si tiene `variantes[]`)* | Agrupa las N variantes del mismo diseño padre en Instagram/Facebook Shop |
| `title` | `nombre` (simple) o `"{nombre} — {variante.nombre}"` | Texto limpio recortado a máximo 200 caracteres |
| `description` | `descripcion` | Texto plano sin HTML; fallback seguro `"{nombre} — Ilustración original de Lector Pobre"` si viene vacía |
| `availability` | `producto.activo`, `variante.activo`, `stock` | `"in stock"` únicamente cuando `producto.activo == true && (variante.activo ?? true) && stock > 0`; `"out of stock"` en caso contrario |
| `inventory` | `variante.stock` (o `producto.stock` si simple) | Entero `>= 0` (`0` si padre o variante está inactivo) |
| `condition` | *(fijo)* | `"new"` |
| `price` | `variante.precio` (o `producto.precio` si simple) | Formato estricto `fmt.Sprintf("%.2f MXN", precio)`; requerido `> 0` |
| `link` | `slug.current` + `variante._key` | URL canónica HTTPS `https://lectorpobre.com/product/{slug}` (y `?variante={variante._key}` cuando es variante) |
| `image_link` | `coalesce(variante.imagen, producto.imagenPrincipal)` | Herencia automática: usa foto propia de la variante si existe o la `imagenPrincipal` del padre vía Sanity CDN (`?w=1080&h=1080&fit=max&auto=format`, mínimo `500x500 px`) |
| `additional_image_link` | `imagenes[]` | Lista separada por coma de URLs Sanity CDN (hasta 10 imágenes adicionales válidas; incluye `imagenPrincipal` si la variante tiene `imagen` propia distinta) |
| `size` / `material` / `pattern` / `custom_label_0` | `variante.atributos[]` | Mapeo determinista desde `{ nombre, valor }` (ej. `Tamaño → size`, `Acabado → pattern` / `custom_label_0`, `Herraje/Material → material`) |
| `brand` | *(fijo)* | `"Lector Pobre"` |
| `product_type` | `categoria`, `subcategorias[]` | Jerarquía legible temática, ej. `"Stickers > Lucha Libre, Locales"` |

**Seguimiento de estado por unidad vendible (`retailer_id`):** guardar metadatos ligeros en Vercel KV (o campos administrativos no proyectados en consultas públicas de la tienda) con `metaSyncStatus` (`synced` | `pending` | `error` | `skipped`), `metaLastSyncedAt` y `metaLastError`.

#### 5. Diseño del backend Go (`admin-api/pkg/meta/`) y resiliencia

- **Estructura de paquetes:**
  - `admin-api/pkg/meta/mapper.go`: expande cada `Producto` Sanity a 1 o N ítems Meta (`item_group_id` + resolución de imagen `coalesce(variante.imagen, producto.imagenPrincipal)`) y genera payload `items_batch` y filas CSV/TSV aplicando sanitización.
  - `admin-api/pkg/meta/client.go`: cliente HTTP dedicado hacia `https://graph.facebook.com/<VERSION>/<CATALOG_ID>/items_batch` y `check_batch_request_status`.
  - `admin-api/pkg/meta/batch.go`: orquestador de lotes y actualización de estado en KV por `retailer_id`.
- **Operaciones soportadas en `items_batch`:**
  - Crear / editar producto o ajustar stock (`PATCH /api/admin/stock/{id}` / `/api/admin/productos/{id}`) → `method: "UPDATE"` (o `UPSERT` equivalente con `create`/`update` en Graph API según existencia previa) únicamente sobre las variantes/ítems afectados o el grupo completo si cambió el producto padre.
  - Desactivar producto padre o una sola variante (`activo = false`) → enviar `UPDATE` con `availability: "out of stock"`, `inventory: 0` únicamente para el `retailer_id` de esa variante (sin afectar las variantes hermanas del mismo `item_group_id`), preferible a `DELETE` para conservar historial al reactivar.
  - Eliminar definitivamente un producto o variante (`DELETE /api/admin/productos/{id}`) → `method: "DELETE"` con el `retailer_id` específico (o todos los `retailer_id` del grupo si se elimina el producto completo).
- **Fallo no bloqueante:** si Meta devuelve timeout (> 10 s), HTTP `429` o `5xx`, la mutación en Sanity **siempre se confirma**. El error se guarda en KV (`metaSyncStatus: "error"`) para reintento manual desde el panel y queda cubierto por la reconciliación horaria del Data Feed.
- **Verificación de lote asíncrona:** capturar el `handles` devuelto por `items_batch` y consultar `GET /<CATALOG_ID>/check_batch_request_status?handle=<HANDLE>` para extraer errores granulares por `retailer_id` (ej. imágenes por debajo de `500x500 px` o rechazos automáticos de política comercial).
- **Debounce / Lotes:** cuando se editen varios productos en secuencia desde el panel, agrupar en un solo request `items_batch` (soporta miles de ítems por llamada) con cooldown para no saturar cuotas de Graph API.

#### 6. Seguridad y cumplimiento (`V-04`, `V-09`, `V-10`, `V-11`)

- **Aislamiento de credenciales (`V-10`):** `META_SYSTEM_USER_TOKEN` y `META_CATALOG_ID` residen exclusivamente en el backend Go de `admin-api`; nunca se exponen en variables `NUXT_PUBLIC_*`, respuestas JSON al navegador ni logs.
- **Prevención SSRF (`V-11`):** host fijo e inmutable `https://graph.facebook.com`; validar al arrancar `META_GRAPH_API_VERSION` con `^v\d+\.\d+$` y `META_CATALOG_ID` con `^\d{5,30}$`, y aplicar `http.Client{ Timeout: 10 * time.Second }`.
- **Protección del Data Feed público (`CSV Formula Injection`):** cualquier campo de texto exportado al feed (`title`, `description`, `product_type`) que inicie con `=`, `+`, `-`, `@`, `\t` o `\r` debe anteponer un apóstrofe seguro o sanearse antes de serializar el CSV/TSV; el feed excluye estrictamente borradores (`drafts.*`) y respeta los límites de caché para evitar sobrecarga (`V-04`).
- **Mantenimiento de Graph API:** parametrizar `META_GRAPH_API_VERSION` por variable de entorno para actualizar de versión sin refactorizar código ante deprecaciones de Meta.

#### 7. Pantalla en el Panel de Control (`admin/`)

- Vista dedicada **"Sincronización Meta"** (accesible desde la navegación administrativa):
  - Indicador global de estado (`Habilitada` / `Solo Data Feed` según `META_SYNC_ENABLED`), fecha de última sincronización exitosa y botón para copiar la URL del Data Feed.
  - Resumen numérico: unidades vendibles (productos simples + variantes) sincronizadas, omitidas (sin precio o inactivas) y con error.
  - Tabla de incidencias mostrando `retailer_id`, `item_group_id` (si es variante), nombre del producto + variante, motivo exacto reportado por Meta y enlace directo a la ficha de edición en el panel.
  - Botón **"Sincronizar catálogo completo ahora"** conectado a `POST /api/admin/meta/sync` (protegido por JWT, CSRF y rate limit de 1 solicitud por minuto por administrador).

#### 8. Tests (`v2.0.0` — Modelo en V) y Verificación

- `PC-UT-META-01`: mapeo de productos simples y con variantes Sanity a payload Meta (`item_group_id = producto._id`, `retailer_id = "{_id}__{_key}"`, fallback `coalesce(variante.imagen, producto.imagenPrincipal)`, `in stock` vs `out of stock`, formato `"%.2f MXN"`, omisión segura sin precio, sanitización anti CSV Formula Injection).
- `PC-UT-META-02`: cliente Go `items_batch` con servidor mock HTTP cubriendo éxito, errores parciales por `retailer_id` en `check_batch_request_status`, desactivación aislada de 1 variante sin tocar hermanas, `429`, timeout de 10 s y garantía de que Sanity no se revierte ante error de Meta.
- `PC-SEC-META-01`: verificación de cero fuga de `META_SYSTEM_USER_TOKEN`, rechazo de `META_CATALOG_ID`/`META_GRAPH_API_VERSION` inválidos (anti-SSRF) y exclusión de borradores en el Data Feed.
- `PC-IT-META-01`: prueba end-to-end contra catálogo de pruebas en Meta Commerce Manager verificando agrupación por `item_group_id` y actualización granular de `inventory`, `availability` e `image_link`.

- [x] Multi-selección `AND` de subcategorías funcional en catálogo (`?cat=...&sub=locales,grandes`) con `aria-pressed` y `<fieldset>` sin issues `Web:S6819` *(implementado en `11aa028`)*
- [ ] Data Feed público `meta-catalog.csv` generado con variantes (`item_group_id`), herencia de imagen, sin borradores ni riesgos de CSV Formula Injection
- [ ] Sincronización `items_batch` en Go no bloqueante, con manejo de errores por `retailer_id` y vista operativa en `admin/`
- [x] Commit filtros multi-subcategoría (`P6.5-A`): `feat(catalog): support combinable AND multi-subcategory filters [RF-04, RNF-05]` (`11aa028`)
- [ ] Commit sincronización Meta (`P6.5-B`): `feat(meta): add Meta Commerce stock sync and catalog feed with variants [RF-14, RF-17]`

---

### P6.5-C — Importación y Actualización Automática de Stock vía CSV (Puente con App de Ventas SQL)

**Objetivo:** Permitir que el Panel de Control (`admin/` + `admin-api/`) lea archivos `.csv` para actualizar masiva y automáticamente el inventario (y opcionalmente precio/visibilidad) en Sanity Content Lake, sirviendo como puente desacoplado y auditable entre la **futura aplicación móvil/tableta/PC de gestión de ventas (SQL)** y la **tienda web (Sanity NoSQL)**.

**Satisface:** RF-14 (ampliado — gestión y actualización masiva de stock), RNF-03 (consistencia de stock en tiempo real), RNF-04 (seguridad serverless).

#### 1. Principio arquitectónico y alcance de datos

- **Separación de responsabilidades (*Polyglot Persistence*):**
  - **Sanity / la web (`lectorpobre`) conserva siempre la autoridad comercial como fuente de verdad de precios y stock publicados en línea** (textos, SEO, categorías, reseñas e imágenes en CDN).
  - La **app POS offline (`lectorpobre-pos`, SQLite 3 en 3FN con 21 tablas)** administra ventas presenciales, cortes de caja de eventos, **entradas cronológicas de mercancía**, **envíos/devoluciones/liquidaciones hacia puntos de venta de terceros** (consignación —como *Casa Esmeralda*— y compra en firme, descontando lo entregado a terceros del stock disponible local para no sobrevender en línea), movimientos de inventario (*kardex*) y caché local de miniaturas.
- **Granularidad del CSV v2:** Cada fila del archivo CSV representa **1 unidad inventariable/vendible** (1 variante si el producto tiene subproductos, o el producto simple con `variant_key` vacío), exportando desde el POS únicamente artículos `web_sync` (excluyendo `pos_only` locales).
- **Alcance estricto del CSV:** El archivo CSV transporta **únicamente datos numéricos, metadatos de inventario y URLs de referencia** (`sanity_id`, `variant_key`, `sku`, `stock` o `delta_stock`/`delta`, `precio` opcional, `activo` opcional, `imagen_url` e `imagen_variante_url` en exportación/bootstrap). **Nunca** transporta binarios de imágenes ni cadenas Base64; las fotos de los productos residen en Sanity CDN y la app móvil las descarga/cachea localmente mediante sus URLs optimizadas (`local_image_path` + `remote_image_url` en SQLite/SQL, sin BLOBs y sin duplicar descargas cuando la variante hereda imagen del padre).
- **Flujo obligatorio en dos fases (`Preview → Commit`):** Toda carga CSV pasa por una fase previa de validación y cálculo de diferencias (*dry-run*) antes de ejecutar escrituras en Sanity, evitando daños masivos por archivos malformados, delimitadores equivocados o dobles cargas.

```mermaid
flowchart LR
    PosApp["App POS Offline (lectorpobre-pos)<br/>SQLite 3FN (ventas, entradas y terceros)"] -->|"1. Exporta snapshot stock.csv v2<br/>(solo web_sync, o POST Fase 2)"| AdminUI["Panel admin/<br/>(Carga CSV + Preview)"]
    AdminUI -->|"2. POST /stock/import/preview<br/>(JWT + Origin + Max 1MB)"| ApiGo["Backend Go (admin-api)<br/>pkg/stockcsv"]
    ApiGo -->|"3. GROQ único catálogo + variantes"| Sanity[("Sanity Content Lake")]
    ApiGo -->|"4. Guarda plan diff agrupado + _rev<br/>(TTL 10 min)"| KV[("Vercel KV")]
    AdminUI -->|"5. Confirma importJobId + idempotencyKey<br/>POST /stock/import/commit"| ApiGo
    ApiGo -->|"6. Agrupa patches por sanity_id padre<br/>(25-50 docs/req) con ifRevisionID (_rev)"| Sanity
    ApiGo -->|"7. 1 webhook debounced"| Rebuild["Rebuild SSG tienda"]
    ApiGo -->|"8. 1 lote items_batch (si activo)"| Meta["Meta Commerce Manager"]
```

#### 2. Prerrequisitos técnicos (qué se necesita)

1. **Clave estable compartida (`sanity_id` + `variant_key` y/o `sku`):**
   - **Nunca** emparejar filas por `nombre` (si se corrige una tilde o título en Sanity, se rompe el vínculo).
   - Mantener campo `sku` único global en `sanity/schemaTypes/product.ts` (para simples) y en `sanity/schemaTypes/objects/productVariant.ts` (para variantes), validado con `^[A-Z0-9_-]{3,40}$`, junto con la clave inmutable `_key` autogenerada por Sanity en `variantes[]`.
   - En la tabla SQL `products` / `product_variants` de la app de ventas (`lectorpobre-pos`), almacenar `sanity_id` (UUID inmutable `_id` de Sanity en `products`), `sanity_variant_key` (`_key` de la variante en `product_variants`, `NULL` para simple) y opcionalmente `sku`.
   - Proveer `GET /api/admin/stock/export.csv` para que el administrador o la app SQL obtenga una plantilla inicial v2 lista por unidad vendible (`sanity_id,variant_key,sku,slug,nombre,variante,stock,precio,activo,imagen_url,imagen_variante_url`).
2. **Contrato CSV canónico v2 (RFC 4180):**
   - Codificación **UTF-8** (soportando remoción segura de **UTF-8 BOM** generado por Excel en Windows `\xEF\xBB\xBF` y finales `\r\n` / `\n`).
   - Delimitador estándar `,` (con opción controlada o autodetección segura de `;` para archivos guardados desde Excel en configuración regional española, validando consistencia de columnas en todas las filas).
   - **Columnas soportadas (cabecera obligatoria, insensible a mayúsculas/espacios):**

| Columna | Requerida | Regla / Formato | Uso |
|---|---|---|---|
| `sanity_id` | Condicional* | `^[A-Za-z0-9_-]{1,100}$` | Clave del producto padre (`_id` de Sanity) |
| `variant_key` | Condicional** | `^[A-Za-z0-9_-]{1,64}$` o vacío | Clave `_key` inmutable de la variante en Sanity (vacío para productos simples) |
| `sku` | Condicional* | `^[A-Z0-9_-]{3,40}$` | Clave alterna única global si la fila omite `(sanity_id, variant_key)` |
| `slug` | Opcional | `^[a-z0-9]+(?:-[a-z0-9]+)*$` | Respaldo informativo / validación cruzada |
| `variante` | Opcional | Texto plano `<= 120` chars | Etiqueta informativa legible en vista previa (ej. `"Grande · Holográfico"`) |
| `atributos` | Opcional | Pares `Nombre=Valor\|...` | Respaldo informativo/bootstrap hacia POS (`Tamaño=Grande\|Acabado=Holográfico`) |
| `stock` | En modo `set` | Entero `[0, 99999]` | Nuevo valor absoluto de inventario (recomendado) |
| `delta_stock` *(o `delta`)* | En modo `delta` | Entero `[-99999, 99999]` | Ajuste relativo (`+N` reposición/entrada, `-N` venta/salida externa; `lectorpobre-pos` usa `delta`) |
| `precio` | Opcional | Número finito `>= 0` (máx. 2 decimales) | Solo actualiza precio de la unidad/variante si se incluye y no está vacío |
| `activo` | Opcional | `true` \| `false` \| `1` \| `0` | Solo actualiza visibilidad de la unidad/variante si se incluye y no está vacío |
| `imagen_url` | Solo exportación/bootstrap | URL HTTPS Sanity CDN | Imagen principal del producto padre (nunca Base64/binario) |
| `imagen_variante_url` | Solo exportación/bootstrap | URL HTTPS Sanity CDN o vacío | Imagen propia de la variante (vacío si hereda la del padre) |
| `updated_at` | Opcional | RFC 3339 / ISO-8601 | Marca de tiempo de último movimiento en SQL para evitar sobrescribir cambios más recientes |
| `motivo` | Opcional | Texto plano `<= 120` chars | Trazabilidad en Audit Log (ej. `"Corte bazar domingo"`) |

*\*Al menos una clave de emparejamiento (`(sanity_id, variant_key)` para variantes / `sanity_id` para simples, o `sku`) es obligatoria por fila; las filas sin coincidencia se reportan como error sin abortar la validación previa del resto.*  
*\*\*En productos con `variantes[]` no vacías, `variant_key` (o `sku` de variante) es obligatorio para evitar ambigüedad sobre qué subproducto actualizar.*

3. **Modos de operación explícitos:**
   - **Modo 1 — Reemplazo Absoluto (`mode=set`, recomendado para app SQL):** el CSV refleja el estado final calculado en SQL (`stock = 7`). Es **naturalmente idempotente**: si el mismo archivo se importa dos veces por error, el resultado en Sanity no se duplica.
   - **Modo 2 — Ajuste Relativo (`mode=delta`):** el CSV envía variaciones (`delta_stock = -2` o cabecera alias `delta = +5`). Se aplica a entradas o salidas puntuales y exige `idempotencyKey` (SHA-256 del archivo + ventana de tiempo) almacenada en Vercel KV para impedir doble aplicación accidental. Resultado acotado a `>= 0` (si `stock_actual + delta < 0`, se marca como conflicto/error en preview o se clamped según política explícita).
4. **Backend Go (`admin-api/pkg/stockcsv/`):**
   - `parser.go`: lector en *streaming* con `encoding/csv` de la stdlib Go, remoción de BOM, normalización de cabeceras, rechazo de filas con número de columnas inconsistente o duplicados de clave (`sanity_id + variant_key` o `sku`) en el mismo CSV.
   - `planner.go`: ejecuta **una sola consulta GROQ** (`*[_type == "producto" && !(_id in path("drafts.**"))]{ _id, _rev, _updatedAt, nombre, sku, slug, stock, precio, activo, variantes[]{ _key, sku, nombre, precio, stock, activo } }`), calcula el *diff* por unidad vendible (producto simple o variante) y **omite automáticamente los ítems sin cambios reales** (`newStock == currentStock` y sin cambio de precio/activo) para minimizar escrituras.
   - `committer.go`:
     - **Agrupa las filas modificadas por `sanity_id` padre** en **una sola mutación `patch` por documento padre** (actualizando múltiples entradas como `variantes[_key == "k1"].stock` y `variantes[_key == "k2"].stock` en el mismo `patch`) y empaqueta de **25 a 50 documentos padre por petición** `POST /data/mutate/{dataset}` (evitando por diseño conflictos HTTP 409 entre variantes hermanas y respetando el tope de **4 MB** y **25 req/s** de Sanity).
     - Incluye `ifRevisionID: _rev` por documento padre para **concurrencia optimista** (soporta estrategia `abort_on_conflict` por defecto o `skip_conflicts` seleccionable si hubo ediciones simultáneas en Studio).
     - Maneja respuestas HTTP `429` de Sanity leyendo `Retry-After` / `RateLimit-Reset` con *exponential backoff* + *jitter*.
     - Al finalizar el lote completo, dispara **un único** webhook `STORE_REBUILD_HOOK_URL` (sujeto al cooldown de 5 min) y, si `META_SYNC_ENABLED=true`, encola **un único** lote `items_batch` hacia Meta (`P6.5-B`) con todos los `retailer_id` modificados.
5. **Persistencia temporal en Vercel KV:**
   - `csv_preview:{importJobId}` (TTL 10 min): guarda el plan validado agrupado por padre, `_rev` esperados, SHA-256 del CSV e identidad del administrador para que `commit` ejecute exactamente lo revisado en pantalla.
   - `csv_idem:{sha256_o_key}` (TTL 15 min): evita re-ejecuciones dobles por doble clic o reintentos de red.

#### 3. Seguridad y validaciones (`RNF-04`, OWASP)

- **Límites anti-DoS serverless (`API4:2023`):** `http.MaxBytesReader` fijado en **1 MB** para `POST /api/admin/stock/import/preview`; máximo **2,000 filas**, máximo **15 columnas** y máximo **256 bytes** por celda.
- **Validación de formato y archivo:** verificar que el cuerpo sea UTF-8 válido (`utf8.Valid`) y texto CSV puro sin bytes nulos `\x00` (rechazando archivos `.xlsx` binarios, `.zip`, `.svg` o HTML disfrazados).
- **Defensa contra *CSV Formula Injection* (exportación e importación):**
  - En `GET /api/admin/stock/export.csv`: anteponer apóstrofe seguro `'` a cualquier valor de texto (`nombre`, `variante`, `slug`, `sku`) que comience con `=`, `+`, `-`, `@`, `\t` o `\r`, y emitir `Content-Disposition: attachment; filename="lectorpobre-stock-YYYYMMDD.csv"` + `X-Content-Type-Options: nosniff`.
  - En importación: rechazar celdas en campos de texto (`motivo`, claves) con caracteres de control o fórmulas peligrosas.
- **Autenticación, CSRF y tipado estricto:** endpoints protegidos por `RequireAdmin` (JWT `HS256` + KV Fail-Closed + `Origin == ALLOWED_ORIGIN`), rate limit dedicado (5 `preview`/min y 2 `commit`/min por administrador), deserialización sobre structs Go tipados y registro de evento resumido en Audit Log (sin exponer tokens ni datos sensibles).

#### 4. Pantalla en el Panel de Control (`admin/`)

- Acceso directo desde el módulo de **Stock** (`pages/stock.vue` o pestaña **"Importar / Exportar CSV"**):
  1. Botón **"Descargar plantilla actual (.csv)"** (`GET /api/admin/stock/export.csv`) lista para abrir en Excel/LibreOffice o cargar en `lectorpobre-pos`.
  2. Selector de modo (**"Stock final (Absoluto)"** por defecto / **"Ajuste (+/-)"**) y zona *drag-and-drop* para `.csv` (`<= 1 MB`).
  3. **Tabla interactiva de Vista Previa (*Dry-Run*):** muestra resumen numérico (`Sin cambios`, `Aumentos`, `Reducciones`, `Quedan agotados`, `Conflictos`, `Errores de fila`) y detalle antes → después (`12 → 8`) por producto y etiqueta de variante.
  4. Botón único **"Aplicar cambios a N unidades/productos"** (deshabilitado si hay errores bloqueantes o 0 cambios), barra de progreso/resultado por lotes y botón para **descargar reporte `.csv` de filas con error o conflicto**.

#### 5. Evolución Fase 2 — Automatización directa desde App Móvil/Tableta/PC (sin subida manual)

Una vez que la app de ventas SQL esté operando en producción y cuente con conectividad:
- Se reutiliza **exactamente el mismo paquete Go `admin-api/pkg/stockcsv`** detrás de un endpoint máquina-a-máquina (`POST /api/integrations/pos/stock-sync`, activado con `POS_SYNC_ENABLED=true`).
- La app SQL envía un payload JSON o CSV compacto con `idempotencyKey` (UUID de lote generado localmente en SQLite) firmado con `POS_SYNC_API_TOKEN` (Bearer dedicado o firma HMAC-SHA256 con timestamp anti-replay `<= 5 min`), sin requerir sesión humana de navegador.
- Cuando la app opere sin señal (ej. bazares o ferias), acumula los movimientos en una cola local `sync_outbox` en SQLite y permite tanto el envío automático al recuperar conexión como la exportación `.csv` manual de respaldo hacia el panel.

#### 6. Tests (`v2.0.0` — Modelo en V) y Verificación

- `PC-UT-CSV-01`: parseo RFC 4180 v2 (con/sin BOM UTF-8, `\r\n`, comas entrecomilladas, delimitador `;`), validación de tipos (`stock` en `[0, 99999]`, `sku` regex, `variant_key` obligatorio en productos con variantes, claves duplicadas en el mismo archivo).
- `PC-UT-CSV-02`: cálculo de *diff* por variante (omisión de filas sin cambio, modo `set` vs `delta`, detección de stock negativo resultante, conflicto `_rev`/`updated_at`), **agrupación de múltiples variantes del mismo `sanity_id` en un solo `patch`**, chunking (25–50 docs/lote) y manejo mockeado de HTTP `429` (`Retry-After`).
- `PC-SEC-CSV-01`: rechazo de archivos > 1 MB, > 2000 filas, > 15 columnas, binarios no-UTF8, bloqueo de *CSV Formula Injection* al exportar `export.csv`, verificación de `idempotencyKey` contra doble commit y aislamiento de `POS_SYNC_API_TOKEN`.
- `PC-IT-CSV-01`: prueba de integración contra dataset `staging` de Sanity ejecutando `preview → commit` sobre un producto simple y un producto con 4 variantes (verificando cero conflictos 409 entre variantes hermanas), disparo único del webhook de rebuild y sincronización posterior con `useStock.ts`.

- [ ] Campo `sku` y esquema `variantes[]` (`productVariant.ts`, `variantAttribute.ts`) consolidados en Sanity y `types/sanity.ts` (`v1.9.0`)
- [ ] `GET /api/admin/stock/export.csv` genera plantilla v2 por unidad vendible segura contra *CSV Formula Injection*
- [ ] Flujo `preview → commit` en Go agrupa patches por documento padre con `ifRevisionID`, omite filas sin cambios y aplica idempotencia en KV
- [ ] Vista de importación CSV en `admin/` muestra vista previa por producto/variante antes de confirmar y descarga reporte de errores
- [ ] Commit: `feat(admin-stock): add CSV v2 stock import/export with variant grouping and dry-run preview [RF-14, RNF-04]`

---

## Fase P7 — Hardening, Pruebas y Liberación

**Objetivo:** Verificar seguridad y calidad antes de entregar al cliente.

**Satisface:** RNF-04 · todo el plan de V&V aplicable

### P7.1 Checklist de seguridad del panel

- [ ] Ningún secreto en el repositorio ni en el bundle (`gitleaks` en CI con verificación SHA-256 — `V-14`)
- [ ] Cookies `__Host-admin_session` con `HttpOnly`/`Secure`/`SameSite=Strict` y verificación de `Origin` anti-CSRF
- [ ] JWT restringido a `HS256` (bloqueando `alg: none`) y denylist en KV operando en modo *Fail-Closed*
- [ ] Cero concatenación de strings en consultas GROQ (100% `$params`), `DisallowUnknownFields()` en JSON y validación previa de `_type` (`V-03`, `M-3`, `M-5`)
- [ ] Subida de imágenes validada por *magic bytes* en servidor (bloqueando SVG/HTML) y colores/URLs validados contra inyección CSS y XSS (`V-05`, `V-06`)
- [ ] CSP estricta (`frame-ancestors 'none'`, `object-src 'none'`) y `Cache-Control: no-store` en `/api/*` (`V-13`)
- [ ] Rate limiting y bloqueo por intentos activos usando `X-Vercel-Forwarded-For` (`V-09`)
- [ ] CORS restringido exclusivamente a `ALLOWED_ORIGIN` (sin `*`) y Deployment Protection activo en Preview (`V-09`, `M-9`)
- [ ] Rutas protegidas devuelven 404 a anónimos; `noindex` activo; `.vercelignore` de la tienda excluye rutas de admin (`V-12`)
- [ ] Rotación documentada de `ADMIN_JWT_SECRET` y de `SANITY_ADMIN_WRITE_TOKEN` (`V-10`)
- [ ] `pnpm audit` / `govulncheck` / **OWASP Dependency-Check** sin vulnerabilidades `High`/`Critical` (CVSS ≥ 7.0 — ver `P7.1.5`)
- [ ] **OWASP ZAP** (Baseline Scan en Preview + API/Active Scan en `staging`) ejecutado con **0 alertas `High`/`Critical`** y sin excepciones `Medium` no documentadas en `.zap/rules.tsv` (`P7.1.5`)
- [ ] Bypass controlado de rate limiting exclusivo de `staging` (`RATE_LIMIT_BYPASS_TOKEN` + `X-Scan-Token`) verificado con prueba negativa en `production` (`PC-SEC-RL-01`) y pasada dual sin bypass (`PC-SEC-ZAP-02` — ver `P7.1.6`)
- [ ] Suite E2E de seguridad de sesión Playwright (`tests/e2e/admin/`, `PC-ST-SEC-01`..`PC-ST-SEC-07`) ejecutada contra `staging` (`P7.1.6`)
- [ ] Suite de integración CORS multi-dominio (`PC-IT-CORS-01`..`PC-IT-CORS-05`) validando aislamiento entre `admin`, `admin-api` y el catálogo público (`P7.1.6`)
- [ ] Fixtures de seguridad compartidos (`tests/fixtures/security/` + `testdata/jwt/*.txt`) firmados dinámicamente en runtime con Gitleaks en verde (`P7.1.6`)
- [ ] Pasada pasiva OWASP ZAP Baseline sobre el Preview del catálogo público (`PC-SEC-ZAP-04` — ver `P7.1.6`)
- [ ] Opcional: restricción por IP o Cloudflare Access/Zero Trust delante del subdominio
- [ ] Opcional: 2FA (TOTP) como mejora futura

### P7.1.5 Escaneo Automatizado de Seguridad con OWASP (DAST + SCA)

Debido a que el Panel de Control (`admin/` + `admin-api/`) constituye el principal punto de entrada privilegiado hacia escrituras en Sanity, gestión masiva de stock, moderación e integraciones externas, no basta con análisis estático (`SonarQube`) ni con pruebas unitarias aisladas: se incorpora una suite automatizada basada en estándares y herramientas **OWASP** en CI/CD.

#### 1. Herramientas seleccionadas y alcance de análisis

| Herramienta OWASP | Tipo | Momento de ejecución | Qué analiza y protege |
|---|---|---|---|
| **OWASP ZAP (`Baseline Scan`)** | DAST pasivo | En cada PR sobre entorno Preview / `staging` | Audita respuestas reales HTTP buscando cabeceras faltantes/débiles (`CSP`, `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Cache-Control: no-store`), atributos de cookies (`__Host-admin_session`: `HttpOnly`, `Secure`, `SameSite=Strict`), fugas de stack traces/versiones, CORS permisivo, exposición involuntaria de rutas o *source maps* |
| **OWASP ZAP (`API Scan` + `Full Active Scan`)** | DAST activo | En cada merge a `develop` y previo a release `v2.0.0` **(solo contra `staging`, nunca contra `production`)** | Importa el contrato OpenAPI de `admin-api` (`/api/auth/*`, `/api/admin/*`) y ejecuta ataques controlados de **inyección** (XSS reflejado/almacenado, inyección GROQ, *Path Traversal*, *CSV Formula Injection*, SSRF), **fallos de verificación/sesión** (acceso sin cookie, JWT alterado/`alg: none`, token revocado tras logout, omisión de cabecera `Origin`/CSRF, fuerza bruta) y métodos HTTP indebidos |
| **OWASP Dependency-Check** | SCA | Semanal (cron) + cada PR que modifique `go.mod` o `pnpm-lock.yaml` | Complementa `pnpm audit` y `govulncheck` cruzando las dependencias de `admin/` y `admin-api/` contra la base NVD de CVEs |

> [!NOTE]
> **Escaneo de puertos vs. superficie HTTP expuesta en Vercel Serverless:**
> Al desplegar `admin/` y `admin-api/` en **Vercel Serverless/Edge**, no existen puertos TCP de sistema operativo administrados por el proyecto (el borde solo expone HTTPS en el puerto `443`). Por ello, el análisis de superficie externa mediante **OWASP ZAP** en `staging` se enfoca en **enumeración y *forced browsing* de rutas HTTP**, comprobación de respuestas `404` ante anónimos y verificación de ausencia de `/api/admin/*` y `/api/auth/*` en el dominio público (`.vercelignore`). **Únicamente** si en una iteración futura el panel o un servicio complementario migrara a un VPS o servidor propio, se añadirá escaneo de puertos TCP (`nmap` + revisión de firewall UFW/Security Groups) antes de salir a producción.

#### 2. Matriz de cobertura OWASP Top 10 (2021) y API Security Top 10 (2023)

| Categoría OWASP | Vector de ataque en el Panel | Control y validación automatizada con ZAP / SCA |
|---|---|---|
| **A01 / API1 / API5 — Broken Access Control** | Acceso directo a endpoints `/api/admin/*` sin cookie, manipulación de métodos (`GET`→`DELETE`), enumeración de rutas administrativas en tienda pública | `zaproxy/action-api-scan` sin credenciales verifica respuesta `404`/`401` sistemática en todas las rutas protegidas (`PC-SEC-ZAP-02`) |
| **A02 — Cryptographic Failures** | Cookie `__Host-admin_session` sin `HttpOnly`/`Secure`/`SameSite=Strict`, fuga de tokens en respuestas o caché intermedia | Reglas pasivas ZAP sobre atributos de cookies, TLS y obligatoriedad de `Cache-Control: no-store` (`PC-SEC-ZAP-01`) |
| **A03 / API8 — Injection (XSS, GROQ, CSV, SSRF)** | Inyección GROQ en filtros de productos/sinónimos, *Stored XSS* en moderación de comentarios, inyección CSS en paletas, *CSV Formula Injection* en `export.csv`, SSRF en métricas/Meta | `Full Active Scan` autenticado contra `staging` enviando payloads de inyección sobre esquema OpenAPI (`PC-SEC-ZAP-03`) |
| **A05 — Security Misconfiguration** | `Access-Control-Allow-Origin: *`, ausencia de CSP (`frame-ancestors 'none'`), errores internos HTTP 500 con trazas Go | `Baseline Scan` valida cabeceras globales de `admin/vercel.json` y respuestas de error genéricas (`PC-SEC-ZAP-01`) |
| **A06 — Vulnerable & Outdated Components** | Librerías Go o npm en `admin/` / `admin-api/` con CVEs conocidos explotables | **OWASP Dependency-Check** + `govulncheck` + `pnpm audit` con bloqueo por CVSS ≥ 7.0 (`PC-SEC-SCA-01`) |
| **A07 / API2 — Identification & Authentication Failures** | Aceptación de JWT con `alg: none`, token revocado tras `/api/auth/logout`, fuerza bruta sin HTTP `429`, bypass CSRF sin `Origin` | Pruebas activas autenticadas/negativas verificando denylist Fail-Closed en KV, `HS256` estricto y `429` tras 5 intentos (`PC-SEC-ZAP-02`) |
| **A10 / API7 — Server-Side Request Forgery (SSRF)** | Parámetros manipulados en `/api/admin/metricas` o sincronización Meta apuntando a hosts internos | Fuzzing de parámetros URL/host en API Scan confirmando rechazo por lista blanca fija (`PC-SEC-ZAP-03`) |

#### 3. Integración segura en CI/CD (`.github/workflows/admin-security-owasp.yml`)

1. **Regla estricta de aislamiento de entorno:** `OWASP ZAP Active/API Scan` tiene **terminantemente prohibido** apuntar a la URL de producción. El workflow exige que la URL destino pertenezca al dominio de Preview/`staging` y que `admin-api` esté enlazado al dataset `staging` de Sanity (con webhook de rebuild de producción deshabilitado durante el escaneo para evitar bucles de compilación o consumo de cuota).
2. **Cadena de suministro del workflow (`V-14`):** las GitHub Actions (`zaproxy/action-baseline`, `zaproxy/action-api-scan` y `dependency-check`) se fijan mediante **commit SHA completo** (nunca por tag flotante `@v1` o `@main`) bajo permisos mínimos (`permissions: contents: read, security-events: write`).
3. **Control de falsos positivos (`.zap/rules.tsv`):** cualquier excepción justificada se documenta en `.zap/rules.tsv` con motivo y fecha de revisión (prohibido silenciar reglas `High`/`Critical` de inyección o autenticación).
4. **Visibilidad y Quality Gate de liberación (`v2.0.0`):**
   - Los reportes se exportan en formato **SARIF** hacia la pestaña *Security → Code scanning alerts* de GitHub y como artefacto HTML en cada ejecución.
   - **Criterio bloqueante de merge/release:** **`0` alertas `Critical`/`High`** y **`0` alertas `Medium` sin mitigación o excepción documentada**; `0` CVEs con **CVSS ≥ 7.0**.

#### 4. Casos de prueba OWASP (`Modelo en V`)

- `PC-SEC-ZAP-01`: OWASP ZAP `Baseline Scan` sobre el Preview/`staging` del panel verificando cabeceras de seguridad, CSP, `Cache-Control: no-store` y atributos `__Host-admin_session` (`0` alertas `High`/`Medium` sin excepción).
- `PC-SEC-ZAP-02`: OWASP ZAP `API Scan` no autenticado sobre `admin-api` verificando respuestas `404`/`401`, rechazo de JWT `alg: none` o revocado tras logout, bloqueo por rate-limit (`429`) y rechazo de métodos HTTP no permitidos.
- `PC-SEC-ZAP-03`: OWASP ZAP `Active/API Scan` autenticado contra `staging` (con cookie de sesión de prueba y `Origin` válido/inválido) probando inyecciones GROQ, XSS, inyección CSS, *CSV Formula Injection*, SSRF y defensa CSRF.
- `PC-SEC-SCA-01`: Ejecución conjunta de `OWASP Dependency-Check` + `pnpm audit` + `govulncheck` verificando `0` vulnerabilidades `High`/`Critical` (CVSS ≥ 7.0).

### P7.1.6 Complementos de Seguridad OWASP, E2E de Sesión, CORS Multi-Dominio y Fixtures de Seguridad (Fase 6 — Release 2)

Los siguientes controles complementan directamente a `P7.1.5` y al workflow `.github/workflows/admin-security-owasp.yml` (derivados de la **Fase 6** de `planMejorasPruebas_OWASP_LectorPobre.md`), asegurando que el escaneo dinámico, las pruebas de flujo de sesión y la separación de dominios no sufran falsos negativos ni puntos ciegos durante el desarrollo y liberación de `v2.0.0`.

#### 1. Interacción entre OWASP ZAP Active Scan y el Rate Limiting (`staging`)

- **Problema:** El login del panel (`/api/auth/login`) bloquea con HTTP `429 Too Many Requests` tras `5` intentos fallidos. Un *Active Scan* de ZAP envía cientos de peticiones por minuto; tras las primeras `5`, todas las respuestas serán `429` y el escáner quedará "ciego", produciendo un reporte falsamente limpio.
- **Solución controlada (exclusiva de `staging`):**
  - Definir la variable de entorno `RATE_LIMIT_BYPASS_TOKEN` únicamente en el entorno Preview/`staging` de `admin-api` (nunca configurada en `production`).
  - Configurar ZAP mediante `replacer` rules para enviar el token en una cabecera dedicada (`X-Scan-Token`).
  - El middleware de rate limiting de `admin-api` solo honra el bypass cuando se cumplen **simultáneamente** ambas condiciones: `VERCEL_ENV != "production"` **y** el valor de `X-Scan-Token` coincide con `RATE_LIMIT_BYPASS_TOKEN` usando comparación en tiempo constante (`crypto/subtle.ConstantTimeCompare`).
  - **Validación obligatoria de doble pasada:**
    - `PC-SEC-RL-01` *(prueba negativa obligatoria)*: verificar en suite Go/integración que cuando `VERCEL_ENV == "production"`, la cabecera `X-Scan-Token` es completamente ignorada aun cuando coincida el secreto.
    - Ejecutar el *API Scan* primero **sin** bypass (`PC-SEC-ZAP-02`) para confirmar que el `429` sigue activo, y después el *Full Active Scan* autenticado **con** bypass en `staging` (`PC-SEC-ZAP-03`) para cubrir todos los endpoints.

#### 2. Pruebas E2E de seguridad de sesión con Playwright (`tests/e2e/admin/`, solo `staging`)

ZAP no valida adecuadamente la lógica de estado de sesión en navegador; por ello se implementa la suite `tests/e2e/admin/` en Playwright (ejecutada exclusivamente contra `staging`):

| ID | Flujo | Resultado esperado |
|---|---|---|
| `PC-ST-SEC-01` | Login válido | Cookie `__Host-admin_session` emitida con `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/` y sin atributo `Domain` |
| `PC-ST-SEC-02` | Logout | Token revocado en denylist (Vercel KV); reutilizar la cookie previa en cualquier endpoint devuelve `401` |
| `PC-ST-SEC-03` | Sesión expirada | Redirección limpia a login; sin datos administrativos en caché (`Cache-Control: no-store`) |
| `PC-ST-SEC-04` | Acceso directo a ruta protegida sin sesión | Respuesta `401`/`404`, nunca contenido parcial ni fuga en SSR |
| `PC-ST-SEC-05` | `5` intentos fallidos de login | Bloqueo HTTP `429` en el `6.º` intento con mensaje de error genérico |
| `PC-ST-SEC-06` | Petición mutante sin `Origin` o con `Origin` ajeno | Rechazo CSRF HTTP `403` |
| `PC-ST-SEC-07` | Navegación "atrás" del navegador tras logout | No muestra datos administrativos cacheados en historial ni *bfcache* |

#### 3. Pruebas de integración CORS y `Origin` entre dominios (`admin` ↔ `admin-api`)

Al operar el panel en un dominio independiente del catálogo público (`lectorpobre.com`), la separación de planos de confianza debe probarse explícitamente:

| ID | Caso | Resultado esperado |
|---|---|---|
| `PC-IT-CORS-01` | `Origin` del dominio admin oficial con credenciales | `Access-Control-Allow-Origin` exacto + `Access-Control-Allow-Credentials: true` |
| `PC-IT-CORS-02` | `Origin` del catálogo público (`https://lectorpobre.com`) hacia `admin-api` | Rechazado (`403`, sin cabeceras CORS permisivas — separación estricta de planos) |
| `PC-IT-CORS-03` | `Origin` de subdominio similar (*spoofing*: `https://admin.lectorpobre.com.evil.example`) | Rechazado (comparación exacta por lista blanca, prohibido `endsWith` o regex laxa) |
| `PC-IT-CORS-04` | `Origin: null` | Rechazado (`403`) |
| `PC-IT-CORS-05` | Preflight `OPTIONS` con método HTTP no permitido | Rechazado sin autorización de métodos indebidos |

#### 4. Fixtures compartidos de seguridad (`tests/fixtures/security/` y `testdata/jwt/`)

Reutilizables por las pruebas unitarias Go/TypeScript, la suite Playwright `tests/e2e/admin/` y como diccionario de payloads para ZAP:

| Archivo | Contenido exacto |
|---|---|
| `tests/fixtures/security/jwt.ts` y `testdata/jwt/*.txt` | JWT con `alg: none`, confusión de algoritmo (`alg: HS512` / `RS256`), token expirado (`exp` pasado), `nbf` futuro, firma alterada, `jti` revocado y token sin `exp` |
| `tests/fixtures/security/injection.ts` | Payloads de inyección GROQ (`"] \| *[_type=="secret"`), *Stored XSS* (`<img src=x onerror=...>`, `javascript:`), inyección CSS para paletas (`red;}body{display:none`), y fórmulas CSV (`=HYPERLINK(...)`, `+cmd`, `@SUM`, `-1+1`) |
| `tests/fixtures/security/ssrf.ts` | URLs internas/peligrosas: `169.254.169.254`, `localhost`, `127.0.0.1`, `[::1]`, esquemas `file://`, `gopher://`, y casos de redirección DNS |
| `tests/fixtures/security/headers.ts` | Conjunto esperado de cabeceras de seguridad (`Content-Security-Policy` con `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`, `Cache-Control: no-store`) |

> [!IMPORTANT]
> **Seguridad en fixtures (Gitleaks):** Todos los JWT de prueba deben firmarse **en tiempo de ejecución** dentro de los tests o fábricas con un secreto efímero exclusivo de pruebas. Nunca deben confirmarse tokens firmados con secretos reales; Gitleaks debe permanecer 100 % en verde.

#### 5. Extensión de ZAP Baseline pasivo al Preview del catálogo público (`PC-SEC-ZAP-04`)

- Extender una pasada **Baseline pasiva** (exclusivamente `GET`, sin *Active Scan* y sin riesgo de mutación) sobre la URL de Preview del catálogo público en `.github/workflows/admin-security-owasp.yml` (o workflow dedicado de seguridad):
  - `PC-SEC-ZAP-04`: Auditar respuestas reales del catálogo público y validar la efectividad en producción de `vercel.json` (`CSP`, `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, ausencia de *source maps* o fugas de entorno), exigiendo `0` alertas `High`/`Medium` sin excepción documentada en `.zap/rules.tsv`.

#### 6. Reporte SARIF, Quality Gate y trazabilidad en `docs/VyV_LectorPobre.md`

- Exportar resultados de OWASP ZAP y Dependency-Check en formato **SARIF** hacia GitHub Security (`security-events: write`) junto con los artefactos HTML.
- Registrar obligatoriamente en la matriz de trazabilidad de `docs/VyV_LectorPobre.md` al implementarse el Release 2 todos los nuevos identificadores: `SEC-SCA-*`, `IT-API-*`, `PC-ST-SEC-*`, `PC-IT-CORS-*`, `PC-SEC-RL-*` y `PC-SEC-ZAP-04`.

### P7.2 Pruebas de aceptación

- Ejecutar el subconjunto de V&V del Release 2: ST-18..ST-21, UAT-11, UAT-12..UAT-15, NF-10 y los IDs `PC-*`.
- UAT con el cliente: ciclo completo (login → editar producto → verlo en la tienda → logout).

### P7.3 Liberación

1. Desplegar el proyecto Vercel del panel en producción.
2. Entregar al cliente una guía breve de uso y el procedimiento de recuperación de contraseña (regenerar hash y actualizar la variable de entorno).
3. Mantener Sanity Studio como respaldo durante un periodo de estabilización.

### P7.4 Verificación

- [ ] Todas las pruebas del Release 2 pasan
- [ ] Checklist de seguridad completo
- [ ] Aceptación del cliente
- [ ] Commit: `feat(final): control panel hardening and release [RNF-04]`

---

## 5. Mapa de Dependencias

```mermaid
graph LR
    R1["v1.1.2: Tienda desplegada"] --> V12["v1.2.0 P0.0-A: Buscador y UX Enter"]
    V12 --> V13["v1.3.0 P0.0-B: Subcategorías"]
    V13 --> V14["v1.4.0 P0.0-C: Orden y Precios"]
    V14 --> V15["v1.5.0 P0.0-D: Info y Términos LFPC"]
    V15 --> V17["v1.7.2: Filtros AND + /media + UI/UX"]
    V17 --> V19["v1.9.0: Productos con Variantes"]
    V19 --> P0["v2.0.0 P0: Prerrequisitos"]
    P0 --> P1["P1: Scaffolding"]
    V13 -. "taxonomía lista para admin" .-> P4["P4: Catálogo"]
    V19 -. "esquema variantes + SKU" .-> P4
    V19 -. "retailer_id / variant_key" .-> P65["P6.5: Filtros AND, Sync Meta y CSV Stock"]
    V14 -. "orden default y filtros" .-> P5["P5: Configuración y moderación"]
    P1 --> P2["P2: Autenticación"]
    P2 --> P3["P3: API de administración"]
    P3 --> P4
    P3 --> P5
    P4 --> P6["P6: Métricas"]
    P5 --> P6
    P4 --> P65
    P5 --> P65
    P6 --> P7["P7: Hardening y liberación"]
    P65 --> P7
```

---

## 6. Plan de V&V (reutilización)

Se reutiliza [VyV_LectorPobre.md](file:///c:/Users/j_pab/Documents/dev/lectorPobre/docs/VyV_LectorPobre.md) como marco de verificación (Modelo en V, mismos niveles y criterios de salida).

| Fuente | IDs | Uso en el Plan |
|---|---|---|
| VyV §5.6 | ST-18, ST-19, ST-20, ST-21 | Login, error genérico, ruta protegida, JWT expirado (P2) |
| VyV §6.1.4 | UAT-11 | Acceso del administrador al panel (P2, P7) |
| VyV §6.1.4 | UAT-12..UAT-15 | Edición de contenido; se validan primero en Studio (Release 1) y se re-validan aquí (P4, P5) |
| VyV NF | NF-10 | Protección de acceso (P2, P7) |
| Nuevos (este plan) | `PC-UT-SRCH-*`, `PC-ST-SRCH-*`, `PC-UT-SUB-*`, `PC-UT-ORD-*`, `PC-UT-PRC-*`, `PC-UT-MSUB-*`, `PC-ST-MSUB-*`, `PC-UT-META-*`, `PC-IT-META-*`, `PC-SEC-META-*`, `PC-UT-CSV-*`, `PC-IT-CSV-*`, `PC-SEC-CSV-*`, `PC-SEC-ZAP-*`, `PC-SEC-SCA-*`, `PC-SEC-RL-*`, `PC-ST-SEC-*`, `PC-IT-CORS-*`, `SEC-SCA-*`, `IT-API-*`, `PC-UT-xx`, `PC-IT-xx`, `PC-ST-xx`, `PC-SEC-xx`, `PC-UAT-xx` | Cobertura de mejoras pre-panel (`v1.2.0`–`v1.4.0`), endurecimiento CI/integración (`v1.9.6`) y pruebas específicas del panel, escaneos OWASP, seguridad de sesión/CORS y extras (`v2.0.0`); se agregan al VyV al implementarse |

**Nota:** en el VyV, UT-GO-25 y UT-GO-26 corresponden a pruebas HMAC (webhook), no a login; las pruebas unitarias de login del panel usan los IDs `PC-UT-*`.

---

## 7. Trazabilidad RF/RNF → Fase y Versión

| Requisito | Descripción | Fase / Versión |
|---|---|---|
| RF-18 / RF-23 (ampliado) | Búsqueda multi-término por relevancia sin falsos positivos y confirmación con sugerencias persistentes al presionar `Enter` | **P0.0-A (`v1.2.0`)** |
| RF-04 (ampliado) | Filtrado por subcategorías (incluyendo multi-selección `AND` en `P6.5`), ordenación dinámica (Sanity/cliente) y filtro de precios | **P0.0-B (`v1.3.0`)**, **P0.0-C (`v1.4.0`)**, **P4**, **P5**, **P6.5 (`v2.0.0`)** |
| RF-01 / RF-17 / RF-20 | Páginas públicas `/info` (diagrama de compra SVG) y `/terminos` (LFPC/PROFECO), avisos en WhatsApp y sitemap (edición desde panel en `v2.0.0`) | **P0.0-D (`v1.5.0`)**, **P5 (`v2.0.0`)** |
| RF-08 | Login de administrador | **P2 (`v2.0.0`)** |
| RF-09 | Logout con invalidación | **P2 (`v2.0.0`)** |
| RF-10 | Panel protegido | **P2**, **P3 (`v2.0.0`)** |
| RF-11 | Editar producto (incluye selector múltiple de subcategorías y CRUD de variantes) | **P4 (`v2.0.0`)** |
| RF-12 | Modificar imagen (galería padre e imagen opcional por variante) | **P4 (`v2.0.0`)** |
| RF-13 (ampliado) | Crear/eliminar productos simples, productos con variantes, categorías y subcategorías | **P0.0-B (`v1.3.0`)**, **Plan `v1.9.0`**, **P4 (`v2.0.0`)** |
| RF-14 | Visualizar y editar stock por producto/variante (+ métricas, importación CSV v2 y sincronización automática con Meta Commerce) | **P4**, **P6**, **P6.5 (`v2.0.0`)** |
| RF-15 | Personalización de paleta | **P5 (`v2.0.0`)** |
| RF-16 | Variantes visuales | **P5 (`v2.0.0`)** |
| RF-17 | Enlace WhatsApp y sincronización de disponibilidad en catálogo conectado | **P5**, **P6.5 (`v2.0.0`)** |
| RF-05 | Redes sociales (administración) | **P5 (`v2.0.0`)** |
| RF-06 / RF-07 | Moderación de calificaciones/comentarios | **P5 (`v2.0.0`)** |
| RNF-04 | Seguridad del backend sin estado | **P0, P2, P3, P6.5, P7 (`v2.0.0`)** |
| RNF-06 | Analítica de tráfico (lectura) | **P6 (`v2.0.0`)** |

---

## 8. Riesgos

| Riesgo | Mitigación |
|---|---|
| Fuga del token de escritura | Token exclusivo del panel, solo en servidor, rotación documentada |
| Fuerza bruta al login | Rate limiting + bloqueo en KV leyendo `X-Vercel-Forwarded-For` + hash bcrypt de costo alto |
| Backdoors, Shadow APIs o compromiso en cadena de suministro (CI/CD) | Cero flags de bypass en auth, exclusión `.vercelignore` en tienda pública, Actions fijados por commit SHA completo, `pnpm audit`, `govulncheck`, `gitleaks` y revisión obligatoria de PR |
| Blind Stored XSS en bandeja de moderación | Prohibición total de `v-html` en comentarios/calificaciones de usuarios y renderizado exclusivo como texto plano |
| Un solo administrador/contraseña | Documentar recuperación; evaluar usuarios múltiples y 2FA en una iteración futura |
| Divergencia con los esquemas de Sanity | Esquemas compartidos desde `sanity/`; pruebas de integración contra `staging` |
| Reconstrucciones excesivas de la tienda | Debounce de webhooks y edición por lotes |
| Los clientes descubren la ruta | Dominio separado, sin enlaces, `noindex`, 404 para anónimos, opcional Zero Trust |
| Expiración/revocación de token de Meta o deprecación de Graph API | Data Feed horario como respaldo autónomo, `META_GRAPH_API_VERSION` configurable por entorno y alertas de error visibles en `admin/` |
| Rechazos automáticos de Meta por políticas comerciales o falta de precio | Validación previa en `mapper.go`, omisión controlada de ítems sin precio con aviso en el panel y consulta granular vía `check_batch_request_status` |
| Desfase de propagación (hasta 24 h) en WhatsApp Business App gratuita | Documentar la latencia del catálogo conectado en la app móvil gratuita y mantener la arquitectura preparada para migrar a Cloud API si la demanda lo requiere |
| Desfase / *split-brain* entre inventario SQL (app móvil/PC) y Sanity | Definir la app SQL como fuente única de verdad operativa de stock en ventas presenciales, usar clave estable `(sanity_id, variant_key)`/`sku`, modo `set` idempotente, control `_rev` y marca `updated_at` |
| Conflicto HTTP `409` al actualizar múltiples variantes del mismo producto padre en CSV | Agrupar en `committer.go` todas las filas modificadas del mismo `sanity_id` en un único `patch` atómico por documento padre con `ifRevisionID: _rev` |
| Ambigüedad o duplicación entre subcategorías temáticas y atributos de variante | Delimitar subcategorías a colecciones/temáticas (`Lucha Libre`, `Locales`) y modelar dimensiones físicas vendibles (`Tamaño`, `Acabado`, `Herraje`) exclusivamente en `variantes[].atributos[]` |
| Doble aplicación de ajustes `delta` o archivos CSV corruptos/BOM de Excel | Flujo obligatorio `preview → commit` con vista previa, `idempotencyKey` en Vercel KV, parser RFC 4180 con soporte de BOM UTF-8 y rechazo de binarios |
| Ataques externos al panel (inyecciones GROQ/XSS/CSV/SSRF, fallos de verificación JWT/CSRF, cabeceras débiles, CVEs o superficie expuesta) | Escaneo automatizado **OWASP ZAP** (Baseline + API/Active Scan en `staging` con OpenAPI y reporte SARIF) + **OWASP Dependency-Check** (SCA), reglas en `.zap/rules.tsv` y Quality Gate bloqueante (`0` alertas `High`/`Critical`) en Fase `P7.1.5` |
| Escáner OWASP ZAP Active Scan bloqueado por rate limiting (`429`), generando reportes falsamente limpios | Variable `RATE_LIMIT_BYPASS_TOKEN` + cabecera `X-Scan-Token` exclusiva de `staging` (`VERCEL_ENV != "production"`), comparación en tiempo constante, prueba negativa `PC-SEC-RL-01` y pasada dual con/sin bypass (`P7.1.6`) |

---

*Última actualización: Diciembre 2026 · Versión del documento: `2.4` · Base actual del catálogo: `v1.9.5` → Prerrequisito `v1.9.6` (Pruebas Fases 1–5 y Rendimiento Móvil) · Aplica a LectorPobre ERS v1.5*
*El Release 2 (`v2.0.0`) integra el Panel de Control propio (`admin/` + `admin-api/`) con soporte completo de productos simples y variantes/subproductos sobre la tienda pública consolidada en `v1.9.6`.*
