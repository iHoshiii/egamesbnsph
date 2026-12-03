import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cachedJson,
  getMarketplaceCacheVersion,
  getRedisClient,
  invalidateCache,
  invalidateListingsCache,
  resetRedisClientForTest,
} from "./redis";

describe("redis cache helpers without credentials", () => {
  const origUrl = process.env.UPSTASH_REDIS_REST_URL;
  const origToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  afterEach(() => {
    process.env.UPSTASH_REDIS_REST_URL = origUrl;
    process.env.UPSTASH_REDIS_REST_TOKEN = origToken;
    resetRedisClientForTest();
  });

  it("returns null client and fails open on cachedJson when env vars are missing", async () => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    resetRedisClientForTest();

    expect(getRedisClient()).toBeNull();
    const loader = vi.fn().mockResolvedValue({ ok: true });
    await expect(cachedJson("test:key", 30, loader)).resolves.toEqual({ ok: true });
    expect(loader).toHaveBeenCalledTimes(1);
    await expect(getMarketplaceCacheVersion()).resolves.toBe(0);
    await expect(invalidateCache("test:key")).resolves.toBeUndefined();
    await expect(invalidateListingsCache()).resolves.toBeUndefined();
  });
});
