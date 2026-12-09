import "reflect-metadata"
import { describe, it, expect } from "bun:test"
import { Test, TestingModule } from "@nestjs/testing"
import { CacheManager } from "../src/core/cache-manager"
import { CACHE_MANAGER } from "../src/nestjs/cache.constants"
import { CacheModule } from "../src/nestjs/cache.module"
import { CacheService } from "../src/nestjs/cache.service"

describe("CacheModule (NestJS)", () => {
  it("should compile synchronously with forRoot and inject CacheService", async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        CacheModule.forRoot({
          redis: {
            host: "127.0.0.1",
            port: 59999,
            connectTimeout: 200,
            maxRetries: 0,
          },
          fallbackToMemory: true,
          autoEnv: false,
        }),
      ],
    }).compile()

    try {
      const cacheService = moduleRef.get<CacheService>(CacheService)
      const cacheManager = moduleRef.get<CacheManager>(CACHE_MANAGER)

      expect(cacheService !== null && cacheService !== undefined).toBe(true)
      expect(cacheManager !== null && cacheManager !== undefined).toBe(true)
      expect(cacheService.manager).toBe(cacheManager)

      await cacheService.set("nest:key", { ok: true })
      expect(await cacheService.get("nest:key")).toEqual({ ok: true })
    } finally {
      await moduleRef.close()
    }
  })

  it("should compile asynchronously with forRootAsync", async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        CacheModule.forRootAsync({
          useFactory: () => ({
            redis: {
              host: "127.0.0.1",
              port: 59999,
              connectTimeout: 200,
              maxRetries: 0,
            },
            fallbackToMemory: true,
            autoEnv: false,
          }),
        }),
      ],
    }).compile()

    try {
      const cacheService = moduleRef.get<CacheService>(CacheService)
      expect(cacheService !== null && cacheService !== undefined).toBe(true)

      await cacheService.set("async:key", "hello-async")
      expect(await cacheService.get("async:key")).toEqual("hello-async")
    } finally {
      await moduleRef.close()
    }
  })
})
