import { PAGINATION, BOREALIS_LIMITS } from "../constants"
import { BaseService } from "../../../core/base/base.serv"
import { BadRequest } from "../../../core/errors/http-errors"
import { BorealisExternalSearchServ } from "./external-search.serv"
import type { PreviewResult } from "../sync/media-preview.syncer"
import {
  searchAnimeRaw,
  searchBookRaw,
  searchCharacterRaw,
  searchGameRaw,
  searchMangaRaw,
  searchMovieRaw,
  searchMusicRaw,
  searchOtherRaw,
  searchPersonRaw,
  searchStudioRaw,
  searchTvRaw,
} from "./search-query.helper"

export interface SearchQuery {
  q: string
  category?:
    | "media"
    | "anime"
    | "manga"
    | "movies"
    | "movie"
    | "tv"
    | "games"
    | "game"
    | "music"
    | "books"
    | "book"
    | "characters"
    | "character"
    | "people"
    | "staff"
    | "studios"
    | "studio"
    | "other"
  page?: number
  limit?: number
  external?: boolean | string
}

function mergeWithExternal<T extends { id: number }>(
  items: T[],
  externalStubs: PreviewResult[],
  mediaType: string,
  skip: number,
  hasMore: boolean
) {
  const externalIds = new Set(externalStubs.map((s) => s.id))
  const results = items.map((x) => ({
    ...x,
    mediaType,
    queuedForFetch:
      externalIds.has(x.id) ||
      (x as { alUpdatedAt?: unknown }).alUpdatedAt === null ||
      (x as { tvdbUpdatedAt?: unknown }).tvdbUpdatedAt === null,
  }))

  const existingIds = new Set(items.map((x) => x.id))
  const newStubs = externalStubs
    .filter((stub) => !existingIds.has(stub.id))
    .map((stub) => ({
      ...stub,
      mediaType,
      queuedForFetch: true,
    }))

  const combined = [...results, ...newStubs]
  const total = skip + combined.length + (hasMore ? 1 : 0)
  return {
    results: combined,
    total,
    hasMore,
  }
}

export class BorealisSearchServ extends BaseService {
  /**
   * Unified catalog search across media formats and entities.
   */
  private static readonly CATEGORY_SEARCHERS: Record<
    string,
    {
      fn: (
        q: string,
        limit: number,
        skip: number
      ) => Promise<{ items: object[]; hasMore: boolean }>
      mergeType?: string
    }
  > = {
    anime: { fn: searchAnimeRaw, mergeType: "anime" },
    manga: { fn: searchMangaRaw, mergeType: "manga" },
    movie: { fn: searchMovieRaw, mergeType: "movie" },
    movies: { fn: searchMovieRaw, mergeType: "movie" },
    tv: { fn: searchTvRaw, mergeType: "tv" },
    game: { fn: searchGameRaw, mergeType: "game" },
    games: { fn: searchGameRaw, mergeType: "game" },
    music: { fn: searchMusicRaw, mergeType: "music" },
    book: { fn: searchBookRaw, mergeType: "book" },
    books: { fn: searchBookRaw, mergeType: "book" },
    character: { fn: searchCharacterRaw, mergeType: "characters" },
    characters: { fn: searchCharacterRaw, mergeType: "characters" },
    staff: { fn: searchPersonRaw, mergeType: "people" },
    people: { fn: searchPersonRaw, mergeType: "people" },
    studio: { fn: searchStudioRaw },
    studios: { fn: searchStudioRaw },
    other: { fn: searchOtherRaw },
  }

  private static async searchCombinedMedia(
    cleanQuery: string,
    limit: number,
    skip: number
  ) {
    const [anime, manga, tv, movie, game, book, music, other] =
      await Promise.all([
        searchAnimeRaw(cleanQuery, limit, 0),
        searchMangaRaw(cleanQuery, limit, 0),
        searchTvRaw(cleanQuery, limit, 0),
        searchMovieRaw(cleanQuery, limit, 0),
        searchGameRaw(cleanQuery, limit, 0),
        searchBookRaw(cleanQuery, limit, 0),
        searchMusicRaw(cleanQuery, limit, 0),
        searchOtherRaw(cleanQuery, limit, 0),
      ])

    const combined = [
      ...anime.items.map((x) => ({ ...x, mediaType: "anime" })),
      ...manga.items.map((x) => ({ ...x, mediaType: "manga" })),
      ...tv.items.map((x) => ({ ...x, mediaType: "tv" })),
      ...movie.items.map((x) => ({ ...x, mediaType: "movie" })),
      ...game.items.map((x) => ({ ...x, mediaType: "game" })),
      ...book.items.map((x) => ({ ...x, mediaType: "book" })),
      ...music.items.map((x) => ({ ...x, mediaType: "music" })),
      ...other.items.map((x) => ({ ...x, mediaType: "other" })),
    ]

    const total = combined.length
    const results = combined.slice(skip, skip + limit)
    return {
      results,
      total,
      hasMore: skip + results.length < total,
    }
  }

  public static async search(query: SearchQuery) {
    const rawQuery = query.q
    if (!rawQuery || rawQuery.trim().length === 0) {
      throw new BadRequest('Query parameter "q" cannot be empty.')
    }

    const cleanQuery = rawQuery.trim()
    const category = query.category || "media"
    const page = Math.max(1, Number(query.page || 1))
    const limit = Math.min(
      BOREALIS_LIMITS.DEFAULT_LIST,
      Math.max(1, Number(query.limit || PAGINATION.DEFAULT_LIMIT))
    )
    const skip = (page - 1) * limit
    const isExternal =
      query.external === true ||
      query.external === "true" ||
      query.external === "1"

    let externalStubs: PreviewResult[] = []
    if (
      isExternal &&
      [
        "anime",
        "manga",
        "movies",
        "tv",
        "games",
        "books",
        "music",
        "characters",
        "people",
        "staff",
      ].includes(category)
    ) {
      externalStubs = await BorealisExternalSearchServ.enqueueSearchFetch(
        category,
        cleanQuery,
        limit
      )
    }

    const formatPaginated = (
      results: object[],
      total: number,
      hasMore: boolean,
      cat: string = category
    ) => ({
      success: true,
      category: cat,
      query: cleanQuery,
      results,
      pagination: {
        page,
        limit,
        total,
        hasMore,
      },
    })

    const searcher = this.CATEGORY_SEARCHERS[category]
    if (searcher) {
      const { items, hasMore } = await searcher.fn(cleanQuery, limit, skip)
      if (searcher.mergeType) {
        const merged = mergeWithExternal(
          items as Array<Record<string, unknown> & { id: number }>,
          externalStubs,
          searcher.mergeType,
          skip,
          hasMore
        )
        return formatPaginated(merged.results, merged.total, merged.hasMore)
      }
      const total = skip + items.length + (hasMore ? 1 : 0)
      return formatPaginated(items, total, hasMore)
    }

    const combined = await this.searchCombinedMedia(cleanQuery, limit, skip)
    return formatPaginated(
      combined.results,
      combined.total,
      combined.hasMore,
      "media"
    )
  }
}
