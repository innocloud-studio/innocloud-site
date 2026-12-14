import AxeBuilder from '@axe-core/playwright';
import { BEACON_SRC, expect, test, type Page } from './fixtures';

const ROUTES = [
  ['/', 'Websites built by hand, made to last.'],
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

test('lists all five live previews with safe new-tab links and sized images', async ({ page }) => {
  await page.goto('/work', { waitUntil: 'networkidle' });
  const links = page.locator('.work-item__link');
  await expect(links).toHaveCount(5);
  expect(await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')))).toEqual(
    ['totalproperty', 'charlestoncoptic', 'boazfishing', 'mariam', 'dragonsden'].map((s) => `https://${s}.innocloud.net`),
  );
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
  for (const image of await page.locator('.work-item img').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveAttribute('width', '1280');
    await expect(image).toHaveAttribute('height', '800');
    await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  }
});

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
  await expect(main).toContainText('Effective December 14, 2026');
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
  expect(types.sort()).toEqual(['FAQPage', 'Organization']);
  expect(await (await request.get('/robots.txt')).text()).toContain('Allow: /');
  expect(await (await request.get('/sitemap.xml')).text()).toContain('<loc>https://innocloud.com/contact</loc>');
  expect((await request.get('/llms.txt')).status()).toBe(200);
  const card = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect((await request.get(new URL(card!).pathname)).headers()['content-type']).toBe('image/png');
});

test('fetches the first screenshot on /work at once, and the rest as they are reached', async ({ page }) => {
  await page.goto('/work');
  const shots = page.locator('.work-item__media img');
  await expect(shots).toHaveCount(4);
  await expect(shots.first()).toHaveAttribute('loading', 'eager');
  await expect(shots.first()).toHaveAttribute('fetchpriority', 'high');
  // It can be the largest paint, so it does not take part in the scroll settle.
  expect(await shots.first().evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  for (const shot of (await shots.all()).slice(1)) await expect(shot).toHaveAttribute('loading', 'lazy');
});

test('every screenshot on the home page waits until it is reached', async ({ page }) => {
  await page.goto('/');
  const shots = page.locator('.work-item__media img');
  await expect(shots).toHaveCount(4);
  for (const shot of await shots.all()) await expect(shot).toHaveAttribute('loading', 'lazy');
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

for (const route of ['/', '/work']) {
  test(`Dragon's Den is a typographic card with no photograph on ${route}`, async ({ page }) => {
    const requested: string[] = [];
    page.on('request', (request) => requested.push(request.url()));
    await page.goto(route, { waitUntil: 'networkidle' });
    // Last, so that real screenshots are what a visitor sees first.
    const item = page.locator('.work-item').last();
    await expect(item.locator('img, picture')).toHaveCount(0);
    const card = item.locator('.work-card');
    for (const text of ['Nonprofit ropes course & youth programs', 'Dragon\'s Den Pittsburgh', 'Edge Static', 'Self-hosted assets', 'dragonsden.innocloud.net']) {
      await expect(card).toContainText(text);
    }
    // The card is a picture of the entry; the real title and link stay in the text beside it.
    await expect(item.locator('.work-item__media')).toHaveAttribute('aria-hidden', 'true');
    await expect(item.locator('.work-item__media')).toHaveAttribute('href', 'https://dragonsden.innocloud.net');
    await expect(item.getByRole('heading', { name: 'Dragon\'s Den Pittsburgh' })).toBeVisible();
    await expect(item.getByRole('link', { name: /Visit live preview/ })).toBeVisible();
    expect(requested.filter((url) => url.includes('/work/dragonsden'))).toEqual([]);
  });
}

for (const width of [320, 375, 1280]) {
  test(`the typographic card fits its frame at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/work', { waitUntil: 'networkidle' });
    const overflow = await page.locator('.work-card').evaluate((card) => {
      const frame = card.closest('.work-item__media')!.getBoundingClientRect();
      return Math.max(
        ...[...card.querySelectorAll('*')].map((el) => {
          const box = el.getBoundingClientRect();
          return Math.max(box.bottom - frame.bottom, box.right - frame.right, frame.top - box.top, frame.left - box.left);
        }),
      );
    });
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('every page footer and the about page use the studio name', async ({ page }) => {
  for (const [route] of ROUTES) {
    await page.goto(route);
    await expect(page.locator('footer')).toContainText('InnoCloud Web Studio');
    expect(await page.content(), route).not.toMatch(/Zeke (&|&amp;|and) Dad/);
  }
  await page.goto('/about');
  await expect(page.getByRole('main')).toContainText('InnoCloud Web Studio is Zeke & Andrew, father and son');
});

test('titles the home page for local search and each inner page after itself, in social tags too', async ({ page }) => {
  for (const [route, title] of [
    ['/', 'InnoCloud — Pittsburgh Web Design & Custom Websites'],
    ['/work', 'Work — InnoCloud'],
    ['/services', 'Services — InnoCloud'],
    ['/about', 'About — InnoCloud'],
    ['/contact', 'Contact — InnoCloud'],
    ['/privacy', 'Privacy — InnoCloud'],
    ['/no-such-page', 'Page not found — InnoCloud'],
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
