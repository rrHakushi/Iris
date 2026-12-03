import { prisma } from "@NamelessLiberty/db"
import { BaseMediaStatsService } from "./_base/base-stats.serv"
import {
  BOREALIS_LIMITS,
  BOREALIS_LIST_STATS,
  BOREALIS_MATH,
  BOREALIS_TIME,
  BOREALIS_USER_STATS,
  DAYS_OF_WEEK_ORDER,
} from "../constants"
import { CACHE_TTL, MATH, TIME } from "../../../constants"
import { cache } from "../../../core/utils/cache"

export interface PeriodFilter {
  year?: number
  quarter?: number
  month?: number
}

export interface ScoreDistributionItem {
  score: number
  count: number
}

export interface DistributionItem {
  name: string
  count: number
  percentage: number
}

export interface YearGraphItem {
  year: number
  titles: number
  meanScore: number
  hours: number
}

export interface LengthBucketItem {
  label: string
  count: number
  description: string
}

export interface TopGenreItem {
  genre: string
  count: number
  meanScore: number
  hours: number
}

export interface TopCreatorItem {
  name: string
  count: number
  meanScore: number
}

export interface MonthlyActivityItem {
  year: number
  month: number
  count: number
}

export interface WeeklyActivityItem {
  year: number
  week: number
  count: number
}

export interface DayOfWeekItem {
  day: number
  dayName: string
  count: number
}

export interface RewindHighlights {
  topScored: Array<{
    id: number
    title: string
    score: number
    coverImage: string | null
  }>
  milestones: {
    firstCompleted?: { id: number; title: string; completedAt: string }
    lastCompleted?: { id: number; title: string; completedAt: string }
  }
  busiestMonth: string | null
}

export interface MediaStatsResponse {
  mediaType: string
  isPeriodFiltered: boolean
  period?: PeriodFilter
  overview: {
    totalCount: number
    completedCount: number
    currentCount: number
    planningCount: number
    onHoldCount: number
    droppedCount: number
    totalUnits: number
    totalTimeMinutes: number
    daysConsumed: number
    daysPlanned: number
    meanScore: number
    standardDeviation: number
    scoredCount: number
  }
  scoreDistribution: {
    scores: ScoreDistributionItem[]
    unratedCount: number
  }
  lengthDistribution: LengthBucketItem[]
  formatDistribution: DistributionItem[]
  statusDistribution: DistributionItem[]
  countryDistribution: DistributionItem[]
  releaseYearGraph: YearGraphItem[]
  activityYearGraph: YearGraphItem[]
  topGenres: TopGenreItem[]
  topCreators: TopCreatorItem[]
  monthlyActivity: MonthlyActivityItem[]
  weeklyActivity?: WeeklyActivityItem[]
  dayOfWeekActivity?: DayOfWeekItem[]
  rewindHighlights?: RewindHighlights
}

export interface CombinedStatsResponse {
  isPeriodFiltered: boolean
  period?: PeriodFilter
  overview: {
    totalTitles: number
    completedTitles: number
    planningCount: number
    totalTimeMinutes: number
    daysConsumed: number
    daysPlanned: number
    meanScore: number
    standardDeviation: number
    scoredCount: number
  }
  mediaBreakdown: Array<{
    mediaType: string
    count: number
    hours: number
    percentage: number
  }>
  statusDistribution: DistributionItem[]
  scoreDistribution: {
    scores: ScoreDistributionItem[]
    unratedCount: number
  }
  activityYearGraph: YearGraphItem[]
  topGenres: TopGenreItem[]
  topCreators?: TopCreatorItem[]
  monthlyActivity: MonthlyActivityItem[]
  weeklyActivity?: WeeklyActivityItem[]
  dayOfWeekActivity?: DayOfWeekItem[]
}

function resolveDateRange(period?: PeriodFilter): {
  start: Date | null
  end: Date | null
} {
  if (!period || (!period.year && !period.quarter && !period.month)) {
    return { start: null, end: null }
  }

  const currentYear = new Date().getUTCFullYear()
  const year = period.year ?? currentYear

  if (period.month) {
    const m = Math.max(1, Math.min(BOREALIS_TIME.MONTHS_PER_YEAR, period.month))
    const start = new Date(Date.UTC(year, m - 1, 1, 0, 0, 0))
    const end = new Date(Date.UTC(year, m, 1, 0, 0, 0))
    return { start, end }
  }

  if (period.quarter) {
    const q = Math.max(
      1,
      Math.min(BOREALIS_TIME.QUARTERS_PER_YEAR, period.quarter)
    )
    const startMonth = (q - 1) * BOREALIS_TIME.MONTHS_PER_QUARTER
    const start = new Date(Date.UTC(year, startMonth, 1, 0, 0, 0))
    const end = new Date(
      Date.UTC(year, startMonth + BOREALIS_TIME.MONTHS_PER_QUARTER, 1, 0, 0, 0)
    )
    return { start, end }
  }

  const start = new Date(Date.UTC(year, 0, 1, 0, 0, 0))
  const end = new Date(Date.UTC(year + 1, 0, 1, 0, 0, 0))
  return { start, end }
}

function resolveEntryDate(
  completedAt: Date | null,
  startedAt: Date | null,
  createdAt: Date
): Date {
  return completedAt ?? startedAt ?? createdAt
}

function isDateInRange(
  date: Date,
  start: Date | null,
  end: Date | null
): boolean {
  if (!start && !end) return true
  const time = date.getTime()
  if (start && time < start.getTime()) return false
  if (end && time >= end.getTime()) return false
  return true
}

export function normalizeScoreTo10(
  s: number | null | undefined
): number | null {
  if (s === null || s === undefined || s <= 0) return null
  const normalized = s > MATH.SCORE_SCALE_MAX ? s / MATH.SCORE_SCALE_MAX : s
  return Math.min(
    MATH.SCORE_SCALE_MAX,
    Math.max(
      BOREALIS_USER_STATS.MIN_NORMALIZED_SCORE,
      Math.round(normalized * MATH.PERCENT) / MATH.PERCENT
    )
  )
}

function calculateMeanAndStdDev(scores: number[]): {
  mean: number
  stdDev: number
} {
  const normalizedScores = scores
    .map(normalizeScoreTo10)
    .filter((s): s is number => s !== null && s > 0)
  if (normalizedScores.length === 0) return { mean: 0, stdDev: 0 }
  const sum = normalizedScores.reduce((a, b) => a + b, 0)
  const mean =
    Math.round((sum / normalizedScores.length) * MATH.PERCENT) / MATH.PERCENT
  const variance =
    normalizedScores.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) /
    normalizedScores.length
  const stdDev = Math.round(Math.sqrt(variance) * MATH.PERCENT) / MATH.PERCENT
  return { mean, stdDev }
}

