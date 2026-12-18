import "./core/typebox/setup"
import { Elysia, NotFound, ValidationError } from "elysia"
import { openapi } from "@elysia/openapi"
import { cors } from "@elysia/cors"
import { compress } from "@elysia/compress"
import { cron, Patterns } from "@elysia/cron"
import { serverTiming } from "@elysia/server-timing"
import { opentelemetry } from "@elysia/opentelemetry"
import { BatchSpanProcessor } from "@opentelemetry/sdk-trace-node"
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-proto"
import { rateLimit, memoryStore, firstOf, header, custom, ip } from "elysia-nazli"
import type { RedisClientLike } from "elysia-nazli"
import { redisStore } from "elysia-nazli/redis"
import { RedisClient } from "bun"
import { resolveSessionFromRequest } from "./core/plugins/session"
import { isHttpError } from "./core/errors/http-errors"
import { wsHub } from "./core/ws/ws.serv"
import type { IrisWebSocket } from "./core/ws/ws.serv"
import { isPrivateLanOrigin, tesseractServ } from "./apps/tesseract/signaling/tesseract.serv"
import { API_URLS, HTTP_STATUS, IS_PROD, IS_TEST, SERVER_LIMITS, TIME, WS_CLOSE_CODE } from "./constants"
import { ActivityServ } from "./apps/eleuthia/activity/activity.serv"
import { MediaQueueManager } from "./apps/borealis/sync/media.queue"
import { LibraryWatcherManager } from "./apps/borealis/library/library.watcher"
import { startLibraryScanWorker } from "./apps/borealis/library/library.queue"
import { apps } from "./apps"
import { websocket } from "elysia/websocket"

declare global {
  interface BigInt {
    toJSON(): number | string
  }
}

if (!("toJSON" in BigInt.prototype)) {
  ;(BigInt.prototype as unknown as { toJSON?: () => number | string }).toJSON = function toJSON() {
    const num = Number(this)
    return Number.isSafeInteger(num) ? num : this.toString()
  }
}

const authTimeouts = new WeakMap<object, ReturnType<typeof setTimeout>>()

const isDev = !IS_PROD

function extractPathname(url: string): string {
  const schemeIdx = url.indexOf("://")
  const start = schemeIdx !== -1 ? url.indexOf("/", schemeIdx + "://".length) : 0
  if (start === -1) return "/"
  const qIdx = url.indexOf("?", start)
  return qIdx === -1 ? url.slice(start) : url.slice(start, qIdx)
}

function isWsRoute(pathname: string): boolean {
  return pathname === "/ws" || pathname.startsWith("/ws/") || pathname === "/tesseract/ws" || pathname === "/tesseract/events"
}

const allowedOrigins = new Set<string>()
if (API_URLS.next) {
  try {
    allowedOrigins.add(new URL(API_URLS.next).origin)
  } catch {
    /* ignored */
  }
}

function createRateLimitPlugin() {
  const redisHost = Bun.env.REDIS_HOST
  const redisPortRaw = Bun.env.REDIS_PORT
  const redisPort = redisPortRaw ? Number(redisPortRaw) : NaN

  const useRedis = !IS_TEST && Boolean(redisHost && Number.isFinite(redisPort) && redisPort > 0)
  const auth = Bun.env.REDIS_PASSWORD ? `:${encodeURIComponent(Bun.env.REDIS_PASSWORD)}@` : ""
  const dbRaw = Bun.env.REDIS_DB
  const db = dbRaw !== undefined && dbRaw !== "" ? Number(dbRaw) : undefined
  const dbPath = db !== undefined && Number.isFinite(db) ? `/${db}` : ""
  const redisUrl = `redis://${auth}${redisHost}:${redisPort}${dbPath}`

  const store = useRedis
    ? redisStore({
        client: new RedisClient(redisUrl, {
          maxRetries: 1,
          enableOfflineQueue: false,
        }) as unknown as RedisClientLike,
        prefix: "iris:rl",
        adapter: "bun",
      })
    : memoryStore({ maxEntries: 50_000 })

  return rateLimit({
    pluginName: "iris-rate-limiter",
    algorithm: "gcra",
    limit: 200,
    window: "1m",
    store,
    ...(useRedis
      ? {
          fallbackStore: { type: "memory", maxEntries: 50_000 },
          storeTimeout: "250ms",
          onStoreError: "allow" as const,
        }
      : {}),
    hashKeys: true,
    trustProxy: true,
    key: firstOf(
      header("x-api-key"),
      header("apikey"),
      header("x-api"),
      custom((ctx) => {
        const auth = ctx.request.headers.get("authorization")
        if (auth?.startsWith("Bearer ")) {
          return `bearer:${auth.slice("Bearer ".length).trim()}`
        }
        if (auth?.startsWith("ApiKey ")) {
          return `apikey:${auth.slice("ApiKey ".length).trim()}`
        }
        return undefined
      }),
      ip({ trustProxy: true })
    ),
    skip: (ctx) => {
      const pathname = extractPathname(ctx.request.url)
      return (
        isWsRoute(pathname) ||
        pathname.startsWith("/public/") ||
        pathname.startsWith("/openapi") ||
        pathname.startsWith("/borealis/library/stream/") ||
        pathname.startsWith("/borealis/library/subtitles/")
      )
    },
  })
}

