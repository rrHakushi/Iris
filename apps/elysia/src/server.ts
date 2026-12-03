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
import {
  rateLimit,
  memoryStore,
  firstOf,
  header,
  custom,
  ip,
} from "elysia-nazli"
import type { RedisClientLike } from "elysia-nazli"
import { redisStore } from "elysia-nazli/redis"
import Redis from "ioredis"
import {
  generateControllersManifest,
  isElysiaAppEnabled,
} from "./core/plugins/controllers"
import { resolveSessionFromRequest } from "./core/plugins/session"
import { isHttpError } from "./core/errors/http-errors"
import { LogFactory } from "@NamelessLiberty/logger"
import { wsHub } from "./core/ws/ws.serv"
import type { IrisWebSocket } from "./core/ws/ws.serv"
import {
  isPrivateLanOrigin,
  tesseractServ,
} from "./apps/tesseract/signaling/tesseract.serv"
import { HTTP_STATUS, SERVER_LIMITS, TIME, WS_CLOSE_CODE } from "./constants"
import { ActivityServ } from "./apps/eleuthia/activity/activity.serv"
import { MediaQueueManager } from "./apps/borealis/sync/media.queue"
import { controllers } from "./apps/controllers.generated"
import type { ControllersApp } from "./apps/controllers.generated"
import { websocket } from "elysia/websocket"

declare global {
  interface BigInt {
    toJSON(): number | string
  }
}

if (!("toJSON" in BigInt.prototype)) {
  ;(BigInt.prototype as unknown as { toJSON?: () => number | string }).toJSON =
    function toJSON() {
      const num = Number(this)
      return Number.isSafeInteger(num) ? num : this.toString()
    }
}

const logger = new LogFactory("Elysia:Server")
const authTimeouts = new WeakMap<object, ReturnType<typeof setTimeout>>()

const isTest = Bun.env.BUN_ENV === "test" || Bun.env.NODE_ENV === "test"
const isDev = Bun.env.BUN_ENV !== "production"

// In development, auto-sync static controllers manifest when running against source
if (isDev && !isTest) {
  try {
    generateControllersManifest()
  } catch (err) {
    logger.warn(
      `Failed to auto-sync controllers manifest: ${err instanceof Error ? err.message : err}`
    )
  }
}

function extractPathname(url: string): string {
  const schemeIdx = url.indexOf("://")
  const start =
    schemeIdx !== -1 ? url.indexOf("/", schemeIdx + "://".length) : 0
  if (start === -1) return "/"
  const qIdx = url.indexOf("?", start)
  return qIdx === -1 ? url.slice(start) : url.slice(start, qIdx)
}

function isWsRoute(pathname: string): boolean {
  return (
    pathname === "/ws" ||
    pathname.startsWith("/ws/") ||
    pathname === "/tesseract/ws" ||
    pathname === "/tesseract/events"
  )
}

const allowedOrigins = new Set<string>()
if (Bun.env.NEXT_PUBLIC_URL) {
  try {
    allowedOrigins.add(new URL(Bun.env.NEXT_PUBLIC_URL).origin)
  } catch {
    /* ignored */
  }
}
if (isDev) {
  allowedOrigins.add("http://localhost:3000")
  allowedOrigins.add("http://127.0.0.1:3000")
  allowedOrigins.add("http://localhost:4000")
  allowedOrigins.add("http://127.0.0.1:4000")
}

const ELYSIA_APP_PREFIXES = new Set([
  "akaromi",
  "borealis",
  "eleuthia",
  "kiroshi",
  "reliquary",
  "servarr",
  "tesseract",
])

function createRateLimitPlugin() {
  const redisHost = Bun.env.REDIS_HOST
  const redisPort = Number(Bun.env.REDIS_PORT || 0)

  const useRedis = !isTest && Boolean(redisHost && redisPort)
  const store = useRedis
    ? redisStore({
        client: new Redis({
          host: redisHost,
          port: redisPort,
          ...(Bun.env.REDIS_PASSWORD
            ? { password: Bun.env.REDIS_PASSWORD }
            : {}),
          db: Number(Bun.env.REDIS_DB || 0),
          lazyConnect: true,
          maxRetriesPerRequest: 1,
          enableReadyCheck: false,
        }) as unknown as RedisClientLike,
        prefix: "iris:rl",
        adapter: "ioredis",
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
        pathname.startsWith("/openapi")
      )
    },
  })
}

const baseApp = new Elysia()
  .use(compress())
  .use(serverTiming({ enabled: isDev }))

