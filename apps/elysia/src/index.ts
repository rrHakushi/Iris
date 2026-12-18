import { BullMQRegistry } from "./core/bullmq/registry"
import { emailWorker } from "./core/email/email.wrk"
import { MediaQueueManager } from "./apps/borealis/sync/media.queue"
import { LibraryWatcherManager } from "./apps/borealis/library/library.watcher"
import { ConnectionSyncQueueManager } from "./apps/eleuthia/connections/connection-sync.queue"
import { app, startServer } from "./server"
import type { App } from "./server"
import { tesseractServ } from "./apps/tesseract/signaling/tesseract.serv"
import { IS_TEST } from "./constants"

export { app, type App, startServer }
export { wsHub, WsServ, type IrisWebSocket } from "./core/ws/ws.serv"
export * from "./core/types/media-details"

if (!IS_TEST) {
  MediaQueueManager.initWorkerAndSchedule().catch((err) => {
    console.warn(`MediaQueue initialization notice: ${err instanceof Error ? err.message : err}`)
  })

  try {
    ConnectionSyncQueueManager.initWorkers()
  } catch (err) {
    console.warn(`ConnectionSyncQueue initialization notice: ${err instanceof Error ? err.message : err}`)
  }

  try {
    emailWorker.start()
  } catch (err) {
    console.warn(`EmailWorker initialization notice: ${err instanceof Error ? err.message : err}`)
  }

  let isShuttingDown = false
  const handleShutdown = async (signal: string) => {
    if (isShuttingDown) return
    isShuttingDown = true
    console.info(`Server ${process.pid} received ${signal}. Shutting down gracefully...`)

    try {
      await Promise.all([
        MediaQueueManager.shutdown(),
        ConnectionSyncQueueManager.shutdown(),
        LibraryWatcherManager.stopAll(),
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
