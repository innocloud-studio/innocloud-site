import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from './fixtures';

/*
 * The pinned drafting table and the menu sheet on phones and tablets. playwright.config.ts runs this
 * file in Chromium and in WebKit, so nothing here may lean on the Chromium-only devtools protocol.
 */

const NAMES = ['Blueprint & Grid', 'Type, Tokens & Plate', 'The Edge QA Gate', 'Cloudflare Edge Launch'];

const track = (page: Page) => page.locator('[data-scene="drafting-table"]');
const stage = (page: Page) => page.locator('[data-scene-stage]');
const step = (page: Page, n: number) => track(page).locator('[data-beat-button]').nth(n - 1);
const position = (page: Page) => stage(page).evaluate((el) => getComputedStyle(el).position);
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const frames = (page: Page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));

/** Puts the pinned track at the middle of a beat's share of the scroll. */
async function scrollToBeat(page: Page, beat: number) {
  await page.evaluate((p) => {
    const el = document.querySelector<HTMLElement>('[data-scene="drafting-table"]')!;
    const pinned = el.querySelector<HTMLElement>('[data-scene-stage]')!;
    const top = el.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(pinned).top);
    scrollTo({ top: top + p * (el.offsetHeight - pinned.offsetHeight), behavior: 'instant' });
  }, (beat - 0.5) / 4);
  await frames(page);
}

/** Everything wrong with what the pinned stage shows now: parts off screen, clipped or on top of each other. */
function faults(page: Page) {
  return page.evaluate(() => {
    const problems: string[] = [];
    const header = document.querySelector('.site-header')!.getBoundingClientRect().bottom;
    const floor = window.innerHeight;
    const right = document.documentElement.clientWidth;
    const el = document.querySelector('[data-scene="drafting-table"]')!;
    const one = (selector: string) => el.querySelector<HTMLElement>(selector)!;
    const inside = (name: string, box: DOMRect) => {
      if (box.top < header - 1 || box.bottom > floor + 0.5 || box.left < -0.5 || box.right > right + 0.5) {
        problems.push(`${name} off screen: ${Math.round(box.top)}..${Math.round(box.bottom)} of ${Math.round(header)}..${floor}`);
      }
    };
    const sheet = one('.specimen').getBoundingClientRect();
    const tabs = [...el.querySelectorAll('[data-beat-button]')].map((b) => b.getBoundingClientRect());
    const note = one('.beat__note[data-active]');
    const noteBox = note.getBoundingClientRect();
    inside('sheet', sheet);
    tabs.forEach((box, i) => inside(`step ${i + 1}`, box));
    inside('note', noteBox);
    inside('heading', one('.beat__note[data-active] .beat__heading').getBoundingClientRect());
    if (sheet.bottom > Math.min(...tabs.map((b) => b.top)) + 0.5) problems.push('sheet runs into the steps');
    if (Math.max(...tabs.map((b) => b.bottom)) > noteBox.top + 0.5) problems.push('steps run into the note');
    if (tabs.some((b) => b.height < 43.5 || b.width < 43.5)) problems.push('a step is under 44px');
    if (note.scrollHeight > note.clientHeight + 1) problems.push('note is clipped');
    // The sheet's own parts stay inside the sheet: nothing spills from a canvas drawn too small.
    for (const part of ['.specimen__chrome', '.specimen__canvas', '.specimen__status']) {
      const box = one(part).getBoundingClientRect();
      if (box.top < sheet.top - 1 || box.bottom > sheet.bottom + 1) problems.push(`${part} spills out of the sheet`);
    }
    if (sheet.width < 250) problems.push(`sheet only ${Math.round(sheet.width)}px wide`);
    // Every word drawn on the sheet is whole: none is cut off by the box that clips it.
    const shown = (node: Element | null) => {
      for (; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.visibility === 'hidden' || Number(style.opacity) < 0.05 || /inset\([^)]*100%/.test(style.clipPath)) return false;
      }
      return true;
    };
    const walker = document.createTreeWalker(one('.specimen'), NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement!;
      const text = node.textContent!.trim();
      // The plate's glyph is held to its frame by studio.spec.ts; its line box is taller than its ink.
      if (!text || parent.closest('.cursor, .plate__art') || !shown(parent)) continue;
      let clip: Element = parent;
      while (!clip.classList.contains('specimen') && getComputedStyle(clip).overflow === 'visible') clip = clip.parentElement!;
      const bounds = clip.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const box of range.getClientRects()) {
        if (box.left < bounds.left - 1 || box.right > bounds.right + 1 || box.top < bounds.top - 2 || box.bottom > bounds.bottom + 2) {
          problems.push(`"${text}" is cut off`);
        }
      }
    }
    return problems;
  });
}

