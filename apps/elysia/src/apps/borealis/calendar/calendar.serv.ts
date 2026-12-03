import { BOREALIS_LIMITS, BOREALIS_END_OF_DAY } from "../constants"
import { CACHE_TTL } from "../../../constants"
import { BaseService } from "../../../core/base/base.serv"
import { prisma, and, or, toDate } from "@NamelessLiberty/db"
import { cache } from "../../../core/utils/cache"

export interface CalendarQuery {
  start?: string
  end?: string
  types?: string
  onlyInLists?: boolean | string
}

export type CalendarMediaType =
  "anime" | "manga" | "movie" | "tv" | "game" | "book" | "music"

export interface CalendarItem {
  id: string
  mediaType: CalendarMediaType
  mediaId: number
  title: string
  titleSecondary?: string | null
  titleNative?: string | null
  coverImage?: string | null
  bannerImage?: string | null
  releaseDate: string
  detail?: string | null
  format?: string | null
  status?: string | null
  episodeNumber?: number | null
  seasonNumber?: number | null
  episodeTitle?: string | null
  eventKind?: string | null
  inUserList?: boolean
}

export interface CalendarResponse {
  success: boolean
  items: CalendarItem[]
  meta: {
    start: string
    end: string
    total: number
    counts: Record<string, number>
  }
}

const TYPE_ALIAS_MAP: Record<string, CalendarMediaType> = {
  movies: "movie",
  movie: "movie",
  games: "game",
  game: "game",
  books: "book",
  book: "book",
  anime: "anime",
  manga: "manga",
  tv: "tv",
  music: "music",
}

interface CalendarFetchCtx {
  validStart: Date
  validEnd: Date
  startYear: number
  endYear: number
  onlyInLists: boolean
  currentUserId?: string
  userIds: Set<number>
}

export class BorealisCalendarServ extends BaseService {
  private static resolveReleaseDate(
    releaseDate: Date | string | null | undefined,
    year?: number | null,
    month?: number | null,
    day?: number | null
  ): Date | null {
    if (releaseDate) return toDate(releaseDate)
    if (!year) return null
    return new Date(Date.UTC(year, (month || 1) - 1, day || 1))
  }

  private static isInRange(d: Date | null, start: Date, end: Date): d is Date {
    return d !== null && d >= start && d <= end
  }

  private static async fetchUserListIds(
    currentUserId: string | undefined,
    isRequested: (t: CalendarMediaType) => boolean
  ): Promise<Record<CalendarMediaType, Set<number>>> {
    if (!currentUserId) {
      return {
        anime: new Set(),
        manga: new Set(),
        game: new Set(),
        book: new Set(),
        movie: new Set(),
        tv: new Set(),
        music: new Set(),
      }
    }
    const [anime, manga, game, book, movie, tv, music] = await Promise.all([
      isRequested("anime")
        ? prisma.orm.public.AnimeList.where((l) => l.userId.eq(currentUserId))
            .select("animeId")
            .all()
            .then((rows) => new Set(rows.map((r) => r.animeId)))
        : Promise.resolve(new Set<number>()),
      isRequested("manga")
        ? prisma.orm.public.MangaList.where((l) => l.userId.eq(currentUserId))
            .select("mangaId")
            .all()
            .then((rows) => new Set(rows.map((r) => r.mangaId)))
        : Promise.resolve(new Set<number>()),
      isRequested("game")
        ? prisma.orm.public.GameList.where((l) => l.userId.eq(currentUserId))
            .select("gameId")
            .all()
            .then((rows) => new Set(rows.map((r) => r.gameId)))
        : Promise.resolve(new Set<number>()),
      isRequested("book")
        ? prisma.orm.public.BookList.where((l) => l.userId.eq(currentUserId))
            .select("bookId")
            .all()
            .then((rows) => new Set(rows.map((r) => r.bookId)))
        : Promise.resolve(new Set<number>()),
      isRequested("movie")
        ? prisma.orm.public.MovieList.where((l) => l.userId.eq(currentUserId))
            .select("movieId")
            .all()
            .then((rows) => new Set(rows.map((r) => r.movieId)))
        : Promise.resolve(new Set<number>()),
      isRequested("tv")
        ? prisma.orm.public.TvList.where((l) => l.userId.eq(currentUserId))
            .select("tvId")
            .all()
            .then((rows) => new Set(rows.map((r) => r.tvId)))
        : Promise.resolve(new Set<number>()),
      isRequested("music")
        ? prisma.orm.public.MusicList.where((l) => l.userId.eq(currentUserId))
            .select("musicId")
            .all()
            .then((rows) => new Set(rows.map((r) => r.musicId)))
        : Promise.resolve(new Set<number>()),
    ])
    return { anime, manga, game, book, movie, tv, music }
  }

