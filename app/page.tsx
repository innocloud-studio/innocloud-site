import type { Metadata } from 'next';
import { Comparison } from '@/components/Comparison';
import { DraftingTable } from '@/components/DraftingTable';
import { Engagements } from '@/components/Engagements';
import { Faq } from '@/components/Faq';
import { InquiryCta } from '@/components/InquiryCta';
import { JsonLd } from '@/components/JsonLd';
import { RequestPaths } from '@/components/RequestPaths';
import { SectionIndex } from '@/components/SectionIndex';
import { ArrowRight } from '@/components/Arrow';
import { WorkList } from '@/components/WorkList';
import { FAQ } from '@/lib/faq';
import { IS_PRODUCTION, SERVICE_AREA, SITE } from '@/lib/site';

export const metadata: Metadata = { alternates: { canonical: '/' } };

const FAQ_PAGE = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.map((item) => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.a } })),
};

/** The drawing-sheet title block: what an owner gets in plain words first, then the fact behind it. */
const PROOF = [
  // Measured 2026-12-15 with the studio gate's mobile profile (Slow 4G, 4x CPU, 375x812): LCP 1.35 to 1.65 s over three
  // runs, performance 99 to 100. Measure again before tightening this.
  { outcome: 'Loads in under 2 seconds on slow mobile data', support: '99–100 Lighthouse performance on a simulated slow 4G phone' },
  { outcome: 'No plugins to patch', support: 'Cloudflare edge · No framework runtime' },
  {
    outcome: 'Your domain and code stay yours',
    support: (
      <>
        <span className="nowrap">100% client-owned</span> · <span className="nowrap">Zero lock-in</span>
      </>
    ),
  },
  {
    outcome: 'You talk to the people who build it',
    support: (
      <>
        {SITE.city}, {SITE.region} · <span className="nowrap">Father &amp; son</span>
      </>
    ),
  },
];

export default function HomePage() {
  return (
    <>
      <section className="hero" aria-labelledby="hero-heading">
        <div className="wrap split hero__grid">
          <div className="split__lead hero__copy">
            <p className="label muted">Web design and engineering · {SITE.city}</p>
            <h1 id="hero-heading" className="t-display-xl">
              <span className="hero__line">Custom websites</span> <span className="hero__line">engineered to last.</span>
            </h1>
            <p className="lead">
              We are a father-and-son studio. Your site loads fast on a phone, has no plugins to patch, and runs on a domain and code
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
          <dl className="titleblock split__body" aria-label="What you get">
            {PROOF.map((item, index) => (
              <div className="titleblock__cell" key={index}>
                <dt className="titleblock__value">{item.outcome}</dt>
                <dd className="titleblock__note muted">{item.support}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="work" className="section section--tint" aria-labelledby="work-heading">
        <div className="wrap">
          <div className="section-head">
            <SectionIndex n={1}>Selected work</SectionIndex>
            <h2 id="work-heading" className="t-display">
              Four builds you can open.
            </h2>
            <p className="muted">
              Each preview runs on our staging domain, innocloud.net, and is kept out of search engines.{' '}
              <a href="/work">How each one is built</a>.
            </p>
          </div>
          <WorkList />
        </div>
      </section>

      <DraftingTable />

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

      <section className="section section--tint" aria-labelledby="compare-heading">
        <div className="wrap">
          <div className="section-head">
            <SectionIndex n={3}>Why InnoCloud</SectionIndex>
            <h2 id="compare-heading" className="t-display">
              Built for you, not assembled.
            </h2>
            <p className="muted">What changes when a site is engineered for your business instead of put together from a theme and plugins.</p>
          </div>
          <Comparison />
          <h3 className="t-title section-sub">What happens on each visit</h3>
          <RequestPaths />
        </div>
      </section>

      <section id="faq" className="section" aria-labelledby="faq-heading">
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
          <div className="split__lead">
            <SectionIndex n={4}>Studio</SectionIndex>
            <h2 id="about-heading" className="t-display">
              Zeke &amp; Andrew
            </h2>
          </div>
          <div className="split__body">
            <p className="lead">
              You work directly with the people who design and engineer your site. No agency hand-offs and no bloated retainer.
            </p>
            <p className="muted">{SERVICE_AREA}</p>
            <a className="text-link" href="/about">
              About the studio
              <ArrowRight />
            </a>
          </div>
        </div>
      </section>

      <InquiryCta />
      {IS_PRODUCTION ? <JsonLd data={FAQ_PAGE} /> : null}
    </>
  );
}
