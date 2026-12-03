import "server-only";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import type { RateLimitResult } from "@/types/auth";

interface RpcRateRow {
  allowed: boolean;
  remaining: number;
  reset_at: Date;
}

// Persistent Postgres rate limit with automatic in-memory fallback if DB RPC fails
export async function checkPersistentRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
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
