import type { Metadata } from 'next';
import { PageIntro } from '@/components/PageIntro';
import { SITE, TURNSTILE_SITE_KEY } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What the InnoCloud Web Studio website collects when you visit or send an inquiry, and what it does not.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <>
      <PageIntro label="Effective December 14, 2026" title="Privacy.">
        <p className="lead">
          The short version: we count visits without cookies, and we use what you type into the project form to reply to you.
        </p>
      </PageIntro>
      <section className="section section--flush" aria-label="Privacy details">
        <div className="wrap split">
          <div className="split__body prose">
            <h2 className="t-title">What the form collects</h2>
            <p>
              Your name, email address, organization or website if you add one, project type and message. It asks for nothing else.
            </p>
            <h2 className="t-title">How it is used</h2>
            <p>Only to answer you. We do not sell it, and we do not add you to a mailing list.</p>
            <h2 className="t-title">How it travels</h2>
            <p>
              The form is sent to our server, which forwards it to our inbox by email through an email delivery provider. If delivery
              is not available, the form tells you so, the message is not stored, and you can email us instead.
            </p>
            <h2 className="t-title">Spam protection</h2>
            <p>
              Our server keeps a brief in-memory count of recent submissions per IP address to slow down abuse.
              {TURNSTILE_SITE_KEY
                ? ' Cloudflare Turnstile also checks that the form is sent by a person; it loads when you start using the form.'
                : ''}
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
            <h2 className="t-title">Hosting</h2>
            <p>
              The site runs on Cloudflare, which processes each request in order to deliver it and may keep standard server logs under
              its own privacy policy.
            </p>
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
