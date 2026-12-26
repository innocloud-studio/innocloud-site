const MODELS = [
  {
    name: 'Custom Build',
    for: 'A new site, designed and engineered from the ground up.',
    includes: [
      'Discovery call and a written scope',
      'Information architecture and design',
      'Static and edge engineering',
      'Accessibility: keyboard, contrast and reduced motion',
      'Search basics and structured data',
      'Your domain and your code',
    ],
  },
  {
    name: 'Managed Hosting & Care',
    for: 'Website as a service, for owners who want it looked after.',
    includes: [
      "Hosting on Cloudflare's global edge",
      'HTTPS and security headers',
      'Content and feature updates',
      'Direct support from the people who built it',
    ],
  },
] as const;

export function Engagements({ level = 3 }: { level?: 2 | 3 }) {
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <div className="models">
      {MODELS.map((model) => (
        <div className="model" key={model.name}>
          <Heading className="t-title">{model.name}</Heading>
          <p className="muted">{model.for}</p>
          <ul className="ledger">
            {model.includes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="label">Custom-scoped after a brief discovery call</p>
        </div>
      ))}
    </div>
  );
}
