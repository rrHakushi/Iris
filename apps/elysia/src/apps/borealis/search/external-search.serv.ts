import { PAGINATION } from "../constants"
import { CACHE_TTL } from "../../../constants"
import { BaseService } from "../../../core/base/base.serv"
import { prisma } from "@NamelessLiberty/db"
import { cache } from "../../../core/utils/cache"
import { MediaQueueManager } from "../sync/media.queue"
import {
  anilistProvider,
  tvdbProvider,
  igdbProvider,
  googleBooksProvider,
  deezerProvider,
} from "../providers"
import { MediaPreviewSyncer } from "../sync/media-preview.syncer"
import type { PreviewResult } from "../sync/media-preview.syncer"
import { resolveCharacterDescriptionLinks } from "../_shared/character-description.helper"


export class BorealisExternalSearchServ extends BaseService {
  /**
   * Queries external providers for media matching the query string,
   * creates/retrieves initial search preview stubs in Prisma,
   * enqueues background BullMQ update jobs with deterministic IDs,
   * and returns preview items immediately tagged with queuedForFetch: true.
   */
  static async enqueueSearchFetch(
    category: string,
    query: string,
    limit: number = PAGINATION.DEFAULT_LIMIT,
    forceRefresh = false
  ): Promise<PreviewResult[]> {
    const cleanQuery = query.trim()
    if (!cleanQuery) return []

    const normalizedCategory = category.toLowerCase()
    const throttleKey = `iris:search-throttle:${normalizedCategory}:${cleanQuery.toLowerCase()}`

    if (!forceRefresh) {
      const isThrottled = await cache.get<boolean>(throttleKey)
      if (isThrottled) {
        console.info(
          `${"⏩ [Search Throttled]"}: Search for ${normalizedCategory}: "${cleanQuery}" throttled (cached within 5m)`
        )
        return []
      }
    }

    // Set 5-minute throttle key
    await cache
      .set(throttleKey, true, CACHE_TTL.FIVE_MINUTES_SECONDS)
      .catch((err) => {
        console.warn("Background operation failed:", err)
      })

    console.info(
      `${"🔍 [External Search]"} Querying providers for ${normalizedCategory}: "${cleanQuery}" (limit=${limit})...`
    )
    const results: PreviewResult[] = []

    if (
      ["anime", "manga", "tv", "movies", "games", "books"].includes(
        normalizedCategory
      )
    ) {
      await this.fetchMediaCategoryPreviews(
        normalizedCategory,
        cleanQuery,
        limit,
        results
      )
    } else if (normalizedCategory === "music") {
      await this.fetchMusicCategoryPreviews(cleanQuery, limit, results)
    } else if (["characters", "people", "staff"].includes(normalizedCategory)) {
      await this.fetchEntityCategoryPreviews(
        normalizedCategory,
        cleanQuery,
        limit,
        results
      )
    }

    console.info(
      `${"✨ [Search Enqueue Complete]"}: Enqueued ${String(results.length)} external items for ${normalizedCategory}: "${cleanQuery}"`
    )
    return results
  }

  private static async fetchMediaCategoryPreviews(
    normalizedCategory: string,
    cleanQuery: string,
    limit: number,
    results: PreviewResult[]
  ): Promise<void> {
    switch (normalizedCategory) {
      case "anime": {
        const items = await anilistProvider.searchAnime(cleanQuery, limit)
        console.info(
          `${"📡 [AniList]"} Received ${String(items.length)} anime search results for "${cleanQuery}"`
        )
        for (const item of items) {
          try {
            const stub = await MediaPreviewSyncer.upsertAnimeSearchPreview(item)
            results.push(stub)
            if (stub.queuedForFetch !== false) {
              await MediaQueueManager.enqueueMediaUpdate("ANIME", stub.id, {
                externalId: stub.externalId,
                priority: 2,
                depth: 0,
                jobId: `media-update-ANIME-${stub.id}`,
              })
            }
          } catch (err) {
            console.warn(
              `${"⚠️ [Anime Preview Error]"}: Failed for AniList #${item.id}: ${err instanceof Error ? err.message : err}`
            )
          }
        }
        break
      }

      case "manga": {
        const items = await anilistProvider.searchManga(cleanQuery, limit)
        console.info(
          `${"📡 [AniList]"} Received ${String(items.length)} manga search results for "${cleanQuery}"`
        )
        for (const item of items) {
          try {
            const stub = await MediaPreviewSyncer.upsertMangaSearchPreview(item)
            results.push(stub)
            if (stub.queuedForFetch !== false) {
              await MediaQueueManager.enqueueMediaUpdate("MANGA", stub.id, {
                externalId: stub.externalId,
                priority: 2,
                depth: 0,
                jobId: `media-update-MANGA-${stub.id}`,
              })
            }
          } catch (err) {
            console.warn(
              `${"⚠️ [Manga Preview Error]"}: Failed for AniList #${item.id}: ${err instanceof Error ? err.message : err}`
            )
          }
        }
        break
      }

      case "tv": {
        const items = await tvdbProvider.searchTvSeries(cleanQuery, limit)
        console.info(
          `${"📡 [TheTVDB]"} Received ${String(items.length)} TV series search results for "${cleanQuery}"`
        )
        for (const item of items) {
          try {
            const stub = await MediaPreviewSyncer.upsertTvSearchPreview(item)
            results.push(stub)
            if (stub.queuedForFetch !== false) {
              await MediaQueueManager.enqueueMediaUpdate("TV", stub.id, {
                externalId: stub.externalId,
                priority: 2,
                depth: 0,
                jobId: `media-update-TV-${stub.id}`,
              })
            }
          } catch (err) {
            console.warn(
              `${"⚠️ [TV Preview Error]"}: Failed to upsert TV preview: ${err instanceof Error ? err.message : err}`
            )
          }
        }
        break
      }

      default:
        await this.fetchSecondaryMediaCategoryPreviews(
          normalizedCategory,
          cleanQuery,
          limit,
          results
        )
        break
    }
  }

