import { describe, it, expect } from "bun:test"
import { CacheManager } from "../src/core/cache-manager"
import { MissingEnvError } from "../src/errors"
import { resolveCacheOptions } from "../src/utils/env"

describe("CacheManager", () => {
  it("should throw MissingEnvError when autoEnv is true and no Redis env vars or config are present", () => {
    const originalHost = Bun.env["REDIS_HOST"]
    try {
      delete Bun.env["REDIS_HOST"]

      let caught: unknown
      try {
        resolveCacheOptions({ autoEnv: true })
      } catch (err) {
        caught = err
      }
      expect(caught instanceof MissingEnvError).toBe(true)
      expect(
        (caught as MissingEnvError).missingVariables.includes("REDIS_HOST")
      ).toBe(true)
    } finally {
      if (originalHost !== undefined) Bun.env["REDIS_HOST"] = originalHost
    }
  })

  it("should automatically fall back to memory store when Redis is unavailable", async () => {
    const cache = new CacheManager({
      redis: {
        host: "127.0.0.1",
        port: 59999,
        connectTimeout: 300,
        maxRetries: 0,
      },
      fallbackToMemory: true,
      defaultTtlSeconds: 10,
      autoEnv: false,
    })

    try {
      await cache.set("hero:1", { name: "Iris" })
      const result = await cache.get<{ name: string }>("hero:1")
      expect(result).toEqual({ name: "Iris" })
      expect(cache.activeStoreName).toBe("memory")
    } finally {
      await cache.close()
    }
  })

  it("should prevent cache stampede with getOrSet", async () => {
    const cache = new CacheManager({
      redis: {
        host: "127.0.0.1",
        port: 59999,
        connectTimeout: 300,
        maxRetries: 0,
      },
      fallbackToMemory: true,
      autoEnv: false,
    })

    try {
      let factoryExecutionCount = 0
      const slowFactory = async (): Promise<{
        count: number
        data: string
      }> => {
        factoryExecutionCount++
        await new Promise((resolve) => setTimeout(resolve, 50))
        return { count: factoryExecutionCount, data: "computed" }
      }

      // 5 concurrent calls for the same missing key
      const results = await Promise.all([
        cache.getOrSet("stampede:key", slowFactory),
        cache.getOrSet("stampede:key", slowFactory),
        cache.getOrSet("stampede:key", slowFactory),
        cache.getOrSet("stampede:key", slowFactory),
        cache.getOrSet("stampede:key", slowFactory),
      ])

      // Factory should have only executed once!
      expect(factoryExecutionCount).toBe(1)
      expect(results[0]).toEqual({ count: 1, data: "computed" })
      expect(results[1]).toEqual({ count: 1, data: "computed" })
      expect(results[2]).toEqual({ count: 1, data: "computed" })
      expect(results[3]).toEqual({ count: 1, data: "computed" })
      expect(results[4]).toEqual({ count: 1, data: "computed" })
    } finally {
      await cache.close()
    }
  })

  it("should support namespaced child managers", async () => {
    const cache = new CacheManager({
      redis: {
        host: "127.0.0.1",
        port: 59999,
        connectTimeout: 300,
        maxRetries: 0,
      },
      fallbackToMemory: true,
      autoEnv: false,
    })

    try {
      const userCache = cache.withNamespace("users")
      await userCache.set("profile:100", { username: "alex" })

      expect(await userCache.get("profile:100")).toEqual({ username: "alex" })
      // Root cache should have the key prefixed
      expect(await cache.get("users:profile:100")).toEqual({
        username: "alex",
      })
    } finally {
      await cache.close()
    }
  })

  it("should delete and clear keys in fallback mode", async () => {
    const cache = new CacheManager({
      redis: {
        host: "127.0.0.1",
        port: 59999,
        connectTimeout: 300,
        maxRetries: 0,
      },
      fallbackToMemory: true,
      autoEnv: false,
    })

    try {
      await cache.set("item:1", "A")
      await cache.set("item:2", "B")

      expect(await cache.has("item:1")).toBe(true)
      await cache.del("item:1")
      expect(await cache.has("item:1")).toBe(false)

      await cache.clear()
      expect(await cache.has("item:2")).toBe(false)
    } finally {
      await cache.close()
    }
  })
})
