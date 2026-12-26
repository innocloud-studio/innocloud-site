import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../../src/worker';
import type { Env } from '../../worker/env';
import { timedFetch } from '../../worker/http';
import { log } from '../../worker/log';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** Every line any console method received, parsed. */
function captureLogs() {
  const lines: string[] = [];
  for (const method of ['log', 'warn', 'error'] as const) vi.spyOn(console, method).mockImplementation((line: string) => void lines.push(line));
  return { lines, entries: () => lines.map((line) => JSON.parse(line) as Record<string, unknown>) };
}

describe('log', () => {
  it('writes one JSON line per event to the matching console method', () => {
    const info = vi.spyOn(console, 'log').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    log('info', 'a', { n: 1 });
    log('warn', 'b');
    log('error', 'c', { ok: false });
    expect(JSON.parse(info.mock.calls[0]![0] as string)).toEqual({ level: 'info', event: 'a', n: 1 });
    expect(JSON.parse(warn.mock.calls[0]![0] as string)).toEqual({ level: 'warn', event: 'b' });
    expect(JSON.parse(error.mock.calls[0]![0] as string)).toEqual({ level: 'error', event: 'c', ok: false });
  });

  it('leaves out undefined fields', () => {
    const { entries } = captureLogs();
    log('info', 'x', { ray: undefined, status: 200 });
    expect(entries()[0]).toEqual({ level: 'info', event: 'x', status: 200 });
  });
});

describe('timedFetch', () => {
  it('returns the response and logs label, status and duration but not the URL', async () => {
    const { entries } = captureLogs();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200 })));
    const response = await timedFetch('mail.webhook', 'https://hooks.example.org/secret-path', { method: 'POST' });
    expect(response.status).toBe(200);
    expect(entries()).toEqual([expect.objectContaining({ level: 'info', event: 'upstream', label: 'mail.webhook', status: 200, ms: expect.any(Number) })]);
    expect(JSON.stringify(entries())).not.toContain('secret-path');
  });

  it('logs a non-2xx answer as a warning and still returns it', async () => {
    const { entries } = captureLogs();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 422 })));
    expect((await timedFetch('mail.resend', 'https://api.resend.com/emails')).status).toBe(422);
    expect(entries()[0]).toMatchObject({ level: 'warn', status: 422 });
  });

  it('gives every call a deadline', async () => {
    captureLogs();
    const spy = vi.fn(async () => new Response('{}'));
    vi.stubGlobal('fetch', spy);
    await timedFetch('x', 'https://example.org');
    const init = (spy.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('aborts a hung call at the deadline and logs a timeout', async () => {
    const { entries } = captureLogs();
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => init.signal!.addEventListener('abort', () => reject(init.signal!.reason)))),
    );
    await expect(timedFetch('turnstile', 'https://challenges.cloudflare.com/x', {}, 20)).rejects.toMatchObject({ name: 'TimeoutError' });
    expect(entries()[0]).toMatchObject({ level: 'error', event: 'upstream', label: 'turnstile', outcome: 'timeout' });
  });

  it('logs a network failure and rethrows it', async () => {
    const { entries } = captureLogs();
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('network down'))));
    await expect(timedFetch('mail.resend', 'https://api.resend.com/emails')).rejects.toThrow('network down');
    expect(entries()[0]).toMatchObject({ level: 'error', outcome: 'network_error' });
  });
});

describe('POST /api/contact logging', () => {
  const VISITOR = {
    name: 'Ada Lovelace',
    email: 'ada@example.org',
    business: 'Analytical Engines',
    projectType: 'custom-build',
    message: 'We need a new website for our workshop.',
  };
  const IP = '198.51.100.77';
  const env = (extra: Partial<Env> = {}): Env => ({ ASSETS: { fetch: async () => new Response('asset') }, ...extra });
  const post = (body: object, extra: Partial<Env> = {}) =>
    worker.fetch(
      new Request('https://innocloud.com/api/contact', {
        method: 'POST',
        headers: { Origin: 'https://innocloud.com', 'Content-Type': 'application/json', 'CF-Connecting-IP': IP, 'CF-Ray': 'abc123-IAD' },
        body: JSON.stringify(body),
      }),
      env(extra),
    );
  const MAIL = { RESEND_API_KEY: 'test-only-key', CONTACT_TO_EMAIL: 'inbox@example.org' };

  it('logs the outcome and the request ID, and nothing the visitor typed, for every path', async () => {
    const { lines, entries } = captureLogs();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200 })));
    await post(VISITOR, MAIL); // sent
    await post({ ...VISITOR, email: 'nope' }, MAIL); // invalid
    await post(VISITOR); // delivery not enabled
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500 })));
    await post(VISITOR, MAIL); // provider failure
    await post({ ...VISITOR, fax: 'bot' }, MAIL); // honeypot

    const events = entries().map((entry) => `${entry.event}${entry.code ? `:${entry.code}` : ''}`);
    expect(events).toEqual(
      expect.arrayContaining(['upstream', 'contact.sent', 'contact.refused:invalid', 'contact.refused:delivery_not_enabled', 'contact.refused:delivery_failed', 'contact.honeypot']),
    );
    expect(entries().find((entry) => entry.event === 'contact.sent')).toMatchObject({ ray: 'abc123-IAD' });

    const everything = lines.join('\n');
    for (const secret of [VISITOR.name, VISITOR.email, VISITOR.message, VISITOR.business, IP, MAIL.RESEND_API_KEY, MAIL.CONTACT_TO_EMAIL, 'api.resend.com']) {
      expect(everything, `logs must not contain ${secret}`).not.toContain(secret);
    }
  });
});
