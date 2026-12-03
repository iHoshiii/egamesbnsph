import { Redis } from "@upstash/redis";

let cachedClient: Redis | null | undefined;

export const CACHE_KEYS = {
  CATEGORIES: "eg:categories:v1",
  HOME_LISTINGS: "eg:home-listings:v1",
  VERIFIED_MIDMEN: "eg:verified-midmen:v1",
  MARKETPLACE_VER: "eg:marketplace:ver",
} as const;

// Lazily initializes Upstash Redis only when REST credentials are configured
export function getRedisClient(): Redis | null {
  if (cachedClient !== undefined) return cachedClient;
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  cachedClient = url && token ? new Redis({ url, token }) : null;
  return cachedClient;
}

export function resetRedisClientForTest() {
  cachedClient = undefined;
}

// Fail-open JSON cache so Redis downtime or missing keys never break reads
export async function cachedJson<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>,
): Promise<T> {
  const redis = getRedisClient();
  if (!redis) return loader();

  try {
    const hit = await redis.get<T>(key);
    if (hit !== null && hit !== undefined) return hit;
  } catch {
    return loader();
  }

  const fresh = await loader();
  try {
    await redis.set(key, fresh, { ex: ttlSeconds });
  } catch {
    // Ignore cache write errors so the response still succeeds
  }
  return fresh;
}

export async function invalidateCache(...keys: string[]): Promise<void> {
  const redis = getRedisClient();
  if (!redis || keys.length === 0) return;
  try {
    await redis.del(...keys);
  } catch {
    // Best-effort invalidation
  }
}

export async function getMarketplaceCacheVersion(): Promise<number> {
  const redis = getRedisClient();
  if (!redis) return 0;
  try {
    const ver = await redis.get<number>(CACHE_KEYS.MARKETPLACE_VER);
    return typeof ver === "number" ? ver : 0;
  } catch {
    return 0;
  }
}

export async function invalidateListingsCache(): Promise<void> {
  const redis = getRedisClient();
  if (!redis) return;
  try {
    await Promise.all([
      redis.del(CACHE_KEYS.HOME_LISTINGS),
      redis.incr(CACHE_KEYS.MARKETPLACE_VER),
    ]);
  } catch {
    // Best-effort invalidation
  }
}
