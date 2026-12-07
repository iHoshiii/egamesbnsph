import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { prisma } from "@/lib/prisma";
import { getRedisClient } from "@/lib/redis";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import type { RateLimitResult } from "@/types/auth";

interface RpcRateRow {
  allowed: boolean;
  remaining: number;
  reset_at: Date;
}

const limiters = new Map<string, Ratelimit>();

function getUpstashLimiter(limit: number, windowMs: number): Ratelimit | null {
  const redis = getRedisClient();
  if (!redis) return null;
  const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
  const cacheKey = `${limit}:${windowSec}`;
  const existing = limiters.get(cacheKey);
  if (existing) return existing;

  const created = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(limit, `${windowSec} s`),
    prefix: "eg:rl",
    analytics: false,
  });
  limiters.set(cacheKey, created);
  return created;
}

// Checks Upstash Redis first, then Postgres RPC, then local memory fallback
export async function checkPersistentRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const upstash = getUpstashLimiter(limit, windowMs);
  if (upstash) {
    try {
      const res = await upstash.limit(key);
      return {
        allowed: res.success,
        remaining: res.remaining,
        resetAt: res.reset,
      };
    } catch {
      // Fall through to Postgres RPC if Upstash is temporarily unreachable
    }
  }

  try {
    const rows = await prisma.$queryRaw<RpcRateRow[]>`
      SELECT allowed, remaining, reset_at
      FROM public.check_rate_limit(${key}, ${limit}::integer, ${windowMs}::integer)
    `;
    const row = rows[0];
    if (row) {
      return {
        allowed: Boolean(row.allowed),
        remaining: Number(row.remaining),
        resetAt: new Date(row.reset_at).getTime(),
      };
    }
  } catch {
    // Fall back to in-memory limiter if Postgres RPC is temporarily unreachable
  }
  return checkRateLimit(key, limit, windowMs);
}
