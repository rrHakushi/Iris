# server.ts

- **Source**: [`server.ts`](../../../../apps/elysia/src/server.ts)
- **Layer / Role**: Application Entrypoint

## Exported Types, Methods & Algorithms

### `const app` (L228)

### `type App` (L452)

### `function startServer` (L457)

Starts listening for incoming HTTP connections.

- **1.** `[Sequence]` Define `resolvedPort`
  ```typescript
  const resolvedPort = port ?? Number(Bun.env.ELYSIA_PORT)
  ```
- **2.** `[If]` `resolvedPort === undefined || resolvedPort === null || Number.isNaN(resolvedPort) || resolvedPort < 0`
  - **2.1.** `[Error]` Throws `Error` — 'Missing or invalid environment variable: ELYSIA_PORT'
- **3.** `[Return]`  — `app.listen({ port: resolvedPort, }, ({ hostname, port }) => { const host = hostname === "0.0.0.0" ? "localhost" : hostname logger.info(`Server ${process.pid} listening on http://${host}:${port}`) logger.info(`Server ${process.pid} loaded ${app.routes.length} routes`) logger.info(`OpenAPI docs available at http://${host}:${port}/openapi`) })`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [core/typebox/setup.ts](./core/typebox/setup.md) ([[core/typebox/setup]])
- [core/plugins/controllers.ts](./core/plugins/controllers.md) ([[core/plugins/controllers]]) — `generateControllersManifest`, `isElysiaAppEnabled`
- [core/plugins/session.ts](./core/plugins/session.md) ([[core/plugins/session]]) — `resolveSessionFromRequest`
- [core/errors/http-errors.ts](./core/errors/http-errors.md) ([[core/errors/http-errors]]) — `isHttpError`
- [core/ws/ws.serv.ts](./core/ws/ws.serv.md) ([[core/ws/ws.serv]]) — `wsHub`
- [apps/tesseract/signaling/tesseract.serv.ts](./apps/tesseract/signaling/tesseract.serv.md) ([[apps/tesseract/signaling/tesseract.serv]]) — `isPrivateLanOrigin`, `tesseractServ`
- [constants.ts](./constants.md) ([[constants]]) — `HTTP_STATUS`, `SERVER_LIMITS`, `TIME`, `WS_CLOSE_CODE`
- [apps/eleuthia/activity/activity.serv.ts](./apps/eleuthia/activity/activity.serv.md) ([[apps/eleuthia/activity/activity.serv]]) — `ActivityServ`
- [apps/borealis/sync/media.queue.ts](./apps/borealis/sync/media.queue.md) ([[apps/borealis/sync/media.queue]]) — `MediaQueueManager`
- [apps/controllers.generated.ts](./apps/controllers.generated.md) ([[apps/controllers.generated]]) — `controllers`
- [apps/controllers.generated.ts](./apps/controllers.generated.md) ([[apps/controllers.generated]]) — `ControllersApp`

### External / Workspace Packages
- `elysia` — `Elysia`, `NotFound`, `ValidationError`
- `@elysia/openapi` — `openapi`
- `@elysia/cors` — `cors`
- `@elysia/compress` — `compress`
- `@elysia/cron` — `cron`, `Patterns`
- `@elysia/server-timing` — `serverTiming`
- `@elysia/opentelemetry` — `opentelemetry`
- `@opentelemetry/sdk-trace-node` — `BatchSpanProcessor`
- `@opentelemetry/exporter-trace-otlp-proto` — `OTLPTraceExporter`
- `elysia-nazli` — `rateLimit`, `memoryStore`, `firstOf`, `header`, `custom`, `ip`
- `elysia-nazli` — `RedisClientLike`
- `elysia-nazli/redis` — `redisStore`
- `ioredis` — `Redis`
- `@NamelessLiberty/logger` — `LogFactory`
- `elysia/websocket` — `websocket`

### Called By / Imported By
- [index.ts](./index.md) ([[index]]) — `app`, `startServer`
- [index.ts](./index.md) ([[index]]) — `App`
