/**
 * @file theme.spec.ts
 * @description Pruebas E2E del alternador de Dark Mode y persistencia en localStorage (`lp:theme`).
 * @satisfies RF-15, RNF-05 — ST-10
 */
import { test, expect } from '@playwright/test';

test.describe('Persistencia de Dark Mode (ST-10)', () => {
    test('ST-10: alterna el tema oscuro, aplica clase .dark y persiste tras recargar', async ({
        page,
    }) => {
        await page.goto('/');

        const html = page.locator('html');
        const toggleBtn = page.locator('[data-testid="theme-toggle-button"]');
        await expect(toggleBtn).toBeVisible();

        const wasDark = await html.evaluate((el) => el.classList.contains('dark'));
        await expect(async () => {
            await toggleBtn.click();
            await expect
                .poll(async () => html.evaluate((el) => el.classList.contains('dark')), {
                    timeout: 500,
                })
                .toBe(!wasDark);
        }).toPass({ timeout: 5000 });

        const storedTheme = await page.evaluate(() => localStorage.getItem('lp:theme'));
        expect(storedTheme).toBe(wasDark ? 'light' : 'dark');

        // Recargar y comprobar que el script inline anti-FOUC conserva el tema elegido
        await page.reload();
        await expect
            .poll(async () => html.evaluate((el) => el.classList.contains('dark')))
            .toBe(!wasDark);
    });
});
