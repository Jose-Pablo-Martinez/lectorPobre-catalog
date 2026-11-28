/**
 * @file infoAndTerms.test.ts
 * @description Pruebas unitarias integrales para módulos de contenido, componentes reutilizables
 * (`InfoPageHeader`, `PurchaseFlowDiagram`, `TermsNoticeLink`, `LegalTocNav`) y páginas públicas
 * (`/info` y `/terminos`), asegurando cobertura > 90% y cumplimiento LFPC/PROFECO.
 * @satisfies RF-01, RF-05, RF-15, RF-17, RF-20, RNF-05
 */

import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import ActionLinkButton from '~/components/ActionLinkButton.vue';
import CatalogBreadcrumbNav from '~/components/CatalogBreadcrumbNav.vue';
import ExpandableInfoCard from '~/components/ExpandableInfoCard.vue';
import InfoPageHeader from '~/components/InfoPageHeader.vue';
import LegalTocNav from '~/components/LegalTocNav.vue';
import PurchaseFlowDiagram from '~/components/PurchaseFlowDiagram.vue';
import TermsNoticeLink from '~/components/TermsNoticeLink.vue';
import {
    buildTermsTocItems,
    findTermSectionById,
    TERMS_LAST_UPDATED,
    TERMS_LEGAL_DISCLAIMER,
    TERMS_SECTIONS,
    TERMS_SEO,
    TERMS_SUMMARY_HIGHLIGHTS,
} from '~/composables/content/legalTermsContent';
import {
    BRAND_HIGHLIGHTS,
    BRAND_STORY_PARAGRAPHS,
    CARE_GUIDELINES,
    computePurchaseFlowNodes,
    FLOW_CARD_GAP,
    FLOW_CARD_WIDTH,
    FLOW_START_X,
    PURCHASE_FLOW_STEPS,
    STORE_INFO_SEO,
} from '~/composables/content/storeInfoContent';
import InfoPage from '~/pages/info.vue';
import TerminosPage from '~/pages/terminos.vue';

