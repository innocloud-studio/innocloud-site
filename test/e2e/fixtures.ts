import { test as base, type BrowserContext } from '@playwright/test';

export { expect, type Page } from '@playwright/test';

export const BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';

/**
 * Answers the analytics script locally, so test runs neither depend on Cloudflare nor count as visits.
 * The stand-in records that it ran, which happens only if the content security policy let it load.
 */
export async function stubAnalytics(context: BrowserContext) {
  await context.route('https://static.cloudflareinsights.com/**', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: 'window.analyticsStubRan = true;' }),
  );
}

export const test = base.extend({
  context: async ({ context }, provide) => {
    await stubAnalytics(context);
    await provide(context);
  },
});
