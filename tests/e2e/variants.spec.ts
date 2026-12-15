/**
 * @file variants.spec.ts
 * @description Pruebas E2E para selección de variantes desde catálogo (Quick Select Modal)
 * y desde la página de detalle de producto (PDP).
 * @satisfies RF-02, RF-14, RF-15, RNF-05 — ST-06, ST-07
 */
import { test, expect } from '@playwright/test';

test.describe('Selector de variantes/subproductos (ST-06, ST-07)', () => {
    test('ST-06: selecciona variante desde el modal rápido del catálogo y la agrega al carrito', async ({
        page,
    }) => {
        await page.goto('/');

        const variantCardBtn = page
            .locator('[data-testid="product-card"] [data-testid="add-to-order-button"]:not([disabled])')
            .filter({ hasText: /Elegir opci/i })
            .first();
        await expect(variantCardBtn).toBeVisible();
        const quickTitle = page.locator('[data-testid="quick-select-title"]');
        await expect(async () => {
            await variantCardBtn.click();
            await expect(quickTitle).toBeVisible({ timeout: 500 });
        }).toPass({ timeout: 5000 });

        const modal = page.locator('[data-testid="variant-quick-select-modal"], [role="dialog"]').last();
        const optionLabels = modal.locator('[data-variant-group] label');
        await expect(optionLabels.first()).toBeVisible();

        const optionCount = await optionLabels.count();
        if (optionCount > 1) {
            await optionLabels.nth(1).click();
        }

        const quickAddBtn = page.locator('[data-testid="quick-select-add"]');
        await expect(quickAddBtn).toBeEnabled();
        await quickAddBtn.click();

        // Al agregar desde el modal rápido, el drawer del carrito se abre automáticamente
        await expect(page.locator('[data-testid="cart-badge-count"]')).toBeVisible();
        const drawer = page.locator('[data-testid="cart-drawer"]');
        await expect(drawer).toBeVisible();
        await expect(drawer.locator('[data-testid="cart-item-variant"]').first()).toBeVisible();
    });

    test('ST-07: navega al PDP de una pieza con variantes, cambia de opción y agrega al carrito', async ({
        page,
    }) => {
        await page.goto('/');

        const variantCardBtn = page
            .locator('[data-testid="product-card"] [data-testid="add-to-order-button"]:not([disabled])')
            .filter({ hasText: /Elegir opci/i })
            .first();
        await expect(variantCardBtn).toBeVisible();

        const detailLink = page.locator('[data-testid="quick-select-detail-link"]');
        await expect(async () => {
            await variantCardBtn.click();
            await expect(detailLink).toBeVisible({ timeout: 500 });
        }).toPass({ timeout: 5000 });
        await detailLink.click();

        await page.waitForURL(/\/product\/.+/);
        await expect(page.locator('[data-testid="detail-title"]')).toBeVisible();
        await expect(page.locator('[data-testid="detail-price"]')).toBeVisible();

        const selectedVariant = page.locator('[data-testid="detail-selected-variant"]');
        await expect(selectedVariant).toBeVisible();
        const initialVariantName = (await selectedVariant.textContent())?.trim() ?? '';

        const variantOptions = page.locator('[data-variant-group] label');
        await expect(variantOptions.first()).toBeVisible();
        const optCount = await variantOptions.count();
        if (optCount > 1) {
            for (let i = 0; i < optCount; i++) {
                const text = (await variantOptions.nth(i).textContent()) ?? '';
                if (!text.includes('Agotado') && !text.includes(initialVariantName)) {
                    await variantOptions.nth(i).click();
                    break;
                }
            }
        }

        const detailAddBtn = page.locator('[data-testid="detail-add-to-order"]');
        await expect(detailAddBtn).toBeVisible();
        await expect(detailAddBtn).toBeEnabled();
        await detailAddBtn.click();

        await expect(page.locator('[data-testid="cart-badge-count"]')).toHaveText('1');
    });
});
