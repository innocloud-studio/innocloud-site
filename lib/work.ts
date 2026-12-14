/**
 * Selected work, in the order it is shown. Every claim here was checked against the project's own
 * README, and its hosting against the live preview's response headers, on 2026-12-14. All four are
 * previews on innocloud.net, so say "preview", not "launched", until a site is live on the client's
 * own domain.
 */
export interface Project {
  slug: string;
  name: string;
  /** The industry, set above the name. */
  kicker: string;
  url: string;
  /** Two sentences: what was built, and what the owner can do with it. */
  summary: string;
  details: readonly string[];
  /** Two or three capability badges. Each must be backed by the summary, the details or the hosting. */
  chips: readonly string[];
  /**
   * The committed window in public/work, 1280 wide at the height given. This repository is public, so
   * a capture goes in only when nobody pictured in it needs to be asked.
   */
  shot: { alt: string; height: number };
}

/** The widths captured for every preview. scripts/capture-work.mjs writes the same two. */
export const SHOT_WIDTHS = [720, 1280] as const;

export const PROJECTS: readonly Project[] = [
  {
    slug: 'totalproperty',
    name: 'Total Property Management',
    kicker: 'Property management',
    url: 'https://totalproperty.innocloud.net',
    summary:
      'A clear front door for a Purcellville, Virginia property firm, with its own pages for owners, tenants, commercial clients and lenders. Staff update the wording, services, properties and contact details themselves in a password-protected editor.',
    details: ['Edge-hosted static pages', 'Inquiry forms handled by a Worker', 'Password-protected site editor'],
    chips: ['Owner & Tenant Pages', 'Built-in /admin Editor', 'Cloudflare Edge'],
    shot: {
      alt: 'Total Property Management preview home page: the company name on navy beside an office photograph, then the property types it manages.',
      height: 2120,
    },
  },
  {
    slug: 'boazfishing',
    name: 'Boaz Fishing Co.',
    kicker: 'Kids’ fishing lessons',
    url: 'https://boazfishing.innocloud.net',
    summary:
      'Families book all three lessons online and get cancel links and calendar files. A custom engine blocks double bookings, and the instructor runs the schedule from a private portal.',
    details: [
      'Guard against double bookings',
      'Private instructor portal',
      'Cancel links and calendar files for families',
      'No separate database service to run',
    ],
    chips: ['Custom Booking Engine', 'Instructor Portal', 'Cloudflare Edge'],
    shot: {
      alt: 'Boaz Fishing Co. preview: the lesson price, a tide chart and notes on what each learner practices.',
      height: 2396,
    },
  },
  {
    slug: 'mariam',
    name: 'Mariam Kaldas',
    kicker: 'Leadership coaching',
    url: 'https://mariam.innocloud.net',
    summary:
      'A leadership coach’s Wix site, rebuilt as an editorial brand site with self-hosted fonts. The headline, client stories, FAQ and booking link are edited in a code-free admin portal.',
    details: ['Static export with self-hosted fonts', 'Code-free admin portal', 'Saved edits publish by rebuilding the site'],
    chips: ['Built-in /admin CMS', 'Self-Hosted Fonts', 'Cloudflare Edge'],
    shot: {
      alt: 'Mariam Kaldas preview home page: the headline “You meet every deadline except your own” beside a portrait by the water, then the coaching statements.',
      height: 2500,
    },
  },
  {
    slug: 'charlestoncoptic',
    name: 'St. Mary & St. George Coptic Orthodox Church',
    kicker: 'Parish website',
    url: 'https://charlestoncoptic.innocloud.net',
    summary:
      'A Charleston parish’s Wix site, rebuilt with visit and giving pages, a 52-photo gallery and a contact form. A private manager posts the homepage announcement and takes it down on a set date.',
    details: ['52-photo gallery in three albums', 'Announcement with expiry time and live preview', 'Contact form with email delivery'],
    chips: ['/admin Announcements', '52-Photo Gallery', 'Cloudflare Edge'],
    shot: {
      alt: 'Charleston parish preview home page: the church name beside its building, service times and the new church home.',
      height: 2260,
    },
  },
];
