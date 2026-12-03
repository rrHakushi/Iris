import {
  MATH,
  BOREALIS_MATH,
  BOREALIS_LIST_STATS,
  BOREALIS_END_OF_DAY,
  BOREALIS_LIMITS,
  BOREALIS_PROVIDERS,
  BOREALIS_TIME,
  TIME,
} from "../constants"
import {
  prisma,
  countOf,
  and,
  or,
  normalizeListStatus,
} from "@NamelessLiberty/db"
import type { MediaType, ListStatus } from "@NamelessLiberty/db"
import { BaseBorealisListService } from "./_base/base-list.serv"
import { NotFound, BadRequest } from "../../../core/errors/http-errors"
import { hashPassword } from "../../../core/utils/auth-crypto"
import { ConnectionSyncQueueManager } from "../../eleuthia/connections/connection-sync.queue"
import {
  ActivityServ,
  normalizeDisplayScore,
} from "../../eleuthia/activity/activity.serv"
import type {
  ActivityDiffChange,
  MediaListAction,
} from "../../eleuthia/activity/activity.serv"
import { EleuthiaUsersServ } from "../../eleuthia/users/users.serv"
import { MediaStatsServ } from "../_shared/media-stats.serv"
import { mediaStatsService } from "./user-stats.serv"

function isReleasingMediaStatus(mediaStatus?: string | null): boolean {
  return String(mediaStatus ?? "").toUpperCase() === "RELEASING"
}

function assertNotCompletingReleasing(
  mediaStatus?: string | null,
  targetStatus?: string | null
): void {
  if (
    isReleasingMediaStatus(mediaStatus) &&
    String(targetStatus ?? "").toUpperCase() === "COMPLETED"
  ) {
    throw new BadRequest("Cannot mark releasing media as completed")
  }
}

export interface ListQuery {
  page?: number
  limit?: number
  status?: string
  format?: string
  mediaFormat?: string
  genre?: string
  year?: string
  mediaStatus?: string
  sortBy?: string
  order?: "asc" | "desc"
  q?: string
  priority?: string
  privacy?: string
  hasNotes?: string
  connection?: string
  company?: string
  season?: string
  country?: string
  isAdult?: string
  quarter?: string | number
  month?: string | number
}

type JsonFieldInput = Parameters<
  typeof prisma.orm.public.AnimeList.create
>[0]["connections"]

type ListPriorityInput = Parameters<
  typeof prisma.orm.public.AnimeList.create
>[0]["priority"]

function asConnectionRecord(
  val: JsonFieldInput | null | undefined
): Parameters<
  typeof ConnectionSyncQueueManager.enqueueSyncJobs
>[0]["connections"] {
  if (val && typeof val === "object" && !Array.isArray(val)) {
    return val as Parameters<
      typeof ConnectionSyncQueueManager.enqueueSyncJobs
    >[0]["connections"]
  }
  return null
}

interface FormattableListEntry {
  priority?: string | null
  startedAt?: Date | string | null
  completedAt?: Date | string | null
  createdAt?: Date | string | null
  updatedAt?: Date | string | null
}

interface UpsertListEntryBody {
  status?: ListStatus
  priority?: ListPriorityInput
  progress?: number
  progressChapters?: number
  progressVolumes?: number
  progressPages?: number
  chaptersProgress?: number
  volumesProgress?: number
  playCount?: number
  score?: number | null
  notes?: string | null
  rewatched?: number
  reread?: number
  replayed?: number
  relistened?: number
  rewatchHistory?: JsonFieldInput
  rereadHistory?: JsonFieldInput
  replayHistory?: JsonFieldInput
  relistenHistory?: JsonFieldInput
  private?: boolean
  startedAt?: string | Date | null
  completedAt?: string | Date | null
  connections?: JsonFieldInput
  customLists?: string[]
  hiddenFromStatusLists?: boolean
  advancedScores?: JsonFieldInput
  progressValues?: JsonFieldInput
}

interface ListActivitySnapshot {
  status?: string | null
  progress?: number | null
  progressChapters?: number | null
  chaptersProgress?: number | null
  progressVolumes?: number | null
  progressPages?: number | null
  playCount?: number | null
  score?: number | null
  notes?: string | null
  private?: boolean | null
  rewatched?: number | null
  reread?: number | null
  replayed?: number | null
  relistened?: number | null
  volumesProgress?: number | null
}

interface FilterableGenre {
  name?: string | null
  genre?: { name?: string | null } | null
}

type FilterableCompanyItem =
  | string
  | {
      name?: string | null
      company?: { name?: string | null } | null
      studio?: { name?: string | null } | null
      publisher?: { name?: string | null } | null
      developer?: { name?: string | null } | null
      network?: { name?: string | null } | null
    }

interface FilterableMedia {
  format?: string | null
  type?: string | null
  status?: string | null
  isAdult?: boolean | null
  adult?: boolean | null
  startDate?: Date | string | null
  startDateYear?: number | null
  releaseDateYear?: number | null
  firstAiredYear?: number | null
  season?: string | null
  seasonSeason?: string | null
  country?: string | null
  countryOfOrigin?: string | null
  originCountry?: string | null
  genres?: FilterableGenre[] | null
  companies?: FilterableCompanyItem[] | null
  studios?: FilterableCompanyItem[] | null
  publishers?:
    FilterableCompanyItem[] | object | string | number | boolean | null
  developers?:
    FilterableCompanyItem[] | object | string | number | boolean | null
  networks?: FilterableCompanyItem[] | null
}

interface FilterableListItem {
  status?: string | null
  priority?: string | null
  private?: boolean | null
  notes?: string | null
  connections?: object | string | number | boolean | null
  anime?: FilterableMedia | null
  manga?: FilterableMedia | null
  movie?: FilterableMedia | null
  tv?: FilterableMedia | null
  game?: FilterableMedia | null
  book?: FilterableMedia | null
  music?: FilterableMedia | null
  other?: FilterableMedia | null
}

interface ImportListItem {
  mediaType?: string
  title?: string
  status?: string
  score?: number | string | null
  notes?: string | null
  private?: boolean
  startedAt?: string | Date | null
  completedAt?: string | Date | null
  progress?: number
  progressChapters?: number
  progressVolumes?: number | null
  progressPages?: number
  volumesProgress?: number
  artistName?: string
  playCount?: number
  rewatched?: number
  reread?: number
  replayed?: number
  relistened?: number
  rewatchHistory?: JsonFieldInput
  rereadHistory?: JsonFieldInput
  replayHistory?: JsonFieldInput
  relistenHistory?: JsonFieldInput
  connections?: JsonFieldInput
  name?: string
  customListName?: string
  description?: string
  isPublic?: boolean
  items?: Array<{
    mediaType?: string
    title?: string
    externalIds?: Record<string, string | number | null | undefined>
  }>
  externalIds?: {
    anilistId?: number | string | null
    malId?: number | string | null
    tvDBId?: number | string | null
    mangaUpdatesId?: string | null
    imdbId?: string | null
    tmdbId?: number | string | null
    steamAppId?: number | string | null
    igdbId?: number | string | null
    isbn13?: string | null
    openLibraryId?: string | null
    googleBookId?: string | null
    deezerId?: string | null
    musicBrainzId?: string | null
  }
}

interface ImportUserListsBody {
  items?: ImportListItem[]
  lists?: {
    anime?: ImportListItem[]
    manga?: ImportListItem[]
    tv?: ImportListItem[]
    movie?: ImportListItem[]
    game?: ImportListItem[]
    book?: ImportListItem[]
    music?: ImportListItem[]
    customLists?: ImportListItem[]
  }
  skipExisting?: boolean
  suppressSummaryActivity?: boolean
}

function formatEntry<T extends FormattableListEntry>(entry: T) {
  if (!entry) return null
  return {
    ...entry,
    priority: entry.priority || "LOW",
    startedAt: entry.startedAt
      ? entry.startedAt instanceof Date
        ? entry.startedAt.toISOString()
        : String(entry.startedAt)
      : null,
    completedAt: entry.completedAt
      ? entry.completedAt instanceof Date
        ? entry.completedAt.toISOString()
        : String(entry.completedAt)
      : null,
    createdAt: entry.createdAt
      ? entry.createdAt instanceof Date
        ? entry.createdAt.toISOString()
        : String(entry.createdAt)
      : new Date().toISOString(),
    updatedAt: entry.updatedAt
      ? entry.updatedAt instanceof Date
        ? entry.updatedAt.toISOString()
        : String(entry.updatedAt)
      : new Date().toISOString(),
  }
}

const LIST_MODEL_BY_MEDIA_TYPE: Record<
  "ANIME" | "MANGA" | "MOVIE" | "TV" | "GAME" | "BOOK" | "MUSIC" | "OTHER",
  | "AnimeList"
  | "MangaList"
  | "MovieList"
  | "TvList"
  | "GameList"
  | "BookList"
  | "MusicList"
  | "OtherList"
> = {
  ANIME: "AnimeList",
  MANGA: "MangaList",
  MOVIE: "MovieList",
  TV: "TvList",
  GAME: "GameList",
  BOOK: "BookList",
  MUSIC: "MusicList",
  OTHER: "OtherList",
}

function resolveProgressMetrics(
  mediaType:
    "ANIME" | "MANGA" | "MOVIE" | "TV" | "GAME" | "BOOK" | "MUSIC" | "OTHER",
  existing?: ListActivitySnapshot | null,
  inc: ListActivitySnapshot = {}
) {
  const oldProgress =
    mediaType === "BOOK"
      ? (existing?.progressChapters ?? 0)
      : mediaType === "MANGA"
        ? (existing?.chaptersProgress ?? 0)
        : (existing?.progress ?? 0)
  const currentProgress =
    inc.progress !== undefined
      ? Number(inc.progress)
      : inc.chaptersProgress !== undefined
        ? Number(inc.chaptersProgress)
        : inc.progressChapters !== undefined
          ? Number(inc.progressChapters)
          : oldProgress
  const oldVolumes = existing?.volumesProgress ?? existing?.progressVolumes ?? 0
  const currentVolumes =
    inc.volumesProgress !== undefined
      ? Number(inc.volumesProgress)
      : inc.progressVolumes !== undefined
        ? Number(inc.progressVolumes)
        : oldVolumes
  const oldPages = existing?.progressPages ?? 0
  const currentPages =
    inc.progressPages !== undefined ? Number(inc.progressPages) : oldPages
  const oldRewatched =
    existing?.rewatched ??
    existing?.reread ??
    existing?.replayed ??
    existing?.playCount ??
    0
  const currentRewatched =
    inc.rewatched ?? inc.reread ?? inc.replayed ?? inc.playCount ?? oldRewatched
  return {
    oldProgress,
    currentProgress,
    oldVolumes,
    currentVolumes,
    oldPages,
    currentPages,
    oldRewatched,
    currentRewatched,
  }
}

function collectListUpdateChanges(
  inc: ListActivitySnapshot,
  existing: ListActivitySnapshot,
  m: ReturnType<typeof resolveProgressMetrics>,
  currentStatus: string | null | undefined,
  currentScore: number | null | undefined
) {
  const statusChanged = Boolean(inc.status && inc.status !== existing.status)
  const mainProgressChanged =
    (inc.progress !== undefined ||
      inc.chaptersProgress !== undefined ||
      inc.progressChapters !== undefined) &&
    m.currentProgress !== m.oldProgress
  const volumesChanged =
    (inc.volumesProgress !== undefined || inc.progressVolumes !== undefined) &&
    m.currentVolumes !== m.oldVolumes
  const pagesChanged =
    inc.progressPages !== undefined && m.currentPages !== m.oldPages
  const normNewScore = normalizeDisplayScore(currentScore)
  const normOldScore = normalizeDisplayScore(existing.score)
  const scoreChanged = inc.score !== undefined && normNewScore !== normOldScore
  const rewatchedChanged = Boolean(m.currentRewatched > m.oldRewatched)

  const changes: ActivityDiffChange[] = []
  if (statusChanged)
    changes.push({ field: "status", from: existing.status, to: currentStatus })
  if (mainProgressChanged)
    changes.push({
      field: "progress",
      from: m.oldProgress,
      to: m.currentProgress,
    })
  if (volumesChanged)
    changes.push({
      field: "progressVolumes",
      from: m.oldVolumes,
      to: m.currentVolumes,
    })
  if (pagesChanged)
    changes.push({
      field: "progressPages",
      from: m.oldPages,
      to: m.currentPages,
    })
  if (scoreChanged)
    changes.push({ field: "score", from: normOldScore, to: normNewScore })
  if (rewatchedChanged)
    changes.push({
      field: "rewatched",
      from: m.oldRewatched,
      to: m.currentRewatched,
    })

  let action: MediaListAction = "SCORE_CHANGED"
  if (statusChanged && currentStatus === "COMPLETED") action = "COMPLETED"
  else if (rewatchedChanged) action = "REWATCH_STARTED"
  else if (statusChanged) action = "STATUS_CHANGED"
  else if (mainProgressChanged || volumesChanged || pagesChanged)
    action = "PROGRESS_CHANGED"

  return { changes, action, mainProgressChanged, pagesChanged }
}

function emitAddedListActivity(p: {
  userId: string
  mediaType:
    "ANIME" | "MANGA" | "MOVIE" | "TV" | "GAME" | "BOOK" | "MUSIC" | "OTHER"
  base: {
    userId: string
    mediaType:
      "ANIME" | "MANGA" | "MOVIE" | "TV" | "GAME" | "BOOK" | "MUSIC" | "OTHER"
    mediaId: number
    title: string
    coverImage: string | null
    bannerImage: string | null
    format: string | null
    unitLabel: string | null
  }
  totals: {
    totalUnits: number | null
    totalVolumes: number | null
    totalPages: number | null
  }
  m: ReturnType<typeof resolveProgressMetrics>
  currentStatus: string | null | undefined
  currentScore: number | null | undefined
  isPrivate: boolean
  listModel: (typeof LIST_MODEL_BY_MEDIA_TYPE)[keyof typeof LIST_MODEL_BY_MEDIA_TYPE]
}) {
  const {
    userId,
    mediaType,
    base,
    totals,
    m,
    currentStatus,
    currentScore,
    isPrivate,
    listModel,
  } = p
  const initialChanges: ActivityDiffChange[] = []
  if (currentStatus)
    initialChanges.push({ field: "status", from: null, to: currentStatus })
  if (m.currentProgress > 0)
    initialChanges.push({ field: "progress", from: 0, to: m.currentProgress })
  if (m.currentVolumes > 0)
    initialChanges.push({
      field: "progressVolumes",
      from: 0,
      to: m.currentVolumes,
    })
  if (m.currentPages > 0)
    initialChanges.push({ field: "progressPages", from: 0, to: m.currentPages })
  const normalizedScore = normalizeDisplayScore(currentScore)
  if (normalizedScore !== null)
    initialChanges.push({ field: "score", from: null, to: normalizedScore })

  ActivityServ.recordMediaListActivity({
    ...base,
    ...totals,
    action: "ADDED",
    status: currentStatus,
    progress:
      mediaType === "BOOK" && m.currentProgress === 0 && m.currentPages > 0
        ? m.currentPages
        : m.currentProgress,
    progressVolumes: m.currentVolumes,
    progressPages: m.currentPages,
    score: currentScore,
    rewatched: m.currentRewatched,
    changes: initialChanges,
    isPrivate,
    listModel,
  })
  EleuthiaUsersServ.evaluateBadgesNonBlocking(userId)
}

function buildListActivityBase(
  userId: string,
  mediaType:
    "ANIME" | "MANGA" | "MOVIE" | "TV" | "GAME" | "BOOK" | "MUSIC" | "OTHER",
  mediaId: number,
  media?: {
    titlePrimary?: string | null
    titleSecondary?: string | null
    titleNative?: string | null
    coverImage?: string | null
    bannerImage?: string | null
    format?: string | null
    unitLabel?: string | null
  } | null
) {
  return {
    userId,
    mediaType,
    mediaId,
    title:
      media?.titlePrimary ||
      media?.titleSecondary ||
      media?.titleNative ||
      `${mediaType} #${mediaId}`,
    coverImage: media?.coverImage || null,
    bannerImage: media?.bannerImage || null,
    format: media?.format || null,
    unitLabel: media?.unitLabel ?? null,
  }
}

function emitRemovedListActivity(
  base: ReturnType<typeof buildListActivityBase>,
  mediaType:
    "ANIME" | "MANGA" | "MOVIE" | "TV" | "GAME" | "BOOK" | "MUSIC" | "OTHER",
  existing?: ListActivitySnapshot | null
) {
  ActivityServ.recordMediaListActivity({
    ...base,
    action: "REMOVED",
    status: existing?.status || null,
    progress:
      mediaType === "BOOK"
        ? (existing?.progressChapters ?? null)
        : (existing?.progress ?? existing?.chaptersProgress ?? null),
    progressVolumes:
      existing?.volumesProgress ?? existing?.progressVolumes ?? null,
    progressPages: existing?.progressPages ?? null,
    score: existing?.score ?? null,
    isPrivate: existing?.private ?? false,
  })
}

function emitListActivity(params: {
  userId: string
  mediaType:
    "ANIME" | "MANGA" | "MOVIE" | "TV" | "GAME" | "BOOK" | "MUSIC" | "OTHER"
  mediaId: number
  existing?: ListActivitySnapshot | null
  incoming?: ListActivitySnapshot | null
  media?: {
    titlePrimary?: string | null
    titleSecondary?: string | null
    titleNative?: string | null
    coverImage?: string | null
    bannerImage?: string | null
    format?: string | null
    episodeCount?: number | null
    chapterCount?: number | null
    volumeCount?: number | null
    pageCount?: number | null
    unitLabel?: string | null
  } | null
  isDeleted?: boolean
}) {
  const { userId, mediaType, mediaId, existing, incoming, media, isDeleted } =
    params
  const base = buildListActivityBase(userId, mediaType, mediaId, media)
  if (isDeleted) {
    emitRemovedListActivity(base, mediaType, existing)
    return
  }

  const inc = incoming || {}
  const m = resolveProgressMetrics(mediaType, existing, inc)
  const currentStatus = inc.status ?? (existing ? existing.status : "PLANNED")
  const currentScore =
    inc.score !== undefined ? inc.score : existing ? existing.score : null
  const isPrivate =
    inc.private !== undefined
      ? Boolean(inc.private)
      : existing
        ? Boolean(existing.private)
        : false
  const listModel = LIST_MODEL_BY_MEDIA_TYPE[mediaType]
  const totals = {
    totalUnits: media?.episodeCount ?? media?.chapterCount ?? null,
    totalVolumes: media?.volumeCount ?? null,
    totalPages: media?.pageCount ?? null,
  }

  if (!existing) {
    emitAddedListActivity({
      userId,
      mediaType,
      base,
      totals,
      m,
      currentStatus,
      currentScore,
      isPrivate,
      listModel,
    })
    return
  }

  const { changes, action, mainProgressChanged, pagesChanged } =
    collectListUpdateChanges(inc, existing, m, currentStatus, currentScore)
  if (changes.length === 0) return

  ActivityServ.recordMediaListActivity({
    ...base,
    ...totals,
    action,
    status: currentStatus,
    progress:
      mediaType === "BOOK" && m.currentProgress === 0 && m.currentPages > 0
        ? m.currentPages
        : m.currentProgress,
    progressVolumes: m.currentVolumes,
    progressPages: m.currentPages,
    score: currentScore,
    rewatched: m.currentRewatched,
    prevStatus: existing.status,
    prevProgress:
      mediaType === "BOOK" && !mainProgressChanged && pagesChanged
        ? m.oldPages
        : m.oldProgress,
    prevProgressVolumes: m.oldVolumes,
    prevProgressPages: m.oldPages,
    prevScore: existing.score,
    prevRewatched: m.oldRewatched,
    changes,
    isPrivate,
    listModel,
  })
}

function computeStats<
  T extends { status?: string | null; score?: number | null },
>(items: T[], progressField: keyof T) {
  const total = items.length
  const statusCounts: Record<string, number> = {}
  let totalScore = 0
  let scoredCount = 0
  let totalProgress = 0
  const scoreBuckets: Record<number, number> = {}

  for (let i = 1; i <= MATH.SCORE_SCALE_MAX; i++) {
    scoreBuckets[i] = 0
  }

  for (const item of items) {
    if (item.status) {
      statusCounts[item.status] = (statusCounts[item.status] || 0) + 1
    }
    if (item.score !== null && item.score !== undefined && item.score > 0) {
      totalScore += item.score
      scoredCount++
      const rounded = Math.min(
        MATH.SCORE_SCALE_MAX,
        Math.max(BOREALIS_MATH.SCORE_MIN, Math.round(item.score))
      )
      scoreBuckets[rounded] = (scoreBuckets[rounded] || 0) + 1
    }
    const prog = item[progressField] ?? 0
    totalProgress += Number(prog) || 0
  }

  const meanScore =
    scoredCount > 0 ? Number((totalScore / scoredCount).toFixed(2)) : 0
  const scoreDistribution = Object.entries(scoreBuckets).map(
    ([score, count]) => ({
      score: Number(score),
      count,
    })
  )

  return {
    total,
    statusCounts,
    meanScore,
    totalProgress,
    scoreDistribution,
  }
}

function accumulateFilterConnections(
  connections: FilterableListItem["connections"],
  connectionCounts: Record<string, number>
) {
  if (!connections || typeof connections !== "object") return
  if (Array.isArray(connections)) {
    for (const c of connections) {
      const provider =
        typeof c === "string" ? c : c?.provider || c?.name || c?.source
      if (provider)
        connectionCounts[provider] = (connectionCounts[provider] || 0) + 1
    }
    return
  }
  for (const [provider, val] of Object.entries(connections)) {
    if (val) connectionCounts[provider] = (connectionCounts[provider] || 0) + 1
  }
}

function accumulateFilterMedia(
  media: NonNullable<FilterableListItem[keyof FilterableListItem]> &
    Record<string, unknown>,
  yearKey: string,
  acc: {
    formatCounts: Record<string, number>
    mediaStatusCounts: Record<string, number>
    yearCounts: Record<number, number>
    genreCounts: Record<string, number>
    seasonCounts: Record<string, number>
    countryCounts: Record<string, number>
    companyCounts: Record<string, number>
    sfwCount: number
    nsfwCount: number
  }
) {
  const format = (media.format || media.type) as string | undefined
  if (format) acc.formatCounts[format] = (acc.formatCounts[format] || 0) + 1
  if (media.status) {
    const st = String(media.status)
    acc.mediaStatusCounts[st] = (acc.mediaStatusCounts[st] || 0) + 1
  }
  const yr =
    media[yearKey] ??
    media.startDateYear ??
    media.releaseDateYear ??
    media.firstAiredYear
  if (yr) acc.yearCounts[Number(yr)] = (acc.yearCounts[Number(yr)] || 0) + 1
  if (Array.isArray(media.genres)) {
    for (const g of media.genres) {
      const name = typeof g === "string" ? g : (g?.name ?? g?.genre?.name)
      if (name) acc.genreCounts[name] = (acc.genreCounts[name] || 0) + 1
    }
  }
  const season = (media.seasonSeason || media.season) as string | undefined
  if (season && season !== "UNKNOWN")
    acc.seasonCounts[season] = (acc.seasonCounts[season] || 0) + 1
  const country = (media.countryOfOrigin ||
    media.country ||
    media.originCountry) as string | undefined
  if (country)
    acc.countryCounts[country] = (acc.countryCounts[country] || 0) + 1
  if (media.isAdult || media.adult) acc.nsfwCount++
  else acc.sfwCount++
  const companies =
    media.studios ||
    media.publishers ||
    media.developers ||
    media.companies ||
    media.networks
  if (Array.isArray(companies)) {
    for (const c of companies) {
      const name =
        typeof c === "string"
          ? c
          : c?.name || c?.studio?.name || c?.publisher?.name
      if (name) acc.companyCounts[name] = (acc.companyCounts[name] || 0) + 1
    }
  }
}

function toCountList(map: Record<string, number>) {
  return Object.entries(map).map(([value, count]) => ({ value, count }))
}

