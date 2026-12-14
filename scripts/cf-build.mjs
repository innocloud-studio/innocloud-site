#!/usr/bin/env node
// Wrangler's build hook (wrangler.jsonc -> build.command). The CI workflows call `wrangler deploy`
// without building first, so Wrangler builds the export itself, installing dependencies if needed.
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const env = process.argv[2] === 'production' ? 'production' : 'preview';

// `install`, not `ci`: `ci` would delete node_modules while Wrangler is running from it.
if (!existsSync('node_modules/next')) execSync('npm install --no-audit --no-fund', { stdio: 'inherit' });
execSync('npm run build', { stdio: 'inherit', env: { ...process.env, NEXT_PUBLIC_SITE_ENV: env } });
