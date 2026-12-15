#!/usr/bin/env node
// Captures the tall previews shown in "Selected work" and writes responsive AVIF + WebP.
//
//   npm run capture:work                     all sites
//   npm run capture:work -- boazfishing      one site
//
// Each preview is a window on the live page, about two and a half to three screens tall, that the
// visitor can scroll by hovering. Needs a Chromium for Playwright (`npx playwright install chromium`).
// CI never runs this: the images are committed. LOOK at every capture before committing it (people,
// popups, dates). This repository is public, so identifiable people, above all children, stay out of
// frame. After a change in a height here, copy it into `shot.height` in lib/work.ts.
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'work');
const VIEWPORT = { width: 1280, height: 800 };
const WIDTHS = [720, 1280];

/**
 * `from` is where the window starts: the top of the page, or the top of an element. `header` pins the
 * site's own header over the window, as a visitor scrolled that far sees it. `noPhotos` stops the run
 * if any image falls inside the window.
 */
const SITES = [
  // Shortest, because it is the first image on /work and so the one a phone waits for.
  { slug: 'totalproperty', url: 'https://totalproperty.innocloud.net/', height: 2120 },
  // Its hero, program and gallery photographs show children. This window is price, tide chart and
  // lesson notes: type and drawing only.
  { slug: 'boazfishing', url: 'https://boazfishing.innocloud.net/', from: '#terms', height: 2396, header: 'header', noPhotos: true },
  { slug: 'mariam', url: 'https://mariam.innocloud.net/', height: 2500 },
  { slug: 'charlestoncoptic', url: 'https://charlestoncoptic.innocloud.net/', height: 2260 },
];

const only = process.argv.slice(2);
const rawDir = process.env.CAPTURE_RAW_DIR;

/** Scrolls through the page once, so lazy images load and one-time reveals have run. */
async function walk(page) {
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < total; y += 400) {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y);
    await page.waitForTimeout(100);
  }
}

const browser = await chromium.launch();
await mkdir(outDir, { recursive: true });
if (rawDir) await mkdir(rawDir, { recursive: true });
try {
  for (const site of SITES.filter((s) => only.length === 0 || only.includes(s.slug))) {
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 2,
      colorScheme: 'light',
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    await page.goto(site.url, { waitUntil: 'networkidle', timeout: 60_000 });
    await page.evaluate(() => document.fonts.ready);
    // Announcement popups close on Escape on every one of these sites.
    await page.keyboard.press('Escape');
    await walk(page);

    const from = site.from
      ? await page.locator(site.from).evaluate((el) => Math.round(el.getBoundingClientRect().top + window.scrollY))
      : 0;
    // Scrolled to the window before the header is read, so it is drawn as it looks from there.
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), from);
    await page.waitForTimeout(1200);

    if (site.noPhotos) {
      const found = await page.evaluate(
        ([from, to]) =>
          [...document.querySelectorAll('main img, main video, main picture')].filter((el) => {
            const box = el.getBoundingClientRect();
            return box.width > 0 && box.top + window.scrollY < to && box.bottom + window.scrollY > from;
          }).length,
        [from, from + site.height],
      );
      if (found) throw new Error(`${site.slug}: ${found} image(s) inside a window that must have none. Move it.`);
    }

    const header = site.header ? await page.locator(site.header).first().screenshot({ type: 'png', animations: 'disabled' }) : null;
    // A full-page shot draws a pinned header at the top of the document, not over a window below it.
    if (!header) await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    let png = await page.screenshot({
      type: 'png',
      animations: 'disabled',
      fullPage: true,
      clip: { x: 0, y: from, width: VIEWPORT.width, height: site.height },
    });
    if (header) png = await sharp(png).composite([{ input: header, top: 0, left: 0 }]).png().toBuffer();

    if (rawDir) await sharp(png).resize(VIEWPORT.width).png().toFile(path.join(rawDir, `${site.slug}.png`));
    for (const width of WIDTHS) {
      const base = sharp(png).resize(width, Math.round((width * site.height) / VIEWPORT.width));
      await base.clone().avif({ quality: 45, effort: 7 }).toFile(path.join(outDir, `${site.slug}-${width}.avif`));
      await base.clone().webp({ quality: 70, effort: 6 }).toFile(path.join(outDir, `${site.slug}-${width}.webp`));
    }
    console.log(`captured ${site.slug}: ${VIEWPORT.width}x${site.height} from y=${from}`);
    await context.close();
  }
} finally {
  await browser.close();
}
