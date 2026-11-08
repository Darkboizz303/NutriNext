// Tiny fixed-window rate limiter (pure logic, no server imports, so it is easy to test).

export type Bucket = { count: number; resetAt: number };
export type LimitResult = { ok: true } | { ok: false; retryAfterSec: number };

export function checkRateLimit(
  store: Map<string, Bucket>,
  key: string,
  max: number,
  windowMs: number,
  now: number = Date.now(),
): LimitResult {
  // Keep memory bounded: drop expired buckets once the map gets big.
  if (store.size > 5000) {
    for (const [k, b] of store) if (b.resetAt <= now) store.delete(k);
  }
  const b = store.get(key);
  if (!b || b.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  if (b.count >= max) {
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((b.resetAt - now) / 1000)) };
  }
  b.count++;
  return { ok: true };
}

export function tooManyMessage(retryAfterSec: number): string {
  if (retryAfterSec < 90) return `Too many requests — please wait ${retryAfterSec} seconds and try again.`;
  return `Too many requests — please try again in about ${Math.ceil(retryAfterSec / 60)} minutes.`;
}
