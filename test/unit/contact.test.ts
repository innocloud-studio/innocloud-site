import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../../src/worker';
import type { Env } from '../../worker/env';

const ORIGIN = 'https://innocloud.com';
const VALID = {
  name: 'Ada Lovelace',
  email: 'ada@example.org',
  business: 'Analytical Engines',
  projectType: 'custom-build',
  message: 'We need a new website for our workshop.',
};
const MAIL = { RESEND_API_KEY: 'test-only-key', CONTACT_TO_EMAIL: 'inbox@example.org' };

let ip = 0;
/** A fresh address per request unless a test is about rate limiting. */
const nextIp = () => `203.0.113.${(ip += 1)}`;

function env(extra: Partial<Env> = {}): Env {
  return { ASSETS: { fetch: async () => new Response('asset') }, ...extra };
}

interface Options {
  body?: unknown;
  raw?: string;
  headers?: Record<string, string | null>;
  method?: string;
  path?: string;
}

function request({ body = VALID, raw, headers = {}, method = 'POST', path = '/api/contact' }: Options = {}) {
  const merged = new Headers({ Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': nextIp() });
  for (const [name, value] of Object.entries(headers)) {
    if (value === null) merged.delete(name);
    else merged.set(name, value);
  }
  return new Request(`${ORIGIN}${path}`, { method, headers: merged, body: method === 'GET' ? undefined : (raw ?? JSON.stringify(body)) });
}

const send = (options?: Options, extra?: Partial<Env>) => worker.fetch(request(options), env(extra));

/** Stands in for the two services the Worker calls; everything else is the real code. */
function stubServices({ turnstile = true, resend = 200 } = {}) {
  const spy = vi.fn(async (input: string | URL | Request) =>
    String(input).includes('siteverify') ? Response.json({ success: turnstile }) : new Response('{}', { status: resend }),
  );
  vi.stubGlobal('fetch', spy);
  return spy;
}

afterEach(() => vi.unstubAllGlobals());

describe('POST /api/contact without a mail provider', () => {
  it('validates, then says plainly that nothing was sent and where to write', async () => {
    const calls = stubServices();
    const response = await send();
    const result = (await response.json()) as { ok: boolean; code: string; message: string };
    expect(response.status).toBe(503);
    expect(result).toMatchObject({ ok: false, code: 'delivery_not_enabled' });
    expect(result.message).toContain('zeke@innocloud.com');
    expect(calls).not.toHaveBeenCalled();
  });

  it('still rejects bad input before reporting on delivery', async () => {
    const response = await send({ body: { ...VALID, email: 'nope' } });
    expect(response.status).toBe(400);
  });
});

describe('POST /api/contact with a mail provider', () => {
  it('delivers and answers ok', async () => {
    const calls = stubServices();
    const response = await send({}, MAIL);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(calls).toHaveBeenCalledOnce();
  });

  it('reports a provider failure as not sent', async () => {
    stubServices({ resend: 422 });
    const response = await send({}, MAIL);
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ ok: false, code: 'delivery_failed' });
  });
});

describe('same-origin check', () => {
  it.each([
    ['another site', { Origin: 'https://evil.example' }],
    ['an opaque origin', { Origin: 'null' }],
    ['no Origin header', { Origin: null }],
    ['a look-alike host', { Origin: 'https://innocloud.com.evil.example' }],
    ['a plain-http origin', { Origin: 'http://innocloud.com' }],
  ])('rejects %s', async (_label, headers) => {
    const calls = stubServices();
    const response = await send({ headers }, MAIL);
    expect(response.status).toBe(403);
    expect(calls).not.toHaveBeenCalled();
  });
});

describe('request shape', () => {
  it('allows only POST', async () => {
    const response = await send({ method: 'GET' });
    expect(response.status).toBe(405);
    expect(response.headers.get('Allow')).toBe('POST');
  });

  it('refuses other content types', async () => {
    const response = await send({ headers: { 'Content-Type': 'text/plain' } });
    expect(response.status).toBe(415);
  });

  it('refuses an oversized body, whatever Content-Length claims', async () => {
    const response = await send({ raw: JSON.stringify({ ...VALID, message: 'x'.repeat(20_000) }) });
    expect(response.status).toBe(413);
  });

  it.each([['{not json'], ['null'], ['[1,2]'], ['"text"']])('answers 400 to the body %s', async (raw) => {
    const response = await send({ raw });
    expect(response.status).toBe(400);
  });
});

