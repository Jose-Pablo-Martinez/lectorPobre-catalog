/**
 * @file lhci-vercel-bypass.cjs
 * @description Script de Puppeteer para Lighthouse CI que fija la cookie de bypass de
 * Vercel Deployment Protection únicamente contra el origen desplegado, evitando filtrar
 * el header `x-vercel-protection-bypass` hacia orígenes de terceros (Google Fonts, Sanity).
 */

module.exports = async (browser, context) => {
  const bypassSecret = (process.env.VERCEL_AUTOMATION_BYPASS_SECRET || '').trim();
  if (!bypassSecret) {
    return;
  }

  const targetOrigin = new URL(context.url).origin;
  const page = await browser.newPage();

  try {
    const cookies = await page.cookies(targetOrigin);
    if (cookies.some((cookie) => cookie.name.includes('vercel'))) {
      return;
    }

    await page.setRequestInterception(true);
    let bypassSent = false;

    page.on('request', (req) => {
      if (!bypassSent && req.isNavigationRequest() && req.url().startsWith(targetOrigin)) {
        bypassSent = true;
        req.continue({
          headers: {
            ...req.headers(),
            'x-vercel-protection-bypass': bypassSecret,
            'x-vercel-set-bypass-cookie': 'true',
          },
        });
        return;
      }

      req.continue();
    });

    await page.goto(`${targetOrigin}/robots.txt`, {
      waitUntil: 'domcontentloaded',
      timeout: 15000,
    });
  } finally {
    await page.close();
  }
};
