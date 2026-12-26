#!/usr/bin/env node
// Prints the test/withheld.sha256.json entry for a term, so the name is never written into the repository.
//   printf '%s' "the name" | node scripts/withheld-hash.mjs        (reads stdin: nothing lands in shell history)
//   node scripts/withheld-hash.mjs "the name"
// Paste the printed object into the "terms" array. Normalisation must match test/helpers/withheld.ts (a unit test checks it).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const term = process.argv[2] ?? readFileSync(0, 'utf8');
const squashed = term
  .toLowerCase()
  .normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/['\u2018\u2019`\u00b4]/g, '')
  .replace(/[^a-z0-9]/g, '');
if (squashed.length < 4) {
  console.error('A term shorter than 4 letters would match too much. Use a longer one.');
  process.exit(1);
}
console.log(JSON.stringify({ len: squashed.length, sha256: createHash('sha256').update(squashed).digest('hex') }));