  private static async fetchSecondaryMediaCategoryPreviews(
    normalizedCategory: string,
    cleanQuery: string,
    limit: number,
    results: PreviewResult[]
  ): Promise<void> {
    switch (normalizedCategory) {
      case "movies": {
        const items = await tvdbProvider.searchMovies(cleanQuery, limit)
        console.info(
          `${"📡 [TheTVDB]"} Received ${String(items.length)} movie search results for "${cleanQuery}"`
        )
        for (const item of items) {
          try {
            const stub = await MediaPreviewSyncer.upsertMovieSearchPreview(item)
            results.push(stub)
            if (stub.queuedForFetch !== false) {
              await MediaQueueManager.enqueueMediaUpdate("MOVIE", stub.id, {
                externalId: stub.externalId,
                priority: 2,
                depth: 0,
                jobId: `media-update-MOVIE-${stub.id}`,
              })
            }
          } catch (err) {
            console.warn(
              `${"⚠️ [Movie Preview Error]"}: Failed to upsert Movie preview: ${err instanceof Error ? err.message : err}`
            )
          }
        }
        break
      }

      case "games": {
        const items = await igdbProvider.searchGames(cleanQuery, limit)
        console.info(
          `${"📡 [IGDB]"} Received ${String(items.length)} game search results for "${cleanQuery}"`
        )
        for (const item of items) {
          try {
            const stub = await MediaPreviewSyncer.upsertGameSearchPreview(item)
            results.push(stub)
            if (stub.queuedForFetch !== false) {
              await MediaQueueManager.enqueueMediaUpdate("GAME", stub.id, {
                externalId: stub.externalId,
                priority: 2,
                depth: 0,
                jobId: `media-update-GAME-${stub.id}`,
              })
            }
          } catch (err) {
            console.warn(
              `${"⚠️ [Game Preview Error]"}: Failed to upsert Game preview: ${err instanceof Error ? err.message : err}`
            )
          }
        }
        break
      }

      case "books": {
        const items = await googleBooksProvider.searchBooks(cleanQuery, limit)
        console.info(
          `${"📡 [Google Books]"} Received ${String(items.length)} book search results for "${cleanQuery}"`
        )
        for (const item of items) {
          try {
            const stub = await MediaPreviewSyncer.upsertBookSearchPreview(item)
            results.push(stub)
            if (stub.queuedForFetch !== false) {
              await MediaQueueManager.enqueueMediaUpdate("BOOK", stub.id, {
                externalId: stub.externalId,
                priority: 2,
                depth: 0,
                jobId: `media-update-BOOK-${stub.id}`,
              })
            }
          } catch (err) {
            console.warn(
              `${"⚠️ [Book Preview Error]"}: Failed to upsert Book preview: ${err instanceof Error ? err.message : err}`
            )
          }
        }
        break
      }

      default:
        break
    }
  }

