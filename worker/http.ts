import { log } from './log';

export const DEFAULT_TIMEOUT_MS = 8000;

/**
 * fetch with a hard deadline, and one log line per call. `label` names the dependency ("turnstile",
 * "mail.resend"); the URL is never logged because a webhook URL is a secret. Rejects like fetch does
 * (a TimeoutError on timeout), so callers keep their own failure handling.
 */
export async function timedFetch(label: string, url: string, init: RequestInit = {}, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<Response> {
  const started = Date.now();
  try {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    log(response.ok ? 'info' : 'warn', 'upstream', { label, status: response.status, ms: Date.now() - started });
    return response;
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'TimeoutError';
    log('error', 'upstream', { label, outcome: timedOut ? 'timeout' : 'network_error', ms: Date.now() - started });
    throw error;
  }
}
