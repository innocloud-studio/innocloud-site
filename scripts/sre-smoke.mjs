#!/usr/bin/env node
// Read-only smoke test: after a production deploy, against a pull-request preview, after a rollback, and against
// `wrangler dev`. Node 22, no dependencies. It never sends an inquiry: the contact probe is a text/plain POST that
// the Worker refuses with 415 before it reads the body, so no limiter, Turnstile or mail is touched.
//
//   node scripts/sre-smoke.mjs --base https://example.com [--profile production|preview|local]
//        [--alias name] [--expect-tag <git sha>] [--www] [--json out.json]
//
// Profiles
//   production  the live site: indexable, sitemap listed, HSTS of at least a year.
//   preview     a pull-request Worker: noindex, robots disallows everything, no sitemap.
//   local       `wrangler dev --env production` on this machine: HSTS is skipped and the sitemap is checked by path.
//
// The base URL is never printed. Output names the target by --alias only, so public CI logs carry no hostname.
import { writeFileSync } from 'node:fs';

const TIMEOUT_MS = 10_000;
const RETRY_DELAY_MS = Number(process.env.SRE_RETRY_DELAY_MS ?? 15_000);
const MIN_HSTS_SECONDS = 31_536_000;
const REQUIRED_PAGES = ['/privacy', '/contact'];
const SHA = /^[0-9a-f]{7,40}$/;

function parseArgs(argv) {
  const o = { profile: 'production', alias: 'target', www: false, json: undefined, expectTag: undefined };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--base') o.base = next();
    else if (a === '--profile') o.profile = next();
    else if (a === '--alias') o.alias = next();
    else if (a === '--www') o.www = true;
    else if (a === '--expect-tag') o.expectTag = next();
    else if (a === '--json') o.json = next();
    else throw new Error('unknown argument ' + a);
  }
  if (!o.base) throw new Error('--base is required');
  if (!['production', 'preview', 'local'].includes(o.profile)) throw new Error('--profile must be production, preview or local');
  if (o.expectTag && !SHA.test(o.expectTag)) throw new Error('--expect-tag must be a git SHA');
  o.base = o.base.replace(/\/+$/, '');
  return o;
}

const opts = parseArgs(process.argv.slice(2));
const origin = new URL(opts.base).origin;

