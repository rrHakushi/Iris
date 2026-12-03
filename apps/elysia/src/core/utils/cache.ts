import { CacheManager } from "@NamelessLiberty/cache"

/**
 * Shared CacheManager instance for @NamelessLiberty/elysia.
 * Automatically connects to Redis if available, or seamlessly falls back
 * to an in-memory LRU cache when offline or unconfigured.
 */
const isTestEnv = Bun.env.NODE_ENV === "test" || Bun.env.BUN_ENV === "test"
const redisHost = Bun.env.REDIS_HOST
const redisPort = Bun.env.REDIS_PORT

if (!isTestEnv && (!redisHost || !redisPort)) {
  throw new Error(
    "Missing required Redis environment variable(s): REDIS_HOST and/or REDIS_PORT"
  )
}

export const cache = new CacheManager({
  autoEnv: false,
  redis:
    redisHost && redisPort
      ? {
          host: redisHost,
          port: Number(redisPort),
          password: Bun.env.REDIS_PASSWORD || undefined,
          db: Bun.env.REDIS_DB ? Number(Bun.env.REDIS_DB) : 0,
        }
      : undefined,
  defaultTtlSeconds: Bun.env.CACHE_DEFAULT_TTL
    ? Number(Bun.env.CACHE_DEFAULT_TTL)
    : 300,
  fallbackToMemory: true,
  logger: false,
})

export type CacheInstance = typeof cache
