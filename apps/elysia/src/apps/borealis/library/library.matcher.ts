import { prisma } from "@NamelessLiberty/db"
import { searchAnimeRaw, searchBookRaw, searchMovieRaw, searchTvRaw } from "../search/search-query.helper"
import { BorealisExternalSearchServ } from "../search/external-search.serv"
import { MediaQueueManager } from "../sync/media.queue"
import type { ExternalIdHints, LibraryMediaKind } from "./library.parser"

export interface MatchCandidate {
  mediaType: "ANIME" | "TV" | "MOVIE" | "BOOK"
  animeId?: number
  tvId?: number
  movieId?: number
  bookId?: number
  title: string
  year?: number | null
  score: number
}

/**
 * Clean interface for future app-wide plugins to provide custom metadata matchers.
 */
export interface IMetadataMatcher {
  readonly id: string
  match(query: { title: string; year?: number; externalIds?: ExternalIdHints; libraryType: LibraryMediaKind }): Promise<MatchCandidate | null>
}

function normalizeForCompare(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function scoreTitleMatch(query: string, candidates: Array<string | null | undefined>, queryYear?: number, candidateYear?: number | null): number {
  const q = normalizeForCompare(query)
  if (!q) return 0

  let best = 0
  for (const raw of candidates) {
    if (!raw) continue
    const c = normalizeForCompare(raw)
    if (!c) continue
    if (c === q) {
      best = Math.max(best, 1.0)
    } else if (c.startsWith(q) || q.startsWith(c)) {
      best = Math.max(best, 0.85)
    } else if (c.includes(q) || q.includes(c)) {
      best = Math.max(best, 0.72)
    } else {
      const qWords = new Set(q.split(" "))
      const cWords = new Set(c.split(" "))
      let overlap = 0
      for (const w of qWords) {
        if (cWords.has(w)) overlap++
      }
      const jaccard = overlap / Math.max(1, qWords.size + cWords.size - overlap)
      best = Math.max(best, jaccard * 0.8)
    }
  }

  if (queryYear && candidateYear) {
    if (queryYear === candidateYear) best += 0.25
    else if (Math.abs(queryYear - candidateYear) <= 1) best += 0.05
    else best -= 0.5
  }

  return best
}

export class DefaultBorealisMatcher implements IMetadataMatcher {
  public readonly id = "default-borealis-db"

  public async match(query: {
    title: string
    year?: number
    externalIds?: ExternalIdHints
    libraryType: LibraryMediaKind
  }): Promise<MatchCandidate | null> {
    const { title, year, externalIds, libraryType } = query

    // 1. Direct external ID lookup
    if (libraryType === "ANIME" && externalIds?.anilistId) {
      const anime = await prisma.orm.public.Anime.where({ anilistId: externalIds.anilistId })
        .select("id", "titlePrimary", "seasonYear", "startDateYear")
        .first()
      if (anime) {
        return {
          mediaType: "ANIME",
          animeId: anime.id,
          title: anime.titlePrimary,
          year: anime.seasonYear ?? anime.startDateYear,
          score: 2.0,
        }
      }
    }

    if (libraryType === "TV") {
      if (externalIds?.tvdbId) {
        const tv = await prisma.orm.public.Tv.where({ tvDBId: externalIds.tvdbId })
          .select("id", "titlePrimary", "firstAiredYear")
          .first()
        if (tv) {
          return { mediaType: "TV", tvId: tv.id, title: tv.titlePrimary, year: tv.firstAiredYear, score: 2.0 }
        }
      }
      if (externalIds?.tmdbId) {
        const tv = await prisma.orm.public.Tv.where({ tmdbId: externalIds.tmdbId })
          .select("id", "titlePrimary", "firstAiredYear")
          .first()
        if (tv) {
          return { mediaType: "TV", tvId: tv.id, title: tv.titlePrimary, year: tv.firstAiredYear, score: 2.0 }
        }
      }
    }

    if (libraryType === "MOVIE") {
      if (externalIds?.tvdbId) {
        const movie = await prisma.orm.public.Movie.where({ tvDBId: externalIds.tvdbId })
          .select("id", "titlePrimary", "releaseDateYear")
          .first()
        if (movie) {
          return { mediaType: "MOVIE", movieId: movie.id, title: movie.titlePrimary, year: movie.releaseDateYear, score: 2.0 }
        }
      }
      if (externalIds?.tmdbId) {
        const movie = await prisma.orm.public.Movie.where({ tmdbId: externalIds.tmdbId })
          .select("id", "titlePrimary", "releaseDateYear")
          .first()
        if (movie) {
          return { mediaType: "MOVIE", movieId: movie.id, title: movie.titlePrimary, year: movie.releaseDateYear, score: 2.0 }
        }
      }
      if (externalIds?.imdbId) {
        const movie = await prisma.orm.public.Movie.where({ imdbId: externalIds.imdbId })
          .select("id", "titlePrimary", "releaseDateYear")
          .first()
        if (movie) {
          return { mediaType: "MOVIE", movieId: movie.id, title: movie.titlePrimary, year: movie.releaseDateYear, score: 2.0 }
        }
      }
    }

    // 2. Title + year fuzzy lookup against Borealis DB
    if (!title.trim()) return null

    if (libraryType === "ANIME") {
      let { items } = await searchAnimeRaw(title, 10, 0)
      const pickBest = (list: typeof items): MatchCandidate | null => {
        let best: MatchCandidate | null = null
        for (const item of list as Array<{
          id: number
          titlePrimary: string
          titleSecondary?: string | null
          titleNative?: string | null
          seasonYear?: number | null
          startDateYear?: number | null
        }>) {
          const yr = item.seasonYear ?? item.startDateYear
          const score = scoreTitleMatch(title, [item.titlePrimary, item.titleSecondary, item.titleNative], year, yr)
          if (score >= 0.7 && (!best || score > best.score)) {
            best = { mediaType: "ANIME", animeId: item.id, title: item.titlePrimary, year: yr, score }
          }
        }
        return best
      }
      let best = pickBest(items)
      if (!best || best.score < 0.85) {
        await BorealisExternalSearchServ.enqueueSearchFetch("anime", title, 10).catch(() => [])
        ;({ items } = await searchAnimeRaw(title, 10, 0))
        const extBest = pickBest(items)
        if (extBest && (!best || extBest.score > best.score)) best = extBest
      }
      if (best?.animeId) {
        await ensureSyncedMetadata("ANIME", best.animeId)
      }
      return best
    }

    if (libraryType === "TV") {
      let { items } = await searchTvRaw(title, 10, 0)
      const pickBest = (list: typeof items): MatchCandidate | null => {
        let best: MatchCandidate | null = null
        for (const item of list as Array<{
          id: number
          titlePrimary: string
          titleSecondary?: string | null
          titleNative?: string | null
          firstAiredYear?: number | null
        }>) {
          const score = scoreTitleMatch(title, [item.titlePrimary, item.titleSecondary, item.titleNative], year, item.firstAiredYear)
          if (score >= 0.7 && (!best || score > best.score)) {
            best = { mediaType: "TV", tvId: item.id, title: item.titlePrimary, year: item.firstAiredYear, score }
          }
        }
        return best
      }
      let best = pickBest(items)
      if (!best || best.score < 0.85) {
        await BorealisExternalSearchServ.enqueueSearchFetch("tv", title, 10).catch(() => [])
        ;({ items } = await searchTvRaw(title, 10, 0))
        const extBest = pickBest(items)
        if (extBest && (!best || extBest.score > best.score)) best = extBest
      }
      if (best?.tvId) {
        await ensureSyncedMetadata("TV", best.tvId)
      }
      return best
    }

    if (libraryType === "BOOK") {
      let { items } = await searchBookRaw(title, 10, 0)
      const pickBestBook = (list: typeof items): MatchCandidate | null => {
        let best: MatchCandidate | null = null
        for (const item of list as Array<{
          id: number
          titlePrimary: string
          titleSecondary?: string | null
          subtitle?: string | null
          releaseDateYear?: number | null
        }>) {
          const score = scoreTitleMatch(title, [item.titlePrimary, item.titleSecondary, item.subtitle], year, item.releaseDateYear)
          if (score >= 0.7 && (!best || score > best.score)) {
            best = { mediaType: "BOOK", bookId: item.id, title: item.titlePrimary, year: item.releaseDateYear, score }
          }
        }
        return best
      }
      let best = pickBestBook(items)
      if (!best || best.score < 0.85) {
        await BorealisExternalSearchServ.enqueueSearchFetch("books", title, 10).catch(() => [])
        ;({ items } = await searchBookRaw(title, 10, 0))
        const extBest = pickBestBook(items)
        if (extBest && (!best || extBest.score > best.score)) best = extBest
      }
      if (best?.bookId) {
        await ensureSyncedMetadata("BOOK", best.bookId)
      }
      return best
    }

    let { items } = await searchMovieRaw(title, 10, 0)
    const pickBestMovie = (list: typeof items): MatchCandidate | null => {
      let best: MatchCandidate | null = null
      for (const item of list as Array<{
        id: number
        titlePrimary: string
        titleSecondary?: string | null
        titleNative?: string | null
        releaseDateYear?: number | null
      }>) {
        const score = scoreTitleMatch(title, [item.titlePrimary, item.titleSecondary, item.titleNative], year, item.releaseDateYear)
        if (score >= 0.7 && (!best || score > best.score)) {
          best = { mediaType: "MOVIE", movieId: item.id, title: item.titlePrimary, year: item.releaseDateYear, score }
        }
      }
      return best
    }
    let best = pickBestMovie(items)
    if (!best || best.score < 0.85) {
      await BorealisExternalSearchServ.enqueueSearchFetch("movies", title, 10).catch(() => [])
      ;({ items } = await searchMovieRaw(title, 10, 0))
      const extBest = pickBestMovie(items)
      if (extBest && (!best || extBest.score > best.score)) best = extBest
    }
    if (best?.movieId) {
      await ensureSyncedMetadata("MOVIE", best.movieId)
    }
    return best
  }
}

async function ensureSyncedMetadata(mediaType: "ANIME" | "TV" | "MOVIE" | "BOOK", id: number): Promise<void> {
  try {
    if (mediaType === "ANIME") {
      const row = await prisma.orm.public.Anime.where({ id }).select("id", "anilistId", "alUpdatedAt", "updatedAt", "status").first()
      if (row) {
        MediaQueueManager.queueIfStale("ANIME", id, { updatedAt: row.updatedAt, status: row.status, alUpdatedAt: row.alUpdatedAt }, row.anilistId)
      }
    } else if (mediaType === "TV") {
      const row = await prisma.orm.public.Tv.where({ id }).select("id", "tvDBId", "tvdbUpdatedAt", "updatedAt", "status").first()
      if (row) {
        MediaQueueManager.queueIfStale("TV", id, { updatedAt: row.updatedAt, status: row.status, tvdbUpdatedAt: row.tvdbUpdatedAt }, row.tvDBId)
      }
    } else if (mediaType === "BOOK") {
      const row = await prisma.orm.public.Book.where({ id }).select("id", "googleBookId", "googleBooksUpdatedAt", "updatedAt", "status").first()
      if (row) {
        MediaQueueManager.queueIfStale("BOOK", id, { updatedAt: row.updatedAt, status: row.status, googleBooksUpdatedAt: row.googleBooksUpdatedAt }, row.googleBookId)
      }
    } else {
      const row = await prisma.orm.public.Movie.where({ id }).select("id", "tvDBId", "tvdbUpdatedAt", "updatedAt", "status").first()
      if (row) {
        MediaQueueManager.queueIfStale("MOVIE", id, { updatedAt: row.updatedAt, status: row.status, tvdbUpdatedAt: row.tvdbUpdatedAt }, row.tvDBId)
      }
    }
  } catch (err) {
    console.warn(`[BorealisLibrary:Matcher] Failed to queue metadata sync for ${mediaType}#${id}:`, err instanceof Error ? err.message : err)
  }
}

export const defaultBorealisMatcher = new DefaultBorealisMatcher()
