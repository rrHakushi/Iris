import { ELEUTHIA_SYNC, HTTP_STATUS, TIME, ELEUTHIA_MFA } from "../constants"
import { Worker, UnrecoverableError } from "bullmq"
import type { Job } from "bullmq"
import { prisma, and, toDate } from "@NamelessLiberty/db"
import type { ConnectionProvider, MediaType } from "@NamelessLiberty/db"
import { LogFactory, c } from "@NamelessLiberty/logger"
import { BaseBullMQWorker } from "../../../core/bullmq/base.wrk"
import {
  getConnectionAdapter,
  decryptConnectionData,
  encryptConnectionData,
  ConnectionAuthError,
  ConnectionRateLimitError,
} from "@NamelessLiberty/connections"
import type {
  ConnectionCredentials,
  UpdateMediaPayload,
} from "@NamelessLiberty/connections"
import { EleuthiaNotificationsServ } from "../notifications/notifications.serv"

const logger = new LogFactory("Worker:ConnectionSync")

export interface ConnectionSyncJobData {
  userId: string
  provider: ConnectionProvider
  providerMediaId: number | string
  mediaType: MediaType
  mediaId: number
  mediaTitle: string
  autoInjected?: boolean
  payload: {
    status: string
    progress?: number
    score?: number | null
    notes?: string | null
    rewatched?: number
    startedAt?: string | null
    completedAt?: string | null
    seasonNumber?: number
    episodeNumber?: number
    extra?: Record<string, unknown>
  }
}

export const PROVIDER_DISPLAY_NAMES: Record<string, string> = {
  ANILIST: "AniList",
  MAL: "MyAnimeList",
  SIMKL: "Simkl",
  BANGUMI: "Bangumi",
  HIKKA: "Hikka",
  MANGAUPDATES: "MangaUpdates",
  MANGABAKA: "MangaBaka",
  TRAKT: "Trakt",
}

/**
 * Provider-specific rate limits and concurrency limits
 */
export const PROVIDER_WORKER_CONFIGS: Record<
  string,
  { concurrency: number; max: number; duration: number }
> = {
  ANILIST: { concurrency: 3, max: 80, duration: 60000 },
  MAL: { concurrency: 1, max: 30, duration: 60000 },
  SIMKL: { concurrency: 2, max: 40, duration: 60000 },
  BANGUMI: { concurrency: 3, max: 60, duration: 60000 },
  HIKKA: { concurrency: 2, max: 30, duration: 60000 },
  MANGAUPDATES: { concurrency: 1, max: 20, duration: 60000 },
  MANGABAKA: { concurrency: 2, max: 40, duration: 60000 },
  TRAKT: { concurrency: 2, max: 40, duration: 60000 },
}

const workerInstances = new Map<
  ConnectionProvider,
  Worker<ConnectionSyncJobData>
>()
let isShuttingDown = false

export interface ProcessConnectionSyncJobDeps {
  adapter?: Partial<
    Omit<ReturnType<typeof getConnectionAdapter>, "updateMediaEntry">
  > & {
    updateMediaEntry?: (
      creds: ConnectionCredentials,
      payload: UpdateMediaPayload
    ) => Promise<boolean | Record<string, unknown>>
  }
  decrypt?: (encrypted: string, secret: string) => ConnectionCredentials
  encrypt?: (data, secret: string) => string
}

/**
 * Core processor for connection sync jobs.
 * Fetches latest encrypted credentials, handles proactive and reactive token refresh,
 * rate limit pausing, and updates connection lastSyncedAt on success.
 */