const shownNote = (page: Page) =>
  track(page)
    .locator('.beat__note:visible')
    .evaluateAll((all) => all.map((el) => el.querySelector<HTMLElement>('.beat__heading')!.innerText.replace(/\s+/g, ' ').trim()));

/** Every change of beat as the page scrolls past the table, and whether the stage was holding then. */
function walk(page: Page, direction: 'down' | 'up') {
  return page.evaluate(async (direction) => {
    const el = document.querySelector<HTMLElement>('[data-scene="drafting-table"]')!;
    const pinned = el.querySelector<HTMLElement>('[data-scene-stage]')!;
    const header = document.querySelector('.site-header')!.getBoundingClientRect().height;
    const frame = () => new Promise(requestAnimationFrame);
    const start = el.getBoundingClientRect().top + scrollY;
    const stops: number[] = [];
    for (let y = start - innerHeight; y < start + el.offsetHeight; y += 24) stops.push(y);
    if (direction === 'up') stops.reverse();
    const changes: { beat: string; held: boolean }[] = [];
    for (const y of stops) {
      scrollTo({ top: y, behavior: 'instant' });
      await frame();
      await frame();
      await frame();
      const beat = el.dataset.beat!;
      if (beat === changes.at(-1)?.beat) continue;
      changes.push({ beat, held: Math.abs(pinned.getBoundingClientRect().top - header) <= 1.5 });
    }
    return changes;
  }, direction);
}

async function open(page: Page) {
  await page.goto('/', { waitUntil: 'networkidle' });
  // The script starts the table after first paint.
  await expect(track(page)).toHaveAttribute('data-mode', 'switch');
}

