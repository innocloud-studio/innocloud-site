import localFont from 'next/font/local';

/*
 * Self-hosted, latin subset, SIL OFL 1.1 (licences ship inside each @fontsource package).
 * None of the three is used by a client site the studio has built, so the studio has its own voice.
 *
 * `display: 'optional'` with a preload: a font either arrives in time for first paint or the
 * metric-matched fallback stays for that page view. Nothing re-flows afterwards (CLS 0), and the
 * cached font is used from the next page on.
 */
export const display = localFont({
  src: '../node_modules/@fontsource/libre-caslon-display/files/libre-caslon-display-latin-400-normal.woff2',
  variable: '--font-caslon',
  weight: '400',
  display: 'optional',
  adjustFontFallback: 'Times New Roman',
});

export const sans = localFont({
  src: '../node_modules/@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-normal.woff2',
  variable: '--font-plex-sans',
  weight: '100 700',
  display: 'optional',
});

export const mono = localFont({
  src: '../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2',
  variable: '--font-plex-mono',
  weight: '400',
  display: 'optional',
});
