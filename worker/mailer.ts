/*
 * The one place that knows how an inquiry leaves the building. No mail package is installed and no
 * key is needed to build or run: with nothing configured this reports `not_configured`, and the
 * site tells the visitor to email instead. README "Turn on email delivery" lists the steps.
 */
import { PROJECT_TYPES } from '../lib/site';
import type { MailerEnv } from './env';
import { timedFetch } from './http';

export interface Inquiry {
  name: string;
  email: string;
  business: string;
  projectType: string;
  message: string;
}

export type Delivery = { status: 'sent' | 'not_configured' | 'failed' };

const DEFAULT_FROM = 'InnoCloud Contact <noreply@innocloud.com>';

function post(label: string, url: string, body: object, headers: Record<string, string> = {}): Promise<Response> {
  return timedFetch(label, url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

function asText(inquiry: Inquiry): string {
  const type = PROJECT_TYPES.find((entry) => entry.value === inquiry.projectType)?.label ?? inquiry.projectType;
  return [
    `Name: ${inquiry.name}`,
    `Email: ${inquiry.email}`,
    `Organization / website: ${inquiry.business || '(not given)'}`,
    `Project type: ${type}`,
    '',
    inquiry.message,
  ].join('\n');
}

export async function sendInquiryEmail(payload: Inquiry, env: MailerEnv): Promise<Delivery> {
  let deliver: () => Promise<Response>;
  if (env.RESEND_API_KEY && env.CONTACT_TO_EMAIL) {
    deliver = () =>
      post(
        'mail.resend',
        'https://api.resend.com/emails',
        {
          from: env.CONTACT_FROM_EMAIL || DEFAULT_FROM,
          to: [env.CONTACT_TO_EMAIL],
          reply_to: payload.email,
          subject: `New website inquiry from ${payload.name}`,
          text: asText(payload),
        },
        { Authorization: `Bearer ${env.RESEND_API_KEY}` },
      );
  } else if (env.CONTACT_WEBHOOK_URL?.startsWith('https://')) {
    const url = env.CONTACT_WEBHOOK_URL;
    deliver = () => post('mail.webhook', url, { ...payload, text: asText(payload) });
  } else {
    return { status: 'not_configured' };
  }

  try {
    // The status and timing are logged by timedFetch. The response body can echo what the visitor typed, so it is not read.
    if ((await deliver()).ok) return { status: 'sent' };
  } catch {
    // Already logged by timedFetch (timeout or network error).
  }
  return { status: 'failed' };
}
