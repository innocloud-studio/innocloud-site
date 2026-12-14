#!/usr/bin/env node
// Draws app/favicon.ico and app/apple-icon.png from app/icon.svg, the one source of the studio mark.
// Run by hand after changing the mark: node scripts/make-icons.mjs
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'app');
const svg = await readFile(path.join(app, 'icon.svg'), 'utf8');

const png = (source, size, box) =>
  sharp(Buffer.from(source), { density: (72 * size) / box })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer();

/** An ICO is a small directory followed by the images, which may be PNGs. */
function ico(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const at = 6 + 16 * i;
    header.writeUInt8(size, at);
    header.writeUInt8(size, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(data.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((image) => image.data)]);
}

const images = await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(svg, size, 32) })));
await writeFile(path.join(app, 'favicon.ico'), ico(images));

// iOS rounds the corners itself and paints transparency black, so the touch icon is a full square with a margin.
const square = svg
  .replace('viewBox="0 0 32 32"', 'viewBox="-4 -4 40 40"')
  .replace('<rect width="32" height="32" rx="7"', '<rect x="-4" y="-4" width="40" height="40"');
await writeFile(path.join(app, 'apple-icon.png'), await png(square, 180, 40));

console.log('wrote app/favicon.ico and app/apple-icon.png');
