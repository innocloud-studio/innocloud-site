import AxeBuilder from '@axe-core/playwright';
import { expect, stubAnalytics, test, type Page } from './fixtures';

const EMAIL = 'zeke@innocloud.com';
const ROUTES = ['/', '/work', '/services', '/about', '/contact', '/privacy'];

const track = (page: Page) => page.locator('[data-scene="drafting-table"]');
const stage = (page: Page) => page.locator('[data-scene-stage]');
const specimen = (page: Page) => track(page).locator('.specimen');
const beatButton = (page: Page, name: RegExp) => track(page).getByRole('button', { name });
const position = (page: Page) => stage(page).evaluate((el) => getComputedStyle(el).position);
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const BEATS = [/Blueprint/, /Type/, /QA Gate/, /Launch/];

/** Puts the drafting table at progress p of its pinned track. */
async function scrollToProgress(page: Page, p: number) {
  await page.evaluate((p) => {
    const el = document.querySelector<HTMLElement>('[data-scene="drafting-table"]')!;
    const pinned = el.querySelector<HTMLElement>('[data-scene-stage]')!;
    const top = el.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(pinned).top);
    scrollTo({ top: top + p * (el.offsetHeight - pinned.offsetHeight), behavior: 'instant' });
  }, p);
}

function watch(page: Page) {
  const problems: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(m.text());
  });
  page.on('pageerror', (e) => problems.push(e.message));
  return problems;
}

test.describe('drafting table on a desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
  });

  test('pins, scrubs through four beats and reverses', async ({ page }) => {
    expect(await position(page)).toBe('sticky');
    const zeke = track(page).locator('.cursor--zeke');
    const seen: string[] = [];
    for (const [p, beat] of [[0.12, '1'], [0.37, '2'], [0.62, '3'], [0.92, '4']] as const) {
      await scrollToProgress(page, p);
      await expect(track(page)).toHaveAttribute('data-beat', beat);
      await page.waitForTimeout(400);
      seen.push(await zeke.evaluate((el) => getComputedStyle(el).transform));
      await expect(specimen(page)).toBeInViewport({ ratio: 0.98 });
    }
    expect(new Set(seen).size).toBe(4);
    await expect(track(page).locator('.specimen__address--live')).toBeVisible();

    await scrollToProgress(page, 0.12);
    await expect(track(page)).toHaveAttribute('data-beat', '1');
    await expect(track(page).locator('.specimen__address--live')).toBeHidden();
  });

  test('shows the finished plate and the gate drawer at their beats', async ({ page }) => {
    const plateClip = () => track(page).locator('.plate').evaluate((el) => getComputedStyle(el).clipPath);
    await scrollToProgress(page, 0.12);
    await expect.poll(plateClip).toContain('100%');
    await scrollToProgress(page, 0.49);
    await expect.poll(plateClip).toMatch(/inset\(0(px|%)?( 0(px|%)?)*\)/);
    await scrollToProgress(page, 0.745);
    await expect.poll(() => track(page).locator('.panel--gate').evaluate((el) => Number(getComputedStyle(el).opacity))).toBe(1);
  });

  test('step buttons scroll to their beat', async ({ page }) => {
    await scrollToProgress(page, 0);
    for (const i of [2, 0, 3, 1]) {
      await beatButton(page, BEATS[i]!).click();
      await expect(track(page)).toHaveAttribute('data-beat', String(i + 1));
      await expect(beatButton(page, BEATS[i]!)).toHaveAttribute('aria-current', 'step');
      await expect(specimen(page)).toBeInViewport({ ratio: 0.98 });
    }
  });

  test('arrow keys, Home, End and Enter walk the beats', async ({ page }) => {
    await scrollToProgress(page, 0);
    // The script starts the table after first paint; focus() on a still-disabled button does nothing.
    await expect(beatButton(page, BEATS[0]!)).toBeEnabled();
    await beatButton(page, BEATS[0]!).focus();
    for (const [key, index] of [['ArrowDown', 1], ['ArrowRight', 2], ['ArrowUp', 1], ['End', 3], ['ArrowDown', 3], ['Home', 0]] as const) {
      await page.keyboard.press(key);
      await expect(beatButton(page, BEATS[index]!)).toBeFocused();
      await expect(track(page)).toHaveAttribute('data-beat', String(index + 1));
    }
    await beatButton(page, BEATS[2]!).focus();
    await page.keyboard.press('Enter');
    await expect(track(page)).toHaveAttribute('data-beat', '3');
  });

  test('the header hairline tracks the scroll position', async ({ page }) => {
    const scale = () =>
      page.locator('.site-header__progress').evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).a);
    await expect.poll(scale).toBeLessThan(0.01);
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await expect.poll(scale).toBeGreaterThan(0.99);
    await expect(page.locator('.site-header')).toBeInViewport();
  });

  test('has no axe violations in any beat, light or dark', async ({ page }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      for (const p of [0.24, 0.49, 0.745, 1]) {
        await scrollToProgress(page, p);
        await page.waitForTimeout(900);
        const { violations } = await new AxeBuilder({ page }).include('#process').analyze();
        expect(violations.map((v) => `${colorScheme} ${p} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
      }
    }
  });
});

test.describe('drafting table on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });

  test('switches beats in place with no pin, no shift and no overflow', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    expect(await position(page)).not.toBe('sticky');
    await expect(track(page).locator('[data-scene-motion]')).toBeHidden();
    await track(page).scrollIntoViewIfNeeded();
    const frame = async () => ({
      height: await specimen(page).evaluate((el) => el.getBoundingClientRect().height),
      after: await page.locator('#faq').evaluate((el) => el.getBoundingClientRect().top + scrollY),
    });
    const first = await frame();
    for (const i of [1, 2, 3, 0]) {
      await beatButton(page, BEATS[i]!).tap();
      await expect(track(page)).toHaveAttribute('data-beat', String(i + 1));
      await expect(track(page).locator(`#beat-${i + 1}`)).toBeVisible();
      await expect(track(page).locator('.beat__note:visible')).toHaveCount(1);
      expect(await frame()).toEqual(first);
      expect(await overflow(page)).toBe(0);
    }
    const box = await beatButton(page, BEATS[0]!).boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
  });
});