describe('Módulos de contenido y componentes /info y /terminos (v1.5.0)', () => {
    it('storeInfoContent expone datos consistentes y computePurchaseFlowNodes calcula geometría SVG exacta', () => {
        expect(STORE_INFO_SEO.title).toContain('Lector Pobre');
        expect(BRAND_STORY_PARAGRAPHS.length).toBeGreaterThanOrEqual(3);
        expect(BRAND_STORY_PARAGRAPHS.join(' ')).toContain('no es una librería');
        expect(BRAND_HIGHLIGHTS).toHaveLength(4);
        expect(CARE_GUIDELINES).toHaveLength(3);

        const nodes = computePurchaseFlowNodes(PURCHASE_FLOW_STEPS);
        expect(nodes).toHaveLength(4);
        expect(nodes[0]?.x).toBe(FLOW_START_X);
        expect(nodes[0]?.hasNext).toBe(true);
        expect(nodes[1]?.x).toBe(FLOW_START_X + FLOW_CARD_WIDTH + FLOW_CARD_GAP);
        expect(nodes[3]?.hasNext).toBe(false);
        expect(computePurchaseFlowNodes([])).toEqual([]);
    });

    it('legalTermsContent cumple disposiciones obligatorias LFPC/PROFECO y helpers de TOC', () => {
        expect(TERMS_SEO.title).toContain('Términos y Condiciones');
        expect(TERMS_LAST_UPDATED.length).toBeGreaterThan(0);
        expect(TERMS_SUMMARY_HIGHLIGHTS).toHaveLength(3);
        expect(TERMS_SECTIONS).toHaveLength(8);

        const combinedText = TERMS_SECTIONS.map((s) =>
            [s.title, s.summary, ...s.paragraphs, ...(s.bullets ?? []), s.faqAnswer ?? ''].join(' ')
        ).join(' ');

        expect(combinedText).toContain('5 días hábiles');
        expect(combinedText).toContain('90 días naturales');
        expect(combinedText).toContain('artículos 92, 92 BIS y 92 TER');
        expect(combinedText).toContain('personalizados');
        expect(combinedText).toContain('Plaza Diamante');
        expect(combinedText).toContain('Mérida');
        expect(TERMS_LEGAL_DISCLAIMER).toContain('LFPC');

        const toc = buildTermsTocItems(TERMS_SECTIONS);
        expect(toc).toHaveLength(TERMS_SECTIONS.length);
        expect(toc[0]).toEqual({
            id: 'modalidad',
            number: '1',
            title: TERMS_SECTIONS[0]?.title,
        });

        expect(findTermSectionById(TERMS_SECTIONS, 'garantia')?.number).toBe('5');
        expect(findTermSectionById(TERMS_SECTIONS, '   ')).toBeUndefined();
        expect(findTermSectionById(TERMS_SECTIONS, 'inexistente')).toBeUndefined();
    });

    it('InfoPageHeader renderiza navegación de regreso, migas de pan y metaText opcional', () => {
        const withMeta = mount(InfoPageHeader, {
            props: {
                eyebrow: 'Políticas',
                title: 'Términos y Condiciones',
                subtitle: 'Subtítulo de prueba',
                breadcrumbLabel: 'Términos',
                metaText: 'Actualizado hoy',
            },
        });

        expect(withMeta.find('[data-testid="back-to-catalog-link"]').attributes('href')).toBe('/');
        expect(withMeta.find('[data-testid="static-page-breadcrumbs"]').text()).toContain('Términos');
        expect(withMeta.find('[data-testid="info-page-eyebrow"]').text()).toBe('Políticas');
        expect(withMeta.find('[data-testid="info-page-title"]').text()).toBe('Términos y Condiciones');
        expect(withMeta.find('[data-testid="info-page-meta"]').text()).toContain('Actualizado hoy');

        const withoutMeta = mount(InfoPageHeader, {
            props: {
                eyebrow: 'Taller',
                title: 'Sobre Lector Pobre',
                subtitle: 'Descripción corta',
                breadcrumbLabel: 'Sobre Lector Pobre',
            },
        });
        expect(withoutMeta.find('[data-testid="info-page-meta"]').exists()).toBe(false);
    });

    it('PurchaseFlowDiagram renderiza SVG accesible con panel único interactivo en escritorio y lista vertical móvil', async () => {
        const wrapper = mount(PurchaseFlowDiagram);

        const svg = wrapper.find('[data-testid="purchase-flow-svg"]');
        expect(svg.exists()).toBe(true);
        expect(svg.attributes('role')).toBe('img');
        expect(svg.find('title').text()).toContain('Flujo de compra');
        expect(svg.find('desc').text()).toContain('WhatsApp');
        expect(svg.findAll('line')).toHaveLength(3);

        // Panel único en escritorio: muestra inicialmente solo el paso 01 y no el detalle del paso 03
        const detailPanel = wrapper.find('[data-testid="active-step-detail-panel"]');
        expect(detailPanel.exists()).toBe(true);
        expect(detailPanel.text()).toContain('Paso 1 de 4');
        expect(detailPanel.text()).toContain('Explora el catálogo');
        expect(detailPanel.text()).not.toContain('Confirma por WhatsApp');

        const prevBtn = wrapper.find('[data-testid="flow-prev-step"]');
        const nextBtn = wrapper.find('[data-testid="flow-next-step"]');
        expect(prevBtn.attributes('disabled')).toBeDefined();
        expect(nextBtn.attributes('disabled')).toBeUndefined();

        // Navegar con botones Siguiente / Anterior
        await nextBtn.trigger('click');
        expect(detailPanel.text()).toContain('Paso 2 de 4');
        expect(detailPanel.text()).toContain('Arma tu pedido');
        expect(prevBtn.attributes('disabled')).toBeUndefined();

        await prevBtn.trigger('click');
        expect(detailPanel.text()).toContain('Paso 1 de 4');

        // Seleccionar paso 3 desde el nodo SVG con teclado (Enter)
        const svgNode3 = wrapper.find('[data-testid="svg-flow-node-quote"]');
        await svgNode3.trigger('keydown.enter');
        expect(svgNode3.attributes('aria-pressed')).toBe('true');
        expect(detailPanel.text()).toContain('Paso 3 de 4');
        expect(detailPanel.text()).toContain('Confirma por WhatsApp');

        // Seleccionar paso 4 desde el nodo SVG con Space (deshabilita botón Siguiente en el último paso)
        const svgNode4 = wrapper.find('[data-testid="svg-flow-node-receive"]');
        await svgNode4.trigger('keydown.space');
        expect(svgNode4.attributes('aria-pressed')).toBe('true');
        expect(detailPanel.text()).toContain('Paso 4 de 4');
        expect(nextBtn.attributes('disabled')).toBeDefined();

        // Barra compacta móvil con íconos SVG grandes sincronizada con el mismo panel de detalle
        const mobileBar = wrapper.find('[data-testid="mobile-flow-steps"]');
        expect(mobileBar.exists()).toBe(true);
        expect(mobileBar.findAll('button')).toHaveLength(4);
        const mobileSelectBtn = wrapper.find('[data-testid="mobile-flow-node-select"]');
        await mobileSelectBtn.trigger('click');
        expect(mobileSelectBtn.attributes('aria-pressed')).toBe('true');
        expect(detailPanel.text()).toContain('Paso 2 de 4');
        expect(detailPanel.text()).toContain('Arma tu pedido');

        await wrapper.find('[data-testid="svg-flow-node-explore"]').trigger('click');
        expect(wrapper.find('[data-testid="svg-flow-node-explore"]').attributes('aria-pressed')).toBe('true');

        // Caso borde sin pasos para cubrir fallback de activeStepId y ausencia del panel de detalle
        const emptyDiagram = mount(PurchaseFlowDiagram, {
            props: { steps: [] },
        });
        expect(emptyDiagram.findAll('[data-testid="mobile-flow-steps"] button')).toHaveLength(0);
        expect(emptyDiagram.find('[data-testid="active-step-detail-panel"]').exists()).toBe(false);
    });

    it('ExpandableInfoCard colapsa en móvil por defecto y despliega la descripción al tocar', async () => {
        const withBadge = mount(ExpandableInfoCard, {
            props: {
                cardId: 'origen',
                badge: 'Origen',
                title: 'Hecho desde Yucatán',
                description: 'Descripción completa del taller.',
                alwaysOpenFrom: 'sm',
            },
        });

        const toggle = withBadge.find('[data-testid="expandable-card-toggle-origen"]');
        const body = withBadge.find('[data-testid="expandable-card-body-origen"]');
        expect(toggle.attributes('aria-expanded')).toBe('false');
        expect(body.classes()).toContain('hidden');
        expect(body.classes()).toContain('sm:block');

        await toggle.trigger('click');
        expect(toggle.attributes('aria-expanded')).toBe('true');
        expect(body.classes()).toContain('block');

        await toggle.trigger('click');
        expect(toggle.attributes('aria-expanded')).toBe('false');

        const withoutBadge = mount(ExpandableInfoCard, {
            props: {
                cardId: 'care',
                title: 'Pines y tote bags',
                description: 'Lavado a mano.',
                alwaysOpenFrom: 'md',
            },
        });
        expect(withoutBadge.find('[data-testid="expandable-card-body-care"]').classes()).toContain('md:block');
    });

    it('TermsNoticeLink renderiza ambos contextos y emite evento navigate al hacer clic', async () => {
        const cartNotice = mount(TermsNoticeLink, {
            props: { context: 'cart' },
        });
        expect(cartNotice.find('[data-testid="terms-notice-cart"]').exists()).toBe(true);
        expect(cartNotice.text()).toContain('confirmamos disponibilidad de stock');
        const link = cartNotice.find('[data-testid="terms-notice-link"]');
        expect(link.attributes('href')).toBe('/terminos');

        await link.trigger('click');
        expect(cartNotice.emitted('navigate')).toHaveLength(1);

        const productNotice = mount(TermsNoticeLink, {
            props: { context: 'product' },
        });
        expect(productNotice.find('[data-testid="terms-notice-product"]').exists()).toBe(true);
        expect(productNotice.text()).toContain('revisa nuestras condiciones');
    });

    it('LegalTocNav alterna menú móvil accesible y emite select al elegir sección', async () => {
        const tocItems = buildTermsTocItems(TERMS_SECTIONS);
        const wrapper = mount(LegalTocNav, {
            props: {
                items: tocItems,
                activeId: 'revocacion',
            },
        });

        const toggleBtn = wrapper.find('[data-testid="toc-mobile-toggle"]');
        expect(toggleBtn.attributes('aria-expanded')).toBe('false');

        await toggleBtn.trigger('click');
        expect(toggleBtn.attributes('aria-expanded')).toBe('true');

        await wrapper.find('[data-testid="toc-mobile-link-garantia"]').trigger('click');
        expect(toggleBtn.attributes('aria-expanded')).toBe('false');
        expect(wrapper.emitted('select')?.[0]).toEqual(['garantia']);

        await wrapper.find('[data-testid="toc-link-pago-y-entregas"]').trigger('click');
        expect(wrapper.emitted('select')?.[1]).toEqual(['pago-y-entregas']);
    });

    it('pages/info.vue centra el logo en móvil y permite expandir atributos y cuidados', async () => {
        const wrapper = mount(InfoPage);

        expect(wrapper.find('[data-testid="info-page"]').exists()).toBe(true);
        expect(wrapper.find('[data-testid="info-page-title"]').text()).toBe('Conoce Lector Pobre');
        expect(wrapper.find('[data-testid="info-brand-logo-box"]').classes()).toContain('mx-auto');
        expect(wrapper.text()).toContain('no es una librería');
        expect(wrapper.find('[data-testid="purchase-flow-svg"]').exists()).toBe(true);
        expect(wrapper.find('[data-testid="highlight-card-original-art"]').exists()).toBe(true);

        const originToggle = wrapper.find('[data-testid="expandable-card-toggle-yucatan-roots"]');
        expect(originToggle.attributes('aria-expanded')).toBe('false');
        await originToggle.trigger('click');
        expect(originToggle.attributes('aria-expanded')).toBe('true');

        expect(wrapper.find('[data-testid="info-cta-catalog"]').attributes('href')).toBe('/');
        expect(wrapper.find('[data-testid="info-cta-terms"]').attributes('href')).toBe('/terminos');
    });

    it('pages/terminos.vue monta resumen TL;DR, TOC, secciones colapsables en móvil y aclaraciones', async () => {
        const wrapper = mount(TerminosPage);

        expect(wrapper.find('[data-testid="terms-page"]').exists()).toBe(true);
        expect(wrapper.find('[data-testid="info-page-title"]').text()).toBe('Términos y Condiciones');
        expect(wrapper.find('[data-testid="summary-card-summary-revocation"]').exists()).toBe(true);
        expect(wrapper.find('[data-testid="term-section-garantia"]').text()).toContain('90 días naturales');

        const warrantyToggle = wrapper.find('[data-testid="term-detail-toggle-garantia"]');
        expect(warrantyToggle.attributes('aria-expanded')).toBe('false');
        await warrantyToggle.trigger('click');
        expect(warrantyToggle.attributes('aria-expanded')).toBe('true');
        await warrantyToggle.trigger('click');
        expect(warrantyToggle.attributes('aria-expanded')).toBe('false');

        const faqToggle = wrapper.find('[data-testid="faq-toggle-revocacion"]');
        expect(faqToggle.attributes('aria-expanded')).toBe('false');

        await faqToggle.trigger('click');
        expect(faqToggle.attributes('aria-expanded')).toBe('true');

        await faqToggle.trigger('click');
        expect(faqToggle.attributes('aria-expanded')).toBe('false');

        await wrapper.find('[data-testid="summary-card-summary-warranty"]').trigger('click');
        expect(wrapper.find('[data-testid="term-detail-toggle-garantia"]').attributes('aria-expanded')).toBe('true');
        expect(wrapper.find('[data-testid="terms-to-info-link"]').attributes('href')).toBe('/info');
    });

    it('renderiza ActionLinkButton con variantes, tamaños, fullWidthMobile y slots', () => {
        const primaryWrapper = mount(ActionLinkButton, {
            props: {
                href: '/terminos',
                variant: 'primary',
                size: 'sm',
                fullWidthMobile: true,
            },
            slots: {
                'icon-left': '<span data-testid="slot-left">L</span>',
                default: 'Ir a términos',
                'icon-right': '<span data-testid="slot-right">R</span>',
            },
        });

        expect(primaryWrapper.attributes('href')).toBe('/terminos');
        expect(primaryWrapper.classes()).toContain('bg-brand-primario');
        expect(primaryWrapper.classes()).toContain('text-xs');
        expect(primaryWrapper.classes()).toContain('w-full');
        expect(primaryWrapper.find('[data-testid="slot-left"]').text()).toBe('L');
        expect(primaryWrapper.text()).toContain('Ir a términos');
        expect(primaryWrapper.find('[data-testid="slot-right"]').text()).toBe('R');

        const secondaryWrapper = mount(ActionLinkButton, {
            props: {
                href: '/info',
                variant: 'secondary',
                size: 'md',
                fullWidthMobile: false,
            },
            slots: {
                default: 'Ir a información',
            },
        });

        expect(secondaryWrapper.attributes('href')).toBe('/info');
        expect(secondaryWrapper.classes()).toContain('bg-white');
        expect(secondaryWrapper.classes()).toContain('py-2.5');
        expect(secondaryWrapper.classes()).not.toContain('w-full');
        expect(secondaryWrapper.text()).toContain('Ir a información');

        const navHiddenWrapper = mount(CatalogBreadcrumbNav, {
            props: {
                showBreadcrumbs: false,
            },
        });
        expect(navHiddenWrapper.find('[data-testid="back-to-catalog-link"]').attributes('href')).toBe('/');
        expect(navHiddenWrapper.find('[data-testid="breadcrumbs"]').exists()).toBe(false);
    });
});
