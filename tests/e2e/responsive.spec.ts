/**
 * @file responsive.spec.ts
 * @description Pruebas E2E de responsividad integral (`v1.9.7`) validando móvil vertical
 * (`360×800`), móvil horizontal (`844×390`), tableta en flujo móvil (`768×1024`),
 * escritorio exclusivo (`>= 1024×540`) y barra sticky inferior del PDP sin
 * desbordamiento horizontal ni pruebas omitidas.
 * @satisfies RF-01, RF-02, RF-04, RF-18, RNF-05 — ST-RESP-01..04
 */
import { test, expect, type Locator, type Page } from '@playwright/test';
import { isMobileUiProject } from './helpers/viewport';

const MIN_TOUCH_TARGET_PX = 44;

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
    const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasOverflow).toBe(false);
}

async function scrollPastCatalogToolbar(page: Page): Promise<void> {
    await page.evaluate(() => {
        const toolbar = document.querySelector('[data-testid="catalog-search-toolbar"]');
        if (toolbar) {
            const rect = toolbar.getBoundingClientRect();
            const targetY = Math.max(600, rect.bottom + window.scrollY + 120);
            window.scrollTo({ top: targetY, behavior: 'instant' });
        } else {
            window.scrollTo({ top: 700, behavior: 'instant' });
        }
    });
}

async function scrollPastBuyBox(page: Page): Promise<void> {
    await page.evaluate(() => {
        const buyBox = document.querySelector('[data-testid="detail-buy-box"]');
        if (buyBox) {
            const rect = buyBox.getBoundingClientRect();
            const targetY = rect.bottom + window.scrollY + 40;
            window.scrollTo({ top: targetY, behavior: 'instant' });
        } else {
            window.scrollTo({ top: 900, behavior: 'instant' });
        }
    });
}

async function openOverlayWithRetry(trigger: Locator, overlay: Locator): Promise<void> {
    await expect(async () => {
        if (!(await overlay.isVisible())) {
            await trigger.click();
        }
        await expect(overlay).toBeVisible({ timeout: 1500 });
    }).toPass({ timeout: 8000 });
}

async function assertMobileStickyBarsHiddenDesktop(page: Page): Promise<void> {
    await scrollPastCatalogToolbar(page);
    await expect(page.locator('[data-testid="mobile-floating-bar"]')).toBeVisible();
    await expect(page.locator('[data-testid="desktop-smart-sticky-bar"]')).toBeHidden();
}

async function assertMobilePortraitCatalog(page: Page): Promise<void> {
    const header = page.locator('header').first();
    const position = await header.evaluate((el) => getComputedStyle(el).position);
    expect(position).toBe('sticky');

    const openFiltersBtn = page.locator('[data-testid="mobile-open-filters-button"]');
    await expect(openFiltersBtn).toBeVisible();
    const filterBox = await openFiltersBtn.boundingBox();
    expect(filterBox?.height ?? 0).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);

    await expect(page.locator('[data-testid="toggle-more-filters-button"]')).toBeHidden();
    await expect(page.locator('kbd:visible')).toHaveCount(0);

    await assertMobileStickyBarsHiddenDesktop(page);
}

async function waitForAnimations(page: Page): Promise<void> {
    await page.evaluate(() =>
        Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined)))
    );
}

async function expectInsideViewport(
    page: Page,
    locator: Locator,
    viewportHeight: number
): Promise<void> {
    await waitForAnimations(page);
    const box = await locator.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(-1);
    expect(box!.y + box!.height).toBeLessThanOrEqual(viewportHeight + 1);
}

