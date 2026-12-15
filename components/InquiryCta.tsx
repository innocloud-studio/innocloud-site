import { SITE } from '@/lib/site';

const START = [
  { name: 'Quick intro & goals', text: 'A short call about your business, your visitors and what the site has to do.' },
  { name: 'Private live preview', text: 'We design and build against a private link you can open on your own phone.' },
  { name: 'Launch on your domain', text: 'We connect your domain, switch on HTTPS and launch.' },
] as const;

/** The closing band in deep ink: the one action, and the three steps that follow it. */
export function InquiryCta() {
  return (
    <section className="section section--ink" aria-labelledby="cta-heading">
      <div className="wrap split">
        <div className="split__lead">
          <h2 id="cta-heading" className="t-display">
            Start a project.
          </h2>
          <p className="lead">
            A few lines about your business and what the site has to do are enough to begin. The reply comes from {SITE.email}.
          </p>
          <div className="actions">
            <a className="button button--primary" href="/contact" data-cta="primary">
              Start a Project
            </a>
            <a className="text-link" href={`mailto:${SITE.email}`}>
              Email {SITE.email}
            </a>
          </div>
        </div>
        <div className="split__body">
          <h3 className="label muted start__title">How starting works</h3>
          <ol className="start">
            {START.map((step, index) => (
              <li key={step.name}>
                <span className="start__n" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div>
                  <p className="start__name">{step.name}</p>
                  <p className="muted">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