function computeFilters(
  items: FilterableListItem[],
  mediaKey:
    "anime" | "manga" | "movie" | "tv" | "game" | "book" | "music" | "other",
  yearKey: string = "startDateYear"
) {
  const statusCounts: Record<string, number> = {}
  const priorityCounts: Record<string, number> = {
    LOW: 0,
    MEDIUM: 0,
    HIGH: 0,
    ULTRA: 0,
  }
  const connectionCounts: Record<string, number> = {}
  const mediaAcc = {
    formatCounts: {} as Record<string, number>,
    mediaStatusCounts: {} as Record<string, number>,
    yearCounts: {} as Record<number, number>,
    genreCounts: {} as Record<string, number>,
    seasonCounts: {} as Record<string, number>,
    countryCounts: {} as Record<string, number>,
    companyCounts: {} as Record<string, number>,
    sfwCount: 0,
    nsfwCount: 0,
  }
  let publicCount = 0
  let privateCount = 0
  let withNotesCount = 0
  let withoutNotesCount = 0

  for (const item of items) {
    if (item.status)
      statusCounts[item.status] = (statusCounts[item.status] || 0) + 1
    const prio = (item.priority || "LOW").toUpperCase()
    priorityCounts[prio] = (priorityCounts[prio] || 0) + 1
    if (item.private) privateCount++
    else publicCount++
    if (item.notes && item.notes.trim()) withNotesCount++
    else withoutNotesCount++
    accumulateFilterConnections(item.connections, connectionCounts)
    const media = item[mediaKey]
    if (media)
      accumulateFilterMedia(media as Record<string, unknown>, yearKey, mediaAcc)
  }

  return {
    statuses: toCountList(statusCounts),
    formats: toCountList(mediaAcc.formatCounts),
    mediaStatuses: toCountList(mediaAcc.mediaStatusCounts),
    genres: toCountList(mediaAcc.genreCounts),
    years: Object.entries(mediaAcc.yearCounts).map(([value, count]) => ({
      value: Number(value),
      count,
    })),
    priorities: toCountList(priorityCounts),
    connections: toCountList(connectionCounts),
    companies: toCountList(mediaAcc.companyCounts),
    seasons: toCountList(mediaAcc.seasonCounts),
    countries: toCountList(mediaAcc.countryCounts),
    privacyCounts: { public: publicCount, private: privateCount },
    notesCounts: { withNotes: withNotesCount, withoutNotes: withoutNotesCount },
    adultCounts: { sfw: mediaAcc.sfwCount, nsfw: mediaAcc.nsfwCount },
  }
}

function parseListQueryContext(query?: ListQuery) {
  const page = Math.max(1, Number(query?.page ?? 1))
  const limit = Math.max(
    1,
    Math.min(
      BOREALIS_LIST_STATS.MAX_PAGE_LIMIT,
      Number(query?.limit ?? BOREALIS_LIMITS.GRID_LIST)
    )
  )
  const skip = (page - 1) * limit
  const order: "asc" | "desc" = query?.order === "asc" ? "asc" : "desc"
  const qPattern = query?.q ? `%${query.q.trim()}%` : null
  const formatStr = query?.format || query?.mediaFormat
  const formats = formatStr
    ? formatStr
        .split(",")
        .map((f) => f.trim().toUpperCase())
        .filter(Boolean)
    : []
  const mediaStatuses = query?.mediaStatus
    ? query.mediaStatus
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean)
    : []
  const genres = query?.genre
    ? query.genre
        .split(",")
        .map((g) => g.trim())
        .filter(Boolean)
    : []
  const years = query?.year
    ? query.year
        .split(",")
        .map((y) => Number(y.trim()))
        .filter((n) => !isNaN(n))
    : []
  return {
    page,
    limit,
    skip,
    order,
    qPattern,
    formats,
    mediaStatuses,
    genres,
    years,
  }
}

function buildListPagination(page: number, limit: number, total: number) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 1,
    hasMore: page * limit < total,
  }
}

function parseEntryDates(body: {
  startedAt?: string | Date | null
  completedAt?: string | Date | null
}) {
  const startedAt =
    body.startedAt !== undefined
      ? body.startedAt
        ? new Date(body.startedAt)
        : null
      : undefined
  const completedAt =
    body.completedAt !== undefined
      ? body.completedAt
        ? new Date(body.completedAt)
        : null
      : undefined
  return { startedAt, completedAt }
}

function advanceProgressState(
  currentProgress: number,
  count: number,
  maxCount: number | null | undefined,
  mediaStatus: string | null | undefined,
  existingCompletedAt: Date | null | undefined
) {
  let progress = currentProgress + count
  let status: ListStatus = "IN_PROGRESS"
  let completedAt: Date | null = null
  if (maxCount && maxCount > 0 && progress >= maxCount) {
    progress = maxCount
    if (!isReleasingMediaStatus(mediaStatus)) {
      status = "COMPLETED"
      completedAt = existingCompletedAt ?? new Date()
    }
  }
  return { progress, status, completedAt }
}

function enqueueListConnectionSync(params: {
  userId: string
  mediaType:
    "ANIME" | "MANGA" | "MOVIE" | "TV" | "GAME" | "BOOK" | "MUSIC" | "OTHER"
  mediaId: number
  mediaTitle: string
  entry: {
    status: string
    progress?: number | null
    progressChapters?: number | null
    progressPages?: number | null
    progressVolumes?: number | null
    score?: number | null
    notes?: string | null
    rewatched?: number | null
    startedAt?: Date | null
    completedAt?: Date | null
  }
  connections: JsonFieldInput | null | undefined
}) {
  const c = params.connections
  if (!c || typeof c !== "object" || Array.isArray(c)) return
  ConnectionSyncQueueManager.enqueueSyncJobs({
    userId: params.userId,
    mediaType: params.mediaType,
    mediaId: params.mediaId,
    mediaTitle: params.mediaTitle,
    entry: params.entry as Parameters<
      typeof ConnectionSyncQueueManager.enqueueSyncJobs
    >[0]["entry"],
    connections: asConnectionRecord(c),
  }).catch((err) => {
    console.warn("Background operation failed:", err)
  })
}

function _applyListMediaFilters(
  whereMedia: Record<
    string,
    | object
    | string
    | number
    | boolean
    | Date
    | null
    | Array<{ startDate: { gte: Date; lte: Date } }>
  > = {},
  query?: ListQuery,
  options: {
    yearKey?: string
    formatField?: string
    isDateStringYear?: boolean
    formatTransform?: (f: string) => string
  } = {}
) {
  const result = { ...whereMedia }
  const yearKey = options.yearKey ?? "startDateYear"
  const formatField = options.formatField ?? "format"

  const formatStr = query?.format || query?.mediaFormat
  if (formatStr && formatField) {
    const rawFormats = formatStr
      .split(",")
      .map((f) => f.trim())
      .filter(Boolean)
    const formats = options.formatTransform
      ? rawFormats.map(options.formatTransform)
      : rawFormats.map((f) => f.toUpperCase())
    if (formats.length > 0) {
      result[formatField] = { in: formats }
    }
  }

  if (query?.mediaStatus) {
    const statuses = query.mediaStatus
      .split(",")
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)
    if (statuses.length > 0) {
      result.status = { in: statuses }
    }
  }

  if (query?.genre) {
    const genres = query.genre
      .split(",")
      .map((g) => g.trim())
      .filter(Boolean)
    if (genres.length > 0) {
      result.genres = { some: { name: { in: genres, mode: "insensitive" } } }
    }
  }

  if (query?.year) {
    const years = query.year
      .split(",")
      .map((y) => Number(y.trim()))
      .filter((n) => !isNaN(n))
    if (years.length > 0) {
      if (options.isDateStringYear) {
        result.OR = years.map((y) => ({
          startDate: {
            gte: new Date(y, 0, 1),
            lte: new Date(
              y,
              BOREALIS_LIST_STATS.DECEMBER_INDEX,
              BOREALIS_LIST_STATS.END_OF_MONTH_DAY,
              BOREALIS_END_OF_DAY.HOUR,
              BOREALIS_END_OF_DAY.MINUTE,
              BOREALIS_END_OF_DAY.SECOND,
              BOREALIS_END_OF_DAY.MS
            ),
          },
        }))
      } else {
        result[yearKey] = { in: years }
      }
    }
  }

  return result
}

interface ImportItemContext {
  userId: string
  item: ImportListItem
  title: string
  status: ListStatus
  score: number | null
  notes: string | null
  isPrivate: boolean
  startedAt: Date | null
  completedAt: Date | null
  skipExisting: boolean
  touchedMedia: Map<string, { type: string; id: number }>
  counts: { imported: number; updated: number; skipped: number }
}

function formatListItemsWithGenres<
  K extends string,
  M extends
    | { genres?: Array<{ genre?: { id: number; name: string } | null }> }
    | null
    | undefined,
  T extends Record<K, M>,
>(entries: T[], mediaKey: K) {
  return entries.map((e) => {
    const media = e[mediaKey]
    const entryData = { ...e }
    delete (entryData as Record<string, unknown>)[mediaKey]
    return {
      entry: formatEntry(entryData as Parameters<typeof formatEntry>[0]),
      media: media
        ? {
            ...media,
            genres: (media.genres || [])
              .filter((g) => Boolean(g.genre))
              .map((g) => ({ id: g.genre!.id, name: g.genre!.name })),
          }
        : null,
    }
  })
}

async function finalizeListMutation(params: {
  userId: string
  mediaType:
    "ANIME" | "MANGA" | "MOVIE" | "TV" | "GAME" | "BOOK" | "MUSIC" | "OTHER"
  mediaId: number
  mediaTitle: string
  existing?: ListActivitySnapshot | null
  incoming?: ListActivitySnapshot | null
  media?: Parameters<typeof emitListActivity>[0]["media"]
  entry: Parameters<typeof enqueueListConnectionSync>[0]["entry"]
  connections: JsonFieldInput | null | undefined
}) {
  await MediaStatsServ.recalculateMediaStats(params.mediaType, params.mediaId)
  emitListActivity({
    userId: params.userId,
    mediaType: params.mediaType,
    mediaId: params.mediaId,
    existing: params.existing,
    incoming: params.incoming,
    media: params.media,
  })
  enqueueListConnectionSync({
    userId: params.userId,
    mediaType: params.mediaType,
    mediaId: params.mediaId,
    mediaTitle: params.mediaTitle,
    entry: params.entry,
    connections: params.connections,
  })
}

export class BorealisListsServ extends BaseBorealisListService {
  // ===========================================================================
  // 1. Anime Lists
  // ===========================================================================

  private static buildAnimeListQueries(
    userId: string,
    query: ListQuery | undefined,
    ctx: {
      order: "asc" | "desc"
      qPattern: string | null
      formats: string[]
      mediaStatuses: string[]
      genres: string[]
      years: number[]
    }
  ) {
    const { order, qPattern, formats, mediaStatuses, genres, years } = ctx
    let q = prisma.orm.public.AnimeList.where({ userId })
    if (query?.status) {
      q = q.where({ status: query.status.trim().toUpperCase() as ListStatus })
    }
    if (qPattern) {
      q = q.where((al) =>
        al.anime.some((a) =>
          or(a.titlePrimary.ilike(qPattern), a.titleSecondary.ilike(qPattern))
        )
      )
    }
    if (formats.length > 0) {
      q = q.where((al) =>
        al.anime.some((a) =>
          a.format.in(formats as Parameters<typeof a.format.in>[0])
        )
      )
    }
    if (mediaStatuses.length > 0) {
      q = q.where((al) =>
        al.anime.some((a) =>
          a.status.in(mediaStatuses as Parameters<typeof a.status.in>[0])
        )
      )
    }
    if (genres.length > 0) {
      q = q.where((al) =>
        al.anime.some((a) =>
          a.genres.some((g) => g.genre.some((ge) => ge.name.in(genres)))
        )
      )
    }
    if (years.length > 0) {
      q = q.where((al) => al.anime.some((a) => a.startDateYear.in(years)))
    }

    let itemsQ = q
    if (query?.sortBy === "title") {
      itemsQ = itemsQ.orderBy((al) =>
        order === "asc"
          ? al.anime.titlePrimary.asc()
          : al.anime.titlePrimary.desc()
      )
    } else if (query?.sortBy === "score") {
      itemsQ = itemsQ.orderBy((al) =>
        order === "asc" ? al.score.asc() : al.score.desc()
      )
    } else if (query?.sortBy === "progress") {
      itemsQ = itemsQ.orderBy((al) =>
        order === "asc" ? al.progress.asc() : al.progress.desc()
      )
    } else if (query?.sortBy === "createdAt") {
      itemsQ = itemsQ.orderBy((al) =>
        order === "asc" ? al.createdAt.asc() : al.createdAt.desc()
      )
    } else {
      itemsQ = itemsQ.orderBy((al) =>
        order === "asc" ? al.updatedAt.asc() : al.updatedAt.desc()
      )
    }

    return { q, itemsQ }
  }

  public static async getAnimeList(userId: string, query?: ListQuery) {
    const {
      page,
      limit,
      skip,
      order,
      qPattern,
      formats,
      mediaStatuses,
      genres,
      years,
    } = parseListQueryContext(query)

    const { q, itemsQ } = this.buildAnimeListQueries(userId, query, {
      order,
      qPattern,
      formats,
      mediaStatuses,
      genres,
      years,
    })
    const [total, entries] = await Promise.all([
      countOf(q),
      itemsQ
        .offset(skip)
        .limit(limit)
        .include("anime", (a) =>
          a
            .select(
              "id",
              "titlePrimary",
              "titleSecondary",
              "titleNative",
              "coverImage",
              "bannerImage",
              "format",
              "status",
              "episodeCount",
              "averageScore",
              "startDateYear",
              "description"
            )
            .include("genres", (g) =>
              g.include("genre", (ge) => ge.select("id", "name"))
            )
        )
        .all(),
    ])

    return {
      success: true,
      items: formatListItemsWithGenres(entries, "anime"),
      pagination: buildListPagination(page, limit, total),
    }
  }

