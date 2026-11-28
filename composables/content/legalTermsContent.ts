/**
 * @file legalTermsContent.ts
 * @description Contenido estructurado y funciones puras para la página `/terminos`
 * de Lector Pobre, alineado con las disposiciones obligatorias de la Ley Federal de
 * Protección al Consumidor (LFPC / PROFECO) y la operación real del taller
 * (cotización sin costo, confirmación con pago del 100% por transferencia, entregas
 * personales en Mérida y punto de recolección opcional en Plaza Diamante).
 * @satisfies RF-01, RF-17, RF-20, RNF-05
 */

import type { StaticSeoMeta } from '~/composables/content/storeInfoContent';

/**
 * Tarjeta de resumen rápido ("En resumen") para escaneo inmediato de derechos y reglas.
 */
export interface TermSummaryHighlight {
    /** Identificador único de la tarjeta resumen. */
    id: string;
    /** Dato o plazo clave destacado visualmente. */
    metric: string;
    /** Título breve del concepto legal. */
    label: string;
    /** Explicación en lenguaje claro de una línea. */
    detail: string;
    /** ID de la sección destino dentro de `/terminos`. */
    anchorId: string;
}

/**
 * Cláusula estructurada de Términos y Condiciones.
 */
export interface TermSection {
    /** Identificador único usado como ancla `#id` en la URL. */
    id: string;
    /** Número secuencial visible (`1`..`8`). */
    number: string;
    /** Título de la sección legal. */
    title: string;
    /** Resumen directo en lenguaje sencillo antes del texto completo. */
    summary: string;
    /** Párrafos normativos breves de la sección. */
    paragraphs: readonly string[];
    /** Lista opcional de puntos clave. */
    bullets?: readonly string[];
    /** Pregunta aclaratoria opcional desplegable (accesible). */
    faqQuestion?: string;
    /** Respuesta a la aclaración desplegable. */
    faqAnswer?: string;
}

/**
 * Elemento de navegación para la tabla de contenidos (TOC).
 */
export interface TocItem {
    /** Identificador de ancla correspondiente a la sección. */
    id: string;
    /** Número de sección. */
    number: string;
    /** Título corto mostrado en el índice. */
    title: string;
}

export const TERMS_LAST_UPDATED = '28 de noviembre de 2026';

export const TERMS_SEO: StaticSeoMeta = {
    title: 'Términos y Condiciones | Lector Pobre',
    description:
        'Consulta los Términos y Condiciones de Lector Pobre conforme a la Ley Federal de Protección al Consumidor (LFPC): cotizaciones sin costo, compras por transferencia, entregas en Mérida y Plaza Diamante, revocación de 5 días hábiles y garantía de 90 días.',
};

export const TERMS_SUMMARY_HIGHLIGHTS: readonly TermSummaryHighlight[] = [
    {
        id: 'summary-payment',
        metric: 'Entrega en Mérida',
        label: 'Eventos o Plaza Diamante',
        detail: 'Cotizar es gratis; al confirmar tu compra pagas el 100% por transferencia y eliges evento/punto acordado o Plaza Diamante (+$10 MXN).',
        anchorId: 'pago-y-entregas',
    },
    {
        id: 'summary-revocation',
        metric: '5 días hábiles',
        label: 'Derecho de revocación',
        detail: 'En compras confirmadas a distancia puedes cancelar dentro de los 5 días hábiles posteriores a recibir tus piezas.',
        anchorId: 'revocacion',
    },
    {
        id: 'summary-warranty',
        metric: '90 días naturales',
        label: 'Garantía legal mínima',
        detail: 'Respaldamos todas las piezas nuevas ante defectos de fabricación con reparación, cambio o reembolso íntegro.',
        anchorId: 'garantia',
    },
];

