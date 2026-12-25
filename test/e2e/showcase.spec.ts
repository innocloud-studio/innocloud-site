import { PROJECTS } from '../../lib/work';
import { expect, test } from './fixtures';
import { frame, resting, settle, state, timing } from './preview';
import { findWithheld } from '../helpers/withheld';

const HOSTS = ['totalproperty', 'boazfishing', 'mariam', 'charlestoncoptic'].map((slug) => `${slug}.innocloud.net`);

for (const route of ['/', '/work']) {
  test.describe(`previews on ${route}`, () => {
    test('are the four builds, in order, each in a browser window with its domain and capabilities', async ({ page }) => {
      await page.goto(route, { waitUntil: 'networkidle' });
      await expect(page.locator('.frame__domain')).toHaveText(HOSTS);
      const links = page.locator('.work-item__link');
      expect(await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')))).toEqual(HOSTS.map((h) => `https://${h}`));
      for (const link of await links.all()) {
        await expect(link).toHaveAttribute('target', '_blank');
        await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      }
      for (const [index, project] of PROJECTS.entries()) {
        const item = page.locator('.work-item').nth(index);
        await expect(item.locator('.work-item__kicker')).toHaveText(project.kicker);
        await expect(item.locator('.stack li')).toHaveText([...project.chips]);
      }
    });

    test('use no iframe and no inner scroll box', async ({ page }) => {
      await page.goto(route, { waitUntil: 'networkidle' });
      await expect(page.locator('iframe')).toHaveCount(0);
      expect(
        await page.evaluate(
          () => [...document.querySelectorAll('.work-list *')].filter((el) => /auto|scroll/.test(getComputedStyle(el).overflowY)).length,
        ),
      ).toBe(0);
    });

    test('load a capture of the declared size', async ({ page }) => {
      await page.goto(route, { waitUntil: 'networkidle' });
      for (const [index, project] of PROJECTS.entries()) {
        const image = page.locator('.frame img').nth(index);
        await image.scrollIntoViewIfNeeded();
        await expect(image).toHaveAttribute('width', '1280');
        await expect(image).toHaveAttribute('height', String(project.shot.height));
        await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
        const ratio = await image.evaluate((el: HTMLImageElement) => el.naturalHeight / el.naturalWidth);
        expect(ratio).toBeCloseTo(project.shot.height / 1280, 2);
      }
    });
  });
}

test('fetches the first preview on /work at once, and the rest as they are reached', async ({ page }) => {
  await page.goto('/work');
  const shots = page.locator('.frame img');
  await expect(shots).toHaveCount(4);
  await expect(shots.first()).toHaveAttribute('loading', 'eager');
  await expect(shots.first()).toHaveAttribute('fetchpriority', 'high');
  for (const shot of (await shots.all()).slice(1)) await expect(shot).toHaveAttribute('loading', 'lazy');
  // It can be the largest paint, so nothing moves the image itself: the pan is on its wrapper.
  expect(
    await shots.first().evaluate((el) => {
      const style = getComputedStyle(el);
      return [style.animationName, style.transform, style.transitionDuration];
    }),
  ).toEqual(['none', 'none', '0s']);
});

test('every preview on the home page waits until it is reached', async ({ page }) => {
  await page.goto('/');
  const shots = page.locator('.frame img');
  await expect(shots).toHaveCount(4);
  for (const shot of await shots.all()) await expect(shot).toHaveAttribute('loading', 'lazy');
});

test('nothing in a preview animates away from view as the page loads', async ({ page }) => {
  await page.goto('/work', { waitUntil: 'networkidle' });
  const moving = await frame(page).evaluate((el) =>
    ['.frame__rail', '.frame__progress'].flatMap((s) => el.querySelector(s)!.getAnimations().map(() => s)),
  );
  expect(moving).toEqual([]);
  expect(await state(page)).toMatchObject(resting);
});

test('a resting mouse glides down the preview after a short wait, and leaving returns it', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const view = frame(page).locator('.frame__viewport');
  await view.scrollIntoViewIfNeeded();
  expect(await state(page)).toMatchObject(resting);

  await view.hover();
  await expect.poll(() => timing(page)).toEqual([[200, 6000]]);
  await settle(page);
  const panned = await state(page);
  expect(panned.travel).toBeGreaterThan(300);
  expect(panned).toMatchObject({ y: -panned.travel, progress: 1, rail: '1' });
  await expect(frame(page).locator('.frame__toggle')).toHaveCSS('opacity', '0');

  await page.mouse.move(2, 2);
  await expect.poll(() => timing(page)).toEqual([[0, 1400]]);
  await settle(page);
  expect(await state(page)).toMatchObject(resting);
});