  private static async fetchAnimeItems(
    ctx: CalendarFetchCtx
  ): Promise<CalendarItem[]> {
    if (ctx.onlyInLists && ctx.userIds.size === 0) return []
    let q = prisma.orm.public.AnimeAiringSchedule.where((s) =>
      and(s.airingAt.gte(ctx.validStart), s.airingAt.lte(ctx.validEnd))
    )
    if (ctx.onlyInLists && ctx.currentUserId) {
      q = q.where((s) => s.animeId.in(Array.from(ctx.userIds)))
    }
    const schedules = await q
      .include("anime", (a) =>
        a.select(
          "id",
          "titlePrimary",
          "titleSecondary",
          "titleNative",
          "coverImage",
          "bannerImage",
          "format",
          "status"
        )
      )
      .orderBy((s) => s.airingAt.asc())
      .limit(BOREALIS_LIMITS.CALENDAR_ITEMS)
      .all()

    return schedules
      .filter((s) => Boolean(s.anime))
      .map((s) => ({
        id: `anime-${s.id}`,
        mediaType: "anime" as const,
        mediaId: s.anime!.id,
        title: s.anime!.titlePrimary,
        titleSecondary: s.anime!.titleSecondary,
        titleNative: s.anime!.titleNative,
        coverImage: s.anime!.coverImage,
        bannerImage: s.anime!.bannerImage,
        releaseDate: toDate(s.airingAt).toISOString(),
        detail: `Episode ${s.episodeNumber}`,
        format: s.anime!.format,
        status: s.anime!.status,
        episodeNumber: s.episodeNumber,
        inUserList: ctx.userIds.has(s.anime!.id),
      }))
  }

  private static async fetchMangaItems(
    ctx: CalendarFetchCtx
  ): Promise<CalendarItem[]> {
    if (ctx.onlyInLists && ctx.userIds.size === 0) return []
    let q = prisma.orm.public.Manga.where((m) =>
      or(
        and(
          m.startDateYear.gte(ctx.startYear),
          m.startDateYear.lte(ctx.endYear)
        ),
        and(m.endDateYear.gte(ctx.startYear), m.endDateYear.lte(ctx.endYear))
      )
    )
    if (ctx.onlyInLists && ctx.currentUserId) {
      q = q.where((m) => m.id.in(Array.from(ctx.userIds)))
    }
    const list = await q
      .select(
        "id",
        "titlePrimary",
        "titleSecondary",
        "titleNative",
        "coverImage",
        "bannerImage",
        "format",
        "status",
        "startDateYear",
        "startDateMonth",
        "startDateDay",
        "endDateYear",
        "endDateMonth",
        "endDateDay"
      )
      .limit(BOREALIS_LIMITS.CALENDAR_ITEMS)
      .all()

    const items: CalendarItem[] = []
    for (const manga of list) {
      const inUserList = ctx.userIds.has(manga.id)
      const startD = this.resolveReleaseDate(
        null,
        manga.startDateYear,
        manga.startDateMonth,
        manga.startDateDay
      )
      if (this.isInRange(startD, ctx.validStart, ctx.validEnd)) {
        items.push({
          id: `manga-start-${manga.id}`,
          mediaType: "manga",
          mediaId: manga.id,
          title: manga.titlePrimary,
          titleSecondary: manga.titleSecondary,
          titleNative: manga.titleNative,
          coverImage: manga.coverImage,
          bannerImage: manga.bannerImage,
          releaseDate: startD.toISOString(),
          detail: "Publishing Start",
          format: manga.format,
          status: manga.status,
          eventKind: "START",
          inUserList,
        })
      }
      const endD = this.resolveReleaseDate(
        null,
        manga.endDateYear,
        manga.endDateMonth,
        manga.endDateDay
      )
      if (this.isInRange(endD, ctx.validStart, ctx.validEnd)) {
        items.push({
          id: `manga-end-${manga.id}`,
          mediaType: "manga",
          mediaId: manga.id,
          title: manga.titlePrimary,
          titleSecondary: manga.titleSecondary,
          titleNative: manga.titleNative,
          coverImage: manga.coverImage,
          bannerImage: manga.bannerImage,
          releaseDate: endD.toISOString(),
          detail: "Publishing End",
          format: manga.format,
          status: manga.status,
          eventKind: "END",
          inUserList,
        })
      }
    }
    return items
  }

