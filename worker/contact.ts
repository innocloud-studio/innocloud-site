import { PROJECT_TYPES, SITE } from '../lib/site';
import type { Env } from './env';
import { timedFetch } from './http';
import { log } from './log';
import { sendInquiryEmail, type Inquiry } from './mailer';
import { createRateLimiter } from './rate-limit';
import { json, redirect } from './respond';

const MAX_BODY_BYTES = 16 * 1024;
const WINDOW_MS = 10 * 60 * 1000;
const allow = createRateLimiter(5, WINDOW_MS);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_US = `Please email ${SITE.email}.`;

/** Strict: the browser must say the request came from this very origin. */
function isSameOrigin(request: Request): boolean {
  return request.headers.get('Origin') === new URL(request.url).origin;
}

/** Reads the body, giving up as soon as it passes the limit whatever Content-Length claimed. */
async function readBody(request: Request): Promise<string | null> {
  const reader = request.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

function parse(raw: string, isForm: boolean): Record<string, unknown> | null {
  if (isForm) return Object.fromEntries(new URLSearchParams(raw));
  try {
    const value: unknown = JSON.parse(raw);
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** A single line: control characters (and so header injection) become spaces. */
const line = (value: unknown) =>
  typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim() : '';

function validate(body: Record<string, unknown>): { inquiry: Inquiry; fields: string[] } {
  const inquiry: Inquiry = {
    name: line(body.name),
    email: line(body.email),
    business: line(body.business),
    projectType: line(body.projectType) || 'not-sure',
    message: typeof body.message === 'string' ? body.message.replace(/\r\n?/g, '\n').trim() : '',
  };
  const ok = {
    name: inquiry.name.length >= 2 && inquiry.name.length <= 120,
    email: inquiry.email.length <= 200 && EMAIL.test(inquiry.email),
    business: inquiry.business.length <= 150,
    projectType: PROJECT_TYPES.some((type) => type.value === inquiry.projectType),
    message: inquiry.message.length >= 10 && inquiry.message.length <= 4000,
  };
  return { inquiry, fields: Object.entries(ok).filter(([, valid]) => !valid).map(([field]) => field) };
}

/** null when the check could not be made. */
async function verifyTurnstile(secret: string, token: string, ip: string): Promise<boolean | null> {
  try {
    const response = await timedFetch('turnstile', 'https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
    });
    return ((await response.json()) as { success?: boolean }).success === true;
  } catch {
    return null;
  }
}

export async function handleContact(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return json({ ok: false, code: 'method_not_allowed' }, 405, { Allow: 'POST' });
  if (!isSameOrigin(request)) return json({ ok: false, code: 'bad_origin' }, 403);

  const type = (request.headers.get('Content-Type') ?? '').split(';')[0]!.trim().toLowerCase();
  const isForm = type === 'application/x-www-form-urlencoded';
  if (!isForm && type !== 'application/json') return json({ ok: false, code: 'unsupported_type' }, 415);

  /** A browser posting the plain form gets a page back; the script gets JSON. */
  const reply = (status: number, hash: string, body: object, headers?: Record<string, string>) =>
    isForm ? redirect(`/contact#${hash}`) : json(body, status, headers);
  // Logs carry the outcome and Cloudflare's request ID, never the visitor's name, email, message or IP address.
  const ray = request.headers.get('CF-Ray') ?? undefined;
  const refuse = (status: number, code: string, message: string, extra: object = {}, headers?: Record<string, string>) => {
    log(status >= 500 ? 'error' : 'warn', 'contact.refused', { code, status, ray });
    return reply(status, status === 400 ? 'invalid' : 'not-sent', { ok: false, code, message, ...extra }, headers);
  };

  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  const window = allow(ip);
  const binding = env.CONTACT_LIMITER ? await env.CONTACT_LIMITER.limit({ key: ip }).catch(() => null) : null;
  if (!window.allowed || binding?.success === false) {
    return refuse(429, 'rate_limited', `Too many attempts. Wait a few minutes, or email ${SITE.email}.`, {}, {
      'Retry-After': String(window.retryAfter || 60),
    });
  }

  const raw = await readBody(request);
  if (raw === null) return refuse(413, 'too_large', `That message is too long to send here. ${EMAIL_US}`);
  const body = parse(raw, isForm);
  if (!body) return refuse(400, 'bad_request', `We could not read that submission. ${EMAIL_US}`);

  // Honeypot: tell the bot it worked and do nothing.
  if (line(body.fax)) {
    log('info', 'contact.honeypot', { ray });
    return reply(200, 'sent', { ok: true });
  }

  const { inquiry, fields } = validate(body);
  if (fields.length) return refuse(400, 'invalid', 'Please fix the highlighted fields.', { fields });

  if (env.TURNSTILE_SECRET_KEY) {
    const token = line(body['cf-turnstile-response']);
    const passed = token ? await verifyTurnstile(env.TURNSTILE_SECRET_KEY, token, ip) : false;
    if (passed === null) return refuse(502, 'verification_unavailable', `We could not run the spam check. ${EMAIL_US}`);
    if (!passed) return refuse(403, 'verification_failed', `The spam check did not pass. Try again, or email ${SITE.email}.`);
  }

  const delivery = await sendInquiryEmail(inquiry, env);
  if (delivery.status === 'sent') {
    log('info', 'contact.sent', { ray });
    return reply(200, 'sent', { ok: true });
  }
  if (delivery.status === 'not_configured') {
    return refuse(503, 'delivery_not_enabled', `Online delivery is not switched on yet, so nothing was sent. ${EMAIL_US}`);
  }
  return refuse(502, 'delivery_failed', `Your message was not sent. ${EMAIL_US}`);
}
