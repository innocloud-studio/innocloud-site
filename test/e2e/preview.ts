import type { Page } from './fixtures';

/** Helpers for the browser-frame previews, shared by showcase.spec.ts and hybrid.spec.ts. */
export const frame = (page: Page, index = 0) => page.locator('.frame').nth(index);

/** How far the capture has moved, how far it can, and what the rail and progress show. */
export const state = (page: Page, index = 0) =>
  frame(page, index).evaluate((el) => {
    const pan = el.querySelector<HTMLElement>('.frame__pan')!;
    const view = el.querySelector<HTMLElement>('.frame__viewport')!;
    return {
      y: Math.round(new DOMMatrix(getComputedStyle(pan).transform).m42),
      travel: pan.offsetHeight - view.clientHeight,
      progress: new DOMMatrix(getComputedStyle(el.querySelector('.frame__progress')!).transform).d,
      rail: getComputedStyle(el.querySelector('.frame__rail')!).opacity,
    };
  });

/** Jumps every running transition in a frame to its end, so no test waits out the six-second glide. */
export const settle = (page: Page, index = 0) =>
  frame(page, index).evaluate((el) => {
    for (const animation of el.getAnimations({ subtree: true })) animation.finish();
  });

/** [delay, duration] of whatever is moving the first capture. */
export const timing = (page: Page) =>
  frame(page)
    .locator('.frame__pan')
    .evaluate((el) => el.getAnimations().map((a) => a.effect!.getTiming()).map((t) => [t.delay, t.duration]));

export const resting = { y: 0, progress: 0, rail: '0' };
