type RateLimitEntry = {
  count: number;
  resetAt: number;
};

const MAX_TRACKED_CLIENTS = 5_000;
const buckets = new Map<string, RateLimitEntry>();

export type RateLimitResult =
  | { allowed: true; remaining: number; resetAt: number }
  | { allowed: false; remaining: 0; resetAt: number; retryAfterSeconds: number };

function pruneExpired(now: number) {
  for (const [key, entry] of buckets) {
    if (entry.resetAt <= now) buckets.delete(key);
  }
}

/**
 * Best-effort fixed-window limiter. Serverless instances each keep their own
 * map, so this is a speed bump against bursts, not a global quota.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): RateLimitResult {
  if (buckets.size > MAX_TRACKED_CLIENTS) {
    pruneExpired(now);
    if (buckets.size > MAX_TRACKED_CLIENTS) {
      // Drop the oldest half if the map is still too large.
      const keys = Array.from(buckets.keys()).slice(0, Math.floor(MAX_TRACKED_CLIENTS / 2));
      for (const oldKey of keys) buckets.delete(oldKey);
    }
  }

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: Math.max(0, limit - 1), resetAt };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: existing.resetAt,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
  };
}

export function getClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  const ip = first || request.headers.get("x-real-ip")?.trim() || "anonymous";
  return ip.slice(0, 80);
}

export function rateLimitKey(scope: string, request: Request): string {
  return `${scope}:${getClientKey(request)}`;
}

export function rateLimitHeaders(result: RateLimitResult, limit: number): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };
  if (!result.allowed) {
    headers["Retry-After"] = String(result.retryAfterSeconds);
  }
  return headers;
}