export const TERMS_SECTIONS: readonly TermSection[] = [
    {
        id: 'modalidad',
        number: '1',
        title: 'Identidad del taller, catálogo y naturaleza de las piezas',
        summary:
            'Lector Pobre es un taller independiente de ilustración en Yucatán que opera como catálogo visual con confirmación directa por WhatsApp.',
        paragraphs: [
            'Lector Pobre es un emprendimiento independiente de arte e ilustración a cargo de Cecilia Canul, con operación en Yucatán, México. Este sitio web funciona como catálogo informativo sin cobros automáticos ni registro de cuentas: tu selección se envía a nuestro WhatsApp oficial para verificar existencias reales y concretar el pedido.',
            'Todas las piezas exhibidas en este catálogo en línea son productos nuevos de primera calidad y corresponden a ilustraciones originales e independientes (arte de autor / fan art) diseñadas por la artista; no constituyen mercancía oficial ni licenciada por terceros o promotoras externas.',
            'Al tratarse de piezas elaboradas en pequeños lotes con procesos semiartesanales (como recubrimientos de resina o cortes manuales), pueden existir variaciones mínimas propias del trabajo manual o ligeras diferencias de tono respecto a la calibración de cada pantalla, sin que ello represente un defecto de fabricación.',
        ],
    },
    {
        id: 'precios-confirmacion',
        number: '2',
        title: 'Cotizaciones sin costo, precios y comprobante de compra',
        summary:
            'Usar el carrito web o pedir cotización por Facebook o WhatsApp es totalmente gratuito y no genera cobro ni reserva hasta que confirmas tu compra.',
        paragraphs: [
            'Los precios mostrados en el catálogo están expresados en pesos mexicanos (MXN) y reflejan el monto total a pagar por cada artículo. Agregar piezas al carrito web o solicitar información por Facebook o WhatsApp genera únicamente una cotización sin costo y no implica pago ni reserva automática de inventario.',
            'Antes de realizar cualquier transferencia para asegurar tu pedido, te confirmaremos por escrito vía WhatsApp:',
        ],
        bullets: [
            'La disponibilidad real de cada pieza en ese momento.',
            'Las características principales, medidas o acabados de los productos elegidos.',
            'El total exacto a pagar en MXN y, en caso de elegir recolección en Plaza Diamante, el desglose de la cuota opcional de $10 MXN.',
            'La fecha, lugar u horarios disponibles según la modalidad de entrega que selecciones.',
        ],
        faqQuestion: '¿Cómo obtengo mi comprobante de compra?',
        faqAnswer:
            'El mensaje de confirmación del pedido junto con el comprobante de tu transferencia validado en el chat oficial de WhatsApp funge como comprobante de compraventa. Te recomendamos conservar esa conversación para recoger tu pedido o tramitar cualquier garantía.',
    },
    {
        id: 'pago-y-entregas',
        number: '3',
        title: 'Confirmación de compra y modalidades de entrega en Mérida',
        summary:
            'Para asegurar tus piezas se realiza el pago del 100% por transferencia. Entregamos sin costo en eventos o puntos acordados en Mérida, o en Plaza Diamante por $10 MXN adicionales.',
        paragraphs: [
            'Actualmente Lector Pobre maneja únicamente entregas locales en Mérida, Yucatán; por el momento no realizamos envíos por paquetería. Debido a nuestro inventario limitado, una vez confirmada la disponibilidad por WhatsApp, la compra se asegura mediante transferencia bancaria por el 100% del monto acordado.',
            'Puedes elegir entre dos modalidades de entrega:',
        ],
        bullets: [
            'Entrega directa sin costo adicional: En el próximo evento de lucha libre, bazar donde participe Lector Pobre o en un punto de encuentro acordado previamente en Mérida bajo disponibilidad de tiempo de la artista o de su socio. Al entregar, revisaremos las piezas contigo para confirmar que todo esté completo y en buen estado.',
            'Recolección en punto fijo — Local aliado en Plaza Diamante (cuota opcional de $10 MXN): Ubicado cerca del Zócalo de Mérida, esta alternativa te permite recoger tu pedido en un horario más amplio y en un punto fijo sin depender de nuestra agenda ni esperar al siguiente evento.',
        ],
        faqQuestion: '¿Cómo funciona exactamente la entrega en Plaza Diamante?',
        faqAnswer:
            'Una vez depositado tu pedido en el local, te enviaremos por WhatsApp evidencia fotográfica de tu paquete sellado, el nombre/ubicación exacta del local, sus horarios vigentes y el plazo máximo para recogerlo. Los horarios de apertura dependen de la operación del local tercero y siempre te los informaremos antes de confirmar. Lector Pobre mantiene el respaldo de que recibas tu pedido completo y en buen estado al recogerlo; si surge algún contratiempo al acudir al local, escríbenos de inmediato por WhatsApp para resolverlo.',
    },
    {
        id: 'revocacion',
        number: '4',
        title: 'Derecho de revocación en compras a distancia (5 días hábiles)',
        summary:
            'Conforme al artículo 56 de la LFPC, al concretarse tu compra por WhatsApp y transferencia cuentas con 5 días hábiles tras recibir tus piezas para cancelar, devolviéndolas sin uso e intactas.',
        paragraphs: [
            'Dado que la selección, confirmación y pago de tu pedido se formalizan mediante comunicación electrónica (página web, WhatsApp y transferencia), dispones por ley de un plazo de 5 días hábiles contados a partir de la fecha en que recibes o recoges físicamente el producto para revocar tu compra sin necesidad de justificar el motivo.',
            'También puedes cancelar tu pedido en cualquier momento antes de la entrega física (o antes de que sea depositado en Plaza Diamante) y solicitar la devolución del 100% de tu transferencia.',
            'Para que la revocación tras la entrega sea procedente, deberás notificarnos dentro de los 5 días hábiles por el mismo WhatsApp donde realizaste tu pedido y devolver las piezas en entrega personal (corriendo por tu cuenta el traslado). El reembolso se realiza únicamente después de recibir y verificar físicamente que el producto cumple con todas las siguientes condiciones:',
        ],
        bullets: [
            'Stickers (clásicos y holográficos): sin haber sido desprendidos ni parcialmente de su papel respaldo, planos, sin dobleces, humedad, marcas de uña ni rayones en el acabado.',
            'Pines y llaveros de acrílico con resina: sin señales de uso, sin rayones ni golpes en la superficie, con postes, broches y argollas intactos, y en su soporte o empaque original.',
            'Prints, tote bags y otros artículos: sin dobleces, manchas, arrugas de uso, olores ni lavado.',
            'Si al momento de la revisión física la pieza presenta señales de uso, manipulación indebida o daños posteriores a la entrega, la revocación por cambio de opinión no será procedente y el artículo quedará a disposición del cliente.',
        ],
        faqQuestion: '¿Qué pasa con los $10 MXN de Plaza Diamante o cambios después de 5 días hábiles?',
        faqAnswer:
            'Si cancelas por cambio de opinión una vez utilizado el servicio opcional de recolección en Plaza Diamante, la cuota de $10 MXN del local tercero no es reembolsable (salvo error o defecto atribuible a Lector Pobre). Concluido el plazo legal de 5 días hábiles no realizamos cambios ni devoluciones por gusto, manteniéndose vigente únicamente la garantía de 90 días por defectos de fabricación.',
    },
    {
        id: 'garantia',
        number: '5',
        title: 'Garantía legal mínima por defectos de fabricación (90 días naturales)',
        summary:
            'Todos los productos nuevos del catálogo cuentan con 90 días naturales de garantía legal por defectos de fabricación, materiales o incumplimiento.',
        paragraphs: [
            'De conformidad con la LFPC, todas las piezas nuevas adquiridas en Lector Pobre cuentan con una garantía mínima obligatoria de 90 días naturales contados a partir de la fecha en que recibes o recoges tu pedido. Ningún aviso interno puede reducir ni anular este plazo.',
            'Si una pieza presenta un defecto de fabricación, fallas en sus materiales o no corresponde a lo confirmado en tu pedido, podrás elegir entre la reparación, la reposición por una pieza igual (sujeta a disponibilidad) o la devolución íntegra del monto pagado, sin perjuicio de los demás derechos y compensaciones que resulten procedentes conforme a los artículos 92, 92 BIS y 92 TER de la LFPC.',
            'La garantía aplica exclusivamente por defectos de origen y no cubre:',
        ],
        bullets: [
            'Desgaste natural por uso cotidiano.',
            'Daños ocasionados por caídas, golpes, raspones, humedad excesiva, exposición prolongada al calor/sol o sustancias químicas.',
            'Incumplimiento de las recomendaciones básicas de cuidado publicadas en nuestra página de información (/info).',
        ],
        faqQuestion: '¿Cómo solicito una garantía?',
        faqAnswer:
            'Escríbenos al WhatsApp oficial adjuntando tu comprobante de pedido (captura de la confirmación) y fotos o un video breve donde se aprecie el defecto para coordinar la revisión y solución a la brevedad.',
    },
    {
        id: 'comisiones-y-eventos',
        number: '6',
        title: 'Encargos personalizados (comisiones) y ventas en eventos',
        summary:
            'Las comisiones hechas a medida se acuerdan por separado directamente con la artista y las piezas con detalles estéticos solo se venden en persona en eventos.',
        paragraphs: [
            'Los encargos personalizados o comisiones de ilustración a la medida se cotizan y acuerdan directamente con la artista Cecilia Canul a través de sus redes sociales oficiales o WhatsApp. Estas operaciones quedan fuera del flujo del catálogo web y se rigen por las especificaciones, tiempos y condiciones que se pacten por escrito antes de iniciar el trabajo.',
            'Por tratarse de obras elaboradas bajo especificaciones exclusivas del cliente, las comisiones personalizadas no admiten cancelación por cambio de opinión una vez iniciado el proceso creativo o de producción, salvo incumplimiento en lo acordado.',
            'Respecto a piezas con detalles estéticos menores ofrecidas con descuento, estas no se comercializan a través de este sitio web, Facebook ni WhatsApp: únicamente están disponibles de manera presencial en eventos, donde se informa y muestra directamente el detalle antes de la compra conforme al artículo 14 de la LFPC.',
        ],
    },
    {
        id: 'privacidad-contacto',
        number: '7',
        title: 'Reseñas, protección de datos y canales de atención',
        summary:
            'Tus datos se usan únicamente para coordinar tus pedidos y entregas; nuestras aclaraciones se atienden en WhatsApp y en las redes oficiales del pie de página.',
        paragraphs: [
            'Este sitio web no solicita contraseñas ni almacena datos bancarios. Las reseñas enviadas desde las fichas de producto pasan por moderación previa únicamente para prevenir spam o lenguaje ofensivo.',
            'Los datos personales que compartas al contactarnos por WhatsApp (como nombre, teléfono o comprobante de transferencia) se utilizan de forma confidencial y exclusiva para gestionar tu pedido, identificar tu paquete en caso de recolección en Plaza Diamante y atender garantías o aclaraciones, conforme al artículo 76 BIS de la LFPC.',
            'Para dudas, cancelaciones, garantías o aclaraciones sobre cualquier pedido, puedes comunicarte directamente a través de nuestro WhatsApp oficial o mediante las redes sociales oficiales de la artista disponibles en el pie de página de este sitio.',
        ],
    },
    {
        id: 'vigencia',
        number: '8',
        title: 'Vigencia y actualizaciones',
        summary:
            'Estos términos se mantienen actualizados en esta dirección URL y aplican conforme a la versión vigente al confirmar tu pedido.',
        paragraphs: [
            'Lector Pobre podrá actualizar estos Términos y Condiciones cuando cambien sus procesos operativos (por ejemplo, al habilitar nuevos canales de contacto, puntos de entrega o modalidades de envío). Cualquier modificación aplicará únicamente a pedidos confirmados a partir de su publicación en esta página y nunca afectará derechos ya adquiridos en compras previas.',
        ],
    },
];

