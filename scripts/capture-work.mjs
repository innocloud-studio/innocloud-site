#!/usr/bin/env node
// Captures the live previews shown in "Selected work" and writes responsive AVIF + WebP.
//
//   npm run capture:work                     all sites
//   npm run capture:work -- boazfishing      one site
//
// Needs a Chromium for Playwright (`npx playwright install chromium`). CI never runs this:
// the images are committed. LOOK at every capture before committing it (people, popups, dates).
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'work');
const VIEWPORT = { width: 1280, height: 800 };
const WIDTHS = [640, 1280];

/**
 * `prepare` runs in the page before the shot: scroll somewhere, close a popup, hide an element.
 * Keep identifiable people, above all children, out of frame.
 *
 * Dragon's Den is left out on purpose: its photo releases are unconfirmed and this repository is
 * public. Its entry has `shot: null` in lib/work.ts and shows a typographic card instead.
 */
const SITES = [
  { slug: 'totalproperty', url: 'https://totalproperty.innocloud.net/' },
  { slug: 'charlestoncoptic', url: 'https://charlestoncoptic.innocloud.net/' },
  // Show the booking section: it is all interface. The offset frames the form.
  {
    slug: 'boazfishing',
    url: 'https://boazfishing.innocloud.net/',
    prepare: async (page) => {
      await page.locator('#book').evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 30));
    },
  },
  { slug: 'mariam', url: 'https://mariam.innocloud.net/' },
];

const only = process.argv.slice(2);
const rawDir = process.env.CAPTURE_RAW_DIR;

const browser = await chromium.launch();
await mkdir(outDir, { recursive: true });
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
    if (site.prepare) await site.prepare(page);
    await page.waitForTimeout(1200);
    const png = await page.screenshot({ type: 'png', animations: 'disabled' });
    if (rawDir) await sharp(png).resize(VIEWPORT.width).png().toFile(path.join(rawDir, `${site.slug}.png`));
    for (const width of WIDTHS) {
      const base = sharp(png).resize(width, Math.round((width * VIEWPORT.height) / VIEWPORT.width));
      await base.clone().avif({ quality: 52, effort: 6 }).toFile(path.join(outDir, `${site.slug}-${width}.avif`));
      await base.clone().webp({ quality: 78 }).toFile(path.join(outDir, `${site.slug}-${width}.webp`));
    }
    console.log(`captured ${site.slug}`);
    await context.close();
  }
} finally {
  await browser.close();
}
