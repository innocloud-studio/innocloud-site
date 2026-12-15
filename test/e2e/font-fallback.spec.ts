import { expect, test, type Page } from './fixtures';

/**
 * The drafting sheet's panel headings are one line each. If a web font is blocked or slow, the wider
 * fallback face must end in an ellipsis rather than run off the sheet; with the fonts loaded it must fit whole.
 */

async function openStep(page: Page, step: number) {
  await page.goto('/');
  await page.locator('.draft__track').scrollIntoViewIfNeeded();
  await page.locator('.beat__title button').nth(step - 1).click();
  const head = page.locator('.specimen .panel--edge .panel__head, .specimen .panel--gate .panel__head').nth(step === 4 ? 1 : 0);
  await expect(head).toBeVisible();
  return head;
}

const metrics = (head: ReturnType<Page['locator']>) =>
  head.evaluate((el) => ({ over: el.scrollWidth - el.clientWidth, overflow: getComputedStyle(el).overflow, ellipsis: getComputedStyle(el).textOverflow }));

for (const width of [320, 375]) {
  test.describe(`phone ${width}px`, () => {
    test.use({ viewport: { width, height: 740 }, hasTouch: true });

    test('headings fit whole with the web fonts loaded', async ({ page }) => {
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      for (const step of [3, 4]) {
        const m = await metrics(await openStep(page, step));
        expect(m.over, `step ${step} heading is truncated`).toBeLessThanOrEqual(0);
      }
    });

    test('with the fonts blocked, a heading too wide for the sheet is cut by an ellipsis, not mid-letter', async ({ page }) => {
      await page.route(/\.woff2?(\?.*)?$/, (route) => route.abort());
      const m = await metrics(await openStep(page, 4));
      expect(m.overflow).toBe('hidden');
      expect(m.ellipsis).toBe('ellipsis');
    });
  });
}
