import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from './fixtures';

/**
 * The post-launch audit polish: honeypot accessibility, one consistent studio name, the service area, the
 * ProfessionalService structured data and the plain-English proof points. Runs against the production build
 * (see playwright.config.ts), the only build that publishes structured data, sitemap.xml and llms.txt.
 */
const ROUTES = ['/', '/work', '/services', '/about', '/contact'] as const;
const VIEWPORTS = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
] as const;

const SERVICE_AREA = 'We work with businesses across Pittsburgh and Allegheny County, and remotely anywhere in the US.';
/** US-style phone numbers: (412) 555-0100, 412-555-0100, 412.555.0100, +1 412 555 0100. */
const PHONE = /(\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/;
const STREET = /\b\d{1,5}\s+[A-Z][a-z]+(\s[A-Z][a-z]+)*\s(Street|St\.|Avenue|Ave\.|Road|Rd\.|Boulevard|Blvd\.|Drive|Dr\.|Lane|Ln\.|Way|Suite|Ste\.)\b/;

/** What the browser complains about while a page loads. */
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

const jsonLdBlocks = (page: Page) =>
  page.locator('script[type="application/ld+json"]').evaluateAll((all) => all.map((script) => script.textContent ?? ''));

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });

    for (const route of ROUTES) {
      test(`${route} loads cleanly, fits the screen and carries one parseable ProfessionalService block`, async ({ page }) => {
        const problems = watch(page);
        const response = await page.goto(route, { waitUntil: 'networkidle' });
        expect(response?.status()).toBe(200);
        expect(problems).toEqual([]);

        // Nothing pushes the page wider than the screen.
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, 'horizontal overflow in px').toBeLessThanOrEqual(0);

        // Structured data: every block parses, there is exactly one ProfessionalService, and no Organization beside it.
        const blocks = (await jsonLdBlocks(page)).map((text) => JSON.parse(text));
        const types = blocks.map((block) => block['@type']);
        expect(types.filter((type) => type === 'ProfessionalService'), route).toHaveLength(1);
        expect(types).not.toContain('Organization');
        const studio = blocks.find((block) => block['@type'] === 'ProfessionalService');
        expect(studio.name).toBe('InnoCloud Web Studio');
        expect(studio.address).toEqual({ '@type': 'PostalAddress', addressLocality: 'Pittsburgh', addressRegion: 'PA', addressCountry: 'US' });

        // No street address or phone number anywhere in the markup, including links.
        const html = await page.content();
        expect(html).not.toMatch(/streetAddress|"telephone"|href="tel:/);
        expect(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '')).not.toMatch(PHONE);
        expect(await page.locator('main').innerText()).not.toMatch(STREET);
      });
    }

    test('/ the proof points read as outcomes, and none of them is cut off', async ({ page }) => {
      await page.goto('/', { waitUntil: 'networkidle' });
      const cells = page.locator('.hero .titleblock__cell');
      await expect(cells).toHaveCount(4);
      for (const cell of await cells.all()) {
        for (const part of ['.titleblock__value', '.titleblock__note']) {
          const fits = await cell.locator(part).evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
          expect(fits, `${part} clipped`).toBe(true);
        }
      }
      // Pricing copy stays exactly as it was.
      await expect(page.locator('main')).toContainText('Custom-scoped after a brief discovery call');
    });
  });
}

test.describe('/contact', () => {
  test('hides the Fax honeypot from assistive technology and keeps it off the tab order', async ({ page }) => {
    await page.goto('/contact', { waitUntil: 'networkidle' });
    const fax = page.locator('#fax');
    await expect(fax).toHaveAttribute('aria-hidden', 'true');
    await expect(fax).toHaveAttribute('tabindex', '-1');
    await expect(page.locator('.field-trap')).toHaveAttribute('aria-hidden', 'true');

    // Not in the accessibility tree, and not on screen.
    expect(await page.locator('main').ariaSnapshot()).not.toMatch(/fax/i);
    await expect(page.getByRole('textbox', { name: 'Fax' })).toHaveCount(0);
    const box = await fax.boundingBox();
    expect(box && box.x + box.width < 0, 'honeypot is positioned off screen').toBe(true);

    // Tab forward through the whole page, then Shift+Tab back: the trap never takes focus.
    const visited = new Set<string>();
    const step = async (key: string) => {
      await page.keyboard.press(key);
      visited.add(await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName || ''));
    };
    await page.locator('body').click({ position: { x: 1, y: 1 } });
    for (let i = 0; i < 40; i += 1) await step('Tab');
    for (let i = 0; i < 40; i += 1) await step('Shift+Tab');
    expect(visited).toContain('message');
    expect(visited).not.toContain('fax');
  });

  test('says when to expect a reply, and where the studio works', async ({ page }) => {
    await page.goto('/contact');
    await expect(page.getByRole('main')).toContainText('You’ll hear back within 3 business days');
    await expect(page.getByRole('complementary')).toContainText(SERVICE_AREA);
    await expect(page.getByRole('complementary')).toContainText('Prefer email?');
  });
});

