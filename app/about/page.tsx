import type { Metadata } from 'next';
import { InquiryCta } from '@/components/InquiryCta';
import { PageIntro } from '@/components/PageIntro';
import { FOUNDERS, SERVICE_AREA } from '@/lib/site';

export const metadata: Metadata = {
  title: 'About Our Pittsburgh Web Design Studio',
  description:
    'InnoCloud Web Studio is a father-and-son web design studio in Pittsburgh, Pennsylvania, founded by Zeke Mitry, with Andrew Mitry as technical advisor.',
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
        <p className="lead">
          InnoCloud Web Studio is Zeke Mitry and Andrew Mitry, father and son, working from Pittsburgh, Pennsylvania.
        </p>
        <p>
          When you write to us, the people who read it are the people who will design and engineer your site. There is no agency
          hand-off to a team you have never met, and no bloated retainer paying for someone else’s overhead.
        </p>
        <p>We build the way we would want a site built for ourselves: plain words, fast pages and nothing you can’t take with you.</p>
        <p>{SERVICE_AREA}</p>
      </PageIntro>
      <section className="section section--flush" aria-labelledby="team-heading">
        <div className="wrap split">
          <h2 id="team-heading" className="t-display split__lead">
            The team
          </h2>
          <dl className="split__body principles">
            {FOUNDERS.map((person) => (
              <div className="principles__row" key={person.name}>
                <dt className="t-title">{person.name}</dt>
                <dd>
                  {person.title}. {person.bio}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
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
