import { RedisClient } from "bun"
import type { ICacheStore, RedisConfig, SerializableValue } from "../types.js"
import { defaultSerializer, type ISerializer } from "./serializer.js"

/**
 * Event callbacks provided by CacheManager to track Redis connection lifecycle.
 */
export interface RedisStoreCallbacks {
  /**
   * Invoked when Redis connection is established and ready to process commands.
   */
  onReady?: () => void
  /**
   * Invoked when an error occurs on the Redis client.
   * @param err - Error encountered
   */
  onError?: (err: Error) => void
  /**
   * Invoked when the Redis connection closes.
   */
  onClose?: () => void
  /**
   * Invoked when Redis begins reconnecting.
   */
  onReconnect?: () => void
}

function resolveRedisUrl(config: RedisConfig): string {
  if (config.url) return config.url
  const host = config.host ?? "localhost"
  const port = config.port ?? 6379
  const db = config.db ?? 0
  const user = config.username ? encodeURIComponent(config.username) : ""
  const pass = config.password ? encodeURIComponent(config.password) : ""
  const auth = user || pass ? `${user}:${pass}@` : ""
  return `redis://${auth}${host}:${port}/${db}`
}

/**
 * Redis-backed cache store wrapping Bun's built-in `RedisClient` with
 * auto-reconnect, lifecycle event callbacks, and auto-pipelined batch operations.
 */
export class RedisStore implements ICacheStore {
  public readonly name = "redis" as const

  private readonly client: RedisClient
  private readonly serializer: ISerializer
  private isConnected = false

  constructor(
    config: RedisConfig = {},
    callbacks: RedisStoreCallbacks = {},
    serializer: ISerializer = defaultSerializer
  ) {
    this.serializer = serializer

    const {
      url: _url,
      host: _host,
      port: _port,
      username: _username,
      password: _password,
      db: _db,
      connectTimeout = 5000,
      maxRetries = 10,
      ...restConfig
    } = config

    this.client = new RedisClient(resolveRedisUrl(config), {
      connectionTimeout: connectTimeout,
      maxRetries,
      autoReconnect: true,
      enableAutoPipelining: true,
      enableOfflineQueue: false,
      ...restConfig,
    })

    this.setupEventHandlers(callbacks)
  }

  private setupEventHandlers(callbacks: RedisStoreCallbacks): void {
    this.client.onconnect = () => {
      this.isConnected = true
      callbacks.onReady?.()
    }

    this.client.onclose = (err: Error) => {
      this.isConnected = false
      if (err) {
        callbacks.onError?.(err)
      }
      callbacks.onClose?.()
    }
  }

  public async connect(): Promise<void> {
    if (!this.client.connected) {
      try {
        await this.client.connect()
        this.isConnected = true
      } catch {
        this.isConnected = false
      }
    }
  }

  public get ready(): boolean {
    return this.isConnected && this.client.connected
  }

  public get rawClient(): RedisClient {
    return this.client
  }

  public async get<T = SerializableValue>(key: string): Promise<T | null> {
    const raw = await this.client.get(key)
    if (raw === null || raw === undefined) {
      return null
    }
    return this.serializer.deserialize<T>(raw)
  }

  public async set<T = SerializableValue>(
    key: string,
    value: T,
    ttlSeconds?: number
  ): Promise<void> {
    const serialized = this.serializer.serialize<T>(value)
    if (ttlSeconds && ttlSeconds > 0) {
      await this.client.set(key, serialized, "EX", ttlSeconds)
    } else {
      await this.client.set(key, serialized)
    }
  }

  public async del(key: string | string[]): Promise<number> {
    const keys = Array.isArray(key) ? key : [key]
    if (keys.length === 0) return 0
    return await this.client.del(...keys)
  }

  public async has(key: string): Promise<boolean> {
    return await this.client.exists(key)
  }

  public async mget<T = SerializableValue>(
    keys: string[]
  ): Promise<(T | null)[]> {
    if (keys.length === 0) return []
    const results = await this.client.mget(...keys)
    return results.map((val: string | null) =>
      val !== null && val !== undefined
        ? this.serializer.deserialize<T>(val)
        : null
    )
  }

  public async mset<T = SerializableValue>(
    entries: Array<{ key: string; value: T; ttlSeconds?: number }>
  ): Promise<void> {
    if (entries.length === 0) return

    await Promise.all(
      entries.map((entry) => {
        const serialized = this.serializer.serialize<T>(entry.value)
        if (entry.ttlSeconds && entry.ttlSeconds > 0) {
          return this.client.set(entry.key, serialized, "EX", entry.ttlSeconds)
        }
        return this.client.set(entry.key, serialized)
      })
    )
  }

  public async clear(pattern = "*"): Promise<void> {
    let cursor = "0"
    do {
      const [nextCursor, keys] = await this.client.scan(
        cursor,
        "MATCH",
        pattern,
        "COUNT",
        100
      )
      cursor = nextCursor
      if (keys.length > 0) {
        await this.client.del(...keys)
      }
    } while (cursor !== "0")
  }

  public async isHealthy(): Promise<boolean> {
    try {
      const ping = await this.client.ping()
      return ping === "PONG"
    } catch {
      return false
    }
  }

  public async close(): Promise<void> {
    this.isConnected = false
    try {
      this.client.close()
    } catch {
      /* ignored */
    }
  }
}
