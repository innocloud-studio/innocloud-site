/**
 * A sliding window per key, held in the isolate's memory. It is a first line of defence, not a
 * global count: isolates come and go. The CONTACT_LIMITER binding adds a per-location limit.
 */
export function createRateLimiter(limit: number, windowMs: number, maxKeys = 5000) {
  const hits = new Map<string, number[]>();
  return (key: string, now = Date.now()): { allowed: boolean; retryAfter: number } => {
    const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return { allowed: false, retryAfter: Math.ceil((windowMs - (now - recent[0]!)) / 1000) };
    }
    recent.push(now);
    hits.delete(key);
    hits.set(key, recent);
    // Bounded memory: drop the longest-idle key.
    if (hits.size > maxKeys) hits.delete(hits.keys().next().value!);
    return { allowed: true, retryAfter: 0 };
  };
}