  public static async getAnimeEntry(userId: string, animeId: number) {
    const entry = await prisma.orm.public.AnimeList.where({ userId, animeId })
      .include("anime", (a) =>
        a
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "titleNative",
            "coverImage",
            "bannerImage",
            "format",
            "status",
            "episodeCount",
            "averageScore",
            "startDateYear",
            "description"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .first()

    if (!entry) {
      return {
        success: true,
        inList: false,
        entry: null,
      }
    }

    const { anime, ...entryData } = entry
    const formattedMedia = anime
      ? {
          ...anime,
          genres: (anime.genres || [])
            .filter((g) => Boolean(g.genre))
            .map((g) => ({ id: g.genre!.id, name: g.genre!.name })),
        }
      : null
    return {
      success: true,
      inList: true,
      entry: formatEntry(entryData),
      media: formattedMedia,
    }
  }

  private static async loadAnimeEntryContext(
    userId: string,
    animeId: number,
    requestedStatus?: string
  ) {
    const anime = await prisma.orm.public.Anime.where({ id: animeId })
      .select(
        "id",
        "episodeCount",
        "status",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage",
        "format"
      )
      .first()
    if (!anime) {
      throw new NotFound(`Anime with ID ${animeId} does not exist`)
    }

    assertNotCompletingReleasing(anime.status, requestedStatus)

    const existing = await prisma.orm.public.AnimeList.where({
      userId,
      animeId,
    }).first()

    return { anime, existing }
  }

  public static async upsertAnimeEntry(
    userId: string,
    animeId: number,
    body: UpsertListEntryBody
  ) {
    const { anime, existing } = await this.loadAnimeEntryContext(
      userId,
      animeId,
      body?.status
    )
    let progress =
      body.progress !== undefined ? Number(body.progress) : undefined
    if (
      progress !== undefined &&
      anime.episodeCount &&
      anime.episodeCount > 0
    ) {
      progress = Math.min(progress, anime.episodeCount)
    }

    const { startedAt, completedAt } = parseEntryDates(body)

    const updateData = {
      ...(body.status ? { status: body.status } : {}),
      ...(body.priority ? { priority: body.priority } : {}),
      ...(progress !== undefined ? { progress } : {}),
      ...(body.score !== undefined ? { score: body.score } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
      ...(body.rewatched !== undefined
        ? { rewatched: Number(body.rewatched) }
        : {}),
      ...(body.private !== undefined ? { private: Boolean(body.private) } : {}),
      ...(startedAt !== undefined ? { startedAt } : {}),
      ...(completedAt !== undefined ? { completedAt } : {}),
      ...(body.rewatchHistory !== undefined
        ? { rewatchHistory: body.rewatchHistory }
        : {}),
      ...(body.connections !== undefined
        ? { connections: body.connections }
        : {}),
    }

    const entry = existing
      ? await prisma.orm.public.AnimeList.where({ id: existing.id }).update(
          updateData
        )
      : await prisma.orm.public.AnimeList.create({
          userId,
          animeId,
          status: body.status ?? "PLANNED",
          priority: body.priority ?? "LOW",
          progress: progress ?? 0,
          score: body.score ?? null,
          notes: body.notes,
          rewatched: body.rewatched ?? 0,
          private: body.private ?? false,
          startedAt: startedAt ?? null,
          completedAt: completedAt ?? null,
          rewatchHistory: body.rewatchHistory ?? null,
          connections: body.connections ?? null,
        })

    if (!entry) {
      throw new Error("Failed to update anime list entry")
    }

    await finalizeListMutation({
      userId,
      mediaType: "ANIME",
      mediaId: animeId,
      mediaTitle: anime.titlePrimary || anime.titleSecondary || "Anime",
      existing,
      incoming: body as ListActivitySnapshot,
      media: anime,
      entry: {
        status: entry.status,
        progress: entry.progress,
        score: entry.score,
        notes: entry.notes,
        rewatched: entry.rewatched,
        startedAt: entry.startedAt,
        completedAt: entry.completedAt,
      },
      connections: body?.connections ?? entry.connections,
    })

    return {
      success: true,
      message: "Anime list entry updated successfully",
      entry: formatEntry(entry),
    }
  }

  public static async deleteAnimeEntry(userId: string, animeId: number) {
    const existing = await prisma.orm.public.AnimeList.where({
      userId,
      animeId,
    }).first()
    if (!existing) {
      throw new NotFound(`Anime with ID ${animeId} is not in user list`)
    }

    const anime = await prisma.orm.public.Anime.where({ id: animeId })
      .select(
        "id",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage",
        "format"
      )
      .first()

    await prisma.orm.public.AnimeList.where({ id: existing.id }).delete()

    await MediaStatsServ.recalculateMediaStats("ANIME", animeId)

    if (anime) {
      emitListActivity({
        userId,
        mediaType: "ANIME",
        mediaId: animeId,
        existing,
        incoming: {},
        media: anime,
        isDeleted: true,
      })
    }

    return {
      success: true,
      message: "Anime removed from list successfully",
    }
  }

  public static async incrementAnime(
    userId: string,
    animeId: number,
    body?: {
      count?: number
      status?: string
      connections?: JsonFieldInput
    } | null
  ) {
    const anime = await prisma.orm.public.Anime.where({ id: animeId })
      .select(
        "id",
        "episodeCount",
        "status",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage",
        "format"
      )
      .first()
    if (!anime) {
      throw new NotFound(`Anime with ID ${animeId} does not exist`)
    }

    assertNotCompletingReleasing(anime.status, body?.status)

    const existing = await prisma.orm.public.AnimeList.where({
      userId,
      animeId,
    }).first()

    const count = Math.max(1, body?.count ?? 1)
    const {
      progress: newProgress,
      status: newStatus,
      completedAt,
    } = advanceProgressState(
      existing?.progress ?? 0,
      count,
      anime.episodeCount,
      anime.status,
      existing?.completedAt
    )
    const entry = existing
      ? await prisma.orm.public.AnimeList.where({ id: existing.id }).update({
          status: newStatus as ListStatus,
          progress: newProgress,
          completedAt,
          ...(existing?.status === "PLANNED" || !existing?.startedAt
            ? { startedAt: existing?.startedAt ?? new Date() }
            : {}),
          ...(body?.connections !== undefined
            ? { connections: body?.connections }
            : {}),
        })
      : await prisma.orm.public.AnimeList.create({
          userId,
          animeId,
          status: newStatus as ListStatus,
          progress: newProgress,
          startedAt: new Date(),
          completedAt,
          connections: body?.connections ?? null,
        })

    if (!entry) {
      throw new Error("Failed to increment anime list entry")
    }

    await MediaStatsServ.recalculateMediaStats("ANIME", animeId)

    emitListActivity({
      userId,
      mediaType: "ANIME",
      mediaId: animeId,
      existing,
      incoming: { progress: newProgress, status: newStatus },
      media: anime,
    })

    enqueueListConnectionSync({
      userId,
      mediaType: "ANIME",
      mediaId: animeId,
      mediaTitle: anime.titlePrimary || anime.titleSecondary || "Anime",
      entry: {
        status: entry.status,
        progress: entry.progress,
        score: existing?.score ?? null,
        notes: existing?.notes,
        rewatched: existing?.rewatched ?? 0,
        startedAt: entry.startedAt,
        completedAt: entry.completedAt,
      },
      connections: body?.connections ?? entry.connections,
    })

    return {
      success: true,
      message: `Episode progress incremented to ${entry.progress}`,
      entry: formatEntry(entry),
    }
  }

  public static async getAnimeStats(
    userId: string,
    query?: ListQuery,
    isOwner: boolean = true
  ) {
    let q = prisma.orm.public.AnimeList.where({ userId })
    if (!isOwner) {
      q = q.where({ private: false })
    }
    const items = await q
      .select("status", "progress", "score", "rewatched")
      .all()
    const data = await mediaStatsService.getAnimeStats(userId, isOwner, {
      year: query?.year ? Number(query.year) : undefined,
      quarter: query?.quarter ? Number(query.quarter) : undefined,
      month: query?.month ? Number(query.month) : undefined,
    })
    return {
      success: true,
      data,
      stats: computeStats(items, "progress"),
    }
  }

  public static async getAnimeFilters(userId: string) {
    const rawItems = await prisma.orm.public.AnimeList.where({ userId })
      .select("status", "priority", "private", "notes", "connections")
      .include("anime", (a) =>
        a
          .select(
            "format",
            "status",
            "startDateYear",
            "seasonSeason",
            "countryOfOrigin",
            "isAdult"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("name"))
          )
      )
      .all()
    const items = rawItems.map((item) => ({
      status: item.status,
      priority: item.priority,
      private: item.private,
      notes: item.notes,
      connections: item.connections,
      anime: item.anime
        ? {
            ...item.anime,
            genres: (item.anime.genres || [])
              .filter((g) => Boolean(g.genre))
              .map((g) => ({ name: g.genre!.name })),
          }
        : null,
    }))
    return {
      success: true,
      ...computeFilters(items, "anime", "startDateYear"),
    }
  }

  // ===========================================================================
  // 2. Manga Lists
  // ===========================================================================

  private static buildMangaListQueries(
    userId: string,
    query: ListQuery | undefined,
    ctx: {
      order: "asc" | "desc"
      qPattern: string | null
      formats: string[]
      mediaStatuses: string[]
      genres: string[]
      years: number[]
    }
  ) {
    const { order, qPattern, formats, mediaStatuses, genres, years } = ctx
    let q = prisma.orm.public.MangaList.where({ userId })
    if (query?.status) {
      q = q.where({ status: query.status.trim().toUpperCase() as ListStatus })
    }
    if (qPattern) {
      q = q.where((ml) =>
        ml.manga.some((m) =>
          or(m.titlePrimary.ilike(qPattern), m.titleSecondary.ilike(qPattern))
        )
      )
    }
    if (formats.length > 0) {
      q = q.where((ml) =>
        ml.manga.some((m) =>
          m.format.in(formats as Parameters<typeof m.format.in>[0])
        )
      )
    }
    if (mediaStatuses.length > 0) {
      q = q.where((ml) =>
        ml.manga.some((m) =>
          m.status.in(mediaStatuses as Parameters<typeof m.status.in>[0])
        )
      )
    }
    if (genres.length > 0) {
      q = q.where((ml) =>
        ml.manga.some((m) =>
          m.genres.some((g) => g.genre.some((ge) => ge.name.in(genres)))
        )
      )
    }
    if (years.length > 0) {
      q = q.where((ml) => ml.manga.some((m) => m.startDateYear.in(years)))
    }

    let itemsQ = q
    if (query?.sortBy === "title") {
      itemsQ = itemsQ.orderBy((ml) =>
        order === "asc"
          ? ml.manga.titlePrimary.asc()
          : ml.manga.titlePrimary.desc()
      )
    } else if (query?.sortBy === "score") {
      itemsQ = itemsQ.orderBy((ml) =>
        order === "asc" ? ml.score.asc() : ml.score.desc()
      )
    } else if (query?.sortBy === "progress") {
      itemsQ = itemsQ.orderBy((ml) =>
        order === "asc" ? ml.chaptersProgress.asc() : ml.chaptersProgress.desc()
      )
    } else if (query?.sortBy === "createdAt") {
      itemsQ = itemsQ.orderBy((ml) =>
        order === "asc" ? ml.createdAt.asc() : ml.createdAt.desc()
      )
    } else {
      itemsQ = itemsQ.orderBy((ml) =>
        order === "asc" ? ml.updatedAt.asc() : ml.updatedAt.desc()
      )
    }

    return { q, itemsQ }
  }

  public static async getMangaList(userId: string, query?: ListQuery) {
    const {
      page,
      limit,
      skip,
      order,
      qPattern,
      formats,
      mediaStatuses,
      genres,
      years,
    } = parseListQueryContext(query)

    const { q, itemsQ } = this.buildMangaListQueries(userId, query, {
      order,
      qPattern,
      formats,
      mediaStatuses,
      genres,
      years,
    })
    const [total, entries] = await Promise.all([
      countOf(q),
      itemsQ
        .offset(skip)
        .limit(limit)
        .include("manga", (m) =>
          m
            .select(
              "id",
              "titlePrimary",
              "titleSecondary",
              "titleNative",
              "coverImage",
              "bannerImage",
              "format",
              "status",
              "chapterCount",
              "volumeCount",
              "averageScore",
              "startDateYear",
              "description"
            )
            .include("genres", (g) =>
              g.include("genre", (ge) => ge.select("id", "name"))
            )
        )
        .all(),
    ])

    return {
      success: true,
      items: formatListItemsWithGenres(entries, "manga"),
      pagination: buildListPagination(page, limit, total),
    }
  }

  public static async getMangaEntry(userId: string, mangaId: number) {
    const entry = await prisma.orm.public.MangaList.where({ userId, mangaId })
      .include("manga", (m) =>
        m
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "titleNative",
            "coverImage",
            "bannerImage",
            "format",
            "status",
            "chapterCount",
            "volumeCount",
            "averageScore",
            "startDateYear",
            "description"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .first()

    if (!entry) {
      return {
        success: true,
        inList: false,
        entry: null,
      }
    }

    const { manga, ...entryData } = entry
    const formattedMedia = manga
      ? {
          ...manga,
          genres: (manga.genres || [])
            .filter((g) => Boolean(g.genre))
            .map((g) => ({ id: g.genre!.id, name: g.genre!.name })),
        }
      : null
    return {
      success: true,
      inList: true,
      entry: formatEntry(entryData),
      media: formattedMedia,
    }
  }

  private static async loadMangaEntryContext(
    userId: string,
    mangaId: number,
    requestedStatus?: string
  ) {
    const manga = await prisma.orm.public.Manga.where({ id: mangaId })
      .select(
        "id",
        "chapterCount",
        "volumeCount",
        "status",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage",
        "format"
      )
      .first()
    if (!manga) {
      throw new NotFound(`Manga with ID ${mangaId} does not exist`)
    }

    assertNotCompletingReleasing(manga.status, requestedStatus)

    const existing = await prisma.orm.public.MangaList.where({
      userId,
      mangaId,
    }).first()

    return { manga, existing }
  }

  public static async upsertMangaEntry(
    userId: string,
    mangaId: number,
    body: UpsertListEntryBody
  ) {
    const { manga, existing } = await this.loadMangaEntryContext(
      userId,
      mangaId,
      body?.status
    )
    let chaptersProgress =
      body.chaptersProgress !== undefined
        ? Number(body.chaptersProgress)
        : undefined
    if (
      chaptersProgress !== undefined &&
      manga.chapterCount &&
      manga.chapterCount > 0
    ) {
      chaptersProgress = Math.min(chaptersProgress, manga.chapterCount)
    }

    const volumesProgress =
      body.volumesProgress !== undefined
        ? Number(body.volumesProgress)
        : undefined
    const { startedAt, completedAt } = parseEntryDates(body)

    const updateData = {
      ...(body.status ? { status: body.status } : {}),
      ...(body.priority ? { priority: body.priority } : {}),
      ...(chaptersProgress !== undefined ? { chaptersProgress } : {}),
      ...(volumesProgress !== undefined ? { volumesProgress } : {}),
      ...(body.score !== undefined ? { score: body.score } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
      ...(body.reread !== undefined ? { reread: Number(body.reread) } : {}),
      ...(body.private !== undefined ? { private: Boolean(body.private) } : {}),
      ...(startedAt !== undefined ? { startedAt } : {}),
      ...(completedAt !== undefined ? { completedAt } : {}),
      ...(body.rereadHistory !== undefined
        ? { rereadHistory: body.rereadHistory }
        : {}),
      ...(body.connections !== undefined
        ? { connections: body.connections }
        : {}),
    }

    const entry = existing
      ? await prisma.orm.public.MangaList.where({ id: existing.id }).update(
          updateData
        )
      : await prisma.orm.public.MangaList.create({
          userId,
          mangaId,
          status: body.status ?? "PLANNED",
          priority: body.priority ?? "LOW",
          chaptersProgress: chaptersProgress ?? 0,
          volumesProgress: volumesProgress ?? 0,
          score: body.score ?? null,
          notes: body.notes,
          reread: body.reread ?? 0,
          private: body.private ?? false,
          startedAt: startedAt ?? null,
          completedAt: completedAt ?? null,
          rereadHistory: body.rereadHistory ?? null,
          connections: body.connections ?? null,
        })

    if (!entry) {
      throw new Error("Failed to update manga list entry")
    }

    await finalizeListMutation({
      userId,
      mediaType: "MANGA",
      mediaId: mangaId,
      mediaTitle: manga.titlePrimary || manga.titleSecondary || "Manga",
      existing,
      incoming: body as ListActivitySnapshot,
      media: manga,
      entry: {
        status: entry.status,
        progress: entry.chaptersProgress,
        score: entry.score,
        notes: entry.notes,
        rewatched: entry.reread,
        startedAt: entry.startedAt,
        completedAt: entry.completedAt,
      },
      connections: body?.connections ?? entry.connections,
    })

    return {
      success: true,
      message: "Manga list entry updated successfully",
      entry: formatEntry(entry),
    }
  }

  public static async deleteMangaEntry(userId: string, mangaId: number) {
    const existing = await prisma.orm.public.MangaList.where({
      userId,
      mangaId,
    }).first()
    if (!existing) {
      throw new NotFound(`Manga with ID ${mangaId} is not in user list`)
    }

    const manga = await prisma.orm.public.Manga.where({ id: mangaId })
      .select(
        "id",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage",
        "format"
      )
      .first()

    await prisma.orm.public.MangaList.where({ id: existing.id }).delete()

    await MediaStatsServ.recalculateMediaStats("MANGA", mangaId)

    if (manga) {
      emitListActivity({
        userId,
        mediaType: "MANGA",
        mediaId: mangaId,
        existing,
        incoming: {},
        media: manga,
        isDeleted: true,
      })
    }

    return {
      success: true,
      message: "Manga removed from list successfully",
    }
  }

  private static async loadIncrementMangaContext(
    userId: string,
    mangaId: number,
    requestedStatus?: string
  ) {
    const manga = await prisma.orm.public.Manga.where({ id: mangaId })
      .select(
        "id",
        "chapterCount",
        "volumeCount",
        "status",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage",
        "format"
      )
      .first()
    if (!manga) {
      throw new NotFound(`Manga with ID ${mangaId} does not exist`)
    }

    assertNotCompletingReleasing(manga.status, requestedStatus)

    const existing = await prisma.orm.public.MangaList.where({
      userId,
      mangaId,
    }).first()
    return { manga, existing }
  }

  private static async saveIncrementedMangaEntry(p: {
    userId: string
    mangaId: number
    existing: Awaited<
      ReturnType<typeof BorealisListsServ.loadIncrementMangaContext>
    >["existing"]
    newStatus: ListStatus
    chaptersProgress: number
    volumesProgress: number
    completedAt: Date | null
    connections?: JsonFieldInput
  }) {
    const {
      userId,
      mangaId,
      existing,
      newStatus,
      chaptersProgress,
      volumesProgress,
      completedAt,
      connections,
    } = p
    const entry = existing
      ? await prisma.orm.public.MangaList.where({ id: existing.id }).update({
          status: newStatus as ListStatus,
          chaptersProgress,
          volumesProgress,
          completedAt,
          ...(existing?.status === "PLANNED" || !existing?.startedAt
            ? { startedAt: existing?.startedAt ?? new Date() }
            : {}),
          ...(connections !== undefined ? { connections } : {}),
        })
      : await prisma.orm.public.MangaList.create({
          userId,
          mangaId,
          status: newStatus as ListStatus,
          chaptersProgress,
          volumesProgress,
          startedAt: new Date(),
          completedAt,
          connections: connections ?? null,
        })
    if (!entry) {
      throw new Error("Failed to increment manga list entry")
    }
    return entry
  }

  public static async incrementManga(
    userId: string,
    mangaId: number,
    body?: {
      count?: number
      type?: "chapter" | "volume"
      status?: string
      connections?: JsonFieldInput
    } | null
  ) {
    const { manga, existing } = await this.loadIncrementMangaContext(
      userId,
      mangaId,
      body?.status
    )

    const count = Math.max(1, body?.count ?? 1)
    const type = body?.type ?? "chapter"
    let chaptersProgress = existing?.chaptersProgress ?? 0
    let volumesProgress = existing?.volumesProgress ?? 0
    let newStatus: ListStatus
    let completedAt: Date | null
    if (type === "volume") {
      const next = advanceProgressState(
        volumesProgress,
        count,
        manga.volumeCount,
        manga.status,
        existing?.completedAt
      )
      volumesProgress = next.progress
      newStatus = next.status
      completedAt = next.completedAt
    } else {
      const next = advanceProgressState(
        chaptersProgress,
        count,
        manga.chapterCount,
        manga.status,
        existing?.completedAt
      )
      chaptersProgress = next.progress
      newStatus = next.status
      completedAt = next.completedAt
    }
    const entry = await this.saveIncrementedMangaEntry({
      userId,
      mangaId,
      existing,
      newStatus,
      chaptersProgress,
      volumesProgress,
      completedAt,
      connections: body?.connections,
    })

    await MediaStatsServ.recalculateMediaStats("MANGA", mangaId)

    emitListActivity({
      userId,
      mediaType: "MANGA",
      mediaId: mangaId,
      existing,
      incoming: { chaptersProgress, volumesProgress, status: newStatus },
      media: manga,
    })

    enqueueListConnectionSync({
      userId,
      mediaType: "MANGA",
      mediaId: mangaId,
      mediaTitle: manga.titlePrimary || manga.titleSecondary || "Manga",
      entry: {
        status: entry.status,
        progress: entry.chaptersProgress,
        score: existing?.score ?? null,
        notes: existing?.notes,
        rewatched: existing?.reread ?? 0,
        startedAt: entry.startedAt,
        completedAt: entry.completedAt,
      },
      connections: body?.connections ?? entry.connections,
    })

    return {
      success: true,
      message: `Progress incremented to ${type === "volume" ? `${volumesProgress} volumes` : `${chaptersProgress} chapters`}`,
      entry: formatEntry(entry),
    }
  }

  public static async getMangaStats(
    userId: string,
    query?: ListQuery,
    isOwner: boolean = true
  ) {
    let q = prisma.orm.public.MangaList.where({ userId })
    if (!isOwner) {
      q = q.where({ private: false })
    }
    const items = await q
      .select(
        "status",
        "chaptersProgress",
        "volumesProgress",
        "score",
        "reread"
      )
      .all()
    const data = await mediaStatsService.getMangaStats(userId, isOwner, {
      year: query?.year ? Number(query.year) : undefined,
      quarter: query?.quarter ? Number(query.quarter) : undefined,
      month: query?.month ? Number(query.month) : undefined,
    })
    return {
      success: true,
      data,
      stats: computeStats(items, "chaptersProgress"),
    }
  }

  public static async getMangaFilters(userId: string) {
    const rawItems = await prisma.orm.public.MangaList.where({ userId })
      .select("status", "priority", "private", "notes", "connections")
      .include("manga", (m) =>
        m
          .select(
            "format",
            "status",
            "startDateYear",
            "countryOfOrigin",
            "isAdult"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("name"))
          )
      )
      .all()
    const items = rawItems.map((item) => ({
      status: item.status,
      priority: item.priority,
      private: item.private,
      notes: item.notes,
      connections: item.connections,
      manga: item.manga
        ? {
            ...item.manga,
            genres: (item.manga.genres || [])
              .filter((g) => Boolean(g.genre))
              .map((g) => ({ name: g.genre!.name })),
          }
        : null,
    }))
    return {
      success: true,
      ...computeFilters(items, "manga", "startDateYear"),
    }
  }

  // ===========================================================================
  // 3. Movie Lists
  // ===========================================================================

  public static async getMovieList(userId: string, query?: ListQuery) {
    const { page, limit, skip, order, qPattern, mediaStatuses, genres, years } =
      parseListQueryContext(query)

    let q = prisma.orm.public.MovieList.where({ userId })
    if (query?.status) {
      q = q.where({ status: query.status.trim().toUpperCase() as ListStatus })
    }
    if (qPattern) {
      q = q.where((ml) =>
        ml.movie.some((m) =>
          or(m.titlePrimary.ilike(qPattern), m.titleSecondary.ilike(qPattern))
        )
      )
    }
    if (mediaStatuses.length > 0) {
      q = q.where((ml) =>
        ml.movie.some((m) =>
          m.status.in(mediaStatuses as Parameters<typeof m.status.in>[0])
        )
      )
    }
    if (genres.length > 0) {
      q = q.where((ml) =>
        ml.movie.some((m) =>
          m.genres.some((g) => g.genre.some((ge) => ge.name.in(genres)))
        )
      )
    }
    if (years.length > 0) {
      q = q.where((ml) => ml.movie.some((m) => m.releaseDateYear.in(years)))
    }

    let itemsQ = q
    if (query?.sortBy === "title") {
      itemsQ = itemsQ.orderBy((ml) =>
        order === "asc"
          ? ml.movie.titlePrimary.asc()
          : ml.movie.titlePrimary.desc()
      )
    } else if (query?.sortBy === "score") {
      itemsQ = itemsQ.orderBy((ml) =>
        order === "asc" ? ml.score.asc() : ml.score.desc()
      )
    } else if (query?.sortBy === "createdAt") {
      itemsQ = itemsQ.orderBy((ml) =>
        order === "asc" ? ml.createdAt.asc() : ml.createdAt.desc()
      )
    } else {
      itemsQ = itemsQ.orderBy((ml) =>
        order === "asc" ? ml.updatedAt.asc() : ml.updatedAt.desc()
      )
    }

    const [total, entries] = await Promise.all([
      countOf(q),
      itemsQ
        .offset(skip)
        .limit(limit)
        .include("movie", (m) =>
          m
            .select(
              "id",
              "titlePrimary",
              "titleSecondary",
              "titleNative",
              "coverImage",
              "bannerImage",
              "status",
              "runtime",
              "averageScore",
              "releaseDateYear"
            )
            .include("genres", (g) =>
              g.include("genre", (ge) => ge.select("id", "name"))
            )
        )
        .all(),
    ])

    return {
      success: true,
      items: entries.map((e) => {
        const { movie, ...entryData } = e
        const formattedMedia = movie
          ? {
              ...movie,
              genres: (movie.genres || [])
                .filter((g) => Boolean(g.genre))
                .map((g) => ({ id: g.genre!.id, name: g.genre!.name })),
            }
          : null
        return {
          entry: formatEntry(entryData),
          media: formattedMedia,
        }
      }),
      pagination: buildListPagination(page, limit, total),
    }
  }

  public static async getMovieEntry(userId: string, movieId: number) {
    const entry = await prisma.orm.public.MovieList.where({ userId, movieId })
      .include("movie", (m) =>
        m
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "titleNative",
            "coverImage",
            "bannerImage",
            "status",
            "runtime",
            "averageScore",
            "releaseDateYear"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .first()

    if (!entry) {
      return {
        success: true,
        inList: false,
        entry: null,
      }
    }

    const { movie, ...entryData } = entry
    const formattedMedia = movie
      ? {
          ...movie,
          genres: (movie.genres || [])
            .filter((g) => Boolean(g.genre))
            .map((g) => ({ id: g.genre!.id, name: g.genre!.name })),
        }
      : null
    return {
      success: true,
      inList: true,
      entry: formatEntry(entryData),
      media: formattedMedia,
    }
  }

  public static async upsertMovieEntry(
    userId: string,
    movieId: number,
    body: UpsertListEntryBody
  ) {
    const movie = await prisma.orm.public.Movie.where({ id: movieId })
      .select(
        "id",
        "status",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage"
      )
      .first()
    if (!movie) {
      throw new NotFound(`Movie with ID ${movieId} does not exist`)
    }

    assertNotCompletingReleasing(movie.status, body.status)

    const existing = await prisma.orm.public.MovieList.where({
      userId,
      movieId,
    }).first()

    const { startedAt, completedAt } = parseEntryDates(body)

    const updateData = {
      ...(body.status ? { status: body.status } : {}),
      ...(body.priority ? { priority: body.priority } : {}),
      ...(body.score !== undefined ? { score: body.score } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
      ...(body.rewatched !== undefined
        ? { rewatched: Number(body.rewatched) }
        : {}),
      ...(body.private !== undefined ? { private: Boolean(body.private) } : {}),
      ...(startedAt !== undefined ? { startedAt } : {}),
      ...(completedAt !== undefined ? { completedAt } : {}),
      ...(body.rewatchHistory !== undefined
        ? { rewatchHistory: body.rewatchHistory }
        : {}),
      ...(body.connections !== undefined
        ? { connections: body.connections }
        : {}),
    }

    const entry = existing
      ? await prisma.orm.public.MovieList.where({ id: existing.id }).update(
          updateData
        )
      : await prisma.orm.public.MovieList.create({
          userId,
          movieId,
          status: body.status ?? "PLANNED",
          priority: body.priority ?? "LOW",
          score: body.score ?? null,
          notes: body.notes,
          rewatched: body.rewatched ?? 0,
          private: body.private ?? false,
          startedAt: startedAt ?? null,
          completedAt: completedAt ?? null,
          rewatchHistory: body.rewatchHistory ?? null,
          connections: body.connections ?? null,
        })

    if (!entry) {
      throw new Error("Failed to update movie list entry")
    }

    await finalizeListMutation({
      userId,
      mediaType: "MOVIE",
      mediaId: movieId,
      mediaTitle: movie.titlePrimary || movie.titleSecondary || "Movie",
      existing,
      incoming: body as ListActivitySnapshot,
      media: movie,
      entry: {
        status: entry.status,
        progress: entry.status === "COMPLETED" ? 1 : 0,
        score: entry.score,
        notes: entry.notes,
        rewatched: entry.rewatched,
        startedAt: entry.startedAt,
        completedAt: entry.completedAt,
      },
      connections: body?.connections ?? entry.connections,
    })

    return {
      success: true,
      message: "Movie list entry updated successfully",
      entry: formatEntry(entry),
    }
  }

  public static async deleteMovieEntry(userId: string, movieId: number) {
    const existing = await prisma.orm.public.MovieList.where({
      userId,
      movieId,
    }).first()
    if (!existing) {
      throw new NotFound(`Movie with ID ${movieId} is not in user list`)
    }

    const movie = await prisma.orm.public.Movie.where({ id: movieId })
      .select(
        "id",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage"
      )
      .first()

    await prisma.orm.public.MovieList.where({ id: existing.id }).delete()

    await MediaStatsServ.recalculateMediaStats("MOVIE", movieId)

    if (movie) {
      emitListActivity({
        userId,
        mediaType: "MOVIE",
        mediaId: movieId,
        existing,
        incoming: {},
        media: movie,
        isDeleted: true,
      })
    }

    return {
      success: true,
      message: "Movie removed from list successfully",
    }
  }

  public static async incrementMovie(
    userId: string,
    movieId: number,
    body?: { count?: number; connections?: JsonFieldInput } | null
  ) {
    const movie = await prisma.orm.public.Movie.where({ id: movieId })
      .select(
        "id",
        "status",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage"
      )
      .first()
    if (!movie) {
      throw new NotFound(`Movie with ID ${movieId} does not exist`)
    }

    assertNotCompletingReleasing(movie.status, "COMPLETED")

    const existing = await prisma.orm.public.MovieList.where({
      userId,
      movieId,
    }).first()

    const count = Math.max(1, body?.count ?? 1)
    const newRewatched = (existing?.rewatched ?? 0) + count

    const entry = existing
      ? await prisma.orm.public.MovieList.where({ id: existing.id }).update({
          status: "COMPLETED",
          rewatched: newRewatched,
          completedAt: existing?.completedAt ?? new Date(),
          ...(body?.connections !== undefined
            ? { connections: body?.connections }
            : {}),
        })
      : await prisma.orm.public.MovieList.create({
          userId,
          movieId,
          status: "COMPLETED",
          rewatched: newRewatched,
          completedAt: new Date(),
          connections: body?.connections ?? null,
        })

    if (!entry) {
      throw new Error("Failed to increment movie list entry")
    }

    await MediaStatsServ.recalculateMediaStats("MOVIE", movieId)

    emitListActivity({
      userId,
      mediaType: "MOVIE",
      mediaId: movieId,
      existing,
      incoming: { status: "COMPLETED", rewatched: newRewatched },
      media: movie,
    })

    enqueueListConnectionSync({
      userId,
      mediaType: "MOVIE",
      mediaId: movieId,
      mediaTitle: movie.titlePrimary || movie.titleSecondary || "Movie",
      entry: {
        status: entry.status,
        progress: 1,
        score: existing?.score ?? null,
        notes: existing?.notes,
        rewatched: entry.rewatched,
        startedAt: entry.startedAt,
        completedAt: entry.completedAt,
      },
      connections: body?.connections ?? entry.connections,
    })

    return {
      success: true,
      message: `Rewatch count incremented to ${entry.rewatched}`,
      entry: formatEntry(entry),
    }
  }

  public static async getMovieStats(
    userId: string,
    query?: ListQuery,
    isOwner: boolean = true
  ) {
    let q = prisma.orm.public.MovieList.where({ userId })
    if (!isOwner) {
      q = q.where({ private: false })
    }
    const items = await q.select("status", "score", "rewatched").all()
    const data = await mediaStatsService.getMovieStats(userId, isOwner, {
      year: query?.year ? Number(query.year) : undefined,
      quarter: query?.quarter ? Number(query.quarter) : undefined,
      month: query?.month ? Number(query.month) : undefined,
    })
    return {
      success: true,
      data,
      stats: computeStats(items, "rewatched"),
    }
  }

  public static async getMovieFilters(userId: string) {
    const rawItems = await prisma.orm.public.MovieList.where({ userId })
      .select("status", "priority", "private", "notes", "connections")
      .include("movie", (m) =>
        m
          .select("status", "releaseDateYear", "countryOfOrigin", "isAdult")
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("name"))
          )
      )
      .all()
    const items = rawItems.map((item) => ({
      status: item.status,
      priority: item.priority,
      private: item.private,
      notes: item.notes,
      connections: item.connections,
      movie: item.movie
        ? {
            ...item.movie,
            genres: (item.movie.genres || [])
              .filter((g) => Boolean(g.genre))
              .map((g) => ({ name: g.genre!.name })),
          }
        : null,
    }))
    return {
      success: true,
      ...computeFilters(items, "movie", "releaseDateYear"),
    }
  }

  // ===========================================================================
  // 4. TV Lists
  // ===========================================================================

  public static async getTvList(userId: string, query?: ListQuery) {
    const { page, limit, skip, order, qPattern, mediaStatuses, genres, years } =
      parseListQueryContext(query)

    let q = prisma.orm.public.TvList.where({ userId })
    if (query?.status) {
      q = q.where({ status: query.status.trim().toUpperCase() as ListStatus })
    }
    if (qPattern) {
      q = q.where((tl) =>
        tl.tv.some((t) =>
          or(t.titlePrimary.ilike(qPattern), t.titleSecondary.ilike(qPattern))
        )
      )
    }
    if (mediaStatuses.length > 0) {
      q = q.where((tl) =>
        tl.tv.some((t) =>
          t.status.in(mediaStatuses as Parameters<typeof t.status.in>[0])
        )
      )
    }
    if (genres.length > 0) {
      q = q.where((tl) =>
        tl.tv.some((t) =>
          t.genres.some((g) => g.genre.some((ge) => ge.name.in(genres)))
        )
      )
    }
    if (years.length > 0) {
      q = q.where((tl) => tl.tv.some((t) => t.firstAiredYear.in(years)))
    }

    let itemsQ = q
    if (query?.sortBy === "title") {
      itemsQ = itemsQ.orderBy((tl) =>
        order === "asc" ? tl.tv.titlePrimary.asc() : tl.tv.titlePrimary.desc()
      )
    } else if (query?.sortBy === "score") {
      itemsQ = itemsQ.orderBy((tl) =>
        order === "asc" ? tl.score.asc() : tl.score.desc()
      )
    } else if (query?.sortBy === "progress") {
      itemsQ = itemsQ.orderBy((tl) =>
        order === "asc" ? tl.progress.asc() : tl.progress.desc()
      )
    } else if (query?.sortBy === "createdAt") {
      itemsQ = itemsQ.orderBy((tl) =>
        order === "asc" ? tl.createdAt.asc() : tl.createdAt.desc()
      )
    } else {
      itemsQ = itemsQ.orderBy((tl) =>
        order === "asc" ? tl.updatedAt.asc() : tl.updatedAt.desc()
      )
    }

    const [total, entries] = await Promise.all([
      countOf(q),
      itemsQ
        .offset(skip)
        .limit(limit)
        .include("tv", (t) =>
          t
            .select(
              "id",
              "titlePrimary",
              "titleSecondary",
              "titleNative",
              "coverImage",
              "bannerImage",
              "status",
              "episodeCount",
              "seasonCount",
              "averageScore",
              "firstAiredYear"
            )
            .include("genres", (g) =>
              g.include("genre", (ge) => ge.select("id", "name"))
            )
            .include("seasons", (s) =>
              s
                .select(
                  "id",
                  "seasonNumber",
                  "titlePrimary",
                  "titleSecondary",
                  "episodeCount"
                )
                .orderBy((sn) => sn.seasonNumber.asc())
            )
        )
        .all(),
    ])

    return {
      success: true,
      items: formatListItemsWithGenres(entries, "tv"),
      pagination: buildListPagination(page, limit, total),
    }
  }

  public static async getTvEntry(userId: string, tvId: number) {
    const entry = await prisma.orm.public.TvList.where({ userId, tvId })
      .include("tv", (t) =>
        t
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "titleNative",
            "coverImage",
            "bannerImage",
            "status",
            "episodeCount",
            "seasonCount",
            "averageScore",
            "firstAiredYear"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
          .include("seasons", (s) =>
            s
              .select(
                "id",
                "seasonNumber",
                "titlePrimary",
                "titleSecondary",
                "episodeCount"
              )
              .orderBy((sn) => sn.seasonNumber.asc())
          )
      )
      .first()

    if (!entry) {
      return {
        success: true,
        inList: false,
        entry: null,
      }
    }

    const { tv, ...entryData } = entry
    const formattedMedia = tv
      ? {
          ...tv,
          genres: (tv.genres || [])
            .filter((g) => Boolean(g.genre))
            .map((g) => ({ id: g.genre!.id, name: g.genre!.name })),
        }
      : null
    return {
      success: true,
      inList: true,
      entry: formatEntry(entryData),
      media: formattedMedia,
    }
  }

  private static async loadTvEntryContext(
    userId: string,
    tvId: number,
    requestedStatus?: string
  ) {
    const tv = await prisma.orm.public.Tv.where({ id: tvId })
      .select(
        "id",
        "episodeCount",
        "status",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage"
      )
      .first()
    if (!tv) {
      throw new NotFound(`TV series with ID ${tvId} does not exist`)
    }

    assertNotCompletingReleasing(tv.status, requestedStatus)

    const existing = await prisma.orm.public.TvList.where({
      userId,
      tvId,
    }).first()

    return { tv, existing }
  }

  public static async upsertTvEntry(
    userId: string,
    tvId: number,
    body: UpsertListEntryBody
  ) {
    const { tv, existing } = await this.loadTvEntryContext(
      userId,
      tvId,
      body?.status
    )
    let progress =
      body.progress !== undefined ? Number(body.progress) : undefined
    if (progress !== undefined && tv.episodeCount && tv.episodeCount > 0) {
      progress = Math.min(progress, tv.episodeCount)
    }

    const { startedAt, completedAt } = parseEntryDates(body)

    const updateData = {
      ...(body.status ? { status: body.status } : {}),
      ...(body.priority ? { priority: body.priority } : {}),
      ...(progress !== undefined ? { progress } : {}),
      ...(body.score !== undefined ? { score: body.score } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
      ...(body.rewatched !== undefined
        ? { rewatched: Number(body.rewatched) }
        : {}),
      ...(body.private !== undefined ? { private: Boolean(body.private) } : {}),
      ...(startedAt !== undefined ? { startedAt } : {}),
      ...(completedAt !== undefined ? { completedAt } : {}),
      ...(body.rewatchHistory !== undefined
        ? { rewatchHistory: body.rewatchHistory }
        : {}),
      ...(body.connections !== undefined
        ? { connections: body.connections }
        : {}),
    }

    const entry = existing
      ? await prisma.orm.public.TvList.where({ id: existing.id }).update(
          updateData
        )
      : await prisma.orm.public.TvList.create({
          userId,
          tvId,
          status: body.status ?? "PLANNED",
          priority: body.priority ?? "LOW",
          progress: progress ?? 0,
          score: body.score ?? null,
          notes: body.notes,
          rewatched: body.rewatched ?? 0,
          private: body.private ?? false,
          startedAt: startedAt ?? null,
          completedAt: completedAt ?? null,
          rewatchHistory: body.rewatchHistory ?? null,
          connections: body.connections ?? null,
        })

    if (!entry) {
      throw new Error("Failed to update TV list entry")
    }

    await MediaStatsServ.recalculateMediaStats("TV", tvId)

    emitListActivity({
      userId,
      mediaType: "TV",
      mediaId: tvId,
      existing,
      incoming: body as ListActivitySnapshot,
      media: tv,
    })

    enqueueListConnectionSync({
      userId,
      mediaType: "TV",
      mediaId: tvId,
      mediaTitle:
        tv.titlePrimary ||
        (tv as { titleSecondary?: string | null }).titleSecondary ||
        "TV",
      entry: {
        status: entry.status,
        progress: entry.progress,
        score: entry.score,
        notes: entry.notes,
        rewatched: entry.rewatched,
        startedAt: entry.startedAt,
        completedAt: entry.completedAt,
      },
      connections: body?.connections ?? entry.connections,
    })

    return {
      success: true,
      message: "TV list entry updated successfully",
      entry: formatEntry(entry),
    }
  }

  public static async deleteTvEntry(userId: string, tvId: number) {
    const existing = await prisma.orm.public.TvList.where({
      userId,
      tvId,
    }).first()
    if (!existing) {
      throw new NotFound(`TV show with ID ${tvId} is not in user list`)
    }

    const tv = await prisma.orm.public.Tv.where({ id: tvId })
      .select(
        "id",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage"
      )
      .first()

    await prisma.orm.public.TvList.where({ id: existing.id }).delete()

    await MediaStatsServ.recalculateMediaStats("TV", tvId)

    if (tv) {
      emitListActivity({
        userId,
        mediaType: "TV",
        mediaId: tvId,
        existing,
        incoming: {},
        media: tv,
        isDeleted: true,
      })
    }

    return {
      success: true,
      message: "TV show removed from list successfully",
    }
  }

  public static async incrementTv(
    userId: string,
    tvId: number,
    body?: {
      count?: number
      status?: string
      connections?: JsonFieldInput
    } | null
  ) {
    const tv = await prisma.orm.public.Tv.where({ id: tvId })
      .select(
        "id",
        "episodeCount",
        "status",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage"
      )
      .first()
    if (!tv) {
      throw new NotFound(`TV series with ID ${tvId} does not exist`)
    }

    assertNotCompletingReleasing(tv.status, body?.status)

    const existing = await prisma.orm.public.TvList.where({
      userId,
      tvId,
    }).first()

    const count = Math.max(1, body?.count ?? 1)
    const {
      progress: newProgress,
      status: newStatus,
      completedAt,
    } = advanceProgressState(
      existing?.progress ?? 0,
      count,
      tv.episodeCount,
      tv.status,
      existing?.completedAt
    )
    const entry = existing
      ? await prisma.orm.public.TvList.where({ id: existing.id }).update({
          status: newStatus as ListStatus,
          progress: newProgress,
          completedAt,
          ...(existing?.status === "PLANNED" || !existing?.startedAt
            ? { startedAt: existing?.startedAt ?? new Date() }
            : {}),
          ...(body?.connections !== undefined
            ? { connections: body?.connections }
            : {}),
        })
      : await prisma.orm.public.TvList.create({
          userId,
          tvId,
          status: newStatus as ListStatus,
          progress: newProgress,
          startedAt: new Date(),
          completedAt,
          connections: body?.connections ?? null,
        })

    if (!entry) {
      throw new Error("Failed to increment TV list entry")
    }

    await MediaStatsServ.recalculateMediaStats("TV", tvId)

    emitListActivity({
      userId,
      mediaType: "TV",
      mediaId: tvId,
      existing,
      incoming: { progress: newProgress, status: newStatus },
      media: tv,
    })

    enqueueListConnectionSync({
      userId,
      mediaType: "TV",
      mediaId: tvId,
      mediaTitle:
        tv.titlePrimary ||
        (tv as { titleSecondary?: string | null }).titleSecondary ||
        "TV",
      entry: {
        status: entry.status,
        progress: entry.progress,
        score: existing?.score ?? null,
        notes: existing?.notes,
        rewatched: existing?.rewatched ?? 0,
        startedAt: entry.startedAt,
        completedAt: entry.completedAt,
      },
      connections: body?.connections ?? entry.connections,
    })

    return {
      success: true,
      message: `Episode progress incremented to ${entry.progress}`,
      entry: formatEntry(entry),
    }
  }

  public static async getTvStats(
    userId: string,
    query?: ListQuery,
    isOwner: boolean = true
  ) {
    let q = prisma.orm.public.TvList.where({ userId })
    if (!isOwner) {
      q = q.where({ private: false })
    }
    const items = await q
      .select("status", "progress", "score", "rewatched")
      .all()
    const data = await mediaStatsService.getTvStats(userId, isOwner, {
      year: query?.year ? Number(query.year) : undefined,
      quarter: query?.quarter ? Number(query.quarter) : undefined,
      month: query?.month ? Number(query.month) : undefined,
    })
    return {
      success: true,
      data,
      stats: computeStats(items, "progress"),
    }
  }

  public static async getTvFilters(userId: string) {
    const rawItems = await prisma.orm.public.TvList.where({ userId })
      .select("status", "priority", "private", "notes", "connections")
      .include("tv", (t) =>
        t
          .select("status", "firstAiredYear", "countryOfOrigin", "isAdult")
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("name"))
          )
      )
      .all()
    const items = rawItems.map((item) => ({
      status: item.status,
      priority: item.priority,
      private: item.private,
      notes: item.notes,
      connections: item.connections,
      tv: item.tv
        ? {
            ...item.tv,
            genres: (item.tv.genres || [])
              .filter((g) => Boolean(g.genre))
              .map((g) => ({ name: g.genre!.name })),
          }
        : null,
    }))
    return {
      success: true,
      ...computeFilters(items, "tv", "firstAiredYear"),
    }
  }

  // ===========================================================================
  // 5. Game Lists
  // ===========================================================================

  public static async getGameList(userId: string, query?: ListQuery) {
    const { page, limit, skip, order, qPattern, mediaStatuses, genres, years } =
      parseListQueryContext(query)

    let q = prisma.orm.public.GameList.where({ userId })
    if (query?.status) {
      q = q.where({ status: query.status.trim().toUpperCase() as ListStatus })
    }
    if (qPattern) {
      q = q.where((gl) =>
        gl.game.some((g) =>
          or(
            g.titlePrimary.ilike(qPattern),
            g.titleSecondary.ilike(qPattern),
            g.titleNative.ilike(qPattern)
          )
        )
      )
    }
    if (mediaStatuses.length > 0) {
      q = q.where((gl) =>
        gl.game.some((g) =>
          g.status.in(mediaStatuses as Parameters<typeof g.status.in>[0])
        )
      )
    }
    if (genres.length > 0) {
      q = q.where((gl) =>
        gl.game.some((g) =>
          g.genres.some((ge) => ge.genre.some((gn) => gn.name.in(genres)))
        )
      )
    }
    if (years.length > 0) {
      q = q.where((gl) => gl.game.some((g) => g.releaseDateYear.in(years)))
    }

    let itemsQ = q
    if (query?.sortBy === "title") {
      itemsQ = itemsQ.orderBy((gl) =>
        order === "asc"
          ? gl.game.titlePrimary.asc()
          : gl.game.titlePrimary.desc()
      )
    } else if (query?.sortBy === "score") {
      itemsQ = itemsQ.orderBy((gl) =>
        order === "asc" ? gl.score.asc() : gl.score.desc()
      )
    } else if (query?.sortBy === "progress") {
      itemsQ = itemsQ.orderBy((gl) =>
        order === "asc" ? gl.progress.asc() : gl.progress.desc()
      )
    } else if (query?.sortBy === "createdAt") {
      itemsQ = itemsQ.orderBy((gl) =>
        order === "asc" ? gl.createdAt.asc() : gl.createdAt.desc()
      )
    } else {
      itemsQ = itemsQ.orderBy((gl) =>
        order === "asc" ? gl.updatedAt.asc() : gl.updatedAt.desc()
      )
    }

    const [total, entries] = await Promise.all([
      countOf(q),
      itemsQ
        .offset(skip)
        .limit(limit)
        .include("game", (g) =>
          g
            .select(
              "id",
              "titlePrimary",
              "titleSecondary",
              "titleNative",
              "coverImage",
              "bannerImage",
              "status",
              "platforms",
              "developers",
              "publishers",
              "averageScore",
              "releaseDateYear"
            )
            .include("genres", (ge) =>
              ge.include("genre", (gn) => gn.select("id", "name"))
            )
        )
        .all(),
    ])

    return {
      success: true,
      items: formatListItemsWithGenres(entries, "game"),
      pagination: buildListPagination(page, limit, total),
    }
  }

  public static async getGameEntry(userId: string, gameId: number) {
    const entry = await prisma.orm.public.GameList.where({ userId, gameId })
      .include("game", (g) =>
        g
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "titleNative",
            "coverImage",
            "bannerImage",
            "status",
            "platforms",
            "developers",
            "publishers",
            "averageScore",
            "releaseDateYear"
          )
          .include("genres", (ge) =>
            ge.include("genre", (gn) => gn.select("id", "name"))
          )
      )
      .first()

    if (!entry) {
      return {
        success: true,
        inList: false,
        entry: null,
      }
    }

    const { game, ...entryData } = entry
    const formattedMedia = game
      ? {
          ...game,
          genres: (game.genres || [])
            .filter((g) => Boolean(g.genre))
            .map((g) => ({ id: g.genre!.id, name: g.genre!.name })),
        }
      : null
    return {
      success: true,
      inList: true,
      entry: formatEntry(entryData),
      media: formattedMedia,
    }
  }

