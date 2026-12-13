// Optional Cloudflare Worker for handling POST /api/contact with Turnstile + Resend.
// Pure static sites do NOT need this enabled; uncomment `main` and `assets.binding`
// in wrangler.jsonc and set TURNSTILE_SECRET_KEY, RESEND_API_KEY, and CONTACT_TO_EMAIL
// via `npx wrangler secret put ...` when a client site needs a contact form.

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
  CONTACT_TO_EMAIL?: string;
}

interface ContactPayload {
  name?: string;
  email?: string;
  business?: string;
  message?: string;
  'cf-turnstile-response'?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/contact' && request.method === 'POST') {
      let body: ContactPayload;
      try {
        body = (await request.json()) as ContactPayload;
      } catch {
        return Response.json({ error: 'Invalid JSON payload' }, { status: 400 });
      }

      const name = (body.name || '').trim().slice(0, 120);
      const email = (body.email || '').trim().slice(0, 200);
      const business = (body.business || 'N/A').trim().slice(0, 150);
      const message = (body.message || '').trim().slice(0, 4000);

      if (name.length < 2 || !email.includes('@') || message.length < 10) {
        return Response.json({ error: 'Missing or invalid required fields' }, { status: 400 });
      }

      // 1. Verify Cloudflare Turnstile token when secret is configured
      if (env.TURNSTILE_SECRET_KEY) {
        const token = body['cf-turnstile-response'] || '';
        const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            secret: env.TURNSTILE_SECRET_KEY,
            response: token,
          }),
        });
        const verifyData = (await verifyRes.json()) as { success?: boolean };
        if (!verifyData.success) {
          return Response.json({ error: 'Bot verification failed' }, { status: 403 });
        }
      }

      // 2. Forward lead via Resend API when configured
      if (!env.RESEND_API_KEY || !env.CONTACT_TO_EMAIL) {
        return Response.json(
          { error: 'Contact forwarding secrets are not configured on this Worker yet.' },
          { status: 503 },
        );
      }

      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'InnoCloud Contact <noreply@innocloud.com>',
          to: [env.CONTACT_TO_EMAIL],
          reply_to: email,
          subject: `New Website Inquiry from ${name} (${business})`,
          text: `Name: ${name}\nEmail: ${email}\nBusiness: ${business}\n\nMessage:\n${message}`,
        }),
      });

      if (!emailRes.ok) {
        return Response.json({ error: 'Failed to deliver inquiry' }, { status: 502 });
      }

      return Response.json({ ok: true });
    }

    return env.ASSETS.fetch(request);
  },
};
