import AxeBuilder from '@axe-core/playwright';
import { expect, slowAnimations, stubAnalytics, test, type Page } from './fixtures';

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

/** Frames for a scroll to be read, and for what it changed to be styled. */
const frames = (page: Page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));

/** Puts the top of the specimen `top` pixels down the window. */
async function sheetAt(page: Page, top: number) {
  await page.evaluate((top) => scrollTo({ top: document.querySelector('.specimen')!.getBoundingClientRect().top + scrollY - top, behavior: 'instant' }), top);
  await frames(page);
}

/** Every change of beat as the specimen travels up the window, with how much of it was on screen then. */
function walk(page: Page, direction: 'down' | 'up') {
  return page.evaluate(async (direction) => {
    const el = document.querySelector<HTMLElement>('[data-scene="drafting-table"]')!;
    const sheet = el.querySelector('.specimen')!;
    const header = document.querySelector('.site-header')!.getBoundingClientRect().height;
    const frame = () => new Promise(requestAnimationFrame);
    const tops: number[] = [];
    for (let top = innerHeight; top > -sheet.getBoundingClientRect().height / 2; top -= 8) tops.push(top);
    if (direction === 'up') tops.reverse();
    const changes: { beat: string; shown: number }[] = [];
    for (const top of tops) {
      scrollTo({ top: sheet.getBoundingClientRect().top + scrollY - top, behavior: 'instant' });
      await frame();
      await frame();
      await frame();
      const beat = el.dataset.beat!;
      if (beat === changes.at(-1)?.beat) continue;
      const box = sheet.getBoundingClientRect();
      changes.push({ beat, shown: (Math.min(innerHeight, box.bottom) - Math.max(header, box.top)) / box.height });
    }
    return changes;
  }, direction);
}

test.describe('scrolling the drafting table on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });

  const zeke = (page: Page) => track(page).locator('.cursor--zeke');

  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(track(page)).toHaveAttribute('data-mode', 'switch');
  });

  test('walks the four beats down and back, each with the sheet on screen', async ({ page }) => {
    const down = await walk(page, 'down');
    expect(down.map((c) => c.beat)).toEqual(['1', '2', '3', '4']);
    for (const change of down.slice(1)) expect(change.shown, `beat ${change.beat}`).toBeGreaterThanOrEqual(0.95);
    expect((await walk(page, 'up')).map((c) => c.beat)).toEqual(['4', '3', '2', '1']);
  });

  test('glides the cursors to the new beat and clicks, moving nothing else', async ({ page }) => {
    const layout = async () => ({
      height: await specimen(page).evaluate((el) => el.getBoundingClientRect().height),
      after: await page.locator('#faq').evaluate((el) => el.getBoundingClientRect().top + scrollY),
    });
    await sheetAt(page, 360);
    await expect(track(page)).toHaveAttribute('data-beat', '1');
    const before = await layout();
    const places = new Set([await zeke(page).evaluate((el) => getComputedStyle(el).transform)]);
    const rate = await slowAnimations(page);
    for (const [top, beat] of [[215, '2'], [120, '3'], [40, '4']] as const) {
      await rate(0.05);
      await sheetAt(page, top);
      await expect(track(page)).toHaveAttribute('data-beat', beat);
      expect(await zeke(page).evaluate((el) => el.getAnimations().map((a) => (a as CSSTransition).transitionProperty))).toContain('transform');
      await expect(track(page)).toHaveAttribute('data-landed', beat);
      expect(await zeke(page).locator('svg').evaluate((el) => getComputedStyle(el).animationName)).toBe('press');
      await rate(1);
      await page.waitForTimeout(1300);
      places.add(await zeke(page).evaluate((el) => getComputedStyle(el).transform));
      expect(await collisions(page), `beat ${beat}`).toEqual([]);
      expect(await layout()).toEqual(before);
      expect(await overflow(page)).toBe(0);
    }
    expect(places.size).toBe(4);
  });

  // With the sheet 150px down, the four steps under it are on screen too, so pressing one scrolls nothing.
  test('keeps a tapped beat until the scroll reaches another', async ({ page }) => {
    await sheetAt(page, 150);
    await expect(track(page)).toHaveAttribute('data-beat', '3');
    await beatButton(page, BEATS[0]!).tap();
    await expect(track(page)).toHaveAttribute('data-beat', '1');
    await sheetAt(page, 120);
    await expect(track(page)).toHaveAttribute('data-beat', '1');
    await sheetAt(page, 215);
    await expect(track(page)).toHaveAttribute('data-beat', '2');
  });

  test('leaves a keyboard choice alone while the step has focus', async ({ page }) => {
    await sheetAt(page, 150);
    await beatButton(page, BEATS[1]!).focus();
    await page.keyboard.press('End');
    await expect(track(page)).toHaveAttribute('data-beat', '4');
    await sheetAt(page, 215);
    await expect(track(page)).toHaveAttribute('data-beat', '4');
  });

  test('does not follow the scroll under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await frames(page);
    expect((await walk(page, 'down')).map((c) => c.beat)).toEqual(['1']);
  });
});