test('the wheel still scrolls the page while the pointer is on a preview', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const view = frame(page).locator('.frame__viewport');
  await view.hover();
  const before = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 200);
});

test('the keyboard reaches the preview pill, which pans and returns', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const pill = frame(page).locator('.frame__toggle');
  await pill.focus();
  // Its name is what it shows, then whose preview it is.
  await expect(pill).toHaveAccessibleName(/^Scroll preview ?: Total Property Management$/);
  await page.keyboard.press('Enter');
  await expect(frame(page)).toHaveAttribute('data-panning', 'down');
  await settle(page);
  const panned = await state(page);
  expect(panned.y).toBe(-panned.travel);
  await expect(frame(page).getByRole('button', { name: /Back to top/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await settle(page);
  expect(await state(page)).toMatchObject(resting);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });

  test('a tap on the pill scrolls the preview, and a second returns to the top', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const pill = frame(page).locator('.frame__toggle');
    await expect(pill).toContainText('Scroll preview');
    await expect(pill.getByText('Hover to scroll')).toBeHidden();
    const box = (await pill.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);

    await pill.tap();
    await expect(pill.getByText('Back to top')).toBeVisible();
    await settle(page);
    const panned = await state(page);
    expect(panned).toMatchObject({ y: -panned.travel, rail: '1' });

    await pill.tap();
    await expect(pill.getByText('Scroll preview')).toBeVisible();
    await settle(page);
    expect(await state(page)).toMatchObject(resting);
  });
});

test('a click on the pill takes a mouse user down and back up, and opens nothing', async ({ page, context }) => {
  const opened: unknown[] = [];
  context.on('page', (p) => opened.push(p));
  await page.goto('/', { waitUntil: 'networkidle' });
  const pill = frame(page).locator('.frame__toggle');
  await pill.scrollIntoViewIfNeeded();
  // Pointing at the pill brings it back while the preview moves behind it.
  await pill.hover();
  await expect(pill).toHaveCSS('opacity', '1');

  await pill.click();
  await expect(frame(page)).toHaveAttribute('data-panning', 'down');
  await expect(pill.getByText('Back to top')).toBeVisible();
  await settle(page);
  const panned = await state(page);
  expect(panned.y).toBe(-panned.travel);

  // Back up, and held there with the pointer still inside.
  await pill.click();
  await expect(frame(page)).toHaveAttribute('data-panning', 'up');
  await settle(page);
  expect(await state(page)).toMatchObject(resting);
  expect(await timing(page)).toEqual([]);

  await pill.click();
  await settle(page);
  expect((await state(page)).y).toBe(-panned.travel);
  expect(opened).toEqual([]);
});

test('once a glide has arrived, the pill offers the way back', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  await frame(page).locator('.frame__viewport').hover();
  await expect.poll(() => timing(page)).toEqual([[200, 6000]]);
  await settle(page);
  const pill = frame(page).locator('.frame__toggle');
  await pill.hover();
  await expect(pill.getByText('Back to top')).toBeVisible();
  await pill.click();
  await settle(page);
  expect((await state(page)).y).toBe(0);
});

