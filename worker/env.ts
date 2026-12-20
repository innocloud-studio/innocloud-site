/** Bindings and secrets. Every secret is optional: the site builds, runs and validates without any. */
export interface MailerEnv {
  /** Resend API key. With CONTACT_TO_EMAIL, turns on email delivery. */
  RESEND_API_KEY?: string;
  CONTACT_TO_EMAIL?: string;
  /** Sender on a domain verified with the mail provider. */
  CONTACT_FROM_EMAIL?: string;
  /** Alternative to Resend: an https endpoint that receives the inquiry as JSON. */
  CONTACT_WEBHOOK_URL?: string;
}

export interface Env extends MailerEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
  /** Set only after the site key is in the built page (see README "Turnstile"). */
  TURNSTILE_SECRET_KEY?: string;
  CONTACT_LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
  /** Git SHA of the deploy, passed by the workflows (`--var COMMIT_SHA:<sha>`). /api/health reports it. */
  COMMIT_SHA?: string;
}
