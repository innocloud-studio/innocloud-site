import AxeBuilder from '@axe-core/playwright';
import { expect, slowAnimations, test, type Page } from './fixtures';

/** `wrangler dev` accepts this header, so each form test gets its own rate-limit window. */
const freshClient = () => ({ 'CF-Connecting-IP': `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.7` });

test.describe('phone navigation', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('opens from the Menu button, closes on Escape, and navigates', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    const menu = page.getByRole('button', { name: 'Menu' });
    await expect(nav).toBeHidden();
    await menu.click();
    await expect(nav).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(nav).toBeHidden();
    await menu.click();
    await nav.getByRole('link', { name: 'Services' }).click();
    await expect(page).toHaveURL(/\/services$/);
  });

  test('works from the keyboard', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Menu' }).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Work' })).toBeFocused();
  });
});

/** Heights of one question, frame by frame, for 600ms after a click on it. */
function heightsAfterClick(page: Page, selector: string) {
  return page.locator(selector).first().evaluate(async (el) => {
    const height = () => Math.round(el.getBoundingClientRect().height);
    const seen = [height()];
    el.querySelector('summary')!.click();
    const start = performance.now();
    while (performance.now() - start < 600) {
      await new Promise(requestAnimationFrame);
      seen.push(height());
    }
    return seen;
  });
}
const between = (seen: number[]) => new Set(seen.filter((h) => h > Math.min(...seen) + 2 && h < Math.max(...seen) - 2)).size;

test.describe('phone menu motion', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  const nav = (page: Page) => page.locator('#site-menu');
  const state = (page: Page) =>
    nav(page).evaluate((el) => ({
      visibility: getComputedStyle(el).visibility,
      opacity: Number(getComputedStyle(el).opacity),
      moving: [...new Set(el.getAnimations({ subtree: true }).map((a) => (a as CSSTransition).transitionProperty))].sort(),
    }));

  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
  });

  test('fades its backdrop and slides its panel in, and back out on Escape', async ({ page }) => {
    const rate = await slowAnimations(page);
    await page.getByRole('button', { name: 'Menu' }).click();
    const entering = await state(page);
    expect(entering.moving).toEqual(expect.arrayContaining(['opacity', 'transform']));
    expect(entering.opacity).toBeLessThan(1);
    await rate(1);
    await expect.poll(async () => (await state(page)).opacity).toBe(1);
    await rate(0.05);
    await page.keyboard.press('Escape');
    const leaving = await state(page);
    expect(leaving.visibility).toBe('visible');
    expect(leaving.moving).toEqual(expect.arrayContaining(['opacity', 'transform']));
    await rate(1);
    await expect(nav(page)).toBeHidden();
    await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
  });

  test('closes on a tap on the backdrop, which the page behind never feels', async ({ page }) => {
    await page.evaluate(() => document.querySelector('main')!.addEventListener('click', () => (document.body.dataset.tapped = 'yes')));
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect.poll(async () => (await state(page)).opacity).toBe(1);
    const panel = (await nav(page).locator('.site-nav__list').boundingBox())!;
    expect(panel.y + panel.height).toBeLessThan(700);
    await page.mouse.click(187, 780);
    await expect(nav(page)).toBeHidden();
    await expect(page.locator('body')).not.toHaveAttribute('data-tapped');
    await expect(page).toHaveURL(/\/$/);
  });

  test('closes as a link is followed, and is still closed on the way back', async ({ page }) => {
    await page.getByRole('button', { name: 'Menu' }).click();
    await nav(page).getByRole('link', { name: 'Services' }).click();
    await expect(page).toHaveURL(/\/services$/);
    await page.goBack();
    await expect(nav(page)).toBeHidden();
  });

  test('has no axe violations while open', async ({ page }) => {
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect.poll(async () => (await state(page)).opacity).toBe(1);
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  });

  test('opens and closes at once under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByRole('button', { name: 'Menu' }).click();
    expect(await state(page)).toEqual({ visibility: 'visible', opacity: 1, moving: [] });
    await page.keyboard.press('Escape');
    expect((await state(page)).visibility).toBe('hidden');
  });
});

test.describe('the menu without JavaScript', () => {
  test.use({ viewport: { width: 375, height: 812 }, javaScriptEnabled: false });

  test('still opens, and closes from its backdrop', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(nav).toBeVisible();
    await page.mouse.click(187, 780);
    await expect(nav).toBeHidden();
  });
});

