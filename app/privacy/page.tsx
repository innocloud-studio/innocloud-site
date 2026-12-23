import type { Metadata } from 'next';
import { PageIntro } from '@/components/PageIntro';
import { FOUNDERS, SITE, TURNSTILE_SITE_KEY } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What the InnoCloud Web Studio website collects when you visit or send an inquiry, and what it does not.',
  alternates: { canonical: '/privacy' },
};

/** Named from lib/site.ts so this page and /about cannot disagree about who the people are. */
const PEOPLE = FOUNDERS.map((person) => `${person.name} (${person.title})`);

export default function PrivacyPage() {
  return (
    <>
      <PageIntro label="Updated December 22, 2026" title="Privacy.">
        <p className="lead">
          The short version: we count visits without cookies, and we use what you type into the project form to reply to you.
        </p>
      </PageIntro>
      <section className="section section--flush" aria-label="Privacy details">
        <div className="wrap split">
          <div className="split__body prose">
            <h2 className="t-title">Who this covers</h2>
            <p>
              This website belongs to {SITE.studio} in {SITE.city}, {SITE.region}, run by {PEOPLE[0]} and {PEOPLE[1]}.
            </p>
            <h2 className="t-title">What the form collects</h2>
            <p>
              Your name, email address, organization or website if you add one, project type and message. It asks for nothing else.
              The site has no database: a message exists only as an email.
            </p>
            <h2 className="t-title">How it is used</h2>
            <p>Only to answer you. We do not sell it, and we do not add you to a mailing list.</p>
            <h2 className="t-title">How it travels</h2>
            <p>
              The form is sent to our server, which forwards it to our inbox by email through Resend, an email delivery provider. If
              delivery is not available, the form tells you so, this site does not store the message, and you can email us instead.
              When that happens, the form can also build an email from what you typed. That email is made in your browser and sent from
              your own mail app, not by us.
            </p>
            <p>
              Resend keeps its own record of the email it sends for us, for a period it sets, not us. See Resend&rsquo;s{' '}
              <a href="https://resend.com/legal/privacy-policy">privacy policy</a> and its{' '}
              <a href="https://resend.com/security/gdpr">data protection and retention details</a>.
            </p>
            <h2 className="t-title">Spam protection</h2>
            <p>
              The form has a hidden field that people never see, and it discards submissions that fill it in. To slow down abuse, our
              server counts recent submissions per IP address, briefly and in memory, and Cloudflare keeps a similar short counter
              for the location that serves you.
              {TURNSTILE_SITE_KEY
                ? ' Cloudflare Turnstile also checks that the form is sent by a person; it loads when you start using the form, and your IP address and the check result are sent to Cloudflare to verify it.'
                : ''}
            </p>
            <h2 className="t-title">Logs</h2>
            <p>
              When you send the form, our server writes short diagnostic log lines: what happened (sent, refused, or a delivery
              error), a status code, how long the call took and Cloudflare&rsquo;s request ID. They never contain your name, email
              address, message or IP address.
            </p>
            <p>
              Cloudflare, which hosts the site, may keep standard request logs for each visit. How long it keeps them is set by its own
              privacy policy, not by us.
            </p>
            <h2 className="t-title">Analytics and cookies</h2>
            <p>
              We count visits with Cloudflare Web Analytics. It loads a small script from Cloudflare that reports the page you
              viewed, the page that linked you here and how fast the page loaded. Its reports group visits by country, browser,
              operating system and device type.
            </p>
            <p>
              It sets no cookies. Cloudflare states that the script stores nothing on your device and that your IP address is
              discarded, not stored.
            </p>
            <p>We do not use advertising or tracking cookies. Fonts and images are served from this site.</p>
            <h2 className="t-title">Questions</h2>
            <p>
              Write to <a href={`mailto:${SITE.email}`}>{SITE.email}</a> to ask what we hold about you, or to have it deleted.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
