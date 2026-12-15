import type { Metadata } from 'next';
import { PageIntro } from '@/components/PageIntro';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <PageIntro label="404" title="This page is not on the drawings.">
      <p className="lead">The address may have moved, or it was typed slightly wrong.</p>
      <div className="actions">
        <a className="button button--primary" href="/">
          Back to home
        </a>
        <a className="button button--quiet" href="/work">
          See our work
        </a>
      </div>
    </PageIntro>
  );
}