  private static async fetchGameItems(
    ctx: CalendarFetchCtx
  ): Promise<CalendarItem[]> {
    if (ctx.onlyInLists && ctx.userIds.size === 0) return []
    let q = prisma.orm.public.Game.where((g) =>
      or(
        and(g.releaseDate.gte(ctx.validStart), g.releaseDate.lte(ctx.validEnd)),
        and(
          g.releaseDateYear.gte(ctx.startYear),
          g.releaseDateYear.lte(ctx.endYear)
        )
      )
    )
    if (ctx.onlyInLists && ctx.currentUserId) {
      q = q.where((g) => g.id.in(Array.from(ctx.userIds)))
    }
    const list = await q
      .select(
        "id",
        "titlePrimary",
        "titleSecondary",
        "titleNative",
        "coverImage",
        "bannerImage",
        "releaseDate",
        "releaseDateYear",
        "releaseDateMonth",
        "releaseDateDay",
        "platforms",
        "status"
      )
      .limit(BOREALIS_LIMITS.CALENDAR_ITEMS)
      .all()

    const items: CalendarItem[] = []
    for (const game of list) {
      const rDate = this.resolveReleaseDate(
        game.releaseDate,
        game.releaseDateYear,
        game.releaseDateMonth,
        game.releaseDateDay
      )
      if (!this.isInRange(rDate, ctx.validStart, ctx.validEnd)) continue
      const platforms = game.platforms as string[] | null
      items.push({
        id: `game-${game.id}`,
        mediaType: "game",
        mediaId: game.id,
        title: game.titlePrimary,
        titleSecondary: game.titleSecondary,
        titleNative: game.titleNative,
        coverImage: game.coverImage,
        bannerImage: game.bannerImage,
        releaseDate: rDate.toISOString(),
        detail:
          platforms && platforms.length > 0
            ? platforms.slice(0, 2).join(", ")
            : "Game Launch",
        status: game.status,
        inUserList: ctx.userIds.has(game.id),
      })
    }
    return items
  }

  private static async fetchBookItems(
    ctx: CalendarFetchCtx
  ): Promise<CalendarItem[]> {
    if (ctx.onlyInLists && ctx.userIds.size === 0) return []
    let q = prisma.orm.public.Book.where((b) =>
      or(
        and(b.releaseDate.gte(ctx.validStart), b.releaseDate.lte(ctx.validEnd)),
        and(
          b.releaseDateYear.gte(ctx.startYear),
          b.releaseDateYear.lte(ctx.endYear)
        )
      )
    )
    if (ctx.onlyInLists && ctx.currentUserId) {
      q = q.where((b) => b.id.in(Array.from(ctx.userIds)))
    }
    const list = await q
      .select(
        "id",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "bannerImage",
        "releaseDate",
        "releaseDateYear",
        "releaseDateMonth",
        "releaseDateDay",
        "authors",
        "series",
        "format"
      )
      .limit(BOREALIS_LIMITS.CALENDAR_ITEMS)
      .all()

    const items: CalendarItem[] = []
    for (const book of list) {
      const rDate = this.resolveReleaseDate(
        book.releaseDate,
        book.releaseDateYear,
        book.releaseDateMonth,
        book.releaseDateDay
      )
      if (!this.isInRange(rDate, ctx.validStart, ctx.validEnd)) continue
      const authors = book.authors as string[] | null
      items.push({
        id: `book-${book.id}`,
        mediaType: "book",
        mediaId: book.id,
        title: book.titlePrimary,
        titleSecondary: book.titleSecondary,
        coverImage: book.coverImage,
        bannerImage: book.bannerImage,
        releaseDate: rDate.toISOString(),
        detail:
          authors && authors.length > 0
            ? authors[0]
            : book.series || "Book Release",
        format: book.format,
        inUserList: ctx.userIds.has(book.id),
      })
    }
    return items
  }

