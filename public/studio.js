// Studio choreography: the drafting table, the request-path tabs and the copy button.
// Progressive enhancement only. Without it the page shows the finished specimen, every step, both
// request paths and no copy buttons. Loaded as a module, so it never blocks first paint.
// The stylesheet decides whether the table pins; this file only reads that decision.

/** Scroll progress at which each of the four beats is fully drawn. app/stage.css repeats these frames. */
export const SETTLED = [0.24, 0.49, 0.745, 1];

// Cursor waypoints as [progress, x %, y %] of the specimen canvas.
const ZEKE = [
  [0, 74, 86],
  [0.09, 5, 11],
  [0.15, 6, 52],
  [0.24, 48, 46],
  [0.31, 22, 17],
  [0.38, 40, 27],
  [0.45, 14, 12],
  [0.49, 26, 41],
  [0.57, 30, 62],
  [0.69, 42, 72],
  [0.745, 50, 74],
  [0.8, 30, 62],
  [0.9, 40, 46],
  [1, 47, 40],
];
const DAD = [
  [0, 100, 30],
  [0.24, 96, 24],
  [0.32, 66, 92],
  [0.39, 78, 92],
  [0.455, 80, 32],
  [0.49, 86, 52],
  [0.58, 84, 52],
  [0.7, 92, 68],
  [0.745, 92, 72],
  [0.82, 90, 52],
  [0.9, 86, 40],
  [1, 80, 16],
];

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
 * How far a pinned stage has travelled through its track.
 * @param {number} trackTop
 * @param {number} trackHeight
 * @param {number} stageHeight
 * @param {number} pinTop
 */
export const progressOf = (trackTop, trackHeight, stageHeight, pinTop) =>
  trackHeight > stageHeight ? clamp((pinTop - trackTop) / (trackHeight - stageHeight)) : 0;

/** A point on a cursor path. Each leg bows a little, so the pointer glides instead of ruling a line. */
function along(path, p) {
  let i = 1;
  while (i < path.length - 1 && path[i][0] < p) i += 1;
  const [from, x0, y0] = path[i - 1];
  const [to, x1, y1] = path[i];
  const t = span(p, from, to);
  const s = t * t * (3 - 2 * t);
  const bow = 4 * s * (1 - s) * (i % 2 ? 0.09 : -0.09);
  return [clamp(x0 + (x1 - x0) * s - (y1 - y0) * bow, 0, 100), clamp(y0 + (y1 - y0) * s + (x1 - x0) * bow, 0, 100)];
}

/**
 * Every custom property of one frame. A pure function of scroll progress, so scrubbing reverses exactly.
 * @param {number} progress
 * @returns {Record<string, number>}
 */
export function stageVars(progress) {
  const p = clamp(progress);
  const on = (from, to) => ease(span(p, from, to));
  const [zx, zy] = along(ZEKE, p);
  const [dx, dy] = along(DAD, p);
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
    '--v-dad': on(0.24, 0.29),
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
    '--zx': zx,
    '--zy': zy,
    '--dx': dx,
    '--dy': dy,
  };
}

/** Pinned: scroll scrubs the table. Otherwise the four step buttons switch it in place. */
function initStage(track) {
  const stage = track.querySelector('[data-scene-stage]');
  const buttons = [...track.querySelectorAll('[data-beat-button]')];
  const notes = [...track.querySelectorAll('.beat__note')];
  let beat = 1;
  let scrub = false;
  let current = 0;
  let target = 0;
  let frame = 0;
  let last = 0;

  const pinTop = () => parseFloat(getComputedStyle(stage).top) || 0;
  const read = () => progressOf(track.getBoundingClientRect().top, track.offsetHeight, stage.offsetHeight, pinTop());

  const mark = (n) => {
    if (n === beat && track.dataset.beat) return;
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

  const onScroll = () => {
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
      snap();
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
    if (scrub) {
      snap();
      near.observe(track);
    } else {
      mark(beat);
    }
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
    if (scrub) onScroll();
  });
  setMode();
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
  const bar = document.querySelector('.site-header__progress');
  if (bar) initProgress(bar);
}
