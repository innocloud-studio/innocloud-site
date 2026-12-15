import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildPayload, findKey } from '../../scripts/ping-indexnow.mjs';

const KEY = 'a'.repeat(32);

describe('buildPayload', () => {
  const body = buildPayload(KEY);

  it('names the host, the key and where the key file lives', () => {
    expect(body.host).toBe('innocloud.com');
    expect(body.key).toBe(KEY);
    expect(body.keyLocation).toBe(`https://innocloud.com/${KEY}.txt`);
  });

  it('submits the four main pages on the production origin', () => {
    expect(body.urlList).toEqual([
      'https://innocloud.com/',
      'https://innocloud.com/work',
      'https://innocloud.com/services',
      'https://innocloud.com/about',
    ]);
  });
});

describe('findKey', () => {
  const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'indexnow-'));

  it('reads the key from the one key file in public/', () => {
    const d = dir();
    fs.writeFileSync(path.join(d, `${KEY}.txt`), KEY);
    fs.writeFileSync(path.join(d, 'robots.txt'), 'User-agent: *');
    expect(findKey(d)).toBe(KEY);
  });

  it('refuses a key file whose content is not its own name', () => {
    const d = dir();
    fs.writeFileSync(path.join(d, `${KEY}.txt`), 'something else');
    expect(() => findKey(d)).toThrow(/must contain exactly its own name/);
  });

  it('refuses a public/ with no key file', () => {
    expect(() => findKey(dir())).toThrow(/found 0/);
  });

  it('the repository key file is valid', () => {
    expect(findKey()).toMatch(/^[a-f0-9]{32}$/);
  });
});
