import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { servesAlone, versionsOf } from '../../scripts/deployment-versions.mjs';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const deployment = (versions: { version_id: string; percentage: number }[]) => ({
  id: 'd1',
  author_email: 'someone@example.test',
  created_on: '2026-12-24T00:00:00Z',
  versions,
});

describe('deployment-versions', () => {
  it('finds the serving versions wherever they sit in the document', () => {
    expect(versionsOf(deployment([{ version_id: A, percentage: 100 }]))).toEqual([{ id: A, percentage: 100 }]);
    expect(versionsOf({ result: { deployments: [deployment([{ version_id: A, percentage: 60 }, { version_id: B, percentage: 40 }])] } })).toHaveLength(2);
  });

  it('says whether one version serves alone at 100%', () => {
    expect(servesAlone(deployment([{ version_id: A, percentage: 100 }]), A)).toBe(true);
    expect(servesAlone(deployment([{ version_id: A, percentage: 100 }]), B)).toBe(false);
    expect(servesAlone(deployment([{ version_id: A, percentage: 50 }, { version_id: B, percentage: 50 }]), A)).toBe(false);
    expect(servesAlone({}, A)).toBe(false);
  });

  it('prints only version IDs and percentages, never the rest of the file', () => {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dv-')), 'status.json');
    fs.writeFileSync(file, JSON.stringify(deployment([{ version_id: A, percentage: 100 }])));
    const run = spawnSync('node', ['scripts/deployment-versions.mjs', file, '--expect', A], { cwd: path.resolve(__dirname, '../..'), encoding: 'utf8' });
    expect(run.status).toBe(0);
    expect(run.stdout).toBe(`${A} 100%\n`);
    expect(run.stdout + run.stderr).not.toContain('example.test');
    const wrong = spawnSync('node', ['scripts/deployment-versions.mjs', file, '--expect', B], { cwd: path.resolve(__dirname, '../..'), encoding: 'utf8' });
    expect(wrong.status).toBe(1);
  });

  it('fails loudly, with exit 2, when the output has no version list', () => {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dv-')), 'odd.json');
    fs.writeFileSync(file, JSON.stringify({ something: 'else' }));
    const run = spawnSync('node', ['scripts/deployment-versions.mjs', file], { cwd: path.resolve(__dirname, '../..'), encoding: 'utf8' });
    expect(run.status).toBe(2);
  });
});
