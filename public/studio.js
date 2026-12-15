// Studio choreography: the drafting table, the request-path tabs, the copy button, the preview pill and
// closing the phone menu from a link.
// Progressive enhancement only. Without it the page shows the finished specimen, every step, both
// request paths, no copy buttons and no pill (a mouse can still rest on a preview to scroll it). Loaded as a module, so it never blocks first paint.
// The stylesheet decides whether the table pins; this file only reads that decision.

/** Scroll progress at which each of the four beats is fully drawn. app/stage.css repeats these frames. */
export const SETTLED = [0.24, 0.49, 0.745, 1];

/** Time constant of the scroll damping, in milliseconds. */
const DAMPING = 90;

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const span = (p, from, to) => clamp((p - from) / (to - from));
const bezier = (u, a, b) => 3 * (1 - u) * (1 - u) * u * a + 3 * (1 - u) * u * u * b + u * u * u;

/**
 * The studio out curve, the same numbers as --ease-out: cubic-bezier(0.22, 1, 0.36, 1).
 * @param {number} t
 */
export function ease(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 24; i += 1) {
    const middle = (low + high) / 2;
    if (bezier(middle, 0.22, 0.36) < t) low = middle;
    else high = middle;
  }
  return bezier((low + high) / 2, 1, 1);
}

/** @param {number} p */
export const beatAt = (p) => Math.min(4, Math.floor(p * 4) + 1);

/**
 * How far a pinned stage has traveled through its track.
 * @param {number} trackTop
 * @param {number} trackHeight
 * @param {number} stageHeight
 * @param {number} pinTop
 */
export const progressOf = (trackTop, trackHeight, stageHeight, pinTop) =>
  trackHeight > stageHeight ? clamp((pinTop - trackTop) / (trackHeight - stageHeight)) : 0;

/**
 * How far an unpinned specimen has traveled up the window, for beats that step as it passes. All three
 * changes fall while nearly all of the sheet is on screen: they are spread from 85% of it showing at the
 * foot to 15% of it under the header. A window shorter than the sheet still gets all four.
 * @param {number} top
 * @param {number} height
 * @param {number} viewport
 * @param {number} header
 */
export const passageOf = (top, height, viewport, header) => {
  const to = header - height * 0.15;
  const from = Math.max(viewport - height * 0.85, to + height * 0.3);
  return clamp((from - top) / (from - to));
};

/**
 * Every scrubbed property of one frame. A pure function of scroll progress, so scrubbing reverses exactly.
 * The cursors are not scrubbed: app/stage.css gives them one target per beat and glides them there, so
 * they are never left part of the way when the scrolling stops.
 * @param {number} progress
 * @returns {Record<string, number>}
 */
export function stageVars(progress) {
  const p = clamp(progress);
  const on = (from, to) => ease(span(p, from, to));
  return {
    '--p': p,
    // 01 · blueprint and grid
    '--v-grid': on(0, 0.13),
    '--v-wire': on(0.07, 0.2),
    '--v-dims': on(0.15, 0.22) * (1 - on(0.27, 0.31)),
    // 02 · type, tokens and plate
    '--v-type': on(0.27, 0.41),
    '--v-tokens': on(0.31, 0.44),
    '--v-plate': on(0.34, 0.48),
    '--v-andrew': on(0.24, 0.29),
    // 03 · the gate
    '--v-gate': on(0.5, 0.56),
    '--v-c1': on(0.56, 0.6),
    '--v-c2': on(0.59, 0.63),
    '--v-c3': on(0.62, 0.66),
    '--v-c4': on(0.65, 0.69),
    '--v-dial': on(0.62, 0.74),
    // 04 · the edge
    '--v-edge': on(0.75, 0.8),
    '--v-live': on(0.76, 0.8),
    '--v-route': on(0.79, 0.94),
    '--v-settle': on(0.9, 0.96),
  };
}

/**
 * Pinned: scroll scrubs the table. Otherwise it switches beats in place, by its four step buttons and,
 * on phones and tablets where motion is welcome, in whole steps as the page scrolls it past. Nothing is
 * scrubbed or pinned then.
 */