test.describe('with reduced motion', () => {
  test.use({ viewport: { width: 1280, height: 800 }, contextOptions: { reducedMotion: 'reduce' } });

  test('has no pin and no scrubbing, and switches instantly', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    expect(await position(page)).not.toBe('sticky');
    await expect(track(page).locator('[data-scene-motion]')).toBeHidden();
    await page.evaluate(() => {
      const w = window as unknown as { writes: number };
      w.writes = 0;
      new MutationObserver((m) => (w.writes += m.length)).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['style'] });
    });
    for (let i = 0; i < 20; i += 1) await page.mouse.wheel(0, 300);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => (window as unknown as { writes: number }).writes)).toBe(0);
    await expect(page.locator('.site-header__progress')).toBeHidden();

    await beatButton(page, BEATS[2]!).click();
    await expect(track(page)).toHaveAttribute('data-beat', '3');
    const moving = await specimen(page).evaluate((el) =>
      [el, ...el.querySelectorAll('*')].filter((n) => getComputedStyle(n).transitionDuration.split(',').some((d) => parseFloat(d) > 0)).length,
    );
    expect(moving).toBe(0);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });

  test('shows the finished specimen, all four steps and both request paths, with no dead controls', async ({ page }) => {
    await page.goto('/');
    expect(await position(page)).not.toBe('sticky');
    await expect(track(page).locator('.specimen__address--live')).toBeVisible();
    await expect(track(page).locator('.beat__note:visible')).toHaveCount(4);
    for (const name of BEATS) await expect(track(page).getByRole('heading', { name })).toBeVisible();
    await expect(page.locator('#path-plugin')).toBeVisible();
    await expect(page.locator('#path-edge')).toBeVisible();
    await expect(page.getByRole('tablist')).toBeHidden();
    await expect(page.locator('.copy').first()).toBeHidden();
  });
});

