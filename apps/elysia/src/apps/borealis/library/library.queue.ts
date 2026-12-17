import type { Job, Queue } from "bullmq"
import { BaseBullMQQueue } from "../../../core/bullmq/base.queue"
import { BaseBullMQWorker } from "../../../core/bullmq/base.wrk"
import { LIBRARY_SCAN_QUEUE_NAME } from "./library.constants"
import { scanMediaLibrary, type LibraryScanResult } from "./library.scanner"

export interface LibraryScanJobData {
  libraryId: string
  reason?: "manual" | "watcher" | "cron"
}

class LibraryScanQueue extends BaseBullMQQueue<LibraryScanJobData, LibraryScanResult> {
  constructor() {
    super({
      queueName: LIBRARY_SCAN_QUEUE_NAME,
      defaultJobOptions: {
        attempts: 2,
        backoff: { type: "exponential", delay: 3000 },
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 200 },
      },
    })
  }
}

class LibraryScanWorker extends BaseBullMQWorker<LibraryScanJobData, LibraryScanResult> {
  constructor() {
    super({
      queueName: LIBRARY_SCAN_QUEUE_NAME,
      concurrency: 1,
    })
  }

  protected async processJob(job: Job<LibraryScanJobData, LibraryScanResult>): Promise<LibraryScanResult> {
    console.info(`[BorealisLibrary:Queue] Processing scan job ${job.id} for library=${job.data.libraryId} (reason=${job.data.reason ?? "manual"})`)
    return await scanMediaLibrary(job.data.libraryId)
  }
}

let queueInstance: LibraryScanQueue | null = null
let workerInstance: LibraryScanWorker | null = null

export function getLibraryScanQueue(): Queue<LibraryScanJobData, LibraryScanResult> {
  if (!queueInstance) {
    queueInstance = new LibraryScanQueue()
  }
  return queueInstance.getQueue()
}

export function startLibraryScanWorker(): void {
  if (!workerInstance) {
    workerInstance = new LibraryScanWorker()
    workerInstance.start()
  }
}

export async function enqueueLibraryScan(libraryId: string, reason: "manual" | "watcher" | "cron" = "manual"): Promise<string> {
  startLibraryScanWorker()
  const queue = getLibraryScanQueue()
  const jobId = `scan-${libraryId}`

  // BullMQ ignores queue.add() if a completed/failed job with the same jobId still exists in Redis.
  // Remove finished jobs so subsequent manual/watcher scans always run, while still deduping active/waiting ones.
  const existing = await queue.getJob(jobId)
  if (existing) {
    const state = await existing.getState()
    if (state === "completed" || state === "failed") {
      await existing.remove().catch(() => {})
    } else {
      console.info(`[BorealisLibrary:Queue] Scan already ${state} for library=${libraryId} (jobId=${jobId})`)
      return jobId
    }
  }

  const job = await queue.add(`scan:${libraryId}`, { libraryId, reason }, { jobId })
  console.info(`[BorealisLibrary:Queue] Enqueued scan job ${job.id ?? jobId} for library=${libraryId} (reason=${reason})`)
  return job.id ?? jobId
}
