/**
 * @file viewport.ts
 * @description Helpers compartidos para identificar proyectos Playwright que operan bajo el
 * flujo móvil/táctil (`mobile`, `mobile-landscape`, `tablet`) frente al flujo de escritorio (`desktop`).
 * @satisfies RNF-05
 */

/**
 * Indica si un proyecto de Playwright debe seguir el comportamiento UI móvil/táctil.
 *
 * @param projectName Nombre del proyecto configurado en `playwright.config.ts`.
 * @returns `true` para `mobile`, `mobile-landscape` y `tablet`; `false` solo para `desktop`.
 */
export function isMobileUiProject(projectName: string): boolean {
    return projectName !== 'desktop';
}
