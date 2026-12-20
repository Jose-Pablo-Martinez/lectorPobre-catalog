/**
 * @file cart-whatsapp.spec.ts
 * @description Pruebas E2E del carrito de cotización (Lista de Pedido), persistencia en
 * localStorage, cálculo dinámico de totales, enlace WhatsApp y tamaño mínimo de objetivos táctiles.
 * @satisfies RF-14, RF-17, RNF-05 — ST-04, ST-05
 */
import { test, expect } from '@playwright/test';
import { isMobileUiProject } from './helpers/viewport';

const MIN_TOUCH_TARGET_PX = 44;

test.describe('Carrito de cotización y pedido por WhatsApp (ST-04, ST-05)', () => {
    test('ST-04: agrega pieza simple al carrito, ajusta cantidad, persiste tras recargar y permite eliminar', async ({
        page,
    }, testInfo) => {
        await page.goto('/');

        const simpleAddBtn = page
            .locator('[data-testid="product-card"] [data-testid="add-to-order-button"]:not([disabled])')
            .filter({ hasText: /Agregar/i })
            .first();
        await expect(simpleAddBtn).toBeVisible();

        if (isMobileUiProject(testInfo.project.name)) {
            const box = await simpleAddBtn.boundingBox();
            expect(box?.height ?? 0).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
        }

        const badge = page.locator('[data-testid="cart-badge-count"]');
        await expect(async () => {
            if ((await badge.textContent())?.trim() === '0') {
                await simpleAddBtn.click();
            }
            await expect(badge).toHaveText('1', { timeout: 500 });
        }).toPass({ timeout: 5000 });

        const openCartBtn = page.locator('[data-testid="open-cart-button"]');
        if (isMobileUiProject(testInfo.project.name)) {
            const openBox = await openCartBtn.boundingBox();
            expect(openBox?.width ?? 0).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
            expect(openBox?.height ?? 0).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
        }
        await openCartBtn.click();

        const drawer = page.locator('[data-testid="cart-drawer"]');
        await expect(drawer).toBeVisible();

        const cartItem = drawer.locator('[data-testid="cart-item"]').first();
        await expect(cartItem).toBeVisible();
        await expect(cartItem.locator('[data-testid="item-qty"]')).toHaveText('1');

        // Verifica persistencia en localStorage tras recargar la página
        await expect
            .poll(async () => page.evaluate(() => localStorage.getItem('lectorpobre-carrito')))
            .toContain('"cantidad":1');

        await page.reload();
        await expect(page.locator('[data-testid="cart-badge-count"]')).toHaveText('1');

        await page.locator('[data-testid="open-cart-button"]').click();
        await expect(drawer).toBeVisible();

        // Incrementar cantidad si el stock lo permite, o eliminar directamente
        const increaseBtn = drawer.locator('[data-testid="increase-qty"]').first();
        if (await increaseBtn.isEnabled()) {
            await increaseBtn.click();
            await expect(drawer.locator('[data-testid="item-qty"]').first()).toHaveText('2');
            await drawer.locator('[data-testid="decrease-qty"]').first().click();
            await expect(drawer.locator('[data-testid="item-qty"]').first()).toHaveText('1');
        }

        await drawer.locator('[data-testid="remove-cart-item"]').first().click();
        await expect(drawer.locator('[data-testid="cart-empty-state"]')).toBeVisible();
    });

    test('ST-05: genera enlace de WhatsApp con texto codificado desde CartDrawer y objetivos táctiles válidos', async ({
        page,
    }, testInfo) => {
        await page.goto('/');

        const simpleAddBtn = page
            .locator('[data-testid="product-card"] [data-testid="add-to-order-button"]:not([disabled])')
            .filter({ hasText: /Agregar/i })
            .first();
        await expect(simpleAddBtn).toBeVisible();
        const badge = page.locator('[data-testid="cart-badge-count"]');
        await expect(async () => {
            if ((await badge.textContent())?.trim() === '0') {
                await simpleAddBtn.click();
            }
            await expect(badge).toHaveText('1', { timeout: 500 });
        }).toPass({ timeout: 5000 });

        await page.locator('[data-testid="open-cart-button"]').click();
        const drawer = page.locator('[data-testid="cart-drawer"]');
        await expect(drawer).toBeVisible();

        const totalLocator = drawer.locator('[data-testid="cart-total"]');
        await expect(totalLocator).toBeVisible();
        await expect(totalLocator).not.toBeEmpty();

        const waBtn = drawer.locator('[data-testid="whatsapp-button"]');
        await expect(waBtn).toBeVisible();
        await expect(waBtn).toHaveAttribute('href', /^https:\/\/wa\.me\/\d*\?text=.+/);

        if (isMobileUiProject(testInfo.project.name)) {
            const waBox = await waBtn.boundingBox();
            expect(waBox?.height ?? 0).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
            const closeBtn = drawer.locator('[data-testid="close-cart-button"]');
            const closeBox = await closeBtn.boundingBox();
            expect(closeBox?.width ?? 0).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
            expect(closeBox?.height ?? 0).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
        }
    });
});
