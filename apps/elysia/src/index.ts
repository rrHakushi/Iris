import './load-env'
import cluster from 'node:cluster'
import os from 'node:os'
import process from 'node:process'
import { LogFactory } from '@NamelessLiberty/logger'
import { BullMQRegistry } from './core/bullmq/registry'
import { emailWorker } from './core/email/email.wrk'
import { MediaQueueManager } from './apps/borealis/sync/media.queue'
import { ConnectionSyncQueueManager } from './apps/eleuthia/connections/connection-sync.queue'
import { activityServ } from './apps/eleuthia/activity/activity.serv'
import { app, type App, startServer } from './server'
import { isElysiaAppEnabled } from './core/plugins/controllers'

export { app, type App, startServer }
export { wsHub, WsServ, type IrisWebSocket } from './core/ws/ws.serv'
export * from './core/types/media-details'

const logger = new LogFactory('Elysia:Cluster')

const isTest = Bun.env.BUN_ENV === 'test'
const isClusteringEnabled = !isTest && Bun.env.CLUSTER !== 'false'

if (isClusteringEnabled && cluster.isPrimary) {
  const availableCpus = os.availableParallelism()
  const numWorkers = Bun.env.CLUSTER_WORKERS
    ? Math.max(1, parseInt(Bun.env.CLUSTER_WORKERS, 10))
    : availableCpus

  logger.info(
    `Cluster primary ${process.pid} running on ${os.platform()} (${availableCpus} CPU cores available)`
  )
  logger.info(`Forking ${numWorkers} multi-threaded Elysia worker processes (reusePort enabled)...`)

  // Initialize singleton background media worker & weekly cron in the primary process only
  if (isElysiaAppEnabled('borealis')) {
    MediaQueueManager.initWorkerAndSchedule().catch((err) => {
      logger.warn(`MediaQueue initialization notice: ${err?.message || err}`)
    })
  }

  // Initialize background connection sync workers in the primary process only
  if (isElysiaAppEnabled('eleuthia')) {
    try {
      ConnectionSyncQueueManager.initWorkers()
    } catch (err: any) {
      logger.warn(`ConnectionSyncQueue initialization notice: ${err?.message || err}`)
    }
  }

  // Initialize background email worker in the primary process only
  try {
    emailWorker.start()
  } catch (err: any) {
    logger.warn(`EmailWorker initialization notice: ${err?.message || err}`)
  }

  // Initialize background activity retention cleanup scheduler in the primary process only
  if (isElysiaAppEnabled('eleuthia')) {
    try {
      activityServ.initCron()
    } catch (err: any) {
      logger.warn(`Activity cleanup cron initialization notice: ${err?.message || err}`)
    }
  }

  // Spawn cluster workers
  for (let i = 0; i < numWorkers; i++) {
    cluster.fork()
  }

  // Auto-restart failed workers for high availability
  let isShuttingDown = false
  cluster.on('exit', (worker, code, signal) => {
    if (!isShuttingDown) {
      logger.warn(
        `Worker ${worker.process.pid} exited (code: ${code}, signal: ${signal}). Spawning replacement worker...`
      )
      cluster.fork()
    }
  })

  // Graceful cluster shutdown
  const handlePrimaryShutdown = async (signal: string) => {
    if (isShuttingDown) return
    isShuttingDown = true
    logger.info(`Primary ${process.pid} received ${signal}. Stopping all workers gracefully...`)

    try {
      await Promise.all([
        MediaQueueManager.shutdown(),
        ConnectionSyncQueueManager.shutdown(),
        BullMQRegistry.shutdownAll(),
        activityServ.shutdown(),
      ])
    } catch { }

    for (const id in cluster.workers) {
      const worker = cluster.workers[id]
      if (worker && !worker.isDead()) {
        worker.kill(signal as NodeJS.Signals)
      }
    }

    process.exit(0)
  }

  process.on('SIGTERM', () => handlePrimaryShutdown('SIGTERM'))
  process.on('SIGINT', () => handlePrimaryShutdown('SIGINT'))
} else if (!isTest) {
  // If in worker process or single-process mode (CLUSTER=false)
  if (!isClusteringEnabled) {
    // In non-clustered mode, initialize background cron directly
    if (isElysiaAppEnabled('borealis')) {
      MediaQueueManager.initWorkerAndSchedule().catch((err) => {
        logger.warn(`MediaQueue initialization notice: ${err?.message || err}`)
      })
    }
    if (isElysiaAppEnabled('eleuthia')) {
      try {
        ConnectionSyncQueueManager.initWorkers()
      } catch (err: any) {
        logger.warn(`ConnectionSyncQueue initialization notice: ${err?.message || err}`)
      }
    }
    try {
      emailWorker.start()
    } catch (err: any) {
      logger.warn(`EmailWorker initialization notice: ${err?.message || err}`)
    }
    if (isElysiaAppEnabled('eleuthia')) {
      try {
        activityServ.initCron()
      } catch (err: any) {
        logger.warn(`Activity cleanup cron initialization notice: ${err?.message || err}`)
      }
    }
  }

  startServer()
}