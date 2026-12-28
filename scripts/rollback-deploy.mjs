#!/usr/bin/env node
// Puts one earlier Worker version back at 100% of traffic: the same API call `wrangler rollback` makes, without its
// `force`. In CI wrangler answers "yes" when secrets changed since that version, which can bring a rotated secret back.
// Here Cloudflare's refusal stands and nothing changes.
//
// Reads CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, WORKER, VERSION_ID and REASON. Prints only its own words and
// numeric error codes: API text can name the token's owner, and this log is public.
//
// Exit codes: 0 rolled back, 1 refused or failed, 2 a setting is missing.
const SECRETS_CHANGED = 10220;

const names = ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID', 'WORKER', 'VERSION_ID', 'REASON'];
const missing = names.filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error('Missing: ' + missing.join(', '));
  process.exit(2);
}
const { CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, WORKER, VERSION_ID, REASON } = process.env;
const base = process.env.CLOUDFLARE_API_BASE_URL ?? 'https://api.cloudflare.com/client/v4';

let status;
let body = {};
try {
  const res = await fetch(`${base}/accounts/${CLOUDFLARE_ACCOUNT_ID}/workers/scripts/${WORKER}/deployments`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ strategy: 'percentage', versions: [{ version_id: VERSION_ID, percentage: 100 }], annotations: { 'workers/message': REASON } }),
    signal: AbortSignal.timeout(30_000),
  });
  status = res.status;
  body = await res.json();
} catch {
  console.error(`::error::No usable answer from Cloudflare (HTTP ${status ?? 'none'}). Check the active deployment before trying again.`);
  process.exit(1);
}

if (body.success === true) {
  console.log(`Version ${VERSION_ID} is deployed at 100%.`);
  process.exit(0);
}
const codes = (body.errors ?? []).map((e) => Number(e.code)).filter(Number.isFinite);
if (codes.includes(SECRETS_CHANGED)) {
  console.error('::error::Stopped: a secret has changed since that version, and rolling back would restore the old value. Nothing changed.');
  console.error('To roll back anyway, run `npx wrangler rollback` on your own machine and answer its question.');
} else {
  console.error(`::error::Cloudflare refused the rollback (HTTP ${status}, code ${codes.join(', ') || 'none'}). Nothing changed.`);
}
process.exit(1);
