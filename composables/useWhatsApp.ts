/**
 * @file useWhatsApp.ts
 * @description Composable y funciones puras para el formateo de precios en MXN y la generación
 * de enlaces de contacto y cotización directa por WhatsApp (`https://wa.me/...`).
 * Soporta tanto la consulta individual de un producto con plantilla configurable (`{{nombre}}`, `{{precio}}`)
 * como el desglose estructurado de la Lista de Pedido (carrito de cotización).
 * Cumple la regla estricta de cero emojis en plantillas generadas.
 * @satisfies RF-17
 */

export interface WhatsAppOrderItem {
    id: string;
    nombre: string;
    cantidad: number;
    precio?: number;
    varianteLabel?: string;
    sku?: string;
}

const DEFAULT_TEMPLATE = [
    'Hola Lector Pobre, me interesa consultar disponibilidad de esta pieza del catálogo web:',
    '',
    '- {{cantidad}}x {{nombre}} — {{precio}}',
    '',
    '¿Me podrían confirmar si la tienen disponible y las opciones de entrega en Mérida? ¡Gracias!',
].join('\n');
const NOMBRE_TOKEN_REGEX = /\{\{\s{0,5}nombre\s{0,5}\}\}/gi;
const VARIANTE_TOKEN_REGEX = /\{\{\s{0,5}variante\s{0,5}\}\}/gi;
const PRECIO_TOKEN_REGEX = /\{\{\s{0,5}precio\s{0,5}\}\}/gi;
const CANTIDAD_TOKEN_REGEX = /\{\{\s{0,5}cantidad\s{0,5}\}\}/gi;
const MIN_WHATSAPP_DIGITS = 10;
const MAX_WHATSAPP_DIGITS = 15;

/**
 * Formatea el nombre visible de un producto adjuntando su variante entre paréntesis
 * cuando existe (p. ej. `"Sticker Psycho Clown (Grande · Holográfico)"`).
 */
export function formatWhatsAppProductLabel(
    nombre: string,
    varianteLabel?: string
): string {
    const cleanVariant = varianteLabel?.trim() ?? '';
    return cleanVariant.length > 0 ? `${nombre} (${cleanVariant})` : nombre;
}

/**
 * Formatea un monto numérico como moneda mexicana (`$XX.XX MXN`) o devuelve el texto de respaldo.
 *
 * @param precio Monto en pesos mexicanos.
 * @param textoSinPrecio Texto a mostrar cuando el precio no está definido o es 0.
 * @returns Cadena formateada.
 */
export function formatearPrecioMXN(
    precio?: number | null,
    textoSinPrecio = 'por cotizar'
): string {
    if (typeof precio === 'number' && precio > 0) {
        return `$${precio.toFixed(2)} MXN`;
    }
    return textoSinPrecio;
}

/**
 * Codifica una cadena para URL según RFC 3986, codificando además caracteres como
 * '(', ')', '*', '!' y "'" para evitar que servicios intermedios de redirección
 * (como wa.me de Meta) o analizadores de WhatsApp alteren o corrompan el texto.
 */
