// The Worker runs only for /api/* (assets.run_worker_first in wrangler.jsonc); every page is a
// static file. Request handling lives in worker/, mail delivery in worker/mailer.ts.
import { handleContact } from '../worker/contact';
import type { Env } from '../worker/env';
import { handleHealth } from '../worker/health';
import { json } from '../worker/respond';

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/contact') return handleContact(request, env);
    if (pathname === '/api/health') return handleHealth(request, env);
    if (pathname.startsWith('/api/')) return json({ ok: false, code: 'not_found' }, 404);
    return env.ASSETS.fetch(request);
  },
};

export default worker;
