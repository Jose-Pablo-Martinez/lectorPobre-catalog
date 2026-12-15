/**
 * @file accessibility.spec.ts
 * @description Auditoría automatizada de accesibilidad WCAG 2.2 AA con axe-core sobre el
 * catálogo principal y el detalle de producto en viewports mobile (360×800) y desktop (1280×800).
 * @satisfies RNF-05 — ST-12
 */
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];

async function expectZeroSeriousOrCriticalA11yViolations(page: import('@playwright/test').Page) {
    // Asegura que cualquier transición o animación CSS haya concluido antes de muestrear contraste.
    await page.evaluate(() =>
        Promise.all(document.getAnimations().map((anim) => anim.finished.catch(() => undefined)))
    );

    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    const blocking = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(
        blocking,
        `Violaciones WCAG 2.2 AA críticas/serias detectadas: ${blocking.map((v) => `${v.id} (${v.impact})`).join(', ')}`
    ).toEqual([]);
}

test.describe('Auditoría de accesibilidad WCAG 2.2 AA con axe-core (ST-12)', () => {
    test('ST-12: catálogo principal sin violaciones critical/serious', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto('/');
        await expect(page.locator('[data-testid="product-card"]').first()).toBeVisible();

        await expectZeroSeriousOrCriticalA11yViolations(page);
    });

    test('ST-12: página de detalle de producto sin violaciones critical/serious', async ({
        page,
    }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto('/');
        const firstCardLink = page.locator('[data-testid="product-card"] a').first();
        await expect(firstCardLink).toBeVisible();
        await firstCardLink.click();

        await page.waitForURL(/\/product\/.+/);
        await expect(page.locator('[data-testid="detail-title"]')).toBeVisible();

        await expectZeroSeriousOrCriticalA11yViolations(page);
    });
});
