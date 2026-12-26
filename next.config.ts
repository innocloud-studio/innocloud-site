import type { NextConfig } from 'next';

/*
 * A static export only: no Next server runs in production. Next is the HTML compiler here, and
 * scripts/postbuild.mjs removes the framework runtime from the output.
 */
const nextConfig: NextConfig = {
  output: 'export',
  reactStrictMode: true,
  images: { unoptimized: true },
};

export default nextConfig;
