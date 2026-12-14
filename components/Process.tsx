const STEPS = [
  {
    name: 'Discovery & Scope',
    text: 'A short call about your organization, your visitors and what the site has to do. You get a written scope before design starts.',
  },
  {
    name: 'Design & Edge Engineering',
    text: 'We design and build against a private preview link, so you can review every page on your own phone and laptop.',
  },
  {
    name: 'Launch & Ongoing Care',
    text: 'We connect your domain, switch on HTTPS and launch. Then you take it from there, or we keep looking after it.',
  },
] as const;

export function Process({ level = 3 }: { level?: 2 | 3 }) {
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <ol className="steps">
      {STEPS.map((step, index) => (
        <li className="step" key={step.name}>
          <span className="step__number" aria-hidden="true">
            {String(index + 1).padStart(2, '0')}
          </span>
          <div>
            <Heading className="t-title">{step.name}</Heading>
            <p>{step.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
