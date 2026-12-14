/**
 * Selected work. Every claim here was checked against the project's own README or its live
 * staging page on 2026-12-13. All five are previews on innocloud.net, so say "preview", not
 * "launched", until a site is live on the client's own domain.
 */
export interface Project {
  slug: string;
  name: string;
  category: string;
  status: 'Redesign preview' | 'Staging preview';
  url: string;
  summary: string;
  details: readonly string[];
  /** Short architecture badges. Each must be backed by the summary or details. */
  stack: readonly string[];
  /**
   * The committed screenshot in public/work, or null to show a typographic card in its place. This
   * repository is public, so a screenshot goes in only once everyone pictured in it has agreed.
   */
  shot: { alt: string } | null;
}

export const PROJECTS: readonly Project[] = [
  {
    slug: 'dragonsden',
    name: "Dragon's Den Pittsburgh",
    category: 'Nonprofit ropes course & youth programs',
    status: 'Redesign preview',
    url: 'https://dragonsden.innocloud.net',
    summary:
      'A ground-up redesign for a ropes course inside a former Homestead church. One scroll-driven tour of the course becomes a still layout on phones and for visitors who prefer reduced motion.',
    details: ['Static export on Cloudflare', 'Program, camp, event and booking pages', 'Self-hosted fonts and images'],
    stack: ['Edge Static', 'Self-hosted assets'],
    // Its photo releases are unconfirmed, so no screenshot is committed.
    shot: null,
  },
  {
    slug: 'totalproperty',
    name: 'Total Property Management',
    category: 'Commercial & residential property management',
    status: 'Staging preview',
    url: 'https://totalproperty.innocloud.net',
    summary:
      'A static site for a Purcellville, Virginia firm, with a Worker that takes inquiries and a password-protected editor for wording, services, properties and contact details.',
    details: ['Edge-hosted static pages', 'Lead forms handled by a Worker', 'Built-in site editor'],
    stack: ['Edge Static', 'Lead Worker', 'Site editor'],
    shot: { alt: 'Total Property Management preview home page: a large serif company name on navy beside a photograph of an office.' },
  },
  {
    slug: 'charlestoncoptic',
    name: 'St. Mary & St. George Coptic Orthodox Church',
    category: 'Parish website & parish admin',
    status: 'Staging preview',
    url: 'https://charlestoncoptic.innocloud.net',
    summary:
      'A Charleston parish site rebuilt from Wix: visit and giving pages, a photo gallery, a contact form, and a private manager for the homepage announcement.',
    details: ['52-photo gallery in three albums', 'Announcement with expiry time and live preview', 'Contact form with email delivery'],
    stack: ['Parish Admin', 'Contact email'],
    shot: { alt: 'Charleston parish preview home page: the church name in burgundy beside an arched photograph of the church building.' },
  },
  {
    slug: 'boazfishing',
    name: 'Boaz Fishing Co.',
    category: "Kids' fishing lessons & online booking",
    status: 'Staging preview',
    url: 'https://boazfishing.innocloud.net',
    summary:
      'Lesson booking in Charleston on a custom engine. A SQLite-backed Cloudflare Durable Object holds the schedule, so there is no separate database service to run.',
    details: ['Guard against double bookings', 'Private instructor portal', 'Cancel links and calendar files for families'],
    stack: ['SQLite Durable Object', 'Booking engine'],
    shot: { alt: 'Boaz Fishing Co. preview booking screen: a four-step booking flow listing three lessons.' },
  },
  {
    slug: 'mariam',
    name: 'Mariam Kaldas',
    category: 'Leadership coaching practice',
    status: 'Staging preview',
    url: 'https://mariam.innocloud.net',
    summary:
      'An editorial brand site for a leadership coach, rebuilt from Wix, with an admin portal for the headline, client stories, FAQ and booking link.',
    details: ['Static export with self-hosted fonts', 'Code-free admin portal', 'Saved edits publish by rebuilding the site'],
    stack: ['Static export', 'Admin portal'],
    shot: { alt: 'Mariam Kaldas preview home page: the headline “You meet every deadline except your own” beside a portrait by the water.' },
  },
];