  public static async upsertGameEntry(
    userId: string,
    gameId: number,
    body: UpsertListEntryBody
  ) {
    const game = await prisma.orm.public.Game.where({ id: gameId })
      .select(
        "id",
        "status",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage"
      )
      .first()
    if (!game) {
      throw new NotFound(`Game with ID ${gameId} does not exist`)
    }

    assertNotCompletingReleasing(game.status, body.status)

    const existing = await prisma.orm.public.GameList.where({
      userId,
      gameId,
    }).first()

    const progress =
      body.progress !== undefined ? Number(body.progress) : undefined
    const { startedAt, completedAt } = parseEntryDates(body)

    const updateData = {
      ...(body.status ? { status: body.status } : {}),
      ...(body.priority ? { priority: body.priority } : {}),
      ...(progress !== undefined ? { progress } : {}),
      ...(body.score !== undefined ? { score: body.score } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
      ...(body.replayed !== undefined
        ? { replayed: Number(body.replayed) }
        : {}),
      ...(body.private !== undefined ? { private: Boolean(body.private) } : {}),
      ...(startedAt !== undefined ? { startedAt } : {}),
      ...(completedAt !== undefined ? { completedAt } : {}),
      ...(body.replayHistory !== undefined
        ? { replayHistory: body.replayHistory }
        : {}),
      ...(body.connections !== undefined
        ? { connections: body.connections }
        : {}),
    }

    const entry = existing
      ? await prisma.orm.public.GameList.where({ id: existing.id }).update(
          updateData
        )
      : await prisma.orm.public.GameList.create({
          userId,
          gameId,
          status: body.status ?? "PLANNED",
          priority: body.priority ?? "LOW",
          progress: progress ?? 0,
          score: body.score ?? null,
          notes: body.notes,
          replayed: body.replayed ?? 0,
          private: body.private ?? false,
          startedAt: startedAt ?? null,
          completedAt: completedAt ?? null,
          replayHistory: body.replayHistory ?? null,
          connections: body.connections ?? null,
        })

    if (!entry) {
      throw new Error("Failed to update game list entry")
    }

    await finalizeListMutation({
      userId,
      mediaType: "GAME",
      mediaId: gameId,
      mediaTitle: game.titlePrimary || game.titleSecondary || "Game",
      existing,
      incoming: body as ListActivitySnapshot,
      media: game,
      entry: {
        status: entry.status,
        progress: entry.progress,
        score: entry.score,
        notes: entry.notes,
        rewatched: entry.replayed,
        startedAt: entry.startedAt,
        completedAt: entry.completedAt,
      },
      connections: body?.connections ?? entry.connections,
    })

    return {
      success: true,
      message: "Game list entry updated successfully",
      entry: formatEntry(entry),
    }
  }

  public static async deleteGameEntry(userId: string, gameId: number) {
    const existing = await prisma.orm.public.GameList.where({
      userId,
      gameId,
    }).first()
    if (!existing) {
      throw new NotFound(`Game with ID ${gameId} is not in user list`)
    }

    const game = await prisma.orm.public.Game.where({ id: gameId })
      .select(
        "id",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage"
      )
      .first()

    await prisma.orm.public.GameList.where({ id: existing.id }).delete()

    await MediaStatsServ.recalculateMediaStats("GAME", gameId)

    if (game) {
      emitListActivity({
        userId,
        mediaType: "GAME",
        mediaId: gameId,
        existing,
        incoming: {},
        media: game,
        isDeleted: true,
      })
    }

    return {
      success: true,
      message: "Game removed from list successfully",
    }
  }

  public static async incrementGame(
    userId: string,
    gameId: number,
    body?: {
      count?: number
      status?: string
      connections?: JsonFieldInput
    } | null
  ) {
    const game = await prisma.orm.public.Game.where({ id: gameId })
      .select(
        "id",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage"
      )
      .first()
    if (!game) {
      throw new NotFound(`Game with ID ${gameId} does not exist`)
    }

    const existing = await prisma.orm.public.GameList.where({
      userId,
      gameId,
    }).first()

    const count = Math.max(1, body?.count ?? 1)
    const currentProgress = existing?.progress ?? 0
    const newProgress = currentProgress + count
    let newStatus = body?.status ?? existing?.status ?? "IN_PROGRESS"

    if (newStatus !== "IN_PROGRESS") {
      newStatus = "IN_PROGRESS"
    }

    const entry = existing
      ? await prisma.orm.public.GameList.where({ id: existing.id }).update({
          status: newStatus as ListStatus,
          progress: newProgress,
          ...(existing?.status === "PLANNED" || !existing?.startedAt
            ? { startedAt: existing?.startedAt ?? new Date() }
            : {}),
          ...(body?.connections !== undefined
            ? { connections: body?.connections }
            : {}),
        })
      : await prisma.orm.public.GameList.create({
          userId,
          gameId,
          status: newStatus as ListStatus,
          progress: newProgress,
          startedAt: new Date(),
          connections: body?.connections ?? null,
        })

    if (!entry) {
      throw new Error("Failed to increment game list entry")
    }

    await MediaStatsServ.recalculateMediaStats("GAME", gameId)

    emitListActivity({
      userId,
      mediaType: "GAME",
      mediaId: gameId,
      existing,
      incoming: { progress: newProgress, status: newStatus },
      media: game,
    })

    enqueueListConnectionSync({
      userId,
      mediaType: "GAME",
      mediaId: gameId,
      mediaTitle: game.titlePrimary || game.titleSecondary || "Game",
      entry: {
        status: entry.status,
        progress: entry.progress,
        score: existing?.score ?? null,
        notes: existing?.notes,
        rewatched: existing?.replayed ?? 0,
        startedAt: entry.startedAt,
        completedAt: entry.completedAt,
      },
      connections: body?.connections ?? entry.connections,
    })

    return {
      success: true,
      message: `Playtime progress incremented to ${entry.progress} hours`,
      entry: formatEntry(entry),
    }
  }

  public static async getGameStats(
    userId: string,
    query?: ListQuery,
    isOwner: boolean = true
  ) {
    let q = prisma.orm.public.GameList.where({ userId })
    if (!isOwner) {
      q = q.where({ private: false })
    }
    const items = await q
      .select("status", "progress", "score", "replayed")
      .all()
    const data = await mediaStatsService.getGameStats(userId, isOwner, {
      year: query?.year ? Number(query.year) : undefined,
      quarter: query?.quarter ? Number(query.quarter) : undefined,
      month: query?.month ? Number(query.month) : undefined,
    })
    return {
      success: true,
      data,
      stats: computeStats(items, "progress"),
    }
  }

  public static async getGameFilters(userId: string) {
    const rawItems = await prisma.orm.public.GameList.where({ userId })
      .select("status", "priority", "private", "notes", "connections")
      .include("game", (g) =>
        g
          .select(
            "status",
            "releaseDateYear",
            "isAdult",
            "developers",
            "publishers"
          )
          .include("genres", (ge) =>
            ge.include("genre", (gn) => gn.select("name"))
          )
      )
      .all()
    const items = rawItems.map((item) => ({
      status: item.status,
      priority: item.priority,
      private: item.private,
      notes: item.notes,
      connections: item.connections,
      game: item.game
        ? {
            ...item.game,
            genres: (item.game.genres || [])
              .filter((g) => Boolean(g.genre))
              .map((g) => ({ name: g.genre!.name })),
          }
        : null,
    }))
    return {
      success: true,
      ...computeFilters(items, "game", "releaseDateYear"),
    }
  }

  // ===========================================================================
  // 6. Book Lists
  // ===========================================================================

  private static buildBookListQueries(
    userId: string,
    query: ListQuery | undefined,
    ctx: {
      order: "asc" | "desc"
      qPattern: string | null
      formats: string[]
      mediaStatuses: string[]
      genres: string[]
      years: number[]
    }
  ) {
    const { order, qPattern, formats, mediaStatuses, genres, years } = ctx
    let q = prisma.orm.public.BookList.where({ userId })
    if (query?.status) {
      q = q.where({ status: query.status.trim().toUpperCase() as ListStatus })
    }
    if (qPattern) {
      q = q.where((bl) =>
        bl.book.some((b) =>
          or(b.titlePrimary.ilike(qPattern), b.titleSecondary.ilike(qPattern))
        )
      )
    }
    if (formats.length > 0) {
      const bookFormats = (query?.format || query?.mediaFormat || "")
        .split(",")
        .map((f) => f.trim())
        .filter(Boolean)
      q = q.where((bl) =>
        bl.book.some((b) =>
          b.format.in(bookFormats as Parameters<typeof b.format.in>[0])
        )
      )
    }
    if (mediaStatuses.length > 0) {
      q = q.where((bl) =>
        bl.book.some((b) =>
          b.status.in(mediaStatuses as Parameters<typeof b.status.in>[0])
        )
      )
    }
    if (genres.length > 0) {
      q = q.where((bl) =>
        bl.book.some((b) =>
          b.genres.some((ge) => ge.genre.some((gn) => gn.name.in(genres)))
        )
      )
    }
    if (years.length > 0) {
      q = q.where((bl) => bl.book.some((b) => b.releaseDateYear.in(years)))
    }

    let itemsQ = q
    if (query?.sortBy === "title") {
      itemsQ = itemsQ.orderBy((bl) =>
        order === "asc"
          ? bl.book.titlePrimary.asc()
          : bl.book.titlePrimary.desc()
      )
    } else if (query?.sortBy === "score") {
      itemsQ = itemsQ.orderBy((bl) =>
        order === "asc" ? bl.score.asc() : bl.score.desc()
      )
    } else if (query?.sortBy === "progress") {
      itemsQ = itemsQ.orderBy((bl) =>
        order === "asc" ? bl.progressChapters.asc() : bl.progressChapters.desc()
      )
    } else if (query?.sortBy === "createdAt") {
      itemsQ = itemsQ.orderBy((bl) =>
        order === "asc" ? bl.createdAt.asc() : bl.createdAt.desc()
      )
    } else {
      itemsQ = itemsQ.orderBy((bl) =>
        order === "asc" ? bl.updatedAt.asc() : bl.updatedAt.desc()
      )
    }

    return { q, itemsQ }
  }

  public static async getBookList(userId: string, query?: ListQuery) {
    const {
      page,
      limit,
      skip,
      order,
      qPattern,
      formats,
      mediaStatuses,
      genres,
      years,
    } = parseListQueryContext(query)

    const { q, itemsQ } = this.buildBookListQueries(userId, query, {
      order,
      qPattern,
      formats,
      mediaStatuses,
      genres,
      years,
    })
    const [total, entries] = await Promise.all([
      countOf(q),
      itemsQ
        .offset(skip)
        .limit(limit)
        .include("book", (b) =>
          b
            .select(
              "id",
              "titlePrimary",
              "titleSecondary",
              "subtitle",
              "coverImage",
              "bannerImage",
              "format",
              "status",
              "pageCount",
              "chapterCount",
              "volumeCount",
              "authors",
              "averageScore",
              "releaseDateYear"
            )
            .include("genres", (ge) =>
              ge.include("genre", (gn) => gn.select("id", "name"))
            )
        )
        .all(),
    ])

    return {
      success: true,
      items: formatListItemsWithGenres(entries, "book"),
      pagination: buildListPagination(page, limit, total),
    }
  }

  public static async getBookEntry(userId: string, bookId: number) {
    const entry = await prisma.orm.public.BookList.where({ userId, bookId })
      .include("book", (b) =>
        b
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "subtitle",
            "coverImage",
            "bannerImage",
            "format",
            "status",
            "pageCount",
            "chapterCount",
            "volumeCount",
            "authors",
            "averageScore",
            "releaseDateYear"
          )
          .include("genres", (ge) =>
            ge.include("genre", (gn) => gn.select("id", "name"))
          )
      )
      .first()

    if (!entry) {
      return {
        success: true,
        inList: false,
        entry: null,
      }
    }

    const { book, ...entryData } = entry
    const formattedMedia = book
      ? {
          ...book,
          genres: (book.genres || [])
            .filter((g) => Boolean(g.genre))
            .map((g) => ({ id: g.genre!.id, name: g.genre!.name })),
        }
      : null
    return {
      success: true,
      inList: true,
      entry: formatEntry(entryData),
      media: formattedMedia,
    }
  }

