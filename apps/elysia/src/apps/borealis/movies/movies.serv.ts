import {
  PAGINATION,
  BOREALIS_LIMITS,
  BOREALIS_SIMILARITY,
  CACHE_TTL,
} from "../constants"
import { BaseBorealisMediaService } from "../_shared/base-media.serv"
import { prisma, countOf, or, and, toDate } from "@NamelessLiberty/db"
import type { MediaType } from "@NamelessLiberty/db"
import { NotFound } from "../../../core/errors/http-errors"
import { getProfileCustomization } from "@NamelessLiberty/shared"
import { MediaQueueManager } from "../sync/media.queue"
import { fetchMediaRelations } from "../_shared/media-relations.helper"
import { MediaEntitySyncer } from "../sync/media-entity.syncer"
import {
  fetchTopCharacters,
  pick,
  flattenGenres,
  flattenTags,
  imageSource,
} from "../_shared/media-overview.helper"
import { cache } from "../../../core/utils/cache"

export interface MovieCatalogQuery {
  cursor?: number
  page?: number
  limit?: number
  search?: string
  genres?: string
  tags?: string
  formats?: string
  statuses?: string
  years?: string
  country?: string
  sortBy?:
    | "popularity"
    | "score"
    | "title"
    | "releaseDate"
    | "trending"
    | "favorites"
    | "updatedAt"
  sortOrder?: "asc" | "desc"
}

function parseList(val?: unknown): string[] {
  if (!val || typeof val !== "string") return []
  return val
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
}

export class BorealisMoviesServ extends BaseBorealisMediaService {
  private static buildCatalogFilterQuery(
    query: MovieCatalogQuery | undefined,
    sortOrder: string
  ) {
    const search = query?.search?.trim()
    const genres = parseList(query?.genres)
    const tags = parseList(query?.tags)
    const formats = parseList(query?.formats)
    const statuses = parseList(query?.statuses)
    const years = parseList(query?.years)
      .map((y) => Number(y))
      .filter((y) => !isNaN(y))

    let q = prisma.orm.public.Movie
    if (search) {
      q = q.where((m) =>
        or(
          m.titlePrimary.ilike(`%${search}%`),
          m.titleSecondary.ilike(`%${search}%`),
          m.titleNative.ilike(`%${search}%`)
        )
      )
    }
    if (genres.length > 0) {
      q = q.where((m) =>
        m.genres.some((g) => g.genre.some((ge) => ge.name.in(genres)))
      )
    }
    if (tags.length > 0) {
      q = q.where((m) =>
        m.tags.some((t) => t.tag.some((te) => te.name.in(tags)))
      )
    }
    if (formats.length > 0 && !formats.includes("MOVIE")) {
      q = q.where((m) => m.id.lt(0))
    }
    if (statuses.length > 0) {
      q = q.where((m) =>
        m.status.in(statuses as Parameters<typeof m.status.in>[0])
      )
    }
    if (years.length > 0) {
      q = q.where((m) => m.releaseDateYear.in(years))
    }
    if (query?.cursor) {
      q = q.where((m) =>
        sortOrder === "asc" ? m.id.gt(query.cursor!) : m.id.lt(query.cursor!)
      )
    }
    return q
  }

  private static formatCatalogItems<
    T extends {
      id: number
      titlePrimary: string
      titleSecondary?: string | null
      titleNative?: string | null
      coverImage?: string | null
      bannerImage?: string | null
      averageScore?: number | null
      format?: unknown
      type?: unknown
      status?: unknown
      startDateYear?: number | null
      seasonYear?: number | null
      releaseDateYear?: number | null
      firstAiredYear?: number | null
      artistName?: string | null
      duration?: number | null
      description?: string | null
      genres?: Array<{ genre?: { id: number; name: string } | null }>
      tags?: Array<{ tag?: { id: number; name: string } | null }>
    },
  >(rawItems: T[]) {
    const items = this.formatCatalogItems(rawItems)
    return items
  }

