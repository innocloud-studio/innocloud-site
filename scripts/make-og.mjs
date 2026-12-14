#!/usr/bin/env node
// Draws the social sharing card (public/og.png, 1200x630) in the studio's own type and colours.
// Run by hand after changing the headline: node scripts/make-og.mjs
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const font = async (file) =>
  `data:font/woff2;base64,${(await readFile(path.join(root, 'node_modules', file))).toString('base64')}`;
const caslon = await font('@fontsource/libre-caslon-display/files/libre-caslon-display-latin-400-normal.woff2');
const mono = await font('@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2');

const html = `<!doctype html><style>
  @font-face { font-family: caslon; src: url(${caslon}); }
  @font-face { font-family: plexmono; src: url(${mono}); }
  body { margin: 0; width: 1200px; height: 630px; box-sizing: border-box; padding: 72px; background: #f3efe6; color: #1a1815;
    display: flex; flex-direction: column; justify-content: space-between; font-family: plexmono; }
  .top, .bottom { display: flex; justify-content: space-between; font-size: 24px; letter-spacing: 0.04em; }
  .bottom { border-top: 1px solid #1a1815; padding-top: 24px; }
  h1 { margin: 0; font: 400 108px/1.02 caslon; letter-spacing: -0.022em; max-width: 960px; }
  .rule { width: 160px; height: 10px; background: #a93418; }
</style>
<div class="top"><span style="font: 400 40px caslon">InnoCloud</span><div class="rule"></div></div>
<h1>Websites built by hand, made to last.</h1>
<div class="bottom"><span>Zeke &amp; Dad’s Web Studio</span><span>Pittsburgh, PA · innocloud.com</span></div>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
const png = await page.screenshot({ type: 'png' });
await browser.close();
await sharp(png).png({ palette: true, compressionLevel: 9 }).toFile(path.join(root, 'public', 'og.png'));
console.log('wrote public/og.png');
