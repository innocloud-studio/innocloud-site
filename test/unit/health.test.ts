import { describe, expect, it } from 'vitest';
import worker from '../../src/worker';
import type { Env } from '../../worker/env';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const env = (extra: Partial<Env> = {}): Env => ({ ASSETS: { fetch: async () => new Response('asset') }, ...extra });
const call = (method = 'GET', extra: Partial<Env> = {}) =>
  worker.fetch(new Request('https://innocloud.com/api/health', { method }), env(extra));

describe('/api/health', () => {
  it('answers 200 with the deployed commit', async () => {
    const response = await call('GET', { COMMIT_SHA: SHA });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, commit: SHA });
  });

  it('says "unknown" when no commit was passed', async () => {
    expect(await (await call()).json()).toEqual({ ok: true, commit: 'unknown' });
  });

  it('never echoes a value that is not a git SHA', async () => {
    const response = await call('GET', { COMMIT_SHA: '<script>alert(1)</script>' });
    expect(await response.json()).toEqual({ ok: true, commit: 'unknown' });
  });

  it('is never cached or indexed, and carries the Worker security headers', async () => {
    const { headers } = await call();
    expect(headers.get('Cache-Control')).toBe('no-store');
    expect(headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(headers.get('Content-Security-Policy')).toBe("default-src 'none'; frame-ancestors 'none'");
  });

  it('answers HEAD', async () => {
    expect((await call('HEAD')).status).toBe(200);
  });

  it('refuses other methods', async () => {
    const response = await call('POST');
    expect(response.status).toBe(405);
    expect(response.headers.get('Allow')).toBe('GET, HEAD');
  });

  it('reveals nothing about configuration', async () => {
    const body = await (await call('GET', { COMMIT_SHA: SHA, RESEND_API_KEY: 'test-only-key', CONTACT_TO_EMAIL: 'inbox@example.org' })).text();
    expect(body).not.toMatch(/test-only-key|inbox@example\.org/);
    expect(Object.keys(JSON.parse(body)).sort()).toEqual(['commit', 'ok']);
  });
});
