import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { JsonLd } from '@/components/JsonLd';
import { ANALYTICS_BEACON, IS_PRODUCTION, SITE } from '@/lib/site';
import { display, mono, sans } from './fonts';
import './styles/tokens.css';
import './styles/brand.tokens.css';
import './globals.css';
import './stage.css';
import './studio.css';
import './motion.scroll.css';

const DESCRIPTION =
  'InnoCloud is a father-and-son web studio in Pittsburgh. Hand-engineered websites built for speed and long life, on a domain you own.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: 'InnoCloud · Hand-built websites from a Pittsburgh studio', template: '%s · InnoCloud' },
  description: DESCRIPTION,
  openGraph: { type: 'website', siteName: SITE.name, locale: 'en_US', images: ['/og.png'] },
  robots: IS_PRODUCTION ? { index: true, follow: true } : { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  colorScheme: 'light dark',
};

const ORGANIZATION = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE.name,
  alternateName: SITE.studio,
  url: SITE.url,
  email: SITE.email,
  description: DESCRIPTION,
  address: { '@type': 'PostalAddress', addressLocality: SITE.city, addressRegion: SITE.region, addressCountry: 'US' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
        {/* One polite announcer for the copy buttons. studio.js is the only script of our own outside /contact. */}
        <span className="visually-hidden" data-copy-status="" aria-live="polite" />
        <script type="module" src="/studio.js" defer />
        {/* Production only, so that previews and local work are not counted as visits. */}
        {IS_PRODUCTION ? (
          <script defer src={ANALYTICS_BEACON.src} data-cf-beacon={ANALYTICS_BEACON.data} />
        ) : null}
        {IS_PRODUCTION ? <JsonLd data={ORGANIZATION} /> : null}
      </body>
    </html>
  );
}