  private static async fetchMovieItems(
    ctx: CalendarFetchCtx
  ): Promise<CalendarItem[]> {
    if (ctx.onlyInLists && ctx.userIds.size === 0) return []
    let q = prisma.orm.public.Movie.where((m) =>
      and(
        m.releaseDateYear.gte(ctx.startYear),
        m.releaseDateYear.lte(ctx.endYear)
      )
    )
    if (ctx.onlyInLists && ctx.currentUserId) {
      q = q.where((m) => m.id.in(Array.from(ctx.userIds)))
    }
    const list = await q
      .select(
        "id",
        "titlePrimary",
        "titleSecondary",
        "titleNative",
        "coverImage",
        "bannerImage",
        "releaseDateYear",
        "releaseDateMonth",
        "releaseDateDay",
        "runtime",
        "status"
      )
      .limit(BOREALIS_LIMITS.CALENDAR_ITEMS)
      .all()

    const items: CalendarItem[] = []
    for (const movie of list) {
      const rDate = this.resolveReleaseDate(
        null,
        movie.releaseDateYear,
        movie.releaseDateMonth,
        movie.releaseDateDay
      )
      if (!this.isInRange(rDate, ctx.validStart, ctx.validEnd)) continue
      items.push({
        id: `movie-${movie.id}`,
        mediaType: "movie",
        mediaId: movie.id,
        title: movie.titlePrimary,
        titleSecondary: movie.titleSecondary,
        titleNative: movie.titleNative,
        coverImage: movie.coverImage,
        bannerImage: movie.bannerImage,
        releaseDate: rDate.toISOString(),
        detail: movie.runtime ? `${movie.runtime}m` : "Movie Premiere",
        status: movie.status,
        inUserList: ctx.userIds.has(movie.id),
      })
    }
    return items
  }

  private static async fetchTvItems(
    ctx: CalendarFetchCtx
  ): Promise<CalendarItem[]> {
    if (ctx.onlyInLists && ctx.userIds.size === 0) return []
    let q = prisma.orm.public.TvEpisode.where((e) =>
      and(e.airDate.gte(ctx.validStart), e.airDate.lte(ctx.validEnd))
    )
    if (ctx.onlyInLists && ctx.currentUserId) {
      q = q.where((e) => e.tvId.in(Array.from(ctx.userIds)))
    }
    const episodes = await q
      .include("tv", (t) =>
        t.select(
          "id",
          "titlePrimary",
          "titleSecondary",
          "titleNative",
          "coverImage",
          "bannerImage",
          "status"
        )
      )
      .include("season", (s) => s.select("seasonNumber", "titlePrimary"))
      .orderBy((e) => e.airDate.asc())
      .limit(BOREALIS_LIMITS.CALENDAR_ITEMS)
      .all()

    const items: CalendarItem[] = []
    for (const ep of episodes) {
      if (!ep.tv || !ep.airDate) continue
      const seasonNum = ep.seasonNumber ?? ep.season?.seasonNumber ?? 1
      items.push({
        id: `tv-ep-${ep.id}`,
        mediaType: "tv",
        mediaId: ep.tv.id,
        title: ep.tv.titlePrimary,
        titleSecondary: ep.tv.titleSecondary,
        titleNative: ep.tv.titleNative,
        coverImage: ep.thumbnail || ep.tv.coverImage,
        bannerImage: ep.tv.bannerImage,
        releaseDate: toDate(ep.airDate).toISOString(),
        detail: `Season ${seasonNum} • Ep ${ep.episodeNumber}`,
        seasonNumber: seasonNum,
        episodeNumber: ep.episodeNumber,
        episodeTitle: ep.titlePrimary,
        status: ep.tv.status,
        inUserList: ctx.userIds.has(ep.tv.id),
      })
    }
    return items
  }

  private static async fetchMusicItems(
    ctx: CalendarFetchCtx
  ): Promise<CalendarItem[]> {
    if (ctx.onlyInLists && ctx.userIds.size === 0) return []
    let q = prisma.orm.public.Music.where((m) =>
      or(
        and(m.releaseDate.gte(ctx.validStart), m.releaseDate.lte(ctx.validEnd)),
        and(
          m.releaseDateYear.gte(ctx.startYear),
          m.releaseDateYear.lte(ctx.endYear)
        )
      )
    )
    if (ctx.onlyInLists && ctx.currentUserId) {
      q = q.where((m) => m.id.in(Array.from(ctx.userIds)))
    }
    const list = await q
      .select(
        "id",
        "titlePrimary",
        "titleSecondary",
        "coverImage",
        "releaseDate",
        "releaseDateYear",
        "releaseDateMonth",
        "releaseDateDay",
        "type",
        "artistName",
        "recordType"
      )
      .limit(BOREALIS_LIMITS.CALENDAR_ITEMS)
      .all()

    const items: CalendarItem[] = []
    for (const music of list) {
      const rDate = this.resolveReleaseDate(
        music.releaseDate,
        music.releaseDateYear,
        music.releaseDateMonth,
        music.releaseDateDay
      )
      if (!this.isInRange(rDate, ctx.validStart, ctx.validEnd)) continue
      const typeLabel = music.type === "ALBUM" ? "Album" : "Track"
      items.push({
        id: `music-${music.id}`,
        mediaType: "music",
        mediaId: music.id,
        title: music.titlePrimary,
        titleSecondary: music.titleSecondary,
        coverImage: music.coverImage,
        releaseDate: rDate.toISOString(),
        detail: music.artistName
          ? `${music.artistName} • ${typeLabel}`
          : typeLabel,
        format: music.recordType || typeLabel,
        inUserList: ctx.userIds.has(music.id),
      })
    }
    return items
  }

