import { TIME } from "../constants"
import type { Worker, Job } from "bullmq"
import { prisma } from "@NamelessLiberty/db"
import { BaseBullMQWorker } from "../../../core/bullmq/base.wrk"
import {
  MEDIA_QUEUE_NAME,
  syncActiveMedia,
  MediaQueueManager,
} from "./media.queue"
import type { MediaJobData, MediaType } from "./media.queue"
import { MediaEntitySyncer } from "./media-entity.syncer"


/**
 * Updates a single media item record in the database.
 * For weekly updates, depth is strictly 0 so only this specific item is updated without cascading to relations.
 */
async function enqueueDiscoveredRelations(params: {
  mediaType: MediaType
  mediaId: number
  depth: number
  maxDepth?: number
  lineage: string[]
  discoveredRelations: Array<{
    type: string
    targetType: MediaType
    targetLocalId: number
    targetExternalId: number | string | null
  }>
}) {
  const { mediaType, mediaId, depth, maxDepth, lineage, discoveredRelations } =
    params
  const effectiveMaxDepth = maxDepth ?? Infinity
  if (discoveredRelations.length === 0 || depth >= effectiveMaxDepth) return

  const currentJobId = `media-update-${mediaType}-${mediaId}`
  const updatedLineage = [...lineage, currentJobId]

  console.info(
    `${"[Worker:Media]"} ${`⚡ Discovered ${discoveredRelations.length} relations for ${mediaType} #${mediaId}:`} queueing connected nodes (depth=${depth + 1})...`
  )

  for (const rel of discoveredRelations) {
    const targetJobId = `media-update-${rel.targetType}-${rel.targetLocalId}`
    if (updatedLineage.includes(targetJobId)) {
      console.info(
        `  ↳ ${`[${rel.type}]`} ${`${rel.targetType} #${rel.targetLocalId}`} (Ext ID: ${rel.targetExternalId}) ${"⏩ Skipped (Cycle detected in lineage)"}`
      )
      continue
    }

    console.info(
      `  ↳ ${`[${rel.type}]`} ${`${rel.targetType} #${rel.targetLocalId}`} (Ext ID: ${rel.targetExternalId}) ${`(depth=${depth + 1})`}`
    )

    await MediaQueueManager.enqueueMediaUpdate(
      rel.targetType,
      rel.targetLocalId,
      {
        externalId: rel.targetExternalId,
        priority: 3,
        depth: depth + 1,
        maxDepth,
        lineage: updatedLineage,
        triggeredBy: "sync",
        jobId: targetJobId,
      }
    ).catch((err) => {
      console.warn(
        `${"⚠️ [Relation Enqueue Error]"}: Failed to enqueue relation ${rel.targetType} #${rel.targetLocalId}: ${err instanceof Error ? err.message : err}`
      )
    })
  }
}

export async function executeMediaUpdate(
  mediaType: MediaType,
  mediaId: number,
  externalId?: number | string | null,
  depth: number = 0,
  maxDepth?: number,
  lineage: string[] = []
): Promise<boolean> {
  const syncStart = performance.now()
  const depthStr = `Depth: ${depth}${maxDepth !== undefined ? ` (max: ${maxDepth})` : ""}`
  console.info(
    `${"🔄 [Syncing Entity]"} ${mediaType} #${mediaId} | External ID: ${String(externalId ?? "none")} | ${depthStr}`
  )

  try {
    const syncResult = await MediaEntitySyncer.syncEntity(
      mediaType,
      mediaId,
      externalId
    )
    const elapsed = Math.round(performance.now() - syncStart)
    if (syncResult.synced) {
      console.info(
        `${"✅ [Sync Success]"} Synchronized ${mediaType} #${mediaId} in ${`${elapsed}ms`}`
      )

      await enqueueDiscoveredRelations({
        mediaType,
        mediaId,
        depth,
        maxDepth,
        lineage,
        discoveredRelations: syncResult.discoveredRelations,
      })

      return true
    }

    // Fallback: update timestamp if external provider had no details or was unconfigured
    const now = new Date()
    const nowUnixSeconds = Math.floor(now.getTime() / TIME.MS_PER_SECOND)
    switch (mediaType) {
      case "ANIME": {
        await prisma.orm.public.Anime.where((m) => m.id.eq(mediaId)).update({
          updatedAt: now,
          alUpdatedAt: nowUnixSeconds,
        })
        break
      }

      case "MANGA": {
        await prisma.orm.public.Manga.where((m) => m.id.eq(mediaId)).update({
          updatedAt: now,
          alUpdatedAt: nowUnixSeconds,
        })
        break
      }

      case "TV": {
        await prisma.orm.public.Tv.where((m) => m.id.eq(mediaId)).update({
          updatedAt: now,
          tvdbUpdatedAt: nowUnixSeconds,
        })
        break
      }

      case "MOVIE": {
        await prisma.orm.public.Movie.where((m) => m.id.eq(mediaId)).update({
          updatedAt: now,
          tvdbUpdatedAt: nowUnixSeconds,
        })
        break
      }

      case "BOOK": {
        await prisma.orm.public.Book.where((m) => m.id.eq(mediaId)).update({
          updatedAt: now,
          googleBooksUpdatedAt: nowUnixSeconds,
        })
        break
      }

      case "GAME": {
        await prisma.orm.public.Game.where((m) => m.id.eq(mediaId)).update({
          updatedAt: now,
          igdbUpdatedAt: nowUnixSeconds,
        })
        break
      }

      case "MUSIC": {
        await prisma.orm.public.Music.where((m) => m.id.eq(mediaId)).update({
          updatedAt: now,
        })
        break
      }

      default:
        throw new Error(`Unsupported media type: ${mediaType}`)
    }

    console.info(
      `${"⏩ [Fallback Touch]"} External provider had no fresh payload for ${mediaType} #${mediaId}; touched updatedAt in ${elapsed}ms`
    )
    return true
  } catch (err) {
    console.error(
      `${"❌ [Sync Failed]"} Failed to execute update for ${mediaType} #${mediaId}: ${err instanceof Error ? err.message : err}`
    )
    throw err
  }
}

