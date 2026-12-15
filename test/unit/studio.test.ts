import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { SETTLED, beatAt, ease, passageOf, progressOf, stageVars } from '../../public/studio.js';

const root = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');
const samples = Array.from({ length: 201 }, (_, i) => i / 200);
const CURSORS = ['--zx', '--zy', '--ax', '--ay', '--v-zu', '--v-au'] as const;

describe('drafting table choreography', () => {
  it('splits scroll progress into four equal beats', () => {
    expect([0, 0.249, 0.25, 0.499, 0.5, 0.749, 0.75, 1].map(beatAt)).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
    expect(SETTLED.map(beatAt)).toEqual([1, 2, 3, 4]);
  });

  it('turns the track position into progress between 0 and 1', () => {
    // 2240px track, 728px stage pinned 72px below the top of the viewport.
    expect(progressOf(400, 2240, 728, 72)).toBe(0);
    expect(progressOf(72, 2240, 728, 72)).toBe(0);
    expect(progressOf(72 - 756, 2240, 728, 72)).toBeCloseTo(0.5, 5);
    expect(progressOf(-5000, 2240, 728, 72)).toBe(1);
  });

  it('steps an unpinned table through all four beats as the sheet passes, each change while it is on screen', () => {
    // Measured [window, header, sheet]: a small phone, two common phones, a tablet, a short laptop window
    // and a phone on its side, where the sheet is taller than the window.
    for (const [window, header, sheet, seen] of [[568, 65, 472, 0.9], [812, 65, 541, 1], [932, 65, 606, 1], [1024, 73, 574, 1], [600, 73, 497, 0.9], [375, 73, 602, 0.4]] as const) {
      const changes: [number, number][] = [];
      for (let top = window; top > -sheet; top -= 1) {
        const beat = beatAt(passageOf(top, sheet, window, header));
        if (beat !== changes.at(-1)?.[0]) changes.push([beat, (Math.min(window, top + sheet) - Math.max(header, top)) / sheet]);
      }
      expect(changes.map(([beat]) => beat), `${window}px window`).toEqual([1, 2, 3, 4]);
      for (const [beat, shown] of changes.slice(1)) expect(shown, `beat ${beat} in a ${window}px window`).toBeGreaterThanOrEqual(seen);
    }
  });

  it('eases like the studio out curve: fast start, long settle', () => {
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(0.25)).toBeGreaterThan(0.6);
  });

  it('starts from a blank sheet', () => {
    const start = stageVars(0);
    for (const name of ['--v-grid', '--v-wire', '--v-type', '--v-plate', '--v-gate', '--v-edge', '--v-route', '--v-andrew']) {
      expect(start[name], name).toBe(0);
    }
  });

  it('completes each beat before the next one starts', () => {
    const [one, two, three, four] = SETTLED.map(stageVars) as [Record<string, number>, ...Record<string, number>[]];
    expect([one['--v-grid'], one['--v-wire'], one['--v-dims'], one['--v-type']]).toEqual([1, 1, 1, 0]);
    expect([two!['--v-type'], two!['--v-tokens'], two!['--v-plate'], two!['--v-dims'], two!['--v-gate']]).toEqual([1, 1, 1, 0, 0]);
    expect([three!['--v-gate'], three!['--v-c4'], three!['--v-dial'], three!['--v-edge']]).toEqual([1, 1, 1, 0]);
    expect([four!['--v-edge'], four!['--v-route'], four!['--v-live'], four!['--v-settle']]).toEqual([1, 1, 1, 1]);
  });

  it('keeps every value in range', () => {
    for (const p of samples) {
      for (const [name, value] of Object.entries(stageVars(p))) {
        expect(value, `${name} at ${p}`).toBeGreaterThanOrEqual(0);
        expect(value, `${name} at ${p}`).toBeLessThanOrEqual(1);
      }
    }
  });

  it('never scrubs the cursors, so scrolling cannot leave one part of the way', () => {
    for (const p of samples) {
      for (const name of CURSORS) expect(stageVars(p), `${name} at ${p}`).not.toHaveProperty(name);
    }
  });

  it('is reversible: the same scroll position always draws the same frame', () => {
    const forward = samples.map((p) => stageVars(p));
    const backward = [...samples].reverse().map((p) => stageVars(p)).reverse();
    expect(backward).toEqual(forward);
  });
});

describe('the stylesheet settles each beat where the scroll does', () => {
  const css = read('app/stage.css');
  const declared = (selector: string) => {
    const at = css.indexOf(`${selector} {`);
    expect(at, `${selector} rule in app/stage.css`).toBeGreaterThanOrEqual(0);
    const body = css.slice(at, css.indexOf('}', at));
    return Object.fromEntries([...body.matchAll(/(--(?:p|v-[\w-]+|[za][xy]))\s*:\s*([\d.]+)\s*;/g)].map((m) => [m[1]!, Number(m[2])]));
  };
  const base = declared('.draft__track');

  it.each([1, 2, 3, 4])('beat %i', (beat) => {
    const resolved = beat === 4 ? base : { ...base, ...declared(`.draft__track[data-beat='${beat}']`) };
    const expected = stageVars(SETTLED[beat - 1]!);
    for (const [name, value] of Object.entries(expected)) expect(resolved[name], `${name} in beat ${beat}`).toBeCloseTo(value, 1);
  });
});

describe('script budget', () => {
  const gz = (rel: string) => gzipSync(read(rel), { level: 9 }).length;

  it('keeps studio.js under 10 KB and all shipped script under 12 KB gzipped', () => {
    expect(gz('public/studio.js')).toBeLessThan(10 * 1024);
    expect(gz('public/studio.js') + gz('public/form.js')).toBeLessThan(12 * 1024);
  });
});