test.describe('request path comparator', () => {
  for (const [width, height] of [[375, 812], [1280, 800]] as const) {
    test(`toggles by click and keyboard without shifting at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/', { waitUntil: 'networkidle' });
      const plugin = page.getByRole('tab', { name: 'Typical Plugin Site' });
      const edge = page.getByRole('tab', { name: 'InnoCloud Edge Build' });
      const panels = page.locator('.paths__panels');
      await expect(edge).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator('#path-plugin')).toBeHidden();
      await panels.scrollIntoViewIfNeeded();
      const before = await panels.boundingBox();

      await plugin.click();
      await expect(plugin).toHaveAttribute('aria-selected', 'true');
      await expect(edge).toHaveAttribute('aria-selected', 'false');
      await expect(page.locator('#path-plugin')).toBeVisible();
      await expect(page.locator('#path-edge')).toBeHidden();
      expect((await panels.boundingBox())!.height).toBe(before!.height);

      await plugin.press('ArrowRight');
      await expect(edge).toBeFocused();
      await expect(edge).toHaveAttribute('aria-selected', 'true');
      await edge.press('Home');
      await expect(plugin).toBeFocused();
      expect(await overflow(page)).toBe(0);
    });
  }
});

test.describe('copy email', () => {
  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  });

  for (const [route, count] of [['/', 1], ['/contact', 2]] as const) {
    test(`copies, confirms and resets on ${route}`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'networkidle' });
      const buttons = page.getByRole('button', { name: `Copy ${EMAIL}` });
      await expect(buttons).toHaveCount(count);
      for (const button of await buttons.all()) {
        await page.evaluate(() => navigator.clipboard.writeText(''));
        await button.click();
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(EMAIL);
        await expect(button).toHaveAttribute('data-copied', '');
        await expect(page.locator('[data-copy-status]')).toHaveText(`Copied ${EMAIL}`);
        await expect(button).not.toHaveAttribute('data-copied', '', { timeout: 4000 });
        await expect(page.locator('[data-copy-status]')).toHaveText('');
      }
    });
  }
});

test('every route stays quiet while scrolled and clicked through', async ({ page }) => {
  const problems = watch(page);
  for (const [width, height] of [[375, 812], [1280, 800]] as const) {
    await page.setViewportSize({ width, height });
    for (const route of ROUTES) {
      await page.goto(route, { waitUntil: 'networkidle' });
      for (let i = 0; i < 14; i += 1) await page.mouse.wheel(0, height);
      for (const summary of await page.locator('summary').all()) await summary.click();
      for (const tab of await page.getByRole('tab').all()) await tab.click();
      expect(await overflow(page), `${route} at ${width}`).toBe(0);
    }
  }
  expect(problems).toEqual([]);
});

for (const width of [375, 320]) {
  test(`on a ${width}px phone the specimen button stays clear of the photo plate`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 });
    await page.goto('/#process');
    // One read for both, so a scroll in progress cannot move one between measurements.
    const gap = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      return box('.page__plate').top - box('.type__cta').bottom;
    });
    expect(gap).toBeGreaterThanOrEqual(4);
  });
}

test('unpinned on a short window, the whole sheet fits below the header', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1366, height: 657 }, reducedMotion: 'reduce' });
  await stubAnalytics(context);
  const page = await context.newPage();
  await page.goto('/#process');
  const sheet = await page.locator('.specimen').boundingBox();
  const header = await page.locator('.site-header').boundingBox();
  expect(sheet!.height).toBeLessThanOrEqual(657 - header!.height - 16);
  await context.close();
});

for (const width of [320, 375, 1280]) {
  test(`the specimen plate is set in type and stays inside its frame at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/#process');
    const plate = page.locator('.plate');
    await expect(plate.locator('.plate__glyph')).toContainText('Aa');
    await expect(plate.locator('.plate__caption')).toContainText('Libre Caslon');
    const fit = await plate.evaluate((el) => {
      const frame = el.getBoundingClientRect();
      const inside = (selector: string) => {
        const box = el.querySelector(selector)!.getBoundingClientRect();
        return box.top >= frame.top && box.bottom <= frame.bottom && box.left >= frame.left && box.right <= frame.right;
      };
      // Each guide sits on the metric it names, so they stack cap, x-height, baseline from the top.
      const tops = ['cap', 'x', 'base'].map((name) => el.querySelector(`.guide--${name}`)!.getBoundingClientRect().top);
      return { glyph: inside('.plate__glyph'), caption: inside('.plate__caption'), ordered: tops[0]! < tops[1]! && tops[1]! < tops[2]! };
    });
    expect(fit).toEqual({ glyph: true, caption: true, ordered: true });
  });
}
