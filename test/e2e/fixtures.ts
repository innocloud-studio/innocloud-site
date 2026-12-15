import { test as base, type BrowserContext, type Page } from '@playwright/test';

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

/**
 * Slows the browser's animation clock, so a test reading the middle of a transition does not race it on
 * a busy machine. Returns a way to set the rate back.
 */
export async function slowAnimations(page: Page, playbackRate = 0.05) {
  const clock = await page.context().newCDPSession(page);
  await clock.send('Animation.enable');
  const rate = (next: number) => clock.send('Animation.setPlaybackRate', { playbackRate: next });
  await rate(playbackRate);
  return rate;
}

export const test = base.extend({
  context: async ({ context }, provide) => {
    await stubAnalytics(context);
    await provide(context);
  },
});
