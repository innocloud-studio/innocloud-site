import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

/*
 * Guard for names that must never appear in shipped output: a client that was taken out, or one not yet cleared
 * for publication. This repository is public, so the names themselves are written nowhere in it.
 *
 *   test/withheld.sha256.json   SHA-256 of each term (lowercase letters and digits only) and the term's length.
 *   test/.withheld.local        optional, gitignored: plain terms, one per line.
 *   WITHHELD_TERMS              optional: plain terms, comma separated (a CI secret, if you prefer).
 *
 * findWithheld() hashes every window of that length inside every word, and every two adjacent words joined, so
 * "Name's Den", "name-den", "namesden.example" and "namesdenX" are all caught, like the old substring match.
 * It returns ids (the first 8 hex of the hash), never the term, so a failing assertion prints nothing sensitive.
 * A hash of a short word can be guessed by brute force; this keeps the name out of search and casual reading,
 * it does not make it secret. Git history keeps whatever was committed before this guard.
 */
export type Entry = { len: number; sha256: string };

/** Lowercase, accents and apostrophes removed. */
export const normalise = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['\u2018\u2019`\u00b4]/g, '');

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');

/** The entry to store for a term. Spaces, punctuation and case do not matter. */
export function termEntry(term: string): Entry {
  const squashed = normalise(term).replace(/[^a-z0-9]/g, '');
  return { len: squashed.length, sha256: sha256(squashed) };
}

/** The pure matcher, so a test can use a made-up term. */
export function findWithheldIn(text: string, entries: Entry[]): string[] {
  if (entries.length === 0) return [];
  const byLength = new Map<number, Map<string, string>>();
  for (const { len, sha256: hash } of entries) {
    if (!byLength.has(len)) byLength.set(len, new Map());
    byLength.get(len)!.set(hash, hash.slice(0, 8));
  }
  const found = new Set<string>();
  const seen = new Set<string>();
  const scan = (candidate: string) => {
    // Long runs are encoded data, not words; skipping them keeps a large page fast.
    if (candidate.length > 400 || seen.has(candidate)) return;
    seen.add(candidate);
    for (const [len, ids] of byLength) {
      for (let i = 0; i + len <= candidate.length; i++) {
        const id = ids.get(sha256(candidate.slice(i, i + len)));
        if (id) found.add(id);
      }
    }
  };
  const words = normalise(text).split(/[^a-z0-9]+/).filter(Boolean);
  words.forEach((word, i) => {
    scan(word);
    const next = words[i + 1];
    if (next) scan(word + next);
  });
  return [...found];
}

function configured(): Entry[] {
  // import.meta.url, not __dirname: Playwright loads this file as an ES module, where __dirname does not exist.
  const file = fileURLToPath(new URL('../withheld.sha256.json', import.meta.url));
  const committed = (JSON.parse(fs.readFileSync(file, 'utf8')) as { terms: Entry[] }).terms;
  const plain: string[] = (process.env.WITHHELD_TERMS ?? '').split(',');
  const local = fileURLToPath(new URL('../.withheld.local', import.meta.url));
  if (fs.existsSync(local)) plain.push(...fs.readFileSync(local, 'utf8').split('\n'));
  return [...committed, ...plain.map((t) => t.trim()).filter(Boolean).map(termEntry)];
}

/** Ids of the withheld terms found in `text`. An empty list is a pass. */
export function findWithheld(text: string): string[] {
  return findWithheldIn(text, configured());
}