  private static clampBookProgress(
    body: {
      progressPages?: number
      progressChapters?: number
      progress?: number
      progressVolumes?: number
    },
    book: {
      pageCount: number | null
      chapterCount: number | null
      volumeCount: number | null
    }
  ) {
    let progressPages =
      body.progressPages !== undefined ? Number(body.progressPages) : undefined
    if (progressPages !== undefined && book.pageCount && book.pageCount > 0) {
      progressPages = Math.min(progressPages, book.pageCount)
    }

    const progressChapters =
      body.progressChapters !== undefined
        ? Number(body.progressChapters)
        : undefined
    const progressVolumes =
      body.progressVolumes !== undefined
        ? Number(body.progressVolumes)
        : undefined
    return { progressPages, progressChapters, progressVolumes }
  }

  private static async loadBookEntryContext(
    userId: string,
    bookId: number,
    requestedStatus?: string
  ) {
    const book = await prisma.orm.public.Book.where({ id: bookId })
      .select(
        "id",
        "pageCount",
        "chapterCount",
        "volumeCount",
        "status",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage"
      )
      .first()
    if (!book) {
      throw new NotFound(`Book with ID ${bookId} does not exist`)
    }

    assertNotCompletingReleasing(book.status, requestedStatus)

    const existing = await prisma.orm.public.BookList.where({
      userId,
      bookId,
    }).first()

    return { book, existing }
  }

