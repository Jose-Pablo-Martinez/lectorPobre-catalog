/**
 * @file filters.spec.ts
 * @description Pruebas E2E de filtrado por categoría y ordenamiento dinámico en mobile y desktop.
 * @satisfies RF-04, RNF-05 — ST-09
 */
import { test, expect } from '@playwright/test';
import { isMobileUiProject } from './helpers/viewport';

test.describe('Filtros por categoría y ordenamiento (ST-09)', () => {
    test('ST-09: filtra por categoría, cambia el criterio de ordenamiento y restablece filtros', async ({
        page,
    }, testInfo) => {
        await page.goto('/');

        const cards = page.locator('[data-testid="product-card"]');
        await expect(cards.first()).toBeVisible();

        // Seleccionar primera categoría distinta de "Todas" esperando hidratación interactiva
        const categoryChips = page.locator(
            '[data-testid^="category-chip-"]:not([data-testid="category-chip-all"])'
        );
        const firstCategoryChip = categoryChips.first();
        await expect(firstCategoryChip).toBeVisible();

        await expect(async () => {
            if (await firstCategoryChip.isVisible()) {
                await firstCategoryChip.click();
            }
            const pressed = (await firstCategoryChip.getAttribute('aria-pressed')) === 'true';
            const mobileDrillActive =
                (await page.locator('[data-testid="mobile-drilldown-parent"]').count()) > 0;
            expect(pressed || mobileDrillActive).toBe(true);
        }).toPass({ timeout: 5000 });

        await expect(cards.first()).toBeVisible();

        // Cambiar ordenamiento según viewport (Bottom Sheet en móvil/tableta, popover en escritorio)
        if (isMobileUiProject(testInfo.project.name)) {
            await page.locator('[data-testid="mobile-open-filters-button"]').click();
            const sheet = page.locator('[data-testid="mobile-filter-sheet"]');
            await expect(sheet).toBeVisible();

            const sortBtn = sheet.locator('[data-testid="sheet-sort-precio_asc"]');
            await expect(sortBtn).toBeVisible();
            await sortBtn.click();
            await expect(sortBtn).toHaveAttribute('aria-pressed', 'true');

            await sheet.locator('[data-testid="mobile-filter-sheet-apply"]').click();
            await expect(sheet).toBeHidden();
        } else {
            // Al filtrar por categoría se oculta FeaturedProductCard; esperar scrollY === 0 y fin de
            // transiciones evita que el listener de scroll o <header> intercepten el menú BaseSelect.
            await page.evaluate(() => window.scrollTo({ top: 0 }));
            await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);

            const sortTrigger = page.locator('[data-testid="catalog-sort-trigger"]');
            await expect(async () => {
                await sortTrigger.click();
                await expect(page.locator('[data-testid="catalog-sort-panel"]')).toBeVisible({
                    timeout: 500,
                });
            }).toPass({ timeout: 5000 });

            await page.evaluate(() =>
                Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined)))
            );

            const sortOpt = page.locator('[data-testid="catalog-sort-option-recientes"]');
            await expect(sortOpt).toBeVisible();
            await sortOpt.click();
            await expect(sortOpt).toBeHidden();
        }

        // Volver a "Todas" y confirmar estado activo
        const backBtn = page.locator('[data-testid="mobile-drilldown-back"]');
        if (isMobileUiProject(testInfo.project.name) && (await backBtn.isVisible())) {
            await backBtn.click();
        } else {
            await page.locator('[data-testid="category-chip-all"]').click();
        }
        await expect(page.locator('[data-testid="category-chip-all"]')).toHaveAttribute(
            'aria-pressed',
            'true'
        );
    });
});
