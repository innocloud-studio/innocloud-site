import { SITE } from '@/lib/site';

export function InquiryCta() {
  return (
    <section className="section section--tint" aria-labelledby="cta-heading">
      <div className="wrap split">
        <h2 id="cta-heading" className="t-display split__lead">
          Tell us what you need.
        </h2>
        <div className="split__body">
          <p className="lead">
            A few lines about your organization and what the site has to do is enough to start. The reply comes from {SITE.email}.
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
      </div>
    </section>
  );
}
