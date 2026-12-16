/** One source for the visible FAQ and its FAQPage JSON-LD, so the two can never disagree. */
export const FAQ = [
  {
    q: 'Who owns the domain and the code?',
    a: "You do. The domain is registered in your name, or stays where it already is, and the site's code is yours to keep.",
  },
  {
    q: 'What does it cost?',
    a: 'Each project is custom-scoped after a brief discovery call, so the figure fits your site instead of a package that half fits it.',
  },
  {
    q: 'How long does a project take?',
    a: 'Most small-business sites launch in 3 to 6 weeks. The exact timeline depends on the number of pages, any booking or admin features, and how quickly photos and wording are ready. We agree on it as part of the scope, after the discovery call.',
  },
  {
    q: 'Can I edit the content myself?',
    a: 'Yes, where you need to. We can build a small password-protected editor for the parts that change often. For everything else, send us the change and we make it under a care plan.',
  },
  {
    q: 'How does hosting work?',
    a: "Your site is a set of pre-built files served from Cloudflare's global network over HTTPS. Forms, booking and editors run as small Cloudflare Workers only when someone uses them.",
  },
  {
    q: 'What happens if I ever leave?',
    a: 'You keep your domain and your code. The pages are standard HTML, CSS and JavaScript, so another developer can take them over. We hand over the files and help point your domain.',
  },
] as const;
