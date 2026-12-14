/** The four beats of the drafting table, and the two request paths it is compared with. */
export const BEATS = [
  {
    name: 'Blueprint & Grid',
    short: 'Blueprint',
    text: 'A 12-column grid and a baseline go down before any colour. The headline, the ledger and the plate get fixed sizes, so nothing jumps while the page loads.',
  },
  {
    name: 'Type, Tokens & Plate',
    short: 'Type',
    text: 'Colour and type become named tokens: here, Libre Caslon for the headline and plate, IBM Plex Mono for the details. The plate drops into a frame sized on the blueprint, so nothing moves.',
  },
  {
    name: 'The Edge QA Gate',
    short: 'QA Gate',
    text: 'Load time, layout shift, accessibility and Lighthouse are measured against our studio gate before a build is called done. The figures shown are this site’s own lab run.',
  },
  {
    name: 'Cloudflare Edge Launch',
    short: 'Launch',
    text: 'Your domain points at Cloudflare’s edge, HTTPS goes on and the pages ship as static files. There is no web server to patch, and the code and domain stay yours.',
  },
] as const;

/**
 * The studio gate's results for this site, measured on 2026-12-14 against a local production
 * server with the analytics beacon loading. LCP medians with the CPU slowed 4x ran from 100 to 104 ms,
 * and the slower one is shown. It rises on a busy machine and is not what visitors see over a network.
 * Measure again before changing these.
 */
export const LAB_RUN = [
  { label: 'LCP', value: '104 ms' },
  { label: 'CLS', value: '0.0000' },
  { label: 'AXE', value: '0' },
  { label: 'React', value: '0 KB' },
] as const;

export const LIGHTHOUSE = ['Perf', 'A11y', 'Best', 'SEO'] as const;

interface RequestPath {
  view: 'plugin' | 'edge';
  tab: string;
  nodes: readonly (readonly [name: string, note: string])[];
  notes: readonly (readonly [name: string, text: string])[];
  caption: string;
}

export const REQUEST_PATHS: readonly RequestPath[] = [
  {
    view: 'plugin',
    tab: 'Typical Plugin Site',
    nodes: [
      ['Browser', 'The visitor'],
      ['Proxy', 'Cache or firewall'],
      ['Origin PHP', 'Builds the page'],
      ['20+ Plugins', 'Each adds code'],
      ['Database', 'Holds the content'],
      ['Render', 'Theme and scripts'],
    ],
    notes: [
      ['Patch risk', 'Plugins and themes need steady updates to stay safe.'],
      ['Runtime weight', 'Theme and plugin JavaScript and CSS load on top of the page.'],
      ['Host lock-in', 'Moving means moving the database, the theme and the plugins together.'],
    ],
    caption: 'An illustrative WordPress stack. Parts and counts vary from site to site.',
  },
  {
    view: 'edge',
    tab: 'InnoCloud Edge Build',
    nodes: [
      ['Browser', 'The visitor'],
      ['Nearest Cloudflare edge', 'A point of presence close by'],
      ['Pre-built static HTML', 'Rendered before anyone asked'],
    ],
    notes: [
      ['No framework runtime', 'No React reaches the browser. A small script runs the controls, and the pages read without it.'],
      ['Immutable caching', 'Versioned styles and fonts are cached for a year, so a return visit reuses them.'],
      ['Client-owned', 'The domain is yours and so is the code. Static files can move to another host.'],
    ],
    caption: 'Public pages run no server code. Forms and editors are small Workers that run only when used.',
  },
];
