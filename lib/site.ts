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
