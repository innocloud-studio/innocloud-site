#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];

function checkExists(relPath) {
  const full = path.join(root, relPath);
  if (!fs.existsSync(full)) {
    errors.push(`Missing required file: ${relPath}`);
    return null;
  }
  return fs.readFileSync(full, 'utf8');
}

function stripJsoncComments(text) {
  let out = '';
  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];
    if (inString) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }
    if (ch === '/' && next === '/') {
      while (i < text.length && text[i] !== '\n') i += 1;
      out += '\n';
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i += 1;
      i += 1;
      continue;
    }
    out += ch;
  }
  return out;
}

// 1. Required files
const requiredFiles = [
  'package.json',
  'wrangler.jsonc',
  'app/layout.tsx',
  'app/page.tsx',
  'app/not-found.tsx',
  'app/contact/page.tsx',
  'public/form.js',
  'public/_headers',
  'public/robots.txt',
  'src/worker.ts',
  'worker/contact.ts',
  'worker/mailer.ts',
  'worker/health.ts',
  'worker/http.ts',
  'worker/log.ts',
  'app/privacy/page.tsx',
  'scripts/cf-build.mjs',
  'scripts/postbuild.mjs',
  '.env.example',
  '.claude/settings.json',
  '.github/workflows/preview.yml',
  '.github/workflows/production.yml',
  'CLAUDE.md',
  'GEMINI.md',
  'README.md',
];

const contents = {};
for (const file of requiredFiles) {
  const text = checkExists(file);
  if (text !== null) contents[file] = text;
}

// 2. JSON & JSONC validation
if (contents['package.json']) {
  try {
    JSON.parse(contents['package.json']);
  } catch (err) {
    errors.push(`Invalid JSON in package.json: ${err.message}`);
  }
}

if (contents['.claude/settings.json']) {
  try {
    const settings = JSON.parse(contents['.claude/settings.json']);
    if (!Array.isArray(settings?.permissions?.deny) || settings.permissions.deny.length === 0) {
      errors.push('.claude/settings.json must define permissions.deny guardrails.');
    }
  } catch (err) {
    errors.push(`Invalid JSON in .claude/settings.json: ${err.message}`);
  }
}

if (contents['wrangler.jsonc']) {
  try {
    const wrangler = JSON.parse(stripJsoncComments(contents['wrangler.jsonc']));
    if (!wrangler?.assets?.directory) {
      errors.push('wrangler.jsonc must define assets.directory.');
    }
    if (!wrangler?.env?.production?.name) {
      errors.push('wrangler.jsonc must define env.production.name.');
    }
  } catch (err) {
    errors.push(`Invalid JSONC in wrangler.jsonc: ${err.message}`);
  }
}

// 3. Workflow safety invariants
if (contents['.github/workflows/production.yml']) {
  if (!contents['.github/workflows/production.yml'].includes('environment: production')) {
    errors.push('production.yml must require `environment: production` approval gate.');
  }
}
if (contents['.github/workflows/preview.yml']) {
  if (!contents['.github/workflows/preview.yml'].includes('X-Robots-Tag: noindex, nofollow')) {
    errors.push('preview.yml must inject `X-Robots-Tag: noindex, nofollow` on preview builds.');
  }
  // The preview workflow, including the PR-closed clean-up, may only ever hold the sandbox credentials.
  if (/CF_PROD_/.test(contents['.github/workflows/preview.yml'])) {
    errors.push('preview.yml must not reference CF_PROD_* secrets: previews and their clean-up use the sandbox account only.');
  }
}

if (fs.existsSync(path.join(root, '.github/workflows/rollback.yml'))) {
  const rollback = fs.readFileSync(path.join(root, '.github/workflows/rollback.yml'), 'utf8');
  if (!rollback.includes('environment: production')) {
    errors.push('rollback.yml must require `environment: production` approval gate.');
  }
  // Inputs reach a shell only through env, never pasted into a script, so a crafted value cannot become a command.
  const inline = rollback.split('\n').filter((line) => line.includes('${{ inputs.') && !/^\s+[A-Z_]+:\s+\$\{\{ inputs\.[a-z_]+ \}\}\s*$/.test(line));
  if (inline.length > 0) {
    errors.push('rollback.yml must pass workflow inputs through env, never inline: ' + inline.length + ' line(s) use ${{ inputs.* }} directly.');
  }
  // Without pipefail a step reports the exit status of `sed`, so a failed rollback or check would pass.
  if (!/^defaults:\n  run:\n    shell: bash$/m.test(rollback)) {
    errors.push('rollback.yml must set `defaults.run.shell: bash`, which turns pipefail on.');
  }
  // `wrangler rollback` answers "yes" in CI when secrets changed, which can bring a rotated secret back.
  if (/^(?!\s*#).*\bwrangler rollback\b/m.test(rollback)) {
    errors.push('rollback.yml must not run `wrangler rollback`: use scripts/rollback-deploy.mjs, which stops on changed secrets.');
  }
  // On an authentication error wrangler prints the token owner's email to stdout, and the log is public.
  const exposed = rollback
    .replace(/\\\n\s*/g, ' ')
    .split('\n')
    .filter((line) => /^\s+(if )?npx wrangler /.test(line) && !/> "\$RUNNER_TEMP\/|<email>/.test(line));
  if (exposed.length > 0) {
    errors.push('rollback.yml: ' + exposed.length + ' wrangler command(s) print to the log without a file redirect or the email filter.');
  }
}

// 4. HTML baseline meta & accessibility checks. Pages are generated from app/layout.tsx, and CI
// runs this before anything is installed or built, so the source is what gets checked.
if (contents['app/layout.tsx']) {
  const layout = contents['app/layout.tsx'];
  for (const [label, snippet] of [
    ['color-scheme', "colorScheme: 'light dark'"],
    ['viewport', "width: 'device-width'"],
    ['description', 'description: DESCRIPTION'],
    ['title', 'title:'],
    ['document language', '<html lang="en"'],
  ]) {
    if (!layout.includes(snippet)) {
      errors.push(`app/layout.tsx is missing the ${label} setting: ${snippet}`);
    }
  }
}

// 5. Secret & local-link leak scan across project files
const secretPatterns = [
  { name: 'GitHub PAT', re: /\bgh[po]_[A-Za-z0-9]{20,}\b/ },
  { name: 'Anthropic API Key', re: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/ },
  { name: 'Google API Key', re: /\bAIza[0-9A-Za-z_-]{20,}\b/ },
  { name: 'Private Key Block', re: /BEGIN [A-Z ]*PRIVATE KEY/ },
  { name: 'Local file:// URL', re: /file:\/\// },
];

function walk(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    // Dependencies and build output: none of it is committed.
    if (['node_modules', '.git', '.wrangler', '.next', 'out', 'test-results', 'playwright-report', 'screens'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walk(full));
    else results.push(full);
  }
  return results;
}

for (const fullPath of walk(root)) {
  const rel = path.relative(root, fullPath);
  if (rel === 'scripts/check.mjs') continue;
  const text = fs.readFileSync(fullPath, 'utf8');
  for (const { name, re } of secretPatterns) {
    if (re.test(text)) {
      errors.push(`Disallowed pattern (${name}) found in ${rel}`);
    }
  }
}

if (errors.length > 0) {
  console.error('❌ InnoCloud starter checks failed:');
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log('✅ All InnoCloud starter checks passed (files, JSON/JSONC, workflow gates, HTML baseline, zero secret leaks).');