const baseApp = new Elysia().use(compress()).use(serverTiming({ enabled: isDev }))

if (!IS_TEST) {
  baseApp.use(
    opentelemetry({
      serviceName: "iris-elysia",
      spanProcessors: [new BatchSpanProcessor(new OTLPTraceExporter())],
    })
  )

  baseApp.use(
    cron({
      name: "activity-retention-cleanup",
      pattern: Patterns.everyDayAt("03:00"),
      run: async () => {
        try {
          await ActivityServ.purgeOldActivities(TIME.DAYS_PER_MONTH)
        } catch (err) {
          console.warn(`Activity retention cron failed: ${err instanceof Error ? err.message : err}`)
        }
      },
    })
  )

  if (!isDev) {
    baseApp.use(
      cron({
        name: "borealis-weekly-active-sync",
        pattern: Patterns.everyWeekOn(Patterns.SUNDAY, "03:00"),
        run: async () => {
          try {
            await MediaQueueManager.triggerActiveMediaSync()
          } catch (err) {
            console.warn(`Borealis weekly active sync cron failed: ${err instanceof Error ? err.message : err}`)
          }
        },
      })
    )
  }
}

export const app = baseApp
  .use(
    cors({
      origin: (request: Request): boolean => {
        const origin = request.headers.get("origin")
        if (!origin) return true
        if (allowedOrigins.has(origin)) return true
        if (isPrivateLanOrigin(origin)) {
          if (isDev) return true
          if (extractPathname(request.url).startsWith("/tesseract")) return true
        }
        return false
      },
      credentials: true,
      methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "x-api-key", "apikey", "x-device-id", "x-client-type", "x-device-name"],
    })
  )
  .use(createRateLimitPlugin())
  .onError(({ error, request, set }) => {
    const { method, url } = request

    // 1. Custom RFC 9457 HttpErrors (4xx, 5xx)
    if (isHttpError(error)) {
      if (error.status >= HTTP_STATUS.INTERNAL_SERVER_ERROR) {
        console.error(`${method} ${url} -> ${error.status} [${error.code}]: ${error.message}`, error.cause ?? error.stack)
      } else {
        console.warn(`${method} ${url} -> ${error.status} [${error.code}]: ${error.message}`)
      }
      return error.toResponse()
    }

    // 2. TypeBox / Schema Validation errors
    if (error instanceof ValidationError) {
      console.warn(`${method} ${url} -> 422 [validation]: ${error.message}`)
      set.status = HTTP_STATUS.UNPROCESSABLE_ENTITY
      return {
        type: "validation",
        title: "Unprocessable Content",
        status: HTTP_STATUS.UNPROCESSABLE_ENTITY,
        code: "validation",
        detail: error.message,
      }
    }

    // 3. Built-in 404 Route Not Found
    if (error instanceof NotFound) {
      console.warn(`${method} ${url} -> 404 [not-found]: Route not found`)
      return error.toResponse()
    }

    // 4. Uncaught server exceptions
    console.error(`${method} ${url} -> 500 [internal-error]:`, error)
    set.status = HTTP_STATUS.INTERNAL_SERVER_ERROR
    return {
      type: "internal-server-error",
      title: "Internal Server Error",
      status: HTTP_STATUS.INTERNAL_SERVER_ERROR,
      code: "internal-server-error",
      detail: IS_PROD ? "An unexpected internal server error occurred." : error instanceof Error ? error.message : String(error),
    }
  })
  .use(apps)
  .use(
    openapi({
      provider: "scalar",
      scalar: {
        darkMode: true,
      },
      documentation: {
        servers: [
          {
            url: `${API_URLS.next}/elysia`,
            description: "Proxied API URL",
          },
        ],
      },
    })
  )
  .use(websocket())
  .ws("/ws", {
    async open(ws) {
      const wsObj = ws as unknown as {
        raw?: IrisWebSocket
        request?: Request
        close?: (code?: number, reason?: string) => void
      }
      const conn = wsObj.raw ?? (wsObj as unknown as IrisWebSocket)
      const request = wsObj.request
      let authenticatedUserId: string | null = null

      if (request) {
        try {
          const rawUrl = typeof request.url === "string" ? request.url : ""
          let token: string | undefined
          if (rawUrl) {
            const qIdx = rawUrl.indexOf("?")
            const searchParams = new URLSearchParams(qIdx === -1 ? "" : rawUrl.slice(qIdx + 1))
            token = searchParams.get("token") || searchParams.get("bearer") || undefined
          }
          const { user } = await resolveSessionFromRequest(request, undefined, token)
          if (user?.id) {
            authenticatedUserId = user.id
          }
        } catch {
          /* ignored */
        }
      }

      if (authenticatedUserId) {
        wsHub.register(conn, authenticatedUserId)
        if (isDev) {
          console.info(`WebSocket connected: user ${authenticatedUserId}`)
        }
        wsHub.send(conn, "auth:success", { userId: authenticatedUserId })
      } else {
        // Allow a 5-second grace period for client to authenticate via auth message frame
        const authTimeout = setTimeout(() => {
          if (!wsHub.hasConnection(conn)) {
            try {
              ws.close?.(WS_CLOSE_CODE.UNAUTHORIZED, "Unauthorized")
            } catch {
              /* ignored */
            }
          }
        }, SERVER_LIMITS.SHUTDOWN_TIMEOUT_MS)
        authTimeouts.set(conn, authTimeout)
      }
    },
    async message(ws, message) {
      const wsObj = ws as unknown as { raw?: IrisWebSocket }
      const conn = wsObj.raw ?? (wsObj as unknown as IrisWebSocket)
      await wsHub.handleMessage(conn, message)
    },
    close(ws) {
      const wsObj = ws as unknown as { raw?: IrisWebSocket }
      const conn = wsObj.raw ?? (wsObj as unknown as IrisWebSocket)
      const authTimeout = authTimeouts.get(conn)
      if (authTimeout) {
        clearTimeout(authTimeout)
        authTimeouts.delete(conn)
      }
      const hadUser = wsHub.hasConnection(conn)
      wsHub.unregister(conn)
      if (hadUser && isDev) {
        console.info("WebSocket disconnected")
      }
    },
  })
  .ws("/tesseract/ws", {
    async open(ws) {
      const wsObj = ws as unknown as {
        raw?: IrisWebSocket
        request?: Request
        remoteAddress?: string
        send: (data: string) => void
        close?: (code?: number, reason?: string) => void
      }
      const conn = wsObj.raw ?? wsObj
      const request = ws.request as Request | undefined
      if (!request) {
        ws.close?.(WS_CLOSE_CODE.BAD_REQUEST, "Missing request context")
        return
      }

      let queryParams: URLSearchParams | null = null
      try {
        const rawUrl = typeof request.url === "string" ? request.url : ""
        const qIdx = rawUrl.indexOf("?")
        queryParams = new URLSearchParams(qIdx === -1 ? "" : rawUrl.slice(qIdx + 1))
      } catch {
        /* ignored */
      }

      await tesseractServ.connectPeer({
        transport: {
          send: (data: string) => ws.send(data),
          close: (code?: number, reason?: string) => ws.close?.(code, reason),
        },
        transportKey: conn,
        request,
        remoteAddress: ws.remoteAddress ?? conn?.remoteAddress ?? null,
        deviceId: queryParams?.get("deviceId"),
        tabId: queryParams?.get("tabId"),
        alias: queryParams?.get("alias"),
        deviceType: queryParams?.get("deviceType"),
        os: queryParams?.get("os"),
        browser: queryParams?.get("browser"),
        requireShelfApproval: queryParams?.get("approval") === "true",
      })
    },
    async message(ws, message) {
      const wsObj = ws as unknown as { raw?: IrisWebSocket }
      const conn = wsObj.raw ?? wsObj
      const peerId = tesseractServ.getPeerIdByTransportKey(conn)
      if (!peerId) return
      await tesseractServ.handleClientSignal(peerId, message as Parameters<typeof tesseractServ.handleClientSignal>[1])
    },
    async close(ws) {
      const wsObj = ws as unknown as { raw?: IrisWebSocket }
      const conn = wsObj.raw ?? wsObj
      await tesseractServ.disconnectPeer(conn)
    },
  })

export type App = typeof app

/**
 * Starts listening for incoming HTTP connections.
 */
export function startServer(port?: number) {
  const resolvedPort = port ?? Number(Bun.env.ELYSIA_PORT)
  if (resolvedPort === undefined || resolvedPort === null || Number.isNaN(resolvedPort) || resolvedPort < 0) {
    throw new Error("Missing or invalid environment variable: ELYSIA_PORT")
  }

  return app.listen(
    {
      port: resolvedPort,
      idleTimeout: 255,
      maxRequestBodySize: 10 * 1024 * 1024 * 1024,
    },
    ({ hostname, port }) => {
      console.info(`Server ${process.pid} listening on http://${hostname}:${port}`)
      console.info(`Server ${process.pid} loaded ${app.routes.length} routes`)
      console.info(`OpenAPI docs available at http://${hostname}:${port}/openapi`)
      if (!IS_TEST) {
        startLibraryScanWorker()
        void LibraryWatcherManager.startAll()
      }
    }
  )
}
