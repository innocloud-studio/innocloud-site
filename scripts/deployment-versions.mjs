#!/usr/bin/env node
// Reads the JSON that `wrangler deployments status --json` wrote to a file and prints only the version IDs that are
// serving traffic, one per line as "<version-id> <percentage>%". Nothing else from the file is printed: wrangler's
// output also carries the uploader's email address, and this repository's Actions logs are public.
//
//   node scripts/deployment-versions.mjs <file>                    print the serving versions
//   node scripts/deployment-versions.mjs <file> --expect <uuid>    exit 0 only if that version alone serves 100%
//
// Exit codes: 0 ok, 1 a different version is serving, 2 the file has no version list (wrangler changed its output).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Every { version_id, percentage } pair in the document, in order, without duplicates. */
export function versionsOf(json) {
  const found = [];
  const walk = (node) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (node === null || typeof node !== 'object') return;
    if (typeof node.version_id === 'string' && typeof node.percentage === 'number') found.push({ id: node.version_id, percentage: node.percentage });
    Object.values(node).forEach(walk);
  };
  walk(json);
  return found.filter((v, i) => found.findIndex((w) => w.id === v.id && w.percentage === v.percentage) === i);
}

/** True when `id` is the only version serving, at 100%. */
export const servesAlone = (json, id) => {
  const versions = versionsOf(json);
  return versions.length === 1 && versions[0].id === id && versions[0].percentage === 100;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [file, flag, expected] = process.argv.slice(2);
  if (!file) {
    console.error('usage: deployment-versions.mjs <file> [--expect <version-id>]');
    process.exit(2);
  }
  const json = JSON.parse(readFileSync(file, 'utf8'));
  const versions = versionsOf(json);
  if (versions.length === 0) {
    console.error('No version list in the wrangler output. Top-level keys: ' + Object.keys(json ?? {}).join(', '));
    process.exit(2);
  }
  for (const v of versions) console.log(`${v.id} ${v.percentage}%`);
  process.exit(flag === '--expect' ? (servesAlone(json, expected) ? 0 : 1) : 0);
}
