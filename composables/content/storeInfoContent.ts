/**
 * @file storeInfoContent.ts
 * @description Contenido estructurado y lógica pura para la página institucional `/info`
 * de Lector Pobre, incluyendo historia del taller, atributos de marca, pasos del flujo
 * de compra (diagrama SVG y lista accesible) y cuidados básicos de las piezas.
 * @satisfies RF-01, RF-05, RF-17, RF-20, RNF-05
 */

export type BrandHighlightIcon = 'palette' | 'sparkles' | 'mapPin' | 'messageCircle';
export type FlowAccentToken = 'primario' | 'secundario' | 'whatsapp' | 'acento';

/**
 * Datos SEO estáticos de la página `/info`.
 */
export interface StaticSeoMeta {
    /** Título de página para etiqueta `<title>` y Open Graph. */
    title: string;
    /** Descripción breve para meta description y redes sociales. */
    description: string;
}

/**
 * Tarjeta de atributo distintivo del emprendimiento.
 */
export interface BrandHighlight {
    /** Identificador único del atributo. */
    id: string;
    /** Título corto de la tarjeta. */
    title: string;
    /** Explicación breve enfocada en el visitante. */
    description: string;
    /** Etiqueta superior de contexto. */
    badge: string;
    /** Clave de ícono Lucide asociado. */
    iconKey: BrandHighlightIcon;
}

/**
 * Paso individual del proceso de compra y cotización por WhatsApp.
 */
export interface PurchaseFlowStep {
    /** Número formateado del paso (`01`..`04`). */
    stepNumber: string;
    /** Identificador único del paso. */
    id: string;
    /** Etiqueta corta mostrada dentro del nodo SVG. */
    shortTitle: string;
    /** Título completo del paso para lectura detallada. */
    title: string;
    /** Resumen breve debajo del título en el SVG. */
    summary: string;
    /** Explicación completa mostrada en la línea de tiempo accesible. */
    detail: string;
    /** Token cromático del sistema Neo-Pop asociado al paso. */
    accentToken: FlowAccentToken;
    /** Ruta vectorial SVG (viewBox 24x24) del ícono representativo. */
    svgIconPath: string;
}

/**
 * Nodo geométrico calculado para posicionar cada paso dentro del diagrama SVG.
 */
export interface PurchaseFlowNode extends PurchaseFlowStep {
    /** Coordenada horizontal inicial de la tarjeta en el SVG. */
    x: number;
    /** Centro horizontal del nodo dentro del SVG. */
    centerX: number;
    /** Indica si existe un paso posterior hacia el cual dibujar flecha. */
    hasNext: boolean;
    /** Coordenada horizontal inicial del conector hacia el siguiente nodo. */
    arrowStartX: number;
    /** Coordenada horizontal final del conector hacia el siguiente nodo. */
    arrowEndX: number;
}

/**
 * Recomendación básica de cuidado por tipo de pieza artesanal.
 */
export interface CareGuideline {
    /** Identificador único de la recomendación. */
    id: string;
    /** Categoría o material al que aplica. */
    category: string;
    /** Consejo práctico de conservación. */
    recommendation: string;
}

export const FLOW_DIAGRAM_VIEWBOX_WIDTH = 920;
export const FLOW_DIAGRAM_VIEWBOX_HEIGHT = 210;
export const FLOW_CARD_WIDTH = 196;
export const FLOW_CARD_HEIGHT = 172;
export const FLOW_CARD_TOP_Y = 16;
export const FLOW_CARD_GAP = 32;
export const FLOW_START_X = 20;
export const FLOW_ARROW_PADDING = 4;

export const STORE_INFO_SEO: StaticSeoMeta = {
    title: 'Sobre Lector Pobre | Arte e Ilustración de Yucatán',
    description:
        'Conoce qué es Lector Pobre, un taller independiente de arte e ilustración en Yucatán con llaveros, pines, stickers, prints y tote bags. Descubre además como funciona nuestra compra de productos vía WhatsApp.',
};

export const BRAND_STORY_PARAGRAPHS: readonly string[] = [
    'Lector Pobre es un emprendimiento independiente de arte e ilustración nacido en Yucatán. Aquí encontrarás piezas originales diseñadas por la artista Cecilia Canul "Lector Pobre" en redes sociales: llaveros de acrílico con protección de resina, pines, stickers ilustrados, art prints, tote bags, accesorios de colección y ¡mucho más!',
    'Aunque el nombre pueda sonar literario, Lector Pobre no es una librería ni se dedica a la venta de libros: es un catálogo visual de arte y mercancía de autor creado en pequeños lotes y con acabado semiartesanal.',
    'Para mantener un trato cercano y confirmar existencias reales de cada pieza antes de cualquier pago, el sitio funciona como catálogo interactivo sin cobros automáticos: armas tu lista en el carrito o eliges una pieza y concretas tu pedido directamente por WhatsApp.',
    'La artista Cecilia Canul (Lector Pobre) también maneja ilustraciones y dibujos bajo un esquema de comisiones, puede contactarla por medio de sus redes sociales como su instagram @lector_pobre.',
];