export function codificarParaWhatsApp(texto: string): string {
    return encodeURIComponent(texto).replaceAll(
        /[!'()*]/g,
        (c) => `%${(c.codePointAt(0) ?? 0).toString(16).toUpperCase()}`
    );
}

/**
 * Limpia el número telefónico dejando únicamente dígitos en formato internacional sin '+'
 * y valida que su longitud esté entre 10 y 15 dígitos (V-07). Si es inválido, retorna cadena vacía.
 *
 * @param numero Número de WhatsApp configurado.
 * @returns Cadena de dígitos limpia (10 a 15 dígitos) o `""` si no cumple el rango.
 */
export function sanitizarNumeroWhatsApp(numero: string): string {
    const clean = (numero ?? '').replaceAll(/\D/g, '');
    if (clean.length < MIN_WHATSAPP_DIGITS || clean.length > MAX_WHATSAPP_DIGITS) {
        return '';
    }
    return clean;
}

/**
 * Verifica en tiempo de compilación (prebuild) que el número de WhatsApp configurado en Sanity
 * coincida con `EXPECTED_WHATSAPP_NUMBER` cuando dicha variable de entorno está definida (V-07).
 *
 * @param numeroSanity Valor de `configuracionGlobal.numeroWhatsApp` obtenido desde Sanity.
 * @param numeroEsperadoEnv Valor de la variable `EXPECTED_WHATSAPP_NUMBER` (opcional).
 * @throws Error si `EXPECTED_WHATSAPP_NUMBER` está definido y difiere del número en Sanity.
 */
export function verificarIntegridadNumeroWhatsApp(
    numeroSanity: string | null | undefined,
    numeroEsperadoEnv: string | null | undefined
): void {
    const esperadoTrim = numeroEsperadoEnv?.trim() ?? '';
    if (esperadoTrim.length === 0) {
        return;
    }

    const esperadoLimpio = sanitizarNumeroWhatsApp(esperadoTrim);
    const actualLimpio = sanitizarNumeroWhatsApp(numeroSanity ?? '');

    if (esperadoLimpio.length === 0 || actualLimpio !== esperadoLimpio) {
        throw new Error(
            `[V-07 SEGURIDAD] El numeroWhatsApp en Sanity (${actualLimpio || 'vacío/inválido'}) no coincide con EXPECTED_WHATSAPP_NUMBER.`
        );
    }
}

/**
 * Construye la URL de WhatsApp para consultar por un producto individual.
 * Reemplaza las variables `{{nombre}}` y `{{precio}}` en la plantilla configurada en Sanity.
 *
 * @param numero Número de teléfono en formato internacional (ej. '5219991234567').
 * @param nombreProducto Nombre del producto a consultar.
 * @param plantilla Plantilla opcional desde `ConfiguracionGlobal.mensajeWhatsApp`.
 * @param precio Precio opcional del producto en MXN.
 * @returns URL completa `https://wa.me/...` con el mensaje codificado.
 */
export function construirUrlWhatsApp(
    numero: string,
    nombreProducto: string,
    plantilla?: string,
    precio?: number,
    cantidad = 1,
    varianteLabel?: string
): string {
    const cleanPhone = sanitizarNumeroWhatsApp(numero);
    const trimmedTemplate = plantilla?.trim() ?? '';
    const baseTemplate =
        trimmedTemplate.length > 0 ? trimmedTemplate : DEFAULT_TEMPLATE;

    const safeCantidad =
        typeof cantidad === 'number' && Number.isFinite(cantidad) && cantidad >= 1
            ? Math.floor(cantidad)
            : 1;
    const precioFormateado = formatearPrecioMXN(precio, 'Precio por confirmar');
    const contieneTokenNombre = NOMBRE_TOKEN_REGEX.test(baseTemplate);
    NOMBRE_TOKEN_REGEX.lastIndex = 0;
    const contieneTokenVariante = VARIANTE_TOKEN_REGEX.test(baseTemplate);
    VARIANTE_TOKEN_REGEX.lastIndex = 0;

    const cleanVariant = varianteLabel?.trim() ?? '';
    const displayName = contieneTokenVariante
        ? nombreProducto
        : formatWhatsAppProductLabel(nombreProducto, cleanVariant);

    let mensaje = baseTemplate
        .replaceAll(NOMBRE_TOKEN_REGEX, () => displayName)
        .replaceAll(VARIANTE_TOKEN_REGEX, () => cleanVariant)
        .replaceAll(PRECIO_TOKEN_REGEX, () => precioFormateado)
        .replaceAll(CANTIDAD_TOKEN_REGEX, () => String(safeCantidad));

    if (!contieneTokenNombre && displayName) {
        mensaje = `${mensaje}: ${displayName}`;
    }

    return `https://wa.me/${cleanPhone}?text=${codificarParaWhatsApp(mensaje)}`;
}

/**
 * Construye la URL de WhatsApp con el desglose completo de la Lista de Pedido (carrito de cotización).
 * No utiliza emojis de sistema y codifica caracteres especiales según RFC 3986.
 *
 * @param numero Número de teléfono en formato internacional.
 * @param items Lista de productos seleccionados con sus cantidades.
 * @param totalEstimado Suma total estimada del pedido.
 * @returns URL completa `https://wa.me/...` lista para abrir en nueva pestaña.
 */
export function construirUrlWhatsAppCarrito(
    numero: string,
    items: WhatsAppOrderItem[],
    totalEstimado: number
): string {
    const cleanPhone = sanitizarNumeroWhatsApp(numero);

    if (items.length === 0) {
        const saludoVacio =
            'Hola Lector Pobre, vi su catálogo web y me gustaría preguntar por disponibilidad de piezas y próximas fechas de entrega en Mérida. ¡Gracias!';
        return `https://wa.me/${cleanPhone}?text=${codificarParaWhatsApp(saludoVacio)}`;
    }

    const lineasProductos = items.map((item) => {
        const etiqueta = formatWhatsAppProductLabel(item.nombre, item.varianteLabel);
        if (typeof item.precio === 'number' && item.precio > 0) {
            const subtotal = item.precio * item.cantidad;
            return `- ${item.cantidad}x ${etiqueta} — ${formatearPrecioMXN(subtotal)}`;
        }
        return `- ${item.cantidad}x ${etiqueta} — Precio por confirmar`;
    });

    const bloques = [
        'Hola Lector Pobre, me gustaría consultar disponibilidad y cotizar las siguientes piezas del catálogo web:',
        '',
        ...lineasProductos,
        '',
        `*Subtotal de piezas:* $${totalEstimado.toFixed(2)} MXN`,
        '',
        'Quedo al pendiente para confirmar existencias y acordar entrega en Mérida (evento/punto de encuentro o Plaza Diamante). ¡Gracias!',
    ];

    const mensajeCompleto = bloques.join('\n');
    return `https://wa.me/${cleanPhone}?text=${codificarParaWhatsApp(mensajeCompleto)}`;
}

/**
 * Composable que expone los generadores de enlaces de WhatsApp y formateo de moneda.
 */
export function useWhatsApp() {
    return {
        formatearPrecioMXN,
        sanitizarNumeroWhatsApp,
        verificarIntegridadNumeroWhatsApp,
        construirUrlWhatsApp,
        construirUrlWhatsAppCarrito,
        codificarParaWhatsApp,
    };
}