function initStage(track) {
  const stage = track.querySelector('[data-scene-stage]');
  const sheet = track.querySelector('.specimen');
  const header = document.querySelector('.site-header');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  // Wide but not pinned means a short window, where the sheet barely fits: too little room to step through.
  const wide = matchMedia('(min-width: 64rem)');
  const buttons = [...track.querySelectorAll('[data-beat-button]')];
  const notes = [...track.querySelectorAll('.beat__note')];
  let beat = 1;
  let scrub = false;
  let follows = false;
  let band = 0;
  let current = 0;
  let target = 0;
  let frame = 0;
  let last = 0;

  const pinTop = () => parseFloat(getComputedStyle(stage).top) || 0;
  const read = () => progressOf(track.getBoundingClientRect().top, track.offsetHeight, stage.offsetHeight, pinTop());

  /** Restarts the click on the cursors. The stylesheet holds it back until they have arrived. */
  const click = (n) => {
    delete track.dataset.landed;
    void track.offsetWidth;
    track.dataset.landed = String(n);
  };

  const mark = (n) => {
    if (n === beat && track.dataset.beat) return;
    // Not on arrival: data-mode is set once the first beat is already on screen.
    if (track.dataset.mode) click(n);
    beat = n;
    track.dataset.beat = String(n);
    buttons.forEach((button, i) => button.setAttribute('aria-current', i === n - 1 ? 'step' : 'false'));
    notes.forEach((note, i) => note.toggleAttribute('data-active', i === n - 1));
  };

  const draw = () => {
    for (const [name, value] of Object.entries(stageVars(current))) track.style.setProperty(name, value.toFixed(3));
    mark(beatAt(current));
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  /** Damps toward the scroll position, then sleeps until the next scroll. */
  const tick = (now) => {
    const elapsed = clamp(now - last, 0, 64);
    last = now;
    current += (target - current) * (1 - Math.exp(-elapsed / DAMPING));
    if (Math.abs(target - current) < 0.001) current = target;
    draw();
    frame = current === target ? 0 : requestAnimationFrame(tick);
  };

  /**
   * Takes the beat the scroll asks for, only when that changes, so a tapped beat holds until the page
   * reaches another. Keyboard focus on a step pauses it: focusing may itself scroll the page.
   */
  const follow = () => {
    frame = 0;
    if (track.querySelector('[data-beat-button]:focus-visible')) return;
    const { top, height } = sheet.getBoundingClientRect();
    const next = beatAt(passageOf(top, height, innerHeight, header?.offsetHeight ?? 0));
    if (next === band) return;
    band = next;
    mark(next);
  };

  const onScroll = () => {
    if (!scrub) {
      frame ||= requestAnimationFrame(follow);
      return;
    }
    target = read();
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };

  const snap = () => {
    stop();
    current = target = read();
    draw();
  };

  // The scroll listener exists only while the table is near the screen.
  const near = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) addEventListener('scroll', onScroll, { passive: true });
      else removeEventListener('scroll', onScroll);
      if (scrub) snap();
      else follow();
    },
    { rootMargin: '25% 0px' },
  );

  const setMode = () => {
    near.disconnect();
    removeEventListener('scroll', onScroll);
    stop();
    scrub = getComputedStyle(stage).position === 'sticky';
    track.removeAttribute('style');
    delete track.dataset.mode;
    delete track.dataset.landed;
    follows = !scrub && !reduce.matches && !wide.matches;
    band = 0;
    if (scrub) snap();
    else if (follows) follow();
    // Does nothing if the scroll just chose; otherwise the table keeps its beat and names it.
    mark(beat);
    if (scrub || follows) near.observe(track);
    // Two frames later, so arriving at the first beat is not itself animated.
    requestAnimationFrame(() => requestAnimationFrame(() => (track.dataset.mode = scrub ? 'scrub' : 'switch')));
  };

  const select = (n) => {
    if (!scrub) {
      mark(n);
      return;
    }
    const top = track.getBoundingClientRect().top + scrollY - pinTop();
    scrollTo({ top: top + SETTLED[n - 1] * (track.offsetHeight - stage.offsetHeight), behavior: 'smooth' });
  };

  buttons.forEach((button, i) => {
    button.disabled = false;
    button.addEventListener('click', () => select(i + 1));
    button.addEventListener('keydown', (event) => {
      const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: buttons.length - 1 }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      const next = clamp(to, 0, buttons.length - 1);
      buttons[next].focus({ preventScroll: scrub });
      select(next + 1);
    });
  });

  for (const query of ['(min-width: 64rem)', '(min-height: 38rem)', '(prefers-reduced-motion: reduce)']) {
    matchMedia(query).addEventListener('change', setMode);
  }
  addEventListener('resize', () => {
    if (scrub || follows) onScroll();
  });
  setMode();
}

/** The popover does the opening and closing. This closes it as a link is followed, so Back never finds it open. */
function initMenu(menu) {
  menu.addEventListener('click', (event) => {
    if (event.target.closest('a') && menu.matches(':popover-open')) menu.hidePopover();
  });
}