  private static async fetchMusicCategoryPreviews(
    cleanQuery: string,
    limit: number,
    results: PreviewResult[]
  ): Promise<void> {
    const [tracks, albums] = await Promise.all([
      deezerProvider.searchTracks(cleanQuery, Math.ceil(limit / 2)),
      deezerProvider.searchAlbums(cleanQuery, Math.ceil(limit / 2)),
    ])

    console.info(
      `${"📡 [Deezer]"} Received ${String(tracks.length)} tracks and ${String(albums.length)} albums for "${cleanQuery}"`
    )

    for (const track of tracks) {
      try {
        const stub =
          await MediaPreviewSyncer.upsertMusicTrackSearchPreview(track)
        results.push(stub)
        if (stub.queuedForFetch !== false) {
          await MediaQueueManager.enqueueMediaUpdate("MUSIC", stub.id, {
            externalId: stub.externalId,
            priority: 2,
            depth: 0,
            jobId: `media-update-MUSIC-${stub.id}`,
          })
        }
      } catch (err) {
        console.warn(
          `${"⚠️ [Music Track Error]"}: Failed to upsert track preview: ${err instanceof Error ? err.message : err}`
        )
      }
    }

    for (const album of albums) {
      try {
        const stub =
          await MediaPreviewSyncer.upsertMusicAlbumSearchPreview(album)
        results.push(stub)
        if (stub.queuedForFetch !== false) {
          await MediaQueueManager.enqueueMediaUpdate("MUSIC", stub.id, {
            externalId: stub.externalId,
            priority: 2,
            depth: 0,
            jobId: `media-update-MUSIC-${stub.id}`,
          })
        }
      } catch (err) {
        console.warn(
          `${"⚠️ [Music Album Error]"}: Failed to upsert album preview: ${err instanceof Error ? err.message : err}`
        )
      }
    }
  }

  private static async fetchEntityCategoryPreviews(
    normalizedCategory: string,
    cleanQuery: string,
    limit: number,
    results: PreviewResult[]
  ): Promise<void> {
    if (normalizedCategory === "characters") {
      const items = await anilistProvider.searchCharacters(cleanQuery, limit)
      console.info(
        `${"📡 [AniList]"} Received ${String(items.length)} character search results for "${cleanQuery}"`
      )
      const syncedCharacterIds: number[] = []
      const knownAnilistToLocal = new Map<number, number>()
      for (const item of items) {
        try {
          const charImage = item.image?.large || item.image?.medium || null
          let existing = await prisma.orm.public.Character.where({
            anilistId: item.id,
          }).first()
          if (!existing) {
            existing = await prisma.orm.public.Character.create({
              anilistId: item.id,
              namePrimary: item.name.full,
              nameNative: item.name.native || null,
              nameAlternative: item.name.alternative || [],
              nameAlternativeSpoiler: [],
              image: charImage,
              description: item.description || null,
            })
          }
          syncedCharacterIds.push(existing.id)
          knownAnilistToLocal.set(item.id, existing.id)
          results.push({
            ...existing,
            mediaType: "characters" as unknown as PreviewResult["mediaType"],
            externalId: item.id,
            queuedForFetch: false,
          } as unknown as PreviewResult)
        } catch (err) {
          console.warn(
            `${"⚠️ [Character Preview Error]"}: ${err instanceof Error ? err.message : err}`
          )
        }
      }
      if (syncedCharacterIds.length > 0) {
        const updatedDescriptions = await resolveCharacterDescriptionLinks(
          syncedCharacterIds,
          knownAnilistToLocal
        ).catch(() => new Map<number, string>())
        for (const entry of results as Array<
          PreviewResult & { description?: string | null }
        >) {
          const updatedDesc = updatedDescriptions.get(entry.id)
          if (updatedDesc !== undefined) entry.description = updatedDesc
        }
      }
      return
    }

    const items = await anilistProvider.searchStaff(cleanQuery, limit)
    console.info(
      `${"📡 [AniList]"} Received ${String(items.length)} staff search results for "${cleanQuery}"`
    )
    for (const item of items) {
      try {
        const staffImage = item.image?.large || item.image?.medium || null
        let existing = await prisma.orm.public.Person.where({
          anilistId: item.id,
        }).first()
        if (!existing) {
          existing = await prisma.orm.public.Person.create({
            anilistId: item.id,
            namePrimary: item.name.full,
            nameNative: item.name.native || null,
            nameAlternative: item.name.alternative || [],
            image: staffImage,
            description: item.description || null,
            height: (item.height ?? null) as Parameters<
              typeof prisma.orm.public.Person.create
            >[0]["height"],
            primaryOccupations: item.primaryOccupations || [],
          })
        }
        results.push({
          ...existing,
          mediaType: "people" as unknown as PreviewResult["mediaType"],
          externalId: item.id,
          queuedForFetch: false,
        } as unknown as PreviewResult)
      } catch (err) {
        console.warn(
          `${"⚠️ [Staff Preview Error]"}: ${err instanceof Error ? err.message : err}`
        )
      }
    }
  }
}