function get(path, init = {}) {
  return fetch(path.startsWith('http') ? path : opts.base + path, {
    redirect: 'follow',
    ...init,
    headers: { 'User-Agent': 'sre-smoke/1', ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

/** A directive's value list from a Content-Security-Policy string. */
const directive = (csp, name) => new RegExp(`(?:^|;)\\s*${name}\\s+([^;]*)`, 'i').exec(csp)?.[1].trim().split(/\s+/) ?? null;

/** Each check returns failure strings; an empty list is a pass. Failures never include a hostname. */
function securityHeaders(res, where, { page }) {
  const f = [];
  const h = (k) => res.headers.get(k) ?? '';
  const hsts = /max-age=(\d+)/i.exec(h('strict-transport-security'));
  if (opts.profile !== 'local') {
    if (!hsts || Number(hsts[1]) < MIN_HSTS_SECONDS) f.push(where + ': HSTS missing or max-age below 1 year');
    else if (!/includesubdomains/i.test(h('strict-transport-security'))) f.push(where + ': HSTS lacks includeSubDomains');
  }
  const csp = h('content-security-policy');
  if (!csp) f.push(where + ': Content-Security-Policy missing');
  else {
    if (!/frame-ancestors\s+'none'/i.test(csp)) f.push(where + ": CSP lacks frame-ancestors 'none'");
    // The site ships no inline script, so script-src must stay free of 'unsafe-inline', 'unsafe-eval' and wildcards.
    if (page) {
      const scripts = directive(csp, 'script-src');
      if (!scripts) f.push(where + ': CSP has no script-src');
      else if (scripts.some((s) => /^'unsafe-(inline|eval)'$|^\*$|^https?:$/i.test(s))) f.push(where + ': script-src allows inline, eval or a wildcard');
    }
  }
  if (h('x-content-type-options').toLowerCase() !== 'nosniff') f.push(where + ': X-Content-Type-Options is not nosniff');
  if (!h('referrer-policy')) f.push(where + ': Referrer-Policy missing');
  if (page && !h('permissions-policy')) f.push(where + ': Permissions-Policy missing');
  if (h('x-frame-options').toUpperCase() !== 'DENY') f.push(where + ': X-Frame-Options is not DENY');
  return f;
}

const checks = {
  async home() {
    const res = await get('/');
    const f = [];
    if (res.status !== 200) f.push('/ answered ' + res.status);
    if (!(res.headers.get('content-type') ?? '').includes('text/html')) f.push('/ is not text/html');
    f.push(...securityHeaders(res, '/', { page: true }));
    const robots = res.headers.get('x-robots-tag') ?? '';
    if (opts.profile === 'preview' && !/noindex/i.test(robots)) f.push('/ lacks X-Robots-Tag noindex (preview)');
    if (opts.profile === 'production' && /noindex/i.test(robots)) f.push('/ is noindex in production');
    await res.body?.cancel();
    return f;
  },
  async pages() {
    const f = [];
    for (const path of REQUIRED_PAGES) {
      const res = await get(path);
      if (res.status !== 200) f.push(path + ' answered ' + res.status);
      await res.body?.cancel();
    }
    return f;
  },
  async robots() {
    const res = await get('/robots.txt');
    if (res.status !== 200) return ['/robots.txt answered ' + res.status];
    const text = await res.text();
    const f = [];
    const sitemapLine = /^sitemap:\s*(\S+)/im.exec(text);
    if (opts.profile === 'preview') {
      if (!/^disallow:\s*\/\s*$/im.test(text)) f.push('/robots.txt does not disallow everything (preview)');
      return f;
    }
    if (/^disallow:\s*\/\s*$/im.test(text)) f.push('/robots.txt disallows everything');
    if (!sitemapLine) f.push('/robots.txt has no Sitemap line');
    else if (opts.profile === 'production' && sitemapLine[1] !== origin + '/sitemap.xml') f.push('/robots.txt Sitemap line points at another URL');
    return f;
  },
  async sitemap() {
    const res = await get('/sitemap.xml');
    if (opts.profile === 'preview') {
      await res.body?.cancel();
      return res.status === 404 ? [] : ['/sitemap.xml exists in a preview (answered ' + res.status + ')'];
    }
    if (res.status !== 200) return ['/sitemap.xml answered ' + res.status];
    const text = await res.text();
    if (!text.includes('<urlset')) return ['/sitemap.xml has no <urlset>'];
    const locs = [...text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
    if (locs.length === 0) return ['/sitemap.xml lists no URLs'];
    const f = [];
    for (const loc of locs) {
      const url = new URL(loc);
      if (opts.profile === 'production' && url.origin !== origin) {
        f.push('sitemap lists a URL on another origin');
        continue;
      }
      const page = await get(url.pathname);
      if (page.status !== 200) f.push('sitemap URL ' + url.pathname + ' answered ' + page.status);
      await page.body?.cancel();
    }
    return f;
  },
  async health() {
    const res = await get('/api/health');
    const f = securityHeaders(res, '/api/health', { page: false });
    if (res.status !== 200) f.push('/api/health answered ' + res.status);
    if (!/no-store/.test(res.headers.get('cache-control') ?? '')) f.push('/api/health is cacheable');
    let body = {};
    try {
      body = await res.json();
    } catch {
      f.push('/api/health is not JSON');
    }
    if (body.ok !== true) f.push('/api/health ok is ' + JSON.stringify(body.ok ?? null));
    if (opts.profile !== 'local' && !SHA.test(String(body.commit ?? ''))) f.push('/api/health reports no commit (deploy without --var COMMIT_SHA?)');
    if (opts.expectTag && body.commit !== opts.expectTag) f.push('/api/health serves another version than the one just deployed');
    return f;
  },
  async contact() {
    // The Worker checks method and Origin, then the content type. text/plain is refused with 415 before the body is
    // read, so a 415 proves the route is wired and the origin rule holds, and nothing is sent anywhere.
    const res = await get('/api/contact', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'text/plain' }, body: 'sre-probe' });
    let code;
    try {
      code = (await res.json()).code;
    } catch {
      code = undefined;
    }
    return res.status === 415 && code === 'unsupported_type' ? [] : ['POST /api/contact probe answered ' + res.status + ' ' + (code ?? '') + ', expected 415 unsupported_type'];
  },
  async apiNotFound() {
    const res = await get('/api/sre-probe-not-found');
    const f = securityHeaders(res, '/api/<unknown>', { page: false });
    if (res.status !== 404) f.push('unknown /api path answered ' + res.status + ', expected 404');
    await res.body?.cancel();
    return f;
  },
  async www() {
    const host = new URL(origin).hostname;
    const res = await fetch('https://www.' + host + '/', { redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS) });
    const loc = res.headers.get('location') ?? '';
    await res.body?.cancel();
    if (res.status !== 301 && res.status !== 308) return ['www answered ' + res.status + ', expected a permanent redirect'];
    return new URL(loc, 'https://www.' + host).origin === origin ? [] : ['www redirects somewhere other than the apex'];
  },
};

const plan = ['home', 'pages', 'robots', 'sitemap', 'health', 'contact', 'apiNotFound', ...(opts.www ? ['www'] : [])];

async function runOne(name) {
  try {
    return await checks[name]();
  } catch (e) {
    return [name + ': request failed (' + (e?.name === 'TimeoutError' ? 'timeout' : 'network') + ')'];
  }
}

const results = {};
for (const name of plan) results[name] = await runOne(name);
// One retry for failing checks only, after a pause, so a deploy still spreading or a dropped packet does not fail a run.
const failing = plan.filter((n) => results[n].length > 0);
if (failing.length > 0 && opts.profile !== 'local') {
  await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
  for (const name of failing) results[name] = await runOne(name);
}

const failures = plan.flatMap((n) => results[n].map((msg) => ({ check: n, msg })));
const summary = { alias: opts.alias, profile: opts.profile, checked: plan, ok: failures.length === 0, failures, at: new Date().toISOString() };
for (const n of plan) console.log((results[n].length ? 'FAIL ' : 'ok   ') + opts.alias + ' ' + n + (results[n].length ? ': ' + results[n].join('; ') : ''));
if (opts.json) writeFileSync(opts.json, JSON.stringify(summary, null, 2));
process.exit(summary.ok ? 0 : 1);
