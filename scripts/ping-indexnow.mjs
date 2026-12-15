#!/usr/bin/env node
// Tells search engines that share IndexNow (Bing, Yandex, Naver, Seznam and others) that the main pages
// changed. Run it after a production deploy:  npm run ping:indexnow
//   --dry-run   print the request and send nothing
//   --origin=…  another origin to submit (the key file must be live there)
// The key is the name of the one 32-character hex .txt file in public/. It is public by design: IndexNow
// proves ownership by fetching that file from the site, so the script checks the live file first.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ENDPOINT = 'https://api.indexnow.org/indexnow';
const ORIGIN = 'https://innocloud.com';
const PATHS = ['/', '/work', '/services', '/about'];
const KEY_FILE = /^([a-f0-9]{32})\.txt$/;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The IndexNow key: the single `<32 hex>.txt` file in public/, whose content must equal its name. */
export function findKey(publicDir = path.join(root, 'public')) {
  const keys = fs.readdirSync(publicDir).filter((name) => KEY_FILE.test(name));
  if (keys.length !== 1) throw new Error(`expected exactly one IndexNow key file in public/, found ${keys.length}`);
  const key = keys[0].replace(/\.txt$/, '');
  if (fs.readFileSync(path.join(publicDir, keys[0]), 'utf8').trim() !== key) {
    throw new Error(`public/${keys[0]} must contain exactly its own name: ${key}`);
  }
  return key;
}

/** The JSON body IndexNow expects. */
export function buildPayload(key, origin = ORIGIN, paths = PATHS) {
  const base = origin.replace(/\/+$/, '');
  return {
    host: new URL(base).host,
    key,
    keyLocation: `${base}/${key}.txt`,
    urlList: paths.map((p) => (p === '/' ? `${base}/` : `${base}${p}`)),
  };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const origin = args.find((a) => a.startsWith('--origin='))?.slice('--origin='.length) ?? ORIGIN;
  const payload = buildPayload(findKey(), origin);

  if (dryRun) {
    console.log(`DRY RUN: would POST to ${ENDPOINT}\n${JSON.stringify(payload, null, 2)}`);
    return;
  }

  // The key file has to be live before IndexNow will accept it: stop with a clear message if the deploy has not landed.
  const live = await fetch(payload.keyLocation, { redirect: 'error' }).catch((e) => e);
  if (live instanceof Error || !live.ok || (await live.text()).trim() !== payload.key) {
    throw new Error(`${payload.keyLocation} is not serving the key yet. Deploy first, then run this again.`);
  }

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });
  // 200 = accepted, 202 = accepted and the key is still being validated.
  if (res.status !== 200 && res.status !== 202) {
    throw new Error(`IndexNow answered ${res.status} ${res.statusText}: ${(await res.text()).slice(0, 200)}`);
  }
  console.log(`IndexNow accepted ${payload.urlList.length} URLs (HTTP ${res.status}):\n${payload.urlList.map((u) => `  ${u}`).join('\n')}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`ping-indexnow: ${e.message}`);
    process.exit(1);
  });
}
