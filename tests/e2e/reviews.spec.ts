/**
 * @file reviews.spec.ts
 * @description Pruebas E2E para el formulario de reseñas y calificaciones por estrellas en PDP.
 * Valida la estructura, interacción y reglas de cliente siempre; cuando `E2E_TARGET_ENV === 'staging'`
 * ejercita el envío real contra los endpoints serverless preservando moderación previa.
 * @satisfies RF-06, RF-07, RNF-04 — ST-13, ST-14
 */
import { test, expect } from '@playwright/test';

const IS_STAGING_ENV = process.env.E2E_TARGET_ENV === 'staging';

test.describe('Reseñas, estrellas y moderación previa en PDP (ST-13, ST-14)', () => {
    test('ST-13 y ST-14: renderiza selector de estrellas, valida longitud mínima y envía en staging', async ({
        page,
    }) => {
        await page.goto('/');
        const firstCardLink = page.locator('[data-testid="product-card"] a').first();
        await expect(firstCardLink).toBeVisible();
        await firstCardLink.click();

        await page.waitForURL(/\/product\/.+/);

        const form = page.locator('[data-testid="comment-form"]');
        await expect(form).toBeVisible();

        const star5 = form.locator('[data-testid="star-select-button-5"]');
        await expect(star5).toBeVisible();
        await expect(async () => {
            await star5.click();
            await expect(form.locator('[data-testid="selected-star-label"]')).toHaveText(
                '5 de 5 estrellas',
                { timeout: 500 }
            );
        }).toPass({ timeout: 5000 });

        const textarea = form.locator('[data-testid="comment-textarea"]');
        const submitBtn = form.locator('[data-testid="comment-submit-button"]');

        // Comentario menor a 3 caracteres dispara validación cliente accesible
        await textarea.fill('ab');
        await expect(submitBtn).toBeEnabled();
        await submitBtn.click();
        await expect(form.locator('[data-testid="comment-error"]')).toBeVisible();

        if (IS_STAGING_ENV) {
            await textarea.fill('Excelente diseño artesanal de Lector Pobre (prueba E2E staging).');
            await submitBtn.click();
            await expect(form.locator('[data-testid="comment-success"]')).toBeVisible();
        }
    });
});
