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

async function openOverlayWithRetry(trigger: Locator, overlay: Locator): Promise<void> {
    await expect(async () => {
        if (!(await overlay.isVisible())) {
            await trigger.click();
        }
        await expect(overlay).toBeVisible({ timeout: 500 });
    }).toPass({ timeout: 5000 });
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

async function assertMobileLandscapeCatalog(page: Page): Promise<void> {
    const header = page.locator('header').first();
    const position = await header.evaluate((el) => getComputedStyle(el).position);
    expect(position).toBe('sticky');

    const headerBox = await header.boundingBox();
    expect(headerBox?.height ?? 999).toBeLessThanOrEqual(64);
    await expect(page.locator('kbd:visible')).toHaveCount(0);

    await assertMobileStickyBarsHiddenDesktop(page);

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    const openFiltersBtn = page.locator('[data-testid="mobile-open-filters-button"]');
    await expect(openFiltersBtn).toBeVisible();
    await openOverlayWithRetry(openFiltersBtn, page.locator('[data-testid="mobile-filter-sheet"]'));
    await expectNoHorizontalOverflow(page);
}

async function assertTabletCatalog(page: Page): Promise<void> {
    const openFiltersBtn = page.locator('[data-testid="mobile-open-filters-button"]');
    await expect(openFiltersBtn).toBeVisible();
    const filterBox = await openFiltersBtn.boundingBox();
    expect(filterBox?.height ?? 0).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);

    await expect(page.locator('[data-testid="toggle-more-filters-button"]')).toBeHidden();

    const cartDrawer = page.locator('[data-testid="cart-drawer"]');
    await openOverlayWithRetry(page.locator('[data-testid="open-cart-button"]'), cartDrawer);
    await expect(page.locator('[data-testid="cart-drawer-handle"]')).toBeVisible();
    await page.locator('[data-testid="close-cart-button"]').click();
    await expect(cartDrawer).toBeHidden();

    await assertMobileStickyBarsHiddenDesktop(page);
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

        await page.evaluate(() => {
            const addBtn = document.querySelector('[data-testid="detail-add-to-order"]');
            if (addBtn) {
                const rect = addBtn.getBoundingClientRect();
                const targetY = rect.bottom + window.scrollY + 180;
                window.scrollTo({ top: targetY, behavior: 'instant' });
            } else {
                window.scrollTo({ top: 900, behavior: 'instant' });
            }
        });

        const stickyCta = page.locator('[data-testid="mobile-sticky-cta"]');
        if (isMobileUiProject(testInfo.project.name)) {
            await expect(stickyCta).toBeVisible();
            if (testInfo.project.name === 'mobile-landscape') {
                const ctaBox = await stickyCta.boundingBox();
                expect(ctaBox?.height ?? 999).toBeLessThanOrEqual(68);
            }
        } else {
            await expect(stickyCta).toBeHidden();
        }
    });
});