async function executeSyncEntryWithRetry(params: {
  adapter: NonNullable<ProcessConnectionSyncJobDeps["adapter"]>
  credentials: ConnectionCredentials
  updatePayload: Parameters<
    NonNullable<ReturnType<typeof getConnectionAdapter>["updateMediaEntry"]>
  >[1]
  provider: ConnectionProvider
  providerMediaId: number | string
  userId: string
  userConnId: string
  worker?: Worker<ConnectionSyncJobData>
  encryptFn: typeof encryptConnectionData
}) {
  const {
    adapter,
    updatePayload,
    provider,
    providerMediaId,
    userId,
    userConnId,
    worker,
    encryptFn,
  } = params
  let credentials = params.credentials

  try {
    await adapter.updateMediaEntry!(credentials, updatePayload)
  } catch (rawFirstErr) {
    const firstErr = rawFirstErr as Error & {
      statusCode?: number
      retryAfterSeconds?: number
    }
    const isRateLimit =
      firstErr instanceof ConnectionRateLimitError ||
      firstErr?.statusCode === HTTP_STATUS.TOO_MANY_REQUESTS ||
      /rate limit|too many requests/i.test(firstErr?.message || "")

    if (isRateLimit) {
      const retryAfterSec =
        firstErr?.retryAfterSeconds || ELEUTHIA_SYNC.DEFAULT_RATE_LIMIT_SECONDS
      logger.warn(
        `${c.yellow("⏳ [Rate Limited]")}: ${provider} rate limit hit. Pausing worker for ${retryAfterSec}s...`
      )
      const rateLimitWorker = worker as
        { rateLimit?: (ms: number) => Promise<void> } | undefined
      if (rateLimitWorker && typeof rateLimitWorker.rateLimit === "function") {
        try {
          await rateLimitWorker.rateLimit(
            Math.max(retryAfterSec, ELEUTHIA_SYNC.DEFAULT_RATE_LIMIT_SECONDS) *
              TIME.MS_PER_SECOND
          )
        } catch {
          /* ignored */
        }
      }
      throw firstErr
    }

    const is404 =
      firstErr?.statusCode === HTTP_STATUS.NOT_FOUND ||
      /status 404|404 (page not found|not found)|"status":\s*404/i.test(
        firstErr?.message || ""
      )
    if (is404) {
      logger.warn(
        `[Worker:${provider}] Media #${providerMediaId} not found (404) on ${provider}. Skipping retries.`
      )
      throw new UnrecoverableError(
        `Media not found (404) on ${provider}: ${firstErr?.message || firstErr}`
      )
    }

    const isAuthErr =
      firstErr instanceof ConnectionAuthError ||
      firstErr?.statusCode === HTTP_STATUS.UNAUTHORIZED ||
      /unauthorized|token/i.test(firstErr?.message || "")

    if (isAuthErr && credentials.refreshToken && adapter.refreshAccessToken) {
      try {
        const refreshed = await adapter.refreshAccessToken(
          credentials.refreshToken
        )
        credentials = { ...credentials, ...refreshed }
        await prisma.orm.public.Connection.where((c) =>
          c.id.eq(userConnId)
        ).update({
          encryptedData: encryptFn(credentials, userId),
          expiresAt: refreshed.expiresAt ? new Date(refreshed.expiresAt) : null,
          status: "CONNECTED",
        })
        await adapter.updateMediaEntry!(credentials, updatePayload)
      } catch (rawRetryErr) {
        const retryErr = rawRetryErr as Error & { statusCode?: number }
        const isRetryRateLimit =
          retryErr instanceof ConnectionRateLimitError ||
          retryErr?.statusCode === HTTP_STATUS.TOO_MANY_REQUESTS ||
          /rate limit|too many requests/i.test(retryErr?.message || "")
        if (isRetryRateLimit) throw retryErr
        throw new UnrecoverableError(retryErr?.message || String(retryErr))
      }
    } else {
      throw new UnrecoverableError(firstErr?.message || String(firstErr))
    }
  }
}