/** Two tabs over two panels that share one grid cell, so switching moves nothing else. */
function initPaths(root) {
  const tabs = [...root.querySelectorAll('[role="tab"]')];
  const show = (tab) => {
    root.dataset.view = tab.dataset.view;
    for (const other of tabs) {
      other.setAttribute('aria-selected', String(other === tab));
      other.tabIndex = other === tab ? 0 : -1;
    }
  };
  for (const tab of tabs) tab.addEventListener('click', () => show(tab));
  root.addEventListener('keydown', (event) => {
    const i = tabs.indexOf(event.target);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (i < 0 || to === undefined) return;
    event.preventDefault();
    const next = tabs[(to + tabs.length) % tabs.length];
    next.focus();
    show(next);
  });
}

/** Buttons stay invisible until copying is known to work, in space already reserved for them. */
function initCopy(buttons) {
  if (!navigator.clipboard?.writeText) return;
  const status = document.querySelector('[data-copy-status]');
  let timer = 0;
  let copied;
  const reset = () => {
    copied?.removeAttribute('data-copied');
    if (status) status.textContent = '';
  };
  for (const button of buttons) {
    button.setAttribute('data-ready', '');
    button.addEventListener('click', async () => {
      const text = button.dataset.copy;
      clearTimeout(timer);
      reset();
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        if (status) status.textContent = `Could not copy. The address is ${text}`;
        return;
      }
      copied = button;
      button.setAttribute('data-copied', '');
      if (status) status.textContent = `Copied ${text}`;
      timer = setTimeout(reset, 2000);
    });
  }
}

/**
 * The scroll previews. A mouse or pen over a window glides it down; the pill takes it down or puts it
 * back, for a click, a finger or the keyboard. This only sets attributes; app/globals.css does the moving.
 * The pointer is read from each event, because a touchscreen laptop answers media queries as a touch
 * device while its trackpad is in use.
 */
function initPreviews(frames) {
  for (const frame of frames) {
    const view = frame.querySelector('.frame__viewport');
    view.addEventListener('pointerenter', ({ pointerType }) => {
      if (pointerType === 'touch') return;
      if (frame.dataset.panning === 'up') delete frame.dataset.panning;
      frame.setAttribute('data-hover', '');
    });
    view.addEventListener('pointerleave', ({ pointerType }) => {
      if (pointerType === 'touch') return;
      frame.removeAttribute('data-hover');
      frame.removeAttribute('data-arrived');
      // A mouse moving away puts the page back. A pen lifting off a tap also "leaves", so it keeps its choice.
      if (pointerType === 'mouse' || frame.dataset.panning === 'up') delete frame.dataset.panning;
    });
    // The hover glide reached the foot of the page: the pill now offers the way back.
    view.addEventListener('transitionend', ({ target, propertyName }) => {
      if (propertyName !== 'transform' || !target.matches('.frame__pan')) return;
      if (frame.hasAttribute('data-hover') && !frame.dataset.panning) frame.setAttribute('data-arrived', '');
    });
    frame.querySelector('[data-preview-toggle]').addEventListener('click', () => {
      // A glide still on its way carries on down; only a page that is all the way down goes back.
      const down = frame.dataset.panning === 'down' || frame.hasAttribute('data-arrived');
      frame.removeAttribute('data-arrived');
      frame.dataset.panning = down ? 'up' : 'down';
    });
    frame.setAttribute('data-ready', '');
  }
}

/** The header hairline is a CSS scroll timeline. This covers browsers that do not have one. */
function initProgress(bar) {
  if (CSS.supports('animation-timeline: scroll()')) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  const update = () => {
    frame = 0;
    if (reduce.matches) return;
    const room = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${room > 0 ? clamp(scrollY / room) : 0})`;
  };
  addEventListener('scroll', () => (frame ||= requestAnimationFrame(update)), { passive: true });
  update();
}

if (typeof document !== 'undefined') {
  const track = document.querySelector('[data-scene="drafting-table"]');
  // The table is below the fold and initStage reads layout, so it starts after the first paint.
  if (track) requestAnimationFrame(() => setTimeout(initStage, 0, track));
  document.querySelectorAll('[data-paths]').forEach(initPaths);
  initCopy(document.querySelectorAll('[data-copy]'));
  initPreviews(document.querySelectorAll('.frame'));
  const menu = document.querySelector('#site-menu');
  if (menu) initMenu(menu);
  const bar = document.querySelector('.site-header__progress');
  if (bar) initProgress(bar);
}
