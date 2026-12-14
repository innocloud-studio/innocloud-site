import { expect, test, type Page } from '@playwright/test';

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
