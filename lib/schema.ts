import { DESCRIPTION, FOUNDERS, SAME_AS, SITE } from './site';

const personNode = (person: (typeof FOUNDERS)[number]) => ({ '@type': 'Person', name: person.name, jobTitle: person.title });

/**
 * The one site-wide JSON-LD block: who the studio is, where it works and what it knows.
 * Deliberately has no street address, telephone or price range: none is published, and none may be invented.
 * test/unit/schema.test.ts holds that line.
 */
export const PROFESSIONAL_SERVICE = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  '@id': `${SITE.url}/#studio`,
  name: SITE.studio,
  alternateName: SITE.name,
  url: SITE.url,
  email: SITE.email,
  description: DESCRIPTION,
  founder: FOUNDERS.filter((person) => person.founder).map(personNode),
  member: FOUNDERS.filter((person) => !person.founder).map(personNode),
  address: { '@type': 'PostalAddress', addressLocality: SITE.city, addressRegion: SITE.region, addressCountry: 'US' },
  areaServed: [
    { '@type': 'City', name: 'Pittsburgh' },
    { '@type': 'AdministrativeArea', name: 'Allegheny County' },
    { '@type': 'AdministrativeArea', name: 'Western Pennsylvania' },
    { '@type': 'Country', name: 'United States' },
  ],
  knowsAbout: ['Custom website design', 'Static-first web engineering', 'Managed hosting', 'Accessibility'],
  sameAs: [...SAME_AS],
} as const;
