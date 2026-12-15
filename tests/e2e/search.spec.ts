/**
 * @file search.spec.ts
 * @description Pruebas E2E del buscador del catálogo con Fuse.js, estado vacío y limpieza de búsqueda.
 * @satisfies RF-18, RF-23 — ST-08
 */
import { test, expect } from '@playwright/test';

test.describe('Buscador del catálogo (ST-08)', () => {
    test('ST-08: filtra piezas existentes, muestra estado vacío ante consulta inexistente y permite limpiar', async ({
        page,
    }) => {
        await page.goto('/');

        const searchInput = page.locator('[data-testid="search-input"]');
        await expect(searchInput).toBeVisible();

        const gridCards = page.locator('[data-testid="product-grid"] [data-testid="product-card"]');
        await expect(gridCards.first()).toBeVisible();
        const initialCount = await gridCards.count();
        expect(initialCount).toBeGreaterThan(0);

        // Búsqueda de un término existente esperando hidratación de @input
        await expect(async () => {
            await searchInput.fill('llavero');
            await expect(page.locator('[data-testid="clear-search-button"]')).toBeVisible({
                timeout: 500,
            });
        }).toPass({ timeout: 5000 });
        await searchInput.press('Enter');

        await expect(gridCards.first()).toBeVisible();

        // Búsqueda sin coincidencias muestra el estado vacío y luego permite limpiar
        await expect(async () => {
            await searchInput.fill('zzz-termino-inexistente-9999');
            await searchInput.press('Enter');
            await expect(page.locator('[data-testid="empty-search-state"]')).toBeVisible({
                timeout: 1000,
            });
        }).toPass({ timeout: 5000 });
        await expect(gridCards).toHaveCount(0);

        const clearBtn = page.locator('[data-testid="clear-search-button"]');
        await expect(clearBtn).toBeVisible();
        await clearBtn.click();

        await expect(searchInput).toHaveValue('');
        await expect(gridCards.first()).toBeVisible();
        await expect(gridCards).toHaveCount(initialCount);
    });
});
