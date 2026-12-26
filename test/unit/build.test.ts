import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { hasGlobalNoindex, postbuild, sitemap, stripRuntime } from '../../scripts/postbuild.mjs';

const root = path.resolve(__dirname, '../..');

describe('stripRuntime', () => {
  const html = [
    '<head><link rel="preload" as="script" fetchPriority="low" href="/_next/a.js"/>',
    '<link rel="modulepreload" href="/_next/b.js"/>',
    '<link rel="preload" href="/_next/font.woff2" as="font" type="font/woff2"/>',
    '<link rel="stylesheet" href="/_next/c.css"/></head>',
    '<body><script src="/_next/static/chunks/d.js" async=""></script>',
    '<script>self.__next_f.push([1,"x"])</script>',
    '<script type="application/ld+json">{"@type":"Organization"}</script>',
    '<script src="/form.js" defer=""></script>',
    '<script type="module" src="/studio.js" defer=""></script></body>',
  ].join('');
  const out = stripRuntime(html);

  it('removes framework scripts and their preloads', () => {
    expect(out).not.toContain('__next_f');
    expect(out).not.toMatch(/\/_next\/[^"]*\.js/);
  });

  it('keeps the Cloudflare Web Analytics beacon, and no other script from another origin', () => {
    const tag = (src: string) => `<script defer="" src="${src}" data-cf-beacon="{&quot;token&quot;:&quot;t&quot;}"></script>`;
    const beacon = tag('https://static.cloudflareinsights.com/beacon.min.js');
    expect(stripRuntime(beacon)).toBe(beacon);
    expect(stripRuntime(tag('https://static.cloudflareinsights.com.example.org/beacon.min.js'))).toBe('');
    expect(stripRuntime(tag('https://example.org/beacon.min.js'))).toBe('');
  });

  it('keeps structured data, our own scripts, styles and fonts', () => {
    expect(out).toContain('application/ld+json');
    expect(out).toContain('src="/form.js"');
    expect(out).toContain('<script type="module" src="/studio.js"');
    expect(out).toContain('c.css');
    expect(out).toContain('font.woff2');
  });
});

describe('indexing rules', () => {
  it('sees a noindex only in the catch-all block', () => {
    expect(hasGlobalNoindex('/*\n  X-Robots-Tag: noindex, nofollow\n')).toBe(true);
    expect(hasGlobalNoindex('/*\n  X-Frame-Options: DENY\n/admin\n  X-Robots-Tag: noindex\n')).toBe(false);
    expect(hasGlobalNoindex(fs.readFileSync(path.join(root, 'public/_headers'), 'utf8'))).toBe(false);
  });

  it('lists absolute URLs in the sitemap', () => {
    expect(sitemap(['/', '/work'])).toContain('<loc>https://innocloud.com/work</loc>');
  });
});

describe('postbuild .txt cleanup', () => {
  const KEY = 'da76256c3f0e2e4e9ccd0056ea70bc0a';
  const roots: string[] = [];
  afterEach(() => {
    for (const dir of roots.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
  });

  /** A minimal project root holding the export postbuild expects, with an IndexNow key file and stray .txt files. */
  function fixture() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'postbuild-'));
    roots.push(dir);
    const write = (rel: string, body: string) => {
      fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
      fs.writeFileSync(path.join(dir, rel), body);
    };
    for (const sourceDir of ['app', 'components', 'lib']) fs.mkdirSync(path.join(dir, sourceDir));
    write('content/llms.txt', '# llms\n');
    write('out/_headers', '/*\n  X-Frame-Options: DENY\n');
    write('out/index.html', '<html><body>home</body></html>');
    write('out/404.html', '<html><body>missing</body></html>');
    write('out/robots.txt', 'User-agent: *\n');
    write(`out/${KEY}.txt`, KEY);
    write('out/index.txt', 'rsc payload');
    write('out/work.txt', 'rsc payload');
    write('out/work/__next.work.txt', 'rsc payload');
    write(`out/nested/${KEY}.txt`, KEY);
    write(`out/${KEY.slice(1)}.txt`, 'one character short');
    return dir;
  }
  const txtFiles = (dir: string) =>
    fs
      .readdirSync(path.join(dir, 'out'), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.txt'))
      .map((entry) => path.relative(path.join(dir, 'out'), path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
      .sort();

  it('keeps the root-level IndexNow key file on a production build and still strips every payload .txt', () => {
    const dir = fixture();
    postbuild(dir, 'production');
    expect(txtFiles(dir)).toEqual([`${KEY}.txt`, 'llms.txt', 'robots.txt']);
    expect(fs.readFileSync(path.join(dir, 'out', `${KEY}.txt`), 'utf8')).toBe(KEY);
  });

  it('does not ship the key file from a preview build', () => {
    const dir = fixture();
    postbuild(dir, 'preview');
    expect(txtFiles(dir)).toEqual(['robots.txt']);
  });
});

describe('brand color contrast', () => {
  const css = fs.readFileSync(path.join(root, 'app/styles/brand.tokens.css'), 'utf8');
  const [light, dark] = css.split('@media (prefers-color-scheme: dark)') as [string, string];
  const tokens = (block: string) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1]!, m[2]!]));
  const luminance = (hex: string) =>
    [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i]!, 0);
  const ratio = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
  };

  it.each([
    ['light', tokens(light)],
    ['dark', { ...tokens(light), ...tokens(dark) }],
  ])('meets 4.5:1 for every text pairing in %s mode', (_mode, t) => {
    const pairs = [
      ['color-ink', 'color-canvas'],
      ['color-ink-secondary', 'color-canvas'],
      ['color-ink-secondary', 'color-surface-1'],
      ['accent', 'color-canvas'],
      ['accent', 'color-surface-1'],
      ['accent-ink', 'accent'],
      ['accent-ink', 'accent-hover'],
      ['color-danger', 'color-canvas'],
      ['color-ink', 'color-card'],
      ['color-ink-secondary', 'color-card'],
      ['band-ink', 'band-canvas'],
      ['band-ink-secondary', 'band-canvas'],
      ['band-accent-ink', 'band-accent'],
      ['band-accent-ink', 'band-accent-hover'],
    ] as const;
    for (const [fg, bg] of pairs) expect(ratio(t[fg]!, t[bg]!), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
  });
});