async function assertMobileLandscapeCatalog(page: Page): Promise<void> {
    const viewportHeight = page.viewportSize()?.height ?? 390;
    const header = page.locator('header').first();
    const position = await header.evaluate((el) => getComputedStyle(el).position);
    expect(position).toBe('sticky');

    const headerBox = await header.boundingBox();
    expect(headerBox?.height ?? 999).toBeLessThanOrEqual(64);
    await expect(page.locator('kbd:visible')).toHaveCount(0);

    await assertMobileStickyBarsHiddenDesktop(page);

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

    // 1. MobileFilterSheet: pie visible sin recorte en altura corta
    const openFiltersBtn = page.locator('[data-testid="mobile-open-filters-button"]');
    await expect(openFiltersBtn).toBeVisible();
    const filterSheet = page.locator('[data-testid="mobile-filter-sheet"]');
    await openOverlayWithRetry(openFiltersBtn, filterSheet);
    await expectNoHorizontalOverflow(page);
    await expectInsideViewport(page, page.locator('[data-testid="mobile-filter-sheet-apply"]'), viewportHeight);
    await page.locator('[data-testid="mobile-filter-sheet-close"]').click();
    await expect(filterSheet).toBeHidden();

    // 2. VariantQuickSelectModal: cantidad y botones de pie en 1 fila sin recortes
    const variantBtn = page
        .locator('[data-testid="product-card"] [data-testid="add-to-order-button"]:not([disabled])')
        .filter({ hasText: /Elegir opci/i })
        .first();
    await expect(variantBtn).toBeVisible();
    const quickModal = page.locator('[data-testid="variant-quick-select-modal"]');
    await openOverlayWithRetry(variantBtn, quickModal);
    await expect(page.locator('[data-testid="quick-select-qty-value"]')).toBeVisible();
    await expectInsideViewport(page, page.locator('[data-testid="quick-select-add"]'), viewportHeight);
    await expectInsideViewport(page, page.locator('[data-testid="quick-select-detail-link"]'), viewportHeight);
    await page.locator('[data-testid="quick-select-close"]').click();
    await expect(quickModal).toBeHidden();

    // 3. CartDrawer split 2 columnas (lista izquierda, resumen + WhatsApp derecha)
    const simpleAddBtn = page
        .locator('[data-testid="product-card"] [data-testid="add-to-order-button"]:not([disabled])')
        .filter({ hasText: /Agregar/i })
        .first();
    await expect(simpleAddBtn).toBeVisible();
    await simpleAddBtn.click();

    const cartDrawer = page.locator('[data-testid="cart-drawer"]');
    await openOverlayWithRetry(page.locator('[data-testid="open-cart-button"]'), cartDrawer);
    await waitForAnimations(page);
    const firstItem = cartDrawer.locator('[data-testid="cart-item"]').first();
    await expect(firstItem).toBeVisible();
    const itemBox = await firstItem.boundingBox();
    const footerBox = await cartDrawer.locator('footer').boundingBox();
    expect(itemBox?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect((itemBox?.x ?? 999) + (itemBox?.width ?? 0)).toBeLessThanOrEqual((footerBox?.x ?? 0) + 4);
    await expectInsideViewport(page, cartDrawer.locator('[data-testid="whatsapp-button"]'), viewportHeight);
}

async function assertTabletCatalog(page: Page): Promise<void> {
    const heroHeading = page.locator('#catalog-hero-heading');
    await expect(heroHeading).toBeVisible();
    const heroFontSize = await heroHeading.evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
    expect(heroFontSize).toBeGreaterThanOrEqual(24);
    await expect(heroHeading.locator('+ p')).toBeVisible();

    const openFiltersBtn = page.locator('[data-testid="mobile-open-filters-button"]');
    await expect(openFiltersBtn).toBeVisible();
    const filterBox = await openFiltersBtn.boundingBox();
    expect(filterBox?.height ?? 0).toBeGreaterThanOrEqual(50);

    await expect(page.locator('[data-testid="toggle-more-filters-button"]')).toBeHidden();

    const openCartBtn = page.locator('[data-testid="open-cart-button"]');
    await expect(openCartBtn).toContainText('Carrito de Compras');
    await expect(openCartBtn.getByText('Carrito de Compras')).toBeVisible();
    const openCartBox = await openCartBtn.boundingBox();
    expect(openCartBox?.height ?? 0).toBeGreaterThanOrEqual(50);

    const cartDrawer = page.locator('[data-testid="cart-drawer"]');
    await openOverlayWithRetry(openCartBtn, cartDrawer);
    await waitForAnimations(page);
    await expect(page.locator('[data-testid="cart-drawer-handle"]')).toBeVisible();
    const panelBox = await page.locator('[data-testid="cart-drawer-panel"]').boundingBox();
    expect(panelBox?.width ?? 999).toBeLessThanOrEqual(640);
    const tabletHeight = page.viewportSize()?.height ?? 1024;
    expect((panelBox?.y ?? 0) + (panelBox?.height ?? 0)).toBeGreaterThanOrEqual(tabletHeight - 2);
    await page.locator('[data-testid="close-cart-button"]').click();
    await expect(cartDrawer).toBeHidden();

    await assertMobileStickyBarsHiddenDesktop(page);
    await waitForAnimations(page);
    const floatingSearchBox = await page.locator('[data-testid="floating-search-button"]').boundingBox();
    const floatingFilterBox = await page.locator('[data-testid="floating-filter-button"]').boundingBox();
    expect(floatingSearchBox?.height ?? 0).toBeGreaterThanOrEqual(54);
    expect(floatingFilterBox?.height ?? 0).toBeGreaterThanOrEqual(54);

    // Validación en Surface Pro 10 vertical (960×1440): bottom sheet pegado abajo y <= 640px
    await page.setViewportSize({ width: 960, height: 1440 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expectNoHorizontalOverflow(page);

    const variantBtn = page
        .locator('[data-testid="product-card"] [data-testid="add-to-order-button"]:not([disabled])')
        .filter({ hasText: /Elegir opci/i })
        .first();
    await expect(variantBtn).toBeVisible();
    const quickModal = page.locator('[data-testid="variant-quick-select-modal"]');
    await openOverlayWithRetry(variantBtn, quickModal);
    await waitForAnimations(page);
    const quickPanelBox = await page.locator('[data-testid="quick-select-panel"]').boundingBox();
    expect(quickPanelBox?.width ?? 999).toBeLessThanOrEqual(640);
    expect((quickPanelBox?.y ?? 0) + (quickPanelBox?.height ?? 0)).toBeGreaterThanOrEqual(1438);
    await page.locator('[data-testid="quick-select-close"]').click();
    await expect(quickModal).toBeHidden();

    await page.setViewportSize({ width: 768, height: 1024 });
}

async function assertDesktopCatalog(page: Page): Promise<void> {
    await expect(page.locator('[data-testid="toggle-more-filters-button"]')).toBeVisible();
    await expect(page.locator('[data-testid="mobile-open-filters-button"]')).toBeHidden();

    await scrollPastCatalogToolbar(page);
    const stickyBar = page.locator('[data-testid="desktop-smart-sticky-bar"]');
    await expect(stickyBar).toBeVisible();
    await expect(page.locator('[data-testid="mobile-floating-bar"]')).toBeHidden();

    const headerBox = await page.locator('header').first().boundingBox();
    const stickyBox = await stickyBar.boundingBox();
    expect(stickyBox?.y ?? 0).toBeGreaterThanOrEqual(
        (headerBox?.y ?? 0) + (headerBox?.height ?? 0) - 1
    );

    const cartDrawer = page.locator('[data-testid="cart-drawer"]');
    await openOverlayWithRetry(page.locator('[data-testid="open-cart-button"]'), cartDrawer);
    await expect(page.locator('[data-testid="cart-drawer-handle"]')).toBeHidden();
}

test.describe('Responsividad multi-viewport v1.9.7 (ST-RESP-01..04)', () => {
    test('ST-RESP-01..03: catálogo aplica reglas de header, filtros, barras sticky y overlays según viewport', async ({
        page,
    }, testInfo) => {
        await page.goto('/');
        await expect(page.locator('[data-testid="product-card"]').first()).toBeVisible();
        await expectNoHorizontalOverflow(page);

        switch (testInfo.project.name) {
            case 'mobile-landscape':
                await assertMobileLandscapeCatalog(page);
                break;
            case 'tablet':
                await assertTabletCatalog(page);
                break;
            case 'desktop':
                await assertDesktopCatalog(page);
                break;
            default:
                await assertMobilePortraitCatalog(page);
                break;
        }
    });

    test('ST-RESP-04: PDP aplica barra sticky móvil o layout de escritorio según viewport sin overflow', async ({
        page,
    }, testInfo) => {
        await page.goto('/');
        const availableCardLink = page
            .locator('[data-testid="product-card"]')
            .filter({
                has: page.locator('[data-testid="add-to-order-button"]:not([disabled])'),
            })
            .first()
            .locator('a')
            .first();
        await expect(availableCardLink).toBeVisible();
        await availableCardLink.click();

        await page.waitForURL(/\/product\/.+/);
        await expect(page.locator('[data-testid="detail-title"]')).toBeVisible();
        await expectNoHorizontalOverflow(page);

        await expect(page.locator('[data-testid="detail-buy-box"]')).toBeVisible();

        const stickyCta = page.locator('[data-testid="mobile-sticky-cta"]');
        if (isMobileUiProject(testInfo.project.name)) {
            await expect(async () => {
                await scrollPastBuyBox(page);
                await expect(stickyCta).toBeVisible({ timeout: 500 });
            }).toPass({ timeout: 5000 });
            if (testInfo.project.name === 'mobile-landscape') {
                const ctaBox = await stickyCta.boundingBox();
                expect(ctaBox?.height ?? 999).toBeLessThanOrEqual(68);
            }
        } else {
            await scrollPastBuyBox(page);
            await expect(stickyCta).toBeHidden();
        }
    });
});
