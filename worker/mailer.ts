/*
 * The one place that knows how an inquiry leaves the building. No mail package is installed and no
 * key is needed to build or run: with nothing configured this reports `not_configured`, and the
 * site tells the visitor to email instead. README "Turn on email delivery" lists the steps.
 */
import { PROJECT_TYPES } from '../lib/site';
import type { MailerEnv } from './env';

export interface Inquiry {
  name: string;
  email: string;
  business: string;
  projectType: string;
  message: string;
}

export type Delivery = { status: 'sent' | 'not_configured' | 'failed' };

const DEFAULT_FROM = 'InnoCloud Contact <noreply@innocloud.com>';

function post(url: string, body: object, headers: Record<string, string> = {}): Promise<Response> {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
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
    deliver = () => post(url, { ...payload, text: asText(payload) });
  } else {
    return { status: 'not_configured' };
  }

  try {
    const response = await deliver();
    if (response.ok) return { status: 'sent' };
    // The status is enough to debug; the body can echo what the visitor typed, so it is not logged.
    console.error(`contact delivery failed with HTTP ${response.status}`);
  } catch (error) {
    console.error(`contact delivery failed: ${error instanceof Error ? error.name : 'unknown error'}`);
  }
  return { status: 'failed' };
}