test('a short laptop window, where the sheet barely fits, leaves the beats to the buttons', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 600 });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(track(page)).toHaveAttribute('data-mode', 'switch');
  expect((await walk(page, 'down')).map((c) => c.beat)).toEqual(['1']);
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

/** What a cursor or its name tag touches that it should not, at the beat now showing. */
function collisions(page: Page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('.specimen__canvas')!.getBoundingClientRect();
    const shown = (el: Element) => {
      for (let node: Element | null = el; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        // The plate is wiped in by clip-path, so before beat 2 none of it is drawn.
        if (style.visibility === 'hidden' || Number(style.opacity) < 0.05 || /inset\([^)]*100%/.test(style.clipPath)) return false;
      }
      return true;
    };
    const hits = (a: DOMRect, b: DOMRect) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;

    // Every run of visible text on the sheet, plus the specimen's button and score dials.
    const taken: [string, DOMRect][] = [];
    const walker = document.createTreeWalker(document.querySelector('.specimen__canvas')!, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement!;
      if (!node.textContent!.trim() || parent.closest('.cursor') || !shown(parent)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) taken.push([node.textContent!.trim(), rect]);
    }
    for (const el of document.querySelectorAll('.type__cta, .dial__face')) {
      if (shown(el)) taken.push([el.className, el.getBoundingClientRect()]);
    }

    const problems: string[] = [];
    const parts: [string, DOMRect][] = [];
    for (const cursor of document.querySelectorAll('.cursor')) {
      if (!shown(cursor)) continue;
      const name = cursor.textContent!;
      for (const selector of ['svg', '.cursor__tag']) {
        const box = cursor.querySelector(selector)!.getBoundingClientRect();
        parts.push([name, box]);
        if (box.left < canvas.left || box.top < canvas.top || box.right > canvas.right || box.bottom > canvas.bottom) {
          problems.push(`${name} ${selector} leaves the sheet`);
        }
        for (const [what, rect] of taken) if (hits(box, rect)) problems.push(`${name} ${selector} covers ${what}`);
      }
    }
    for (const [a, boxA] of parts) for (const [b, boxB] of parts) if (a < b && hits(boxA, boxB)) problems.push(`${a} overlaps ${b}`);
    return problems;
  });
}

for (const [width, height] of [[1440, 900], [1280, 800], [1024, 640], [768, 1024], [640, 900], [430, 932], [375, 812], [320, 700]] as const) {
  test(`the cursors settle clear of text, button and dials at every beat, ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/#process', { waitUntil: 'networkidle' });
    await expect(beatButton(page, BEATS[0]!)).toBeEnabled();
    const found: string[] = [];
    for (const [i, name] of BEATS.entries()) {
      await beatButton(page, name).click();
      await expect(track(page)).toHaveAttribute('data-beat', String(i + 1));
      // Past the scroll to the beat, the glide and the click.
      await page.waitForTimeout(1300);
      found.push(...(await collisions(page)).map((problem) => `beat ${i + 1}: ${problem}`));
    }
    expect(found).toEqual([]);
  });
}

test.describe('the studio cursors', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  const animation = (page: Page) => track(page).locator('.cursor--zeke svg').evaluate((el) => getComputedStyle(el).animationName);

  const places = (page: Page) =>
    track(page).locator('.cursor').evaluateAll((all) => all.map((el) => getComputedStyle(el).transform));

  test('read Zeke and Andrew, and click on a new beat but not on arrival', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(track(page).locator('.cursor__tag')).toHaveText(['Zeke', 'Andrew']);
    await expect(track(page)).toHaveAttribute('data-mode', 'scrub');
    await expect(track(page)).not.toHaveAttribute('data-landed');
    await scrollToProgress(page, 0.62);
    await expect(track(page)).toHaveAttribute('data-landed', '3');
    expect(await animation(page)).toBe('press');
  });

  test('rest on the same target wherever the scroll stops within a beat', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(track(page)).toHaveAttribute('data-mode', 'scrub');
    const found: string[] = [];
    for (const [beat, stops] of [['1', [0.14, 0.24]], ['2', [0.29, 0.49]], ['3', [0.54, 0.74]], ['4', [0.79, 1]]] as const) {
      const seen: string[][] = [];
      for (const p of stops) {
        await scrollToProgress(page, p);
        await expect(track(page)).toHaveAttribute('data-beat', beat);
        await page.waitForTimeout(1100);
        seen.push(await places(page));
        found.push(...(await collisions(page)).map((problem) => `${p}: ${problem}`));
      }
      expect(seen[1], `beat ${beat}`).toEqual(seen[0]);
    }
    expect(found).toEqual([]);
  });

  test('do not click or glide under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/#process', { waitUntil: 'networkidle' });
    await beatButton(page, BEATS[2]!).click();
    await expect(track(page)).toHaveAttribute('data-beat', '3');
    expect(await animation(page)).toBe('none');
    expect(await track(page).locator('.cursor--zeke').evaluate((el) => getComputedStyle(el).transitionDuration)).toMatch(/^0s(, 0s)*$/);
  });
});
