import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendInquiryEmail, type Inquiry } from '../../worker/mailer';

const inquiry: Inquiry = {
  name: 'Ada Lovelace',
  email: 'ada@example.org',
  business: '',
  projectType: 'managed-care',
  message: 'Please look after our site.',
};
const resend = { RESEND_API_KEY: 'test-only-key', CONTACT_TO_EMAIL: 'inbox@example.org' };

function stubFetch(status = 200) {
  const spy = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => new Response('{}', { status }));
  vi.stubGlobal('fetch', spy);
  return spy;
}
const sent = (spy: ReturnType<typeof stubFetch>) => {
  const [url, init] = spy.mock.calls[0]!;
  return { url, headers: new Headers(init.headers), body: JSON.parse(init.body as string) };
};

afterEach(() => vi.unstubAllGlobals());

describe('sendInquiryEmail', () => {
  it.each([[{}], [{ RESEND_API_KEY: 'test-only-key' }], [{ CONTACT_TO_EMAIL: 'inbox@example.org' }]])(
    'reports not_configured and calls nothing for %o',
    async (env) => {
      const spy = stubFetch();
      expect(await sendInquiryEmail(inquiry, env)).toEqual({ status: 'not_configured' });
      expect(spy).not.toHaveBeenCalled();
    },
  );

  it('sends through Resend with the visitor as reply-to', async () => {
    const spy = stubFetch();
    expect(await sendInquiryEmail(inquiry, resend)).toEqual({ status: 'sent' });
    const { url, headers, body } = sent(spy);
    expect(url).toBe('https://api.resend.com/emails');
    expect(headers.get('Authorization')).toBe('Bearer test-only-key');
    expect(body).toMatchObject({ to: ['inbox@example.org'], reply_to: 'ada@example.org', from: 'InnoCloud Contact <noreply@innocloud.com>' });
    expect(body.text).toContain('Managed hosting & care');
    expect(body.text).toContain('Please look after our site.');
  });

  it('uses CONTACT_FROM_EMAIL when set', async () => {
    const spy = stubFetch();
    await sendInquiryEmail(inquiry, { ...resend, CONTACT_FROM_EMAIL: 'Studio <hello@send.example.org>' });
    expect(sent(spy).body.from).toBe('Studio <hello@send.example.org>');
  });

  it('posts JSON to a webhook when one is configured instead', async () => {
    const spy = stubFetch();
    expect(await sendInquiryEmail(inquiry, { CONTACT_WEBHOOK_URL: 'https://hooks.example.org/x' })).toEqual({ status: 'sent' });
    expect(sent(spy).url).toBe('https://hooks.example.org/x');
    expect(sent(spy).body).toMatchObject({ email: 'ada@example.org', message: inquiry.message });
  });

  it('refuses a webhook that is not https', async () => {
    const spy = stubFetch();
    expect(await sendInquiryEmail(inquiry, { CONTACT_WEBHOOK_URL: 'http://hooks.example.org/x' })).toEqual({ status: 'not_configured' });
    expect(spy).not.toHaveBeenCalled();
  });

  it('reports failed for a provider error', async () => {
    stubFetch(500);
    expect(await sendInquiryEmail(inquiry, resend)).toEqual({ status: 'failed' });
  });

  it('reports failed, without throwing, when the network is down', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('offline'))));
    expect(await sendInquiryEmail(inquiry, resend)).toEqual({ status: 'failed' });
  });
});