async function proactiveRefreshCredentials(params: {
  userConn: { id: string; expiresAt: unknown }
  credentials: ConnectionCredentials
  adapter: NonNullable<ProcessConnectionSyncJobDeps["adapter"]>
  provider: ConnectionProvider
  userId: string
  encryptFn: typeof encryptConnectionData
}): Promise<ConnectionCredentials> {
  const { userConn, adapter, provider, userId, encryptFn } = params
  let credentials = params.credentials
  const isExpiring =
    userConn.expiresAt &&
    toDate(userConn.expiresAt as Date | string).getTime() - Date.now() <
      ELEUTHIA_SYNC.TOKEN_REFRESH_BUFFER_MS

  if (isExpiring && credentials.refreshToken && adapter.refreshAccessToken) {
    try {
      const refreshed = await adapter.refreshAccessToken(
        credentials.refreshToken
      )
      credentials = { ...credentials, ...refreshed }
      await prisma.orm.public.Connection.where((c) =>
        c.id.eq(userConn.id)
      ).update({
        encryptedData: encryptFn(credentials, userId),
        expiresAt: refreshed.expiresAt ? new Date(refreshed.expiresAt) : null,
        status: "CONNECTED",
      })
      logger.info(
        `[Worker:${provider}] Proactive token refresh succeeded for user ${userId}`
      )
    } catch (refreshErr) {
      logger.warn(
        `[Worker:${provider}] Proactive token refresh failed: ${refreshErr instanceof Error ? refreshErr.message : refreshErr}`
      )
    }
  }
  return credentials
}

async function resolveSyncContext(
  jobData: ConnectionSyncJobData,
  deps?: ProcessConnectionSyncJobDeps
) {
  const { userId, provider, mediaTitle, autoInjected } = jobData
  const displayName = PROVIDER_DISPLAY_NAMES[provider] || provider
  const decryptFn = deps?.decrypt ?? decryptConnectionData
  const encryptFn = deps?.encrypt ?? encryptConnectionData

  let adapter = deps?.adapter
  if (!adapter) {
    try {
      adapter = getConnectionAdapter(provider)
    } catch (_err) {
      logger.warn(
        `[Worker:${provider}] Unsupported connection provider: ${provider}`
      )
      throw new UnrecoverableError(
        `Unsupported connection provider: ${provider}`
      )
    }
  }
  if (!adapter.updateMediaEntry) {
    logger.warn(
      `[Worker:${provider}] Adapter does not support updateMediaEntry`
    )
    throw new UnrecoverableError(
      `Provider ${displayName} does not support syncing media entries`
    )
  }

  const userConn = await prisma.orm.public.Connection.where((c) =>
    and(
      c.userId.eq(userId),
      c.provider.eq(provider),
      c.status.in(["CONNECTED", "EXPIRED"])
    )
  ).first()

  if (!userConn) {
    if (!autoInjected) {
      await EleuthiaNotificationsServ.createNotification({
        userId,
        app: "Borealis",
        category: "Connections",
        type: "INFO",
        priority: "NORMAL",
        content: {
          title: `${displayName} Not Connected`,
          body: `Could not sync "${mediaTitle}" to ${displayName}. Please connect your ${displayName} account in Settings > Connections.`,
          icon: adapter.iconUrl,
          link: "/settings?tab=connections",
        },
      }).catch((notifErr) => {
        logger.warn(
          `Failed to dispatch not connected notification: ${notifErr?.message || notifErr}`
        )
      })
    }
    return null
  }

  let credentials: ConnectionCredentials
  try {
    credentials = decryptFn<ConnectionCredentials>(
      userConn.encryptedData,
      userId
    )
  } catch (_err) {
    throw new UnrecoverableError(
      `Failed to decrypt credentials for ${displayName}. Please reconnect your account.`
    )
  }
  return { adapter, userConn, credentials, displayName, encryptFn }
}

