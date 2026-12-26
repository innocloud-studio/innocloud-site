import { describe, expect, it } from 'vitest';
import { PROFESSIONAL_SERVICE } from '../../lib/schema';
import { FOUNDERS, SERVICE_AREA, SITE } from '../../lib/site';

/** Every key and string value in a JSON-LD tree, so a stray street address or phone cannot hide in a nested object. */
function walk(node: unknown, keys: string[] = [], values: string[] = []) {
  if (Array.isArray(node)) node.forEach((item) => walk(item, keys, values));
  else if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      keys.push(key);
      walk(value, keys, values);
    }
  } else if (typeof node === 'string') values.push(node);
  return { keys, values };
}

describe('the site-wide ProfessionalService JSON-LD', () => {
  const json = JSON.stringify(PROFESSIONAL_SERVICE);
  const parsed = JSON.parse(json);

  it('round-trips as JSON and names the studio in full', () => {
    expect(parsed['@context']).toBe('https://schema.org');
    expect(parsed['@type']).toBe('ProfessionalService');
    expect(parsed.name).toBe('InnoCloud Web Studio');
    expect(parsed.url).toBe('https://innocloud.com');
    expect(parsed.email).toBe('zeke@innocloud.com');
  });

  it('lists Zeke as the founder and Andrew as a member and technical advisor, by full name', () => {
    expect(parsed.founder).toEqual([{ '@type': 'Person', name: 'Zeke Mitry', jobTitle: 'Founder & Lead Engineer' }]);
    expect(parsed.member).toEqual([{ '@type': 'Person', name: 'Andrew Mitry', jobTitle: 'Technical Advisor' }]);
    expect(FOUNDERS.map((person) => person.name)).toEqual(['Zeke Mitry', 'Andrew Mitry']);
  });

  it('covers the service area and the topics the studio knows', () => {
    expect(parsed.areaServed.map((place: { name: string }) => place.name)).toEqual([
      'Pittsburgh',
      'Allegheny County',
      'Western Pennsylvania',
      'United States',
    ]);
    expect(parsed.knowsAbout).toEqual(['Custom website design', 'Static-first web engineering', 'Managed hosting', 'Accessibility']);
    expect(parsed.sameAs).toContain('https://github.com/innocloud-studio');
  });

  it('publishes a city and state only: no street address, postal code, telephone or price', () => {
    expect(parsed.address).toEqual({ '@type': 'PostalAddress', addressLocality: 'Pittsburgh', addressRegion: 'PA', addressCountry: 'US' });
    const { keys, values } = walk(parsed);
    for (const forbidden of ['streetAddress', 'postalCode', 'telephone', 'faxNumber', 'priceRange', 'geo', 'hasMap']) {
      expect(keys, forbidden).not.toContain(forbidden);
    }
    // No phone-shaped number and no "tel:" link in any value.
    expect(values.filter((value) => /(\+?\d[\d\s().-]{8,}\d)|^tel:/i.test(value))).toEqual([]);
  });
});

describe('the service-area sentence', () => {
  it('is one plain line, with a city and county and no street address', () => {
    expect(SERVICE_AREA).toBe('We work with businesses across Pittsburgh and Allegheny County, and remotely anywhere in the US.');
    expect(SITE.city).toBe('Pittsburgh');
    expect(SITE.region).toBe('PA');
  });
});