  public static async getCatalog(query?: MovieCatalogQuery) {
    const page = Math.max(1, Number(query?.page ?? 1))
    const limit = Math.max(
      1,
      Math.min(
        PAGINATION.MAX_LIMIT,
        Number(query?.limit ?? BOREALIS_LIMITS.DEFAULT_LIST)
      )
    )
    const skip = query?.cursor ? 0 : (page - 1) * limit

    const sortBy = query?.sortBy ?? "popularity"
    const sortOrder = query?.sortOrder ?? (sortBy === "title" ? "asc" : "desc")
    const q = this.buildCatalogFilterQuery(query, sortOrder)

    let itemsQ = q
    if (sortBy === "score") {
      itemsQ = itemsQ.orderBy([
        (x) =>
          sortOrder === "asc"
            ? x.averageScore.asc({ nulls: "last" })
            : x.averageScore.desc({ nulls: "last" }),
        (x) => x.id.asc(),
      ])
    } else if (sortBy === "title") {
      itemsQ = itemsQ.orderBy([
        (x) =>
          sortOrder === "asc" ? x.titlePrimary.asc() : x.titlePrimary.desc(),
        (x) => x.id.asc(),
      ])
    } else if (sortBy === "releaseDate") {
      itemsQ = itemsQ.orderBy([
        (x) =>
          sortOrder === "asc"
            ? x.releaseDateYear.asc({ nulls: "last" })
            : x.releaseDateYear.desc({ nulls: "last" }),
        (x) => x.id.asc(),
      ])
    } else if (sortBy === "trending" || sortBy === "favorites") {
      itemsQ = itemsQ.orderBy([
        (x) => (sortOrder === "asc" ? x.favorites.asc() : x.favorites.desc()),
        (x) => x.id.asc(),
      ])
    } else if (sortBy === "updatedAt") {
      itemsQ = itemsQ.orderBy([
        (x) => (sortOrder === "asc" ? x.updatedAt.asc() : x.updatedAt.desc()),
        (x) => x.id.asc(),
      ])
    } else {
      itemsQ = itemsQ.orderBy([
        (x) => (sortOrder === "asc" ? x.popularity.asc() : x.popularity.desc()),
        (x) => x.id.asc(),
      ])
    }

    const [total, rawItems] = await Promise.all([
      countOf(q),
      itemsQ
        .offset(skip)
        .limit(limit)
        .select(
          "id",
          "titlePrimary",
          "titleSecondary",
          "titleNative",
          "coverImage",
          "bannerImage",
          "description",
          "status",
          "releaseDateYear",
          "averageScore",
          "popularity",
          "favorites"
        )
        .include("genres", (g) =>
          g.include("genre", (ge) => ge.select("id", "name"))
        )
        .include("tags", (t) =>
          t.include("tag", (te) => te.select("id", "name"))
        )
        .all(),
    ])

    const items = this.formatCatalogItems(rawItems)

    const hasMore = skip + items.length < total

    return {
      success: true,
      items,
      nextCursor: hasMore ? (items[items.length - 1]?.id ?? null) : null,
      hasMore,
      total,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
        hasMore,
      },
    }
  }

  public static async getFilters() {
    return cache.getOrSet(
      "borealis:filters:movies",
      async () => {
        const [statuses, years, totalMovies, allGenres] = await Promise.all([
          prisma.orm.public.Movie.groupBy("status").aggregate((a) => ({
            count: a.count(),
          })),
          prisma.orm.public.Movie.groupBy("releaseDateYear").aggregate((a) => ({
            count: a.count(),
          })),
          countOf(prisma.orm.public.Movie),
          prisma.orm.public.Genre.select("id", "name")
            .include("movies", (m) => m.count())
            .orderBy((g) => g.name.asc())
            .all(),
        ])

        return {
          success: true,
          statuses: statuses
            .filter((r) => r.status !== null)
            .map((r) => ({ value: r.status as string, count: r.count })),
          formats: [{ value: "MOVIE", count: totalMovies }],
          genres: allGenres
            .map((g) => ({ value: g.name, count: g.movies ?? 0 }))
            .filter((g) => g.count > 0),
          tags: [],
          years: years
            .filter((r) => r.releaseDateYear !== null)
            .map((r) => ({ value: Number(r.releaseDateYear), count: r.count }))
            .sort((a, b) => b.value - a.value),
        }
      },
      CACHE_TTL.TEN_MINUTES_SECONDS
    )
  }

  public static async getById(id: number) {
    const load = () =>
      prisma.orm.public.Movie.where({ id })
        .include("genres", (g) =>
          g.include("genre", (ge) => ge.select("id", "name"))
        )
        .include("tags", (t) =>
          t.include("tag", (te) => te.select("id", "name"))
        )
        .include("studios", (st) =>
          st.include("studio", (s) => s.select("id", "name"))
        )
        .first()

    let movie = await load()
    if (!movie) {
      throw new NotFound(`Movie with ID ${id} not found`)
    }

    if (!movie.tvdbUpdatedAt && movie.tvDBId) {
      await MediaEntitySyncer.syncMovie(id, movie.tvDBId).catch((err) => {
        console.warn("Background operation failed:", err)
      })
      movie = (await load()) ?? movie
    }

    MediaQueueManager.queueIfStale("MOVIE", id, movie, movie.tvDBId)

    const characters = await fetchTopCharacters("MOVIE", id)
    const m = movie
    return {
      success: true,
      media: {
        ...pick(m, [
          "id",
          "titlePrimary",
          "titleSecondary",
          "titleNative",
          "coverImage",
          "bannerImage",
          "description",
          "originalLanguage",
          "countryOfOrigin",
          "status",
          "averageScore",
          "favorites",
          "popularity",
          "isAdult",
          "ageRating",
          "ageRatingGuide",
          "updatedAt",
          "tmdbId",
          "imdbId",
          "tvDBId",
          "simklId",
          "trailers",
        ]),
        duration: m.runtime ?? null,
        budget:
          m.budget !== null && m.budget !== undefined ? Number(m.budget) : null,
        revenue:
          m.revenue !== null && m.revenue !== undefined
            ? Number(m.revenue)
            : null,
        startDateYear: m.releaseDateYear ?? null,
        startDateMonth: m.releaseDateMonth ?? null,
        startDateDay: m.releaseDateDay ?? null,
        format: "MOVIE",
        synonyms: m.synonyms ?? [],
        externalLinks: m.sources ?? null,
        sources: m.sources ?? null,
        genres: flattenGenres(m.genres),
        tags: flattenTags(m.tags),
        studios: (m.studios || [])
          .filter((s) => Boolean(s.studio))
          .map((s) => s.studio!),
        characters,
      },
    }
  }
  public static async refresh(id: number) {
    const movie = await prisma.orm.public.Movie.where({ id })
      .select("id", "tvDBId", "titlePrimary")
      .first()
    if (!movie) {
      throw new NotFound(`Movie with ID ${id} not found`)
    }

    await prisma.orm.public.Movie.where({ id }).update({
      updatedAt: new Date(),
    })

    await MediaQueueManager.enqueueMediaUpdate("MOVIE", id, {
      externalId: movie.tvDBId,
      priority: 1,
      depth: 0,
      maxDepth: 0,
      triggeredBy: "manual",
      forceRefresh: true,
    }).catch((err) => {
      console.warn("Background operation failed:", err)
    })

    return {
      success: true,
      message: `Metadata refresh requested for "${movie.titlePrimary}"`,
      timestamp: new Date().toISOString(),
    }
  }

  private static normalizeSimilarCandidates<
    T extends {
      genres?: Array<{ genre?: { id: number; name: string } | null }>
      tags?: Array<{ tag?: { id: number; name: string } | null }>
    },
  >(rawCandidates: T[]) {
    return rawCandidates.map((candidate) => {
      const { genres, tags, ...rest } = candidate
      return {
        ...rest,
        genres: (genres || [])
          .filter((g) => Boolean(g.genre))
          .map((g) => g.genre!),
        tags: (tags || []).filter((t) => Boolean(t.tag)).map((t) => t.tag!),
      }
    })
  }

  private static scoreSimilarCandidates<
    T extends {
      id: number
      titlePrimary: string
      titleSecondary?: string | null
      titleNative?: string | null
      coverImage?: string | null
      bannerImage?: string | null
      averageScore?: number | null
      format?: unknown
      status?: unknown
      startDateYear?: number | null
      seasonYear?: number | null
      releaseDateYear?: number | null
      firstAiredYear?: number | null
      description?: string | null
      genres: Array<{ id: number; name: string }>
      tags: Array<{ id: number; name: string }>
    },
  >(
    candidates: T[],
    sourceGenreIds: Set<number>,
    sourceTagIds: Set<number>,
    sourceFormat?: string | null
  ) {
    return candidates.map((candidate) => {
      let similarityScore = 0
      const candGenreIds = new Set(candidate.genres.map((g) => g.id))
      const genreIntersection = Array.from(sourceGenreIds).filter((gid) =>
        candGenreIds.has(gid)
      )
      const genreUnion = new Set([...sourceGenreIds, ...candGenreIds])
      if (genreUnion.size > 0 && genreIntersection.length > 0) {
        similarityScore += Math.round(
          (genreIntersection.length / genreUnion.size) *
            BOREALIS_SIMILARITY.GENRE_WEIGHT
        )
      }
      const candTagIds = new Set(candidate.tags.map((t) => t.id))
      const tagIntersection = Array.from(sourceTagIds).filter((tid) =>
        candTagIds.has(tid)
      )
      const tagUnion = new Set([...sourceTagIds, ...candTagIds])
      if (tagUnion.size > 0 && tagIntersection.length > 0) {
        similarityScore += Math.round(
          (tagIntersection.length / tagUnion.size) *
            BOREALIS_SIMILARITY.TAG_WEIGHT
        )
      }
      if (
        candidate.format &&
        sourceFormat &&
        String(candidate.format) === sourceFormat
      ) {
        similarityScore += BOREALIS_SIMILARITY.FORMAT_BONUS
      }
      return {
        ...candidate,
        similarityScore,
      }
    })
  }

  public static async getSimilar(
    id: number,
    limit: number = BOREALIS_LIMITS.SIMILAR_DEFAULT
  ) {
    const source = await prisma.orm.public.Movie.where({ id })
      .include("genres", (g) =>
        g.include("genre", (ge) => ge.select("id", "name"))
      )
      .include("tags", (t) => t.include("tag", (te) => te.select("id", "name")))
      .first()

    if (!source) {
      throw new NotFound(`Movie with ID ${id} not found`)
    }

    const sourceGenres = (source.genres || [])
      .filter((g) => Boolean(g.genre))
      .map((g) => g.genre!)
    const sourceTags = (source.tags || [])
      .filter((t) => Boolean(t.tag))
      .map((t) => t.tag!)
    const sourceGenreIds = new Set(sourceGenres.map((g) => g.id))
    const sourceTagIds = new Set(sourceTags.map((t) => t.id))

    let candidatesQ = prisma.orm.public.Movie.where((m) => m.id.neq(id))
    if (sourceGenreIds.size > 0 || sourceTagIds.size > 0) {
      candidatesQ = candidatesQ.where((m) => {
        const conds: ReturnType<typeof m.id.neq>[] = []
        if (sourceGenreIds.size > 0) {
          conds.push(
            m.genres.some((g) => g.genreId.in(Array.from(sourceGenreIds)))
          )
        }
        if (sourceTagIds.size > 0) {
          conds.push(m.tags.some((t) => t.tagId.in(Array.from(sourceTagIds))))
        }
        return or(...conds)
      })
    }

    const rawCandidates = await candidatesQ
      .limit(BOREALIS_LIMITS.SIMILAR_CANDIDATES)
      .include("genres", (g) =>
        g.include("genre", (ge) => ge.select("id", "name"))
      )
      .include("tags", (t) => t.include("tag", (te) => te.select("id", "name")))
      .all()

    const candidates = this.normalizeSimilarCandidates(rawCandidates)

    const scored = candidates.map((candidate) => {
      let similarityScore = 0
      const candGenreIds = new Set(candidate.genres.map((g) => g.id))
      const genreIntersection = Array.from(sourceGenreIds).filter((gid) =>
        candGenreIds.has(gid)
      )
      const genreUnion = new Set([...sourceGenreIds, ...candGenreIds])
      if (genreUnion.size > 0 && genreIntersection.length > 0) {
        similarityScore += Math.round(
          (genreIntersection.length / genreUnion.size) *
            BOREALIS_SIMILARITY.GENRE_WEIGHT
        )
      }
      const candTagIds = new Set(candidate.tags.map((t) => t.id))
      const tagIntersection = Array.from(sourceTagIds).filter((tid) =>
        candTagIds.has(tid)
      )
      const tagUnion = new Set([...sourceTagIds, ...candTagIds])
      if (tagUnion.size > 0 && tagIntersection.length > 0) {
        similarityScore += Math.round(
          (tagIntersection.length / tagUnion.size) *
            BOREALIS_SIMILARITY.TAG_WEIGHT
        )
      }

      return {
        id: candidate.id,
        titlePrimary: candidate.titlePrimary,
        titleSecondary: candidate.titleSecondary ?? null,
        titleNative: candidate.titleNative ?? null,
        coverImage: candidate.coverImage ?? null,
        bannerImage: candidate.bannerImage ?? null,
        averageScore: candidate.averageScore ?? null,
        format: "MOVIE",
        status: candidate.status ? String(candidate.status) : null,
        startDateYear: candidate.releaseDateYear ?? null,
        description: candidate.description ?? null,
        genres: candidate.genres,
        tags: candidate.tags,
        similarityScore,
      }
    })

    const items = scored
      .filter((s) => s.similarityScore > 0)
      .sort((a, b) => b.similarityScore - a.similarityScore)
      .slice(0, limit)
      .map(({ similarityScore, ...rest }) => rest)

    return {
      success: true,
      sourceId: id,
      items,
    }
  }

  public static async getRelations(id: number) {
    const hydrated = await fetchMediaRelations("MOVIE" as MediaType, id)
    return {
      success: true,
      relations: hydrated.map((r) => ({
        id: r.id,
        sourceType: r.sourceType,
        sourceId: r.sourceId,
        targetType: r.targetType,
        targetId: r.targetId,
        type: r.type,
        data: r.target,
        target: r.target,
      })),
    }
  }

  public static async getCharacters(id: number) {
    const raw = await prisma.orm.public.MediaCharacter.where((mc) =>
      and(mc.mediaType.eq("MOVIE" as MediaType), mc.mediaId.eq(id))
    )
      .include("character")
      .include("actor")
      .all()

    return {
      success: true,
      characters: raw.map((c) => ({
        id: c.id,
        mediaId: c.mediaId,
        mediaType: c.mediaType,
        characterId: c.characterId,
        actorId: c.actorId ?? null,
        role: c.role,
        characterData: {
          id: c.character.id,
          namePrimary: c.character.namePrimary,
          nameNative: c.character.nameNative ?? null,
          age: c.character.age ?? null,
          gender: c.character.gender ?? null,
          dateOfBirthDay: c.character.dateOfBirthDay ?? null,
          dateOfBirthMonth: c.character.dateOfBirthMonth ?? null,
          dateOfBirthYear: c.character.dateOfBirthYear ?? null,
          description: c.character.description ?? null,
          image: c.character.image ?? null,
        },
        actorData: c.actor
          ? {
              id: c.actor.id,
              namePrimary: c.actor.namePrimary,
              nameNative: c.actor.nameNative ?? null,
              language: c.actor.language ?? null,
              image: c.actor.image ?? null,
              description: c.actor.description ?? null,
            }
          : null,
      })),
    }
  }

  public static async getStaff(id: number) {
    const raw = await prisma.orm.public.MediaStaff.where((ms) =>
      and(ms.mediaType.eq("MOVIE" as MediaType), ms.mediaId.eq(id))
    )
      .include("person")
      .all()

    return {
      success: true,
      staff: raw.map((s) => ({
        id: s.id,
        mediaId: s.mediaId,
        mediaType: s.mediaType,
        personId: s.personId,
        role: s.role,
        customRole: s.customRole ?? null,
        personData: {
          id: s.person.id,
          namePrimary: s.person.namePrimary,
          nameNative: s.person.nameNative ?? null,
          nameAlternative: s.person.nameAlternative ?? [],
          image: s.person.image ?? null,
          gender: s.person.gender ?? null,
          language: s.person.language ?? null,
          description: s.person.description ?? null,
        },
      })),
    }
  }

  public static async getImages(id: number) {
    const movie = await prisma.orm.public.Movie.where({ id })
      .select("images")
      .first()
    if (!movie) throw new NotFound(`Movie with ID ${id} not found`)
    return {
      success: true,
      images: {
        tmdb: imageSource(movie.images, "tmdb"),
        imdb: imageSource(movie.images, "imdb"),
        thetvdb: imageSource(movie.images, "thetvdb"),
      },
    }
  }

  public static async getStats(id: number) {
    const movie = await prisma.orm.public.Movie.where({ id })
      .select(
        "averageScore",
        "favorites",
        "popularity",
        "scoreDistribution",
        "statusDistribution",
        "imdbRating",
        "imdbVotes"
      )
      .first()
    if (!movie) throw new NotFound(`Movie with ID ${id} not found`)
    return {
      success: true,
      stats: {
        averageScore: movie.averageScore ?? null,
        favorites: movie.favorites ?? 0,
        popularity: movie.popularity ?? 0,
        scoreDistribution: movie.scoreDistribution ?? {},
        statusDistribution: movie.statusDistribution ?? {},
        imdbRating: movie.imdbRating ?? null,
        imdbVotes: movie.imdbVotes ?? null,
      },
    }
  }
  public static async getFriends(id: number, currentUserId?: string) {
    if (!currentUserId) return { success: true, friends: [] }

    const userFriends = await prisma.orm.public.Friend.where({
      userId: currentUserId,
    })
      .select("friendId")
      .all()

    const friendIds = userFriends.map((f) => f.friendId)
    if (friendIds.length === 0) return { success: true, friends: [] }

    const rawEntries = await prisma.orm.public.MovieList.where((l) =>
      and(l.movieId.eq(id), l.private.eq(false), l.userId.in(friendIds))
    )
      .include("user", (u) => u.select("id", "username", "customization"))
      .all()

    const friends = rawEntries.map((raw) => {
      const profile = getProfileCustomization(raw.user?.customization)
      return {
        id: raw.id,
        userId: raw.userId,
        status: raw.status,
        score: raw.score,
        primaryProgress: null,
        secondaryProgress: null,
        progress: null,
        volumesProgress: null,
        updatedAt: toDate(raw.updatedAt).toISOString(),
        user: {
          id: raw.user?.id || raw.userId,
          username: raw.user?.username || "Unknown",
          customization: raw.user?.customization || null,
          displayName: profile.displayName || raw.user?.username || "Unknown",
          avatarUrl: profile.avatarUrl || null,
          avatarFrame: profile.avatarFrame || null,
          displayNameStyle: profile.displayNameStyle || null,
        },
      }
    })

    return { success: true, friends }
  }

  public static async getPeople(
    id: number,
    query?: { page?: number; limit?: number; status?: string }
  ) {
    const page = Math.max(1, Number(query?.page ?? 1))
    const limit = Math.max(
      1,
      Math.min(
        PAGINATION.MAX_LIMIT,
        Number(query?.limit ?? BOREALIS_LIMITS.GRID_LIST)
      )
    )
    const skip = (page - 1) * limit
    const filterStatus = query?.status?.toUpperCase()?.trim()

    let q = prisma.orm.public.MovieList.where({ movieId: id, private: false })
    if (filterStatus) {
      q = q.where({
        status: filterStatus as Parameters<
          typeof prisma.orm.public.MovieList.create
        >[0]["status"],
      })
    }

    const [total, rawEntries] = await Promise.all([
      countOf(q),
      q
        .orderBy((item) => item.updatedAt.desc())
        .offset(skip)
        .limit(limit)
        .include("user", (u) => u.select("id", "username", "customization"))
        .all(),
    ])

    const people = rawEntries.map((raw) => {
      const profile = getProfileCustomization(raw.user?.customization)
      return {
        id: raw.id,
        userId: raw.userId,
        status: raw.status,
        score: raw.score,
        primaryProgress: null,
        secondaryProgress: null,
        progress: null,
        volumesProgress: null,
        updatedAt: toDate(raw.updatedAt).toISOString(),
        user: {
          id: raw.user?.id || raw.userId,
          username: raw.user?.username || "Unknown",
          customization: raw.user?.customization || null,
          displayName: profile.displayName || raw.user?.username || "Unknown",
          avatarUrl: profile.avatarUrl || null,
          avatarFrame: profile.avatarFrame || null,
          displayNameStyle: profile.displayNameStyle || null,
        },
      }
    })

    return {
      success: true,
      mediaId: id,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      hasMore: page * limit < total,
      people,
    }
  }

  public static async getRecommendations(id: number) {
    const recs = await prisma.orm.public.MediaRecommendation.where((r) =>
      and(r.sourceType.eq("MOVIE" as MediaType), r.sourceId.eq(id))
    )
      .include("user", (u) => u.select("id", "username", "customization"))
      .orderBy((r) => r.score.desc())
      .all()

    return {
      success: true,
      recommendations: recs.map((r) => {
        const profile = getProfileCustomization(r.user?.customization)
        return {
          id: r.id,
          sourceType: r.sourceType,
          sourceId: r.sourceId,
          targetType: r.targetType,
          targetId: r.targetId,
          body: r.body,
          upvotes: r.upvotes,
          downvotes: r.downvotes,
          score: r.score,
          createdAt: toDate(r.createdAt).toISOString(),
          user: {
            id: r.user?.id || r.userId,
            username: r.user?.username || "Unknown",
            displayName: profile.displayName || r.user?.username || "Unknown",
            avatarUrl: profile.avatarUrl || null,
          },
        }
      }),
    }
  }
}