test.describe('the questions', () => {
  for (const [width, height] of [[375, 812], [1280, 800]] as const) {
    test(`open and close smoothly at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/#faq', { waitUntil: 'networkidle' });
      const item = page.locator('.faq__item').first();
      const summary = item.locator('summary');
      const answer = item.locator('.faq__answer');
      const tall = () => item.evaluate((el) => Math.round(el.getBoundingClientRect().height));
      await expect(answer).toBeHidden();
      const closed = await tall();

      const rate = await slowAnimations(page);
      await summary.click();
      await page.waitForTimeout(200);
      const opening = await tall();
      await rate(1);
      await page.waitForTimeout(600);
      const open = await tall();
      expect(opening).toBeGreaterThan(closed + 2);
      expect(opening).toBeLessThan(open - 2);
      await expect(item).toHaveAttribute('open', '');
      await expect(answer).toBeVisible();

      await rate(0.05);
      await summary.click();
      await page.waitForTimeout(200);
      const closing = await tall();
      await rate(1);
      await expect.poll(tall).toBe(closed);
      expect(closing).toBeGreaterThan(closed + 2);
      expect(closing).toBeLessThan(open - 2);
      await expect(item).not.toHaveAttribute('open');
      await expect(answer).toBeHidden();
    });
  }

  test('work from the keyboard', async ({ page }) => {
    await page.goto('/#faq', { waitUntil: 'networkidle' });
    const item = page.locator('.faq__item').first();
    await item.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(item.locator('.faq__answer')).toBeVisible();
    await page.keyboard.press('Space');
    await expect(item.locator('.faq__answer')).toBeHidden();
  });

  test('snap under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/#faq', { waitUntil: 'networkidle' });
    expect(between(await heightsAfterClick(page, '.faq__item'))).toBe(0);
    expect(between(await heightsAfterClick(page, '.faq__item'))).toBe(0);
  });
});

test('wide screens show the navigation inline, with no Menu button', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
});

test('the first Tab reaches a visible skip link that moves focus to the content', async ({ page }) => {
  await page.goto('/about');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
});

test('keyboard focus is visible on the primary action', async ({ page }) => {
  await page.goto('/');
  const cta = page.locator('[data-cta="primary"]').first();
  for (let i = 0; i < 12 && !(await cta.evaluate((el) => el === document.activeElement)); i += 1) await page.keyboard.press('Tab');
  await expect(cta).toBeFocused();
  expect(await cta.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test.describe('project inquiry form', () => {
  const posts = (page: Page) => {
    const seen: string[] = [];
    page.on('request', (r) => {
      if (r.method() === 'POST') seen.push(r.url());
    });
    return seen;
  };
  const fill = async (page: Page) => {
    await page.getByLabel('Name').fill('Test Person');
    await page.getByLabel('Email', { exact: true }).fill('test@example.org');
    await page.getByLabel('Project type').selectOption('managed-care');
    await page.getByLabel('Brief message').fill('A test message & a question?');
  };
  const submit = (page: Page) => page.getByRole('button', { name: 'Send inquiry' }).click();

  test.beforeEach(async ({ page }) => {
    await page.setExtraHTTPHeaders(freshClient());
    await page.goto('/contact', { waitUntil: 'networkidle' });
  });

  test('shows inline errors for bad input and sends nothing', async ({ page }) => {
    const sent = posts(page);
    await page.getByLabel('Email', { exact: true }).fill('a@b');
    await submit(page);
    await expect(page.getByLabel('Name')).toBeFocused();
    for (const [label, error] of [
      ['Name', '#name-error'],
      ['Email', '#email-error'],
      ['Brief message', '#message-error'],
    ] as const) {
      await expect(page.getByLabel(label, { exact: true })).toHaveAttribute('aria-invalid', 'true');
      await expect(page.locator(error)).toBeVisible();
    }
    await expect(page.getByRole('status')).toContainText('highlighted');
    expect(sent).toEqual([]);

    await page.getByLabel('Name').fill('Test Person');
    await expect(page.locator('#name-error')).toBeHidden();
  });

  test('says honestly that nothing was sent, and keeps what was typed in an email link', async ({ page }) => {
    await fill(page);
    const reply = page.waitForResponse('**/api/contact');
    await submit(page);
    expect((await reply).status()).toBe(503);
    await expect(page.getByRole('status')).toContainText('nothing was sent');
    await expect(page.getByRole('status')).toContainText('zeke@innocloud.com');
    const href = await page.getByRole('link', { name: 'Send it by email instead' }).getAttribute('href');
    const link = new URL(href!);
    expect(link.pathname).toBe('zeke@innocloud.com');
    expect(link.searchParams.get('body')).toContain('A test message & a question?');
    expect(link.searchParams.get('body')).toContain('Managed hosting & care');
    await expect(page.getByLabel('Brief message')).toHaveValue('A test message & a question?');
  });

  test('confirms only when the server says the message went', async ({ page }) => {
    await page.route('**/api/contact', (route) => route.fulfill({ json: { ok: true } }));
    await fill(page);
    await submit(page);
    await expect(page.getByRole('status')).toContainText('on its way');
    await expect(page.getByLabel('Name')).toHaveValue('');
  });

  test('swallows a filled honeypot without delivering', async ({ page }) => {
    await fill(page);
    await page.locator('#fax').evaluate((el: HTMLInputElement) => (el.value = '555-0100'));
    const reply = page.waitForResponse('**/api/contact');
    await submit(page);
    // With no mail provider a real post answers 503; a 200 shows the honeypot answered first.
    expect((await reply).status()).toBe(200);
  });

  test('keeps the honeypot out of the tab order', async ({ page }) => {
    await page.getByLabel('Brief message').focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Send inquiry' })).toBeFocused();
  });
});

test.describe('without JavaScript', () => {
  // Reduced motion: smooth scrolling to the last filled field otherwise keeps the button moving under the click.
  test.use({ javaScriptEnabled: false, contextOptions: { reducedMotion: 'reduce' } });

  test('the plain form post comes back to an honest message', async ({ page }) => {
    await page.setExtraHTTPHeaders(freshClient());
    await page.goto('/contact');
    await expect(page.locator('#not-sent')).toBeHidden();
    await page.getByLabel('Name').fill('Test Person');
    await page.getByLabel('Email', { exact: true }).fill('test@example.org');
    await page.getByLabel('Brief message').fill('Sent without any script.');
    await page.getByRole('button', { name: 'Send inquiry' }).click();
    await expect(page).toHaveURL(/\/contact#not-sent$/);
    await expect(page.locator('#not-sent')).toBeVisible();
  });
});