for (const [width, height] of [[375, 667], [390, 844], [390, 664], [375, 624], [360, 640], [768, 1024]] as const) {
  test.describe(`the pinned drafting table at ${width}x${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: true });

    test('holds through four beats with the sheet, the step and its words all on screen', async ({ page }) => {
      await open(page);
      expect(await position(page)).toBe('sticky');
      const sizes = new Set<string>();
      for (const beat of [1, 2, 3, 4]) {
        await scrollToBeat(page, beat);
        await expect(track(page)).toHaveAttribute('data-beat', String(beat));
        await page.waitForTimeout(700);
        expect(await faults(page), `beat ${beat}`).toEqual([]);
        expect(await shownNote(page)).toEqual([`0${beat} ${NAMES[beat - 1]}`]);
        sizes.add(await track(page).locator('.specimen').evaluate((el) => `${el.clientWidth}x${el.clientHeight}`));
        expect(await overflow(page)).toBe(0);
      }
      expect(sizes.size).toBe(1);
    });
  });
}

test.describe('scrolling the pinned table', () => {
  test.use({ viewport: { width: 390, height: 664 }, hasTouch: true });

  test.beforeEach(async ({ page }) => {
    await open(page);
  });

  test('steps 1 to 4 and back while the stage holds, then lets go', async ({ page }) => {
    const down = await walk(page, 'down');
    expect(down.map((c) => c.beat)).toEqual(['1', '2', '3', '4']);
    expect(down.slice(1).map((c) => c.held)).toEqual([true, true, true]);
    const up = await walk(page, 'up');
    expect(up.map((c) => c.beat)).toEqual(['4', '3', '2', '1']);
    expect(up.slice(1).map((c) => c.held)).toEqual([true, true, true]);

    // Past the track the stage travels up with the page, and the next section follows it in.
    await page.evaluate(() => {
      const el = document.querySelector('[data-scene="drafting-table"]')!;
      scrollTo({ top: el.getBoundingClientRect().bottom + scrollY - innerHeight / 2, behavior: 'instant' });
    });
    await frames(page);
    expect((await stage(page).boundingBox())!.y).toBeLessThan(0);
  });

  test('gives each beat a deliberate stretch without trapping the page', async ({ page }) => {
    const travel = await track(page).evaluate((el: HTMLElement) => el.offsetHeight - el.querySelector<HTMLElement>('[data-scene-stage]')!.offsetHeight);
    expect(travel / 4).toBeGreaterThanOrEqual(150);
    expect(await track(page).evaluate((el: HTMLElement) => el.offsetHeight / innerHeight)).toBeLessThanOrEqual(2);
  });

  test('a tapped step shows its beat with the stage still held', async ({ page }) => {
    await scrollToBeat(page, 1);
    const layout = () =>
      page.evaluate(() => ({
        sheet: document.querySelector('.specimen')!.getBoundingClientRect().height,
        after: document.querySelector('#faq')!.getBoundingClientRect().top + scrollY,
      }));
    const first = await layout();
    for (const beat of [3, 1, 4, 2]) {
      await step(page, beat).tap();
      await expect(track(page)).toHaveAttribute('data-beat', String(beat));
      expect(await layout()).toEqual(first);
      await expect(step(page, beat)).toHaveAttribute('aria-current', 'step');
      const header = (await page.locator('.site-header').boundingBox())!;
      expect(Math.abs((await stage(page).boundingBox())!.y - header.height)).toBeLessThanOrEqual(1.5);
      // The scroll moved with the tap, so a small nudge does not undo it.
      await page.evaluate(() => scrollBy({ top: 12, behavior: 'instant' }));
      await frames(page);
      await expect(track(page)).toHaveAttribute('data-beat', String(beat));
    }
  });

  test('a step tapped before the stage has caught scrolls in to it', async ({ page }) => {
    await page.evaluate(() => {
      const tabs = document.querySelector('[data-beat-button]')!;
      scrollTo({ top: tabs.getBoundingClientRect().top + scrollY - innerHeight + 80, behavior: 'instant' });
    });
    await step(page, 2).tap();
    await expect(track(page)).toHaveAttribute('data-beat', '2');
    await expect.poll(async () => faults(page)).toEqual([]);
  });

  test('arrow keys move the scroll with the step', async ({ page }) => {
    await scrollToBeat(page, 1);
    await step(page, 1).focus();
    await page.keyboard.press('End');
    await expect(step(page, 4)).toBeFocused();
    await expect(track(page)).toHaveAttribute('data-beat', '4');
    await page.keyboard.press('ArrowLeft');
    await expect(step(page, 3)).toBeFocused();
    await expect(track(page)).toHaveAttribute('data-beat', '3');
    await expect.poll(async () => faults(page)).toEqual([]);
  });

  test('has no axe violations while pinned', async ({ page }) => {
    // Eight analyses, each after the beat has drawn: slow in WebKit when the machine is busy.
    test.slow();
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      for (const beat of [1, 2, 3, 4]) {
        await scrollToBeat(page, beat);
        await page.waitForTimeout(900);
        const { violations } = await new AxeBuilder({ page }).include('#process').analyze();
        expect(violations.map((v) => `${colorScheme} beat ${beat} ${v.id}`)).toEqual([]);
      }
    }
  });
});

test.describe('where the table does not pin', () => {
  /** The stage sits in the page, nothing follows the scroll, and the four steps work by tap. */
  async function staticWithTapSteps(page: Page) {
    await open(page);
    expect(await position(page)).not.toBe('sticky');
    expect((await walk(page, 'down')).map((c) => c.beat)).toEqual(['1']);
    for (const beat of [3, 2, 4, 1]) {
      await step(page, beat).tap();
      await expect(track(page)).toHaveAttribute('data-beat', String(beat));
      expect(await shownNote(page)).toEqual([`0${beat} ${NAMES[beat - 1]}`]);
    }
    expect(await overflow(page)).toBe(0);
  }

  for (const [width, height] of [[375, 553], [667, 375], [900, 650], [320, 700]] as const) {
    test.describe(`${width}x${height}`, () => {
      test.use({ viewport: { width, height }, hasTouch: true });

      test('too short or narrow to hold the stage: static, with tap steps', async ({ page }) => {
        await staticWithTapSteps(page);
      });
    });
  }

  test.describe('with reduced motion', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, contextOptions: { reducedMotion: 'reduce' } });

    test('static, with tap steps', async ({ page }) => {
      await staticWithTapSteps(page);
    });
  });

  // A phone browser's toolbar slides away as the page scrolls, and the window grows under the reader.
  test.describe('a phone that loads just too short, then loses its toolbar', () => {
    test.use({ viewport: { width: 375, height: 553 }, hasTouch: true });

    test('stays unpinned, so nothing moves mid-read', async ({ page }) => {
      await open(page);
      await step(page, 3).tap();
      await expect(track(page)).toHaveAttribute('data-beat', '3');
      await page.waitForTimeout(600);
      const place = () =>
        page.evaluate(() => {
          const el = document.querySelector<HTMLElement>('[data-scene="drafting-table"]')!;
          return { scrolled: scrollY, table: el.offsetHeight };
        });
      const before = await place();
      await page.setViewportSize({ width: 375, height: 640 });
      await frames(page);
      expect(await position(page)).not.toBe('sticky');
      expect(await place()).toEqual(before);
      await expect(track(page)).toHaveAttribute('data-beat', '3');
      // A new width is a new window, measured afresh.
      await page.setViewportSize({ width: 390, height: 844 });
      await expect.poll(() => position(page)).toBe('sticky');
    });
  });

  test.describe('a window that changes height', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

    test('lets the pin go and takes it back', async ({ page }) => {
      await open(page);
      expect(await position(page)).toBe('sticky');
      await page.setViewportSize({ width: 390, height: 540 });
      await expect.poll(() => position(page)).not.toBe('sticky');
      await frames(page);
      await step(page, 3).tap();
      await expect(track(page)).toHaveAttribute('data-beat', '3');
      await page.setViewportSize({ width: 390, height: 844 });
      await expect.poll(() => position(page)).toBe('sticky');
      await scrollToBeat(page, 4);
      await expect(track(page)).toHaveAttribute('data-beat', '4');
    });
  });
});

/* ---------- the menu sheet ---------- */

const toggle = (page: Page) => page.locator('.menu-button');
const sheet = (page: Page) => page.locator('#site-menu');
const panel = (page: Page) => page.locator('.site-nav__list');
const root = (page: Page) => page.locator('html');

/** Presses something, then reads the panel on every frame until it has been still for a while. */
function record(page: Page, press: 'toggle' | 'escape') {
  return page.evaluate(async (press) => {
    const list = document.querySelector<HTMLElement>('.site-nav__list')!;
    const nav = document.querySelector<HTMLElement>('#site-menu')!;
    const read = () => ({
      opacity: Number(getComputedStyle(list).opacity),
      y: new DOMMatrix(getComputedStyle(list).transform).m42,
      visible: getComputedStyle(nav).visibility === 'visible',
    });
    const seen = [read()];
    if (press === 'toggle') document.querySelector<HTMLButtonElement>('.menu-button')!.click();
    else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const start = performance.now();
    while (performance.now() - start < 900) {
      await new Promise(requestAnimationFrame);
      seen.push(read());
    }
    return seen;
  }, press);
}

const distinct = (values: number[]) => new Set(values.map((v) => v.toFixed(2))).size;

const place = async (page: Page) => {
  const { x, y, width, height } = (await toggle(page).boundingBox())!;
  return [x, y, width, height];
};

/** Within half a pixel: the button springs back from its press a fraction of a pixel at a time. */
const unmoved = async (page: Page, from: number[]) => {
  for (const [i, value] of (await place(page)).entries()) expect(Math.abs(value - from[i]!)).toBeLessThan(0.5);
};

/**
 * A finger on the header button where it is. locator.tap() scrolls the button into view first, which
 * with the sheet's sticky header and scroll padding moves a page that a finger would not.
 */
async function touchToggle(page: Page) {
  const [x, y, width, height] = await place(page);
  await page.touchscreen.tap(x! + width! / 2, y! + height! / 2);
}

test.describe('the menu sheet', () => {
  test.use({ viewport: { width: 390, height: 664 }, hasTouch: true });

  test.beforeEach(async ({ page }) => {
    await open(page);
  });

  test('opens and closes through in-between frames, never snapping', async ({ page }) => {
    for (const press of ['toggle', 'toggle', 'toggle', 'escape'] as const) {
      const closing = press === 'escape' || (await toggle(page).getAttribute('aria-expanded')) === 'true';
      const seen = await record(page, press);
      const first = seen[0]!;
      const last = seen.at(-1)!;
      expect(distinct(seen.map((f) => f.opacity).filter((o) => o > 0.02 && o < 0.98)), `${press} opacity`).toBeGreaterThanOrEqual(3);
      expect(distinct(seen.map((f) => f.y).filter((y) => y < -1)), `${press} slide`).toBeGreaterThanOrEqual(3);
      expect([first.visible, last.visible]).toEqual(closing ? [true, false] : [false, true]);
      expect([last.opacity, Math.round(last.y) === 0]).toEqual(closing ? [0, false] : [1, true]);
      // Never gone while there is still something of it to see.
      if (closing) expect(seen.filter((f) => !f.visible && f.opacity > 0.05)).toEqual([]);
    }
  });

  test('the button turns from Menu to Close without moving', async ({ page }) => {
    const before = await place(page);
    await expect(page.getByRole('button', { name: 'Menu', exact: true })).toBeVisible();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
    await toggle(page).tap();
    await expect(page.getByRole('button', { name: 'Close', exact: true })).toBeVisible();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
    await unmoved(page, before);
    await toggle(page).tap();
    await expect(page.getByRole('button', { name: 'Menu', exact: true })).toBeVisible();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(sheet(page)).toBeHidden();
  });

  test('is a full-width sheet hung from the header, with ruled links and one filled action', async ({ page }) => {
    await toggle(page).tap();
    await expect(panel(page)).toHaveCSS('opacity', '1');
    await expect.poll(async () => Math.round((await panel(page).boundingBox())!.y)).toBe(Math.round((await page.locator('.site-header').boundingBox())!.height));
    const box = (await panel(page).boundingBox())!;
    expect([box.x, box.width]).toEqual([0, 390]);
    for (const link of await panel(page).getByRole('link').all()) {
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    }
    await expect(panel(page).getByRole('link')).toHaveText(['Work', 'Services', 'About', 'Start a Project']);
    expect(await panel(page).locator('li').nth(1).evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('1px');
    await expect(panel(page).getByRole('link', { name: 'Start a Project' })).toHaveClass(/button--ink/);
  });

  test('holds the page still while open, with no sideways shift', async ({ page, browserName }) => {
    await page.evaluate(() => scrollTo({ top: 300, behavior: 'instant' }));
    const measure = () =>
      page.evaluate(() => ({
        y: scrollY,
        width: document.documentElement.clientWidth,
        brand: document.querySelector<HTMLElement>('.brand')!.offsetLeft,
        // Layout position, so the button's press transform does not count.
        button: document.querySelector<HTMLElement>('.menu-button')!.offsetLeft,
      }));
    const before = await measure();
    await touchToggle(page);
    await expect(root(page)).toHaveCSS('overflow', 'hidden');
    await expect(panel(page)).toHaveCSS('opacity', '1');
    await page.keyboard.press('PageDown');
    // Mobile WebKit has no wheel to send; Chromium does.
    if (browserName === 'chromium') await page.mouse.wheel(0, 600);
    await page.waitForTimeout(300);
    expect(await measure()).toEqual(before);
    await touchToggle(page);
    await expect(root(page)).not.toHaveCSS('overflow', 'hidden');
    expect(await measure()).toEqual(before);
    await page.evaluate(() => scrollTo({ top: 600, behavior: 'instant' }));
    expect((await measure()).y).toBe(600);
  });

  test('Escape closes it and gives focus back to the button', async ({ page }) => {
    await toggle(page).tap();
    await panel(page).getByRole('link', { name: 'About' }).focus();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    await expect(toggle(page)).toBeFocused();
  });

  test('a tap on the dimmed page closes it and goes no further', async ({ page }) => {
    await page.evaluate(() => document.querySelector('main')!.addEventListener('click', () => (document.body.dataset.tapped = 'yes')));
    await toggle(page).tap();
    await expect(panel(page)).toHaveCSS('opacity', '1');
    await page.touchscreen.tap(195, 640);
    await expect(sheet(page)).toBeHidden();
    await expect(page.locator('body')).not.toHaveAttribute('data-tapped');
    await expect(page).toHaveURL(/\/$/);
  });

  test('following a link closes it, and it is still closed on the way back', async ({ page }) => {
    await toggle(page).tap();
    await panel(page).getByRole('link', { name: 'Services' }).tap();
    await expect(page).toHaveURL(/\/services$/);
    await page.goBack();
    await expect(sheet(page)).toBeHidden();
    await expect(root(page)).not.toHaveAttribute('data-menu-open');
    await expect(root(page)).not.toHaveCSS('overflow', 'hidden');
  });

  test('keeps the page behind it out of reach, and tabs from the button into the links', async ({ page, browserName }) => {
    await toggle(page).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toHaveJSProperty('inert', true);
    await expect(page.locator('footer')).toHaveJSProperty('inert', true);
    // Safari moves through links with Option+Tab.
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    await expect(panel(page).getByRole('link', { name: 'Work' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('main')).toHaveJSProperty('inert', false);
  });

  test('closes and frees the page when the window grows to show the links in line', async ({ page }) => {
    await toggle(page).tap();
    await page.setViewportSize({ width: 1024, height: 700 });
    await expect(root(page)).not.toHaveAttribute('data-menu-open');
    await expect(page.locator('main')).toHaveJSProperty('inert', false);
    await expect(toggle(page)).toBeHidden();
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
  });

  test('has no axe violations while open, light or dark', async ({ page }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await toggle(page).tap();
      await expect(panel(page)).toHaveCSS('opacity', '1');
      await page.waitForTimeout(600);
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${colorScheme} ${v.id}`)).toEqual([]);
      await toggle(page).tap();
      await expect(sheet(page)).toBeHidden();
    }
  });

  test('opens and closes at once under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const opened = await record(page, 'toggle');
    expect(distinct(opened.slice(1).map((f) => f.opacity))).toBe(1);
    expect(opened[1]).toEqual({ opacity: 1, y: 0, visible: true });
    const closed = await record(page, 'escape');
    expect(closed[1]!.visible).toBe(false);
  });
});

test.describe('without JavaScript on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });

  test('shows the finished sheet and all four steps, unpinned and unrepeated', async ({ page }) => {
    await page.goto('/');
    expect(await position(page)).not.toBe('sticky');
    await expect(track(page).locator('.beat__note:visible')).toHaveCount(4);
    await expect(track(page).locator('.beat__heading:visible')).toHaveCount(0);
    for (const name of NAMES) await expect(track(page).getByRole('heading', { name })).toBeVisible();
  });
});

test.describe('the menu sheet on a phone on its side', () => {
  test.use({ viewport: { width: 667, height: 375 }, hasTouch: true });

  test('shows every link and the action without scrolling', async ({ page }) => {
    await open(page);
    await toggle(page).tap();
    await expect(panel(page)).toHaveCSS('opacity', '1');
    await page.waitForTimeout(600);
    expect(await panel(page).evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
    await expect(panel(page).getByRole('link', { name: 'Start a Project' })).toBeInViewport({ ratio: 1 });
  });
});