test.describe('copy and structure', () => {
  test('the service area is the same plain sentence on /, /about and /contact', async ({ page }) => {
    for (const route of ['/', '/about', '/contact']) {
      await page.goto(route);
      await expect(page.getByRole('main'), route).toContainText(SERVICE_AREA);
    }
  });

  test('/services says "Two ways to work", like the home page', async ({ page }) => {
    await page.goto('/services');
    await expect(page.getByRole('main')).toContainText('Two ways to work.');
    expect(await page.content()).not.toMatch(/Two engagement models/i);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Two ways to work' })).toBeVisible();
    // Pricing copy stays as it was on both pages.
    await expect(page.locator('main .label', { hasText: 'Custom-scoped after a brief discovery call' })).toHaveCount(2);
  });

  test('the project-length answer gives a typical range, in the page and in the FAQPage data', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.faq__item', { hasText: 'How long does a project take?' })).toContainText('Most small-business sites launch in 3 to 6 weeks.');
    const faq = (await jsonLdBlocks(page)).map((text) => JSON.parse(text)).find((block) => block['@type'] === 'FAQPage');
    expect(JSON.stringify(faq)).toContain('Most small-business sites launch in 3 to 6 weeks.');
  });

  test('/about names both people in full with their titles and adds no photo placeholder', async ({ page }) => {
    await page.goto('/about');
    const team = page.getByRole('region', { name: 'The team' });
    await expect(team.locator('dt')).toHaveText(['Zeke Mitry', 'Andrew Mitry']);
    await expect(team.locator('dd')).toHaveText([
      'Founder & Lead Engineer. Designs and builds each site and handles client inquiries.',
      'Technical Advisor. Advises on cloud architecture, security, hosting, and long-term reliability.',
    ]);
    await expect(page.locator('main img')).toHaveCount(0);
  });

  test('the footer, social tags and structured data all use the full studio name', async ({ page }) => {
    for (const route of ROUTES) {
      await page.goto(route);
      await expect(page.locator('footer .site-footer__name'), route).toHaveText('InnoCloud Web Studio');
      await expect(page.locator('footer')).toContainText('© 2026 InnoCloud Web Studio');
      await expect(page.locator('meta[property="og:site_name"]'), route).toHaveAttribute('content', 'InnoCloud Web Studio');
      await expect(page).toHaveTitle(/ — InnoCloud Web Studio$/);
    }
  });
});

test.describe('crawler files survive the build', () => {
  test('llms.txt names the studio and its people in full and states the service area', async ({ request }) => {
    const response = await request.get('/llms.txt');
    expect(response.status()).toBe(200);
    const text = await response.text();
    expect(text.startsWith('# InnoCloud Web Studio\n')).toBe(true);
    for (const expected of ['Zeke Mitry, Founder & Lead Engineer', 'Andrew Mitry, Technical Advisor', 'zeke@innocloud.com', SERVICE_AREA, 'Custom-scoped after a discovery call', 'Pittsburgh, PA']) {
      expect(text, expected).toContain(expected);
    }
    expect(text).not.toMatch(PHONE);
    expect(text).not.toMatch(STREET);
  });

  test('sitemap.xml lists every page, with no stray duplicates', async ({ request }) => {
    const response = await request.get('/sitemap.xml');
    expect(response.status()).toBe(200);
    const locs = [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    expect(locs.sort()).toEqual(
      ['/', '/about', '/contact', '/privacy', '/services', '/work'].map((route) => `https://innocloud.com${route}`).sort(),
    );
  });

  test('robots.txt allows crawling and points at the sitemap', async ({ request }) => {
    const text = await (await request.get('/robots.txt')).text();
    expect(text).toContain('Allow: /');
    expect(text).toContain('Sitemap: https://innocloud.com/sitemap.xml');
  });

  test('the IndexNow key file is still served, and holds exactly its own name', async ({ request }) => {
    const file = fs.readdirSync(path.join(process.cwd(), 'public')).find((name) => /^[a-f0-9]{32}\.txt$/.test(name));
    expect(file, 'one key file in public/').toBeDefined();
    const response = await request.get(`/${file}`);
    expect(response.status()).toBe(200);
    expect((await response.text()).trim()).toBe(file!.replace(/\.txt$/, ''));
  });
});
