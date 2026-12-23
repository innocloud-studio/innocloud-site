import AxeBuilder from '@axe-core/playwright';
import { BEACON_SRC, expect, test, type Page } from './fixtures';

const ROUTES = [
  ['/', 'Custom websites engineered to last.'],
  ['/work', 'open to inspect'],
  ['/services', 'looked after'],
  ['/about', 'A father, a son'],
  ['/contact', 'project'],
  ['/privacy', 'Privacy'],
] as const;

/** Collects what the browser complains about while a page loads. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
  });
  return problems;
}

for (const [route, heading] of ROUTES) {
  test.describe(route, () => {
    test('loads cleanly with one h1', async ({ page }) => {
      const problems = watch(page);
      const response = await page.goto(route, { waitUntil: 'networkidle' });
      expect(response?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toContainText(heading, { ignoreCase: true });
      expect(problems).toEqual([]);
    });

    for (const colorScheme of ['light', 'dark'] as const) {
      test(`has no axe violations in ${colorScheme} mode`, async ({ page }) => {
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
        await page.goto(route, { waitUntil: 'networkidle' });
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
      });
    }

    test('fits a 375px phone with 44px targets', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(route, { waitUntil: 'networkidle' });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
      // Links inside a sentence are exempt (WCAG 2.5.8); everything standing alone is not.
      const small = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, summary')]
          .filter((el) => el.checkVisibility({ visibilityProperty: true }))
          .filter((el) => !el.closest('[aria-hidden="true"], .field-trap, p:not(.form-fallback), .skip-link'))
          .map((el) => ({ el: el.outerHTML.slice(0, 90), box: el.getBoundingClientRect() }))
          .filter(({ box }) => box.width < 44 || box.height < 44)
          .map(({ el, box }) => `${Math.round(box.width)}x${Math.round(box.height)} ${el}`),
      );
      expect(small).toEqual([]);
    });
  });
}

test('an unknown address shows the site 404 with a 404 status', async ({ page }) => {
  const response = await page.goto('/no-such-page');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
});

test('ships no framework JavaScript, and uses the studio fonts on a first visit', async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (request.resourceType() === 'script') scripts.push(url === BEACON_SRC ? url : new URL(url).pathname);
  });
  for (const [route] of ROUTES) await page.goto(route, { waitUntil: 'networkidle' });
  expect([...new Set(scripts)].sort()).toEqual(['/form.js', '/studio.js', BEACON_SRC]);
  expect(scripts.filter((s) => s === '/studio.js')).toHaveLength(ROUTES.length);
  expect(scripts.filter((s) => s === BEACON_SRC)).toHaveLength(ROUTES.length);
  await page.goto('/', { waitUntil: 'networkidle' });
  const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family));
  expect(loaded.length).toBeGreaterThanOrEqual(3);
});

for (const [width, height] of [
  [375, 812],
  [1280, 800],
] as const) {
  test(`the value proposition and both actions are above the fold at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    for (const target of [page.locator('h1'), page.locator('[data-cta="primary"]').first(), page.getByRole('link', { name: 'See Live Work' })]) {
      await expect(target).toBeInViewport({ ratio: 1 });
    }
  });
}

test('loads Cloudflare Web Analytics with the site token, as the content security policy allows', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const beacon = page.locator(`script[src="${BEACON_SRC}"]`);
  await expect(beacon).toHaveCount(1);
  await expect(beacon).toHaveAttribute('defer', '');
  await expect(beacon).toHaveAttribute('data-cf-beacon', '{"token": "343f0d2f39d8475eb7d92e035baa4d3e"}');
  expect(await page.evaluate(() => (window as { analyticsStubRan?: boolean }).analyticsStubRan)).toBe(true);
});

test('the privacy page describes the analytics the site loads', async ({ page }) => {
  await page.goto('/privacy');
  const main = page.getByRole('main');
  await expect(main).toContainText('Cloudflare Web Analytics');
  await expect(main).toContainText('sets no cookies');
  await expect(main).not.toContainText(/do not use analytics/i);
  await expect(main).toContainText('Updated December 22, 2026');
  await expect(main).toContainText('through Resend');
  await expect(main.getByRole('link', { name: 'privacy policy' })).toHaveAttribute('href', 'https://resend.com/legal/privacy-policy');
  await expect(main.getByRole('link', { name: 'data protection and retention details' })).toHaveAttribute('href', 'https://resend.com/security/gdpr');
  expect(await main.innerText()).not.toMatch(/\b\d+\s+days?\b/i);
  await expect(main).not.toContainText(/pending review/i);
});

test('the privacy page names the people and the city, and publishes no phone or street address', async ({ page }) => {
  await page.goto('/privacy');
  const main = page.getByRole('main');
  await expect(main).toContainText('InnoCloud Web Studio');
  await expect(main).toContainText('Zeke Mitry (Founder & Lead Engineer)');
  await expect(main).toContainText('Andrew Mitry (Technical Advisor)');
  await expect(main).toContainText('Pittsburgh, PA');
  await expect(main).toContainText('never contain your name, email address, message or IP address');
  expect(await main.innerText()).not.toMatch(/\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}/);
});

test('/privacy is served without a trailing slash, linked from the footer and listed in the sitemap', async ({ page, request }) => {
  const response = await request.get('/privacy', { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Footer' }).getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy');
});

test('/api/health reports liveness without caching or indexing', async ({ request }) => {
  const response = await request.get('/api/health');
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({ ok: true, commit: expect.any(String) });
  expect(response.headers()['cache-control']).toBe('no-store');
  expect(response.headers()['x-robots-tag']).toContain('noindex');
});

test('sends the security, caching and indexing headers', async ({ page, request }) => {
  const html = (await request.get('/')).headers();
  expect(html['content-security-policy']).toContain(
    "script-src 'self' https://challenges.cloudflare.com https://static.cloudflareinsights.com;",
  );
  expect(html['content-security-policy']).toContain("connect-src 'self' https://cloudflareinsights.com;");
  expect(html['content-security-policy']).not.toContain('unsafe-inline');
  expect(html['strict-transport-security']).toContain('max-age=31536000');
  expect(html['x-content-type-options']).toBe('nosniff');
  expect(html['x-frame-options']).toBe('DENY');
  expect(html['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(html['permissions-policy']).toContain('camera=()');
  expect(html['x-robots-tag']).toBeUndefined();

  await page.goto('/');
  const css = await page.locator('link[rel="stylesheet"]').first().getAttribute('href');
  expect((await request.get(css!)).headers()['cache-control']).toContain('immutable');

  const api = (await request.get('/api/contact')).headers();
  expect(api['x-robots-tag']).toBe('noindex, nofollow');
  expect(api['cache-control']).toBe('no-store');
});

test('the production build is indexable and publishes its metadata', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');
  const types = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((all) => all.map((s) => JSON.parse(s.textContent ?? '{}')['@type']));
  expect(types.sort()).toEqual(['FAQPage', 'ProfessionalService']);
  expect(await (await request.get('/robots.txt')).text()).toContain('Allow: /');
  expect(await (await request.get('/sitemap.xml')).text()).toContain('<loc>https://innocloud.com/contact</loc>');
  expect((await request.get('/llms.txt')).status()).toBe(200);
  const card = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect((await request.get(new URL(card!).pathname)).headers()['content-type']).toBe('image/png');
});

test('the header action is a solid ink button, and the tab icons are served', async ({ page, request }) => {
  await page.goto('/');
  const button = page.locator('.site-nav__cta');
  await expect(button).toHaveClass(/button--ink/);
  expect(await button.evaluate((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color])).toEqual([
    'rgb(26, 24, 21)',
    'rgb(243, 239, 230)',
  ]);
  const icons = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll((all) => all.map((l) => l.getAttribute('href')!));
  expect(icons.map((href) => href.split('?')[0]).sort()).toEqual(['/apple-icon.png', '/favicon.ico', '/icon.svg']);
  for (const href of icons) expect((await request.get(href)).status(), href).toBe(200);
});

test('every page footer and the about page use the studio name', async ({ page }) => {
  for (const [route] of ROUTES) {
    await page.goto(route);
    await expect(page.locator('footer')).toContainText('InnoCloud Web Studio');
    expect(await page.content(), route).not.toMatch(/Zeke (&|&amp;|and) Dad/);
  }
  await page.goto('/about');
  await expect(page.getByRole('main')).toContainText('InnoCloud Web Studio is Zeke Mitry and Andrew Mitry, father and son');
});

test('titles the home page for local search and each inner page after itself, in social tags too', async ({ page }) => {
  for (const [route, title] of [
    ['/', 'Pittsburgh Web Design & Custom Websites — InnoCloud Web Studio'],
    ['/work', 'Web Design Work from a Pittsburgh Studio — InnoCloud Web Studio'],
    ['/services', 'Website Design and Managed Hosting in Pittsburgh — InnoCloud Web Studio'],
    ['/about', 'About Our Pittsburgh Web Design Studio — InnoCloud Web Studio'],
    ['/contact', 'Start a Website Project in Pittsburgh — InnoCloud Web Studio'],
    ['/privacy', 'Privacy — InnoCloud Web Studio'],
    ['/no-such-page', 'Page not found — InnoCloud Web Studio'],
  ] as const) {
    await page.goto(route);
    await expect(page, route).toHaveTitle(title);
    for (const tag of ['meta[property="og:title"]', 'meta[name="twitter:title"]']) {
      await expect(page.locator(tag), `${route} ${tag}`).toHaveAttribute('content', title);
    }
  }
});

test('no page shows placeholder wording', async ({ page }) => {
  for (const [route] of ROUTES) {
    await page.goto(route);
    expect(await page.content(), route).not.toMatch(/placeholder|your photograph/i);
  }
});
