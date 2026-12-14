import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores(['.next/**', 'out/**', 'next-env.d.ts', '.wrangler/**', 'test-results/**', 'playwright-report/**', 'review/**']),
  {
    rules: {
      // Full page loads are intended: the build ships no client router (see scripts/postbuild.mjs).
      '@next/next/no-html-link-for-pages': 'off',
      // Images are pre-sized AVIF/WebP in <picture>; a static export has no image optimiser.
      '@next/next/no-img-element': 'off',
    },
  },
]);