/**
 * Worker processor function handling jobs on the 'media-updates' queue.
 */
export async function processMediaJob(
  job: Job<MediaJobData>
): Promise<boolean> {
  const data = job.data
  const jobStart = performance.now()

  console.info(
    `${"⚡ [Processing Job]"} ${job.id ?? "unknown"} | Type: ${data.type} | Priority: ${job.opts.priority ?? 1}`
  )

  if (data.type === "weekly-active-sync") {
    if (Bun.env.BUN_ENV !== "production") {
      console.info(
        `${"⏩ [Cron Skipped]"}: Weekly active media sync is disabled in development mode (BUN_ENV=${Bun.env.BUN_ENV || "development"})`
      )
      return true
    }
    console.info(
      `${"🔄 [Cron Trigger]"} Triggering weekly active media sync...`
    )
    const stats = await syncActiveMedia()
    const elapsed = Math.round(performance.now() - jobStart)
    console.info(
      `${"✅ [Cron Complete]"} Weekly active media sync finished in ${elapsed}ms: enqueued ${stats.total} items`
    )
    return true
  }

  if (data.type === "media-update") {
    const depth = data.depth ?? 0
    const maxDepth = data.maxDepth
    const lineage = data.lineage ?? []
    const result = await executeMediaUpdate(
      data.mediaType,
      data.mediaId,
      data.externalId,
      depth,
      maxDepth,
      lineage
    )
    const elapsed = Math.round(performance.now() - jobStart)
    console.info(
      `${"✨ [Job Processed]"} ${job.id ?? "unknown"} (${data.mediaType} #${data.mediaId}) finished in ${`${elapsed}ms`}`
    )
    return result
  }

  throw new Error(`Unknown job data type: ${(data as { type?: string }).type}`)
}

export interface CreateMediaWorkerOptions {
  connection?: Record<string, unknown>
}

export class MediaSyncWorker extends BaseBullMQWorker<MediaJobData, unknown> {
  constructor() {
    super({
      queueName: MEDIA_QUEUE_NAME,
      concurrency: 2,
      lockDuration: 120_000,
      limiter: {
        max: 5,
        duration: 1000, // Rate limit: max 5 requests per second
      },
    })
  }

  protected async processJob(job: Job<MediaJobData>): Promise<unknown> {
    return await processMediaJob(job)
  }
}

let mediaSyncWorkerInstance: MediaSyncWorker | null = null

export function getMediaSyncWorkerInstance(): MediaSyncWorker {
  if (!mediaSyncWorkerInstance) {
    mediaSyncWorkerInstance = new MediaSyncWorker()
  }
  return mediaSyncWorkerInstance
}

export function createMediaWorker(
  _opts?: CreateMediaWorkerOptions
): Worker<MediaJobData> {
  return getMediaSyncWorkerInstance().start()
}

/**
 * Returns the singleton worker instance, initializing it if necessary.
 */
export function getMediaWorker(): Worker<MediaJobData> {
  return getMediaSyncWorkerInstance().start()
}

/**
 * Graceful shutdown for the media worker to prevent orphaned jobs.
 */
export async function closeMediaWorker(): Promise<void> {
  if (mediaSyncWorkerInstance) {
    await mediaSyncWorkerInstance.shutdown()
  }
}

// Standalone CLI execution entrypoint
if (import.meta.main) {
  console.info(
    `${"🚀 [Standalone]"} Starting standalone Media Worker process...`
  )
  getMediaWorker()
}

export default getMediaWorker
