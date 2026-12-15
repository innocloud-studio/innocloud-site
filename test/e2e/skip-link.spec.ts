import { expect, test, type Page } from './fixtures';

/**
 * The skip link belongs to keyboard users. For everyone else it must have no visible box at all, so it can
 * never sit over the brand mark, and a click or tap that lands on the page must never bring it up.
 */

type Box = { x: number; y: number; width: number; height: number };

const skipLink = (page: Page) => page.getByRole('link', { name: 'Skip to content' });
const brand = (page: Page) => page.locator('.site-header .brand');

/** True when nothing of the skip link can be seen or hit: no box over 1px, clipped away, on top of nothing. */
async function expectHidden(page: Page) {
  const state = await skipLink(page).evaluate((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return {
      width: r.width,
      height: r.height,
      clipPath: cs.clipPath,
      pointerEvents: cs.pointerEvents,
      focusVisible: el.matches(':focus-visible'),
      focused: document.activeElement === el,
    };
  });
  expect(state.width).toBeLessThanOrEqual(1);
  expect(state.height).toBeLessThanOrEqual(1);
  expect(state.clipPath).toBe('inset(50%)');
  expect(state.pointerEvents).toBe('none');
  expect(state.focused).toBe(false);
  expect(state.focusVisible).toBe(false);

  // Whatever is under the middle of the brand mark is the brand mark, not the skip link.
  const brandBox = (await brand(page).boundingBox()) as Box;
  const topmostIsBrand = await page.evaluate(({ x, y }) => {
    const hit = document.elementFromPoint(x, y);
    return !!hit && !hit.closest('.skip-link') && !!hit.closest('.brand');
  }, { x: brandBox.x + brandBox.width / 2, y: brandBox.y + brandBox.height / 2 });
  expect(topmostIsBrand).toBe(true);
}

test.describe('desktop 1280×800', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('is invisible on load and after mouse clicks', async ({ page }) => {
    await page.goto('/');
    await expectHidden(page);

    // A click on the page body puts focus on <main> (tabindex=-1), which must not wake the link.
    await page.mouse.click(640, 500);
    await expectHidden(page);

    // Nor does a click on the brand mark, which is exactly where the link is drawn while it has keyboard focus.
    await page.mouse.click(60, 30);
    await page.waitForURL('**/');
    await expectHidden(page);
  });

  test('appears only for keyboard focus, then hands focus to #main and hides again', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = skipLink(page);
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport({ ratio: 1 });
    const box = (await skip.boundingBox()) as Box;
    expect(box.width).toBeGreaterThan(100);
    expect(box.height).toBeGreaterThanOrEqual(40);

    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
    await expectHidden(page);
  });

  test('a mouse click on the page after tabbing to the link hides it again', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    await expect(skipLink(page)).toBeFocused();
    await page.mouse.click(640, 500);
    await expectHidden(page);
  });
});

test.describe('phone 375×812', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });

  test('is invisible on load and after a tap', async ({ page }) => {
    await page.goto('/');
    await expectHidden(page);
    await page.touchscreen.tap(187, 500);
    await expectHidden(page);
  });
});