export const TERMS_LEGAL_DISCLAIMER =
    'Nota informativa: estos Términos y Condiciones describen la operación de Lector Pobre en cumplimiento con las disposiciones aplicables de la Ley Federal de Protección al Consumidor (LFPC) en México. Para atención directa, contáctanos en el WhatsApp oficial o en las redes sociales indicadas en el pie de página.';

/**
 * Construye los elementos de navegación para la tabla de contenidos de `/terminos`.
 *
 * @param sections - Arreglo ordenado de secciones legales.
 * @returns Lista compacta de enlaces de ancla para el índice.
 * @satisfies RF-20, RNF-05
 */
export function buildTermsTocItems(sections: readonly TermSection[]): TocItem[] {
    return sections.map((section) => ({
        id: section.id,
        number: section.number,
        title: section.title,
    }));
}

/**
 * Busca una sección legal por su identificador de ancla.
 *
 * @param sections - Arreglo de secciones disponibles.
 * @param id - Identificador de ancla buscado.
 * @returns Sección coincidente o `undefined` si no existe.
 */
export function findTermSectionById(
    sections: readonly TermSection[],
    id: string
): TermSection | undefined {
    const cleanId = id.trim();
    if (!cleanId) return undefined;
    return sections.find((section) => section.id === cleanId);
}
