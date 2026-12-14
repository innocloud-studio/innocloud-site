import { expect, test } from './fixtures';
import { frame, resting, settle, state } from './preview';

/*
 * A touchscreen laptop (the bug was found on a Chromebook): a finger and a trackpad both work, and the
 * browser names the touchscreen as the main input, so (hover: hover) and (pointer: fine) is false.
 * Blink is told so directly; launch options apply to the whole file.
 */
test.use({ launchOptions: { args: ['--blink-settings=primaryPointerType=2,primaryHoverType=1,availablePointerTypes=6,availableHoverTypes=3'] } });

const media = () => ({
  touch: navigator.maxTouchPoints > 0,
  mousePrimary: matchMedia('(hover: hover) and (pointer: fine)').matches,
});

test.describe('with a touchscreen', () => {
  test.use({ hasTouch: true });

  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    expect(await page.evaluate(media)).toEqual({ touch: true, mousePrimary: false });
    await frame(page).locator('.frame__viewport').scrollIntoViewIfNeeded();
  });

  test('a mouse over the preview glides it down, and leaving returns it', async ({ page }) => {
    expect(await state(page)).toMatchObject(resting);
    await frame(page).locator('.frame__viewport').hover();
    await expect.poll(async () => (await state(page)).y).toBeLessThan(0);
    await settle(page);
    const panned = await state(page);
    expect(panned.travel).toBeGreaterThan(300);
    expect(panned).toMatchObject({ y: -panned.travel, rail: '1' });

    await page.mouse.move(2, 2);
    await expect.poll(async () => (await settle(page), await state(page))).toMatchObject(resting);
  });

  test('a finger taps the pill down and back, and never counts as a hover', async ({ page }) => {
    const pill = frame(page).locator('.frame__toggle');
    await pill.tap();
    await expect(frame(page)).toHaveAttribute('data-panning', 'down');
    await expect(frame(page)).not.toHaveAttribute('data-hover', '');
    await settle(page);
    const panned = await state(page);
    expect(panned.y).toBe(-panned.travel);

    await pill.tap();
    await expect(frame(page)).toHaveAttribute('data-panning', 'up');
    await settle(page);
    expect(await state(page)).toMatchObject(resting);
  });

  test('a mouse click on the pill takes the preview down and back up', async ({ page }) => {
    const pill = frame(page).locator('.frame__toggle');
    await pill.click();
    await expect(frame(page)).toHaveAttribute('data-panning', 'down');
    await settle(page);
    const panned = await state(page);
    expect(panned.y).toBe(-panned.travel);

    await pill.click();
    await settle(page);
    expect((await state(page)).y).toBe(0);
  });
});

test.describe('with a pen', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await frame(page).locator('.frame__viewport').scrollIntoViewIfNeeded();
  });

  test('held over the preview, it glides like a mouse', async ({ page, context }) => {
    const box = (await frame(page).locator('.frame__viewport').boundingBox())!;
    const pen = await context.newCDPSession(page);
    const move = (x: number, y: number) => pen.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, pointerType: 'pen' });
    await move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(frame(page)).toHaveAttribute('data-hover', '');
    await expect.poll(async () => (await state(page)).y).toBeLessThan(0);
    await move(2, 2);
    await expect.poll(async () => (await settle(page), await state(page))).toMatchObject(resting);
  });

  /* A pen with no hover enters as it touches and leaves as it lifts, both before the click arrives. */
  test('that only taps, the pill still toggles down and back', async ({ page }) => {
    const tap = () =>
      frame(page).evaluate((el) => {
        const view = el.querySelector('.frame__viewport')!;
        view.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'pen' }));
        view.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'pen' }));
        el.querySelector<HTMLButtonElement>('[data-preview-toggle]')!.click();
      });
    for (const expected of ['down', 'up', 'down', 'up']) {
      await tap();
      await expect(frame(page)).toHaveAttribute('data-panning', expected);
    }
  });
});

test.describe('reporting the trackpad as well', () => {
  test('says hover to scroll, and hovering does', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    expect(await page.evaluate(() => [matchMedia('(any-hover: hover)').matches, matchMedia('(pointer: coarse)').matches])).toEqual([true, true]);
    await expect(frame(page).locator('.frame__toggle').getByText('Hover to scroll')).toBeVisible();
    await frame(page).locator('.frame__viewport').hover();
    await expect.poll(async () => (await state(page)).y).toBeLessThan(0);
  });
});