  public static async upsertBookEntry(
    userId: string,
    bookId: number,
    body: UpsertListEntryBody
  ) {
    const { book, existing } = await this.loadBookEntryContext(
      userId,
      bookId,
      body?.status
    )
    const { progressPages, progressChapters, progressVolumes } =
      this.clampBookProgress(body, book)
    const { startedAt, completedAt } = parseEntryDates(body)

    const updateData = {
      ...(body.status ? { status: body.status } : {}),
      ...(body.priority ? { priority: body.priority } : {}),
      ...(progressPages !== undefined ? { progressPages } : {}),
      ...(progressChapters !== undefined ? { progressChapters } : {}),
      ...(progressVolumes !== undefined ? { progressVolumes } : {}),
      ...(body.score !== undefined ? { score: body.score } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
      ...(body.reread !== undefined ? { reread: Number(body.reread) } : {}),
      ...(body.private !== undefined ? { private: Boolean(body.private) } : {}),
      ...(startedAt !== undefined ? { startedAt } : {}),
      ...(completedAt !== undefined ? { completedAt } : {}),
      ...(body.rereadHistory !== undefined
        ? { rereadHistory: body.rereadHistory }
        : {}),
      ...(body.connections !== undefined
        ? { connections: body.connections }
        : {}),
    }

    const entry = existing
      ? await prisma.orm.public.BookList.where({ id: existing.id }).update(
          updateData
        )
      : await prisma.orm.public.BookList.create({
          userId,
          bookId,
          status: body.status ?? "PLANNED",
          priority: body.priority ?? "LOW",
          progressPages: progressPages ?? 0,
          progressChapters: progressChapters ?? 0,
          progressVolumes: progressVolumes ?? 0,
          score: body.score ?? null,
          notes: body.notes,
          reread: body.reread ?? 0,
          private: body.private ?? false,
          startedAt: startedAt ?? null,
          completedAt: completedAt ?? null,
          rereadHistory: body.rereadHistory ?? null,
          connections: body.connections ?? null,
        })

    if (!entry) {
      throw new Error("Failed to update book list entry")
    }

    await finalizeListMutation({
      userId,
      mediaType: "BOOK",
      mediaId: bookId,
      mediaTitle: book.titlePrimary || book.titleSecondary || "Book",
      existing,
      incoming: body as ListActivitySnapshot,
      media: book,
      entry: {
        status: entry.status,
        progress:
          entry.progressChapters ||
          entry.progressPages ||
          entry.progressVolumes ||
          0,
        score: entry.score,
        notes: entry.notes,
        rewatched: entry.reread,
        startedAt: entry.startedAt,
        completedAt: entry.completedAt,
      },
      connections: body?.connections ?? entry.connections,
    })

    return {
      success: true,
      message: "Book list entry updated successfully",
      entry: formatEntry(entry),
    }
  }

  public static async deleteBookEntry(userId: string, bookId: number) {
    const existing = await prisma.orm.public.BookList.where({
      userId,
      bookId,
    }).first()
    if (!existing) {
      throw new NotFound(`Book with ID ${bookId} is not in user list`)
    }

    const book = await prisma.orm.public.Book.where({ id: bookId })
      .select(
        "id",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage",
        "format"
      )
      .first()

    await prisma.orm.public.BookList.where({ id: existing.id }).delete()

    await MediaStatsServ.recalculateMediaStats("BOOK", bookId)

    emitListActivity({
      userId,
      mediaType: "BOOK",
      mediaId: bookId,
      existing,
      media: book,
      isDeleted: true,
    })

    return {
      success: true,
      message: "Book removed from list successfully",
    }
  }

  private static async loadIncrementBookContext(
    userId: string,
    bookId: number,
    requestedStatus?: string
  ) {
    const book = await prisma.orm.public.Book.where({ id: bookId })
      .select(
        "id",
        "pageCount",
        "chapterCount",
        "volumeCount",
        "status",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage",
        "format"
      )
      .first()
    if (!book) throw new NotFound(`Book with ID ${bookId} does not exist`)
    assertNotCompletingReleasing(book.status, requestedStatus)

    const existing = await prisma.orm.public.BookList.where({
      userId,
      bookId,
    }).first()
    return { book, existing }
  }

  private static resolveIncrementedBookProgress(p: {
    type: "page" | "chapter" | "volume"
    count: number
    book: Awaited<
      ReturnType<typeof BorealisListsServ.loadIncrementBookContext>
    >["book"]
    existing: Awaited<
      ReturnType<typeof BorealisListsServ.loadIncrementBookContext>
    >["existing"]
  }) {
    const { type, count, book, existing } = p
    let progressPages = existing?.progressPages ?? 0
    let progressChapters = existing?.progressChapters ?? 0
    let progressVolumes = existing?.progressVolumes ?? 0
    let newStatus: ListStatus
    let completedAt: Date | null

    if (type === "chapter") {
      const next = advanceProgressState(
        progressChapters,
        count,
        book.chapterCount,
        book.status,
        existing?.completedAt
      )
      progressChapters = next.progress
      newStatus = next.status
      completedAt = next.completedAt
    } else if (type === "volume") {
      const next = advanceProgressState(
        progressVolumes,
        count,
        book.volumeCount,
        book.status,
        existing?.completedAt
      )
      progressVolumes = next.progress
      newStatus = next.status
      completedAt = next.completedAt
    } else {
      const next = advanceProgressState(
        progressPages,
        count,
        book.pageCount,
        book.status,
        existing?.completedAt
      )
      progressPages = next.progress
      newStatus = next.status
      completedAt = next.completedAt
    }
    return {
      progressPages,
      progressChapters,
      progressVolumes,
      newStatus,
      completedAt,
    }
  }

  public static async incrementBook(
    userId: string,
    bookId: number,
    body?: {
      count?: number
      type?: "page" | "chapter" | "volume"
      status?: string
      connections?: JsonFieldInput
    } | null
  ) {
    const { book, existing } = await this.loadIncrementBookContext(
      userId,
      bookId,
      body?.status
    )
    const count = Math.max(1, body?.count ?? 1)
    const type = body?.type ?? "chapter"
    const {
      progressPages,
      progressChapters,
      progressVolumes,
      newStatus,
      completedAt,
    } = this.resolveIncrementedBookProgress({ type, count, book, existing })

    const entry = existing
      ? await prisma.orm.public.BookList.where({ id: existing.id }).update({
          status: newStatus,
          progressPages,
          progressChapters,
          progressVolumes,
          completedAt,
          ...(existing?.status === "PLANNED" || !existing?.startedAt
            ? { startedAt: existing?.startedAt ?? new Date() }
            : {}),
          ...(body?.connections !== undefined
            ? { connections: body.connections }
            : {}),
        })
      : await prisma.orm.public.BookList.create({
          userId,
          bookId,
          status: newStatus,
          progressPages,
          progressChapters,
          progressVolumes,
          startedAt: new Date(),
          completedAt,
          connections: body?.connections ?? null,
        })
    if (!entry) throw new Error("Failed to increment book list entry")

    await MediaStatsServ.recalculateMediaStats("BOOK", bookId)
    emitListActivity({
      userId,
      mediaType: "BOOK",
      mediaId: bookId,
      existing,
      incoming: {
        progressPages,
        progressChapters,
        progressVolumes,
        status: newStatus,
      },
      media: book,
    })
    enqueueListConnectionSync({
      userId,
      mediaType: "BOOK",
      mediaId: bookId,
      mediaTitle: book.titlePrimary || book.titleSecondary || "Book",
      entry: {
        status: entry.status,
        progressChapters: entry.progressChapters,
        progressPages: entry.progressPages,
        progressVolumes: entry.progressVolumes,
        score: existing?.score ?? null,
        notes: existing?.notes,
        rewatched: existing?.reread ?? 0,
        startedAt: entry.startedAt,
        completedAt: entry.completedAt,
      },
      connections:
        body?.connections ?? entry.connections ?? existing?.connections,
    })

    return {
      success: true,
      message: "Book progress incremented",
      entry: formatEntry(entry),
    }
  }

  public static async getBookStats(
    userId: string,
    query?: ListQuery,
    isOwner: boolean = true
  ) {
    let q = prisma.orm.public.BookList.where({ userId })
    if (!isOwner) {
      q = q.where({ private: false })
    }
    const items = await q
      .select(
        "status",
        "progressPages",
        "progressChapters",
        "progressVolumes",
        "score",
        "reread"
      )
      .all()
    const data = await mediaStatsService.getBookStats(userId, isOwner, {
      year: query?.year ? Number(query.year) : undefined,
      quarter: query?.quarter ? Number(query.quarter) : undefined,
      month: query?.month ? Number(query.month) : undefined,
    })
    return {
      success: true,
      data,
      stats: computeStats(items, "progressChapters"),
    }
  }

  public static async getBookFilters(userId: string) {
    const rawItems = await prisma.orm.public.BookList.where({ userId })
      .select("status", "priority", "private", "notes", "connections")
      .include("book", (b) =>
        b
          .select(
            "format",
            "status",
            "releaseDateYear",
            "countryOfOrigin",
            "isAdult",
            "publishers"
          )
          .include("genres", (ge) =>
            ge.include("genre", (gn) => gn.select("name"))
          )
      )
      .all()
    const items = rawItems.map((item) => ({
      status: item.status,
      priority: item.priority,
      private: item.private,
      notes: item.notes,
      connections: item.connections,
      book: item.book
        ? {
            ...item.book,
            genres: (item.book.genres || [])
              .filter((g) => Boolean(g.genre))
              .map((g) => ({ name: g.genre!.name })),
          }
        : null,
    }))
    return {
      success: true,
      ...computeFilters(items, "book", "releaseDateYear"),
    }
  }

  // ===========================================================================
  // 7. Music Lists
  // ===========================================================================

  private static buildMusicListQueries(
    userId: string,
    query: ListQuery | undefined,
    ctx: {
      order: "asc" | "desc"
      qPattern: string | null
      formats: string[]
      mediaStatuses: string[]
      genres: string[]
      years: number[]
    }
  ) {
    const { order, qPattern, formats, mediaStatuses, genres, years } = ctx
    let q = prisma.orm.public.MusicList.where({ userId })
    if (query?.status) {
      q = q.where({ status: query.status.trim().toUpperCase() as ListStatus })
    }
    if (qPattern) {
      q = q.where((ml) =>
        ml.music.some((m) =>
          or(
            m.titlePrimary.ilike(qPattern),
            m.titleSecondary.ilike(qPattern),
            m.artistName.ilike(qPattern)
          )
        )
      )
    }
    if (formats.length > 0) {
      q = q.where((ml) =>
        ml.music.some((m) =>
          m.type.in(formats as Parameters<typeof m.type.in>[0])
        )
      )
    }
    if (mediaStatuses.length > 0) {
      q = q.where((ml) =>
        ml.music.some((m) =>
          m.status.in(mediaStatuses as Parameters<typeof m.status.in>[0])
        )
      )
    }
    if (genres.length > 0) {
      q = q.where((ml) =>
        ml.music.some((m) =>
          m.genres.some((ge) => ge.genre.some((gn) => gn.name.in(genres)))
        )
      )
    }
    if (years.length > 0) {
      q = q.where((ml) => ml.music.some((m) => m.releaseDateYear.in(years)))
    }

    let itemsQ = q
    if (query?.sortBy === "title") {
      itemsQ = itemsQ.orderBy((ml) =>
        order === "asc"
          ? ml.music.titlePrimary.asc()
          : ml.music.titlePrimary.desc()
      )
    } else if (query?.sortBy === "score") {
      itemsQ = itemsQ.orderBy((ml) =>
        order === "asc" ? ml.score.asc() : ml.score.desc()
      )
    } else if (query?.sortBy === "progress" || query?.sortBy === "playCount") {
      itemsQ = itemsQ.orderBy((ml) =>
        order === "asc" ? ml.playCount.asc() : ml.playCount.desc()
      )
    } else if (query?.sortBy === "createdAt") {
      itemsQ = itemsQ.orderBy((ml) =>
        order === "asc" ? ml.createdAt.asc() : ml.createdAt.desc()
      )
    } else {
      itemsQ = itemsQ.orderBy((ml) =>
        order === "asc" ? ml.updatedAt.asc() : ml.updatedAt.desc()
      )
    }

    return { q, itemsQ }
  }

  public static async getMusicList(userId: string, query?: ListQuery) {
    const {
      page,
      limit,
      skip,
      order,
      qPattern,
      formats,
      mediaStatuses,
      genres,
      years,
    } = parseListQueryContext(query)

    const { q, itemsQ } = this.buildMusicListQueries(userId, query, {
      order,
      qPattern,
      formats,
      mediaStatuses,
      genres,
      years,
    })
    const [total, entries] = await Promise.all([
      countOf(q),
      itemsQ
        .offset(skip)
        .limit(limit)
        .include("music", (m) =>
          m
            .select(
              "id",
              "type",
              "titlePrimary",
              "titleSecondary",
              "titleNative",
              "coverImage",
              "duration",
              "artistName",
              "recordType",
              "status",
              "releaseDateYear"
            )
            .include("genres", (ge) =>
              ge.include("genre", (gn) => gn.select("id", "name"))
            )
        )
        .all(),
    ])

    return {
      success: true,
      items: formatListItemsWithGenres(entries, "music"),
      pagination: buildListPagination(page, limit, total),
    }
  }

  public static async getMusicEntry(userId: string, musicId: number) {
    const entry = await prisma.orm.public.MusicList.where({ userId, musicId })
      .include("music", (m) =>
        m
          .select(
            "id",
            "type",
            "titlePrimary",
            "titleSecondary",
            "titleNative",
            "coverImage",
            "duration",
            "artistName",
            "recordType",
            "status",
            "releaseDateYear"
          )
          .include("genres", (ge) =>
            ge.include("genre", (gn) => gn.select("id", "name"))
          )
      )
      .first()

    if (!entry) {
      return {
        success: true,
        inList: false,
        entry: null,
      }
    }

    const { music, ...entryData } = entry
    const formattedMedia = music
      ? {
          ...music,
          genres: (music.genres || [])
            .filter((g) => Boolean(g.genre))
            .map((g) => ({ id: g.genre!.id, name: g.genre!.name })),
        }
      : null
    return {
      success: true,
      inList: true,
      entry: formatEntry(entryData),
      media: formattedMedia,
    }
  }

  public static async upsertMusicEntry(
    userId: string,
    musicId: number,
    body: UpsertListEntryBody
  ) {
    const music = await prisma.orm.public.Music.where({ id: musicId })
      .select(
        "id",
        "titlePrimary",
        "titleSecondary",
        "titleNative",
        "coverImage",
        "type"
      )
      .first()
    if (!music) {
      throw new NotFound(`Music with ID ${musicId} does not exist`)
    }

    const existing = await prisma.orm.public.MusicList.where({
      userId,
      musicId,
    }).first()

    const { startedAt, completedAt } = parseEntryDates(body)

    const updateData = {
      ...(body.status ? { status: body.status } : {}),
      ...(body.priority ? { priority: body.priority } : {}),
      ...(body.score !== undefined ? { score: body.score } : {}),
      ...(body.playCount !== undefined
        ? { playCount: Number(body.playCount) }
        : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
      ...(body.private !== undefined ? { private: Boolean(body.private) } : {}),
      ...(startedAt !== undefined ? { startedAt } : {}),
      ...(completedAt !== undefined ? { completedAt } : {}),
      ...(body.connections !== undefined
        ? { connections: body.connections }
        : {}),
    }

    const entry = existing
      ? await prisma.orm.public.MusicList.where({ id: existing.id }).update(
          updateData
        )
      : await prisma.orm.public.MusicList.create({
          userId,
          musicId,
          status: body.status ?? "PLANNED",
          priority: body.priority ?? "LOW",
          score: body.score ?? null,
          playCount: body.playCount !== undefined ? Number(body.playCount) : 0,
          notes: body.notes,
          private: body.private ?? false,
          startedAt: startedAt ?? null,
          completedAt: completedAt ?? null,
          connections: body.connections ?? null,
        })

    if (!entry) {
      throw new Error("Failed to update music list entry")
    }

    await MediaStatsServ.recalculateMediaStats("MUSIC", musicId)

    emitListActivity({
      userId,
      mediaType: "MUSIC",
      mediaId: musicId,
      existing: existing ? { ...existing, progress: existing.playCount } : null,
      incoming: {
        ...body,
        progress:
          body.playCount !== undefined ? Number(body.playCount) : undefined,
      },
      media: {
        titlePrimary: music.titlePrimary,
        titleSecondary: music.titleSecondary,
        titleNative: music.titleNative,
        coverImage: music.coverImage,
        format: music.type,
      },
    })

    enqueueListConnectionSync({
      userId,
      mediaType: "MUSIC",
      mediaId: musicId,
      mediaTitle: music.titlePrimary || music.titleSecondary || "Music",
      entry: {
        status: entry.status,
        progress: entry.playCount,
        score: entry.score,
        notes: entry.notes,
        startedAt: entry.startedAt,
        completedAt: entry.completedAt,
      },
      connections: body?.connections ?? entry.connections,
    })

    return {
      success: true,
      message: "Music list entry updated successfully",
      entry: formatEntry(entry),
    }
  }

  public static async deleteMusicEntry(userId: string, musicId: number) {
    const existing = await prisma.orm.public.MusicList.where({
      userId,
      musicId,
    }).first()
    if (!existing) {
      throw new NotFound(`Music with ID ${musicId} is not in user list`)
    }

    const music = await prisma.orm.public.Music.where({ id: musicId })
      .select(
        "id",
        "titlePrimary",
        "titleSecondary",
        "titleNative",
        "coverImage",
        "type"
      )
      .first()

    await prisma.orm.public.MusicList.where({ id: existing.id }).delete()

    await MediaStatsServ.recalculateMediaStats("MUSIC", musicId)

    emitListActivity({
      userId,
      mediaType: "MUSIC",
      mediaId: musicId,
      existing: { ...existing, progress: existing.playCount },
      media: {
        titlePrimary: music?.titlePrimary,
        titleSecondary: music?.titleSecondary,
        titleNative: music?.titleNative,
        coverImage: music?.coverImage,
        format: music?.type,
      },
      isDeleted: true,
    })

    return {
      success: true,
      message: "Music removed from list successfully",
    }
  }

  public static async incrementMusic(
    userId: string,
    musicId: number,
    body?: { count?: number; connections?: JsonFieldInput } | null
  ) {
    const music = await prisma.orm.public.Music.where({ id: musicId })
      .select(
        "id",
        "titlePrimary",
        "titleSecondary",
        "titleNative",
        "coverImage",
        "type"
      )
      .first()
    if (!music) {
      throw new NotFound(`Music with ID ${musicId} does not exist`)
    }

    const existing = await prisma.orm.public.MusicList.where({
      userId,
      musicId,
    }).first()

    const count = Math.max(1, body?.count ?? 1)
    const newPlayCount = (existing?.playCount ?? 0) + count
    let newStatus = existing?.status ?? "IN_PROGRESS"
    if (newStatus !== "IN_PROGRESS") {
      newStatus = "IN_PROGRESS"
    }

    const entry = existing
      ? await prisma.orm.public.MusicList.where({ id: existing.id }).update({
          status: newStatus as ListStatus,
          playCount: newPlayCount,
          ...(existing?.status === "PLANNED" || !existing?.startedAt
            ? { startedAt: existing?.startedAt ?? new Date() }
            : {}),
          ...(body?.connections !== undefined
            ? { connections: body?.connections }
            : {}),
        })
      : await prisma.orm.public.MusicList.create({
          userId,
          musicId,
          status: newStatus as ListStatus,
          playCount: newPlayCount,
          startedAt: new Date(),
          connections: body?.connections ?? null,
        })

    if (!entry) {
      throw new Error("Failed to increment music list entry")
    }

    await MediaStatsServ.recalculateMediaStats("MUSIC", musicId)

    emitListActivity({
      userId,
      mediaType: "MUSIC",
      mediaId: musicId,
      existing: existing ? { ...existing, progress: existing.playCount } : null,
      incoming: {
        status: entry.status,
        progress: entry.playCount,
      },
      media: {
        titlePrimary: music.titlePrimary,
        titleSecondary: music.titleSecondary,
        titleNative: music.titleNative,
        coverImage: music.coverImage,
        format: music.type,
      },
    })

    enqueueListConnectionSync({
      userId,
      mediaType: "MUSIC",
      mediaId: musicId,
      mediaTitle: music.titlePrimary || music.titleSecondary || "Music",
      entry: {
        status: entry.status,
        progress: entry.playCount,
        score: existing?.score ?? null,
        notes: existing?.notes,
        startedAt: entry.startedAt,
        completedAt: entry.completedAt,
      },
      connections: body?.connections ?? entry.connections,
    })

    return {
      success: true,
      message: `Listen count incremented to ${entry.playCount}`,
      entry: formatEntry(entry),
    }
  }

  public static async getMusicStats(
    userId: string,
    query?: ListQuery,
    isOwner: boolean = true
  ) {
    let q = prisma.orm.public.MusicList.where({ userId })
    if (!isOwner) {
      q = q.where({ private: false })
    }
    const items = await q.select("status", "playCount", "score").all()
    const data = await mediaStatsService.getMusicStats(userId, isOwner, {
      year: query?.year ? Number(query.year) : undefined,
      quarter: query?.quarter ? Number(query.quarter) : undefined,
      month: query?.month ? Number(query.month) : undefined,
    })
    return {
      success: true,
      data,
      stats: computeStats(items, "playCount"),
    }
  }

  public static async getMusicFilters(userId: string) {
    const rawItems = await prisma.orm.public.MusicList.where({ userId })
      .select("status", "priority", "private", "notes", "connections")
      .include("music", (m) =>
        m
          .select("type", "releaseDateYear", "label", "explicitLyrics")
          .include("genres", (ge) =>
            ge.include("genre", (gn) => gn.select("name"))
          )
      )
      .all()
    const items = rawItems.map((item) => ({
      status: item.status,
      priority: item.priority,
      private: item.private,
      notes: item.notes,
      connections: item.connections,
      music: item.music
        ? {
            ...item.music,
            isAdult: item.music.explicitLyrics,
            companies: item.music.label ? [item.music.label] : [],
            genres: (item.music.genres || [])
              .filter((g) => Boolean(g.genre))
              .map((g) => ({ name: g.genre!.name })),
          }
        : null,
    }))
    return {
      success: true,
      ...computeFilters(items, "music", "releaseDateYear"),
    }
  }

  // ===========================================================================
  // 8. Other Lists
  // ===========================================================================

  private static formatOtherListItems(
    entries: Array<{
      other?: { incrementFieldKey?: string | null } | null
      progressValues?: unknown
      [key: string]: unknown
    }>
  ) {
    const items = entries.map((e) => {
      const incKey = e.other?.incrementFieldKey
      const prog =
        incKey &&
        (e.progressValues as Record<string, number> | null | undefined)?.[
          incKey
        ] !== undefined
          ? Number(
              (e.progressValues as Record<string, number> | null | undefined)?.[
                incKey
              ]
            )
          : 0
      return {
        entry: {
          ...e,
          progress: prog,
        },
        media: e.other,
      }
    })

    return items
  }

  private static buildOtherListQueries(
    userId: string,
    query: ListQuery | undefined,
    ctx: {
      order: "asc" | "desc"
      qPattern: string | null
      formats: string[]
      mediaStatuses: string[]
      genres: string[]
      years: number[]
    }
  ) {
    const { qPattern, formats, years } = ctx
    let q = prisma.orm.public.OtherList.where({ userId })
    if (query?.status && query.status !== "ALL") {
      q = q.where({ status: query.status as ListStatus })
    }
    if (qPattern) {
      q = q.where((ol) => ol.other.some((o) => o.titlePrimary.ilike(qPattern)))
    }
    if (formats.length > 0) {
      const otherFormats = formats.map((f) => f.toLowerCase())
      q = q.where((ol) =>
        ol.other.some((o) =>
          o.format.in(otherFormats as Parameters<typeof o.format.in>[0])
        )
      )
    }
    if (years.length > 0) {
      q = q.where((ol) =>
        ol.other.some((o) =>
          or(
            ...years.map((y) =>
              and(
                o.startDate.gte(new Date(y, 0, 1)),
                o.startDate.lte(
                  new Date(
                    y,
                    BOREALIS_LIST_STATS.DECEMBER_INDEX,
                    BOREALIS_LIST_STATS.END_OF_MONTH_DAY,
                    BOREALIS_END_OF_DAY.HOUR,
                    BOREALIS_END_OF_DAY.MINUTE,
                    BOREALIS_END_OF_DAY.SECOND,
                    BOREALIS_END_OF_DAY.MS
                  )
                )
              )
            )
          )
        )
      )
    }

    let itemsQ = q
    const sortField = query?.sortBy ?? "updatedAt"
    const sortOrder = query?.order ?? "desc"
    if (sortField === "score") {
      itemsQ = itemsQ.orderBy((ol) =>
        sortOrder === "asc" ? ol.score.asc() : ol.score.desc()
      )
    } else if (sortField === "createdAt") {
      itemsQ = itemsQ.orderBy((ol) =>
        sortOrder === "asc" ? ol.createdAt.asc() : ol.createdAt.desc()
      )
    } else if (sortField === "title") {
      itemsQ = itemsQ.orderBy((ol) =>
        sortOrder === "asc"
          ? ol.other.titlePrimary.asc()
          : ol.other.titlePrimary.desc()
      )
    } else {
      itemsQ = itemsQ.orderBy((ol) =>
        sortOrder === "asc" ? ol.updatedAt.asc() : ol.updatedAt.desc()
      )
    }

    return { q, itemsQ }
  }

  public static async getOtherList(userId: string, query?: ListQuery) {
    const {
      page,
      limit,
      skip,
      order,
      qPattern,
      formats,
      mediaStatuses,
      genres,
      years,
    } = parseListQueryContext(query)

    const { q, itemsQ } = this.buildOtherListQueries(userId, query, {
      order,
      qPattern,
      formats,
      mediaStatuses,
      genres,
      years,
    })
    const [total, entries] = await Promise.all([
      countOf(q),
      itemsQ
        .offset(skip)
        .limit(limit)
        .include("other", (o) =>
          o.select(
            "id",
            "creatorId",
            "titlePrimary",
            "titleSecondary",
            "titleNative",
            "coverImage",
            "bannerImage",
            "description",
            "format",
            "status",
            "isPublished",
            "isAdult",
            "startDateYear",
            "startDateMonth",
            "startDateDay",
            "progressFields",
            "incrementFieldKey",
            "averageScore",
            "favorites",
            "popularity",
            "preUpdateSnapshot",
            "createdAt",
            "updatedAt"
          )
        )
        .all(),
    ])

    return {
      success: true,
      items: this.formatOtherListItems(entries),
      pagination: buildListPagination(page, limit, total),
    }
  }

  public static async getOtherEntry(userId: string, otherId: number) {
    const existing = await prisma.orm.public.OtherList.where({
      userId,
      otherId,
    })
      .include("other", (o) =>
        o.select(
          "id",
          "creatorId",
          "titlePrimary",
          "titleSecondary",
          "coverImage",
          "bannerImage",
          "format",
          "status",
          "isPublished",
          "progressFields",
          "incrementFieldKey"
        )
      )
      .first()

    if (existing) {
      const incKey = existing.other?.incrementFieldKey
      const prog =
        incKey &&
        (
          existing.progressValues as Record<string, number> | null | undefined
        )?.[incKey] !== undefined
          ? Number(
              (
                existing.progressValues as
                  Record<string, number> | null | undefined
              )?.[incKey]
            )
          : 0
      return {
        success: true,
        inList: true,
        entry: {
          ...existing,
          progress: prog,
        },
        media: existing.other,
      }
    }

    const item = await prisma.orm.public.Other.where({ id: otherId }).first()

    return {
      success: true,
      inList: false,
      entry: null,
      media: item,
    }
  }

  private static resolveOtherEntryDatesAndProgress(
    body: UpsertListEntryBody,
    status: ListStatus,
    incKey: string,
    existing: {
      progressValues?: unknown
      startedAt?: Date | null
      completedAt?: Date | null
    } | null
  ) {
    let progressValues: Record<string, number> =
      (body?.progressValues !== undefined
        ? (body.progressValues as Record<string, number>)
        : (existing?.progressValues as
            Record<string, number> | null | undefined)) || {}

    if (body?.progress !== undefined) {
      progressValues = {
        ...progressValues,
        [incKey]: Number(body.progress),
      }
    }

    const startedAt =
      body?.startedAt !== undefined
        ? body.startedAt
          ? new Date(body.startedAt)
          : null
        : status === "IN_PROGRESS" && !existing?.startedAt
          ? new Date()
          : (existing?.startedAt ?? null)

    const completedAt =
      body?.completedAt !== undefined
        ? body.completedAt
          ? new Date(body.completedAt)
          : null
        : status === "COMPLETED" && !existing?.completedAt
          ? new Date()
          : (existing?.completedAt ?? null)

    return { progressValues, startedAt, completedAt }
  }

  private static async loadUpsertOtherEntryContext(
    userId: string,
    otherId: number,
    requestedStatus?: string
  ) {
    const item = await prisma.orm.public.Other.where({ id: otherId }).first()
    if (!item) {
      throw new NotFound(`Custom item with ID ${otherId} does not exist`)
    }

    assertNotCompletingReleasing(
      (item as { status?: string | null }).status,
      requestedStatus
    )

    const existing = await prisma.orm.public.OtherList.where({
      userId,
      otherId,
    }).first()
    return { item, existing }
  }

  private static async saveOtherListEntry(p: {
    userId: string
    otherId: number
    existing: Awaited<
      ReturnType<typeof BorealisListsServ.loadUpsertOtherEntryContext>
    >["existing"]
    body: UpsertListEntryBody
    status: ListStatus
    progressValues: Record<string, number>
    startedAt: Date | null
    completedAt: Date | null
  }) {
    const {
      userId,
      otherId,
      existing,
      body,
      status,
      progressValues,
      startedAt,
      completedAt,
    } = p
    const entry = existing
      ? await prisma.orm.public.OtherList.where({ id: existing.id }).update({
          status,
          ...(body?.priority ? { priority: body.priority } : {}),
          progressValues,
          score: body?.score !== undefined ? body.score : undefined,
          notes: body?.notes !== undefined ? body.notes : undefined,
          private:
            body?.private !== undefined ? Boolean(body.private) : undefined,
          ...(body?.rewatched !== undefined
            ? { rewatched: body.rewatched }
            : {}),
          ...(body?.rewatchHistory !== undefined
            ? { rewatchHistory: body.rewatchHistory }
            : {}),
          startedAt,
          completedAt,
        })
      : await prisma.orm.public.OtherList.create({
          userId,
          otherId,
          status,
          priority: body?.priority ?? "LOW",
          progressValues,
          score: body?.score !== undefined ? body.score : null,
          notes: body?.notes !== undefined ? body.notes : null,
          private: body?.private !== undefined ? Boolean(body.private) : false,
          rewatched: body?.rewatched ?? 0,
          rewatchHistory: body?.rewatchHistory ?? null,
          startedAt,
          completedAt,
        })

    if (!entry) {
      throw new Error("Failed to update other list entry")
    }
    return entry
  }

  public static async upsertOtherEntry(
    userId: string,
    otherId: number,
    body: UpsertListEntryBody
  ) {
    const { item, existing } = await this.loadUpsertOtherEntryContext(
      userId,
      otherId,
      body?.status
    )

    const status = body?.status ?? existing?.status ?? "PLANNED"
    const incKey = item.incrementFieldKey || "progress"

    const { progressValues, startedAt, completedAt } =
      this.resolveOtherEntryDatesAndProgress(body, status, incKey, existing)
    const entry = await this.saveOtherListEntry({
      userId,
      otherId,
      existing,
      body,
      status,
      progressValues,
      startedAt,
      completedAt,
    })

    await MediaStatsServ.recalculateMediaStats("OTHER", otherId)

    const prog =
      (entry.progressValues as Record<string, number> | null | undefined)?.[
        incKey
      ] ?? 0
    const incFieldSpec = (
      (item.progressFields as Array<{
        key?: string
        label?: string
        unit?: string
        max?: number | null
      }>) || []
    ).find((f) => f.key === incKey)

    emitListActivity({
      userId,
      mediaType: "OTHER",
      mediaId: otherId,
      existing: existing
        ? {
            ...existing,
            progress:
              (
                existing.progressValues as
                  Record<string, number> | null | undefined
              )?.[incKey] ?? 0,
          }
        : null,
      incoming: {
        status,
        progress: prog,
        score: body?.score !== undefined ? body.score : undefined,
        private:
          body?.private !== undefined ? Boolean(body.private) : undefined,
      },
      media: {
        titlePrimary: item.titlePrimary,
        titleSecondary: item.titleSecondary,
        coverImage: item.coverImage,
        bannerImage: item.bannerImage,
        format: item.format,
        unitLabel: incFieldSpec?.label || incFieldSpec?.unit || incKey,
      },
    })

    return {
      success: true,
      message: "Other list entry updated successfully",
      entry: {
        ...entry,
        progress: Number(prog),
      },
    }
  }

  public static async deleteOtherEntry(userId: string, otherId: number) {
    const existing = await prisma.orm.public.OtherList.where({
      userId,
      otherId,
    })
      .include("other", (o) =>
        o.select(
          "id",
          "titlePrimary",
          "titleSecondary",
          "coverImage",
          "bannerImage",
          "format",
          "progressFields",
          "incrementFieldKey"
        )
      )
      .first()

    await prisma.orm.public.OtherList.where({ userId, otherId }).deleteAll()

    await MediaStatsServ.recalculateMediaStats("OTHER", otherId)

    if (existing) {
      const incKey = existing.other?.incrementFieldKey || "progress"
      emitListActivity({
        userId,
        mediaType: "OTHER",
        mediaId: otherId,
        existing: {
          ...existing,
          progress:
            (
              existing.progressValues as
                Record<string, number> | null | undefined
            )?.[incKey] ?? 0,
        },
        media: {
          titlePrimary: existing.other?.titlePrimary,
          titleSecondary: existing.other?.titleSecondary,
          coverImage: existing.other?.coverImage,
          bannerImage: existing.other?.bannerImage,
          format: existing.other?.format,
        },
        isDeleted: true,
      })
    }

    return {
      success: true,
      message: "Item removed from other list successfully",
    }
  }

  private static async loadIncrementOtherContext(
    userId: string,
    otherId: number,
    requestedStatus?: string
  ) {
    const item = await prisma.orm.public.Other.where({ id: otherId }).first()
    if (!item) {
      throw new NotFound(`Custom item with ID ${otherId} does not exist`)
    }

    assertNotCompletingReleasing(
      (item as { status?: string | null }).status,
      requestedStatus
    )

    const existing = await prisma.orm.public.OtherList.where({
      userId,
      otherId,
    }).first()
    return { item, existing }
  }

  public static async incrementOther(
    userId: string,
    otherId: number,
    body?: { count?: number; status?: string } | null
  ) {
    const { item, existing } = await this.loadIncrementOtherContext(
      userId,
      otherId,
      body?.status
    )

    const incKey =
      item.incrementFieldKey ||
      (
        item.progressFields as Array<{
          key?: string
          label?: string
          unit?: string
          max?: number | null
        }>
      )?.[0]?.key ||
      "progress"
    const fieldSpec = (
      (item.progressFields as Array<{
        key?: string
        label?: string
        unit?: string
        max?: number | null
      }>) || []
    ).find((f) => f.key === incKey)
    const maxVal = fieldSpec?.max ?? null

    const count = Math.max(1, body?.count ?? 1)
    const existingProgValues =
      (existing?.progressValues as Record<string, number> | null | undefined) ||
      {}
    const {
      progress: newVal,
      status: newStatus,
      completedAt,
    } = advanceProgressState(
      existingProgValues[incKey] ?? 0,
      count,
      maxVal,
      item.status,
      existing?.completedAt
    )
    const updatedProgValues = { ...existingProgValues, [incKey]: newVal }
    const entry = existing
      ? await prisma.orm.public.OtherList.where({ id: existing.id }).update({
          status: newStatus,
          progressValues: updatedProgValues,
          completedAt,
          ...(existing?.status === "PLANNED" || !existing?.startedAt
            ? { startedAt: existing?.startedAt ?? new Date() }
            : {}),
        })
      : await prisma.orm.public.OtherList.create({
          userId,
          otherId,
          status: newStatus,
          progressValues: updatedProgValues,
          startedAt: new Date(),
          completedAt,
        })

    if (!entry) {
      throw new Error("Failed to increment other list entry")
    }

    await MediaStatsServ.recalculateMediaStats("OTHER", otherId)

    emitListActivity({
      userId,
      mediaType: "OTHER",
      mediaId: otherId,
      existing: existing
        ? {
            ...existing,
            progress: existingProgValues[incKey] ?? 0,
          }
        : null,
      incoming: {
        status: newStatus,
        progress: newVal,
      },
      media: {
        titlePrimary: item.titlePrimary,
        titleSecondary: item.titleSecondary,
        coverImage: item.coverImage,
        bannerImage: item.bannerImage,
        format: item.format,
        unitLabel: fieldSpec?.label || fieldSpec?.unit || incKey,
      },
    })

    return {
      success: true,
      message: `Custom progress incremented by ${count}`,
      entry: {
        ...entry,
        progress: newVal,
      },
    }
  }

  public static async getOtherStats(
    userId: string,
    query?: ListQuery,
    isOwner: boolean = true
  ) {
    let q = prisma.orm.public.OtherList.where({ userId })
    if (!isOwner) {
      q = q.where({ private: false })
    }
    const items = await q
      .select("status", "progressValues", "score", "rewatched")
      .all()
    const data = await mediaStatsService.getOtherStats(userId, isOwner, {
      year: query?.year ? Number(query.year) : undefined,
      quarter: query?.quarter ? Number(query.quarter) : undefined,
      month: query?.month ? Number(query.month) : undefined,
    })
    return {
      success: true,
      data,
      stats: computeStats(items, "progressValues"),
    }
  }

  public static async getOtherFilters(userId: string) {
    const entries = await prisma.orm.public.OtherList.where({ userId })
      .select("status", "priority", "private", "notes")
      .include("other", (o) =>
        o
          .select("startDate", "startDateYear", "format", "status")
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("name"))
          )
      )
      .all()

    const statusCounts: Record<string, number> = {}
    const formatCounts: Record<string, number> = {}
    const genreCounts: Record<string, number> = {}
    const yearCounts: Record<number, number> = {}
    const priorityCounts: Record<string, number> = {
      LOW: 0,
      MEDIUM: 0,
      HIGH: 0,
      ULTRA: 0,
    }
    let publicCount = 0
    let privateCount = 0
    let withNotesCount = 0
    let withoutNotesCount = 0

    for (const item of entries) {
      if (item.status) {
        statusCounts[item.status] = (statusCounts[item.status] || 0) + 1
      }
      const prio = (item.priority || "LOW").toUpperCase()
      priorityCounts[prio] = (priorityCounts[prio] || 0) + 1

      if (item.private) privateCount++
      else publicCount++

      if (item.notes && item.notes.trim()) withNotesCount++
      else withoutNotesCount++

      if (item.other?.format) {
        const fmt = item.other.format.trim().toLowerCase()
        formatCounts[fmt] = (formatCounts[fmt] || 0) + 1
      }
      const yr =
        item.other?.startDateYear ??
        (item.other?.startDate
          ? new Date(item.other.startDate).getFullYear()
          : NaN)
      if (!isNaN(yr)) {
        yearCounts[yr] = (yearCounts[yr] || 0) + 1
      }
      for (const g of item.other?.genres || []) {
        const name = g?.genre?.name
        if (name) genreCounts[name] = (genreCounts[name] || 0) + 1
      }
    }

    return {
      success: true,
      statuses: Object.entries(statusCounts).map(([value, count]) => ({
        value,
        count,
      })),
      formats: Object.entries(formatCounts).map(([value, count]) => ({
        value,
        count,
      })),
      genres: Object.entries(genreCounts)
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count),
      years: Object.entries(yearCounts)
        .map(([value, count]) => ({
          value: Number(value),
          count,
        }))
        .sort((a, b) => b.value - a.value),
      priorities: Object.entries(priorityCounts).map(([value, count]) => ({
        value,
        count,
      })),
      connections: [],
      companies: [],
      seasons: [],
      countries: [],
      privacyCounts: { public: publicCount, private: privateCount },
      notesCounts: {
        withNotes: withNotesCount,
        withoutNotes: withoutNotesCount,
      },
      adultCounts: { sfw: entries.length, nsfw: 0 },
    }
  }

  // ===========================================================================
  // 9. Global List Operations (Export, Import, Combined Stats)
  // ===========================================================================

  private static async exportAnimeDomain(userId: string): Promise<object[]> {
    const items = await prisma.orm.public.AnimeList.where({ userId })
      .include("anime", (a) =>
        a.select(
          "anilistId",
          "malId",
          "aniDBId",
          "tvDBId",
          "bangumiId",
          "kitsuId",
          "titlePrimary"
        )
      )
      .orderBy((al) => al.updatedAt.desc())
      .all()
    return items.map((item) => ({
      externalIds: {
        anilistId: item.anime?.anilistId,
        malId: item.anime?.malId,
        aniDBId: item.anime?.aniDBId,
        tvDBId: item.anime?.tvDBId,
        bangumiId: item.anime?.bangumiId,
        kitsuId: item.anime?.kitsuId,
      },
      title: item.anime?.titlePrimary,
      status: item.status,
      progress: item.progress,
      score: item.score,
      notes: item.notes,
      rewatched: item.rewatched,
      private: item.private,
      startedAt: item.startedAt ? item.startedAt.toISOString() : null,
      completedAt: item.completedAt ? item.completedAt.toISOString() : null,
      rewatchHistory: item.rewatchHistory,
      connections: item.connections,
    }))
  }

  private static async exportMangaDomain(userId: string): Promise<object[]> {
    const items = await prisma.orm.public.MangaList.where({ userId })
      .include("manga", (m) =>
        m.select(
          "anilistId",
          "malId",
          "mangaUpdatesId",
          "bangumiId",
          "kitsuId",
          "titlePrimary"
        )
      )
      .orderBy((ml) => ml.updatedAt.desc())
      .all()
    return items.map((item) => ({
      externalIds: {
        anilistId: item.manga?.anilistId,
        malId: item.manga?.malId,
        mangaUpdatesId: item.manga?.mangaUpdatesId,
        bangumiId: item.manga?.bangumiId,
        kitsuId: item.manga?.kitsuId,
      },
      title: item.manga?.titlePrimary,
      status: item.status,
      progress: item.chaptersProgress,
      progressVolumes: item.volumesProgress,
      score: item.score,
      notes: item.notes,
      reread: item.reread,
      private: item.private,
      startedAt: item.startedAt ? item.startedAt.toISOString() : null,
      completedAt: item.completedAt ? item.completedAt.toISOString() : null,
      rereadHistory: item.rereadHistory,
      connections: item.connections,
    }))
  }

  private static async exportTvOrMovieDomain(
    userId: string,
    type: "tv" | "movie"
  ): Promise<object[]> {
    if (type === "tv") {
      const items = await prisma.orm.public.TvList.where({ userId })
        .include("tv", (t) =>
          t.select(
            "tvDBId",
            "tmdbId",
            "imdbId",
            "simklId",
            "tvmazeId",
            "titlePrimary"
          )
        )
        .orderBy((tl) => tl.updatedAt.desc())
        .all()
      return items.map((item) => ({
        externalIds: {
          tvDBId: item.tv?.tvDBId,
          tmdbId: item.tv?.tmdbId,
          imdbId: item.tv?.imdbId,
          simklId: item.tv?.simklId,
          tvmazeId: item.tv?.tvmazeId,
        },
        title: item.tv?.titlePrimary,
        status: item.status,
        progress: item.progress,
        score: item.score,
        notes: item.notes,
        rewatched: item.rewatched,
        private: item.private,
        startedAt: item.startedAt ? item.startedAt.toISOString() : null,
        completedAt: item.completedAt ? item.completedAt.toISOString() : null,
        rewatchHistory: item.rewatchHistory,
        connections: item.connections,
      }))
    }
    const items = await prisma.orm.public.MovieList.where({ userId })
      .include("movie", (m) =>
        m.select("tvDBId", "tmdbId", "imdbId", "simklId", "titlePrimary")
      )
      .orderBy((ml) => ml.updatedAt.desc())
      .all()
    return items.map((item) => ({
      externalIds: {
        tvDBId: item.movie?.tvDBId,
        tmdbId: item.movie?.tmdbId,
        imdbId: item.movie?.imdbId,
        simklId: item.movie?.simklId,
      },
      title: item.movie?.titlePrimary,
      status: item.status,
      progress: item.status === "COMPLETED" ? 1 : 0,
      score: item.score,
      notes: item.notes,
      rewatched: item.rewatched,
      private: item.private,
      startedAt: item.startedAt ? item.startedAt.toISOString() : null,
      completedAt: item.completedAt ? item.completedAt.toISOString() : null,
      rewatchHistory: item.rewatchHistory,
      connections: item.connections,
    }))
  }

  private static async fetchExportedDomain(
    userId: string,
    type: string
  ): Promise<object[]> {
    if (type === "anime") return await this.exportAnimeDomain(userId)
    if (type === "manga") return await this.exportMangaDomain(userId)
    if (type === "tv" || type === "movie")
      return await this.exportTvOrMovieDomain(userId, type)
    return []
  }

  private static async exportGameOrBookDomain(
    userId: string,
    type: "game" | "book"
  ): Promise<object[]> {
    if (type === "game") {
      const items = await prisma.orm.public.GameList.where({ userId })
        .include("game")
        .orderBy((gl) => gl.updatedAt.desc())
        .all()
      return items.map((item) => ({
        externalIds: {
          igdbId: item.game?.igdbId,
          steamAppId: item.game?.steamAppId,
          rawgId: item.game?.rawgId,
          giantbombId: item.game?.giantbombId,
          vndbId: item.game?.vndbId,
        },
        title: item.game?.titlePrimary,
        status: item.status,
        progress: item.progress,
        score: item.score,
        notes: item.notes,
        replayed: item.replayed,
        private: item.private,
        startedAt: item.startedAt ? item.startedAt.toISOString() : null,
        completedAt: item.completedAt ? item.completedAt.toISOString() : null,
        replayHistory: item.replayHistory,
        connections: item.connections,
      }))
    }
    const items = await prisma.orm.public.BookList.where({ userId })
      .include("book")
      .orderBy((bl) => bl.updatedAt.desc())
      .all()
    return items.map((item) => ({
      externalIds: {
        googleBookId: item.book?.googleBookId,
        isbn10: item.book?.isbn10,
        isbn13: item.book?.isbn13,
        openLibraryId: item.book?.openLibraryId,
      },
      title: item.book?.titlePrimary,
      status: item.status,
      progress: item.progressChapters,
      progressPages: item.progressPages,
      progressChapters: item.progressChapters,
      progressVolumes: item.progressVolumes,
      score: item.score,
      notes: item.notes,
      reread: item.reread,
      private: item.private,
      startedAt: item.startedAt ? item.startedAt.toISOString() : null,
      completedAt: item.completedAt ? item.completedAt.toISOString() : null,
      rereadHistory: item.rereadHistory,
      connections: item.connections,
    }))
  }

  private static async fetchExportedSecondaryDomain(
    userId: string,
    type: string
  ): Promise<object[]> {
    if (type === "game" || type === "book")
      return await this.exportGameOrBookDomain(userId, type)
    if (type === "music") {
      const items = await prisma.orm.public.MusicList.where({ userId })
        .include("music")
        .orderBy((ml) => ml.updatedAt.desc())
        .all()
      return items.map((item) => ({
        externalIds: {
          deezerId: item.music?.deezerId,
          isrc: item.music?.isrc,
          upc: item.music?.upc,
          deezerArtistId: item.music?.deezerArtistId,
        },
        title: item.music?.titlePrimary,
        status: item.status,
        progress: item.playCount,
        playCount: item.playCount,
        score: item.score,
        notes: item.notes,
        private: item.private,
        startedAt: item.startedAt ? item.startedAt.toISOString() : null,
        completedAt: item.completedAt ? item.completedAt.toISOString() : null,
        connections: item.connections,
      }))
    }
    if (type === "custom_lists" || type === "customlists") {
      const customLists = await prisma.orm.public.CustomList.where({ userId })
        .include("entries", (e) => e.orderBy((en) => en.order.asc()))
        .orderBy((cl) => cl.order.asc())
        .all()
      return customLists.map((list) => ({
        id: list.id,
        name: list.name,
        description: list.description,
        isPrivate: list.isPrivate,
        coverImage: list.coverImage,
        order: list.order,
        entries: list.entries.map((entry) => ({
          mediaType: entry.mediaType,
          mediaId: entry.mediaId,
          order: entry.order,
          notes: entry.customNotes ?? null,
        })),
      }))
    }
    return []
  }

  public static async exportUserLists(
    userId: string,
    query?: { format?: string; types?: string }
  ) {
    const user = await prisma.orm.public.User.where({ id: userId })
      .select("username")
      .first()
    if (!user) throw new NotFound("User not found")

    const requestedTypes = query?.types
      ? query.types
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      : [
          "anime",
          "manga",
          "tv",
          "movie",
          "game",
          "book",
          "music",
          "custom_lists",
        ]

    const lists: Record<string, object[]> = {}
    for (const type of ["anime", "manga", "tv", "movie"]) {
      if (requestedTypes.includes(type)) {
        lists[type] = await this.fetchExportedDomain(userId, type)
      }
    }
    for (const type of ["game", "book", "music"]) {
      if (requestedTypes.includes(type)) {
        lists[type] = await this.fetchExportedSecondaryDomain(userId, type)
      }
    }
    if (
      requestedTypes.includes("custom_lists") ||
      requestedTypes.includes("customlists")
    ) {
      lists.customLists = await this.fetchExportedSecondaryDomain(
        userId,
        "custom_lists"
      )
    }

    return {
      success: true,
      version: "1.0",
      exportedAt: new Date().toISOString(),
      source: "IRIS",
      username: user.username,
      lists,
    }
  }

  private static collectImportItems(
    body: ImportUserListsBody
  ): ImportListItem[] {
    const items: ImportListItem[] = Array.isArray(body?.items)
      ? [...body.items]
      : []
    if (!body?.lists || typeof body.lists !== "object") return items
    const lists = body.lists
    const pushTyped = (
      arr: ImportListItem[] | undefined,
      mediaType: string
    ) => {
      if (Array.isArray(arr))
        items.push(...arr.map((x) => ({ ...x, mediaType })))
    }
    pushTyped(lists.anime, "anime")
    pushTyped(lists.manga, "manga")
    pushTyped(lists.tv, "tv")
    pushTyped(lists.movie, "movie")
    pushTyped(lists.game, "game")
    pushTyped(lists.book, "book")
    pushTyped(lists.music, "music")
    pushTyped(lists.customLists, "custom_lists")
    return items
  }

  private static normalizeImportScore(raw: unknown): number | null {
    if (raw === undefined || raw === null) return null
    const num = Number(raw)
    if (isNaN(num)) return null
    let s = num
    if (s > MATH.SCORE_SCALE_MAX) s = s / MATH.SCORE_SCALE_MAX
    if (s < 0) s = 0
    if (s > MATH.SCORE_SCALE_MAX) s = MATH.SCORE_SCALE_MAX
    return (
      Math.round(s * BOREALIS_MATH.ONE_DECIMAL_FACTOR) /
      BOREALIS_MATH.ONE_DECIMAL_FACTOR
    )
  }

  private static async importAnimeImportItem(
    ctx: ImportItemContext
  ): Promise<void> {
    const {
      userId,
      item,
      title,
      status,
      score,
      notes,
      isPrivate,
      startedAt,
      completedAt,
    } = ctx

    const anilistId = item.externalIds?.anilistId
      ? Number(item.externalIds.anilistId)
      : null
    const malId = item.externalIds?.malId
      ? Number(item.externalIds.malId)
      : null
    const tvDBId = item.externalIds?.tvDBId
      ? Number(item.externalIds.tvDBId)
      : null
    let anime = await prisma.orm.public.Anime.where((a) => {
      const conds = [a.titlePrimary.ilike(title)]
      if (anilistId) conds.unshift(a.anilistId.eq(anilistId))
      if (malId) conds.unshift(a.malId.eq(malId))
      if (tvDBId) conds.unshift(a.tvDBId.eq(tvDBId))
      return or(...conds)
    }).first()

    if (!anime) {
      anime = await prisma.orm.public.Anime.create({
        titlePrimary: title,
        anilistId,
        malId,
        tvDBId,
        synonyms: [],
      })
    }
    if (!anime) {
      ctx.counts.skipped++
      return
    }
    const existing = await prisma.orm.public.AnimeList.where({
      userId,
      animeId: anime.id,
    }).first()
    if (existing) {
      if (ctx.skipExisting) {
        ctx.counts.skipped++
      } else {
        await prisma.orm.public.AnimeList.where({
          id: existing.id,
        }).update({
          status,
          progress: item.progress ?? existing.progress,
          score: score ?? existing.score,
          notes: notes ?? existing.notes,
          private: isPrivate,
          startedAt: startedAt ?? existing.startedAt,
          completedAt: completedAt ?? existing.completedAt,
        })
        ctx.counts.updated++
        ctx.touchedMedia.set(`anime:${anime.id}`, {
          type: "ANIME",
          id: anime.id,
        })
      }
    } else {
      await prisma.orm.public.AnimeList.create({
        userId,
        animeId: anime.id,
        status,
        progress: item.progress ?? 0,
        score,
        notes,
        private: isPrivate,
        startedAt,
        completedAt,
      })
      ctx.counts.imported++
      ctx.touchedMedia.set(`anime:${anime.id}`, {
        type: "ANIME",
        id: anime.id,
      })
    }
  }

  private static async importMangaImportItem(
    ctx: ImportItemContext
  ): Promise<void> {
    const {
      userId,
      item,
      title,
      status,
      score,
      notes,
      isPrivate,
      startedAt,
      completedAt,
    } = ctx

    const anilistId = item.externalIds?.anilistId
      ? Number(item.externalIds.anilistId)
      : null
    const malId = item.externalIds?.malId
      ? Number(item.externalIds.malId)
      : null
    const mangaUpdatesId = item.externalIds?.mangaUpdatesId
      ? String(item.externalIds.mangaUpdatesId)
      : null
    let manga = await prisma.orm.public.Manga.where((m) => {
      const conds = [m.titlePrimary.ilike(title)]
      if (anilistId) conds.unshift(m.anilistId.eq(anilistId))
      if (malId) conds.unshift(m.malId.eq(malId))
      if (mangaUpdatesId) conds.unshift(m.mangaUpdatesId.eq(mangaUpdatesId))
      return or(...conds)
    }).first()

    if (!manga) {
      manga = await prisma.orm.public.Manga.create({
        titlePrimary: title,
        anilistId,
        malId,
        mangaUpdatesId,
        synonyms: [],
      })
    }
    if (!manga) {
      ctx.counts.skipped++
      return
    }
    const existing = await prisma.orm.public.MangaList.where({
      userId,
      mangaId: manga.id,
    }).first()
    if (existing) {
      if (ctx.skipExisting) {
        ctx.counts.skipped++
      } else {
        await prisma.orm.public.MangaList.where({
          id: existing.id,
        }).update({
          status,
          chaptersProgress:
            item.progress ?? item.progressChapters ?? existing.chaptersProgress,
          volumesProgress: item.progressVolumes ?? existing.volumesProgress,
          score: score ?? existing.score,
          notes: notes ?? existing.notes,
          private: isPrivate,
        })
        ctx.counts.updated++
        ctx.touchedMedia.set(`manga:${manga.id}`, {
          type: "MANGA",
          id: manga.id,
        })
      }
    } else {
      await prisma.orm.public.MangaList.create({
        userId,
        mangaId: manga.id,
        status,
        chaptersProgress: item.progress ?? item.progressChapters ?? 0,
        volumesProgress: item.progressVolumes ?? 0,
        score,
        notes,
        private: isPrivate,
        startedAt,
        completedAt,
      })
      ctx.counts.imported++
      ctx.touchedMedia.set(`manga:${manga.id}`, {
        type: "MANGA",
        id: manga.id,
      })
    }
  }

  private static async importMovieImportItem(
    ctx: ImportItemContext
  ): Promise<void> {
    const {
      userId,
      item,
      title,
      status,
      score,
      notes,
      isPrivate,
      startedAt,
      completedAt,
    } = ctx

    const tmdbId = item.externalIds?.tmdbId
      ? Number(item.externalIds.tmdbId)
      : null
    const imdbId = item.externalIds?.imdbId
      ? String(item.externalIds.imdbId)
      : null
    let movie = await prisma.orm.public.Movie.where((m) => {
      const conds = [m.titlePrimary.ilike(title)]
      if (tmdbId) conds.unshift(m.tmdbId.eq(tmdbId))
      if (imdbId) conds.unshift(m.imdbId.eq(imdbId))
      return or(...conds)
    }).first()

    if (!movie) {
      movie = await prisma.orm.public.Movie.create({
        titlePrimary: title,
        tmdbId,
        imdbId,
        synonyms: [],
      })
    }
    if (!movie) {
      ctx.counts.skipped++
      return
    }
    const existing = await prisma.orm.public.MovieList.where({
      userId,
      movieId: movie.id,
    }).first()
    if (existing) {
      if (ctx.skipExisting) {
        ctx.counts.skipped++
      } else {
        await prisma.orm.public.MovieList.where({
          id: existing.id,
        }).update({
          status,
          score: score ?? existing.score,
          notes: notes ?? existing.notes,
        })
        ctx.counts.updated++
        ctx.touchedMedia.set(`movie:${movie.id}`, {
          type: "MOVIE",
          id: movie.id,
        })
      }
    } else {
      await prisma.orm.public.MovieList.create({
        userId,
        movieId: movie.id,
        status,
        score,
        notes,
        private: isPrivate,
        startedAt,
        completedAt,
      })
      ctx.counts.imported++
      ctx.touchedMedia.set(`movie:${movie.id}`, {
        type: "MOVIE",
        id: movie.id,
      })
    }
  }

  private static async importTvImportItem(
    ctx: ImportItemContext
  ): Promise<void> {
    const {
      userId,
      item,
      title,
      status,
      score,
      notes,
      isPrivate,
      startedAt,
      completedAt,
    } = ctx

    const tmdbId = item.externalIds?.tmdbId
      ? Number(item.externalIds.tmdbId)
      : null
    const tvDBId = item.externalIds?.tvDBId
      ? Number(item.externalIds.tvDBId)
      : null
    let tv = await prisma.orm.public.Tv.where((t) => {
      const conds = [t.titlePrimary.ilike(title)]
      if (tmdbId) conds.unshift(t.tmdbId.eq(tmdbId))
      if (tvDBId) conds.unshift(t.tvDBId.eq(tvDBId))
      return or(...conds)
    }).first()

    if (!tv) {
      tv = await prisma.orm.public.Tv.create({
        titlePrimary: title,
        tmdbId,
        tvDBId,
        broadcastDays: [],
        networks: [],
        synonyms: [],
      })
    }
    if (!tv) {
      ctx.counts.skipped++
      return
    }
    const existing = await prisma.orm.public.TvList.where({
      userId,
      tvId: tv.id,
    }).first()
    if (existing) {
      if (ctx.skipExisting) {
        ctx.counts.skipped++
      } else {
        await prisma.orm.public.TvList.where({
          id: existing.id,
        }).update({
          status,
          progress: item.progress ?? existing.progress,
          score: score ?? existing.score,
        })
        ctx.counts.updated++
        ctx.touchedMedia.set(`tv:${tv.id}`, { type: "TV", id: tv.id })
      }
    } else {
      await prisma.orm.public.TvList.create({
        userId,
        tvId: tv.id,
        status,
        progress: item.progress ?? 0,
        score,
        notes,
        private: isPrivate,
        startedAt,
        completedAt,
      })
      ctx.counts.imported++
      ctx.touchedMedia.set(`tv:${tv.id}`, { type: "TV", id: tv.id })
    }
  }

  private static async importGameImportItem(
    ctx: ImportItemContext
  ): Promise<void> {
    const {
      userId,
      item,
      title,
      status,
      score,
      notes,
      isPrivate,
      startedAt,
      completedAt,
    } = ctx

    const igdbId = item.externalIds?.igdbId
      ? Number(item.externalIds.igdbId)
      : null
    const steamAppId = item.externalIds?.steamAppId
      ? Number(item.externalIds.steamAppId)
      : null
    let game = await prisma.orm.public.Game.where((g) => {
      const conds = [g.titlePrimary.ilike(title)]
      if (igdbId) conds.unshift(g.igdbId.eq(igdbId))
      if (steamAppId) conds.unshift(g.steamAppId.eq(steamAppId))
      return or(...conds)
    }).first()

    if (!game) {
      game = await prisma.orm.public.Game.create({
        titlePrimary: title,
        igdbId,
        developers: [],
        gameModes: [],
        languages: [],
        platforms: [],
        playerPerspectives: [],
        publishers: [],
        synonyms: [],
      })
    }
    if (!game) {
      ctx.counts.skipped++
      return
    }
    const existing = await prisma.orm.public.GameList.where({
      userId,
      gameId: game.id,
    }).first()
    if (existing) {
      if (ctx.skipExisting) {
        ctx.counts.skipped++
      } else {
        await prisma.orm.public.GameList.where({
          id: existing.id,
        }).update({
          status,
          progress: item.progress ?? existing.progress,
          score: score ?? existing.score,
        })
        ctx.counts.updated++
        ctx.touchedMedia.set(`game:${game.id}`, {
          type: "GAME",
          id: game.id,
        })
      }
    } else {
      await prisma.orm.public.GameList.create({
        userId,
        gameId: game.id,
        status,
        progress: item.progress ?? 0,
        score,
        notes,
        private: isPrivate,
        startedAt,
        completedAt,
      })
      ctx.counts.imported++
      ctx.touchedMedia.set(`game:${game.id}`, { type: "GAME", id: game.id })
    }
  }

  private static async importBookImportItem(
    ctx: ImportItemContext
  ): Promise<void> {
    const {
      userId,
      item,
      title,
      status,
      score,
      notes,
      isPrivate,
      startedAt,
      completedAt,
    } = ctx

    const googleBookId = item.externalIds?.googleBookId
      ? String(item.externalIds.googleBookId)
      : null
    const isbn13 = item.externalIds?.isbn13
      ? String(item.externalIds.isbn13)
      : null
    let book = await prisma.orm.public.Book.where((b) => {
      const conds = [b.titlePrimary.ilike(title)]
      if (googleBookId) conds.unshift(b.googleBookId.eq(googleBookId))
      if (isbn13) conds.unshift(b.isbn13.eq(isbn13))
      return or(...conds)
    }).first()

    if (!book) {
      book = await prisma.orm.public.Book.create({
        titlePrimary: title,
        googleBookId,
        subjects: [],
        publishers: [],
        authors: [],
        synonyms: [],
      })
    }
    if (!book) {
      ctx.counts.skipped++
      return
    }
    const existing = await prisma.orm.public.BookList.where({
      userId,
      bookId: book.id,
    }).first()
    if (existing) {
      if (ctx.skipExisting) {
        ctx.counts.skipped++
      } else {
        await prisma.orm.public.BookList.where({
          id: existing.id,
        }).update({
          status,
          progressPages: item.progressPages ?? existing.progressPages,
          score: score ?? existing.score,
        })
        ctx.counts.updated++
        ctx.touchedMedia.set(`book:${book.id}`, {
          type: "BOOK",
          id: book.id,
        })
      }
    } else {
      await prisma.orm.public.BookList.create({
        userId,
        bookId: book.id,
        status,
        progressPages: item.progressPages ?? 0,
        score,
        notes,
        private: isPrivate,
        startedAt,
        completedAt,
      })
      ctx.counts.imported++
      ctx.touchedMedia.set(`book:${book.id}`, { type: "BOOK", id: book.id })
    }
  }

  private static async importMusicImportItem(
    ctx: ImportItemContext
  ): Promise<void> {
    const {
      userId,
      item,
      title,
      status,
      score,
      notes,
      isPrivate,
      startedAt,
      completedAt,
    } = ctx

    const deezerId = item.externalIds?.deezerId
      ? String(item.externalIds.deezerId)
      : null
    let music = await prisma.orm.public.Music.where((m) => {
      const conds = [m.titlePrimary.ilike(title)]
      if (deezerId) conds.unshift(m.deezerId.eq(deezerId))
      return or(...conds)
    }).first()

    if (!music) {
      music = await prisma.orm.public.Music.create({
        titlePrimary: title,
        artistName: item.artistName || "Unknown Artist",
        deezerId,
      })
    }
    if (!music) {
      ctx.counts.skipped++
      return
    }
    const existing = await prisma.orm.public.MusicList.where({
      userId,
      musicId: music.id,
    }).first()
    if (existing) {
      if (ctx.skipExisting) {
        ctx.counts.skipped++
      } else {
        await prisma.orm.public.MusicList.where({
          id: existing.id,
        }).update({
          status,
          playCount: item.playCount ?? existing.playCount,
          score: score ?? existing.score,
        })
        ctx.counts.updated++
        ctx.touchedMedia.set(`music:${music.id}`, {
          type: "MUSIC",
          id: music.id,
        })
      }
    } else {
      await prisma.orm.public.MusicList.create({
        userId,
        musicId: music.id,
        status,
        playCount: item.playCount ?? 0,
        score,
        notes,
        private: isPrivate,
        startedAt,
        completedAt,
      })
      ctx.counts.imported++
      ctx.touchedMedia.set(`music:${music.id}`, {
        type: "MUSIC",
        id: music.id,
      })
    }
  }

  private static async importCustomListImportItem(
    ctx: ImportItemContext
  ): Promise<void> {
    const { userId, item, title, isPrivate } = ctx

    const listName = item.customListName || item.name || title
    const cList = await prisma.orm.public.CustomList.where({
      userId,
      name: listName,
    }).first()
    if (!cList) {
      await prisma.orm.public.CustomList.create({
        userId,
        name: listName,
        description: item.description ?? null,
        isPrivate,
      })
    }
    ctx.counts.imported++
  }

  private static async dispatchImportItem(
    ctx: ImportItemContext,
    mediaType: string
  ): Promise<void> {
    switch (mediaType) {
      case "anime":
        return await this.importAnimeImportItem(ctx)
      case "manga":
        return await this.importMangaImportItem(ctx)
      case "movie":
        return await this.importMovieImportItem(ctx)
      case "tv":
        return await this.importTvImportItem(ctx)
      case "game":
        return await this.importGameImportItem(ctx)
      case "book":
        return await this.importBookImportItem(ctx)
      case "music":
        return await this.importMusicImportItem(ctx)
      case "custom_lists":
        return await this.importCustomListImportItem(ctx)
      default:
        ctx.counts.skipped++
    }
  }

  public static async importUserLists(
    userId: string,
    body: ImportUserListsBody
  ) {
    const items = this.collectImportItems(body)
    const skipExisting = Boolean(body?.skipExisting)
    const touchedMedia = new Map<string, { type: string; id: number }>()
    const counts = { imported: 0, updated: 0, skipped: 0 }

    for (const item of items) {
      const mediaType = (item.mediaType || "").toLowerCase()
      const ctx: ImportItemContext = {
        userId,
        item,
        title: item.title || "Untitled",
        status: normalizeListStatus(item.status),
        score: this.normalizeImportScore(item.score),
        notes: item.notes ?? null,
        isPrivate: Boolean(item.private),
        startedAt: item.startedAt ? new Date(item.startedAt) : null,
        completedAt: item.completedAt ? new Date(item.completedAt) : null,
        skipExisting,
        touchedMedia,
        counts,
      }
      try {
        await this.dispatchImportItem(ctx, mediaType)
      } catch (err) {
        console.warn(`Import item failed (${mediaType}):`, err)
        counts.skipped++
      }
    }

    for (const item of touchedMedia.values()) {
      try {
        await MediaStatsServ.recalculateMediaStats(item.type, item.id)
      } catch (err) {
        console.error(
          `Failed to recalculate stats for ${item.type} #${item.id}:`,
          err instanceof Error ? err.message : err
        )
      }
    }

    if (
      !body?.suppressSummaryActivity &&
      counts.imported + counts.updated > 0
    ) {
      const touchedTypes = Array.from(
        new Set(Array.from(touchedMedia.values()).map((t) => t.type))
      )
      ActivityServ.recordImportOrSyncSummaryActivity({
        userId,
        source: "BULK_IMPORT",
        importedCount: counts.imported,
        updatedCount: counts.updated,
        mediaTypes: touchedTypes,
        mediaType:
          touchedTypes.length === 1 &&
          [
            "ANIME",
            "MANGA",
            "MOVIE",
            "TV",
            "GAME",
            "BOOK",
            "MUSIC",
            "OTHER",
          ].includes(touchedTypes[0]!)
            ? (touchedTypes[0] as MediaType)
            : null,
        isPrivate: false,
      })
      EleuthiaUsersServ.evaluateBadgesNonBlocking(userId)
    }

    return {
      success: true,
      imported: counts.imported,
      updated: counts.updated,
      skipped: counts.skipped,
      queued: 0,
      total: items.length,
    }
  }

  public static async fetchRemoteExport(rawUrl: string, password?: string) {
    let targetUrl = rawUrl.trim()
    if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
      targetUrl = `https://${targetUrl}`
    }

    // Step 1: Validate external URL against private/loopback/link-local SSRF targets.
    const validatedUrl =
      await BorealisListsServ.validateRemoteImportUrl(targetUrl)

    try {
      // Step 2: Fetch remote export with timeout and redirect disabled to prevent SSRF bypasses.
      const res = await fetch(validatedUrl.toString(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ password: password || "" }),
        redirect: "error",
        signal: AbortSignal.timeout(BOREALIS_PROVIDERS.FETCH_TIMEOUT_MS),
      })

      if (!res.ok) {
        const text = await res.text()
        let errMessage = "Failed to fetch from remote URL"
        try {
          const json = JSON.parse(text)
          if (json.message) errMessage = json.message
        } catch {
          /* ignored */
        }
        throw new BadRequest(errMessage)
      }

      const json = await res.json()
      return {
        success: true,
        data: json.data || json,
      }
    } catch (err) {
      if (err instanceof BadRequest) throw err
      throw new BadRequest(
        (err instanceof Error ? err.message : String(err)) ||
          "Network error fetching remote export"
      )
    }
  }

  private static buildStatsDateRange(query?: {
    year?: number
    quarter?: number
    month?: number
  }) {
    const isPeriodFiltered = Boolean(
      query?.year || query?.quarter || query?.month
    )
    const currentYear = new Date().getUTCFullYear()
    const filterYear = query?.year
      ? Number(query.year)
      : isPeriodFiltered
        ? currentYear
        : undefined
    const filterQuarter = query?.quarter ? Number(query.quarter) : undefined
    const filterMonth = query?.month ? Number(query.month) : undefined

    let startDate: Date | null = null
    let endDate: Date | null = null
    if (filterYear) {
      if (filterMonth) {
        startDate = new Date(Date.UTC(filterYear, filterMonth - 1, 1))
        endDate = new Date(Date.UTC(filterYear, filterMonth, 1))
      } else if (filterQuarter) {
        const startM = (filterQuarter - 1) * BOREALIS_TIME.MONTHS_PER_QUARTER
        startDate = new Date(Date.UTC(filterYear, startM, 1))
        endDate = new Date(
          Date.UTC(filterYear, startM + BOREALIS_TIME.MONTHS_PER_QUARTER, 1)
        )
      } else {
        startDate = new Date(Date.UTC(filterYear, 0, 1))
        endDate = new Date(Date.UTC(filterYear + 1, 0, 1))
      }
    }
    return {
      isPeriodFiltered,
      filterYear,
      filterQuarter,
      filterMonth,
      startDate,
      endDate,
    }
  }

  private static normalizeStatsGenres<
    K extends string,
    M extends
      | { genres?: Array<{ genre?: { name: string } | null }> }
      | null
      | undefined,
    T extends Record<K, M>,
  >(items: T[], mediaKey: K) {
    return items.map((item) => {
      const media = item[mediaKey]
      if (!media) return item
      return {
        ...item,
        [mediaKey]: {
          ...media,
          genres: (media.genres || [])
            .filter((g) => Boolean(g.genre))
            .map((g) => ({ name: g.genre!.name })),
        },
      }
    })
  }

  private static async fetchAllUserListsForStats(userId: string) {
    const [animeRaw, mangaRaw, tvRaw, movieRaw, gameRaw, bookRaw, musicRaw] =
      await Promise.all([
        prisma.orm.public.AnimeList.where({ userId })
          .include("anime", (a) =>
            a
              .select("averageScore")
              .include("genres", (ge) =>
                ge.include("genre", (gn) => gn.select("name"))
              )
          )
          .all(),
        prisma.orm.public.MangaList.where({ userId })
          .include("manga", (m) =>
            m
              .select("averageScore")
              .include("genres", (ge) =>
                ge.include("genre", (gn) => gn.select("name"))
              )
          )
          .all(),
        prisma.orm.public.TvList.where({ userId })
          .include("tv", (t) =>
            t
              .select("averageScore")
              .include("genres", (ge) =>
                ge.include("genre", (gn) => gn.select("name"))
              )
          )
          .all(),
        prisma.orm.public.MovieList.where({ userId })
          .include("movie", (m) =>
            m
              .select("runtime", "averageScore")
              .include("genres", (ge) =>
                ge.include("genre", (gn) => gn.select("name"))
              )
          )
          .all(),
        prisma.orm.public.GameList.where({ userId })
          .include("game", (g) =>
            g
              .select("averageScore")
              .include("genres", (ge) =>
                ge.include("genre", (gn) => gn.select("name"))
              )
          )
          .all(),
        prisma.orm.public.BookList.where({ userId })
          .include("book", (b) =>
            b
              .select("averageScore")
              .include("genres", (ge) =>
                ge.include("genre", (gn) => gn.select("name"))
              )
          )
          .all(),
        prisma.orm.public.MusicList.where({ userId })
          .include("music", (m) =>
            m
              .select("duration")
              .include("genres", (ge) =>
                ge.include("genre", (gn) => gn.select("name"))
              )
          )
          .all(),
      ])

    return { animeRaw, mangaRaw, tvRaw, movieRaw, gameRaw, bookRaw, musicRaw }
  }

  private static async fetchGlobalStatsLists(
    userId: string,
    query?: { year?: number; quarter?: number; month?: number }
  ) {
    const {
      isPeriodFiltered,
      filterYear,
      filterQuarter,
      filterMonth,
      startDate,
      endDate,
    } = this.buildStatsDateRange(query)
    const inRange = (d: Date | null) => {
      if (!startDate && !endDate) return true
      if (!d) return false
      const t = d.getTime()
      if (startDate && t < startDate.getTime()) return false
      if (endDate && t >= endDate.getTime()) return false
      return true
    }

    const { animeRaw, mangaRaw, tvRaw, movieRaw, gameRaw, bookRaw, musicRaw } =
      await this.fetchAllUserListsForStats(userId)
    const filterEntries = <
      T extends {
        completedAt?: Date | null
        startedAt?: Date | null
        createdAt?: Date | null
      },
    >(
      arr: T[]
    ) =>
      isPeriodFiltered
        ? arr.filter((e) =>
            inRange(e.completedAt ?? e.startedAt ?? e.createdAt ?? null)
          )
        : arr

    return {
      isPeriodFiltered,
      filterYear,
      filterQuarter,
      filterMonth,
      fAnime: filterEntries(this.normalizeStatsGenres(animeRaw, "anime")),
      fManga: filterEntries(this.normalizeStatsGenres(mangaRaw, "manga")),
      fTv: filterEntries(this.normalizeStatsGenres(tvRaw, "tv")),
      fMovie: filterEntries(this.normalizeStatsGenres(movieRaw, "movie")),
      fGame: filterEntries(this.normalizeStatsGenres(gameRaw, "game")),
      fBook: filterEntries(this.normalizeStatsGenres(bookRaw, "book")),
      fMusic: filterEntries(this.normalizeStatsGenres(musicRaw, "music")),
    }
  }

  private static computeDomainMinutes(
    data: Awaited<ReturnType<typeof BorealisListsServ.fetchGlobalStatsLists>>
  ) {
    let completedTitles = 0
    let planningCount = 0
    const track = (st?: string | null) => {
      if (st === "COMPLETED") completedTitles++
      if (st === "PLANNED") planningCount++
    }
    let animeMinutes = 0
    for (const e of data.fAnime) {
      animeMinutes +=
        (e.progress ?? 0) * BOREALIS_TIME.DEFAULT_ANIME_EPISODE_MINUTES
      track(e.status)
    }
    let mangaMinutes = 0
    for (const e of data.fManga) {
      mangaMinutes +=
        (e.chaptersProgress ?? 0) * BOREALIS_LIST_STATS.MANGA_CHAPTER_MINUTES
      track(e.status)
    }
    let tvMinutes = 0
    for (const e of data.fTv) {
      tvMinutes += (e.progress ?? 0) * BOREALIS_TIME.DEFAULT_TV_EPISODE_MINUTES
      track(e.status)
    }
    let movieMinutes = 0
    for (const e of data.fMovie) {
      movieMinutes +=
        (e.status === "COMPLETED" ? 1 : 0) *
        (e.movie?.runtime ?? BOREALIS_LIST_STATS.MOVIE_RUNTIME_MINUTES)
      track(e.status)
    }
    let gameMinutes = 0
    for (const e of data.fGame) {
      gameMinutes += (e.progress ?? 0) * TIME.SECONDS_PER_MINUTE
      track(e.status)
    }
    let bookMinutes = 0
    for (const e of data.fBook) {
      bookMinutes +=
        (e.progressPages ?? 0) * BOREALIS_LIST_STATS.BOOK_PAGE_MINUTES
      track(e.status)
    }
    let musicMinutes = 0
    for (const e of data.fMusic) {
      const dur = e.music?.duration
        ? e.music.duration / TIME.SECONDS_PER_MINUTE
        : BOREALIS_LIST_STATS.MUSIC_DEFAULT_MINUTES
      musicMinutes += (e.playCount ?? 0) * dur
      track(e.status)
    }
    const totalTimeMinutes = Math.round(
      animeMinutes +
        mangaMinutes +
        tvMinutes +
        movieMinutes +
        gameMinutes +
        bookMinutes +
        musicMinutes
    )
    return {
      completedTitles,
      planningCount,
      animeMinutes,
      mangaMinutes,
      tvMinutes,
      movieMinutes,
      gameMinutes,
      bookMinutes,
      musicMinutes,
      totalTimeMinutes,
    }
  }

  private static tallyGlobalEntryDetails(
    allEntries: Array<{
      status?: string | null
      score?: number | null
      completedAt?: Date | null
      startedAt?: Date | null
      createdAt?: Date | null
      [key: string]: unknown
    }>,
    maps: {
      statusCounts: Record<string, number>
      scoreBuckets: Record<number, number>
      genreMap: Record<
        string,
        { count: number; scoreSum: number; scoredCount: number }
      >
      yearActivityMap: Record<number, number>
      monthlyActivityMap: Record<
        string,
        { year: number; month: number; count: number }
      >
      scoresList: number[]
    },
    onScored: (sc: number) => void,
    onUnrated: () => void
  ) {
    for (const e of allEntries) {
      if (e.status) {
        maps.statusCounts[e.status] = (maps.statusCounts[e.status] ?? 0) + 1
      }
      const sc = e.score
      if (typeof sc === "number" && sc > 0) {
        onScored(sc)
        maps.scoresList.push(sc)
        const bucket = Math.min(
          BOREALIS_LIST_STATS.MAX_SCORE,
          Math.max(1, Math.round(sc))
        )
        maps.scoreBuckets[bucket] = (maps.scoreBuckets[bucket] ?? 0) + 1
      } else {
        onUnrated()
      }
      const dt = e.completedAt || e.startedAt || e.createdAt
      if (dt) {
        const d = new Date(dt)
        if (!Number.isNaN(d.getTime())) {
          const yr = d.getUTCFullYear()
          const mo = d.getUTCMonth() + 1
          maps.yearActivityMap[yr] = (maps.yearActivityMap[yr] ?? 0) + 1
          const key = `${yr}-${String(mo).padStart(2, "0")}`
          const prev = maps.monthlyActivityMap[key]
          maps.monthlyActivityMap[key] = prev
            ? { ...prev, count: prev.count + 1 }
            : { year: yr, month: mo, count: 1 }
        }
      }
      const media = (e.anime ??
        e.manga ??
        e.tv ??
        e.movie ??
        e.game ??
        e.book ??
        e.music) as
        | {
            genres?: Array<{
              name?: string | null
              genre?: { name?: string | null } | null
            }>
          }
        | null
        | undefined
      for (const g of media?.genres ?? []) {
        const name = g.genre?.name ?? g.name
        if (!name) continue
        const cur = maps.genreMap[name] ?? {
          count: 0,
          scoreSum: 0,
          scoredCount: 0,
        }
        cur.count++
        if (typeof sc === "number" && sc > 0) {
          cur.scoreSum += sc
          cur.scoredCount++
        }
        maps.genreMap[name] = cur
      }
    }
  }

  private static tallyGlobalEntryStats(
    allEntries: Array<{
      status?: string | null
      score?: number | null
      completedAt?: Date | null
      startedAt?: Date | null
      createdAt?: Date | null
      [key: string]: unknown
    }>
  ) {
    let totalScoreSum = 0
    let scoredCount = 0
    let unratedCount = 0
    const scoresList: number[] = []
    const statusCounts: Record<string, number> = {}
    const scoreBuckets: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
      6: 0,
      7: 0,
      8: 0,
      9: 0,
      10: 0,
    }
    const genreMap: Record<
      string,
      { count: number; scoreSum: number; scoredCount: number }
    > = {}
    const yearActivityMap: Record<number, number> = {}
    const monthlyActivityMap: Record<
      string,
      { year: number; month: number; count: number }
    > = {}

    this.tallyGlobalEntryDetails(
      allEntries,
      {
        statusCounts,
        scoreBuckets,
        genreMap,
        yearActivityMap,
        monthlyActivityMap,
        scoresList,
      },
      (sc) => {
        totalScoreSum += sc
        scoredCount++
      },
      () => {
        unratedCount++
      }
    )
    return {
      totalScoreSum,
      scoredCount,
      unratedCount,
      scoresList,
      statusCounts,
      scoreBuckets,
      genreMap,
      yearActivityMap,
      monthlyActivityMap,
    }
  }

  private static accumulateGlobalStatsEntries(
    data: Awaited<ReturnType<typeof BorealisListsServ.fetchGlobalStatsLists>>
  ) {
    const allEntries = [
      ...data.fAnime,
      ...data.fManga,
      ...data.fTv,
      ...data.fMovie,
      ...data.fGame,
      ...data.fBook,
      ...data.fMusic,
    ]
    const totalTitles = allEntries.length
    const mins = this.computeDomainMinutes(data)
    const daysConsumed =
      Math.round(
        (mins.totalTimeMinutes / BOREALIS_TIME.MINUTES_PER_DAY) *
          BOREALIS_MATH.ONE_DECIMAL_FACTOR
      ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR
    const daysPlanned =
      Math.round(
        ((mins.planningCount * BOREALIS_LIST_STATS.PLANNED_ITEM_MINUTES) /
          BOREALIS_TIME.MINUTES_PER_DAY) *
          BOREALIS_MATH.ONE_DECIMAL_FACTOR
      ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR

    const {
      totalScoreSum,
      scoredCount,
      unratedCount,
      scoresList,
      statusCounts,
      scoreBuckets,
      genreMap,
      yearActivityMap,
      monthlyActivityMap,
    } = this.tallyGlobalEntryStats(allEntries)
    const meanScore =
      scoredCount > 0
        ? Math.round(
            (totalScoreSum / scoredCount) * BOREALIS_MATH.ONE_DECIMAL_FACTOR
          ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR
        : 0
    const variance =
      scoredCount > 1
        ? scoresList.reduce(
            (acc, val) => acc + Math.pow(val - meanScore, 2),
            0
          ) / scoredCount
        : 0
    const standardDeviation =
      scoredCount > 1
        ? Math.round(Math.sqrt(variance) * BOREALIS_MATH.ONE_DECIMAL_FACTOR) /
          BOREALIS_MATH.ONE_DECIMAL_FACTOR
        : 0

    return {
      totalTitles,
      ...mins,
      daysConsumed,
      daysPlanned,
      meanScore,
      standardDeviation,
      scoredCount,
      statusCounts,
      scoreBuckets,
      unratedCount,
      yearActivityMap,
      monthlyActivityMap,
      genreMap,
    }
  }

  private static formatGlobalMediaBreakdown(p: {
    fAnime: unknown[]
    fManga: unknown[]
    fTv: unknown[]
    fMovie: unknown[]
    fGame: unknown[]
    fBook: unknown[]
    fMusic: unknown[]
    animeMinutes: number
    mangaMinutes: number
    tvMinutes: number
    movieMinutes: number
    gameMinutes: number
    bookMinutes: number
    musicMinutes: number
    totalTitles: number
  }) {
    const mediaMinutesMap = [
      { mediaType: "ANIME", count: p.fAnime.length, mins: p.animeMinutes },
      { mediaType: "MANGA", count: p.fManga.length, mins: p.mangaMinutes },
      { mediaType: "TV", count: p.fTv.length, mins: p.tvMinutes },
      { mediaType: "MOVIE", count: p.fMovie.length, mins: p.movieMinutes },
      { mediaType: "GAME", count: p.fGame.length, mins: p.gameMinutes },
      { mediaType: "BOOK", count: p.fBook.length, mins: p.bookMinutes },
      { mediaType: "MUSIC", count: p.fMusic.length, mins: p.musicMinutes },
    ]
    return mediaMinutesMap.map((m) => ({
      mediaType: m.mediaType,
      count: m.count,
      hours:
        Math.round(
          (m.mins / TIME.MINUTES_PER_HOUR) * BOREALIS_MATH.ONE_DECIMAL_FACTOR
        ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
      percentage:
        p.totalTitles > 0
          ? Math.round(
              (m.count / p.totalTitles) *
                BOREALIS_LIST_STATS.PERCENT_SCALE_FACTOR
            ) / BOREALIS_LIST_STATS.PERCENT_ROUND_DIVISOR
          : 0,
    }))
  }

  private static formatGlobalStatsDistributions(
    p: Parameters<typeof BorealisListsServ.formatGlobalMediaBreakdown>[0] & {
      totalTimeMinutes: number
      meanScore: number
      statusCounts: Record<string, number>
      scoreBuckets: Record<number, number>
      unratedCount: number
      yearActivityMap: Record<number, number>
      monthlyActivityMap: Record<
        string,
        { year: number; month: number; count: number }
      >
      genreMap: Record<
        string,
        { count: number; scoreSum: number; scoredCount: number }
      >
    }
  ) {
    const {
      totalTitles,
      totalTimeMinutes,
      meanScore,
      statusCounts,
      scoreBuckets,
      unratedCount,
      yearActivityMap,
      monthlyActivityMap,
      genreMap,
    } = p
    const mediaBreakdown = this.formatGlobalMediaBreakdown(p)

    const statusDistribution = Object.entries(statusCounts).map(
      ([name, count]) => ({
        name,
        count,
        percentage:
          totalTitles > 0
            ? Math.round(
                (count / totalTitles) * BOREALIS_LIST_STATS.PERCENT_SCALE_FACTOR
              ) / BOREALIS_LIST_STATS.PERCENT_ROUND_DIVISOR
            : 0,
      })
    )

    const scoreDistribution = {
      scores: Object.entries(scoreBuckets).map(([score, count]) => ({
        score: Number(score),
        count,
      })),
      unratedCount,
    }

    const activityYearGraph = Object.entries(yearActivityMap).map(
      ([year, titles]) => ({
        year: Number(year),
        titles,
        meanScore,
        hours:
          Math.round(
            (totalTimeMinutes / TIME.MINUTES_PER_HOUR) *
              BOREALIS_MATH.ONE_DECIMAL_FACTOR
          ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
      })
    )

    const topGenres = Object.entries(genreMap)
      .map(([genre, data]) => ({
        genre,
        count: data.count,
        meanScore:
          data.scoredCount > 0
            ? Math.round(
                (data.scoreSum / data.scoredCount) *
                  BOREALIS_MATH.ONE_DECIMAL_FACTOR
              ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR
            : 0,
        hours: 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, BOREALIS_LIST_STATS.TOP_GENRES)

    const monthlyActivity = Object.values(monthlyActivityMap).sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year
      return a.month - b.month
    })

    return {
      mediaBreakdown,
      statusDistribution,
      scoreDistribution,
      activityYearGraph,
      topGenres,
      monthlyActivity,
    }
  }

  public static async getGlobalListStats(
    userId: string,
    query?: { year?: number; quarter?: number; month?: number }
  ) {
    const data = await this.fetchGlobalStatsLists(userId, query)
    const acc = this.accumulateGlobalStatsEntries(data)
    const distributions = this.formatGlobalStatsDistributions({
      ...data,
      ...acc,
    })
    return {
      success: true,
      data: {
        isPeriodFiltered: data.isPeriodFiltered,
        period: data.isPeriodFiltered
          ? {
              year: data.filterYear,
              quarter: data.filterQuarter,
              month: data.filterMonth,
            }
          : null,
        overview: {
          totalTitles: acc.totalTitles,
          completedTitles: acc.completedTitles,
          planningCount: acc.planningCount,
          totalTimeMinutes: acc.totalTimeMinutes,
          daysConsumed: acc.daysConsumed,
          daysPlanned: acc.daysPlanned,
          meanScore: acc.meanScore,
          standardDeviation: acc.standardDeviation,
          scoredCount: acc.scoredCount,
        },
        ...distributions,
      },
    }
  }

  public static async listExportShares(userId: string) {
    const shares = await prisma.orm.public.ListExportShare.where({ userId })
      .orderBy((s) => s.createdAt.desc())
      .all()

    return {
      success: true,
      shares: shares.map((s) => ({
        id: s.id,
        description: s.description,
        mediaTypes: s.mediaTypes,
        createdAt: s.createdAt.toISOString(),
        expiresAt: s.expiresAt?.toISOString() ?? null,
        lastUsedAt: s.lastUsedAt?.toISOString() ?? null,
        isExpired: s.expiresAt ? s.expiresAt.getTime() < Date.now() : false,
      })),
    }
  }

  public static async createExportShare(
    userId: string,
    params: {
      password: string
      mediaTypes: string[]
      description?: string
      expiresInHours?: number | null
    }
  ) {
    if (
      !params.password ||
      params.password.length < BOREALIS_LIST_STATS.MIN_SHARE_PASSWORD_LENGTH
    ) {
      throw new BadRequest("Export password must be at least 4 characters")
    }

    if (!params.mediaTypes || params.mediaTypes.length === 0) {
      throw new BadRequest("Please select at least one media type to export")
    }

    const passwordHash = await hashPassword(params.password)

    let expiresAt: Date | null = null
    if (params.expiresInHours && params.expiresInHours > 0) {
      expiresAt = new Date(
        Date.now() + params.expiresInHours * TIME.MS_PER_HOUR
      )
    }

    const share = await prisma.orm.public.ListExportShare.create({
      userId,
      passwordHash,
      mediaTypes: params.mediaTypes,
      description: params.description || null,
      expiresAt,
    })

    return {
      success: true,
      shareId: share.id,
      expiresAt: share.expiresAt?.toISOString() ?? null,
    }
  }

  public static async revokeExportShare(userId: string, shareId: string) {
    const share = await prisma.orm.public.ListExportShare.where({
      id: shareId,
      userId,
    }).first()

    if (!share) {
      throw new NotFound("Export share link not found")
    }

    await prisma.orm.public.ListExportShare.where({ id: share.id }).delete()

    return {
      success: true,
      message: "Export share link revoked successfully",
    }
  }

  /**
   * Get all watching / in-progress media across all 7 lists at once (excludes music).
   */
  public static async getAllWatchingMedia(
    userId: string,
    limit: number = BOREALIS_LIMITS.DEFAULT_LIST
  ) {
    const lim = Math.max(
      1,
      Math.min(
        BOREALIS_LIST_STATS.MAX_PAGE_LIMIT,
        Number(limit ?? BOREALIS_LIMITS.DEFAULT_LIST)
      )
    )
    const q = {
      status: "IN_PROGRESS",
      limit: lim,
      sortBy: "updatedAt" as const,
      order: "desc" as const,
    }

    const [animeRes, tvRes, movieRes, mangaRes, gameRes, bookRes, otherRes] =
      await Promise.all([
        this.getAnimeList(userId, q),
        this.getTvList(userId, q),
        this.getMovieList(userId, q),
        this.getMangaList(userId, q),
        this.getGameList(userId, q),
        this.getBookList(userId, q),
        this.getOtherList(userId, q),
      ])

    const counts = {
      anime: animeRes.pagination.total,
      tv: tvRes.pagination.total,
      movie: movieRes.pagination.total,
      manga: mangaRes.pagination.total,
      game: gameRes.pagination.total,
      book: bookRes.pagination.total,
      other: otherRes.pagination.total,
      total:
        animeRes.pagination.total +
        tvRes.pagination.total +
        movieRes.pagination.total +
        mangaRes.pagination.total +
        gameRes.pagination.total +
        bookRes.pagination.total +
        otherRes.pagination.total,
    }

    return {
      success: true,
      lists: {
        anime: animeRes.items,
        tv: tvRes.items,
        movie: movieRes.items,
        manga: mangaRes.items,
        game: gameRes.items,
        book: bookRes.items,
        other: otherRes.items,
      },
      counts,
    }
  }
}
