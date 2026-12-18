import { prisma } from "@NamelessLiberty/db"
import { DEFAULT_SCROBBLE_THRESHOLD, SCROBBLE_DEDUPE_MS } from "./library.constants"
import { BorealisListsServ } from "../lists/lists.serv"

export interface ProgressUpdateInput {
  positionSec: number
  durationSec?: number
}

export interface ProgressUpdateResult {
  positionSec: number
  durationSec: number
  percentWatched: number
  completed: boolean
  scrobbled: boolean
  scrobbleMessage?: string
  hasScore?: boolean
}

export async function recordPlaybackProgress(
  userId: string,
  fileId: string,
  input: ProgressUpdateInput
): Promise<ProgressUpdateResult> {
  const file = await prisma.orm.public.MediaFile.where({ id: fileId })
    .include("item", (i) => i.include("library"))
    .first()

  if (!file || !file.item) {
    throw new Error("Media file not found")
  }

  const durationSec = input.durationSec && input.durationSec > 0 ? input.durationSec : file.durationSec ?? 0
  const positionSec = Math.max(0, Math.min(input.positionSec, durationSec > 0 ? durationSec : input.positionSec))
  const percentWatched = durationSec > 0 ? (positionSec / durationSec) * 100 : 0

  const existing = await prisma.orm.public.MediaPlaybackProgress.where({ userId, fileId }).first()
  const prefs = await prisma.orm.public.MediaUserPreference.where({ userId }).first()
  const autoTrackEnabled = prefs?.autoTrackEnabled ?? true

  const threshold = file.item.library?.scrobbleThreshold ?? DEFAULT_SCROBBLE_THRESHOLD
  const thresholdMet = durationSec > 0 && percentWatched >= threshold

  const now = new Date()
  const recentlyScrobbled =
    existing?.scrobbledAt && now.getTime() - new Date(existing.scrobbledAt).getTime() < SCROBBLE_DEDUPE_MS

  let scrobbled = false
  let scrobbleMessage: string | undefined
  let hasScore = false

  if (thresholdMet) {
    console.info(
      `[BorealisLibrary:Tracker] Threshold met for file=${fileId} (${percentWatched.toFixed(1)}% >= ${threshold}%), autoTrack=${autoTrackEnabled}, recentlyScrobbled=${Boolean(recentlyScrobbled)}, movieId=${file.item.movieId}, tvId=${file.item.tvId}, animeId=${file.item.animeId}`
    )
  }

  if (thresholdMet && autoTrackEnabled && !recentlyScrobbled) {
    const syncRes = await syncProgressToBorealisList(userId, file.item, file.episodeNumber ?? 1)
    if (syncRes.updated) {
      scrobbled = true
      scrobbleMessage = syncRes.message
      hasScore = Boolean(syncRes.hasScore)
      console.info(`[BorealisLibrary:Tracker] Scrobbled: ${syncRes.message}`)
    } else {
      console.warn(`[BorealisLibrary:Tracker] Scrobble skipped or failed for item=${file.item.id} (${file.item.title})`)
    }
  }

  const isBook = file.item.mediaType === "BOOK"
  const completed = isBook
    ? Boolean(existing?.completed || thresholdMet)
    : Boolean((existing?.completed && positionSec >= durationSec * 0.5) || thresholdMet)
  const scrobbledAt = scrobbled ? now : completed ? existing?.scrobbledAt ?? null : null
  const storedPositionSec = completed || scrobbled ? (isBook && existing?.completed && positionSec === 0 ? 0 : 0) : positionSec

  if (existing) {
    await prisma.orm.public.MediaPlaybackProgress.where({ id: existing.id }).update({
      positionSec: storedPositionSec,
      durationSec,
      completed,
      scrobbledAt,
      lastWatchedAt: now,
    })
  } else {
    await prisma.orm.public.MediaPlaybackProgress.create({
      userId,
      fileId,
      positionSec: storedPositionSec,
      durationSec,
      completed,
      scrobbledAt,
      lastWatchedAt: now,
    })
  }

  return {
    positionSec: storedPositionSec,
    durationSec,
    percentWatched: Math.round(percentWatched * 10) / 10,
    completed,
    scrobbled,
    scrobbleMessage,
    hasScore,
  }
}

async function syncProgressToBorealisList(
  userId: string,
  item: { mediaType: string; animeId: number | null; tvId: number | null; movieId: number | null; bookId: number | null; title: string },
  episodeNumber: number
): Promise<{ updated: boolean; message?: string; hasScore?: boolean }> {
  try {
    if (item.animeId) {
      const current = await BorealisListsServ.getAnimeEntry(userId, item.animeId)
      const existingProgress = current.entry?.progress ?? 0
      const nextProgress = Math.max(existingProgress, episodeNumber)
      const totalEps = current.media?.episodeCount ?? null
      const isReleasing = current.media?.status === "RELEASING"
      const isComplete = Boolean(totalEps && nextProgress >= totalEps && !isReleasing)
      const nextStatus = isComplete || current.entry?.status === "COMPLETED" ? "COMPLETED" : "IN_PROGRESS"
      const hasScore = typeof current.entry?.score === "number" && current.entry.score > 0

      await BorealisListsServ.upsertAnimeEntry(userId, item.animeId, {
        progress: nextProgress,
        status: nextStatus,
      })
      return {
        updated: true,
        message: `Updated ${item.title} to episode ${nextProgress}`,
        hasScore,
      }
    }

    if (item.tvId) {
      const current = await BorealisListsServ.getTvEntry(userId, item.tvId)
      const existingProgress = current.entry?.progress ?? 0
      const nextProgress = Math.max(existingProgress, episodeNumber)
      const nextStatus = current.entry?.status === "COMPLETED" ? "COMPLETED" : "IN_PROGRESS"
      const hasScore = typeof current.entry?.score === "number" && current.entry.score > 0

      await BorealisListsServ.upsertTvEntry(userId, item.tvId, {
        progress: nextProgress,
        status: nextStatus,
      })
      return { updated: true, message: `Updated ${item.title} to episode ${nextProgress}`, hasScore }
    }

    if (item.movieId) {
      const current = await BorealisListsServ.getMovieEntry(userId, item.movieId)
      const hasScore = typeof current.entry?.score === "number" && current.entry.score > 0
      await BorealisListsServ.upsertMovieEntry(userId, item.movieId, {
        progress: 1,
        status: "COMPLETED",
      })
      return { updated: true, message: `Marked ${item.title} as Completed`, hasScore }
    }

    if (item.bookId) {
      const current = await BorealisListsServ.getBookEntry(userId, item.bookId)
      const hasScore = typeof current.entry?.score === "number" && current.entry.score > 0
      const pages = current.media?.pageCount ?? 1
      await BorealisListsServ.upsertBookEntry(userId, item.bookId, {
        progressPages: pages,
        status: "COMPLETED",
      })
      return { updated: true, message: `Marked ${item.title} as Completed`, hasScore }
    }

    return { updated: false }
  } catch (err) {
    console.warn("[BorealisLibrary] Auto-track list update failed:", err instanceof Error ? err.message : err)
    return { updated: false }
  }
}
