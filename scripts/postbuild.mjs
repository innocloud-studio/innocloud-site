#!/usr/bin/env node
// Turns Next's export in out/ into the shipped site:
//   1. removes the framework runtime (every page is a server component, so nothing hydrates),
//   2. applies the environment's indexing rules,
//   3. writes robots.txt, and for production sitemap.xml and llms.txt, and keeps the IndexNow key file.
// NEXT_PUBLIC_SITE_ENV=production is the only value that produces an indexable site.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ORIGIN = 'https://innocloud.com';
const NOINDEX = 'X-Robots-Tag: noindex, nofollow';
/** Same shape scripts/ping-indexnow.mjs looks for in public/. */
const INDEXNOW_KEY_FILE = /^[a-f0-9]{32}\.txt$/;

/**
 * Keeps JSON-LD data blocks, our own /form.js and /studio.js, and the Cloudflare Web Analytics beacon;
 * drops every other script and script preload.
 */
export function stripRuntime(html) {
  return html
    .replace(/<script\b([^>]*)>[\s\S]*?<\/script>/g, (tag, attrs) =>
      /type="application\/ld\+json"/.test(attrs) ||
      /\ssrc="\/(form|studio)\.js"/.test(attrs) ||
      /\ssrc="https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js"/.test(attrs)
        ? tag
        : '',
    )
    .replace(/<link\b[^>]*\b(?:rel="modulepreload"|as="script")[^>]*>/g, '');
}

/** True when a `/*` block in a _headers file already sends noindex. */
export function hasGlobalNoindex(headers) {
  let pathRule = '';
  return headers.split(/\r?\n/).some((line) => {
    if (line.trim() === '' || line.trim().startsWith('#')) return false;
    if (!/^\s/.test(line)) pathRule = line.trim();
    return pathRule === '/*' && /^\s+X-Robots-Tag:.*noindex/i.test(line);
  });
}

export function sitemap(routes) {
  const urls = routes.map((route) => `  <url><loc>${ORIGIN}${route}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

/** `'use client'` would compile and then silently do nothing once the runtime is gone. */
function assertNoClientComponents(root) {
  const offenders = ['app', 'components', 'lib']
    .flatMap((dir) => walk(path.join(root, dir)))
    .filter((file) => /\.[jt]sx?$/.test(file) && /^\s*['"]use client['"]/m.test(fs.readFileSync(file, 'utf8')));
  if (offenders.length) {
    throw new Error(`This site ships no framework runtime. Move client behavior to public/studio.js or public/form.js:\n${offenders.join('\n')}`);
  }
}

export function postbuild(root, env) {
  const out = path.join(root, 'out');
  const production = env === 'production';
  assertNoClientComponents(root);

  // Next's internal not-found route duplicates 404.html.
  fs.rmSync(path.join(out, '_not-found'), { recursive: true, force: true });
  fs.rmSync(path.join(out, '_not-found.html'), { force: true });

  const routes = [];
  for (const file of walk(out)) {
    const rel = path.relative(out, file).split(path.sep).join('/');
    // Router payloads and client chunks: nothing references them once the runtime is stripped.
    // The root-level IndexNow key file (public/<32 hex>.txt) is not a payload: search engines fetch it to verify
    // ownership, so production keeps it. `rel` has no slash at the root, which keeps nested look-alikes out.
    const isIndexNowKey = production && INDEXNOW_KEY_FILE.test(rel);
    const isPayload = rel.endsWith('.txt') && rel !== 'robots.txt' && rel !== 'llms.txt' && !isIndexNowKey;
    const isChunk = rel.startsWith('_next/') && /\.js(\.map)?$/.test(rel);
    if (isPayload || isChunk) {
      fs.rmSync(file);
      continue;
    }
    if (!rel.endsWith('.html')) continue;
    const html = stripRuntime(fs.readFileSync(file, 'utf8'));
    if (/<template id="B:|<div hidden id="S:/.test(html)) {
      throw new Error(`${rel} contains a streaming placeholder that only the React runtime can fill.`);
    }
    fs.writeFileSync(file, html);
    if (rel !== '404.html') routes.push(rel === 'index.html' ? '/' : `/${rel.replace(/\.html$/, '')}`);
  }
  // Remove directories the payload cleanup left empty.
  for (const entry of fs.readdirSync(out, { withFileTypes: true })) {
    const full = path.join(out, entry.name);
    if (entry.isDirectory() && walk(full).length === 0) fs.rmSync(full, { recursive: true });
  }

  const headersPath = path.join(out, '_headers');
  let headers = fs.readFileSync(headersPath, 'utf8');
  if (production) {
    if (hasGlobalNoindex(headers)) throw new Error('Production build would be noindexed: remove the /* noindex rule from public/_headers.');
    fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
    fs.writeFileSync(path.join(out, 'sitemap.xml'), sitemap(routes.sort()));
    fs.copyFileSync(path.join(root, 'content', 'llms.txt'), path.join(out, 'llms.txt'));
  } else {
    if (!hasGlobalNoindex(headers)) headers += `\n# Preview build: keep it out of search engines.\n/*\n  ${NOINDEX}\n`;
    fs.writeFileSync(headersPath, headers);
    fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
  }
  return routes;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const env = process.env.NEXT_PUBLIC_SITE_ENV === 'production' ? 'production' : 'preview';
  const routes = postbuild(root, env);
  console.log(`postbuild: ${env} site, ${routes.length} routes (${routes.join(' ')})`);
}
