import { defineConfig, devices } from '@playwright/test';

const localBaseUrl = 'http://127.0.0.1:4173';
const configuredBaseUrl = (process.env.BASE_URL || '').trim();

export default defineConfig({
    testDir: './tests/e2e',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: 'list',
    use: {
        baseURL: configuredBaseUrl || localBaseUrl,
        trace: 'on-first-retry',
    },
    ...(configuredBaseUrl
        ? {}
        : {
              webServer: {
                  command: 'node scripts/serve-static-e2e.mjs',
                  url: localBaseUrl,
                  reuseExistingServer: !process.env.CI,
                  timeout: 30_000,
              },
          }),
    projects: [
        {
            name: 'mobile',
            use: {
                ...devices['Pixel 5'],
                viewport: { width: 360, height: 800 },
            },
        },
        {
            name: 'mobile-landscape',
            use: {
                ...devices['Pixel 5'],
                viewport: { width: 844, height: 390 },
            },
        },
        {
            name: 'tablet',
            use: {
                ...devices['Pixel 5'],
                viewport: { width: 768, height: 1024 },
            },
        },
        {
            name: 'desktop',
            use: {
                ...devices['Desktop Chrome'],
                viewport: { width: 1280, height: 800 },
            },
        },
    ],
});
