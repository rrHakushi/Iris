import { CacheManager, SerializableValue } from "@NamelessLiberty/cache"
import { CACHE_TTL, IS_TEST } from "../../constants"

/**
 * Shared CacheManager instance for @NamelessLiberty/elysia.
 * Automatically connects to Redis if available, or seamlessly falls back
 * to an in-memory LRU cache when offline or unconfigured.
 */
const redisHost = Bun.env.REDIS_HOST
const redisPort = Bun.env.REDIS_PORT

if (!IS_TEST && (!redisHost || !redisPort)) {
  throw new Error("Missing required Redis environment variable(s): REDIS_HOST and/or REDIS_PORT")
}

export const cache = new CacheManager({
  autoEnv: false,
  redis:
    redisHost && redisPort
      ? {
          host: redisHost,
          port: Number(redisPort),
          password: Bun.env.REDIS_PASSWORD || undefined,
          ...(Bun.env.REDIS_DB ? { db: Number(Bun.env.REDIS_DB) } : {}),
        }
      : undefined,
  defaultTtlSeconds: Bun.env.CACHE_DEFAULT_TTL ? Number(Bun.env.CACHE_DEFAULT_TTL) : CACHE_TTL.DEFAULT_SECONDS,
  fallbackToMemory: true,
  logger: false,
})

/**
 * Invalidates one or more cached entries by deleting their keys from the cache.
 *
 * @param keys - A single cache key or an array of cache keys to delete.
 * @returns The number of keys that were removed from the cache.
 */
export async function invalidateCache(keys: string | string[]): Promise<number> {
  return await cache.del(keys)
}

/**
 * Retrieves a cached value by key.
 *
 * @template T - Expected type of the cached value.
 * @param key - The cache key to look up.
 * @returns The cached value, or `null` if the key does not exist.
 */
export async function getCachedData<T extends SerializableValue = SerializableValue>(key: string): Promise<T | null> {
  return (await cache.get(key)) as T | null
}

/**
 * Stores a value in the cache under the given key.
 *
 * @param key - The cache key to set.
 * @param value - The value to store in the cache.
 * @param ttl - Optional time-to-live in seconds; falls back to the cache default if omitted.
 */
export async function setCachedData(key: string, value: unknown, ttl?: number): Promise<void> {
  await cache.set(key, value, ttl)
}

export type CacheInstance = typeof cache