if (!isTest) {
  baseApp.use(
    opentelemetry({
      serviceName: "iris-elysia",
      spanProcessors: [new BatchSpanProcessor(new OTLPTraceExporter())],
    })
  )

  if (isElysiaAppEnabled("eleuthia")) {
    baseApp.use(
      cron({
        name: "activity-retention-cleanup",
        pattern: Patterns.everyDayAt("03:00"),
        run: async () => {
          try {
            await ActivityServ.purgeOldActivities(TIME.DAYS_PER_MONTH)
          } catch (err) {
            logger.warn(
              `Activity retention cron failed: ${err instanceof Error ? err.message : err}`
            )
          }
        },
      })
    )
  }

  if (isElysiaAppEnabled("borealis") && !isDev) {
    baseApp.use(
      cron({
        name: "borealis-weekly-active-sync",
        pattern: Patterns.everyWeekOn(Patterns.SUNDAY, "03:00"),
        run: async () => {
          try {
            await MediaQueueManager.triggerActiveMediaSync()
          } catch (err) {
            logger.warn(
              `Borealis weekly active sync cron failed: ${err instanceof Error ? err.message : err}`
            )
          }
        },
      })
    )
  }
}

export const app = baseApp
  .onRequest(({ request, set }) => {
    const pathname = extractPathname(request.url)
    const slashIdx = pathname.indexOf("/", 1)
    const seg = (
      slashIdx === -1 ? pathname.slice(1) : pathname.slice(1, slashIdx)
    ).toLowerCase()
    if (seg && ELYSIA_APP_PREFIXES.has(seg) && !isElysiaAppEnabled(seg)) {
      set.status = HTTP_STATUS.NOT_FOUND
      return new Response(JSON.stringify({ error: "App is disabled" }), {
        status: HTTP_STATUS.NOT_FOUND,
        headers: { "Content-Type": "application/json" },
      })
    }
  })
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
      allowedHeaders: [
        "Content-Type",
        "Authorization",
        "x-api-key",
        "apikey",
        "x-device-id",
      ],
    })
  )
  .use(createRateLimitPlugin())
  .onError(({ error, request, set }) => {
    const { method, url } = request

    // 1. Custom RFC 9457 HttpErrors (4xx, 5xx)
    if (isHttpError(error)) {
      if (error.status >= HTTP_STATUS.INTERNAL_SERVER_ERROR) {
        logger.error(
          `${method} ${url} -> ${error.status} [${error.code}]: ${error.message}`,
          error.cause ?? error.stack
        )
      } else {
        logger.warn(
          `${method} ${url} -> ${error.status} [${error.code}]: ${error.message}`
        )
      }
      return error.toResponse()
    }

    // 2. TypeBox / Schema Validation errors
    if (error instanceof ValidationError) {
      logger.warn(`${method} ${url} -> 422 [validation]: ${error.message}`)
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
      logger.warn(`${method} ${url} -> 404 [not-found]: Route not found`)
      return error.toResponse()
    }

    // 4. Uncaught server exceptions
    logger.error(`${method} ${url} -> 500 [internal-error]:`, error)
    set.status = HTTP_STATUS.INTERNAL_SERVER_ERROR
    return {
      type: "internal-server-error",
      title: "Internal Server Error",
      status: HTTP_STATUS.INTERNAL_SERVER_ERROR,
      code: "internal-server-error",
      detail:
        Bun.env.BUN_ENV === "production"
          ? "An unexpected internal server error occurred."
          : error instanceof Error
            ? error.message
            : String(error),
    }
  })
  .use(controllers as unknown as Elysia)
  .use(
    openapi({
      provider: "scalar",
      scalar: {
        darkMode: true,
      },
      documentation: {
        servers: [
          {
            url: `${Bun.env.NEXT_PUBLIC_URL}/elysia`,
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
            const parsedUrl = new URL(rawUrl, "http://localhost:4000")
            token =
              parsedUrl.searchParams.get("token") ||
              parsedUrl.searchParams.get("bearer") ||
              undefined
          }
          const { user } = await resolveSessionFromRequest(
            request,
            undefined,
            token
          )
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
          logger.info(`WebSocket connected: user ${authenticatedUserId}`)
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
        logger.info("WebSocket disconnected")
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
        queryParams = new URL(rawUrl, "http://localhost:4000").searchParams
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
      await tesseractServ.handleClientSignal(
        peerId,
        message as Parameters<typeof tesseractServ.handleClientSignal>[1]
      )
    },
    async close(ws) {
      const wsObj = ws as unknown as { raw?: IrisWebSocket }
      const conn = wsObj.raw ?? wsObj
      await tesseractServ.disconnectPeer(conn)
    },
  })

export type App = ControllersApp

/**
 * Starts listening for incoming HTTP connections.
 */
export function startServer(port?: number) {
  const resolvedPort = port ?? Number(Bun.env.ELYSIA_PORT)
  if (
    resolvedPort === undefined ||
    resolvedPort === null ||
    Number.isNaN(resolvedPort) ||
    resolvedPort < 0
  ) {
    throw new Error("Missing or invalid environment variable: ELYSIA_PORT")
  }

  return app.listen(
    {
      port: resolvedPort,
    },
    ({ hostname, port }) => {
      const host = hostname === "0.0.0.0" ? "localhost" : hostname
      logger.info(`Server ${process.pid} listening on http://${host}:${port}`)
      logger.info(`Server ${process.pid} loaded ${app.routes.length} routes`)
      logger.info(`OpenAPI docs available at http://${host}:${port}/openapi`)
    }
  )
}