export async function processConnectionSyncJob(
  job: Job<ConnectionSyncJobData>,
  worker?: Worker<ConnectionSyncJobData>,
  deps?: ProcessConnectionSyncJobDeps
): Promise<boolean> {
  const { userId, provider, providerMediaId, mediaType, mediaTitle, payload } =
    job.data
  const syncCtx = await resolveSyncContext(job.data, deps)
  if (!syncCtx) return false
  const { adapter, userConn, displayName, encryptFn } = syncCtx
  let { credentials } = syncCtx

  credentials = await proactiveRefreshCredentials({
    userConn,
    credentials,
    adapter,
    provider,
    userId,
    encryptFn,
  })

  const updatePayload: UpdateMediaPayload = {
    mediaId: providerMediaId,
    mediaType: mediaType as UpdateMediaPayload["mediaType"],
    status: payload.status,
    progress: payload.progress,
    score: payload.score,
    notes: payload.notes,
    rewatched: payload.rewatched,
    startedAt: payload.startedAt,
    completedAt: payload.completedAt,
    seasonNumber: payload.seasonNumber,
    episodeNumber: payload.episodeNumber,
    extra: payload.extra,
  }

  // 4. Execute external API update with automatic 401 retry & 429 rate limit check
  await executeSyncEntryWithRetry({
    adapter,
    credentials,
    updatePayload,
    provider,
    providerMediaId,
    userId,
    userConnId: userConn.id,
    worker,
    encryptFn,
  })

  // 5. Update lastSyncedAt on successful sync
  await prisma.orm.public.Connection.where((c) => c.id.eq(userConn.id)).update({
    lastSyncedAt: new Date(),
    status: "CONNECTED",
    errorMessage: null,
  })

  logger.info(
    `${c.green("✅ [Sync Success]")}: Synced ${mediaTitle} to ${displayName} for user ${c.cyan(userId)}`
  )
  return true
}

/**
 * Handles failed connection sync attempts and complete exhaustion notifications.
 */
export async function handleJobFailure(
  provider: ConnectionProvider,
  job: Job<ConnectionSyncJobData> | undefined,
  err: Error & { statusCode?: number; retryAfterSeconds?: number }
): Promise<void> {
  if (!job) return

  const maxAttempts = job.opts.attempts ?? ELEUTHIA_MFA.MAX_CODE_ATTEMPTS
  const isRateLimit =
    err instanceof ConnectionRateLimitError ||
    err?.statusCode === HTTP_STATUS.TOO_MANY_REQUESTS ||
    /rate limit|too many requests/i.test(
      err instanceof Error ? err.message : ""
    )

  const is404 =
    err?.statusCode === HTTP_STATUS.NOT_FOUND ||
    /status 404|404 (page not found|not found)|"status":\s*404/i.test(
      err instanceof Error ? err.message : ""
    )

  const isUnrecoverable =
    err instanceof UnrecoverableError ||
    err?.name === "UnrecoverableError" ||
    is404 ||
    !isRateLimit

  // Discard job to ensure BullMQ does not attempt retries on 404 or unrecoverable errors
  const discardableJob = job as { discard?: () => Promise<void> }
  if (isUnrecoverable && typeof discardableJob.discard === "function") {
    try {
      await discardableJob.discard()
    } catch {
      /* ignored */
    }
  }

  const isExhausted = job.attemptsMade >= maxAttempts
  const isTerminal = isUnrecoverable || isExhausted

  if (is404) {
    logger.warn(
      `${c.red(c.bold("❌ [Job Dropped (404 Not Found)]"))}: [${provider}] "${job.data.mediaTitle}" was not found on ${provider}. Discarding job without retrying.`
    )
  } else {
    logger.warn(
      `${c.red(c.bold("❌ [Job Attempt Failed]"))}: [${provider}] Attempt ${job.attemptsMade}/${maxAttempts} failed: ${err instanceof Error ? err.message : err}`
    )
  }

  // Send failure notification & persist error message when failure is terminal
  if (isTerminal) {
    const displayName = PROVIDER_DISPLAY_NAMES[provider] || provider
    const errMsg =
      (err instanceof Error ? err.message : String(err)) || String(err)

    logger.error(
      `${c.red(c.bold("🚨 [Sync Completely Failed]"))}: [${provider}] Sync failed for "${job.data.mediaTitle}" (User: ${job.data.userId}): ${errMsg}`
    )

    let adapter
    try {
      adapter = getConnectionAdapter(provider)
    } catch {
      /* ignored */
    }

    // 1. Send in-app notification to user
    await EleuthiaNotificationsServ.createNotification({
      userId: job.data.userId,
      app: "Borealis",
      category: "Connections",
      type: "INFO",
      priority: "HIGH",
      content: {
        title: `${displayName} Sync Failed`,
        body: `Failed to update "${job.data.mediaTitle}" on ${displayName}: ${errMsg}`,
        icon: adapter?.iconUrl,
        link: "/settings?tab=connections",
      },
    }).catch((notifErr) => {
      logger.warn(
        `Failed to dispatch failure notification: ${notifErr?.message || notifErr}`
      )
    })

    // 2. Persist error message on the connection record
    await prisma.orm.public.Connection.where((c) =>
      and(c.userId.eq(job.data.userId), c.provider.eq(provider))
    )
      .updateAndCount({
        errorMessage: `Sync failed: ${errMsg}`,
      })
      .catch((err) => {
        logger.warn("Background operation failed:", err)
      })
  }
}

