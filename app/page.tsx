import type { Metadata } from 'next';
import { Comparison } from '@/components/Comparison';
import { Engagements } from '@/components/Engagements';
import { Faq } from '@/components/Faq';
import { InquiryCta } from '@/components/InquiryCta';
import { JsonLd } from '@/components/JsonLd';
import { Process } from '@/components/Process';
import { WorkList } from '@/components/WorkList';
import { FAQ } from '@/lib/faq';
import { IS_PRODUCTION, SITE } from '@/lib/site';

export const metadata: Metadata = { alternates: { canonical: '/' } };

const FAQ_PAGE = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.map((item) => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.a } })),
};

/** The drawing-sheet title block: the proof strip, read the way a plan is read. */
const PROOF = [
  { label: 'Lighthouse', value: '100/100', note: 'This site, all four scores' },
  { label: 'Delivery', value: 'Cloudflare Global Edge', note: 'Pre-built pages over HTTPS' },
  { label: 'Domains', value: 'Client-Owned Domains', note: 'Registered in your name' },
  { label: 'Studio', value: `${SITE.city}, ${SITE.region}`, note: 'Father and son' },
] as const;

export default function HomePage() {
  return (
    <>
      <section className="hero" aria-labelledby="hero-heading">
        <div className="wrap split hero__grid">
          <div className="split__lead hero__copy">
            <p className="label muted">Design and edge engineering</p>
            <h1 id="hero-heading" className="t-display-xl">
              <span className="hero__line">Websites built by hand,</span> <span className="hero__line">made to last.</span>
            </h1>
            <p className="lead">
              InnoCloud is a father-and-son studio. We design and engineer fast, lean websites with no plugins to patch, on a domain
              you own.
            </p>
            <div className="actions">
              <a className="button button--primary" href="/contact" data-cta="primary">
                Start a Project
              </a>
              <a className="button button--quiet" href="#work">
                See Live Work
              </a>
            </div>
          </div>
          <dl className="titleblock split__body" aria-label="Engineering facts">
            {PROOF.map((item) => (
              <div className="titleblock__cell" key={item.label}>
                <dt className="label muted">{item.label}</dt>
                <dd>
                  <span className="titleblock__value">{item.value}</span>
                  <span className="titleblock__note muted">{item.note}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="work" className="section" aria-labelledby="work-heading">
        <div className="wrap">
          <div className="section-head">
            <h2 id="work-heading" className="t-display">
              Selected work
            </h2>
            <p className="muted">
              Five builds you can open and click through. Each preview runs on our staging domain, innocloud.net, and is kept out of
              search engines. <a href="/work">How each one is built</a>.
            </p>
          </div>
          <WorkList />
        </div>
      </section>

      <section className="section" aria-labelledby="models-heading">
        <div className="wrap">
          <div className="section-head">
            <h2 id="models-heading" className="t-display">
              Two ways to work
            </h2>
            <p className="muted">
              Have it built, or have it built and looked after. <a href="/services">What each includes</a>.
            </p>
          </div>
          <Engagements />
        </div>
      </section>

      <section className="section" aria-labelledby="compare-heading">
        <div className="wrap">
          <div className="section-head">
            <h2 id="compare-heading" className="t-display">
              Why hand-engineered
            </h2>
            <p className="muted">What changes when the site is built for you instead of assembled from a theme and plugins.</p>
          </div>
          <Comparison />
        </div>
      </section>

      <section className="section" aria-labelledby="process-heading">
        <div className="wrap split">
          <h2 id="process-heading" className="t-display split__lead">
            Three steps
          </h2>
          <div className="split__body">
            <Process />
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="faq-heading">
        <div className="wrap split">
          <h2 id="faq-heading" className="t-display split__lead">
            Fair questions
          </h2>
          <div className="split__body">
            <Faq />
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="about-heading">
        <div className="wrap split">
          <h2 id="about-heading" className="t-display split__lead">
            Zeke &amp; Dad
          </h2>
          <div className="split__body">
            <p className="lead">
              You work directly with the people who design and engineer your site. No agency hand-offs and no bloated retainer.
            </p>
            <a className="text-link" href="/about">
              About the studio
            </a>
          </div>
        </div>
      </section>

      <InquiryCta />
      {IS_PRODUCTION ? <JsonLd data={FAQ_PAGE} /> : null}
    </>
  );
}
