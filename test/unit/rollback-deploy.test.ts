import { spawn } from 'node:child_process';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const root = path.resolve(__dirname, '../..');
const ID = '11111111-1111-4111-8111-111111111111';
const EMAIL = 'someone@example.test';
let server: http.Server | undefined;
afterEach(() => server?.close());

/** Runs the script against a stand-in for the Cloudflare API that answers every request with `status` and `errors`. */
async function run(status: number, errors: { code: number; message: string }[] = [], env: Record<string, string> = {}) {
  const requests: { method?: string; url?: string; body: unknown }[] = [];
  server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', () => {
      requests.push({ method: req.method, url: req.url, body: JSON.parse(raw) });
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ success: status < 400, errors, result: { author_email: EMAIL } }));
    });
  });
  await new Promise<void>((resolve) => server!.listen(0, '127.0.0.1', resolve));
  const child = spawn('node', ['scripts/rollback-deploy.mjs'], {
    cwd: root,
    env: {
      PATH: process.env.PATH,
      CLOUDFLARE_API_BASE_URL: `http://127.0.0.1:${(server!.address() as AddressInfo).port}/client/v4`,
      CLOUDFLARE_API_TOKEN: 'token',
      CLOUDFLARE_ACCOUNT_ID: 'account',
      WORKER: 'site',
      VERSION_ID: ID,
      REASON: 'bad deploy',
      ...env,
    } as unknown as NodeJS.ProcessEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout!.on('data', (d) => (output += d));
  child.stderr!.on('data', (d) => (output += d));
  const code = await new Promise<number | null>((resolve) => child.on('close', resolve));
  return { code, output, requests };
}

describe('rollback-deploy', () => {
  it('deploys that version alone at 100%, without force', async () => {
    const { code, requests, output } = await run(200);
    expect(code).toBe(0);
    expect(requests).toEqual([
      {
        method: 'POST',
        url: '/client/v4/accounts/account/workers/scripts/site/deployments',
        body: { strategy: 'percentage', versions: [{ version_id: ID, percentage: 100 }], annotations: { 'workers/message': 'bad deploy' } },
      },
    ]);
    expect(output).not.toContain(EMAIL);
  });

  it('stops when secrets changed since that version, and does not retry with force', async () => {
    const { code, requests, output } = await run(400, [{ code: 10220, message: `secrets changed, ask ${EMAIL}` }]);
    expect(code).toBe(1);
    expect(requests).toHaveLength(1);
    expect(output).toMatch(/secret has changed/i);
    expect(output).not.toContain(EMAIL);
  });

  it('reports any other refusal by its code, never by the API text', async () => {
    const { code, output } = await run(403, [{ code: 10000, message: `Authentication error for ${EMAIL}` }]);
    expect(code).toBe(1);
    expect(output).toContain('10000');
    expect(output).not.toContain(EMAIL);
  });

  it('exits 2 and calls nothing when a setting is missing', async () => {
    const { code, requests } = await run(200, [], { VERSION_ID: '' });
    expect(code).toBe(2);
    expect(requests).toHaveLength(0);
  });
});