export const BRAND_HIGHLIGHTS: readonly BrandHighlight[] = [
    {
        id: 'original-art',
        title: 'Ilustración y diseño propio',
        description:
            'Cada diseño es único, realizado directamente por la artista y emprendedora. El estilo visual de la página web es resultado de su visión artistica.',
        badge: 'Autoría',
        iconKey: 'palette',
    },
    {
        id: 'crafted-detail',
        title: 'Acabado semi artesanal y stock limitado',
        description:
            'Para garantizar que cada pieza sea única a su manera, y mantener la calidad de las mismas, se realizan siguiendo un proceso semi artesanal, produciendo en cantidades pequeñas por periodo.',
        badge: 'Taller',
        iconKey: 'sparkles',
    },
    {
        id: 'yucatan-roots',
        title: 'Hecho desde Yucatán',
        description:
            'Proyecto independiente yucateco que busca otorgarle a los aficionados la posibilidad de conseguir productos de buena calidad a un buen precio. Siguiendo un trato de venta fan a fan con entregas personales presenciales.',
        badge: 'Origen',
        iconKey: 'mapPin',
    },
    {
        id: 'direct-whatsapp',
        title: 'Trato directo por WhatsApp',
        description:
            'Sin chachareo empresarial, no formularios, no trato impersonal: confirmas DISPONIBILIDAD, total en MXN (pesos mexicanos) y entrega directo con la artista.',
        badge: 'Atención Personalizada',
        iconKey: 'messageCircle',
    },
];

export const PURCHASE_FLOW_STEPS: readonly PurchaseFlowStep[] = [
    {
        stepNumber: '01',
        id: 'explore',
        shortTitle: 'Explora',
        title: 'Explora el catálogo',
        summary: 'Filtra por categoría y precio',
        detail: 'Navega por categorías, subcategorías, rangos de presupuesto o usa el buscador inteligente para encontrar las piezas de tu preferencia.',
        accentToken: 'primario',
        svgIconPath:
            'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    },
    {
        stepNumber: '02',
        id: 'select',
        shortTitle: 'Elige',
        title: 'Arma tu pedido',
        summary: 'Carrito o producto individual',
        detail: 'Agrega varias piezas al carrito de compras para cotizar en conjunto, o entra a un producto específico para pedirlo al instante. Sin trabas, ni letras pequeñas, ¡así de fácil!',
        accentToken: 'secundario',
        svgIconPath:
            'M18 6h-2c0-2.21-1.79-4-4-4S8 3.79 8 6H6c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-6-2c1.1 0 2 .9 2 2h-4c0-1.1.9-2 2-2zm6 16H6V8h2v2c0 .55.45 1 1 1s1-.45 1-1V8h4v2c0 .55.45 1 1 1s1-.45 1-1V8h2v12z',
    },
    {
        stepNumber: '03',
        id: 'quote',
        shortTitle: 'Cotiza',
        title: 'Confirma por WhatsApp',
        summary: 'Inventario real y total en MXN',
        detail: 'Envía el mensaje preconfigurado por WhatsApp para cotizar sin costo, confirmar existencias en tiempo real y revisar el total en MXN. Si decides asegurar tu compra, confirmas con el pago del 100% por transferencia y eliges tu modalidad de entrega en Mérida.',
        accentToken: 'whatsapp',
        svgIconPath:
            'M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z',
    },
    {
        stepNumber: '04',
        id: 'receive',
        shortTitle: 'Recibe',
        title: 'Recibe y revisa',
        summary: 'Evento o Plaza Diamante',
        detail: 'Recoge sin costo adicional en el siguiente evento, bazar o punto de encuentro acordado en Mérida, o elige recolección en el local aliado de Plaza Diamante (cerca del Zócalo) por $10 MXN adicionales con horarios más amplios. Revisa tus piezas al recibirlas y consulta nuestros términos y condiciones.',
        accentToken: 'acento',
        svgIconPath:
            'M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-1.5 14.5l-3.5-3.5 1.41-1.41L10.5 12.67l5.09-5.09L17 9l-6.5 6.5z',
    },
];

export const CARE_GUIDELINES: readonly CareGuideline[] = [
    {
        id: 'care-acrylic',
        category: 'Llaveros de acrílico y resina',
        recommendation:
            'Límpialos suavemente con un paño de microfibra seco o apenas húmedo. Evita alcohol, acetona o químicos corrosivos.',
    },
    {
        id: 'care-prints-stickers',
        category: 'Stickers y art prints',
        recommendation:
            'Coloca los stickers de preferencias sobre superficies limpias, lisas y secas. Conserva los prints en lugares libres de humedad y luz solar intensa.',
    },
    {
        id: 'care-pins-totes',
        category: 'Pines y tote bags',
        recommendation:
            'Para tote bags ilustradas se recomienda lavado a mano con agua fría sin cloro ni secadora. Al finalizar de utilizar tus pines, guardalos en un lugar seco.',
    },
];

/**
 * Calcula la geometría horizontal de cada paso para el diagrama vectorial SVG.
 *
 * @param steps - Secuencia ordenada de pasos del flujo de compra.
 * @returns Arreglo de nodos con coordenadas calculadas para renderizado declarativo.
 * @satisfies RF-01, RF-17
 */
export function computePurchaseFlowNodes(
    steps: readonly PurchaseFlowStep[]
): PurchaseFlowNode[] {
    const stepStride = FLOW_CARD_WIDTH + FLOW_CARD_GAP;
    return steps.map((step, index) => {
        const x = FLOW_START_X + index * stepStride;
        const centerX = x + FLOW_CARD_WIDTH / 2;
        const hasNext = index < steps.length - 1;
        const arrowStartX = x + FLOW_CARD_WIDTH + FLOW_ARROW_PADDING;
        const arrowEndX = x + stepStride - FLOW_ARROW_PADDING;
        return {
            ...step,
            x,
            centerX,
            hasNext,
            arrowStartX,
            arrowEndX,
        };
    });
}
