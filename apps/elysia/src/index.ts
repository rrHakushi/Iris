import process from "node:process"
import { LogFactory } from "@NamelessLiberty/logger"
import { BullMQRegistry } from "./core/bullmq/registry"
import { emailWorker } from "./core/email/email.wrk"
import { MediaQueueManager } from "./apps/borealis/sync/media.queue"
import { ConnectionSyncQueueManager } from "./apps/eleuthia/connections/connection-sync.queue"
import { app, startServer } from "./server"
import type { App } from "./server"
import { isElysiaAppEnabled } from "./core/plugins/controllers"
import { tesseractServ } from "./apps/tesseract/signaling/tesseract.serv"

export { app, type App, startServer }
export { wsHub, WsServ, type IrisWebSocket } from "./core/ws/ws.serv"
export * from "./core/types/media-details"

const logger = new LogFactory("Elysia:Server")

if (Bun.env.BUN_ENV !== "test") {
  if (isElysiaAppEnabled("borealis")) {
    MediaQueueManager.initWorkerAndSchedule().catch((err) => {
      logger.warn(
        `MediaQueue initialization notice: ${err instanceof Error ? err.message : err}`
      )
    })
  }

  if (isElysiaAppEnabled("eleuthia")) {
    try {
      ConnectionSyncQueueManager.initWorkers()
    } catch (err) {
      logger.warn(
        `ConnectionSyncQueue initialization notice: ${err instanceof Error ? err.message : err}`
      )
    }
  }

  try {
    emailWorker.start()
  } catch (err) {
    logger.warn(
      `EmailWorker initialization notice: ${err instanceof Error ? err.message : err}`
    )
  }

  let isShuttingDown = false
  const handleShutdown = async (signal: string) => {
    if (isShuttingDown) return
    isShuttingDown = true
    logger.info(
      `Server ${process.pid} received ${signal}. Shutting down gracefully...`
    )

    try {
      await Promise.all([
        MediaQueueManager.shutdown(),
        ConnectionSyncQueueManager.shutdown(),
        BullMQRegistry.shutdownAll(),
        tesseractServ.shutdown(),
        app.stop(),
      ])
    } catch {
      /* ignored */
    }

    process.exit(0)
  }

  process.on("SIGTERM", () => handleShutdown("SIGTERM"))
  process.on("SIGINT", () => handleShutdown("SIGINT"))

  startServer()
}