function buildScoreDistribution(rawScores: (number | null)[]): {
  scores: ScoreDistributionItem[]
  unratedCount: number
} {
  const buckets: Record<number, number> = {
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
  let unratedCount = 0

  for (const raw of rawScores) {
    const s = normalizeScoreTo10(raw)
    if (s === null || s <= 0) {
      unratedCount++
    } else {
      const rounded = Math.min(MATH.SCORE_SCALE_MAX, Math.max(1, Math.round(s)))
      buckets[rounded] = (buckets[rounded] ?? 0) + 1
    }
  }

  const scores = Object.keys(buckets)
    .map(Number)
    .sort((a, b) => a - b)
    .map((score) => ({ score, count: buckets[score] ?? 0 }))

  return { scores, unratedCount }
}

function buildDistribution(
  counts: Record<string, number>,
  total: number
): DistributionItem[] {
  return Object.entries(counts)
    .filter(([_, count]) => count > 0)
    .map(([name, count]) => ({
      name,
      count,
      percentage:
        total > 0
          ? Math.round(
              (count / total) * BOREALIS_LIST_STATS.PERCENT_SCALE_FACTOR
            ) / BOREALIS_LIST_STATS.PERCENT_ROUND_DIVISOR
          : 0,
    }))
    .sort((a, b) => b.count - a.count)
}

function getISOWeekNumber(d: Date): number {
  const date = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
  )
  const dayNum = date.getUTCDay() || TIME.DAYS_PER_WEEK
  date.setUTCDate(date.getUTCDate() + BOREALIS_LIMITS.ISO_WEEK_OFFSET - dayNum)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  return Math.ceil(
    ((date.getTime() - yearStart.getTime()) / TIME.MS_PER_DAY + 1) /
      TIME.DAYS_PER_WEEK
  )
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

function buildWeeklyAndDailyActivity(
  weeklyActivityMap: Record<string, number>,
  dayOfWeekMap: Record<number, number>
) {
  const weeklyActivity: WeeklyActivityItem[] = Object.entries(weeklyActivityMap)
    .map(([k, count]) => {
      const [y, w] = k.split("-").map(Number)
      return { year: y ?? 0, week: w ?? 1, count }
    })
    .sort((a, b) => (a.year !== b.year ? a.year - b.year : a.week - b.week))

  const dayOfWeekActivity: DayOfWeekItem[] = DAYS_OF_WEEK_ORDER.map((d) => ({
    day: d,
    dayName: DAY_NAMES[d]!,
    count: dayOfWeekMap[d] ?? 0,
  }))

  return { weeklyActivity, dayOfWeekActivity }
}

function recordActivityBuckets(
  entryDate: Date,
  score: number | null | undefined,
  minutes: number,
  releaseYear: number | null | undefined,
  releaseYearMap: Record<
    number,
    { titles: number; scores: number[]; minutes: number }
  >,
  activityYearMap: Record<
    number,
    { titles: number; scores: number[]; minutes: number }
  >,
  monthlyActivityMap: Record<string, number>,
  weeklyActivityMap: Record<string, number>,
  dayOfWeekMap: Record<number, number>
) {
  if (releaseYear) {
    let rNode = releaseYearMap[releaseYear]
    if (!rNode) {
      rNode = { titles: 0, scores: [], minutes: 0 }
      releaseYearMap[releaseYear] = rNode
    }
    rNode.titles++
    rNode.minutes += minutes
    if (typeof score === "number" && score > 0) rNode.scores.push(score)
  }
  const actYear = entryDate.getUTCFullYear()
  let aNode = activityYearMap[actYear]
  if (!aNode) {
    aNode = { titles: 0, scores: [], minutes: 0 }
    activityYearMap[actYear] = aNode
  }
  aNode.titles++
  aNode.minutes += minutes
  if (typeof score === "number" && score > 0) aNode.scores.push(score)

  const monthKey = `${actYear}-${entryDate.getUTCMonth() + 1}`
  monthlyActivityMap[monthKey] = (monthlyActivityMap[monthKey] ?? 0) + 1
  const weekKey = `${actYear}-${getISOWeekNumber(entryDate)}`
  weeklyActivityMap[weekKey] = (weeklyActivityMap[weekKey] ?? 0) + 1
  dayOfWeekMap[entryDate.getUTCDay()] =
    (dayOfWeekMap[entryDate.getUTCDay()] ?? 0) + 1
}

function recordGenreAndCreatorMaps(
  genres:
    | Array<{ name?: string | null; genre?: { name?: string | null } | null }>
    | null
    | undefined,
  creators: string[],
  score: number | null | undefined,
  minutes: number,
  genreMap: Record<
    string,
    { count: number; scores: number[]; minutes: number }
  >,
  creatorMap: Record<string, { count: number; scores: number[] }>
) {
  for (const g of genres ?? []) {
    const gName = g.genre?.name ?? g.name
    if (!gName) continue
    let gNode = genreMap[gName]
    if (!gNode) {
      gNode = { count: 0, scores: [], minutes: 0 }
      genreMap[gName] = gNode
    }
    gNode.count++
    gNode.minutes += minutes
    if (typeof score === "number" && score > 0) gNode.scores.push(score)
  }
  for (const cName of creators) {
    if (!cName) continue
    let cNode = creatorMap[cName]
    if (!cNode) {
      cNode = { count: 0, scores: [] }
      creatorMap[cName] = cNode
    }
    cNode.count++
    if (typeof score === "number" && score > 0) cNode.scores.push(score)
  }
}

function formatYearGraph(
  yearMap: Record<number, { titles: number; scores: number[]; minutes: number }>
): YearGraphItem[] {
  return Object.entries(yearMap)
    .map(([yStr, node]) => {
      const year = Number(yStr)
      const mScore =
        node.scores.length > 0
          ? Math.round(
              (node.scores.reduce((a, b) => a + b, 0) / node.scores.length) *
                BOREALIS_MATH.ONE_DECIMAL_FACTOR
            ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR
          : 0
      return {
        year,
        titles: node.titles,
        meanScore: mScore,
        hours:
          Math.round(
            (node.minutes / TIME.MINUTES_PER_HOUR) *
              BOREALIS_MATH.ONE_DECIMAL_FACTOR
          ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
      }
    })
    .sort((a, b) => a.year - b.year)
}

function formatTopGenres(
  genreMap: Record<
    string,
    { count: number; scores: number[]; minutes: number }
  >,
  limit: number
): TopGenreItem[] {
  return Object.entries(genreMap)
    .map(([genre, data]) => ({
      genre,
      count: data.count,
      meanScore:
        data.scores.length > 0
          ? Math.round(
              (data.scores.reduce((a, b) => a + b, 0) / data.scores.length) *
                BOREALIS_MATH.ONE_DECIMAL_FACTOR
            ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR
          : 0,
      hours:
        Math.round(
          (data.minutes / TIME.MINUTES_PER_HOUR) *
            BOREALIS_MATH.ONE_DECIMAL_FACTOR
        ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}

function formatTopCreators(
  creatorMap: Record<string, { count: number; scores: number[] }>,
  limit: number
): TopCreatorItem[] {
  return Object.entries(creatorMap)
    .map(([name, data]) => ({
      name,
      count: data.count,
      meanScore:
        data.scores.length > 0
          ? Math.round(
              (data.scores.reduce((a, b) => a + b, 0) / data.scores.length) *
                BOREALIS_MATH.ONE_DECIMAL_FACTOR
            ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR
          : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}

function formatMonthlyActivity(
  monthlyActivityMap: Record<string, number>
): MonthlyActivityItem[] {
  return Object.entries(monthlyActivityMap)
    .map(([key, count]) => {
      const [y, m] = key.split("-").map(Number)
      return { year: y ?? 0, month: m ?? 1, count }
    })
    .sort((a, b) => (a.year !== b.year ? a.year - b.year : a.month - b.month))
}

function buildPeriodRewind<
  T extends {
    score?: number | null
    status: string
    completedAt?: Date | null
    createdAt: Date
  },
>(
  filteredEntries: T[],
  monthlyActivityMap: Record<string, number>,
  extractMeta: (e: T) => {
    id: number
    title: string
    coverImage: string | null
  }
): RewindHighlights {
  const topScored = filteredEntries
    .filter((e) => typeof e.score === "number" && e.score > 0)
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, BOREALIS_USER_STATS.TOP_STUDIOS_LIMIT)
    .map((e) => {
      const meta = extractMeta(e)
      return {
        id: meta.id,
        title: meta.title,
        score: e.score!,
        coverImage: meta.coverImage,
      }
    })

  const completedWithDates = filteredEntries
    .filter((e) => e.status === "COMPLETED")
    .sort(
      (a, b) =>
        (a.completedAt ?? a.createdAt).getTime() -
        (b.completedAt ?? b.createdAt).getTime()
    )
  const first = completedWithDates[0]
  const last = completedWithDates[completedWithDates.length - 1]
  let busiestMonth: string | null = null
  let maxMonthCount = 0
  for (const [m, count] of Object.entries(monthlyActivityMap)) {
    if (count > maxMonthCount) {
      maxMonthCount = count
      busiestMonth = m
    }
  }
  const toMilestone = (e: T | undefined) => {
    if (!e) return undefined
    const meta = extractMeta(e)
    return {
      id: meta.id,
      title: meta.title,
      completedAt: (e.completedAt ?? e.createdAt).toISOString(),
    }
  }
  return {
    topScored,
    milestones: {
      firstCompleted: toMilestone(first),
      lastCompleted: toMilestone(last),
    },
    busiestMonth,
  }
}

export class MediaStatsService extends BaseMediaStatsService {
  private static instance: MediaStatsService

  private constructor() {
    super("UserMediaStatsServ")
  }

  public static getInstance(): MediaStatsService {
    if (!MediaStatsService.instance) {
      MediaStatsService.instance = new MediaStatsService()
    }
    return MediaStatsService.instance
  }

  private async buildStatsCacheKey(
    userId: string,
    domain: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<string> {
    const ver = await cache.get<number>(`iris:stats:ver:${userId}`)
    return `iris:stats:v${typeof ver === "number" ? ver : 0}:${userId}:${domain}:${period?.year ?? "all"}:${period?.quarter ?? "all"}:${period?.month ?? "all"}:${isOwner ? "1" : "0"}`
  }

  /**
   * Calculates comprehensive stats for user's anime list.
   */
  private async fetchAnimeStatsEntries(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ) {
    const { start, end } = resolveDateRange(period)
    const isPeriodFiltered = Boolean(start || end)

    let q = prisma.orm.public.AnimeList.where({ userId })
    if (!isOwner) {
      q = q.where({ private: false })
    }

    const entries = await q
      .include("anime", (a) =>
        a
          .select(
            "id",
            "titlePrimary",
            "coverImage",
            "episodeCount",
            "episodeDuration",
            "format",
            "countryOfOrigin",
            "startDateYear"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("name"))
          )
          .include("studios", (s) =>
            s.include("studio", (st) => st.select("name"))
          )
      )
      .all()

    const filteredEntries = isPeriodFiltered
      ? entries.filter((e) => {
          const d = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt)
          return isDateInRange(d, start, end)
        })
      : entries
    return { isPeriodFiltered, filteredEntries }
  }

  private initAnimeAcc() {
    const completedCount = 0
    const watchingCount = 0
    const planningCount = 0
    const onHoldCount = 0
    const droppedCount = 0
    const totalEpisodesWatched = 0
    const totalTimeMinutes = 0
    const plannedMinutes = 0

    const scores: number[] = []
    const allScores: (number | null)[] = []
    const formatCounts: Record<string, number> = {}
    const statusCounts: Record<string, number> = {}
    const countryCounts: Record<string, number> = {}
    const releaseYearMap: Record<
      number,
      { titles: number; scores: number[]; minutes: number }
    > = {}
    const activityYearMap: Record<
      number,
      { titles: number; scores: number[]; minutes: number }
    > = {}
    const genreMap: Record<
      string,
      { count: number; scores: number[]; minutes: number }
    > = {}
    const studioMap: Record<string, { count: number; scores: number[] }> = {}
    const monthlyActivityMap: Record<string, number> = {}
    const weeklyActivityMap: Record<string, number> = {}
    const dayOfWeekMap: Record<number, number> = {}

    const lengthBuckets: Record<string, number> = {
      "Movie / Special (1 ep)": 0,
      "Short (2–13 eps)": 0,
      "Standard (14–26 eps)": 0,
      "Long (27–52 eps)": 0,
      "Massive (53+ eps)": 0,
    }

    return {
      completedCount,
      watchingCount,
      planningCount,
      onHoldCount,
      droppedCount,
      totalEpisodesWatched,
      totalTimeMinutes,
      plannedMinutes,
      scores,
      allScores,
      formatCounts,
      statusCounts,
      countryCounts,
      releaseYearMap,
      activityYearMap,
      genreMap,
      studioMap,
      monthlyActivityMap,
      weeklyActivityMap,
      dayOfWeekMap,
      lengthBuckets,
    }
  }

  private stepAnimeAcc(
    e: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchAnimeStatsEntries>
    >["filteredEntries"][number],
    acc: ReturnType<typeof MediaStatsService.prototype.initAnimeAcc>
  ) {
    const status = e.status
    acc.statusCounts[status] = (acc.statusCounts[status] ?? 0) + 1

    if (status === "COMPLETED") acc.completedCount++
    else if (status === "IN_PROGRESS") acc.watchingCount++
    else if (status === "PLANNED") acc.planningCount++
    else if (status === "ON_HOLD") acc.onHoldCount++
    else if (status === "DROPPED") acc.droppedCount++

    const progress = e.progress || 0
    const rewatched = e.rewatched || 0
    acc.totalEpisodesWatched += progress * (rewatched + 1)

    const anime = e.anime
    const duration =
      anime?.episodeDuration && anime.episodeDuration > 0
        ? anime.episodeDuration
        : anime?.format === "MOVIE"
          ? BOREALIS_TIME.DEFAULT_MOVIE_MINUTES
          : BOREALIS_TIME.DEFAULT_ANIME_EPISODE_MINUTES

    const entryWatchedMinutes = progress * duration * (rewatched + 1)
    acc.totalTimeMinutes += entryWatchedMinutes

    if (status === "PLANNED" || status === "IN_PROGRESS") {
      const totalEps = anime?.episodeCount || progress
      const remaining = Math.max(0, totalEps - progress)
      acc.plannedMinutes += remaining * duration
    }

    acc.allScores.push(e.score)
    if (typeof e.score === "number" && e.score > 0) {
      acc.scores.push(e.score)
    }

    const fmt = anime?.format || "UNKNOWN"
    acc.formatCounts[fmt] = (acc.formatCounts[fmt] ?? 0) + 1

    const country = anime?.countryOfOrigin || "JP"
    acc.countryCounts[country] = (acc.countryCounts[country] ?? 0) + 1

    const totalEps = anime?.episodeCount || progress || 1
    if (totalEps <= 1) {
      acc.lengthBuckets["Movie / Special (1 ep)"] =
        (acc.lengthBuckets["Movie / Special (1 ep)"] ?? 0) + 1
    } else if (totalEps <= BOREALIS_LIST_STATS.ANIME_SHORT_EPISODES) {
      acc.lengthBuckets["Short (2–13 eps)"] =
        (acc.lengthBuckets["Short (2–13 eps)"] ?? 0) + 1
    } else if (totalEps <= BOREALIS_LIST_STATS.ANIME_MEDIUM_EPISODES) {
      acc.lengthBuckets["Standard (14–26 eps)"] =
        (acc.lengthBuckets["Standard (14–26 eps)"] ?? 0) + 1
    } else if (totalEps <= BOREALIS_TIME.WEEKS_PER_YEAR) {
      acc.lengthBuckets["Long (27–52 eps)"] =
        (acc.lengthBuckets["Long (27–52 eps)"] ?? 0) + 1
    } else {
      acc.lengthBuckets["Massive (53+ eps)"] =
        (acc.lengthBuckets["Massive (53+ eps)"] ?? 0) + 1
    }

    const entryDate = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt)
    recordActivityBuckets(
      entryDate,
      e.score,
      entryWatchedMinutes,
      anime?.startDateYear,
      acc.releaseYearMap,
      acc.activityYearMap,
      acc.monthlyActivityMap,
      acc.weeklyActivityMap,
      acc.dayOfWeekMap
    )
    const studioNames = Array.from(
      new Set(
        (
          (anime?.studios || []) as Array<{
            studio?: { name?: string } | null
            name?: string
          }>
        )
          .map((st) => st.studio?.name || st.name || "")
          .filter(Boolean)
      )
    )
    recordGenreAndCreatorMaps(
      anime?.genres as Array<{
        name?: string | null
        genre?: { name?: string | null } | null
      }>,
      studioNames,
      e.score,
      entryWatchedMinutes,
      acc.genreMap,
      acc.studioMap
    )
  }
  private accumulateAnimeStats(
    filteredEntries: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchAnimeStatsEntries>
    >["filteredEntries"]
  ) {
    const acc = this.initAnimeAcc()
    for (const e of filteredEntries) {
      this.stepAnimeAcc(e, acc)
    }
    return acc
  }

  private async computeAnimeStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<MediaStatsResponse> {
    const { isPeriodFiltered, filteredEntries } =
      await this.fetchAnimeStatsEntries(userId, isOwner, period)
    const {
      completedCount,
      watchingCount,
      planningCount,
      onHoldCount,
      droppedCount,
      totalEpisodesWatched,
      totalTimeMinutes,
      plannedMinutes,
      scores,
      allScores,
      formatCounts,
      statusCounts,
      countryCounts,
      releaseYearMap,
      activityYearMap,
      genreMap,
      studioMap,
      monthlyActivityMap,
      weeklyActivityMap,
      dayOfWeekMap,
      lengthBuckets,
    } = this.accumulateAnimeStats(filteredEntries)
    const { mean, stdDev } = calculateMeanAndStdDev(scores)
    const scoreDist = buildScoreDistribution(allScores)
    const totalCount = filteredEntries.length

    const releaseYearGraph = formatYearGraph(releaseYearMap)
    const activityYearGraph = formatYearGraph(activityYearMap)
    const topGenres = formatTopGenres(genreMap, BOREALIS_MATH.TOP_GENRES_LIMIT)
    const topCreators = formatTopCreators(
      studioMap,
      BOREALIS_LIST_STATS.TOP_GENRES
    )
    const monthlyActivity = formatMonthlyActivity(monthlyActivityMap)

    const { weeklyActivity, dayOfWeekActivity } = buildWeeklyAndDailyActivity(
      weeklyActivityMap,
      dayOfWeekMap
    )

    const rewindHighlights = isPeriodFiltered
      ? buildPeriodRewind(filteredEntries, monthlyActivityMap, (e) => ({
          id: e.anime?.id ?? e.animeId,
          title: e.anime?.titlePrimary ?? "Unknown",
          coverImage: e.anime?.coverImage ?? null,
        }))
      : undefined

    return {
      mediaType: "anime",
      isPeriodFiltered,
      period,
      overview: {
        totalCount,
        completedCount,
        currentCount: watchingCount,
        planningCount,
        onHoldCount,
        droppedCount,
        totalUnits: totalEpisodesWatched,
        totalTimeMinutes,
        daysConsumed:
          Math.round(
            (totalTimeMinutes / BOREALIS_TIME.MINUTES_PER_DAY) *
              BOREALIS_MATH.ONE_DECIMAL_FACTOR
          ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
        daysPlanned:
          Math.round(
            (plannedMinutes / BOREALIS_TIME.MINUTES_PER_DAY) *
              BOREALIS_MATH.ONE_DECIMAL_FACTOR
          ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
        meanScore: mean,
        standardDeviation: stdDev,
        scoredCount: scores.length,
      },
      scoreDistribution: scoreDist,
      lengthDistribution: Object.entries(lengthBuckets).map(
        ([label, count]) => ({ label, count, description: label })
      ),
      formatDistribution: buildDistribution(formatCounts, totalCount),
      statusDistribution: buildDistribution(statusCounts, totalCount),
      countryDistribution: buildDistribution(countryCounts, totalCount),
      releaseYearGraph,
      activityYearGraph,
      topGenres,
      topCreators,
      monthlyActivity,
      weeklyActivity,
      dayOfWeekActivity,
      rewindHighlights,
    }
  }

  public async getAnimeStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<MediaStatsResponse> {
    const cacheKey = await this.buildStatsCacheKey(
      userId,
      "anime",
      isOwner,
      period
    )

    return cache.getOrSet(
      cacheKey,
      () => this.computeAnimeStats(userId, isOwner, period),
      CACHE_TTL.ONE_DAY_SECONDS
    )
  }

  /**
   * Calculates comprehensive stats for user's manga list.
   * Rates: 7m Manga, 4m Manhwa, 20m Light Novel / ch; 1.5h Manga, 1h Manhwa, 3h Light Novel / vol.
   */
  private async fetchMangaStatsEntries(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ) {
    const { start, end } = resolveDateRange(period)
    const isPeriodFiltered = Boolean(start || end)

    let q = prisma.orm.public.MangaList.where({ userId })
    if (!isOwner) {
      q = q.where({ private: false })
    }

    const entries = await q
      .include("manga", (m) =>
        m
          .select(
            "id",
            "titlePrimary",
            "coverImage",
            "volumeCount",
            "chapterCount",
            "format",
            "countryOfOrigin",
            "startDateYear"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("name"))
          )
          .include("staff", (st) =>
            st.include("person", (p) => p.select("namePrimary"))
          )
      )
      .all()

    const filteredEntries = isPeriodFiltered
      ? entries.filter((e) => {
          const d = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt)
          return isDateInRange(d, start, end)
        })
      : entries
    return { isPeriodFiltered, filteredEntries }
  }

  private initMangaAcc() {
    const completedCount = 0
    const readingCount = 0
    const planningCount = 0
    const onHoldCount = 0
    const droppedCount = 0
    const totalChaptersRead = 0
    const totalVolumesRead = 0
    const totalTimeMinutes = 0
    const plannedMinutes = 0

    const scores: number[] = []
    const allScores: (number | null)[] = []
    const formatCounts: Record<string, number> = {}
    const statusCounts: Record<string, number> = {}
    const countryCounts: Record<string, number> = {}
    const releaseYearMap: Record<
      number,
      { titles: number; scores: number[]; minutes: number }
    > = {}
    const activityYearMap: Record<
      number,
      { titles: number; scores: number[]; minutes: number }
    > = {}
    const genreMap: Record<
      string,
      { count: number; scores: number[]; minutes: number }
    > = {}
    const creatorMap: Record<string, { count: number; scores: number[] }> = {}
    const monthlyActivityMap: Record<string, number> = {}
    const weeklyActivityMap: Record<string, number> = {}
    const dayOfWeekMap: Record<number, number> = {}

    const lengthBuckets: Record<string, number> = {
      "One-Shot / Short (<10 ch)": 0,
      "Medium (10–50 ch)": 0,
      "Long (51–100 ch)": 0,
      "Epic (100+ ch)": 0,
    }

    return {
      completedCount,
      readingCount,
      planningCount,
      onHoldCount,
      droppedCount,
      totalChaptersRead,
      totalVolumesRead,
      totalTimeMinutes,
      plannedMinutes,
      scores,
      allScores,
      formatCounts,
      statusCounts,
      countryCounts,
      releaseYearMap,
      activityYearMap,
      genreMap,
      creatorMap,
      monthlyActivityMap,
      weeklyActivityMap,
      dayOfWeekMap,
      lengthBuckets,
    }
  }

  private recordMangaProgressAndTime(
    e: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchMangaStatsEntries>
    >["filteredEntries"][number],
    acc: ReturnType<typeof MediaStatsService.prototype.initMangaAcc>
  ) {
    const status = e.status
    const chProg = e.chaptersProgress || 0
    const volProg = e.volumesProgress || 0
    const reread = e.reread || 0
    acc.totalChaptersRead += chProg * (reread + 1)
    acc.totalVolumesRead += volProg * (reread + 1)

    const manga = e.manga
    const fmt = manga?.format || "MANGA"
    const isManhwa = fmt === "MANHWA" || fmt === "MANHUA"
    const isNovel = fmt === "NOVEL" || fmt === "LIGHT_NOVEL"

    const chRate = isNovel
      ? BOREALIS_USER_STATS.NOVEL_CHAPTER_MINUTES
      : isManhwa
        ? BOREALIS_USER_STATS.MANHWA_CHAPTER_MINUTES
        : BOREALIS_USER_STATS.MANGA_CHAPTER_MINUTES
    const volRate = isNovel
      ? BOREALIS_LIST_STATS.NOVEL_VOLUME_MINUTES
      : isManhwa
        ? BOREALIS_LIST_STATS.MANHWA_VOLUME_MINUTES
        : BOREALIS_LIST_STATS.MANGA_VOLUME_MINUTES

    let entryMinutes = 0
    if (chProg > 0) {
      entryMinutes = chProg * chRate * (reread + 1)
    } else if (volProg > 0) {
      entryMinutes = volProg * volRate * (reread + 1)
    }
    acc.totalTimeMinutes += entryMinutes

    if (status === "PLANNED" || status === "IN_PROGRESS") {
      if (manga?.chapterCount) {
        const rem = Math.max(0, manga.chapterCount - chProg)
        acc.plannedMinutes += rem * chRate
      } else if (manga?.volumeCount) {
        const rem = Math.max(0, manga.volumeCount - volProg)
        acc.plannedMinutes += rem * volRate
      }
    }
    return { fmt, isManhwa, chProg, entryMinutes }
  }

  private stepMangaAcc(
    e: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchMangaStatsEntries>
    >["filteredEntries"][number],
    acc: ReturnType<typeof MediaStatsService.prototype.initMangaAcc>
  ) {
    const status = e.status
    acc.statusCounts[status] = (acc.statusCounts[status] ?? 0) + 1

    if (status === "COMPLETED") acc.completedCount++
    else if (status === "IN_PROGRESS") acc.readingCount++
    else if (status === "PLANNED") acc.planningCount++
    else if (status === "ON_HOLD") acc.onHoldCount++
    else if (status === "DROPPED") acc.droppedCount++

    const { fmt, isManhwa, chProg, entryMinutes } =
      this.recordMangaProgressAndTime(e, acc)
    const manga = e.manga

    acc.allScores.push(e.score)
    if (typeof e.score === "number" && e.score > 0) {
      acc.scores.push(e.score)
    }

    acc.formatCounts[fmt] = (acc.formatCounts[fmt] ?? 0) + 1
    const country = manga?.countryOfOrigin || (isManhwa ? "KR" : "JP")
    acc.countryCounts[country] = (acc.countryCounts[country] ?? 0) + 1

    const totalChapters = manga?.chapterCount || chProg || 1
    if (totalChapters < BOREALIS_LIST_STATS.GAME_SHORT_HOURS) {
      acc.lengthBuckets["One-Shot / Short (<10 ch)"] =
        (acc.lengthBuckets["One-Shot / Short (<10 ch)"] ?? 0) + 1
    } else if (totalChapters <= BOREALIS_LIST_STATS.ANIME_LONG_EPISODES) {
      acc.lengthBuckets["Medium (10–50 ch)"] =
        (acc.lengthBuckets["Medium (10–50 ch)"] ?? 0) + 1
    } else if (totalChapters <= BOREALIS_LIST_STATS.ANIME_VERY_LONG_EPISODES) {
      acc.lengthBuckets["Long (51–100 ch)"] =
        (acc.lengthBuckets["Long (51–100 ch)"] ?? 0) + 1
    } else {
      acc.lengthBuckets["Epic (100+ ch)"] =
        (acc.lengthBuckets["Epic (100+ ch)"] ?? 0) + 1
    }

    const entryDate = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt)
    recordActivityBuckets(
      entryDate,
      e.score,
      entryMinutes,
      manga?.startDateYear,
      acc.releaseYearMap,
      acc.activityYearMap,
      acc.monthlyActivityMap,
      acc.weeklyActivityMap,
      acc.dayOfWeekMap
    )
    const creatorNames = Array.from(
      new Set(
        (
          (manga?.staff || []) as Array<{
            person?: { namePrimary?: string } | null
            namePrimary?: string
          }>
        )
          .map((st) => st.person?.namePrimary || st.namePrimary || "")
          .filter(Boolean)
      )
    )
    recordGenreAndCreatorMaps(
      manga?.genres as Array<{
        name?: string | null
        genre?: { name?: string | null } | null
      }>,
      creatorNames,
      e.score,
      entryMinutes,
      acc.genreMap,
      acc.creatorMap
    )
  }
  private accumulateMangaStats(
    filteredEntries: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchMangaStatsEntries>
    >["filteredEntries"]
  ) {
    const acc = this.initMangaAcc()
    for (const e of filteredEntries) {
      this.stepMangaAcc(e, acc)
    }
    return acc
  }

  private buildMangaOverview(p: {
    totalCount: number
    completedCount: number
    readingCount: number
    planningCount: number
    onHoldCount: number
    droppedCount: number
    totalChaptersRead: number
    totalVolumesRead: number
    totalTimeMinutes: number
    plannedMinutes: number
    mean: number
    stdDev: number
    scoredCount: number
  }) {
    const {
      totalCount,
      completedCount,
      readingCount,
      planningCount,
      onHoldCount,
      droppedCount,
      totalChaptersRead,
      totalVolumesRead,
      totalTimeMinutes,
      plannedMinutes,
      mean,
      stdDev,
      scoredCount,
    } = p
    return {
      totalCount,
      completedCount,
      currentCount: readingCount,
      planningCount,
      onHoldCount,
      droppedCount,
      totalUnits: totalChaptersRead || totalVolumesRead,
      totalTimeMinutes,
      daysConsumed:
        Math.round(
          (totalTimeMinutes / BOREALIS_TIME.MINUTES_PER_DAY) *
            BOREALIS_MATH.ONE_DECIMAL_FACTOR
        ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
      daysPlanned:
        Math.round(
          (plannedMinutes / BOREALIS_TIME.MINUTES_PER_DAY) *
            BOREALIS_MATH.ONE_DECIMAL_FACTOR
        ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
      meanScore: mean,
      standardDeviation: stdDev,
      scoredCount,
    }
  }

  private async computeMangaStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<MediaStatsResponse> {
    const { isPeriodFiltered, filteredEntries } =
      await this.fetchMangaStatsEntries(userId, isOwner, period)
    const {
      completedCount,
      readingCount,
      planningCount,
      onHoldCount,
      droppedCount,
      totalChaptersRead,
      totalVolumesRead,
      totalTimeMinutes,
      plannedMinutes,
      scores,
      allScores,
      formatCounts,
      statusCounts,
      countryCounts,
      releaseYearMap,
      activityYearMap,
      genreMap,
      creatorMap,
      monthlyActivityMap,
      weeklyActivityMap,
      dayOfWeekMap,
      lengthBuckets,
    } = this.accumulateMangaStats(filteredEntries)
    const { mean, stdDev } = calculateMeanAndStdDev(scores)
    const scoreDist = buildScoreDistribution(allScores)
    const totalCount = filteredEntries.length

    const releaseYearGraph = formatYearGraph(releaseYearMap)
    const activityYearGraph = formatYearGraph(activityYearMap)
    const topGenres = formatTopGenres(genreMap, BOREALIS_MATH.TOP_GENRES_LIMIT)
    const topCreators = formatTopCreators(
      creatorMap,
      BOREALIS_LIST_STATS.TOP_GENRES
    )
    const monthlyActivity = formatMonthlyActivity(monthlyActivityMap)

    const { weeklyActivity, dayOfWeekActivity } = buildWeeklyAndDailyActivity(
      weeklyActivityMap,
      dayOfWeekMap
    )

    const rewindHighlights = isPeriodFiltered
      ? buildPeriodRewind(filteredEntries, monthlyActivityMap, (e) => ({
          id: e.manga?.id ?? e.mangaId,
          title: e.manga?.titlePrimary ?? "Unknown",
          coverImage: e.manga?.coverImage ?? null,
        }))
      : undefined

    return {
      mediaType: "manga",
      isPeriodFiltered,
      period,
      overview: this.buildMangaOverview({
        totalCount,
        completedCount,
        readingCount,
        planningCount,
        onHoldCount,
        droppedCount,
        totalChaptersRead,
        totalVolumesRead,
        totalTimeMinutes,
        plannedMinutes,
        mean,
        stdDev,
        scoredCount: scores.length,
      }),
      scoreDistribution: scoreDist,
      lengthDistribution: Object.entries(lengthBuckets).map(
        ([label, count]) => ({
          label,
          count,
          description: label,
        })
      ),
      formatDistribution: buildDistribution(formatCounts, totalCount),
      statusDistribution: buildDistribution(statusCounts, totalCount),
      countryDistribution: buildDistribution(countryCounts, totalCount),
      releaseYearGraph,
      activityYearGraph,
      topGenres,
      topCreators,
      monthlyActivity,
      weeklyActivity,
      dayOfWeekActivity,
      rewindHighlights,
    }
  }

  public async getMangaStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<MediaStatsResponse> {
    const cacheKey = await this.buildStatsCacheKey(
      userId,
      "manga",
      isOwner,
      period
    )

    return cache.getOrSet(
      cacheKey,
      () => this.computeMangaStats(userId, isOwner, period),
      CACHE_TTL.ONE_DAY_SECONDS
    )
  }

  /**
   * Calculates comprehensive stats for user's movie list.
   */
  private async fetchMovieStatsEntries(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ) {
    const { start, end } = resolveDateRange(period)
    const isPeriodFiltered = Boolean(start || end)

    let q = prisma.orm.public.MovieList.where({ userId })
    if (!isOwner) {
      q = q.where({ private: false })
    }

    const entries = await q
      .include("movie", (m) =>
        m
          .select(
            "id",
            "titlePrimary",
            "coverImage",
            "runtime",
            "countryOfOrigin",
            "releaseDateYear"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("name"))
          )
          .include("studios", (s) =>
            s.include("studio", (st) => st.select("name"))
          )
      )
      .all()

    const filtered = isPeriodFiltered
      ? entries.filter((e) => {
          const d = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt)
          return isDateInRange(d, start, end)
        })
      : entries
    return { isPeriodFiltered, filtered }
  }

  private initMovieAcc() {
    const completedCount = 0
    const watchingCount = 0
    const planningCount = 0
    const droppedCount = 0
    const totalMinutes = 0
    const scores: number[] = []
    const allScores: (number | null)[] = []
    const statusCounts: Record<string, number> = {}
    const countryCounts: Record<string, number> = {}
    const releaseYearMap: Record<
      number,
      { titles: number; scores: number[]; minutes: number }
    > = {}
    const activityYearMap: Record<
      number,
      { titles: number; scores: number[]; minutes: number }
    > = {}
    const genreMap: Record<
      string,
      { count: number; scores: number[]; minutes: number }
    > = {}
    const studioMap: Record<string, { count: number; scores: number[] }> = {}
    const monthlyActivityMap: Record<string, number> = {}
    const weeklyActivityMap: Record<string, number> = {}
    const dayOfWeekMap: Record<number, number> = {}

    const lengthBuckets: Record<string, number> = {
      "Under 90m": 0,
      "Standard (90–120m)": 0,
      "Long (120–150m)": 0,
      "Epic (150m+)": 0,
    }

    return {
      completedCount,
      watchingCount,
      planningCount,
      droppedCount,
      totalMinutes,
      scores,
      allScores,
      statusCounts,
      countryCounts,
      releaseYearMap,
      activityYearMap,
      genreMap,
      studioMap,
      monthlyActivityMap,
      weeklyActivityMap,
      dayOfWeekMap,
      lengthBuckets,
    }
  }

  private stepMovieAcc(
    e: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchMovieStatsEntries>
    >["filtered"][number],
    acc: ReturnType<typeof MediaStatsService.prototype.initMovieAcc>
  ) {
    acc.statusCounts[e.status] = (acc.statusCounts[e.status] ?? 0) + 1
    if (e.status === "COMPLETED") acc.completedCount++
    else if (e.status === "IN_PROGRESS") acc.watchingCount++
    else if (e.status === "PLANNED") acc.planningCount++
    else if (e.status === "DROPPED") acc.droppedCount++

    const movie = e.movie
    const runtime =
      movie?.runtime && movie.runtime > 0
        ? movie.runtime
        : BOREALIS_LIST_STATS.MOVIE_STATS_RUNTIME_MINUTES
    const entryMinutes =
      (e.status === "COMPLETED" ? 1 : 0) * runtime * (e.rewatched + 1)
    acc.totalMinutes += entryMinutes

    acc.allScores.push(e.score)
    if (typeof e.score === "number" && e.score > 0) acc.scores.push(e.score)

    const country = movie?.countryOfOrigin || "US"
    acc.countryCounts[country] = (acc.countryCounts[country] ?? 0) + 1

    if (runtime < BOREALIS_LIST_STATS.MOVIE_SHORT_MINUTES)
      acc.lengthBuckets["Under 90m"] = (acc.lengthBuckets["Under 90m"] ?? 0) + 1
    else if (runtime <= BOREALIS_LIST_STATS.MOVIE_MEDIUM_MINUTES)
      acc.lengthBuckets["Standard (90–120m)"] =
        (acc.lengthBuckets["Standard (90–120m)"] ?? 0) + 1
    else if (runtime <= BOREALIS_LIST_STATS.MOVIE_LONG_MINUTES)
      acc.lengthBuckets["Long (120–150m)"] =
        (acc.lengthBuckets["Long (120–150m)"] ?? 0) + 1
    else
      acc.lengthBuckets["Epic (150m+)"] =
        (acc.lengthBuckets["Epic (150m+)"] ?? 0) + 1

    const entryDate = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt)
    recordActivityBuckets(
      entryDate,
      e.score,
      entryMinutes,
      movie?.releaseDateYear,
      acc.releaseYearMap,
      acc.activityYearMap,
      acc.monthlyActivityMap,
      acc.weeklyActivityMap,
      acc.dayOfWeekMap
    )
    const studioNames = Array.from(
      new Set(
        (
          (movie?.studios || []) as Array<{
            studio?: { name?: string } | null
            name?: string
          }>
        )
          .map((st) => (st.studio?.name || st.name || "").trim())
          .filter(Boolean)
      )
    )
    recordGenreAndCreatorMaps(
      movie?.genres as Array<{
        name?: string | null
        genre?: { name?: string | null } | null
      }>,
      studioNames,
      e.score,
      entryMinutes,
      acc.genreMap,
      acc.studioMap
    )
  }
  private accumulateMovieStats(
    filtered: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchMovieStatsEntries>
    >["filtered"]
  ) {
    const acc = this.initMovieAcc()
    for (const e of filtered) {
      this.stepMovieAcc(e, acc)
    }
    return acc
  }

  private async computeMovieStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<MediaStatsResponse> {
    const { isPeriodFiltered, filtered } = await this.fetchMovieStatsEntries(
      userId,
      isOwner,
      period
    )
    const {
      completedCount,
      watchingCount,
      planningCount,
      droppedCount,
      totalMinutes,
      scores,
      allScores,
      statusCounts,
      countryCounts,
      releaseYearMap,
      activityYearMap,
      genreMap,
      studioMap,
      monthlyActivityMap,
      weeklyActivityMap,
      dayOfWeekMap,
      lengthBuckets,
    } = this.accumulateMovieStats(filtered)
    const { mean, stdDev } = calculateMeanAndStdDev(scores)
    const scoreDist = buildScoreDistribution(allScores)
    const totalCount = filtered.length
    const { weeklyActivity, dayOfWeekActivity } = buildWeeklyAndDailyActivity(
      weeklyActivityMap,
      dayOfWeekMap
    )

    return {
      mediaType: "movie",
      isPeriodFiltered,
      period,
      overview: {
        totalCount,
        completedCount,
        currentCount: watchingCount,
        planningCount,
        onHoldCount: 0,
        droppedCount,
        totalUnits: completedCount,
        totalTimeMinutes: totalMinutes,
        daysConsumed:
          Math.round(
            (totalMinutes / BOREALIS_TIME.MINUTES_PER_DAY) *
              BOREALIS_MATH.ONE_DECIMAL_FACTOR
          ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
        daysPlanned:
          Math.round(
            ((planningCount * BOREALIS_LIST_STATS.MOVIE_STATS_RUNTIME_MINUTES) /
              BOREALIS_TIME.MINUTES_PER_DAY) *
              BOREALIS_MATH.ONE_DECIMAL_FACTOR
          ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
        meanScore: mean,
        standardDeviation: stdDev,
        scoredCount: scores.length,
      },
      scoreDistribution: scoreDist,
      lengthDistribution: Object.entries(lengthBuckets).map(
        ([label, count]) => ({
          label,
          count,
          description: label,
        })
      ),
      formatDistribution: [
        { name: "MOVIE", count: totalCount, percentage: 100 },
      ],
      statusDistribution: buildDistribution(statusCounts, totalCount),
      countryDistribution: buildDistribution(countryCounts, totalCount),
      releaseYearGraph: formatYearGraph(releaseYearMap),
      activityYearGraph: formatYearGraph(activityYearMap),
      topGenres: formatTopGenres(
        genreMap,
        BOREALIS_USER_STATS.TOP_ITEMS_LIMIT_25
      ),
      topCreators: formatTopCreators(
        studioMap,
        BOREALIS_USER_STATS.TOP_ITEMS_LIMIT_30
      ),
      monthlyActivity: formatMonthlyActivity(monthlyActivityMap),
      weeklyActivity,
      dayOfWeekActivity,
    }
  }

  public async getMovieStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<MediaStatsResponse> {
    const cacheKey = await this.buildStatsCacheKey(
      userId,
      "movie",
      isOwner,
      period
    )

    return cache.getOrSet(
      cacheKey,
      () => this.computeMovieStats(userId, isOwner, period),
      CACHE_TTL.ONE_DAY_SECONDS
    )
  }

  /**
   * Calculates comprehensive stats for user's tv list.
   */
  private async fetchTvStatsEntries(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ) {
    const { start, end } = resolveDateRange(period)
    const isPeriodFiltered = Boolean(start || end)

    let q = prisma.orm.public.TvList.where({ userId })
    if (!isOwner) {
      q = q.where({ private: false })
    }

    const entries = await q
      .include("tv", (t) =>
        t
          .select(
            "id",
            "titlePrimary",
            "coverImage",
            "episodeCount",
            "averageRuntime",
            "countryOfOrigin",
            "firstAiredYear",
            "networks"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("name"))
          )
      )
      .all()

    const filtered = isPeriodFiltered
      ? entries.filter((e) => {
          const d = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt)
          return isDateInRange(d, start, end)
        })
      : entries
    return { isPeriodFiltered, filtered }
  }

  private initTvAcc() {
    const completedCount = 0
    const watchingCount = 0
    const planningCount = 0
    const onHoldCount = 0
    const droppedCount = 0
    const totalEpisodes = 0
    const totalMinutes = 0
    const scores: number[] = []
    const allScores: (number | null)[] = []
    const statusCounts: Record<string, number> = {}
    const countryCounts: Record<string, number> = {}
    const releaseYearMap: Record<
      number,
      { titles: number; scores: number[]; minutes: number }
    > = {}
    const activityYearMap: Record<
      number,
      { titles: number; scores: number[]; minutes: number }
    > = {}
    const genreMap: Record<
      string,
      { count: number; scores: number[]; minutes: number }
    > = {}
    const networkMap: Record<string, { count: number; scores: number[] }> = {}
    const monthlyActivityMap: Record<string, number> = {}
    const weeklyActivityMap: Record<string, number> = {}
    const dayOfWeekMap: Record<number, number> = {}

    return {
      completedCount,
      watchingCount,
      planningCount,
      onHoldCount,
      droppedCount,
      totalEpisodes,
      totalMinutes,
      scores,
      allScores,
      statusCounts,
      countryCounts,
      releaseYearMap,
      activityYearMap,
      genreMap,
      networkMap,
      monthlyActivityMap,
      weeklyActivityMap,
      dayOfWeekMap,
    }
  }

  private stepTvAcc(
    e: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchTvStatsEntries>
    >["filtered"][number],
    acc: ReturnType<typeof MediaStatsService.prototype.initTvAcc>
  ) {
    acc.statusCounts[e.status] = (acc.statusCounts[e.status] ?? 0) + 1
    if (e.status === "COMPLETED") acc.completedCount++
    else if (e.status === "IN_PROGRESS") acc.watchingCount++
    else if (e.status === "PLANNED") acc.planningCount++
    else if (e.status === "ON_HOLD") acc.onHoldCount++
    else if (e.status === "DROPPED") acc.droppedCount++

    const progress = e.progress || 0
    acc.totalEpisodes += progress * (e.rewatched + 1)
    const tv = e.tv
    const runtime =
      tv?.averageRuntime || BOREALIS_TIME.DEFAULT_TV_EPISODE_MINUTES
    const entryMinutes = progress * runtime * (e.rewatched + 1)
    acc.totalMinutes += entryMinutes

    acc.allScores.push(e.score)
    if (typeof e.score === "number" && e.score > 0) acc.scores.push(e.score)

    const country = tv?.countryOfOrigin || "US"
    acc.countryCounts[country] = (acc.countryCounts[country] ?? 0) + 1

    if (tv?.firstAiredYear) {
      const y = tv.firstAiredYear
      let node = acc.releaseYearMap[y]
      if (!node) {
        node = { titles: 0, scores: [], minutes: 0 }
        acc.releaseYearMap[y] = node
      }
      node.titles++
      node.minutes += entryMinutes
      if (typeof e.score === "number" && e.score > 0) node.scores.push(e.score)
    }

    const entryDate = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt)
    const actYear = entryDate.getUTCFullYear()
    let actNode = acc.activityYearMap[actYear]
    if (!actNode) {
      actNode = { titles: 0, scores: [], minutes: 0 }
      acc.activityYearMap[actYear] = actNode
    }
    actNode.titles++
    actNode.minutes += entryMinutes
    if (typeof e.score === "number" && e.score > 0) actNode.scores.push(e.score)

    const monthKey = `${entryDate.getUTCFullYear()}-${entryDate.getUTCMonth() + 1}`
    acc.monthlyActivityMap[monthKey] =
      (acc.monthlyActivityMap[monthKey] ?? 0) + 1

    const weekNum = getISOWeekNumber(entryDate)
    const weekKey = `${entryDate.getUTCFullYear()}-${weekNum}`
    acc.weeklyActivityMap[weekKey] = (acc.weeklyActivityMap[weekKey] ?? 0) + 1
    acc.dayOfWeekMap[entryDate.getUTCDay()] =
      (acc.dayOfWeekMap[entryDate.getUTCDay()] ?? 0) + 1

    for (const g of (tv?.genres || []) as Array<{
      genre?: { id?: number; name?: string } | null
      studio?: { id?: number; name?: string } | null
      person?: { id?: number; namePrimary?: string } | null
      id?: number
      name?: string
      namePrimary?: string
    }>) {
      const gName = g?.genre?.name || g?.name
      if (!gName) continue
      let gNode = acc.genreMap[gName]
      if (!gNode) {
        gNode = { count: 0, scores: [], minutes: 0 }
        acc.genreMap[gName] = gNode
      }
      gNode.count++
      gNode.minutes += entryMinutes
      if (typeof e.score === "number" && e.score > 0) gNode.scores.push(e.score)
    }

    for (const net of tv?.networks || []) {
      if (!net) continue
      let nNode = acc.networkMap[net]
      if (!nNode) {
        nNode = { count: 0, scores: [] }
        acc.networkMap[net] = nNode
      }
      nNode.count++
      if (typeof e.score === "number" && e.score > 0) nNode.scores.push(e.score)
    }
  }

  private accumulateTvStats(
    filtered: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchTvStatsEntries>
    >["filtered"]
  ) {
    const acc = this.initTvAcc()
    for (const e of filtered) {
      this.stepTvAcc(e, acc)
    }
    return acc
  }

  private buildTvLengthDistribution(
    filtered: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchTvStatsEntries>
    >["filtered"]
  ): LengthBucketItem[] {
    return [
      {
        label: "Mini-Series (1–6 eps)",
        count: filtered.filter(
          (i) =>
            ((i.tv?.episodeCount ?? 0) || i.progress) <=
            BOREALIS_USER_STATS.TV_SHORT_SEASONS_EPISODES
        ).length,
        description: "1-6 episodes",
      },
      {
        label: "Standard Season (7–13 eps)",
        count: filtered.filter(
          (i) =>
            ((i.tv?.episodeCount ?? 0) || i.progress) >
              BOREALIS_USER_STATS.TV_SHORT_SEASONS_EPISODES &&
            ((i.tv?.episodeCount ?? 0) || i.progress) <=
              BOREALIS_LIST_STATS.ANIME_SHORT_EPISODES
        ).length,
        description: "7-13 episodes",
      },
      {
        label: "Full Season (14–24 eps)",
        count: filtered.filter(
          (i) =>
            ((i.tv?.episodeCount ?? 0) || i.progress) >
              BOREALIS_LIST_STATS.ANIME_SHORT_EPISODES &&
            ((i.tv?.episodeCount ?? 0) || i.progress) <=
              BOREALIS_USER_STATS.TV_MEDIUM_SEASONS_EPISODES
        ).length,
        description: "14-24 episodes",
      },
      {
        label: "Multi-Season (25+ eps)",
        count: filtered.filter(
          (i) =>
            ((i.tv?.episodeCount ?? 0) || i.progress) >
            BOREALIS_USER_STATS.TV_MEDIUM_SEASONS_EPISODES
        ).length,
        description: "25+ episodes",
      },
    ]
  }

  private async computeTvStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<MediaStatsResponse> {
    const { isPeriodFiltered, filtered } = await this.fetchTvStatsEntries(
      userId,
      isOwner,
      period
    )
    const {
      completedCount,
      watchingCount,
      planningCount,
      onHoldCount,
      droppedCount,
      totalEpisodes,
      totalMinutes,
      scores,
      allScores,
      statusCounts,
      countryCounts,
      releaseYearMap,
      activityYearMap,
      genreMap,
      networkMap,
      monthlyActivityMap,
      weeklyActivityMap,
      dayOfWeekMap,
    } = this.accumulateTvStats(filtered)
    const { mean, stdDev } = calculateMeanAndStdDev(scores)
    const scoreDist = buildScoreDistribution(allScores)
    const totalCount = filtered.length

    return {
      mediaType: "tv",
      isPeriodFiltered,
      period,
      overview: {
        totalCount,
        completedCount,
        currentCount: watchingCount,
        planningCount,
        onHoldCount,
        droppedCount,
        totalUnits: totalEpisodes,
        totalTimeMinutes: totalMinutes,
        daysConsumed:
          Math.round(
            (totalMinutes / BOREALIS_TIME.MINUTES_PER_DAY) *
              BOREALIS_MATH.ONE_DECIMAL_FACTOR
          ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
        daysPlanned:
          Math.round(
            ((planningCount *
              BOREALIS_TIME.DEFAULT_TV_EPISODE_MINUTES *
              BOREALIS_USER_STATS.TV_PLANNED_EPISODES_ESTIMATE) /
              BOREALIS_TIME.MINUTES_PER_DAY) *
              BOREALIS_MATH.ONE_DECIMAL_FACTOR
          ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
        meanScore: mean,
        standardDeviation: stdDev,
        scoredCount: scores.length,
      },
      scoreDistribution: scoreDist,
      lengthDistribution: this.buildTvLengthDistribution(filtered),
      formatDistribution: [
        { name: "SERIES", count: totalCount, percentage: 100 },
      ],
      statusDistribution: buildDistribution(statusCounts, totalCount),
      countryDistribution: buildDistribution(countryCounts, totalCount),
      releaseYearGraph: formatYearGraph(releaseYearMap),
      activityYearGraph: formatYearGraph(activityYearMap),
      topGenres: formatTopGenres(genreMap, BOREALIS_MATH.TOP_GENRES_LIMIT),
      topCreators: formatTopCreators(
        networkMap,
        BOREALIS_USER_STATS.TOP_ITEMS_LIMIT_30
      ),
      monthlyActivity: formatMonthlyActivity(monthlyActivityMap),
      weeklyActivity: buildWeeklyAndDailyActivity(
        weeklyActivityMap,
        dayOfWeekMap
      ).weeklyActivity,
      dayOfWeekActivity: buildWeeklyAndDailyActivity(
        weeklyActivityMap,
        dayOfWeekMap
      ).dayOfWeekActivity,
    }
  }

  public async getTvStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<MediaStatsResponse> {
    const cacheKey = await this.buildStatsCacheKey(
      userId,
      "tv",
      isOwner,
      period
    )

    return cache.getOrSet(
      cacheKey,
      () => this.computeTvStats(userId, isOwner, period),
      CACHE_TTL.ONE_DAY_SECONDS
    )
  }

  /**
   * Calculates comprehensive stats for user's game list.
   */
  private async fetchGameStatsEntries(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ) {
    const { start, end } = resolveDateRange(period)
    const isPeriodFiltered = Boolean(start || end)

    let q = prisma.orm.public.GameList.where({ userId })
    if (!isOwner) {
      q = q.where({ private: false })
    }

    const entries = await q
      .include("game", (g) =>
        g
          .select(
            "id",
            "titlePrimary",
            "coverImage",
            "platforms",
            "developers",
            "publishers",
            "releaseDateYear"
          )
          .include("genres", (ge) =>
            ge.include("genre", (g) => g.select("name"))
          )
      )
      .all()

    const filtered = isPeriodFiltered
      ? entries.filter((e) => {
          const d = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt)
          return isDateInRange(d, start, end)
        })
      : entries
    return { isPeriodFiltered, filtered }
  }

  private initGameAcc() {
    const completedCount = 0
    const playingCount = 0
    const planningCount = 0
    const onHoldCount = 0
    const droppedCount = 0
    const totalPlaytimeHours = 0
    const scores: number[] = []
    const allScores: (number | null)[] = []
    const statusCounts: Record<string, number> = {}
    const platformCounts: Record<string, number> = {}
    const releaseYearMap: Record<
      number,
      { titles: number; scores: number[]; minutes: number }
    > = {}
    const activityYearMap: Record<
      number,
      { titles: number; scores: number[]; minutes: number }
    > = {}
    const genreMap: Record<
      string,
      { count: number; scores: number[]; minutes: number }
    > = {}
    const devMap: Record<string, { count: number; scores: number[] }> = {}
    const monthlyActivityMap: Record<string, number> = {}
    const weeklyActivityMap: Record<string, number> = {}
    const dayOfWeekMap: Record<number, number> = {}

    return {
      completedCount,
      playingCount,
      planningCount,
      onHoldCount,
      droppedCount,
      totalPlaytimeHours,
      scores,
      allScores,
      statusCounts,
      platformCounts,
      releaseYearMap,
      activityYearMap,
      genreMap,
      devMap,
      monthlyActivityMap,
      weeklyActivityMap,
      dayOfWeekMap,
    }
  }

  private stepGameAcc(
    e: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchGameStatsEntries>
    >["filtered"][number],
    acc: ReturnType<typeof MediaStatsService.prototype.initGameAcc>
  ) {
    acc.statusCounts[e.status] = (acc.statusCounts[e.status] ?? 0) + 1
    if (e.status === "COMPLETED") acc.completedCount++
    else if (e.status === "IN_PROGRESS") acc.playingCount++
    else if (e.status === "PLANNED") acc.planningCount++
    else if (e.status === "ON_HOLD") acc.onHoldCount++
    else if (e.status === "DROPPED") acc.droppedCount++

    const hours = e.progress || 0
    acc.totalPlaytimeHours += hours
    const entryMinutes = hours * TIME.MINUTES_PER_HOUR

    acc.allScores.push(e.score)
    if (typeof e.score === "number" && e.score > 0) acc.scores.push(e.score)

    const game = e.game
    for (const p of game?.platforms || []) {
      acc.platformCounts[p] = (acc.platformCounts[p] ?? 0) + 1
    }

    if (game?.releaseDateYear) {
      const y = game.releaseDateYear
      let node = acc.releaseYearMap[y]
      if (!node) {
        node = { titles: 0, scores: [], minutes: 0 }
        acc.releaseYearMap[y] = node
      }
      node.titles++
      node.minutes += entryMinutes
      if (typeof e.score === "number" && e.score > 0) node.scores.push(e.score)
    }

    const entryDate = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt)
    const actYear = entryDate.getUTCFullYear()
    let actNode = acc.activityYearMap[actYear]
    if (!actNode) {
      actNode = { titles: 0, scores: [], minutes: 0 }
      acc.activityYearMap[actYear] = actNode
    }
    actNode.titles++
    actNode.minutes += entryMinutes
    if (typeof e.score === "number" && e.score > 0) actNode.scores.push(e.score)

    const monthKey = `${entryDate.getUTCFullYear()}-${entryDate.getUTCMonth() + 1}`
    acc.monthlyActivityMap[monthKey] =
      (acc.monthlyActivityMap[monthKey] ?? 0) + 1

    const weekNum = getISOWeekNumber(entryDate)
    const weekKey = `${entryDate.getUTCFullYear()}-${weekNum}`
    acc.weeklyActivityMap[weekKey] = (acc.weeklyActivityMap[weekKey] ?? 0) + 1
    acc.dayOfWeekMap[entryDate.getUTCDay()] =
      (acc.dayOfWeekMap[entryDate.getUTCDay()] ?? 0) + 1

    for (const g of (game?.genres || []) as Array<{
      genre?: { id?: number; name?: string } | null
      studio?: { id?: number; name?: string } | null
      person?: { id?: number; namePrimary?: string } | null
      id?: number
      name?: string
      namePrimary?: string
    }>) {
      const gName = g?.genre?.name || g?.name
      if (!gName) continue
      let gNode = acc.genreMap[gName]
      if (!gNode) {
        gNode = { count: 0, scores: [], minutes: 0 }
        acc.genreMap[gName] = gNode
      }
      gNode.count++
      gNode.minutes += entryMinutes
      if (typeof e.score === "number" && e.score > 0) gNode.scores.push(e.score)
    }

    for (const d of game?.developers || []) {
      if (!d) continue
      let dNode = acc.devMap[d]
      if (!dNode) {
        dNode = { count: 0, scores: [] }
        acc.devMap[d] = dNode
      }
      dNode.count++
      if (typeof e.score === "number" && e.score > 0) dNode.scores.push(e.score)
    }
  }

  private accumulateGameStats(
    filtered: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchGameStatsEntries>
    >["filtered"]
  ) {
    const acc = this.initGameAcc()
    for (const e of filtered) {
      this.stepGameAcc(e, acc)
    }
    return acc
  }

  private buildGameLengthDistribution(
    filtered: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchGameStatsEntries>
    >["filtered"]
  ): LengthBucketItem[] {
    return [
      {
        label: "Quick (<10 hrs)",
        count: filtered.filter(
          (i) => (i.progress || 0) < BOREALIS_LIST_STATS.GAME_SHORT_HOURS
        ).length,
        description: "<10 hours",
      },
      {
        label: "Regular (10–30 hrs)",
        count: filtered.filter(
          (i) =>
            (i.progress || 0) >= BOREALIS_LIST_STATS.GAME_SHORT_HOURS &&
            (i.progress || 0) <= BOREALIS_USER_STATS.GAME_STANDARD_MAX_HOURS
        ).length,
        description: "10-30 hours",
      },
      {
        label: "Deep (30–80 hrs)",
        count: filtered.filter(
          (i) =>
            (i.progress || 0) > BOREALIS_USER_STATS.GAME_STANDARD_MAX_HOURS &&
            (i.progress || 0) <= BOREALIS_LIST_STATS.MANGA_MEDIUM_CHAPTERS
        ).length,
        description: "30-80 hours",
      },
      {
        label: "Massive (80+ hrs)",
        count: filtered.filter(
          (i) => (i.progress || 0) > BOREALIS_LIST_STATS.MANGA_MEDIUM_CHAPTERS
        ).length,
        description: "80+ hours",
      },
    ]
  }

  private async computeGameStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<MediaStatsResponse> {
    const { isPeriodFiltered, filtered } = await this.fetchGameStatsEntries(
      userId,
      isOwner,
      period
    )
    const {
      completedCount,
      playingCount,
      planningCount,
      onHoldCount,
      droppedCount,
      totalPlaytimeHours,
      scores,
      allScores,
      statusCounts,
      platformCounts,
      releaseYearMap,
      activityYearMap,
      genreMap,
      devMap,
      monthlyActivityMap,
      weeklyActivityMap,
      dayOfWeekMap,
    } = this.accumulateGameStats(filtered)
    const { mean, stdDev } = calculateMeanAndStdDev(scores)
    const scoreDist = buildScoreDistribution(allScores)
    const totalCount = filtered.length

    return {
      mediaType: "game",
      isPeriodFiltered,
      period,
      overview: {
        totalCount,
        completedCount,
        currentCount: playingCount,
        planningCount,
        onHoldCount,
        droppedCount,
        totalUnits: totalPlaytimeHours,
        totalTimeMinutes: totalPlaytimeHours * TIME.MINUTES_PER_HOUR,
        daysConsumed:
          Math.round(
            ((totalPlaytimeHours * TIME.MINUTES_PER_HOUR) /
              BOREALIS_TIME.MINUTES_PER_DAY) *
              BOREALIS_MATH.ONE_DECIMAL_FACTOR
          ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
        daysPlanned:
          Math.round(
            ((planningCount *
              BOREALIS_LIST_STATS.GAME_COMPLETION_HOURS *
              TIME.MINUTES_PER_HOUR) /
              BOREALIS_TIME.MINUTES_PER_DAY) *
              BOREALIS_MATH.ONE_DECIMAL_FACTOR
          ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
        meanScore: mean,
        standardDeviation: stdDev,
        scoredCount: scores.length,
      },
      scoreDistribution: scoreDist,
      lengthDistribution: this.buildGameLengthDistribution(filtered),
      formatDistribution: buildDistribution(platformCounts, totalCount),
      statusDistribution: buildDistribution(statusCounts, totalCount),
      countryDistribution: [],
      releaseYearGraph: formatYearGraph(releaseYearMap),
      activityYearGraph: formatYearGraph(activityYearMap),
      topGenres: formatTopGenres(genreMap, BOREALIS_MATH.TOP_GENRES_LIMIT),
      topCreators: Object.entries(devMap)
        .map(([name, data]) => ({
          name,
          count: data.count,
          meanScore:
            data.scores.length > 0
              ? Math.round(
                  (data.scores.reduce((a, b) => a + b, 0) /
                    data.scores.length) *
                    BOREALIS_MATH.ONE_DECIMAL_FACTOR
                ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR
              : 0,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, BOREALIS_USER_STATS.TOP_ITEMS_LIMIT_30),
      monthlyActivity: formatMonthlyActivity(monthlyActivityMap),
      weeklyActivity: buildWeeklyAndDailyActivity(
        weeklyActivityMap,
        dayOfWeekMap
      ).weeklyActivity,
      dayOfWeekActivity: buildWeeklyAndDailyActivity(
        weeklyActivityMap,
        dayOfWeekMap
      ).dayOfWeekActivity,
    }
  }

  public async getGameStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<MediaStatsResponse> {
    const cacheKey = await this.buildStatsCacheKey(
      userId,
      "game",
      isOwner,
      period
    )

    return cache.getOrSet(
      cacheKey,
      () => this.computeGameStats(userId, isOwner, period),
      CACHE_TTL.ONE_DAY_SECONDS
    )
  }

  /**
   * Calculates comprehensive stats for user's book list.
   */
  private async fetchBookStatsEntries(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ) {
    const { start, end } = resolveDateRange(period)
    const isPeriodFiltered = Boolean(start || end)

    let q = prisma.orm.public.BookList.where({ userId })
    if (!isOwner) {
      q = q.where({ private: false })
    }

    const entries = await q
      .include("book", (b) =>
        b
          .select(
            "id",
            "titlePrimary",
            "coverImage",
            "pageCount",
            "authors",
            "publishers",
            "releaseDateYear"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("name"))
          )
      )
      .all()

    const filtered = isPeriodFiltered
      ? entries.filter((e) => {
          const d = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt)
          return isDateInRange(d, start, end)
        })
      : entries
    return { isPeriodFiltered, filtered }
  }

  private initBookAcc() {
    const completedCount = 0
    const readingCount = 0
    const planningCount = 0
    const onHoldCount = 0
    const droppedCount = 0
    const totalPages = 0
    const totalMinutes = 0
    const scores: number[] = []
    const allScores: (number | null)[] = []
    const statusCounts: Record<string, number> = {}
    const releaseYearMap: Record<
      number,
      { titles: number; scores: number[]; minutes: number }
    > = {}
    const activityYearMap: Record<
      number,
      { titles: number; scores: number[]; minutes: number }
    > = {}
    const genreMap: Record<
      string,
      { count: number; scores: number[]; minutes: number }
    > = {}
    const authorMap: Record<string, { count: number; scores: number[] }> = {}
    const monthlyActivityMap: Record<string, number> = {}
    const weeklyActivityMap: Record<string, number> = {}
    const dayOfWeekMap: Record<number, number> = {}

    return {
      completedCount,
      readingCount,
      planningCount,
      onHoldCount,
      droppedCount,
      totalPages,
      totalMinutes,
      scores,
      allScores,
      statusCounts,
      releaseYearMap,
      activityYearMap,
      genreMap,
      authorMap,
      monthlyActivityMap,
      weeklyActivityMap,
      dayOfWeekMap,
    }
  }

  private stepBookAcc(
    e: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchBookStatsEntries>
    >["filtered"][number],
    acc: ReturnType<typeof MediaStatsService.prototype.initBookAcc>
  ) {
    acc.statusCounts[e.status] = (acc.statusCounts[e.status] ?? 0) + 1
    if (e.status === "COMPLETED") acc.completedCount++
    else if (e.status === "IN_PROGRESS") acc.readingCount++
    else if (e.status === "PLANNED") acc.planningCount++
    else if (e.status === "ON_HOLD") acc.onHoldCount++
    else if (e.status === "DROPPED") acc.droppedCount++

    const book = e.book
    const pages =
      e.progressPages ||
      (e.status === "COMPLETED"
        ? book?.pageCount || BOREALIS_USER_STATS.BOOK_STATS_DEFAULT_PAGES
        : 0)
    acc.totalPages += pages * (e.reread + 1)
    const entryMinutes = Math.round(
      pages * BOREALIS_USER_STATS.BOOK_STATS_PAGE_MINUTES * (e.reread + 1)
    )
    acc.totalMinutes += entryMinutes

    acc.allScores.push(e.score)
    if (typeof e.score === "number" && e.score > 0) acc.scores.push(e.score)

    if (book?.releaseDateYear) {
      const y = book.releaseDateYear
      let node = acc.releaseYearMap[y]
      if (!node) {
        node = { titles: 0, scores: [], minutes: 0 }
        acc.releaseYearMap[y] = node
      }
      node.titles++
      node.minutes += entryMinutes
      if (typeof e.score === "number" && e.score > 0) node.scores.push(e.score)
    }

    const entryDate = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt)
    const actYear = entryDate.getUTCFullYear()
    let actNode = acc.activityYearMap[actYear]
    if (!actNode) {
      actNode = { titles: 0, scores: [], minutes: 0 }
      acc.activityYearMap[actYear] = actNode
    }
    actNode.titles++
    actNode.minutes += entryMinutes
    if (typeof e.score === "number" && e.score > 0) actNode.scores.push(e.score)

    const monthKey = `${entryDate.getUTCFullYear()}-${entryDate.getUTCMonth() + 1}`
    acc.monthlyActivityMap[monthKey] =
      (acc.monthlyActivityMap[monthKey] ?? 0) + 1

    const weekNum = getISOWeekNumber(entryDate)
    const weekKey = `${entryDate.getUTCFullYear()}-${weekNum}`
    acc.weeklyActivityMap[weekKey] = (acc.weeklyActivityMap[weekKey] ?? 0) + 1
    acc.dayOfWeekMap[entryDate.getUTCDay()] =
      (acc.dayOfWeekMap[entryDate.getUTCDay()] ?? 0) + 1

    for (const g of (book?.genres || []) as Array<{
      genre?: { id?: number; name?: string } | null
      studio?: { id?: number; name?: string } | null
      person?: { id?: number; namePrimary?: string } | null
      id?: number
      name?: string
      namePrimary?: string
    }>) {
      const gName = g?.genre?.name || g?.name
      if (!gName) continue
      let gNode = acc.genreMap[gName]
      if (!gNode) {
        gNode = { count: 0, scores: [], minutes: 0 }
        acc.genreMap[gName] = gNode
      }
      gNode.count++
      gNode.minutes += entryMinutes
      if (typeof e.score === "number" && e.score > 0) gNode.scores.push(e.score)
    }

    for (const a of book?.authors || []) {
      if (!a) continue
      let aNode = acc.authorMap[a]
      if (!aNode) {
        aNode = { count: 0, scores: [] }
        acc.authorMap[a] = aNode
      }
      aNode.count++
      if (typeof e.score === "number" && e.score > 0) aNode.scores.push(e.score)
    }
  }

  private accumulateBookStats(
    filtered: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchBookStatsEntries>
    >["filtered"]
  ) {
    const acc = this.initBookAcc()
    for (const e of filtered) {
      this.stepBookAcc(e, acc)
    }
    return acc
  }

  private buildBookLengthDistribution(
    filtered: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchBookStatsEntries>
    >["filtered"]
  ): LengthBucketItem[] {
    return [
      {
        label: "Novella (<200 pages)",
        count: filtered.filter(
          (i) =>
            (i.book?.pageCount || BOREALIS_LIST_STATS.BOOK_DEFAULT_PAGES) <
            BOREALIS_LIST_STATS.BOOK_SHORT_MAX_PAGES
        ).length,
        description: "<200 pages",
      },
      {
        label: "Regular (200–400 pages)",
        count: filtered.filter(
          (i) =>
            (i.book?.pageCount || BOREALIS_LIST_STATS.BOOK_DEFAULT_PAGES) >=
              BOREALIS_LIST_STATS.BOOK_SHORT_MAX_PAGES &&
            (i.book?.pageCount || BOREALIS_LIST_STATS.BOOK_DEFAULT_PAGES) <=
              BOREALIS_LIST_STATS.BOOK_REGULAR_MAX_PAGES
        ).length,
        description: "200-400 pages",
      },
      {
        label: "Thick (400–700 pages)",
        count: filtered.filter(
          (i) =>
            (i.book?.pageCount || BOREALIS_LIST_STATS.BOOK_DEFAULT_PAGES) >
              BOREALIS_LIST_STATS.BOOK_REGULAR_MAX_PAGES &&
            (i.book?.pageCount || BOREALIS_LIST_STATS.BOOK_DEFAULT_PAGES) <=
              BOREALIS_LIST_STATS.BOOK_THICK_MAX_PAGES
        ).length,
        description: "400-700 pages",
      },
      {
        label: "Epic (700+ pages)",
        count: filtered.filter(
          (i) =>
            (i.book?.pageCount || BOREALIS_LIST_STATS.BOOK_DEFAULT_PAGES) >
            BOREALIS_LIST_STATS.BOOK_THICK_MAX_PAGES
        ).length,
        description: "700+ pages",
      },
    ]
  }

  private async computeBookStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<MediaStatsResponse> {
    const { isPeriodFiltered, filtered } = await this.fetchBookStatsEntries(
      userId,
      isOwner,
      period
    )
    const {
      completedCount,
      readingCount,
      planningCount,
      onHoldCount,
      droppedCount,
      totalPages,
      totalMinutes,
      scores,
      allScores,
      statusCounts,
      releaseYearMap,
      activityYearMap,
      genreMap,
      authorMap,
      monthlyActivityMap,
      weeklyActivityMap,
      dayOfWeekMap,
    } = this.accumulateBookStats(filtered)
    const { mean, stdDev } = calculateMeanAndStdDev(scores)
    const scoreDist = buildScoreDistribution(allScores)
    const totalCount = filtered.length

    return {
      mediaType: "book",
      isPeriodFiltered,
      period,
      overview: {
        totalCount,
        completedCount,
        currentCount: readingCount,
        planningCount,
        onHoldCount,
        droppedCount,
        totalUnits: totalPages,
        totalTimeMinutes: totalMinutes,
        daysConsumed:
          Math.round(
            (totalMinutes / BOREALIS_TIME.MINUTES_PER_DAY) *
              BOREALIS_MATH.ONE_DECIMAL_FACTOR
          ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
        daysPlanned:
          Math.round(
            ((planningCount *
              BOREALIS_USER_STATS.BOOK_STATS_DEFAULT_PAGES *
              BOREALIS_USER_STATS.BOOK_STATS_PAGE_MINUTES) /
              BOREALIS_TIME.MINUTES_PER_DAY) *
              BOREALIS_MATH.ONE_DECIMAL_FACTOR
          ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
        meanScore: mean,
        standardDeviation: stdDev,
        scoredCount: scores.length,
      },
      scoreDistribution: scoreDist,
      lengthDistribution: this.buildBookLengthDistribution(filtered),
      formatDistribution: [
        { name: "BOOK", count: totalCount, percentage: 100 },
      ],
      statusDistribution: buildDistribution(statusCounts, totalCount),
      countryDistribution: [],
      releaseYearGraph: formatYearGraph(releaseYearMap),
      activityYearGraph: formatYearGraph(activityYearMap),
      topGenres: formatTopGenres(genreMap, BOREALIS_MATH.TOP_GENRES_LIMIT),
      topCreators: formatTopCreators(
        authorMap,
        BOREALIS_USER_STATS.TOP_ITEMS_LIMIT_30
      ),
      monthlyActivity: formatMonthlyActivity(monthlyActivityMap),
      weeklyActivity: buildWeeklyAndDailyActivity(
        weeklyActivityMap,
        dayOfWeekMap
      ).weeklyActivity,
      dayOfWeekActivity: buildWeeklyAndDailyActivity(
        weeklyActivityMap,
        dayOfWeekMap
      ).dayOfWeekActivity,
    }
  }

  public async getBookStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<MediaStatsResponse> {
    const cacheKey = await this.buildStatsCacheKey(
      userId,
      "book",
      isOwner,
      period
    )

    return cache.getOrSet(
      cacheKey,
      () => this.computeBookStats(userId, isOwner, period),
      CACHE_TTL.ONE_DAY_SECONDS
    )
  }

  /**
   * Calculates comprehensive stats for user's music list.
   */
  private async fetchMusicStatsEntries(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ) {
    const { start, end } = resolveDateRange(period)
    const isPeriodFiltered = Boolean(start || end)

    let q = prisma.orm.public.MusicList.where({ userId })
    if (!isOwner) {
      q = q.where({ private: false })
    }

    const entries = await q
      .include("music", (m) =>
        m
          .select(
            "id",
            "titlePrimary",
            "coverImage",
            "duration",
            "type",
            "releaseDateYear"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("name"))
          )
      )
      .all()

    const filtered = isPeriodFiltered
      ? entries.filter((e) => {
          const d = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt)
          return isDateInRange(d, start, end)
        })
      : entries
    return { isPeriodFiltered, filtered }
  }

  private accumulateMusicStats(
    filtered: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchMusicStatsEntries>
    >["filtered"]
  ) {
    let totalPlays = 0
    let totalMinutes = 0
    const scores: number[] = []
    const allScores: (number | null)[] = []
    const statusCounts: Record<string, number> = {}
    const formatCounts: Record<string, number> = {}

    const monthlyActivityMap: Record<string, number> = {}
    const weeklyActivityMap: Record<string, number> = {}
    const dayOfWeekMap: Record<number, number> = {}

    for (const e of filtered) {
      statusCounts[e.status] = (statusCounts[e.status] ?? 0) + 1
      const plays = e.playCount || 1
      totalPlays += plays
      const music = e.music
      const durSec =
        music?.duration || BOREALIS_LIST_STATS.MUSIC_DEFAULT_SECONDS
      totalMinutes += Math.round((plays * durSec) / TIME.MINUTES_PER_HOUR)

      allScores.push(e.score)
      if (typeof e.score === "number" && e.score > 0) scores.push(e.score)

      const fmt = music?.type || "TRACK"
      formatCounts[fmt] = (formatCounts[fmt] ?? 0) + 1

      const entryDate = resolveEntryDate(
        e.completedAt,
        e.startedAt,
        e.createdAt
      )
      const monthKey = `${entryDate.getUTCFullYear()}-${entryDate.getUTCMonth() + 1}`
      monthlyActivityMap[monthKey] = (monthlyActivityMap[monthKey] ?? 0) + 1

      const weekNum = getISOWeekNumber(entryDate)
      const weekKey = `${entryDate.getUTCFullYear()}-${weekNum}`
      weeklyActivityMap[weekKey] = (weeklyActivityMap[weekKey] ?? 0) + 1
      dayOfWeekMap[entryDate.getUTCDay()] =
        (dayOfWeekMap[entryDate.getUTCDay()] ?? 0) + 1
    }

    return {
      totalPlays,
      totalMinutes,
      scores,
      allScores,
      statusCounts,
      formatCounts,
      monthlyActivityMap,
      weeklyActivityMap,
      dayOfWeekMap,
    }
  }

  private async computeMusicStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<MediaStatsResponse> {
    const { isPeriodFiltered, filtered } = await this.fetchMusicStatsEntries(
      userId,
      isOwner,
      period
    )
    const {
      totalPlays,
      totalMinutes,
      scores,
      allScores,
      statusCounts,
      formatCounts,
      monthlyActivityMap,
      weeklyActivityMap,
      dayOfWeekMap,
    } = this.accumulateMusicStats(filtered)
    const { mean, stdDev } = calculateMeanAndStdDev(scores)
    const scoreDist = buildScoreDistribution(allScores)
    const totalCount = filtered.length

    return {
      mediaType: "music",
      isPeriodFiltered,
      period,
      overview: {
        totalCount,
        completedCount: filtered.filter((i) => i.status === "COMPLETED").length,
        currentCount: filtered.filter((i) => i.status === "IN_PROGRESS").length,
        planningCount: filtered.filter((i) => i.status === "PLANNED").length,
        onHoldCount: 0,
        droppedCount: filtered.filter((i) => i.status === "DROPPED").length,
        totalUnits: totalPlays,
        totalTimeMinutes: totalMinutes,
        daysConsumed:
          Math.round(
            (totalMinutes / BOREALIS_TIME.MINUTES_PER_DAY) *
              BOREALIS_MATH.ONE_DECIMAL_FACTOR
          ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
        daysPlanned: 0,
        meanScore: mean,
        standardDeviation: stdDev,
        scoredCount: scores.length,
      },
      scoreDistribution: scoreDist,
      lengthDistribution: [],
      formatDistribution: buildDistribution(formatCounts, totalCount),
      statusDistribution: buildDistribution(statusCounts, totalCount),
      countryDistribution: [],
      releaseYearGraph: [],
      activityYearGraph: [],
      topGenres: [],
      topCreators: [],
      monthlyActivity: formatMonthlyActivity(monthlyActivityMap),
      weeklyActivity: buildWeeklyAndDailyActivity(
        weeklyActivityMap,
        dayOfWeekMap
      ).weeklyActivity,
      dayOfWeekActivity: buildWeeklyAndDailyActivity(
        weeklyActivityMap,
        dayOfWeekMap
      ).dayOfWeekActivity,
    }
  }

  public async getMusicStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<MediaStatsResponse> {
    const cacheKey = await this.buildStatsCacheKey(
      userId,
      "music",
      isOwner,
      period
    )

    return cache.getOrSet(
      cacheKey,
      () => this.computeMusicStats(userId, isOwner, period),
      CACHE_TTL.ONE_DAY_SECONDS
    )
  }

  /**
   * Calculates comprehensive stats for user's Other list.
   */
  private async fetchOtherStatsEntries(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ) {
    const { start, end } = resolveDateRange(period)
    const isPeriodFiltered = Boolean(start || end)
    let q = prisma.orm.public.OtherList.where({ userId })
    if (!isOwner) {
      q = q.where({ private: false })
    }
    const entries = await q
      .include("other", (o) =>
        o
          .select(
            "id",
            "titlePrimary",
            "format",
            "status",
            "startDateYear",
            "countryOfOrigin",
            "episodeDuration",
            "runtime",
            "duration",
            "progressFields",
            "incrementFieldKey"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
          .include("studios", (s) =>
            s.include("studio", (st) => st.select("id", "name"))
          )
      )
      .all()

    const filteredEntries = isPeriodFiltered
      ? entries.filter((e) => {
          const d = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt)
          return isDateInRange(d, start, end)
        })
      : entries
    return { isPeriodFiltered, filteredEntries }
  }
  private initOtherAcc() {
    const completedCount = 0
    const currentCount = 0
    const planningCount = 0
    const onHoldCount = 0
    const droppedCount = 0
    const totalUnits = 0
    const totalTimeMinutes = 0
    const plannedMinutes = 0

    const scores: number[] = []
    const allScores: (number | null)[] = []
    const formatCounts: Record<string, number> = {}
    const statusCounts: Record<string, number> = {}
    const countryCounts: Record<string, number> = {}
    const releaseYearMap: Record<
      number,
      { titles: number; scores: number[]; minutes: number }
    > = {}
    const activityYearMap: Record<
      number,
      { titles: number; scores: number[]; minutes: number }
    > = {}
    const genreMap: Record<
      string,
      { count: number; scores: number[]; minutes: number }
    > = {}
    const studioMap: Record<string, { count: number; scores: number[] }> = {}
    const monthlyActivityMap: Record<string, number> = {}
    const weeklyActivityMap: Record<string, number> = {}
    const dayOfWeekMap: Record<number, number> = {}

    return {
      completedCount,
      currentCount,
      planningCount,
      onHoldCount,
      droppedCount,
      totalUnits,
      totalTimeMinutes,
      plannedMinutes,
      scores,
      allScores,
      formatCounts,
      statusCounts,
      countryCounts,
      releaseYearMap,
      activityYearMap,
      genreMap,
      studioMap,
      monthlyActivityMap,
      weeklyActivityMap,
      dayOfWeekMap,
    }
  }

  private computeOtherEntryMinutes(
    item:
      | {
          episodeDuration?: number | null
          runtime?: number | null
          duration?: number | null
        }
      | null
      | undefined,
    status: string,
    activeField: { key: string; unit?: string; max?: number } | undefined,
    effectiveUnits: number,
    rewatched: number
  ) {
    const unit = activeField?.unit || ""
    let entryMinutes = 0
    if (/hour|hr/i.test(unit))
      entryMinutes = Math.round(effectiveUnits * TIME.MINUTES_PER_HOUR)
    else if (/min/i.test(unit)) entryMinutes = Math.round(effectiveUnits)
    else if (/sec/i.test(unit))
      entryMinutes = Math.round(effectiveUnits / TIME.MINUTES_PER_HOUR)
    else if (item?.episodeDuration && effectiveUnits > 0)
      entryMinutes = Math.round(effectiveUnits * item.episodeDuration)
    else if (item?.runtime && (status === "COMPLETED" || effectiveUnits > 0)) {
      entryMinutes = Math.round(
        item.runtime * Math.max(1, rewatched + (status === "COMPLETED" ? 1 : 0))
      )
    } else if (
      item?.duration &&
      (status === "COMPLETED" || effectiveUnits > 0)
    ) {
      entryMinutes = Math.round(
        (item.duration / TIME.MINUTES_PER_HOUR) *
          Math.max(1, rewatched + (status === "COMPLETED" ? 1 : 0))
      )
    }
    let plannedDelta = 0
    if ((status === "PLANNED" || status === "MAYBE") && activeField?.max) {
      if (/hour|hr/i.test(unit))
        plannedDelta = Math.round(activeField.max * TIME.MINUTES_PER_HOUR)
      else if (/min/i.test(unit)) plannedDelta = Math.round(activeField.max)
      else if (item?.episodeDuration)
        plannedDelta = Math.round(activeField.max * item.episodeDuration)
      else if (item?.runtime) plannedDelta = Math.round(item.runtime)
    }
    return { entryMinutes, plannedDelta }
  }

  private stepOtherAcc(
    e: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchOtherStatsEntries>
    >["filteredEntries"][number],
    acc: ReturnType<typeof MediaStatsService.prototype.initOtherAcc>
  ) {
    const item = e.other
    if (e.status === "COMPLETED") acc.completedCount++
    else if (e.status === "IN_PROGRESS") acc.currentCount++
    else if (e.status === "PLANNED" || e.status === "MAYBE") acc.planningCount++
    else if (e.status === "ON_HOLD") acc.onHoldCount++
    else if (e.status === "DROPPED") acc.droppedCount++

    acc.statusCounts[e.status] = (acc.statusCounts[e.status] ?? 0) + 1

    const fields: Array<{ key: string; unit?: string; max?: number }> =
      Array.isArray(item?.progressFields) ? item.progressFields : []
    const activeField =
      fields.find((f) => f.key === item?.incrementFieldKey) || fields[0]
    const pv = (
      e.progressValues && typeof e.progressValues === "object"
        ? e.progressValues
        : {}
    ) as Record<string, number>
    const rawProgress = activeField
      ? Number(pv[activeField.key] ?? 0) || 0
      : Number(Object.values(pv)[0] ?? 0) || 0

    const rewatched = Number(e.rewatched ?? 0) || 0
    const maxUnits = activeField?.max ?? rawProgress
    const effectiveUnits = rawProgress + rewatched * maxUnits
    acc.totalUnits += effectiveUnits

    const { entryMinutes, plannedDelta } = this.computeOtherEntryMinutes(
      item,
      e.status,
      activeField,
      effectiveUnits,
      rewatched
    )
    acc.totalTimeMinutes += entryMinutes
    acc.plannedMinutes += plannedDelta

    acc.allScores.push(e.score ?? null)
    if (typeof e.score === "number" && e.score > 0) {
      acc.scores.push(e.score)
    }

    const fmt = item?.format || "other"
    acc.formatCounts[fmt] = (acc.formatCounts[fmt] ?? 0) + 1

    if (item?.countryOfOrigin) {
      acc.countryCounts[item.countryOfOrigin] =
        (acc.countryCounts[item.countryOfOrigin] ?? 0) + 1
    }

    const entryDate = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt)
    recordActivityBuckets(
      entryDate,
      e.score,
      entryMinutes,
      item?.startDateYear,
      acc.releaseYearMap,
      acc.activityYearMap,
      acc.monthlyActivityMap,
      acc.weeklyActivityMap,
      acc.dayOfWeekMap
    )
    const studioNames = Array.from(
      new Set(
        (
          (item?.studios || []) as Array<{
            studio?: { name?: string } | null
            name?: string
          }>
        )
          .map((st) => st.studio?.name || st.name || "")
          .filter(Boolean)
      )
    )
    recordGenreAndCreatorMaps(
      item?.genres as Array<{
        name?: string | null
        genre?: { name?: string | null } | null
      }>,
      studioNames,
      e.score,
      entryMinutes,
      acc.genreMap,
      acc.studioMap
    )
  }
  private accumulateOtherStats(
    filteredEntries: Awaited<
      ReturnType<typeof MediaStatsService.prototype.fetchOtherStatsEntries>
    >["filteredEntries"]
  ) {
    const acc = this.initOtherAcc()
    for (const e of filteredEntries) {
      this.stepOtherAcc(e, acc)
    }
    return acc
  }

  private async computeOtherStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<MediaStatsResponse> {
    const { isPeriodFiltered, filteredEntries } =
      await this.fetchOtherStatsEntries(userId, isOwner, period)
    const {
      completedCount,
      currentCount,
      planningCount,
      onHoldCount,
      droppedCount,
      totalUnits,
      totalTimeMinutes,
      plannedMinutes,
      scores,
      allScores,
      formatCounts,
      statusCounts,
      countryCounts,
      releaseYearMap,
      activityYearMap,
      genreMap,
      studioMap,
      monthlyActivityMap,
      weeklyActivityMap,
      dayOfWeekMap,
    } = this.accumulateOtherStats(filteredEntries)
    const { mean, stdDev } = calculateMeanAndStdDev(scores)
    const scoreDist = buildScoreDistribution(allScores)
    const totalCount = filteredEntries.length

    const releaseYearGraph = formatYearGraph(releaseYearMap)
    const activityYearGraph = formatYearGraph(activityYearMap)
    const topGenres = formatTopGenres(genreMap, BOREALIS_MATH.TOP_GENRES_LIMIT)
    const topCreators = formatTopCreators(
      studioMap,
      BOREALIS_LIST_STATS.TOP_GENRES
    )
    const monthlyActivity = formatMonthlyActivity(monthlyActivityMap)

    const { weeklyActivity, dayOfWeekActivity } = buildWeeklyAndDailyActivity(
      weeklyActivityMap,
      dayOfWeekMap
    )

    return {
      mediaType: "other",
      isPeriodFiltered,
      period,
      overview: {
        totalCount,
        completedCount,
        currentCount,
        planningCount,
        onHoldCount,
        droppedCount,
        totalUnits,
        totalTimeMinutes,
        daysConsumed:
          Math.round(
            (totalTimeMinutes / BOREALIS_TIME.MINUTES_PER_DAY) *
              BOREALIS_MATH.ONE_DECIMAL_FACTOR
          ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
        daysPlanned:
          Math.round(
            (plannedMinutes / BOREALIS_TIME.MINUTES_PER_DAY) *
              BOREALIS_MATH.ONE_DECIMAL_FACTOR
          ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
        meanScore: mean,
        standardDeviation: stdDev,
        scoredCount: scores.length,
      },
      scoreDistribution: scoreDist,
      lengthDistribution: [],
      formatDistribution: buildDistribution(formatCounts, totalCount),
      statusDistribution: buildDistribution(statusCounts, totalCount),
      countryDistribution: buildDistribution(countryCounts, totalCount),
      releaseYearGraph,
      activityYearGraph,
      topGenres,
      topCreators,
      monthlyActivity,
      weeklyActivity,
      dayOfWeekActivity,
    }
  }

  public async getOtherStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<MediaStatsResponse> {
    const cacheKey = await this.buildStatsCacheKey(
      userId,
      "other",
      isOwner,
      period
    )

    return cache.getOrSet(
      cacheKey,
      () => this.computeOtherStats(userId, isOwner, period),
      CACHE_TTL.ONE_DAY_SECONDS
    )
  }

  /**
   * Calculates overarching combined stats across all 8 media types.
   */
  private async fetchAllDomainStatsForCombined(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ) {
    const [anime, manga, movie, tv, game, book, music, other] =
      await Promise.all([
        this.getAnimeStats(userId, isOwner, period),
        this.getMangaStats(userId, isOwner, period),
        this.getMovieStats(userId, isOwner, period),
        this.getTvStats(userId, isOwner, period),
        this.getGameStats(userId, isOwner, period),
        this.getBookStats(userId, isOwner, period),
        this.getMusicStats(userId, isOwner, period),
        this.getOtherStats(userId, isOwner, period),
      ])

    const allStats = [
      { type: "anime", stats: anime },
      { type: "manga", stats: manga },
      { type: "movie", stats: movie },
      { type: "tv", stats: tv },
      { type: "game", stats: game },
      { type: "book", stats: book },
      { type: "music", stats: music },
      { type: "other", stats: other },
    ]

    return allStats
  }

  private aggregateCombinedGenresAndBuckets(
    allStats: Awaited<
      ReturnType<
        typeof MediaStatsService.prototype.fetchAllDomainStatsForCombined
      >
    >
  ) {
    const combinedStatusCounts: Record<string, number> = {}
    for (const { stats } of allStats) {
      for (const st of stats.statusDistribution) {
        combinedStatusCounts[st.name] =
          (combinedStatusCounts[st.name] ?? 0) + st.count
      }
    }

    const combinedGenreMap: Record<
      string,
      { count: number; scores: number[]; hours: number }
    > = {}
    for (const { stats } of allStats) {
      for (const g of stats.topGenres) {
        let gNode = combinedGenreMap[g.genre]
        if (!gNode) {
          gNode = { count: 0, scores: [], hours: 0 }
          combinedGenreMap[g.genre] = gNode
        }
        gNode.count += g.count
        gNode.hours += g.hours
        if (g.meanScore > 0) gNode.scores.push(g.meanScore)
      }
    }

    const topGenres: TopGenreItem[] = Object.entries(combinedGenreMap)
      .map(([genre, data]) => ({
        genre,
        count: data.count,
        meanScore:
          data.scores.length > 0
            ? Math.round(
                (data.scores.reduce((a, b) => a + b, 0) / data.scores.length) *
                  BOREALIS_MATH.ONE_DECIMAL_FACTOR
              ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR
            : 0,
        hours:
          Math.round(data.hours * BOREALIS_MATH.ONE_DECIMAL_FACTOR) /
          BOREALIS_MATH.ONE_DECIMAL_FACTOR,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, BOREALIS_USER_STATS.TOP_ITEMS_LIMIT_20)
    return { combinedStatusCounts, topGenres }
  }

  private aggregateCombinedOverview(
    allStats: Awaited<
      ReturnType<
        typeof MediaStatsService.prototype.fetchAllDomainStatsForCombined
      >
    >
  ) {
    let totalTitles = 0
    let completedTitles = 0
    let planningCount = 0
    let daysPlanned = 0
    let totalTimeMinutes = 0
    let totalScoredCount = 0
    let scoreWeightedSum = 0

    for (const { stats } of allStats) {
      totalTitles += stats.overview.totalCount
      completedTitles += stats.overview.completedCount
      planningCount += stats.overview.planningCount || 0
      daysPlanned += stats.overview.daysPlanned || 0
      totalTimeMinutes += stats.overview.totalTimeMinutes
      totalScoredCount += stats.overview.scoredCount
      scoreWeightedSum += stats.overview.meanScore * stats.overview.scoredCount
    }

    const overallMean =
      totalScoredCount > 0
        ? Math.round((scoreWeightedSum / totalScoredCount) * MATH.PERCENT) /
          MATH.PERCENT
        : 0

    const mediaBreakdown = allStats.map(({ type, stats }) => ({
      mediaType: type,
      count: stats.overview.totalCount,
      hours:
        Math.round(
          (stats.overview.totalTimeMinutes / TIME.MINUTES_PER_HOUR) *
            BOREALIS_MATH.ONE_DECIMAL_FACTOR
        ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
      percentage:
        totalTimeMinutes > 0
          ? Math.round(
              (stats.overview.totalTimeMinutes / totalTimeMinutes) *
                TIME.MS_PER_SECOND
            ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR
          : 0,
    }))

    const combinedScoreBuckets: Record<number, number> = {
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
    let combinedUnrated = 0

    for (const { stats } of allStats) {
      combinedUnrated += stats.scoreDistribution.unratedCount
      for (const item of stats.scoreDistribution.scores) {
        combinedScoreBuckets[item.score] =
          (combinedScoreBuckets[item.score] ?? 0) + item.count
      }
    }

    const scoreDist = {
      scores: Object.keys(combinedScoreBuckets)
        .map(Number)
        .sort((a, b) => a - b)
        .map((s) => ({ score: s, count: combinedScoreBuckets[s] ?? 0 })),
      unratedCount: combinedUnrated,
    }

    let varianceSum = 0
    for (const s of scoreDist.scores) {
      varianceSum += Math.pow(s.score - overallMean, 2) * s.count
    }
    const stdDev =
      totalScoredCount > 0
        ? Math.round(Math.sqrt(varianceSum / totalScoredCount) * MATH.PERCENT) /
          MATH.PERCENT
        : 0

    const { combinedStatusCounts, topGenres } =
      this.aggregateCombinedGenresAndBuckets(allStats)
    return {
      totalTitles,
      completedTitles,
      planningCount,
      daysPlanned,
      totalTimeMinutes,
      totalScoredCount,
      overallMean,
      stdDev,
      mediaBreakdown,
      combinedStatusCounts,
      scoreDist,
      topGenres,
    }
  }

  private aggregateCombinedActivity(
    allStats: Awaited<
      ReturnType<
        typeof MediaStatsService.prototype.fetchAllDomainStatsForCombined
      >
    >
  ) {
    const combinedMonthlyMap: Record<string, number> = {}
    const combinedWeeklyMap: Record<string, number> = {}
    const combinedDayOfWeekMap: Record<number, number> = {}
    const combinedCreatorMap: Record<
      string,
      { count: number; scores: number[] }
    > = {}

    for (const { stats } of allStats) {
      for (const m of stats.monthlyActivity) {
        const k = `${m.year}-${m.month}`
        combinedMonthlyMap[k] = (combinedMonthlyMap[k] ?? 0) + m.count
      }
      if (stats.weeklyActivity) {
        for (const w of stats.weeklyActivity) {
          const k = `${w.year}-${w.week}`
          combinedWeeklyMap[k] = (combinedWeeklyMap[k] ?? 0) + w.count
        }
      }
      if (stats.dayOfWeekActivity) {
        for (const d of stats.dayOfWeekActivity) {
          combinedDayOfWeekMap[d.day] =
            (combinedDayOfWeekMap[d.day] ?? 0) + d.count
        }
      }
      if (stats.topCreators) {
        for (const c of stats.topCreators) {
          let cNode = combinedCreatorMap[c.name]
          if (!cNode) {
            cNode = { count: 0, scores: [] }
            combinedCreatorMap[c.name] = cNode
          }
          cNode.count += c.count
          if (c.meanScore > 0) cNode.scores.push(c.meanScore)
        }
      }
    }

    const monthlyActivity = formatMonthlyActivity(combinedMonthlyMap)

    const topCreators = formatTopCreators(
      combinedCreatorMap,
      BOREALIS_USER_STATS.TOP_ITEMS_LIMIT_30
    )

    const { weeklyActivity, dayOfWeekActivity } = buildWeeklyAndDailyActivity(
      combinedWeeklyMap,
      combinedDayOfWeekMap
    )

    return { monthlyActivity, topCreators, weeklyActivity, dayOfWeekActivity }
  }

  private async computeCombinedStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<CombinedStatsResponse> {
    const allStats = await this.fetchAllDomainStatsForCombined(
      userId,
      isOwner,
      period
    )
    const {
      totalTitles,
      completedTitles,
      planningCount,
      daysPlanned,
      totalTimeMinutes,
      totalScoredCount,
      overallMean,
      stdDev,
      mediaBreakdown,
      combinedStatusCounts,
      scoreDist,
      topGenres,
    } = this.aggregateCombinedOverview(allStats)
    const { monthlyActivity, topCreators, weeklyActivity, dayOfWeekActivity } =
      this.aggregateCombinedActivity(allStats)
    return {
      isPeriodFiltered: Boolean(
        period?.year || period?.quarter || period?.month
      ),
      period,
      overview: {
        totalTitles,
        completedTitles,
        planningCount,
        totalTimeMinutes,
        daysConsumed:
          Math.round(
            (totalTimeMinutes / BOREALIS_TIME.MINUTES_PER_DAY) *
              BOREALIS_MATH.ONE_DECIMAL_FACTOR
          ) / BOREALIS_MATH.ONE_DECIMAL_FACTOR,
        daysPlanned:
          Math.round(daysPlanned * BOREALIS_MATH.ONE_DECIMAL_FACTOR) /
          BOREALIS_MATH.ONE_DECIMAL_FACTOR,
        meanScore: overallMean,
        standardDeviation: stdDev,
        scoredCount: totalScoredCount,
      },
      mediaBreakdown,
      statusDistribution: buildDistribution(combinedStatusCounts, totalTitles),
      scoreDistribution: scoreDist,
      activityYearGraph: [],
      topGenres,
      topCreators,
      monthlyActivity,
      weeklyActivity,
      dayOfWeekActivity,
    }
  }

  public async getCombinedStats(
    userId: string,
    isOwner: boolean,
    period?: PeriodFilter
  ): Promise<CombinedStatsResponse> {
    const cacheKey = await this.buildStatsCacheKey(
      userId,
      "combined",
      isOwner,
      period
    )

    return cache.getOrSet(
      cacheKey,
      () => this.computeCombinedStats(userId, isOwner, period),
      CACHE_TTL.ONE_DAY_SECONDS
    )
  }

  /**
   * Invalidate stats cache for a user.
   */
  public async invalidateUserStats(userId: string): Promise<void> {
    const verKey = `iris:stats:ver:${userId}`
    const current = await cache.get<number>(verKey)
    await cache.set(
      verKey,
      (typeof current === "number" ? current : 0) + 1,
      CACHE_TTL.ONE_DAY_SECONDS * 2
    )
  }
}

export const mediaStatsService = MediaStatsService.getInstance()
