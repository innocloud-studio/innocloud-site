import type { Env } from './env';
import { json } from './respond';

/** Only a git SHA is echoed back, so a mistyped or hostile variable cannot put other text in a public reply. */
const SHA = /^[0-9a-f]{7,40}$/;

/**
 * Liveness for monitors: a 200 means the Worker is running and routing /api/*. It checks no dependency
 * (mail, Turnstile) on purpose: it is public, so it must not reveal what is configured or spend a call.
 * `commit` says which deploy answered; the deploy workflows pass it with `--var COMMIT_SHA:<sha>`.
 */
export function handleHealth(request: Request, env: Pick<Env, 'COMMIT_SHA'>): Response {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, code: 'method_not_allowed' }, 405, { Allow: 'GET, HEAD' });
  }
  const commit = env.COMMIT_SHA && SHA.test(env.COMMIT_SHA) ? env.COMMIT_SHA : 'unknown';
  return json({ ok: true, commit });
}
