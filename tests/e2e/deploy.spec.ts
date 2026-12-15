import { test, expect } from '@playwright/test';

/**
 * @file deploy.spec.ts
 * @description Tests E2E de despliegue según Modelo en V (§4.4 de implementationPlan.md).
 * Se ejecutan contra la URL de Preview en Vercel (`BASE_URL`) o contra el build SSG local
 * servido automáticamente por `playwright.config.ts` en proyectos `mobile` y `desktop`.
 * @satisfies ST-01, ST-02, ST-03, RF-01, RF-02, RF-17
 */

test.describe('E2E Deployment Tests (ST-01, ST-02, ST-03)', () => {
    test('ST-01: La página principal carga sin errores y muestra productos del catálogo', async ({
        page,
    }) => {
        const response = await page.goto('/');
        expect(response?.status()).toBeLessThan(400);

        await expect(page).toHaveTitle(/Lector Pobre/i);
        const searchInput = page.locator('input[type="search"]');
        await expect(searchInput).toBeVisible();

        const firstCard = page.locator('[data-testid="product-card"]').first();
        await expect(firstCard).toBeVisible();
    });

    test('ST-02: La navegación a un producto muestra el detalle correctamente', async ({
        page,
    }) => {
        await page.goto('/');
        // Selecciona un producto disponible (no agotado) ya que el orden inicial es aleatorio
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
        const detailTitle = page.locator('[data-testid="detail-title"]');
        await expect(detailTitle).toBeVisible();
    });

    test('ST-03: El botón de WhatsApp directo genera un enlace wa.me válido', async ({
        page,
    }) => {
        await page.goto('/');
        // Selecciona un producto disponible (no agotado) ya que el orden inicial es aleatorio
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

        const whatsappBtn = page.locator('[data-testid="whatsapp-button"]');
        await expect(whatsappBtn).toBeVisible();

        const href = await whatsappBtn.getAttribute('href');
        expect(href).toMatch(/^https:\/\/wa\.me\/\d*\?text=.+/);
        expect(href).not.toContain('undefined');
        expect(href).not.toContain('NaN');
    });
});
