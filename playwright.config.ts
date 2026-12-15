import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT ?? 8787);
const baseURL = `http://127.0.0.1:${PORT}`;

// Runs against the real Worker and asset rules (`wrangler dev`), built as production.
export default defineConfig({
  testDir: 'test/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { baseURL, trace: 'retain-on-failure' },
  // Everything runs in Chromium. The phone layouts run in WebKit too, as iOS Safari would draw them.
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'webkit', use: devices['iPhone 13'], testMatch: 'mobile.spec.ts' },
  ],
  webServer: {
    command: `npx wrangler dev --env production --ip 127.0.0.1 --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
