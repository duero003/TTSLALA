// Basic fixed-window rate limiter (PRD section 13: "basic rate limiting").
//
// In-memory, so each Vercel server instance counts on its own. That is enough to
// stop accidental floods at ~20 users. If you ever need a hard guarantee, swap
// the Map for a shared store (for example a Supabase table or Upstash Redis)
// behind this same function signature.

export interface RateLimit {
  max: number;
  windowSeconds: number;
}

const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(
  key: string,
  limit: RateLimit,
  now: number = Date.now(),
): { ok: true } | { ok: false; retryAfterSeconds: number } {
  if (buckets.size > 2000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + limit.windowSeconds * 1000 });
    return { ok: true };
  }
  if (bucket.count >= limit.max) {
    return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }
  bucket.count += 1;
  return { ok: true };
}

/** For tests only. */
export function resetRateLimits(): void {
  buckets.clear();
}
