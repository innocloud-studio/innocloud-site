/** Verified studio facts. No phone number or street address is published; do not invent one. */
export const SITE = {
  name: 'InnoCloud',
  studio: 'InnoCloud Web Studio',
  url: 'https://innocloud.com',
  email: 'zeke@innocloud.com',
  city: 'Pittsburgh',
  region: 'PA',
  copyrightYear: 2026,
} as const;

/** The default meta description. layout.tsx uses it, and so does the structured data. */
export const DESCRIPTION =
  'InnoCloud Web Studio is a father-and-son web studio in Pittsburgh. Hand-engineered websites built for speed and long life, on a domain you own.';

/** One sentence, word for word on /, /about, /contact and in content/llms.txt. City and county only: no street address. */
export const SERVICE_AREA = 'We work with businesses across Pittsburgh and Allegheny County, and remotely anywhere in the US.';

/** Studio profiles outside this site. A URL goes here only once the profile exists and is the studio's own. */
export const SAME_AS = ['https://github.com/innocloud-studio'] as const;

/**
 * The two people behind the studio, as /about and the structured data name them (the name is historical: only Zeke is a
 * founder). Zeke is the founder and lead engineer; Andrew is the technical advisor. Titles and descriptions were
 * confirmed in the founder review. `founder` decides whether the structured data lists a person under `founder` or
 * `member`. content/llms.txt is plain text and repeats these lines by hand, so change it with this list.
 */
export const FOUNDERS = [
  {
    name: 'Zeke Mitry',
    title: 'Founder & Lead Engineer',
    bio: 'Designs and builds each site and handles client inquiries.',
    founder: true,
  },
  {
    name: 'Andrew Mitry',
    title: 'Technical Advisor',
    bio: 'Advises on cloud architecture, security, hosting, and long-term reliability.',
    founder: false,
  },
] as const;

/** `preview` unless a build says otherwise, so a forgotten variable never gets a site indexed. */
export const IS_PRODUCTION = process.env.NEXT_PUBLIC_SITE_ENV === 'production';

/**
 * Cloudflare Turnstile site key. It is public, unlike the secret key.
 * The widget renders only when this is set. See README "Turnstile" before adding the Worker secret.
 */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';

/**
 * Cloudflare Web Analytics for innocloud.com. The token is a public site token: it ships in every page.
 * postbuild keeps this one outside script, public/_headers allows its two hosts, and /privacy describes it.
 */
export const ANALYTICS_BEACON = {
  src: 'https://static.cloudflareinsights.com/beacon.min.js',
  /** The data-cf-beacon value of the standalone Web Analytics site for innocloud.com. */
  data: '{"token": "343f0d2f39d8475eb7d92e035baa4d3e"}',
};

export const NAV = [
  { href: '/work', label: 'Work' },
  { href: '/services', label: 'Services' },
  { href: '/about', label: 'About' },
] as const;

export const PROJECT_TYPES = [
  { value: 'custom-build', label: 'Custom build' },
  { value: 'managed-care', label: 'Managed hosting & care' },
  { value: 'not-sure', label: 'Not sure yet' },
] as const;
