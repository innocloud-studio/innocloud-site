import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PROJECTS } from '../../lib/work';

const root = path.resolve(__dirname, '../..');
const images = fs.readdirSync(path.join(root, 'public/work'));
const imagesOf = (slug: string) => images.filter((name) => name.startsWith(`${slug}-`)).sort();
const captureScript = fs.readFileSync(path.join(root, 'scripts/capture-work.mjs'), 'utf8');

describe('portfolio screenshots', () => {
  it('commits no photograph of Dragon’s Den while its releases are unconfirmed', () => {
    expect(PROJECTS.find((p) => p.slug === 'dragonsden')?.shot).toBeNull();
    expect(imagesOf('dragonsden')).toEqual([]);
  });

  it('commits all four files for a project with a screenshot, and none for one without', () => {
    for (const { slug, shot } of PROJECTS) {
      const all = ['1280.avif', '1280.webp', '640.avif', '640.webp'].map((file) => `${slug}-${file}`);
      expect(imagesOf(slug), slug).toEqual(shot ? all : []);
    }
  });

  it('never re-captures a project that has no screenshot', () => {
    for (const { slug, shot } of PROJECTS) {
      expect(captureScript.includes(`slug: '${slug}'`), slug).toBe(shot !== null);
    }
  });
});