describe('validation', () => {
  it.each([
    ['name', { name: 'A' }],
    ['email', { email: 'a@b' }],
    ['email', { email: 'two@at@example.org' }],
    ['message', { message: 'short' }],
    ['message', { message: 'x'.repeat(4001) }],
    ['projectType', { projectType: 'free-stuff' }],
    ['name', { name: { toString: 'no' } }],
  ])('names the field that failed: %s', async (field, patch) => {
    stubServices();
    const response = await send({ body: { ...VALID, ...patch } }, MAIL);
    expect(response.status).toBe(400);
    expect(((await response.json()) as { fields: string[] }).fields).toContain(field);
  });

  it('accepts an omitted organization and project type', async () => {
    stubServices();
    const response = await send({ body: { name: VALID.name, email: VALID.email, message: VALID.message } }, MAIL);
    expect(response.status).toBe(200);
  });

  it('keeps newlines out of the fields that reach the email subject and reply-to', async () => {
    const calls = stubServices();
    await send({ body: { ...VALID, name: 'Ada\r\nBcc: victim@example.org' } }, MAIL);
    const sent = JSON.parse((calls.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(sent.subject).not.toMatch(/[\r\n]/);
  });
});

describe('honeypot', () => {
  it('answers a bot as if it worked and sends nothing', async () => {
    const calls = stubServices();
    const response = await send({ body: { ...VALID, fax: '555' } }, MAIL);
    expect(response.status).toBe(200);
    expect(calls).not.toHaveBeenCalled();
  });
});

describe('rate limit', () => {
  it('stops the sixth attempt from one address and leaves others alone', async () => {
    const headers = { 'CF-Connecting-IP': '198.51.100.7' };
    for (let i = 0; i < 5; i += 1) expect((await send({ headers })).status).toBe(503);
    const blocked = await send({ headers });
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect((await send()).status).toBe(503);
  });

  it('also honours the Cloudflare rate limit binding', async () => {
    const response = await send({}, { CONTACT_LIMITER: { limit: async () => ({ success: false }) } });
    expect(response.status).toBe(429);
  });
});

describe('Turnstile', () => {
  const secret = { TURNSTILE_SECRET_KEY: 'test-only-secret', ...MAIL };
  const withToken = { body: { ...VALID, 'cf-turnstile-response': 'token' } };

  it('is not called when no secret is configured', async () => {
    const calls = stubServices();
    await send(withToken, MAIL);
    expect(calls.mock.calls.map(([url]) => String(url)).join()).not.toContain('siteverify');
  });

  it('rejects a missing token', async () => {
    const calls = stubServices();
    expect((await send({}, secret)).status).toBe(403);
    expect(calls).not.toHaveBeenCalled();
  });

  it('rejects a failed check', async () => {
    stubServices({ turnstile: false });
    expect((await send(withToken, secret)).status).toBe(403);
  });

  it('delivers after a passed check', async () => {
    stubServices();
    expect((await send(withToken, secret)).status).toBe(200);
  });

  it('does not crash when the check cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('offline'))));
    const response = await send(withToken, secret);
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ ok: false, code: 'verification_unavailable' });
  });
});

describe('form posts without JavaScript', () => {
  const form = (fields: Record<string, string>) => ({
    raw: new URLSearchParams(fields).toString(),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'text/html' },
  });

  it.each([
    ['#not-sent', VALID, {}],
    ['#sent', VALID, MAIL],
    ['#invalid', { ...VALID, email: 'nope' }, MAIL],
  ])('redirects back to /contact%s', async (hash, fields, extra) => {
    stubServices();
    const response = await send(form(fields), extra);
    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe(`/contact${hash}`);
  });
});

describe('every Worker response', () => {
  it.each([
    ['a success', {}, MAIL],
    ['a rejection', { headers: { Origin: 'https://evil.example' } }, {}],
    ['an unknown API path', { path: '/api/nothing' }, {}],
    ['a redirect', { raw: '', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'text/html' } }, {}],
  ])('carries the security headers: %s', async (_label, options, extra) => {
    stubServices();
    const response = await send(options, extra);
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  });

  it('passes non-API requests to the static assets', async () => {
    const response = await worker.fetch(new Request(`${ORIGIN}/work`), env());
    expect(await response.text()).toBe('asset');
  });
});
