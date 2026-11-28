import { NextResponse } from "next/server";

interface Bucket {
  timestamps: number[];
  lastSeen: number;
}

export interface RateLimitOptions {
  /** Logical bucket namespace, e.g. "rooms:create" */
  scope: string;
  /** Maximum requests allowed within windowMs */
  limit: number;
  /** Sliding window duration in milliseconds */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

const MAX_BUCKETS = 5_000;

const globalLimiter = globalThis as unknown as {
  fandingRateLimitBuckets?: Map<string, Bucket>;
};

function buckets(): Map<string, Bucket> {
  if (!globalLimiter.fandingRateLimitBuckets) {
    globalLimiter.fandingRateLimitBuckets = new Map();
  }
  return globalLimiter.fandingRateLimitBuckets;
}

export function getClientIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  return "unknown";
}

function pruneOverflow(map: Map<string, Bucket>, now: number, maxAgeMs: number): void {
  if (map.size < MAX_BUCKETS) return;
  for (const [k, b] of map) {
    if (now - b.lastSeen > maxAgeMs) {
      map.delete(k);
    }
  }
  // If still above cap, evict oldest entries (Map preserves insertion order)
  while (map.size >= MAX_BUCKETS) {
    const oldestKey = map.keys().next().value;
    if (oldestKey === undefined) break;
    map.delete(oldestKey);
  }
}

export function checkRateLimit(
  request: Request,
  options: RateLimitOptions,
  now = Date.now(),
): RateLimitResult {
  const map = buckets();
  const ip = getClientIp(request);
  const key = `${options.scope}:${ip}`;
  const cutoff = now - options.windowMs;

  let bucket = map.get(key);
  if (!bucket) {
    pruneOverflow(map, now, Math.max(options.windowMs, 60_000));
    bucket = { timestamps: [], lastSeen: now };
    map.set(key, bucket);
  } else {
    // Refresh LRU order
    map.delete(key);
    map.set(key, bucket);
  }

  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);
  bucket.lastSeen = now;

  if (bucket.timestamps.length >= options.limit) {
    const oldestInWindow = bucket.timestamps[0] ?? now;
    const retryAfterMs = Math.max(1_000, oldestInWindow + options.windowMs - now);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.ceil(retryAfterMs / 1_000),
    };
  }

  bucket.timestamps.push(now);
  return {
    allowed: true,
    remaining: Math.max(0, options.limit - bucket.timestamps.length),
    retryAfterSec: 0,
  };
}

export function enforceRateLimit(
  request: Request,
  options: RateLimitOptions,
): NextResponse | null {
  const result = checkRateLimit(request, options);
  if (result.allowed) return null;

  return NextResponse.json(
    { error: "操作太频繁，请稍后再试" },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSec),
      },
    },
  );
}

export function resetRateLimitsForTest(): void {
  buckets().clear();
}
