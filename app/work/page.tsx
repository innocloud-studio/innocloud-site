import type { Metadata } from 'next';
import { InquiryCta } from '@/components/InquiryCta';
import { PageIntro } from '@/components/PageIntro';
import { WorkList } from '@/components/WorkList';

export const metadata: Metadata = {
  title: 'Web Design Work from a Pittsburgh Studio',
  description: 'Four websites built by InnoCloud Web Studio that you can open and click through, with what was engineered for each.',
  alternates: { canonical: '/work' },
};

export default function WorkPage() {
  return (
    <>
      <PageIntro label="Selected work" title="Built, and open to inspect.">
        <p className="lead">
          Each link opens a live preview on our staging domain, innocloud.net. They are kept out of search engines, so what you see
          may be ahead of the client’s current public site.
        </p>
      </PageIntro>
      <section className="section section--flush" aria-label="Projects">
        <div className="wrap">
          <WorkList detailed level={2} />
        </div>
      </section>
      <InquiryCta />
    </>
  );
}
