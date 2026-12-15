/**
 * @file not-found.spec.ts
 * @description Pruebas E2E para rutas inexistentes y productos no encontrados (HTTP 404 y enlace de retorno).
 * @satisfies RF-01, RNF-05 — ST-11
 */
import { test, expect } from '@playwright/test';

test.describe('Manejo de rutas y productos no encontrados (ST-11)', () => {
    test('ST-11: responde 404 en slug de producto inexistente y permite volver al catálogo', async ({
        page,
    }) => {
        const productRes = await page.goto('/product/no-existe-slug-xyz-999');
        expect(productRes?.status()).toBe(404);

        const homeLink = page.locator('a[href="/"]').first();
        await expect(homeLink).toBeVisible();

        // Regresa al catálogo principal servido estáticamente y confirma renderizado
        await page.goto('/');
        await expect(page.locator('[data-testid="product-card"]').first()).toBeVisible();
    });

    test('ST-11: responde 404 en ruta arbitraria inexistente y muestra página navegable', async ({
        page,
    }) => {
        const res = await page.goto('/ruta-inexistente-404-test');
        expect(res?.status()).toBe(404);
        await expect(page.locator('a[href="/"]').first()).toBeVisible();
    });
});
