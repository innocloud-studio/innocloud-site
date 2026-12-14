import type { Metadata } from 'next';
import { InquiryCta } from '@/components/InquiryCta';
import { PageIntro } from '@/components/PageIntro';

export const metadata: Metadata = {
  title: 'About',
  description: 'InnoCloud is Zeke & Dad’s Web Studio: a father-and-son web studio in Pittsburgh, Pennsylvania.',
  alternates: { canonical: '/about' },
};

const PRINCIPLES = [
  { name: 'Direct', text: 'You talk to the people who build the site. There is no account manager in between.' },
  { name: 'Plain', text: 'Scope and trade-offs are explained in ordinary English.' },
  { name: 'Durable', text: 'Standard web technology and no plugin stack to keep alive.' },
  { name: 'Yours', text: 'Your domain stays yours, and so does the code.' },
] as const;

export default function AboutPage() {
  return (
    <>
      <PageIntro label="About the studio" title="A father, a son and the work.">
        <p className="lead">InnoCloud is Zeke &amp; Dad’s Web Studio, a small studio in Pittsburgh, Pennsylvania.</p>
        <p>
          When you write to us, the people who read it are the people who will design and engineer your site. There is no agency
          hand-off to a team you have never met, and no bloated retainer paying for someone else’s overhead.
        </p>
        <p>We build the way we would want a site built for ourselves: plain words, fast pages and nothing you can’t take with you.</p>
      </PageIntro>
      <section className="section" aria-labelledby="principles-heading">
        <div className="wrap split">
          <h2 id="principles-heading" className="t-display split__lead">
            What you can expect
          </h2>
          <dl className="split__body principles">
            {PRINCIPLES.map((item) => (
              <div className="principles__row" key={item.name}>
                <dt className="t-title">{item.name}</dt>
                <dd>{item.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <InquiryCta />
    </>
  );
}
