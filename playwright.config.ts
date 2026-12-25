import { defineConfig, devices } from '@playwright/test';

const PORT = 4331;

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  // More browsers than this only wait for each other.
  workers: 4,
  reporter: 'list',
  timeout: 20_000,
  expect: { timeout: 6_000 },
  use: { baseURL: `http://127.0.0.1:${PORT}/petak-site/`, trace: 'retain-on-failure' },
  webServer: {
    command: `node scripts/serve.mjs ${PORT}`,
    url: `http://127.0.0.1:${PORT}/petak-site/`,
    // It always serves what was built last, so it does not matter who started it.
    reuseExistingServer: true,
  },
  projects: [
    {
      name: 'desktop',
      testMatch: ['desktop.spec.ts', 'page.spec.ts'],
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        permissions: ['clipboard-read', 'clipboard-write'],
      },
    },
    { name: 'phone', testMatch: ['phone.spec.ts', 'page.spec.ts'], use: devices['Pixel 7'] },
    // The colours of the buildings need rather new parts of CSS, so the other two engines look at them as well.
    { name: 'firefox', testMatch: 'browsers.spec.ts', use: devices['Desktop Firefox'] },
    { name: 'webkit', testMatch: 'browsers.spec.ts', use: devices['Desktop Safari'] },
  ],
});
