/**
 * @file lighthouserc.cjs
 * @description Configuración dinámica de Lighthouse CI para LectorPobre Catalog.
 * Resuelve URLs de Preview o Producción en runtime, soporta bypass aislado vía cookie
 * para Vercel Deployment Protection y ajusta aserciones SEO según el entorno.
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
const isProduction = process.env.LHCI_IS_PRODUCTION === 'true';
const chromePath = (process.env.CHROME_PATH || '').trim();

const urls = [baseUrl];
if (productUrl && productUrl !== baseUrl) {
  urls.push(productUrl);
}

const bypassCollectOptions =
  useBypass && bypassSecret
    ? {
        puppeteerScript: './scripts/lhci-vercel-bypass.cjs',
        puppeteerLaunchOptions: {
          args: ['--no-sandbox', '--disable-setuid-sandbox'],
        },
        settings: {
          disableStorageReset: true,
        },
      }
    : {};

const seoAssertions = isProduction
  ? {
      'categories:seo': ['error', { minScore: 0.9 }],
    }
  : {
      // En Previews Vercel inyecta `X-Robots-Tag: noindex` (topa `categories:seo` en 0.69);
      // validamos individualmente las auditorías SEO que sí dependen del código.
      'is-crawlable': 'off',
      'document-title': 'error',
      'meta-description': 'error',
      'http-status-code': 'error',
      'link-text': 'error',
      'crawlable-anchors': 'error',
      'robots-txt': 'error',
      canonical: 'warn',
    };

module.exports = {
  ci: {
    collect: {
      url: urls,
      numberOfRuns: 3,
      ...(chromePath ? { chromePath } : {}),
      ...bypassCollectOptions,
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.9 }],
        'categories:accessibility': ['error', { minScore: 0.9 }],
        ...seoAssertions,
        'categories:best-practices': ['warn', { minScore: 0.85 }],
      },
    },
    upload: {
      target: 'temporary-public-storage',
    },
  },
};