  private static async buildCalendar(
    validStart: Date,
    validEnd: Date,
    isRequested: (t: CalendarMediaType) => boolean,
    onlyInLists: boolean,
    currentUserId?: string
  ): Promise<CalendarResponse> {
    const startYear = validStart.getUTCFullYear()
    const endYear = validEnd.getUTCFullYear()
    const userLists = await this.fetchUserListIds(currentUserId, isRequested)
    const makeCtx = (type: CalendarMediaType): CalendarFetchCtx => ({
      validStart,
      validEnd,
      startYear,
      endYear,
      onlyInLists,
      currentUserId,
      userIds: userLists[type],
    })

    const batches = await Promise.all([
      isRequested("anime") ? this.fetchAnimeItems(makeCtx("anime")) : [],
      isRequested("manga") ? this.fetchMangaItems(makeCtx("manga")) : [],
      isRequested("game") ? this.fetchGameItems(makeCtx("game")) : [],
      isRequested("book") ? this.fetchBookItems(makeCtx("book")) : [],
      isRequested("movie") ? this.fetchMovieItems(makeCtx("movie")) : [],
      isRequested("tv") ? this.fetchTvItems(makeCtx("tv")) : [],
      isRequested("music") ? this.fetchMusicItems(makeCtx("music")) : [],
    ])

    const calendarItems = batches
      .flat()
      .sort(
        (a, b) =>
          new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime()
      )

    const counts: Record<string, number> = {
      anime: 0,
      manga: 0,
      movie: 0,
      tv: 0,
      game: 0,
      book: 0,
      music: 0,
    }
    for (const item of calendarItems) {
      counts[item.mediaType] = (counts[item.mediaType] || 0) + 1
    }

    return {
      success: true,
      items: calendarItems,
      meta: {
        start: validStart.toISOString(),
        end: validEnd.toISOString(),
        total: calendarItems.length,
        counts,
      },
    }
  }

  public static async getCalendar(
    query: CalendarQuery,
    currentUserId?: string
  ): Promise<CalendarResponse> {
    const now = new Date()
    const defaultStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0)
    )
    const defaultEnd = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth() + 1,
        0,
        BOREALIS_END_OF_DAY.HOUR,
        BOREALIS_END_OF_DAY.MINUTE,
        BOREALIS_END_OF_DAY.SECOND,
        BOREALIS_END_OF_DAY.MS
      )
    )

    const startDate = query.start ? new Date(query.start) : defaultStart
    const endDate = query.end ? new Date(query.end) : defaultEnd

    const validStart = Number.isNaN(startDate.getTime())
      ? defaultStart
      : startDate
    const validEnd = Number.isNaN(endDate.getTime()) ? defaultEnd : endDate

    if (query.end && /^\d{4}-\d{2}-\d{2}$/.test(query.end.trim())) {
      validEnd.setUTCHours(
        BOREALIS_END_OF_DAY.HOUR,
        BOREALIS_END_OF_DAY.MINUTE,
        BOREALIS_END_OF_DAY.SECOND,
        BOREALIS_END_OF_DAY.MS
      )
    }

    let requestedTypes: Set<CalendarMediaType> | null = null
    if (query.types && query.types.trim().length > 0) {
      const parsed = query.types
        .split(",")
        .map((t) => TYPE_ALIAS_MAP[t.trim().toLowerCase()])
        .filter((t): t is CalendarMediaType => Boolean(t))
      if (parsed.length > 0) {
        requestedTypes = new Set(parsed)
      }
    }

    const isRequested = (type: CalendarMediaType) =>
      !requestedTypes || requestedTypes.has(type)

    const onlyInLists =
      query.onlyInLists === true || query.onlyInLists === "true"

    const typesKey = requestedTypes
      ? Array.from(requestedTypes).sort().join(",")
      : "all"
    const cacheKey =
      onlyInLists && currentUserId
        ? `borealis:calendar:u:${currentUserId}:${validStart.toISOString()}:${validEnd.toISOString()}:${typesKey}`
        : `borealis:calendar:public:${validStart.toISOString()}:${validEnd.toISOString()}:${typesKey}`

    return await cache.getOrSet(
      cacheKey,
      () =>
        this.buildCalendar(
          validStart,
          validEnd,
          isRequested,
          onlyInLists,
          currentUserId
        ),
      CACHE_TTL.ONE_DAY_SECONDS
    )
  }
}
