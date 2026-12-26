import type { Metadata } from 'next';
import { Comparison } from '@/components/Comparison';
import { Engagements } from '@/components/Engagements';
import { InquiryCta } from '@/components/InquiryCta';
import { PageIntro } from '@/components/PageIntro';
import { Process } from '@/components/Process';

export const metadata: Metadata = {
  title: 'Website Design and Managed Hosting in Pittsburgh',
  description:
    'Custom website design and managed hosting and care from InnoCloud Web Studio in Pittsburgh. Scoped after a discovery call.',
  alternates: { canonical: '/services' },
};

export default function ServicesPage() {
  return (
    <>
      <PageIntro label="Services and process" title="Built right, then looked after.">
        <p className="lead">
          Two ways to work. Both are scoped to your site after a brief discovery call, and both leave you owning your domain.
        </p>
      </PageIntro>
      <section className="section section--flush" aria-label="Two ways to work">
        <div className="wrap">
          <Engagements level={2} />
        </div>
      </section>
      <section id="how-it-runs" className="section" aria-labelledby="process-heading">
        <div className="wrap split">
          <h2 id="process-heading" className="t-display split__lead">
            How a project runs
          </h2>
          <div className="split__body">
            <Process />
          </div>
        </div>
      </section>
      <section id="compare" className="section" aria-labelledby="compare-heading">
        <div className="wrap">
          <div className="section-head">
            <h2 id="compare-heading" className="t-display">
              Against the usual options
            </h2>
          </div>
          <Comparison />
        </div>
      </section>
      <InquiryCta />
    </>
  );
}