const managedWorkers = new Map<ConnectionProvider, ConnectionProviderWorker>()

/**
 * BullMQ worker subclass handling connection sync jobs for a single external provider.
 */
export class ConnectionProviderWorker extends BaseBullMQWorker<
  ConnectionSyncJobData,
  unknown
> {
  private readonly provider: ConnectionProvider

  constructor(provider: ConnectionProvider) {
    const config = PROVIDER_WORKER_CONFIGS[provider] || {
      concurrency: 2,
      max: 30,
      duration: 60000,
    }
    super({
      queueName: `connection-sync-${provider.toLowerCase()}`,
      concurrency: config.concurrency,
      limiter: {
        max: config.max,
        duration: config.duration,
      },
    })
    this.provider = provider
  }

  /**
   * Executes a single connection sync job with provider-specific rate-limit & auth handling.
   */
  protected async processJob(
    job: Job<ConnectionSyncJobData>
  ): Promise<unknown> {
    // Step 1: Delegate to shared connection sync job processor
    return await processConnectionSyncJob(
      job,
      workerInstances.get(this.provider)
    )
  }
}

/**
 * Creates and initializes a production-ready BullMQ worker for a specific connection provider.
 */
export function createConnectionProviderWorker(
  provider: ConnectionProvider
): Worker<ConnectionSyncJobData> {
  // Step 1: Instantiate BaseBullMQWorker subclass for this provider
  const instance = new ConnectionProviderWorker(provider)
  const worker = instance.start()

  // Step 2: Attach provider-specific failed notification handler
  worker.on("failed", async (job, err) => {
    await handleJobFailure(provider, job, err)
  })

  managedWorkers.set(provider, instance)
  workerInstances.set(provider, worker)
  return worker
}

/**
 * Returns worker instance for a provider, instantiating it if not yet running.
 */
export function getConnectionWorker(
  provider: ConnectionProvider
): Worker<ConnectionSyncJobData> {
  let worker = workerInstances.get(provider)
  if (!worker && !isShuttingDown) {
    worker = createConnectionProviderWorker(provider)
  }
  return worker!
}

/**
 * Initializes all provider workers simultaneously.
 */
export function initConnectionWorkers(): void {
  const providers: ConnectionProvider[] = [
    "ANILIST",
    "MAL",
    "SIMKL",
    "BANGUMI",
    "HIKKA",
    "MANGAUPDATES",
    "MANGABAKA",
    "TRAKT",
  ]
  for (const provider of providers) {
    getConnectionWorker(provider)
  }
}

/**
 * Gracefully shuts down all active provider workers.
 */
export async function closeConnectionWorkers(): Promise<void> {
  if (isShuttingDown) return
  isShuttingDown = true

  logger.info(
    `${c.yellow("🛑 [Worker Shutdown]")}: Closing all connection sync workers gracefully...`
  )

  for (const [provider, worker] of workerInstances.entries()) {
    try {
      await worker.pause()
      await worker.close()
    } catch (err) {
      logger.warn(
        `Error closing worker for ${provider}: ${err instanceof Error ? err.message : err}`
      )
    }
  }

  workerInstances.clear()
  isShuttingDown = false
  logger.info(
    `${c.green("✅ [Worker Shutdown]")}: All connection workers closed successfully`
  )
}

// Graceful process signal handling
if (typeof process !== "undefined") {
  process.once("SIGTERM", async () => {
    await closeConnectionWorkers()
  })
  process.once("SIGINT", async () => {
    await closeConnectionWorkers()
  })
}
