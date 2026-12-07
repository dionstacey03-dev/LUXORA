export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

export interface FixedWindowLimiterOptions {
  maxRequests: number;
  windowMs: number;
  maxKeys?: number;
}

/**
 * Bounded in-process fixed-window limiter.
 * Use shared storage (for example Redis) when deploying multiple serverless instances.
 */
export function createFixedWindowLimiter({
  maxRequests,
  windowMs,
  maxKeys = 10_000,
}: FixedWindowLimiterOptions) {
  if (!Number.isInteger(maxRequests) || maxRequests < 1) {
    throw new Error('maxRequests must be a positive integer.');
  }
  if (!Number.isFinite(windowMs) || windowMs <= 0) {
    throw new Error('windowMs must be greater than zero.');
  }
  if (!Number.isInteger(maxKeys) || maxKeys < 1) {
    throw new Error('maxKeys must be a positive integer.');
  }

  const buckets = new Map<string, Bucket>();

  function pruneExpired(now: number) {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
  }

  return {
    check(key: string, now = Date.now()): RateLimitDecision {
      if (!key) throw new Error('A rate-limit key is required.');
      let bucket = buckets.get(key);

      if (!bucket || bucket.resetAt <= now) {
        if (buckets.size >= maxKeys) pruneExpired(now);
        if (buckets.size >= maxKeys && !buckets.has(key)) {
          return { allowed: false, remaining: 0, resetAt: now + windowMs };
        }
        bucket = { count: 0, resetAt: now + windowMs };
        buckets.set(key, bucket);
      }

      if (bucket.count >= maxRequests) {
        return { allowed: false, remaining: 0, resetAt: bucket.resetAt };
      }

      bucket.count += 1;
      return {
        allowed: true,
        remaining: maxRequests - bucket.count,
        resetAt: bucket.resetAt,
      };
    },
    get size() {
      return buckets.size;
    },
  };
}