test('a preview whose lazy screenshot has not arrived still knows how far to travel', async ({ page }) => {
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/work/*.{avif,webp}', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/');
  const image = frame(page).locator('img');
  await expect(image).toHaveAttribute('loading', 'lazy');
  await frame(page).locator('.frame__viewport').hover();
  expect(await image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(0);
  const before = await state(page);
  expect(before.travel).toBeGreaterThan(300);

  release();
  await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  await settle(page);
  expect(await state(page)).toMatchObject({ y: -before.travel, travel: before.travel });
});

test('under reduced motion nothing glides, and the pill jumps down and back', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'networkidle' });
  await frame(page).locator('.frame__viewport').hover();
  expect(await timing(page)).toEqual([]);
  expect((await state(page)).y).toBe(0);
  await expect(frame(page).locator('.frame__rail')).toBeHidden();

  const pill = frame(page).locator('.frame__toggle');
  await expect(pill.getByText('Scroll preview')).toBeVisible();
  await pill.click();
  const panned = await state(page);
  expect(panned.y).toBe(-panned.travel);
  expect(await timing(page)).toEqual([]);
  await pill.click();
  expect((await state(page)).y).toBe(0);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('there is no pill to press, and a mouse can still rest on a preview', async ({ page }) => {
    await page.goto('/');
    await expect(frame(page).locator('.frame__toggle')).toBeHidden();
    await frame(page).locator('.frame__viewport').hover();
    await expect.poll(async () => (await state(page)).rail).toBe('1');
  });
});

test('the hero says what an owner gets in plain words, with the fact behind each claim', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('Custom websites engineered to last.');
  await expect(page.locator('.hero dt')).toHaveText([
    'Loads in under 2 seconds on slow mobile data',
    'No plugins to patch',
    'Your domain and code stay yours',
    'You talk to the people who build it',
  ]);
  await expect(page.locator('.hero dd')).toHaveText([
    '99–100 Lighthouse performance on slow 4G',
    'Cloudflare edge · No framework runtime',
    '100% client-owned · Zero lock-in',
    'Pittsburgh, PA · Father & son',
  ]);
});

test('the home page numbers its sections in reading order', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.index')).toHaveText(['01 / Selected work', '02 / How we build', '03 / Why InnoCloud', '04 / Studio']);
});

for (const route of ['/', '/services']) {
  test(`the comparison ledger has four rows, ours beside theirs, on ${route}`, async ({ page }) => {
    await page.goto(route);
    const table = page.getByRole('table');
    await expect(table.getByRole('rowheader')).toHaveText(['Speed', 'Maintenance & security', 'Ownership', 'Support']);
    await expect(table.getByRole('columnheader')).toHaveText(['Topic', 'Typical Wix / WordPress site', 'InnoCloud Web Studio']);
  });
}

for (const route of ['/', '/work', '/services', '/about']) {
  test(`${route} closes on the ink band with the three steps`, async ({ page }) => {
    for (const [colorScheme, ink] of [
      ['light', 'rgb(20, 20, 19)'],
      ['dark', 'rgb(12, 12, 11)'],
    ] as const) {
      await page.emulateMedia({ colorScheme });
      await page.goto(route);
      const band = page.locator('.section--ink');
      await expect(band).toHaveCSS('background-color', ink);
      // In the page's flow: a shared class name once lifted this section out of it.
      await expect(band).not.toHaveCSS('position', 'absolute');
      await expect(band.locator('.start__name')).toHaveText(['Quick intro & goals', 'Private live preview', 'Launch on your domain']);
      await expect(band.locator('[data-cta="primary"]')).toHaveCSS('background-color', 'rgb(169, 52, 24)');
      // Brick red on this ink is under 3:1, so the hovered link stays paper.
      await band.locator('.text-link').hover();
      await expect(band.locator('.text-link')).toHaveCSS('color', 'rgb(243, 239, 230)');
    }
  });
}

test('no page or agent file names a withheld client (hashed guard)', async ({ page, request }) => {
  const requested: string[] = [];
  page.on('request', (r) => requested.push(r.url()));
  for (const route of ['/', '/work', '/services', '/about', '/contact', '/privacy']) {
    await page.goto(route, { waitUntil: 'networkidle' });
    expect(findWithheld(await page.content()), route).toEqual([]);
  }
  for (const file of ['/llms.txt', '/sitemap.xml', '/studio.js']) expect(findWithheld(await (await request.get(file)).text()), file).toEqual([]);
  expect(requested.filter((url) => findWithheld(url).length > 0)).toEqual([]);
});
