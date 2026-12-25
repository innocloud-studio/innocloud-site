import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { PROJECTS, SHOT_WIDTHS } from '../../lib/work';
import { findWithheld } from '../helpers/withheld';

const root = path.resolve(__dirname, '../..');
const images = fs.readdirSync(path.join(root, 'public/work'));
const captureScript = fs.readFileSync(path.join(root, 'scripts/capture-work.mjs'), 'utf8');

/** Text of every shipped source file, so a removed client cannot survive in a corner. */
function shippedText(): [string, string][] {
  const walk = (dir: string): string[] =>
    fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
      const rel = `${dir}/${entry.name}`;
      return entry.isDirectory() ? walk(rel) : [rel];
    });
  return ['app', 'components', 'lib', 'content', 'public', 'scripts', 'src', 'worker']
    .flatMap(walk)
    .concat('README.md')
    .filter((rel) => /\.(tsx?|mjs|js|css|txt|md|html|json)$/.test(rel) || rel.endsWith('_headers'))
    .map((rel) => [rel, fs.readFileSync(path.join(root, rel), 'utf8')]);
}

describe('the showcase', () => {
  it('lists four builds in the studio order', () => {
    expect(PROJECTS.map((p) => p.slug)).toEqual(['totalproperty', 'boazfishing', 'mariam', 'charlestoncoptic']);
    expect(PROJECTS.map((p) => new URL(p.url).host)).toEqual(PROJECTS.map((p) => `${p.slug}.innocloud.net`));
  });

  it('gives each build a kicker, a two-sentence summary and two or three capability chips', () => {
    for (const { slug, kicker, summary, chips } of PROJECTS) {
      expect(kicker.length, slug).toBeGreaterThan(0);
      expect(summary.match(/[.?!](\s|$)/g), `${slug}: ${summary}`).toHaveLength(2);
      expect(chips.length, slug).toBeGreaterThanOrEqual(2);
      expect(chips.length, slug).toBeLessThanOrEqual(3);
    }
  });

  it('claims no portal for Total Property, which only links out to one', () => {
    const total = PROJECTS[0]!;
    expect([total.summary, ...total.chips, ...total.details].join(' ')).not.toMatch(/portal/i);
  });

  it('mentions no withheld name (hashed guard, test/withheld.sha256.json), and no old count', () => {
    for (const [rel, text] of shippedText()) {
      expect(findWithheld(text), rel).toEqual([]);
      expect(text, rel).not.toMatch(/\bfive (builds|websites|website previews)\b/i);
    }
  });
});

describe('preview captures', () => {
  it('commits AVIF and WebP at both widths for every build, and nothing else', () => {
    const expected = PROJECTS.flatMap(({ slug }) =>
      SHOT_WIDTHS.flatMap((width) => [`${slug}-${width}.avif`, `${slug}-${width}.webp`]),
    );
    expect([...images].sort()).toEqual(expected.sort());
  });

  it('records the true height of each capture, two and a half to about three screens tall', async () => {
    for (const { slug, shot } of PROJECTS) {
      for (const width of SHOT_WIDTHS) {
        const meta = await sharp(path.join(root, 'public/work', `${slug}-${width}.webp`)).metadata();
        expect(meta.width, slug).toBe(width);
        expect(meta.height, slug).toBe(Math.round((shot.height * width) / 1280));
      }
      expect(shot.height / 800, slug).toBeGreaterThanOrEqual(2.5);
      expect(shot.height / 800, slug).toBeLessThanOrEqual(3.2);
    }
  });

  it('stays small enough for a throttled phone', () => {
    for (const { slug } of PROJECTS) {
      expect(fs.statSync(path.join(root, 'public/work', `${slug}-${SHOT_WIDTHS[0]}.avif`)).size, slug).toBeLessThan(70 * 1024);
    }
  });

  it('can re-capture every build, and keeps the fishing window free of photographs', () => {
    for (const { slug } of PROJECTS) expect(captureScript).toContain(`slug: '${slug}'`);
    expect(captureScript).toMatch(/slug: 'boazfishing'[\s\S]*?noPhotos: true/);
  });
});
