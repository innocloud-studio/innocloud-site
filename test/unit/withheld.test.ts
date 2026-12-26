import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { findWithheld, findWithheldIn, termEntry } from '../helpers/withheld';

const root = path.resolve(__dirname, '../..');
// A made-up word: this test must not contain a real client name either.
const entry = termEntry('Zebrafish Quarry');

describe('withheld-name guard', () => {
  it('ignores case, spaces, punctuation and apostrophes when it makes an entry', () => {
    expect(termEntry("zebra-fish  QUARRY's")).toEqual(termEntry('zebrafishquarrys'));
    expect(termEntry('Zebrafish Quarry')).toEqual(termEntry('zebrafishquarry'));
  });

  it('finds the term inside words, across a space or hyphen, in URLs, and inside longer words', () => {
    for (const text of [
      'We built Zebrafish Quarry last year',
      'zebrafish-quarry',
      'https://zebrafishquarry.example/work',
      'ZEBRAFISH QUARRY’S site',
      'the zebrafishquarryholdings page',
    ]) {
      expect(findWithheldIn(text, [entry]), text).toEqual([entry.sha256.slice(0, 8)]);
    }
  });

  it('passes ordinary text, a lone half of the name, and an empty list', () => {
    expect(findWithheldIn('A zebra and a fish in a quarry', [entry])).toEqual([]);
    expect(findWithheldIn('zebrafish', [entry])).toEqual([]);
    expect(findWithheldIn('anything at all', [])).toEqual([]);
  });

  it('reports ids, never the term', () => {
    const [id] = findWithheldIn('Zebrafish Quarry', [entry]);
    expect(id).toMatch(/^[0-9a-f]{8}$/);
  });

  it('keeps the committed list non-empty and well formed, so the guard cannot silently check nothing', () => {
    const { terms } = JSON.parse(fs.readFileSync(path.join(root, 'test/withheld.sha256.json'), 'utf8')) as { terms: { len: number; sha256: string }[] };
    expect(terms.length).toBeGreaterThan(0);
    for (const { len, sha256 } of terms) {
      expect(Number.isInteger(len) && len >= 4, 'len').toBe(true);
      expect(sha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it('scripts/withheld-hash.mjs prints the same entry as the helper', () => {
    const out = spawnSync('node', ['scripts/withheld-hash.mjs'], { cwd: root, input: 'Zebrafish Quarry', encoding: 'utf8' });
    expect(out.status).toBe(0);
    expect(JSON.parse(out.stdout)).toEqual(entry);
  });

  it('finds nothing in the shipped sources with the real list', () => {
    expect(findWithheld('The quick brown fox')).toEqual([]);
  });
});
