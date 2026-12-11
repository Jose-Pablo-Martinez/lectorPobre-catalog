/**
 * @file lighthouserc.cjs
 * @description Configuración dinámica de Lighthouse CI para LectorPobre Catalog.
 * Resuelve URLs de Preview o Producción en runtime, soporta bypass opcional de
 * Vercel Deployment Protection y publica reportes para GitHub Status Checks.
 */
const trimTrailingSlashes = (value) => {
  let result = value.trim();
  while (result.endsWith('/')) {
    result = result.slice(0, -1);
  }
  return result;
};

const baseUrl = trimTrailingSlashes(
  process.env.LHCI_BASE_URL || 'https://lectorpobre.vercel.app',
);
const productUrl = (process.env.LHCI_PRODUCT_URL || '').trim();
const bypassSecret = (process.env.VERCEL_AUTOMATION_BYPASS_SECRET || '').trim();
const useBypass = process.env.LHCI_USE_VERCEL_BYPASS === 'true';

const urls = [baseUrl];
if (productUrl && productUrl !== baseUrl) {
  urls.push(productUrl);
}

const collectSettings =
  useBypass && bypassSecret
    ? {
        extraHeaders: JSON.stringify({
          'x-vercel-protection-bypass': bypassSecret,
        }),
      }
    : undefined;

module.exports = {
  ci: {
    collect: {
      url: urls,
      numberOfRuns: 3,
      ...(collectSettings ? { settings: collectSettings } : {}),
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.9 }],
        'categories:accessibility': ['error', { minScore: 0.9 }],
        'categories:seo': ['error', { minScore: 0.9 }],
        'categories:best-practices': ['warn', { minScore: 0.85 }],
      },
    },
    upload: {
      target: 'temporary-public-storage',
    },
  },
};
