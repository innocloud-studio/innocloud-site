import type { Metadata } from 'next';
import { CopyEmail } from '@/components/CopyEmail';
import { PageIntro } from '@/components/PageIntro';
import { PROJECT_TYPES, SERVICE_AREA, SITE, TURNSTILE_SITE_KEY } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Start a Website Project in Pittsburgh',
  description: `Start a website project with ${SITE.studio} in Pittsburgh. Send a short inquiry or email ${SITE.email}. You will hear back within one business day.`,
  alternates: { canonical: '/contact' },
};

const mail = <a href={`mailto:${SITE.email}`}>{SITE.email}</a>;

export default function ContactPage() {
  return (
    <>
      <PageIntro label="Project inquiry" title="Start a project.">
        <p className="lead">Tell us what you do and what the website needs to do. The reply comes from {SITE.email}.</p>
        <p>You’ll hear back within one business day, whether you use the form or email.</p>
      </PageIntro>

      <section className="section section--flush" aria-labelledby="form-heading">
        <div className="wrap split split--form">
          <div className="split__main">
            <h2 id="form-heading" className="t-title">
              Your inquiry
            </h2>

            {/* Shown only when a no-JavaScript submit is redirected back here with a #fragment. */}
            <p id="sent" className="form-result">
              Thanks. Your message is on its way to {mail}.
            </p>
            <p id="not-sent" className="form-result form-result--problem">
              Your message was not sent: online delivery is not available right now. Please email {mail}.
            </p>
            <p id="invalid" className="form-result form-result--problem">
              Your message was not sent. Go back, check the fields and try again, or email {mail}.
            </p>

            <form id="contact-form" className="form" action="/api/contact" method="post" data-tool="">
              <div className="field">
                <label htmlFor="name">Name</label>
                <input id="name" name="name" type="text" required minLength={2} maxLength={120} autoComplete="name" />
                <p className="field__error" id="name-error">
                  Enter your name (at least 2 characters).
                </p>
              </div>

              <div className="field">
                <label htmlFor="email">Email</label>
                <input id="email" name="email" type="email" required maxLength={200} autoComplete="email" />
                <p className="field__error" id="email-error">
                  Enter an email address, like you@example.org.
                </p>
              </div>

              <div className="field">
                <label htmlFor="business">
                  Organization or website <span className="muted">(optional)</span>
                </label>
                <input id="business" name="business" type="text" maxLength={150} autoComplete="organization" />
              </div>

              <div className="field">
                <label htmlFor="projectType">Project type</label>
                <select id="projectType" name="projectType" defaultValue="not-sure">
                  {PROJECT_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="message">Brief message</label>
                <textarea id="message" name="message" rows={5} required minLength={10} maxLength={4000} />
                <p className="field__error" id="message-error">
                  Add at least 10 characters about the project.
                </p>
              </div>

              {/* Honeypot: people never see or reach it, form-filling bots do. Hidden from assistive technology on the
                  wrapper and on the field itself, and out of the tab order. */}
              <div className="field-trap" aria-hidden="true">
                <label htmlFor="fax">Fax</label>
                <input id="fax" name="fax" type="text" tabIndex={-1} aria-hidden="true" autoComplete="off" />
              </div>

              {TURNSTILE_SITE_KEY ? <div className="turnstile-slot" data-sitekey={TURNSTILE_SITE_KEY} /> : null}

              <button type="submit" className="button button--primary">
                Send inquiry
              </button>
              <p className="form-status" id="form-status" role="status" aria-live="polite" />
              <p className="form-fallback" id="form-fallback" hidden>
                <a className="button button--quiet" id="form-mailto" href={`mailto:${SITE.email}`}>
                  Send it by email instead
                </a>
              </p>
              <p className="muted form-note">
                Used only to reply to you. See the <a href="/privacy">privacy notes</a>.
              </p>
            </form>
          </div>

          <aside className="split__aside" aria-labelledby="direct-heading">
            <h2 id="direct-heading" className="t-title">
              Prefer email?
            </h2>
            <p className="email-row">
              <a className="text-link" href={`mailto:${SITE.email}`}>
                {SITE.email}
              </a>
              <CopyEmail />
            </p>
            <p className="muted">Helpful to include:</p>
            <ul className="ledger">
              <li>Your current website, if you have one</li>
              <li>What is not working today</li>
              <li>Any date you are working toward</li>
            </ul>
            <p className="muted">{SERVICE_AREA}</p>
          </aside>
        </div>
      </section>
      <script src="/form.js" defer />
    </>
  );
}
