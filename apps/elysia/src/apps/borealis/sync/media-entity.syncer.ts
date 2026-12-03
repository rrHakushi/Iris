import {
  IGDB_STATUS,
  TVDB_TYPE,
  BOREALIS_SYNC,
  TIME,
  BOREALIS_MATH,
} from "../constants"
import { prisma, normalizeMediaStatus } from "@NamelessLiberty/db"
import type { RelationType } from "@NamelessLiberty/db"
import { LogFactory, c } from "@NamelessLiberty/logger"
import {
  anilistProvider,
  tvdbProvider,
  normalizeTvdbImageUrl,
  igdbProvider,
  googleBooksProvider,
  deezerProvider,
  animeMappingProvider,
} from "../providers"
import type {
  AniListAnimePayload,
  AniListMangaPayload,
  AniListHeight,
  TvdbCharacter,
} from "../providers"
import { BaseMediaSyncer } from "../_shared/base-syncer"
import { resolveCharacterDescriptionLinks } from "../_shared/character-description.helper"
import {
  MediaPreviewSyncer,
  mapAnimeFormat,
  mapMangaFormat,
  mapMovieStatus,
  mapTvStatus,
} from "./media-preview.syncer"
import type { PreviewResult } from "./media-preview.syncer"
import { MediaQueueManager } from "./media.queue"
import type { MediaType } from "./media.queue"

const logger = new LogFactory("Borealis:EntitySyncer")

/**
 * Normalizes AniList's structured Height object, returning null if no values are present.
 */
function normalizeAniListHeight(
  height?: AniListHeight | null
): AniListHeight | null {
  if (!height || typeof height !== "object") return null
  const cleanVal = (
    v?: { metric?: number | null; imperial?: string | null } | null
  ) => {
    if (!v || ((v.metric === null || v.metric === undefined) && !v.imperial)) {
      return null
    }
    return {
      metric: typeof v.metric === "number" ? v.metric : null,
      imperial:
        typeof v.imperial === "string" && v.imperial.trim()
          ? v.imperial.trim()
          : null,
    }
  }
  const initial = cleanVal(height.initial)
  const min = cleanVal(height.min)
  const max = cleanVal(height.max)
  if (!initial && !min && !max) return null
  return { initial, min, max }
}

/**
 * Normalizes `http://` -> `https://` and rejects known placeholder image URLs
 * (TheTVDB `/images/missing/...` and AniList `anilistcdn/.../default.jpg`).
 */
const IGDB_WEBSITE_LABELS: Record<number, { key: string; site: string }> = {
  1: { key: "official", site: "Official Site" },
  2: { key: "wikia", site: "Fandom / Wikia" },
  3: { key: "wikipedia", site: "Wikipedia" },
  4: { key: "facebook", site: "Facebook" },
  5: { key: "twitter", site: "X / Twitter" },
  6: { key: "twitch", site: "Twitch" },
  8: { key: "instagram", site: "Instagram" },
  9: { key: "youtube", site: "YouTube" },
  10: { key: "iphone", site: "App Store (iPhone)" },
  11: { key: "ipad", site: "App Store (iPad)" },
  12: { key: "android", site: "Google Play" },
  13: { key: "steam", site: "Steam" },
  14: { key: "reddit", site: "Reddit" },
  15: { key: "itch", site: "itch.io" },
  16: { key: "epicgames", site: "Epic Games" },
  17: { key: "gog", site: "GOG" },
  18: { key: "discord", site: "Discord" },
  19: { key: "bluesky", site: "Bluesky" },
}

function resolveIgdbWebsiteInfo(ws: {
  url: string
  category?: number
  type?: number | { id: number; type?: string }
}): { key: string; site: string } {
  const typeId =
    typeof ws.type === "number" ? ws.type : (ws.type?.id ?? ws.category)
  if (typeof typeId === "number" && IGDB_WEBSITE_LABELS[typeId]) {
    return IGDB_WEBSITE_LABELS[typeId]!
  }
  try {
    const host = new URL(ws.url).hostname.replace(/^www\./, "")
    const namePart = host.split(".")[0] || host
    return {
      key: host.replace(/[^a-z0-9]/gi, "_").toLowerCase(),
      site: namePart.charAt(0).toUpperCase() + namePart.slice(1),
    }
  } catch {
    return { key: "website", site: "Website" }
  }
}

function mapIgdbGameStatus(
  igdbStatus?: number | null,
  firstReleaseDate?: number | null,
  nowUnix: number = Math.floor(Date.now() / TIME.MS_PER_SECOND)
): "RELEASED" | "RELEASING" | "UPCOMING" | "CANCELLED" | "UNKNOWN" {
  switch (igdbStatus) {
    case 0: // Released
    case IGDB_STATUS.OFFLINE: // Offline
    case IGDB_STATUS.DELISTED: // Delisted
      return "RELEASED"
    case 2: // Alpha
    case IGDB_STATUS.BETA: // Beta
    case IGDB_STATUS.EARLY_ACCESS: // Early Access
      return "RELEASING"
    case IGDB_STATUS.CANCELLED: // Cancelled
      return "CANCELLED"
    case IGDB_STATUS.RUMORED: // Rumored
      return "UPCOMING"
    default:
      if (typeof firstReleaseDate === "number" && firstReleaseDate > 0) {
        return firstReleaseDate <= nowUnix ? "RELEASED" : "UPCOMING"
      }
      return "UNKNOWN"
  }
}

function sanitizeImageUrl(url?: string | null): string | null {
  if (!url || typeof url !== "string") return null
  const trimmed = url.trim()
  if (!trimmed) return null
  const normalized = trimmed.replace(/^http:\/\//i, "https://")
  const lower = normalized.toLowerCase()

  if (
    lower.includes("/banners/images/missing/") ||
    lower.includes("/images/missing/movie.jpg") ||
    lower.includes("/images/missing/series.jpg") ||
    lower.includes("/images/missing/person.jpg") ||
    (lower.includes("anilistcdn/") && lower.endsWith("/default.jpg"))
  ) {
    return null
  }
  return normalized
}

type MediaImageBucketsInput = {
  posters?: Array<string | null | undefined>
  banners?: Array<string | null | undefined>
  backgrounds?: Array<string | null | undefined>
  screencaps?: Array<string | null | undefined>
  seasons?: Array<string | null | undefined>
  episodes?: Array<string | null | undefined>
  characters?: Array<string | null | undefined>
  people?: Array<string | null | undefined>
  thetvdb?: Array<string | null | undefined>
  igdb?: Array<string | null | undefined>
  mal?: Array<string | null | undefined>
}

function buildCategorizedImages(
  buckets: MediaImageBucketsInput
): Record<string, string[]> | undefined {
  const seen = new Set<string>()
  const result: Record<string, string[]> = {}

  for (const [key, list] of Object.entries(buckets)) {
    if (!Array.isArray(list) || list.length === 0) continue
    const cleanList: string[] = []
    for (const raw of list) {
      const clean = sanitizeImageUrl(raw)
      if (!clean || seen.has(clean)) continue
      seen.add(clean)
      cleanList.push(clean)
    }
    if (cleanList.length > 0) {
      result[key] = cleanList
    }
  }

  return Object.keys(result).length > 0 ? result : undefined
}

async function fetchJikanPictures(
  type: "anime" | "manga",
  malId?: number | null
): Promise<string[]> {
  if (!malId || malId <= 0) return []
  try {
    const controller = new AbortController()
    const timeout = setTimeout(
      () => controller.abort(),
      BOREALIS_SYNC.EXTERNAL_IMAGE_TIMEOUT_MS
    )
    const res = await fetch(
      `https://api.jikan.moe/v4/${type}/${malId}/pictures`,
      {
        signal: controller.signal,
      }
    )
    clearTimeout(timeout)
    if (!res.ok) return []
    const json = (await res.json()) as {
      data?: Array<{
        jpg?: { large_image_url?: string; image_url?: string }
        webp?: { large_image_url?: string; image_url?: string }
      }>
    }
    const urls: string[] = []
    for (const pic of json?.data ?? []) {
      const candidate =
        pic?.jpg?.large_image_url ||
        pic?.webp?.large_image_url ||
        pic?.jpg?.image_url ||
        pic?.webp?.image_url
      const clean = sanitizeImageUrl(candidate)
      if (clean && !urls.includes(clean)) {
        urls.push(clean)
      }
    }
    return urls
  } catch {
    return []
  }
}

export interface DiscoveredRelation {
  sourceType: MediaType
  sourceId: number
  sourceExternalId?: number | string | null
  targetType: MediaType
  targetExternalId: number | string
  targetLocalId: number
  type: string
}

export interface EntitySyncResult {
  synced: boolean
  discoveredRelations: DiscoveredRelation[]
}

export function mapRelationType(rawType: string): RelationType {
  const norm = rawType.toUpperCase().replace(/\s+/g, "_")
  switch (norm) {
    case "PREQUEL":
      return "PREQUEL"
    case "SEQUEL":
      return "SEQUEL"
    case "ADAPTATION":
      return "ADAPTATION"
    case "SIDE_STORY":
      return "SIDE_STORY"
    case "SPIN_OFF":
      return "SPIN_OFF"
    case "SUMMARY":
      return "SUMMARY"
    case "ALTERNATIVE":
      return "ALTERNATIVE"
    case "CHARACTER":
      return "CHARACTER"
    case "PARENT":
    case "SOURCE":
    case "COMPILATION":
    case "CONTAINS":
    case "OTHER":
      return "OTHER"
    default:
      return "UNKNOWN"
  }
}

export class MediaEntitySyncer extends BaseMediaSyncer {
  private static async upsertGenres(
    genreNames?: string[]
  ): Promise<Array<{ id: number }>> {
    if (!genreNames || genreNames.length === 0) return []
    const results: Array<{ id: number }> = []
    for (const name of genreNames) {
      const clean = name.trim()
      if (!clean) continue
      const slug =
        clean
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") || "genre"
      try {
        let genre = await prisma.orm.public.Genre.where({ name: clean })
          .select("id")
          .first()
        if (!genre) {
          genre = await prisma.orm.public.Genre.create({ name: clean, slug })
        }
        results.push({ id: genre.id })
      } catch {
        /* ignored */
      }
    }
    return results
  }

  private static async upsertTags(
    tags?: Array<
      | string
      | {
          name?: string
          tag?: string
          tagName?: string
          category?: string
          description?: string
          helpText?: string
        }
    >
  ): Promise<Array<{ id: number }>> {
    if (!tags || tags.length === 0) return []
    const results: Array<{ id: number }> = []
    const seen = new Set<string>()

    for (const item of tags) {
      const rawName =
        typeof item === "string" ? item : item.name || item.tag || item.tagName
      const name = rawName?.trim()
      if (!name || !isNaN(Number(name))) continue
      const key = name.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)

      const slug =
        key.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "tag"
      const category =
        typeof item === "object"
          ? item.category?.trim() || item.tagName?.trim()
          : undefined
      const description =
        typeof item === "object"
          ? item.description?.trim() || item.helpText?.trim()
          : undefined

      try {
        let tag = await prisma.orm.public.Tag.where({ name })
          .select("id")
          .first()
        if (!tag) {
          tag = await prisma.orm.public.Tag.create({
            name,
            slug,
            category: category || null,
            description: description || null,
          })
        }
        results.push({ id: tag.id })
      } catch {
        try {
          const fallback = await prisma.orm.public.Tag.where({ name })
            .select("id")
            .first()
          if (fallback) results.push({ id: fallback.id })
        } catch {
          /* ignored */
        }
      }
    }
    return results
  }

  private static async upsertStudio(data: {
    name: string
    anilistId?: number
    tvDBId?: number
    isAnimationStudio?: boolean
    siteUrl?: string
  }): Promise<{ id: number }> {
    const cleanName = data.name.trim()
    try {
      if (data.tvDBId) {
        const existing = await prisma.orm.public.Studio.where({
          tvDBId: data.tvDBId,
        })
          .select("id")
          .first()
        if (existing) return existing
      }
      if (data.anilistId) {
        const existing = await prisma.orm.public.Studio.where({
          anilistId: data.anilistId,
        })
          .select("id")
          .first()
        if (existing) return existing
      }
      const existingByName = await prisma.orm.public.Studio.where({
        name: cleanName,
      })
        .select("id")
        .first()
      if (existingByName) return existingByName

      return await prisma.orm.public.Studio.create({
        name: cleanName,
        tvDBId: data.tvDBId || null,
        anilistId: data.anilistId || null,
        isAnimationStudio: data.isAnimationStudio || false,
        siteUrl: data.siteUrl || null,
      })
    } catch {
      const fallback = await prisma.orm.public.Studio.where({ name: cleanName })
        .select("id")
        .first()
      if (fallback) return fallback
      throw new Error(`Failed to upsert studio "${cleanName}"`)
    }
  }

  private static async linkMediaStudio(
    mediaType: "ANIME" | "MOVIE" | "TV" | "GAME" | "BOOK",
    mediaId: number,
    studioId: number,
    isMain = false
  ): Promise<void> {
    try {
      const existing = await prisma.orm.public.MediaStudio.where({
        mediaType,
        mediaId,
        studioId,
      })
        .select("id")
        .first()

      if (!existing) {
        await prisma.orm.public.MediaStudio.create({
          mediaType,
          mediaId,
          studioId,
          isMain,
          animeId: mediaType === "ANIME" ? mediaId : null,
          movieId: mediaType === "MOVIE" ? mediaId : null,
          tvId: mediaType === "TV" ? mediaId : null,
          gameId: mediaType === "GAME" ? mediaId : null,
          bookId: mediaType === "BOOK" ? mediaId : null,
        })
      }
    } catch {
      /* ignored */
    }
  }

  private static async upsertTvdbPerson(c: TvdbCharacter) {
    if (!c.personName && !c.peopleId) return null
    const pName = (c.personName || "Unknown Person").trim()
    const pImg = sanitizeImageUrl(normalizeTvdbImageUrl(c.personImgURL))
    let personRecord = c.peopleId
      ? await prisma.orm.public.Person.where({ tvDBId: c.peopleId })
          .select("id", "image")
          .first()
      : null
    if (!personRecord) {
      personRecord = await prisma.orm.public.Person.where({
        namePrimary: pName,
      })
        .select("id", "image")
        .first()
    }
    if (!personRecord) {
      return await prisma.orm.public.Person.create({
        tvDBId: c.peopleId || null,
        namePrimary: pName,
        nameAlternative: [],
        image: pImg,
        primaryOccupations: [],
        yearsActive: [],
      }).catch(() => null)
    }
    if (!personRecord.image && pImg) {
      await prisma.orm.public.Person.where({ id: personRecord.id })
        .update({ image: pImg })
        .catch((err) => logger.warn("Background operation failed:", err))
    }
    return personRecord
  }

  private static async upsertTvdbCharacter(c: TvdbCharacter) {
    if (!c.name) return null
    const cName = c.name.trim()
    const cImg = sanitizeImageUrl(normalizeTvdbImageUrl(c.image))
    let charRecord = c.id
      ? await prisma.orm.public.Character.where({ tvDBId: c.id })
          .select("id", "image")
          .first()
      : null
    if (!charRecord) {
      charRecord = await prisma.orm.public.Character.where({
        namePrimary: cName,
      })
        .select("id", "image")
        .first()
    }
    if (!charRecord) {
      return await prisma.orm.public.Character.create({
        tvDBId: c.id || null,
        namePrimary: cName,
        nameAlternative: [],
        nameAlternativeSpoiler: [],
        image: cImg,
        favorites: 0,
      }).catch(() => null)
    }
    if (!charRecord.image && cImg) {
      await prisma.orm.public.Character.where({ id: charRecord.id })
        .update({ image: cImg })
        .catch((err) => logger.warn("Background operation failed:", err))
    }
    return charRecord
  }

  private static mapTvdbStaffRole(
    c: TvdbCharacter,
    isActor: boolean
  ): Parameters<typeof prisma.orm.public.MediaStaff.create>[0]["role"] {
    const rawRole = (
      c.typeName ||
      c.peopleType ||
      (isActor ? "CAST" : "OTHER")
    ).toUpperCase()
    if (rawRole.includes("DIRECTOR")) return "DIRECTOR"
    if (rawRole.includes("WRITER") || rawRole.includes("SCRIPT"))
      return "SCRIPT"
    if (rawRole.includes("PRODUCER")) {
      return rawRole.includes("EXEC") ? "EXECUTIVE_PRODUCER" : "PRODUCER"
    }
    if (rawRole.includes("MUSIC") || rawRole.includes("COMPOSER"))
      return "COMPOSER"
    if (rawRole.includes("ACTOR") || rawRole.includes("CAST")) return "CAST"
    if (rawRole.includes("AUTHOR")) return "AUTHOR"
    if (rawRole.includes("ART") || rawRole.includes("ILLUSTRAT"))
      return "ILLUSTRATOR"
    return "OTHER"
  }

  private static async upsertTvdbMediaCastOrStaff(
    mediaType: "MOVIE" | "TV",
    mediaId: number,
    c: TvdbCharacter,
    isActor: boolean,
    personRecord: { id: number } | null,
    charRecord: { id: number } | null
  ): Promise<void> {
    if (isActor && charRecord) {
      const role = c.isFeatured ? "MAIN" : "SUPPORTING"
      const existingMC = await prisma.orm.public.MediaCharacter.where({
        mediaType,
        mediaId,
        characterId: charRecord.id,
      })
        .select("id", "actorId")
        .first()

      if (existingMC) {
        if (personRecord && existingMC.actorId !== personRecord.id) {
          await prisma.orm.public.MediaCharacter.where({ id: existingMC.id })
            .update({
              actorId: personRecord.id,
              role,
              movieId: mediaType === "MOVIE" ? mediaId : null,
              tvId: mediaType === "TV" ? mediaId : null,
            })
            .catch((err) => logger.warn("Background operation failed:", err))
        }
      } else {
        await prisma.orm.public.MediaCharacter.create({
          mediaType,
          mediaId,
          characterId: charRecord.id,
          actorId: personRecord?.id || null,
          role,
          movieId: mediaType === "MOVIE" ? mediaId : null,
          tvId: mediaType === "TV" ? mediaId : null,
        }).catch((err) => logger.warn("Background operation failed:", err))
      }
      return
    }

    if (!personRecord) return
    const staffRole = this.mapTvdbStaffRole(c, isActor)
    const existingMS = await prisma.orm.public.MediaStaff.where({
      mediaType,
      mediaId,
      personId: personRecord.id,
      role: staffRole,
    })
      .select("id")
      .first()

    if (!existingMS) {
      await prisma.orm.public.MediaStaff.create({
        mediaType,
        mediaId,
        personId: personRecord.id,
        role: staffRole,
        customRole: c.typeName || c.peopleType || null,
        movieId: mediaType === "MOVIE" ? mediaId : null,
        tvId: mediaType === "TV" ? mediaId : null,
      }).catch((err) => logger.warn("Background operation failed:", err))
    }
  }

  private static async syncTvdbCharactersAndStaff(
    mediaType: "MOVIE" | "TV",
    mediaId: number,
    characters?: TvdbCharacter[]
  ): Promise<void> {
    if (!characters || !Array.isArray(characters) || characters.length === 0) {
      return
    }
    const seenCast = new Set<string>()
    for (const c of characters) {
      const key = `${c.id}_${c.peopleId}_${c.name}_${c.personName}`
      if (seenCast.has(key)) continue
      seenCast.add(key)

      const isActor =
        !c.peopleType ||
        c.peopleType.toLowerCase() === "actor" ||
        c.type === TVDB_TYPE.ARTWORK_BACKGROUND ||
        (Boolean(c.typeName) && c.typeName!.toLowerCase() === "actor")

      const [personRecord, charRecord] = await Promise.all([
        this.upsertTvdbPerson(c),
        isActor ? this.upsertTvdbCharacter(c) : Promise.resolve(null),
      ])
      await this.upsertTvdbMediaCastOrStaff(
        mediaType,
        mediaId,
        c,
        isActor,
        personRecord,
        charRecord
      )
    }
  }

  private static async handleMusicRelation(
    sourceType: MediaType,
    sourceId: number,
    edge: {
      node?: {
        id?: number
        title?: {
          userPreferred?: string | null
          english?: string | null
          romaji?: string | null
        } | null
        format?: string | null
      } | null
      relationType?: string | null
    }
  ): Promise<void> {
    const rawTitle =
      edge.node?.title?.userPreferred ||
      edge.node?.title?.english ||
      edge.node?.title?.romaji ||
      ""
    const musicTitle = rawTitle.trim()
    if (!musicTitle) return

    try {
      logger.info(
        `${c.cyan("🎵 [Music Relation]")}: Discovered music relation "${c.yellow(musicTitle)}" for ${sourceType} #${sourceId}; querying Deezer...`
      )

      const tracks = await deezerProvider
        .searchTracks(musicTitle, BOREALIS_SYNC.DEEZER_CASCADE_LIMIT)
        .catch(() => [])
      let musicStub: PreviewResult | null = null

      if (tracks && tracks.length > 0 && tracks[0]) {
        musicStub = await MediaPreviewSyncer.upsertMusicTrackSearchPreview(
          tracks[0]
        )
      } else {
        const albums = await deezerProvider
          .searchAlbums(musicTitle, BOREALIS_SYNC.DEEZER_CASCADE_LIMIT)
          .catch(() => [])
        if (albums && albums.length > 0 && albums[0]) {
          musicStub = await MediaPreviewSyncer.upsertMusicAlbumSearchPreview(
            albums[0]
          )
        }
      }

      if (musicStub) {
        const existingRel = await prisma.orm.public.MediaRelation.where({
          sourceType,
          sourceId,
          targetType: "MUSIC" as MediaType,
          targetId: musicStub.id,
          type: "OTHER" as RelationType,
        }).first()
        if (!existingRel) {
          await prisma.orm.public.MediaRelation.create({
            sourceType,
            sourceId,
            targetType: "MUSIC" as MediaType,
            targetId: musicStub.id,
            type: "OTHER" as RelationType,
          }).catch((err) => {
            logger.warn("Background operation failed:", err)
          })
        }

        await MediaQueueManager.enqueueMediaUpdate("MUSIC", musicStub.id, {
          externalId: musicStub.externalId,
          priority: 3,
          depth: 0,
          maxDepth: 0,
          jobId: `media-update-MUSIC-${musicStub.id}`,
        }).catch((err) => {
          logger.warn("Background operation failed:", err)
        })

        logger.info(
          `${c.green("✅ [Music Relation Synced]")}: Linked Deezer Music #${musicStub.id} ("${musicStub.titlePrimary}") to ${sourceType} #${sourceId}`
        )
      } else {
        logger.info(
          `${c.dim("⏩ [Music Relation Skipped]")}: No matching Deezer track/album found for "${musicTitle}"`
        )
      }
    } catch (err) {
      logger.warn(
        `${c.red("⚠️ [Music Relation Error]")}: Failed to resolve music relation "${musicTitle}": ${err instanceof Error ? err.message : err}`
      )
    }
  }

  private static async upsertAniListCharacter(
    node: NonNullable<
      NonNullable<AniListAnimePayload["characters"]>["edges"]
    >[number]["node"]
  ) {
    const anilistCharId = node.id
    const charImage = sanitizeImageUrl(
      node.image?.large || node.image?.medium || null
    )
    const charHeight = normalizeAniListHeight(node.height)
    const char = await prisma.orm.public.Character.where({
      anilistId: anilistCharId,
    })
      .select("id", "image")
      .first()

    if (!char) {
      return await prisma.orm.public.Character.create({
        anilistId: anilistCharId,
        namePrimary: node.name.full,
        nameNative: node.name.native || null,
        nameAlternative: node.name.alternative || [],
        nameAlternativeSpoiler: node.name.alternativeSpoiler || [],
        image: charImage,
        description: node.description || null,
        gender: node.gender || null,
        age: node.age || null,
        height: charHeight as Parameters<
          typeof prisma.orm.public.Character.create
        >[0]["height"],
        favorites: node.favourites || 0,
      })
    }

    await prisma.orm.public.Character.where({ id: char.id })
      .update({
        ...(!char.image && charImage ? { image: charImage } : {}),
        ...(node.description ? { description: node.description } : {}),
        ...(node.gender ? { gender: node.gender } : {}),
        ...(node.age ? { age: node.age } : {}),
        ...(charHeight
          ? {
              height: charHeight as Parameters<
                typeof prisma.orm.public.Character.create
              >[0]["height"],
            }
          : {}),
      })
      .catch((err) => logger.warn("Background operation failed:", err))

    return char
  }

  private static async upsertAniListVoiceActor(va: {
    id: number
    languageV2?: string | null
    name?: { full?: string | null; native?: string | null } | null
    image?: { large?: string | null; medium?: string | null } | null
    height?: Parameters<typeof normalizeAniListHeight>[0]
  }) {
    if (!va?.name?.full) return null
    const vaImage = sanitizeImageUrl(
      va.image?.large || va.image?.medium || null
    )
    const vaHeight = normalizeAniListHeight(va.height)
    const person = await prisma.orm.public.Person.where({ anilistId: va.id })
      .select("id", "image")
      .first()

    if (!person) {
      return await prisma.orm.public.Person.create({
        anilistId: va.id,
        namePrimary: va.name.full,
        nameNative: va.name.native || null,
        nameAlternative: [],
        image: vaImage,
        height: vaHeight as Parameters<
          typeof prisma.orm.public.Person.create
        >[0]["height"],
        language: va.languageV2 || null,
        primaryOccupations: [],
        yearsActive: [],
      })
    }

    if ((!person.image && vaImage) || vaHeight) {
      await prisma.orm.public.Person.where({ id: person.id })
        .update({
          ...(!person.image && vaImage ? { image: vaImage } : {}),
          ...(vaHeight
            ? {
                height: vaHeight as Parameters<
                  typeof prisma.orm.public.Person.create
                >[0]["height"],
              }
            : {}),
        })
        .catch((err) => logger.warn("Background operation failed:", err))
    }

    return person
  }

  private static async linkAniListMediaCharacter(
    mediaType: "ANIME" | "MANGA",
    mediaId: number,
    characterId: number,
    actorId: number | null,
    role: "MAIN" | "SUPPORTING" | "BACKGROUND"
  ): Promise<void> {
    const existingMC = await prisma.orm.public.MediaCharacter.where({
      mediaType,
      mediaId,
      characterId,
      actorId,
    }).first()

    if (existingMC) {
      await prisma.orm.public.MediaCharacter.where({ id: existingMC.id })
        .update({
          role,
          animeId: mediaType === "ANIME" ? mediaId : null,
          mangaId: mediaType === "MANGA" ? mediaId : null,
        })
        .catch((err) => logger.warn("Background operation failed:", err))
    } else {
      await prisma.orm.public.MediaCharacter.create({
        mediaType,
        mediaId,
        characterId,
        actorId,
        role,
        animeId: mediaType === "ANIME" ? mediaId : null,
        mangaId: mediaType === "MANGA" ? mediaId : null,
      }).catch((err) => logger.warn("Background operation failed:", err))
    }
  }

  private static async syncMediaCharacters(
    mediaType: "ANIME" | "MANGA",
    mediaId: number,
    characters?: AniListAnimePayload["characters"]
  ): Promise<void> {
    if (!characters?.edges || !Array.isArray(characters.edges)) return

    const syncedCharacterIds: number[] = []
    const knownAnilistToLocal = new Map<number, number>()

    for (const edge of characters.edges) {
      if (!edge?.node?.name?.full) continue
      const anilistCharId = edge.node.id
      try {
        const char = await this.upsertAniListCharacter(edge.node)
        syncedCharacterIds.push(char.id)
        if (anilistCharId) knownAnilistToLocal.set(anilistCharId, char.id)

        const role =
          edge.role === "MAIN"
            ? "MAIN"
            : edge.role === "SUPPORTING"
              ? "SUPPORTING"
              : "BACKGROUND"

        const voiceActors = (
          edge as {
            voiceActors?: Array<
              Parameters<typeof MediaEntitySyncer.upsertAniListVoiceActor>[0]
            >
          }
        ).voiceActors

        if (
          voiceActors &&
          Array.isArray(voiceActors) &&
          voiceActors.length > 0
        ) {
          for (const va of voiceActors) {
            const person = await this.upsertAniListVoiceActor(va)
            if (!person) continue
            await this.linkAniListMediaCharacter(
              mediaType,
              mediaId,
              char.id,
              person.id,
              role
            )
          }
        } else {
          await this.linkAniListMediaCharacter(
            mediaType,
            mediaId,
            char.id,
            null,
            role
          )
        }
      } catch (err) {
        logger.warn(
          `Failed to sync character for ${mediaType} #${mediaId}: ${err instanceof Error ? err.message : err}`
        )
      }
    }

    if (syncedCharacterIds.length > 0) {
      await resolveCharacterDescriptionLinks(
        syncedCharacterIds,
        knownAnilistToLocal
      ).catch((err) => {
        logger.warn(
          `Failed to resolve character description links for ${mediaType} #${mediaId}: ${err instanceof Error ? err.message : err}`
        )
      })
    }
  }

  private static async syncMediaStaff(
    mediaType: "ANIME" | "MANGA",
    mediaId: number,
    staff?: AniListAnimePayload["staff"]
  ): Promise<void> {
    if (!staff?.edges || !Array.isArray(staff.edges)) return

    for (const edge of staff.edges) {
      if (!edge?.node?.name?.full) continue
      const anilistPersonId = edge.node.id
      const staffImage = sanitizeImageUrl(
        edge.node.image?.large || edge.node.image?.medium || null
      )

      try {
        let person = await prisma.orm.public.Person.where({
          anilistId: anilistPersonId,
        })
          .select("id", "image")
          .first()

        const staffHeight = normalizeAniListHeight(edge.node.height)

        if (!person) {
          person = await prisma.orm.public.Person.create({
            anilistId: anilistPersonId,
            namePrimary: edge.node.name.full,
            nameNative: edge.node.name.native || null,
            nameAlternative: edge.node.name.alternative || [],
            image: staffImage,
            description: edge.node.description || null,
            height: staffHeight as Parameters<
              typeof prisma.orm.public.Person.create
            >[0]["height"],
            primaryOccupations: edge.node.primaryOccupations || [],
            yearsActive: [],
          })
        } else {
          await prisma.orm.public.Person.where({ id: person.id })
            .update({
              ...(!person.image && staffImage ? { image: staffImage } : {}),
              ...(edge.node.description
                ? { description: edge.node.description }
                : {}),
              ...(staffHeight
                ? {
                    height: staffHeight as Parameters<
                      typeof prisma.orm.public.Person.create
                    >[0]["height"],
                  }
                : {}),
            })
            .catch((err) => {
              logger.warn("Background operation failed:", err)
            })
        }

        const existingStaff = await prisma.orm.public.MediaStaff.where({
          mediaType,
          mediaId,
          personId: person.id,
          role: "OTHER",
        }).first()

        if (existingStaff) {
          await prisma.orm.public.MediaStaff.where({ id: existingStaff.id })
            .update({
              customRole: edge.role,
              animeId: mediaType === "ANIME" ? mediaId : null,
              mangaId: mediaType === "MANGA" ? mediaId : null,
            })
            .catch((err) => {
              logger.warn("Background operation failed:", err)
            })
        } else {
          await prisma.orm.public.MediaStaff.create({
            mediaType,
            mediaId,
            personId: person.id,
            role: "OTHER",
            customRole: edge.role,
            animeId: mediaType === "ANIME" ? mediaId : null,
            mangaId: mediaType === "MANGA" ? mediaId : null,
          }).catch((err) => {
            logger.warn("Background operation failed:", err)
          })
        }
      } catch (err) {
        logger.warn(
          `Failed to sync staff member for ${mediaType} #${mediaId}: ${err instanceof Error ? err.message : err}`
        )
      }
    }
  }

  /**
   * Fully synchronizes an Anime entity from AniList, discovers connected relations,
   * creates local preview stubs, and establishes MediaRelation edges.
   */
  private static buildAnimeSources(
    alData: AniListAnimePayload,
    mappedIds: Awaited<ReturnType<typeof animeMappingProvider.lookup>>
  ): Record<string, unknown> {
    const sources: Record<string, unknown> = {
      anilist: {
        id: alData.id,
        url: alData.siteUrl || `https://anilist.co/anime/${alData.id}`,
      },
    }
    if (alData.idMal) {
      sources.myanimelist = {
        id: alData.idMal,
        url: `https://myanimelist.net/anime/${alData.idMal}`,
      }
    }
    if (mappedIds?.anidbId) {
      sources.anidb = {
        id: mappedIds.anidbId,
        url: `https://anidb.net/anime/${mappedIds.anidbId}`,
      }
    }
    if (mappedIds?.tvdbId) {
      sources.thetvdb = {
        id: mappedIds.tvdbId,
        url: `https://thetvdb.com/dereferrer/series/${mappedIds.tvdbId}`,
      }
    }
    if (mappedIds?.bangumiId) {
      sources.bangumi = {
        id: mappedIds.bangumiId,
        url: `https://bgm.tv/subject/${mappedIds.bangumiId}`,
      }
    }
    if (mappedIds?.kitsuId) {
      sources.kitsu = {
        id: mappedIds.kitsuId,
        url: `https://kitsu.app/anime/${mappedIds.kitsuId}`,
      }
    }
    if (mappedIds?.imdbId) {
      sources.imdb = {
        id: mappedIds.imdbId,
        url: `https://www.imdb.com/title/${mappedIds.imdbId}`,
      }
    }
    if (mappedIds?.tmdbId) {
      sources.tmdb = {
        id: mappedIds.tmdbId,
        url: `https://www.themoviedb.org/tv/${mappedIds.tmdbId}`,
      }
    }
    return sources
  }

  private static buildAnimeImages(
    alData: AniListAnimePayload,
    tvdbImages: string[],
    malPictures: string[]
  ) {
    const animeCover = sanitizeImageUrl(
      alData.coverImage?.extraLarge ||
        alData.coverImage?.large ||
        alData.coverImage?.medium
    )
    const animeBanner = sanitizeImageUrl(alData.bannerImage)
    const animeCharImages: string[] = []
    const animePeopleImages: string[] = []
    for (const edge of alData.characters?.edges ?? []) {
      const cImg = edge?.node?.image?.large || edge?.node?.image?.medium
      if (cImg) animeCharImages.push(cImg)
      for (const va of (
        edge as {
          voiceActors?: Array<{
            image?: { large?: string | null; medium?: string | null } | null
          }>
        }
      )?.voiceActors ?? []) {
        const vImg = va?.image?.large || va?.image?.medium
        if (vImg) animePeopleImages.push(vImg)
      }
    }
    for (const edge of alData.staff?.edges ?? []) {
      const sImg = edge?.node?.image?.large || edge?.node?.image?.medium
      if (sImg) animePeopleImages.push(sImg)
    }
    return {
      animeCover,
      animeBanner,
      animeImages: buildCategorizedImages({
        posters: [animeCover],
        banners: [animeBanner],
        screencaps: [
          (alData.trailer as { thumbnail?: string } | null)?.thumbnail,
        ],
        thetvdb: tvdbImages,
        mal: malPictures,
        characters: animeCharImages,
        people: animePeopleImages,
      }),
    }
  }

  private static async ensureAniListRelationTarget(
    targetType: MediaType,
    targetExternalId: number,
    node: NonNullable<
      NonNullable<
        NonNullable<AniListAnimePayload["relations"]>["edges"]
      >[number]["node"]
    >
  ): Promise<number> {
    const targetTitle =
      node.title?.english ||
      node.title?.userPreferred ||
      node.title?.romaji ||
      `${targetType === "ANIME" ? "Anime" : "Manga"} #${targetExternalId}`
    const cover =
      node.coverImage?.extraLarge ||
      node.coverImage?.large ||
      node.coverImage?.medium ||
      null

    if (targetType === "ANIME") {
      let targetAnime = await prisma.orm.public.Anime.where({
        anilistId: targetExternalId,
      })
        .select("id")
        .first()
      if (!targetAnime) {
        targetAnime = await prisma.orm.public.Anime.create({
          anilistId: targetExternalId,
          titlePrimary: targetTitle,
          titleSecondary: node.title?.romaji || node.title?.english || null,
          titleNative: node.title?.native || null,
          coverImage: cover,
          format: mapAnimeFormat(node.format),
          synonyms: [],
        })
      }
      return targetAnime.id
    }

    let targetManga = await prisma.orm.public.Manga.where({
      anilistId: targetExternalId,
    })
      .select("id")
      .first()
    if (!targetManga) {
      targetManga = await prisma.orm.public.Manga.create({
        anilistId: targetExternalId,
        titlePrimary: targetTitle,
        titleSecondary: node.title?.romaji || node.title?.english || null,
        titleNative: node.title?.native || null,
        coverImage: cover,
        format: mapMangaFormat(node.format),
        synonyms: [],
      })
    }
    return targetManga.id
  }

  private static async syncAniListRelations(
    sourceType: "ANIME" | "MANGA",
    sourceId: number,
    sourceExternalId: number,
    edges?: NonNullable<AniListAnimePayload["relations"]>["edges"]
  ): Promise<DiscoveredRelation[]> {
    const discoveredRelations: DiscoveredRelation[] = []
    if (!edges || !Array.isArray(edges)) return discoveredRelations

    for (const edge of edges) {
      if (!edge?.node) continue
      const isMusic =
        edge.node.format === "MUSIC" || (edge.node.type as string) === "MUSIC"
      if (isMusic) {
        await this.handleMusicRelation(sourceType, sourceId, edge)
        continue
      }

      const rawRelType = edge.relationType
      if (!rawRelType) continue
      const relType = mapRelationType(rawRelType)
      if (relType === "UNKNOWN") continue

      const targetType: MediaType =
        edge.node.type === "MANGA" ? "MANGA" : "ANIME"
      const targetExternalId = edge.node.id
      if (!targetExternalId) continue

      const localTargetId = await this.ensureAniListRelationTarget(
        targetType,
        targetExternalId,
        edge.node
      )
      const existingRel = await prisma.orm.public.MediaRelation.where({
        sourceType,
        sourceId,
        targetType,
        targetId: localTargetId,
        type: relType,
      }).first()

      if (!existingRel) {
        await prisma.orm.public.MediaRelation.create({
          sourceType,
          sourceId,
          targetType,
          targetId: localTargetId,
          type: relType,
        }).catch((err) => logger.warn("Background operation failed:", err))
      }

      discoveredRelations.push({
        sourceType,
        sourceId,
        sourceExternalId,
        targetType,
        targetExternalId,
        targetLocalId: localTargetId,
        type: relType,
      })
    }

    return discoveredRelations
  }

  private static async syncAnimeTaxonomiesAndStudios(
    animeId: number,
    alData: AniListAnimePayload,
    genreRecords: Array<{ id: number }>
  ): Promise<void> {
    if (genreRecords.length > 0) {
      try {
        await prisma.orm.public.AnimeGenre.where({ animeId }).deleteAll()
      } catch {
        /* ignored */
      }
      for (const g of genreRecords) {
        await prisma.orm.public.AnimeGenre.create({
          animeId,
          genreId: g.id,
        }).catch((err) => logger.warn("Background operation failed:", err))
      }
    }

    const alTags = (
      alData as {
        tags?: Array<{
          name: string
          description?: string
          category?: string
          isAdult?: boolean
        }>
      }
    ).tags
    if (alTags && Array.isArray(alTags)) {
      const tagRecords = await this.upsertTags(alTags)
      if (tagRecords.length > 0) {
        try {
          await prisma.orm.public.AnimeTag.where({ animeId }).deleteAll()
        } catch {
          /* ignored */
        }
        for (const t of tagRecords) {
          await prisma.orm.public.AnimeTag.create({
            animeId,
            tagId: t.id,
          }).catch((err) => logger.warn("Background operation failed:", err))
        }
      }
    }

    if (alData.studios?.edges && Array.isArray(alData.studios.edges)) {
      for (const edge of alData.studios.edges) {
        if (!edge?.node?.name) continue
        try {
          const studio = await this.upsertStudio({
            name: edge.node.name,
            anilistId: edge.node.id,
            isAnimationStudio: edge.node.isAnimationStudio,
            siteUrl: edge.node.siteUrl,
          })
          await this.linkMediaStudio(
            "ANIME",
            animeId,
            studio.id,
            Boolean(edge.isMain)
          )
        } catch (err) {
          logger.warn("Failed to link anime studio:", err)
        }
      }
    }
  }

  private static async persistAnimeRecord(
    animeId: number,
    alData: AniListAnimePayload,
    mappedIds: Awaited<ReturnType<typeof animeMappingProvider.lookup>>,
    sources: Record<string, unknown>,
    animeCover: string | null | undefined,
    animeBanner: string | null | undefined,
    animeImages: ReturnType<typeof buildCategorizedImages>,
    now: Date,
    nowUnix: number
  ) {
    await prisma.orm.public.Anime.where({ id: animeId }).update({
      titlePrimary:
        alData.title.english ||
        alData.title.userPreferred ||
        alData.title.romaji ||
        undefined,
      titleSecondary: alData.title.romaji || alData.title.english || undefined,
      titleNative: alData.title.native || undefined,
      description: alData.description || undefined,
      coverImage: animeCover || undefined,
      bannerImage: animeBanner || undefined,
      episodeCount: alData.episodes || undefined,
      alAverageScore: alData.averageScore || undefined,
      alPopularity: alData.popularity || undefined,
      alFavorites: alData.favourites || undefined,
      seasonYear: alData.seasonYear || undefined,
      seasonSeason:
        (alData.season as Parameters<
          typeof prisma.orm.public.Anime.create
        >[0]["seasonSeason"]) || undefined,
      format:
        (alData.format as Parameters<
          typeof prisma.orm.public.Anime.create
        >[0]["format"]) || undefined,
      status: alData.status ? normalizeMediaStatus(alData.status) : undefined,
      startDateYear: alData.startDate?.year || undefined,
      startDateMonth: alData.startDate?.month || undefined,
      startDateDay: alData.startDate?.day || undefined,
      endDateYear: alData.endDate?.year || undefined,
      endDateMonth: alData.endDate?.month || undefined,
      endDateDay: alData.endDate?.day || undefined,
      countryOfOrigin: alData.countryOfOrigin || undefined,
      synonyms:
        alData.synonyms && alData.synonyms.length > 0
          ? alData.synonyms
          : undefined,
      trailers: alData.trailer ? [alData.trailer] : undefined,
      malId: alData.idMal || undefined,
      tvDBId: mappedIds?.tvdbId || undefined,
      aniDBId: mappedIds?.anidbId || undefined,
      bangumiId: mappedIds?.bangumiId || undefined,
      kitsuId: mappedIds?.kitsuId || undefined,
      sources: sources as Parameters<
        typeof prisma.orm.public.Anime.create
      >[0]["sources"],
      images: animeImages as Parameters<
        typeof prisma.orm.public.Anime.create
      >[0]["images"],
      alUpdatedAt: nowUnix,
      updatedAt: now,
    })
  }

  static async syncAnime(
    animeId: number,
    externalId?: number | string | null
  ): Promise<EntitySyncResult> {
    try {
      let anilistId: number | null = externalId ? Number(externalId) : null
      if (!anilistId) {
        const record = await prisma.orm.public.Anime.where({ id: animeId })
          .select("anilistId")
          .first()
        anilistId = record?.anilistId ?? null
      }

      if (!anilistId) {
        logger.warn(
          `${c.yellow("⚠️ [Missing ID]")}: Cannot sync Anime #${animeId}: missing AniList ID`
        )
        return { synced: false, discoveredRelations: [] }
      }

      logger.info(
        `${c.magenta("📡 [1/2]")} Querying AniList GraphQL API for Anime #${anilistId} (Local #${animeId})...`
      )
      const alData = await anilistProvider.fetchAnime(anilistId)
      if (!alData) {
        logger.warn(
          `${c.yellow("⚠️ [AniList Empty]")}: No anime data returned for AniList #${anilistId}`
        )
        return { synced: false, discoveredRelations: [] }
      }

      const displayTitle =
        alData.title.userPreferred ||
        alData.title.english ||
        alData.title.romaji ||
        "Unknown"
      const genreRecords = await this.upsertGenres(alData.genres)
      logger.info(
        `${c.magenta("📥 [1/2]")} AniList received: "${c.bold(displayTitle)}" (episodes=${alData.episodes || "N/A"}, duration=${alData.duration || "N/A"}m, genres=${genreRecords.length})`
      )

      const mappedIds = await animeMappingProvider
        .lookup({ anilistId, malId: alData.idMal || undefined })
        .catch(
          () => ({}) as Awaited<ReturnType<typeof animeMappingProvider.lookup>>
        )
      const sources = this.buildAnimeSources(alData, mappedIds)

      let tvdbImages: string[] = []
      if (mappedIds?.tvdbId) {
        tvdbImages = await tvdbProvider
          .fetchTvSeriesArtworks(mappedIds.tvdbId)
          .catch(() => [])
      }
      const malPictures = await fetchJikanPictures("anime", alData.idMal)
      const { animeCover, animeBanner, animeImages } = this.buildAnimeImages(
        alData,
        tvdbImages,
        malPictures
      )

      const now = new Date()
      const nowUnix = Math.floor(now.getTime() / TIME.MS_PER_SECOND)

      logger.info(
        `${c.blue("💾 [2/2]")} Upserting Anime #${animeId} record to database...`
      )
      await this.persistAnimeRecord(
        animeId,
        alData,
        mappedIds,
        sources,
        animeCover,
        animeBanner,
        animeImages,
        now,
        nowUnix
      )

      await this.syncAnimeTaxonomiesAndStudios(animeId, alData, genreRecords)
      await this.syncMediaCharacters("ANIME", animeId, alData.characters)
      await this.syncMediaStaff("ANIME", animeId, alData.staff)

      const discoveredRelations = await this.syncAniListRelations(
        "ANIME",
        animeId,
        anilistId,
        alData.relations?.edges
      )

      logger.info(
        `${c.green("✅ [Sync Complete]")} Successfully synced Anime #${animeId} ("${displayTitle}") with ${discoveredRelations.length} relations`
      )
      return { synced: true, discoveredRelations }
    } catch (err) {
      logger.error(
        `${c.red("❌ [Sync Error]")}: Failed to sync Anime #${animeId}: ${err instanceof Error ? err.message : err}`
      )
      return { synced: false, discoveredRelations: [] }
    }
  }

  private static buildMangaImages(
    alData: AniListMangaPayload,
    malPictures: string[]
  ) {
    const mangaCover = sanitizeImageUrl(
      alData.coverImage?.extraLarge ||
        alData.coverImage?.large ||
        alData.coverImage?.medium
    )
    const mangaBanner = sanitizeImageUrl(alData.bannerImage)
    const mangaCharImages: string[] = []
    const mangaPeopleImages: string[] = []
    for (const edge of alData.characters?.edges ?? []) {
      const cImg = edge?.node?.image?.large || edge?.node?.image?.medium
      if (cImg) mangaCharImages.push(cImg)
    }
    for (const edge of alData.staff?.edges ?? []) {
      const sImg = edge?.node?.image?.large || edge?.node?.image?.medium
      if (sImg) mangaPeopleImages.push(sImg)
    }
    return {
      mangaCover,
      mangaBanner,
      mangaImages: buildCategorizedImages({
        posters: [mangaCover],
        banners: [mangaBanner],
        mal: malPictures,
        characters: mangaCharImages,
        people: mangaPeopleImages,
      }),
    }
  }

  private static async syncMangaTaxonomies(
    mangaId: number,
    alData: AniListMangaPayload,
    genreRecords: Array<{ id: number }>
  ): Promise<void> {
    if (genreRecords.length > 0) {
      try {
        await prisma.orm.public.MangaGenre.where({ mangaId }).deleteAll()
      } catch {
        /* ignored */
      }
      for (const g of genreRecords) {
        await prisma.orm.public.MangaGenre.create({
          mangaId,
          genreId: g.id,
        }).catch((err) => logger.warn("Background operation failed:", err))
      }
    }

    const alTags = (
      alData as {
        tags?: Array<{
          name: string
          description?: string
          category?: string
          isAdult?: boolean
        }>
      }
    ).tags
    if (alTags && Array.isArray(alTags)) {
      const tagRecords = await this.upsertTags(alTags)
      if (tagRecords.length > 0) {
        try {
          await prisma.orm.public.MangaTag.where({ mangaId }).deleteAll()
        } catch {
          /* ignored */
        }
        for (const t of tagRecords) {
          await prisma.orm.public.MangaTag.create({
            mangaId,
            tagId: t.id,
          }).catch((err) => logger.warn("Background operation failed:", err))
        }
      }
    }
  }

  private static async persistMangaRecord(
    mangaId: number,
    alData: AniListMangaPayload,
    mappedIds: Awaited<ReturnType<typeof animeMappingProvider.lookupManga>>,
    mangaCover: string | null | undefined,
    mangaBanner: string | null | undefined,
    mangaImages: ReturnType<typeof buildCategorizedImages>,
    now: Date,
    nowUnix: number
  ) {
    await prisma.orm.public.Manga.where({ id: mangaId }).update({
      titlePrimary:
        alData.title.english ||
        alData.title.userPreferred ||
        alData.title.romaji ||
        undefined,
      titleSecondary: alData.title.romaji || alData.title.english || undefined,
      titleNative: alData.title.native || undefined,
      description: alData.description || undefined,
      coverImage: mangaCover || undefined,
      bannerImage: mangaBanner || undefined,
      images: mangaImages as Parameters<
        typeof prisma.orm.public.Manga.create
      >[0]["images"],
      chapterCount: alData.chapters || undefined,
      volumeCount: alData.volumes || undefined,
      alAverageScore: alData.averageScore || undefined,
      alPopularity: alData.popularity || undefined,
      alFavorites: alData.favourites || undefined,
      startDateYear: alData.startDate?.year || undefined,
      startDateMonth: alData.startDate?.month || undefined,
      startDateDay: alData.startDate?.day || undefined,
      endDateYear: alData.endDate?.year || undefined,
      endDateMonth: alData.endDate?.month || undefined,
      endDateDay: alData.endDate?.day || undefined,
      countryOfOrigin: alData.countryOfOrigin || undefined,
      synonyms:
        alData.synonyms && alData.synonyms.length > 0
          ? alData.synonyms
          : undefined,
      format:
        (alData.format as Parameters<
          typeof prisma.orm.public.Manga.create
        >[0]["format"]) || undefined,
      status: alData.status ? normalizeMediaStatus(alData.status) : undefined,
      malId: alData.idMal || undefined,
      mangaUpdatesId: mappedIds?.mangaUpdatesId || undefined,
      kitsuId: mappedIds?.kitsuId || undefined,
      bangumiId: mappedIds?.bangumiId || undefined,
      alUpdatedAt: nowUnix,
      updatedAt: now,
    })
  }

  static async syncManga(
    mangaId: number,
    externalId?: number | string | null
  ): Promise<EntitySyncResult> {
    try {
      let anilistId: number | null = externalId ? Number(externalId) : null
      if (!anilistId) {
        const record = await prisma.orm.public.Manga.where({ id: mangaId })
          .select("anilistId")
          .first()
        anilistId = record?.anilistId ?? null
      }

      if (!anilistId) {
        logger.warn(
          `${c.yellow("⚠️ [Missing ID]")}: Cannot sync Manga #${mangaId}: missing AniList ID`
        )
        return { synced: false, discoveredRelations: [] }
      }

      logger.info(
        `${c.magenta("📡 [1/2]")} Querying AniList GraphQL API for Manga #${anilistId} (Local #${mangaId})...`
      )
      const alData = await anilistProvider.fetchManga(anilistId)
      if (!alData) {
        logger.warn(
          `${c.yellow("⚠️ [AniList Empty]")}: No manga data returned for AniList #${anilistId}`
        )
        return { synced: false, discoveredRelations: [] }
      }

      const displayTitle =
        alData.title.userPreferred ||
        alData.title.english ||
        alData.title.romaji ||
        "Unknown"
      const genreRecords = await this.upsertGenres(alData.genres)
      logger.info(
        `${c.magenta("📥 [1/2]")} AniList received: "${c.bold(displayTitle)}" (chapters=${alData.chapters || "N/A"}, volumes=${alData.volumes || "N/A"}, genres=${genreRecords.length})`
      )

      const mappedIds = await animeMappingProvider
        .lookupManga({
          anilistId,
          malId: alData.idMal || undefined,
          title:
            alData.title.english ||
            alData.title.userPreferred ||
            alData.title.romaji ||
            "",
          titleNative: alData.title.native || undefined,
        })
        .catch(
          () =>
            ({}) as Awaited<ReturnType<typeof animeMappingProvider.lookupManga>>
        )

      const malPictures = await fetchJikanPictures("manga", alData.idMal)
      const { mangaCover, mangaBanner, mangaImages } = this.buildMangaImages(
        alData,
        malPictures
      )

      const now = new Date()
      const nowUnix = Math.floor(now.getTime() / TIME.MS_PER_SECOND)

      logger.info(
        `${c.blue("💾 [2/2]")} Upserting Manga #${mangaId} record to database...`
      )
      await this.persistMangaRecord(
        mangaId,
        alData,
        mappedIds,
        mangaCover,
        mangaBanner,
        mangaImages,
        now,
        nowUnix
      )

      await this.syncMangaTaxonomies(mangaId, alData, genreRecords)
      await this.syncMediaCharacters("MANGA", mangaId, alData.characters)
      await this.syncMediaStaff("MANGA", mangaId, alData.staff)

      const discoveredRelations = await this.syncAniListRelations(
        "MANGA",
        mangaId,
        anilistId,
        alData.relations?.edges as NonNullable<
          AniListAnimePayload["relations"]
        >["edges"]
      )

      logger.info(
        `${c.green("✅ [Sync Complete]")} Successfully synced Manga #${mangaId} ("${displayTitle}") with ${discoveredRelations.length} relations`
      )
      return { synced: true, discoveredRelations }
    } catch (err) {
      logger.error(
        `${c.red("❌ [Sync Error]")}: Failed to sync Manga #${mangaId}: ${err instanceof Error ? err.message : err}`
      )
      return { synced: false, discoveredRelations: [] }
    }
  }

  /**
   * Fully synchronizes a TV entity from TheTVDB.
   */
  private static parseYmdDate(raw?: string | null): {
    year?: number
    month?: number
    day?: number
  } {
    if (!raw) return {}
    const parts =
      raw
        .split("T")[0]
        ?.split("-")
        .map((s) => parseInt(s, 10)) || []
    return {
      year: parts[0] && !isNaN(parts[0]) ? parts[0] : undefined,
      month: parts[1] && !isNaN(parts[1]) ? parts[1] : undefined,
      day: parts[2] && !isNaN(parts[2]) ? parts[2] : undefined,
    }
  }

  private static parseTvdbRemoteIds(
    remoteIds?: Array<{ id: string; sourceName?: string; type?: number }>
  ): { imdbId?: string; tmdbId?: number } {
    let imdbId: string | undefined
    let tmdbId: number | undefined
    if (!remoteIds || !Array.isArray(remoteIds)) return {}
    for (const r of remoteIds) {
      if (r.sourceName?.toUpperCase() === "IMDB" || r.type === 2) {
        imdbId = r.id
      } else if (
        r.sourceName?.toLowerCase().includes("themoviedb") ||
        r.type === TVDB_TYPE.REMOTE_TMDB ||
        r.type === TVDB_TYPE.REMOTE_IMDB
      ) {
        const p = parseInt(r.id, 10)
        if (!isNaN(p)) tmdbId = p
      }
    }
    return { imdbId, tmdbId }
  }

  private static parseTvdbAgeRating(
    contentRatings?: Array<{
      country?: string
      name?: string
      fullname?: string
      description?: string
    }>
  ): { ageRating?: string; ageRatingGuide?: string } {
    if (
      !contentRatings ||
      !Array.isArray(contentRatings) ||
      contentRatings.length === 0
    ) {
      return {}
    }
    const usaRating =
      contentRatings.find((r) => r.country?.toLowerCase() === "usa") ||
      contentRatings[0]
    if (!usaRating) return {}
    return {
      ageRating: usaRating.name || usaRating.fullname || undefined,
      ageRatingGuide: usaRating.description || undefined,
    }
  }

  private static buildTvdbTitlesAndSynonyms(
    item: {
      name?: string | null
      originalLanguage?: string | null
      engTranslation?: { name?: string | null; overview?: string | null } | null
      overview?: string | null
      aliases?: unknown
    },
    fallbackTitle: string
  ) {
    const resolvedEng = item.engTranslation
    const titlePrimary = resolvedEng?.name?.trim() || item.name || fallbackTitle
    const titleSecondary =
      resolvedEng?.name && resolvedEng.name !== item.name
        ? (item.name ?? undefined)
        : undefined
    const titleNative =
      item.originalLanguage &&
      ["kor", "jpn", "zho", "zhtw", "ko", "ja", "zh"].includes(
        item.originalLanguage.toLowerCase()
      )
        ? (item.name ?? undefined)
        : undefined
    const description =
      resolvedEng?.overview?.trim() || item.overview || undefined

    const synonymsSet = new Set<string>()
    if (Array.isArray(item.aliases)) {
      for (const a of item.aliases as Array<{ name?: string } | string>) {
        if (typeof a === "string") {
          if (a.trim()) synonymsSet.add(a.trim())
        } else if (a && typeof a.name === "string" && a.name.trim()) {
          synonymsSet.add(a.name.trim())
        }
      }
    }
    if (titleSecondary && titleSecondary !== titlePrimary)
      synonymsSet.add(titleSecondary)
    if (titleNative && titleNative !== titlePrimary)
      synonymsSet.add(titleNative)
    synonymsSet.delete(titlePrimary)

    return {
      titlePrimary,
      titleSecondary,
      titleNative,
      description,
      synonyms: Array.from(synonymsSet),
    }
  }

  private static extractTvdbArtworks(
    image?: string | null,
    artworks?: Array<{ image?: string | null; type?: number }>
  ) {
    const allImages: string[] = []
    if (image) {
      const norm = sanitizeImageUrl(normalizeTvdbImageUrl(image))
      if (norm) allImages.push(norm)
    }
    if (artworks && Array.isArray(artworks)) {
      for (const art of artworks) {
        const norm = sanitizeImageUrl(normalizeTvdbImageUrl(art.image))
        if (norm && !allImages.includes(norm)) allImages.push(norm)
      }
    }
    let bannerImage: string | undefined
    const backgroundArtworks = (artworks || []).filter(
      (a) =>
        a.type === TVDB_TYPE.ARTWORK_BACKGROUND ||
        (a.image && a.image.includes("/backgrounds/"))
    )
    if (backgroundArtworks.length > 0) {
      bannerImage =
        sanitizeImageUrl(normalizeTvdbImageUrl(backgroundArtworks[0]?.image)) ||
        undefined
    } else if (allImages.length > 1) {
      bannerImage = allImages[1]
    }
    return { allImages, bannerImage }
  }

  private static async syncTvEpisodes(
    tvId: number,
    validEpisodes: Awaited<ReturnType<typeof tvdbProvider.fetchTvEpisodes>>,
    seasonMap: Map<number, number>
  ): Promise<void> {
    for (const ep of validEpisodes) {
      const localSeasonId = seasonMap.get(ep.seasonNumber) || null
      let epAirDate: Date | undefined
      if (ep.aired) {
        const parsed = new Date(ep.aired)
        if (!isNaN(parsed.getTime())) epAirDate = parsed
      }
      const existingEp = await prisma.orm.public.TvEpisode.where({
        tvId,
        seasonNumber: ep.seasonNumber,
        episodeNumber: ep.number,
      })
        .select("id")
        .first()
      const epTitle = ep.name || `Episode ${ep.number}`
      const epThumb = ep.image
        ? (sanitizeImageUrl(normalizeTvdbImageUrl(ep.image)) ?? undefined)
        : undefined

      if (existingEp) {
        await prisma.orm.public.TvEpisode.where({ id: existingEp.id })
          .update({
            seasonId: localSeasonId,
            titlePrimary: epTitle,
            description: ep.overview || undefined,
            duration: ep.runtime || undefined,
            thumbnail: epThumb || undefined,
            airDate: epAirDate || undefined,
          })
          .catch((err) => logger.warn("Background operation failed:", err))
      } else {
        await prisma.orm.public.TvEpisode.create({
          tvId,
          seasonId: localSeasonId,
          seasonNumber: ep.seasonNumber,
          episodeNumber: ep.number,
          titlePrimary: epTitle,
          description: ep.overview || null,
          duration: ep.runtime || null,
          thumbnail: epThumb || null,
          airDate: epAirDate || null,
        }).catch((err) => logger.warn("Background operation failed:", err))
      }
    }
  }

  private static async syncTvSeasonsAndEpisodes(
    tvId: number,
    series: NonNullable<Awaited<ReturnType<typeof tvdbProvider.fetchTvSeries>>>,
    validEpisodes: Awaited<ReturnType<typeof tvdbProvider.fetchTvEpisodes>>,
    seasonNumbers: Set<number>
  ): Promise<void> {
    const seasonMap = new Map<number, number>()
    for (const sNum of seasonNumbers) {
      const seasonMeta = series.seasons?.find((s) => s.number === sNum)
      const seasonEpisodes = validEpisodes.filter(
        (e) => e.seasonNumber === sNum
      )
      const firstEp = seasonEpisodes[0]
      const parsedDate = firstEp?.aired
        ? this.parseYmdDate(firstEp.aired)
        : {
            year: seasonMeta?.year
              ? parseInt(seasonMeta.year, 10) || undefined
              : undefined,
          }
      const seasonPoster = seasonMeta?.image
        ? (sanitizeImageUrl(normalizeTvdbImageUrl(seasonMeta.image)) ??
          undefined)
        : undefined

      let localSeason = await prisma.orm.public.TvSeason.where({
        tvId,
        seasonNumber: sNum,
      })
        .select("id")
        .first()

      if (localSeason) {
        await prisma.orm.public.TvSeason.where({ id: localSeason.id })
          .update({
            tvdbSeasonId: seasonMeta?.id || undefined,
            titlePrimary: seasonMeta?.name || `Season ${sNum}`,
            posterImage: seasonPoster || undefined,
            airDateYear: parsedDate.year || undefined,
            airDateMonth: parsedDate.month || undefined,
            airDateDay: parsedDate.day || undefined,
            episodeCount: seasonEpisodes.length || undefined,
          })
          .catch((err) => logger.warn("Background operation failed:", err))
      } else {
        localSeason = await prisma.orm.public.TvSeason.create({
          tvId,
          seasonNumber: sNum,
          tvdbSeasonId: seasonMeta?.id || null,
          titlePrimary: seasonMeta?.name || `Season ${sNum}`,
          posterImage: seasonPoster || null,
          airDateYear: parsedDate.year || null,
          airDateMonth: parsedDate.month || null,
          airDateDay: parsedDate.day || null,
          episodeCount: seasonEpisodes.length || 0,
        }).catch(() => null)
      }
      if (localSeason) seasonMap.set(sNum, localSeason.id)
    }

    await this.syncTvEpisodes(tvId, validEpisodes, seasonMap)
  }
  private static async syncTvTaxonomiesAndCompanies(
    tvId: number,
    series: NonNullable<Awaited<ReturnType<typeof tvdbProvider.fetchTvSeries>>>,
    genreRecords: Array<{ id: number }>,
    tagRecords: Array<{ id: number }>,
    tvCastAll: TvdbCharacter[]
  ): Promise<void> {
    if (genreRecords.length > 0) {
      try {
        await prisma.orm.public.TvGenre.where({ tvId }).deleteAll()
      } catch {
        /* ignored */
      }
      for (const g of genreRecords) {
        await prisma.orm.public.TvGenre.create({ tvId, genreId: g.id }).catch(
          (err) => logger.warn("Background operation failed:", err)
        )
      }
    }
    if (tagRecords.length > 0) {
      try {
        await prisma.orm.public.TvTag.where({ tvId }).deleteAll()
      } catch {
        /* ignored */
      }
      for (const t of tagRecords) {
        await prisma.orm.public.TvTag.create({ tvId, tagId: t.id }).catch(
          (err) => logger.warn("Background operation failed:", err)
        )
      }
    }
    if (series.companies && Array.isArray(series.companies)) {
      for (const co of series.companies) {
        if (!co.name?.trim()) continue
        try {
          const studio = await this.upsertStudio({
            name: co.name.trim(),
            tvDBId: co.id,
          })
          await this.linkMediaStudio(
            "TV",
            tvId,
            studio.id,
            co.companyType?.companyTypeName
              ?.toLowerCase()
              .includes("network") ?? false
          )
        } catch (err) {
          logger.warn("Failed to link TV studio:", err)
        }
      }
    }
    await this.syncTvdbCharactersAndStaff("TV", tvId, tvCastAll)
  }

  private static async persistTvRecord(p: {
    tvId: number
    series: NonNullable<Awaited<ReturnType<typeof tvdbProvider.fetchTvSeries>>>
    titlePrimary: string
    titleSecondary?: string
    titleNative?: string
    description?: string
    tvCover?: string
    bannerImage?: string
    tvAllImages: ReturnType<typeof buildCategorizedImages>
    sources: Record<string, unknown>
    firstAired: { year?: number; month?: number; day?: number }
    lastAired: { year?: number; month?: number; day?: number }
    validEpisodesCount: number
    seasonCount: number
    broadcastDays: string[]
    ageRating?: string
    ageRatingGuide?: string
    imdbId?: string
    tmdbId?: number
    synonyms: string[]
    now: Date
    nowUnix: number
  }) {
    await prisma.orm.public.Tv.where({ id: p.tvId }).update({
      titlePrimary: p.titlePrimary,
      titleSecondary: p.titleSecondary || undefined,
      titleNative: p.titleNative || undefined,
      description: p.description || undefined,
      coverImage: p.tvCover,
      bannerImage: p.bannerImage || undefined,
      images: p.tvAllImages as Parameters<
        typeof prisma.orm.public.Tv.create
      >[0]["images"],
      sources: p.sources as Parameters<
        typeof prisma.orm.public.Anime.create
      >[0]["sources"],
      firstAiredYear: p.firstAired.year,
      firstAiredMonth: p.firstAired.month,
      firstAiredDay: p.firstAired.day,
      lastAiredYear: p.lastAired.year,
      lastAiredMonth: p.lastAired.month,
      lastAiredDay: p.lastAired.day,
      averageRuntime: p.series.averageRuntime || undefined,
      episodeCount: p.validEpisodesCount || undefined,
      seasonCount: p.seasonCount || undefined,
      networks:
        p.series.networks?.map((n) => n.name).filter(Boolean) || undefined,
      broadcastTime: p.series.airsTime || undefined,
      broadcastDays: p.broadcastDays.length > 0 ? p.broadcastDays : undefined,
      countryOfOrigin:
        p.series.production_countries?.[0]?.name ||
        (p.series.originalLanguage
          ? p.series.originalLanguage.toUpperCase()
          : undefined),
      originalLanguage: p.series.originalLanguage,
      status: mapTvStatus(p.series.status?.name),
      ageRating: p.ageRating,
      ageRatingGuide: p.ageRatingGuide,
      imdbId: p.imdbId,
      tmdbId: p.tmdbId,
      synonyms: p.synonyms,
      trailers: p.series.trailers || undefined,
      tvdbUpdatedAt: p.nowUnix,
      updatedAt: p.now,
    })
  }

  private static buildTvPayloadMeta(
    series: NonNullable<Awaited<ReturnType<typeof tvdbProvider.fetchTvSeries>>>,
    episodes: Awaited<ReturnType<typeof tvdbProvider.fetchTvEpisodes>>,
    tvCharacters: TvdbCharacter[],
    seriesImages: string[],
    bannerImage: string | undefined,
    imdbId: string | undefined,
    tmdbId: number | undefined
  ) {
    const sources: Record<string, unknown> = {
      thetvdb: {
        id: series.id,
        slug: series.slug,
        url: series.slug
          ? `https://thetvdb.com/series/${series.slug}`
          : `https://thetvdb.com/dereferrer/series/${series.id}`,
      },
    }
    if (imdbId)
      sources.imdb = {
        id: imdbId,
        url: `https://www.imdb.com/title/${imdbId}`,
      }
    if (tmdbId)
      sources.tmdb = {
        id: tmdbId,
        url: `https://www.themoviedb.org/tv/${tmdbId}`,
      }

    const broadcastDays = series.airsDays
      ? Object.entries(series.airsDays)
          .filter(([, active]) => Boolean(active))
          .map(([day]) => day.charAt(0).toUpperCase() + day.slice(1))
      : []

    const validEpisodes = episodes.filter((e) => e.seasonNumber > 0)
    const seasonNumbers = new Set<number>([
      ...(series.seasons || [])
        .filter((s) => s.number > 0)
        .map((s) => s.number),
      ...validEpisodes.map((ep) => ep.seasonNumber),
    ])

    const tvCover = series.image
      ? sanitizeImageUrl(normalizeTvdbImageUrl(series.image)) || undefined
      : undefined
    const tvCastAll = [...(tvCharacters || []), ...(series.characters || [])]
    const tvAllImages = buildCategorizedImages({
      posters: [tvCover],
      banners: [bannerImage],
      thetvdb: seriesImages,
      seasons: (series.seasons || [])
        .map((s) => (s.image ? normalizeTvdbImageUrl(s.image) : null))
        .filter(Boolean),
      episodes: validEpisodes
        .map((ep) => (ep.image ? normalizeTvdbImageUrl(ep.image) : null))
        .filter(Boolean),
      characters: tvCastAll
        .map((ch) => (ch.image ? normalizeTvdbImageUrl(ch.image) : null))
        .filter(Boolean),
      people: tvCastAll
        .map((ch) =>
          ch.personImgURL ? normalizeTvdbImageUrl(ch.personImgURL) : null
        )
        .filter(Boolean),
    })

    return {
      sources,
      broadcastDays,
      validEpisodes,
      validEpisodesCount: validEpisodes.length,
      seasonNumbers,
      seasonCount: seasonNumbers.size,
      tvCover,
      tvCastAll,
      tvAllImages,
    }
  }

  private static buildTvSyncMeta(
    series: NonNullable<Awaited<ReturnType<typeof tvdbProvider.fetchTvSeries>>>,
    episodes: Awaited<ReturnType<typeof tvdbProvider.fetchTvEpisodes>>,
    tvCharacters: TvdbCharacter[]
  ) {
    const now = new Date()
    const nowUnix = Math.floor(now.getTime() / TIME.MS_PER_SECOND)
    const firstAired = this.parseYmdDate(series.firstAired)
    const lastAired = this.parseYmdDate(series.lastAired)
    const { imdbId, tmdbId } = this.parseTvdbRemoteIds(series.remoteIds)
    const { ageRating, ageRatingGuide } = this.parseTvdbAgeRating(
      series.contentRatings
    )
    const { allImages: seriesImages, bannerImage } = this.extractTvdbArtworks(
      series.image,
      series.artworks
    )

    const {
      sources,
      broadcastDays,
      validEpisodes,
      seasonNumbers,
      tvCover,
      tvCastAll,
      tvAllImages,
    } = this.buildTvPayloadMeta(
      series,
      episodes,
      tvCharacters,
      seriesImages,
      bannerImage,
      imdbId,
      tmdbId
    )

    return {
      now,
      nowUnix,
      firstAired,
      lastAired,
      imdbId,
      tmdbId,
      ageRating,
      ageRatingGuide,
      bannerImage,
      sources,
      broadcastDays,
      validEpisodes,
      validEpisodesCount: validEpisodes.length,
      seasonNumbers,
      seasonCount: seasonNumbers.size,
      tvCover,
      tvCastAll,
      tvAllImages,
    }
  }

  static async syncTv(
    tvId: number,
    externalId?: number | string | null
  ): Promise<boolean> {
    try {
      let tvdbId: number | null = externalId ? Number(externalId) : null
      if (!tvdbId) {
        const record = await prisma.orm.public.Tv.where({ id: tvId })
          .select("tvDBId")
          .first()
        tvdbId = record?.tvDBId ?? null
      }
      if (!tvdbId) {
        logger.warn(
          `${c.yellow("⚠️ [Missing ID]")}: Cannot sync TV #${tvId}: missing TVDB ID`
        )
        return false
      }

      logger.info(
        `${c.blue("📡 [1/2]")} Querying TheTVDB API v4 for TV Series #${tvdbId} (Local #${tvId})...`
      )
      const series = await tvdbProvider.fetchTvSeries(tvdbId)
      if (!series) {
        logger.warn(
          `${c.yellow("⚠️ [TVDB Empty]")}: No series data returned for TVDB #${tvdbId}`
        )
        return false
      }

      const {
        titlePrimary,
        titleSecondary,
        titleNative,
        description,
        synonyms,
      } = this.buildTvdbTitlesAndSynonyms(series, "Unknown TV Series")
      const genreRecords = await this.upsertGenres(
        series.genres?.map((g) => g.name).filter(Boolean)
      )
      const tagRecords = await this.upsertTags(series.tags)
      logger.info(
        `${c.blue("📥 [1/2]")} TVDB received Series: "${c.bold(titlePrimary)}" (firstAired=${series.firstAired || "N/A"}, score=${series.score || "N/A"}, genres=${genreRecords.length})`
      )

      const [episodes, tvCharacters] = await Promise.all([
        tvdbProvider.fetchTvEpisodes(tvdbId).catch(() => []),
        tvdbProvider.fetchTvCharacters(tvdbId).catch(() => []),
      ])

      const meta = this.buildTvSyncMeta(series, episodes, tvCharacters)
      logger.info(
        `${c.blue("💾 [2/2]")} Upserting TV Series #${tvId} record to database...`
      )
      await this.persistTvRecord({
        tvId,
        series,
        titlePrimary,
        titleSecondary,
        titleNative,
        description,
        synonyms,
        ...meta,
      })

      await this.syncTvTaxonomiesAndCompanies(
        tvId,
        series,
        genreRecords,
        tagRecords,
        meta.tvCastAll
      )
      await this.syncTvSeasonsAndEpisodes(
        tvId,
        series,
        meta.validEpisodes,
        meta.seasonNumbers
      )

      logger.info(
        `${c.green("✅ [Sync Complete]")} Successfully synced TV Series #${tvId} ("${titlePrimary}")`
      )
      return true
    } catch (err) {
      logger.error(
        `${c.red("❌ [Sync Error]")}: Failed to sync TV #${tvId}: ${err instanceof Error ? err.message : err}`
      )
      return false
    }
  }

  private static async syncMovieTaxonomiesAndCompanies(
    movieId: number,
    movie: NonNullable<Awaited<ReturnType<typeof tvdbProvider.fetchMovie>>>,
    genreRecords: Array<{ id: number }>,
    tagRecords: Array<{ id: number }>
  ): Promise<void> {
    if (genreRecords.length > 0) {
      try {
        await prisma.orm.public.MovieGenre.where({ movieId }).deleteAll()
      } catch {
        /* ignored */
      }
      for (const g of genreRecords) {
        await prisma.orm.public.MovieGenre.create({
          movieId,
          genreId: g.id,
        }).catch((err) => logger.warn("Background operation failed:", err))
      }
    }
    if (tagRecords.length > 0) {
      try {
        await prisma.orm.public.MovieTag.where({ movieId }).deleteAll()
      } catch {
        /* ignored */
      }
      for (const t of tagRecords) {
        await prisma.orm.public.MovieTag.create({ movieId, tagId: t.id }).catch(
          (err) => logger.warn("Background operation failed:", err)
        )
      }
    }
    if (movie.companies && Array.isArray(movie.companies)) {
      for (const co of movie.companies) {
        if (!co.name?.trim()) continue
        try {
          const studio = await this.upsertStudio({
            name: co.name.trim(),
            tvDBId: co.id,
          })
          await this.linkMediaStudio(
            "MOVIE",
            movieId,
            studio.id,
            co.companyType?.companyTypeName?.toLowerCase().includes("studio") ??
              false
          )
        } catch (err) {
          logger.warn("Failed to link movie studio:", err)
        }
      }
    }
    await this.syncTvdbCharactersAndStaff(
      "MOVIE",
      movieId,
      movie.characters || []
    )
  }

  /**
   * Fully synchronizes a Movie entity from TheTVDB.
   */
  private static parseBigIntAmount(
    val?: string | number | null
  ): bigint | undefined {
    if (!val) return undefined
    const num = BigInt(String(val).replace(/[^0-9]/g, "") || 0)
    return num > BigInt(0) ? num : undefined
  }

  private static async persistMovieRecord(p: {
    movieId: number
    movie: NonNullable<Awaited<ReturnType<typeof tvdbProvider.fetchMovie>>>
    titlePrimary: string
    titleSecondary?: string
    titleNative?: string
    description?: string
    movieCover?: string
    bannerImage?: string
    movieAllImages: ReturnType<typeof buildCategorizedImages>
    sources: Record<string, unknown>
    releaseDate: { year?: number; month?: number; day?: number }
    budget?: bigint
    revenue?: bigint
    ageRating?: string
    ageRatingGuide?: string
    imdbId?: string
    tmdbId?: number
    synonyms: string[]
    now: Date
    nowUnix: number
  }) {
    await prisma.orm.public.Movie.where({ id: p.movieId }).update({
      titlePrimary: p.titlePrimary,
      titleSecondary: p.titleSecondary || undefined,
      titleNative: p.titleNative || undefined,
      description: p.description || undefined,
      coverImage: p.movieCover,
      bannerImage: p.bannerImage || undefined,
      images: p.movieAllImages as Parameters<
        typeof prisma.orm.public.Movie.create
      >[0]["images"],
      sources: p.sources as Parameters<
        typeof prisma.orm.public.Anime.create
      >[0]["sources"],
      runtime: p.movie.runtime || undefined,
      releaseDateYear: p.releaseDate.year,
      releaseDateMonth: p.releaseDate.month,
      releaseDateDay: p.releaseDate.day,
      budget: this.parseBigIntAmount(p.movie.budget),
      revenue: this.parseBigIntAmount(p.movie.boxOffice),
      status: mapMovieStatus(p.movie.status?.name),
      countryOfOrigin:
        p.movie.production_countries?.[0]?.name ||
        (p.movie.originalLanguage
          ? p.movie.originalLanguage.toUpperCase()
          : undefined),
      originalLanguage: p.movie.originalLanguage,
      ageRating: p.ageRating,
      ageRatingGuide: p.ageRatingGuide,
      imdbId: p.imdbId,
      tmdbId: p.tmdbId,
      synonyms: p.synonyms,
      trailers: p.movie.trailers || undefined,
      tvdbUpdatedAt: p.nowUnix,
      updatedAt: p.now,
    })
  }

  private static buildMoviePayloadMeta(
    movie: NonNullable<Awaited<ReturnType<typeof tvdbProvider.fetchMovie>>>,
    movieImages: string[],
    bannerImage: string | undefined,
    imdbId: string | undefined,
    tmdbId: number | undefined
  ) {
    const sources: Record<string, unknown> = {
      thetvdb: {
        id: movie.id,
        slug: movie.slug,
        url: movie.slug
          ? `https://thetvdb.com/movies/${movie.slug}`
          : `https://thetvdb.com/dereferrer/movie/${movie.id}`,
      },
    }
    if (imdbId)
      sources.imdb = {
        id: imdbId,
        url: `https://www.imdb.com/title/${imdbId}`,
      }
    if (tmdbId)
      sources.tmdb = {
        id: tmdbId,
        url: `https://www.themoviedb.org/movie/${tmdbId}`,
      }

    const movieCover = movie.image
      ? sanitizeImageUrl(normalizeTvdbImageUrl(movie.image)) || undefined
      : undefined
    const movieCastAll = movie.characters || []
    const movieAllImages = buildCategorizedImages({
      posters: [movieCover],
      banners: [bannerImage],
      thetvdb: movieImages,
      characters: movieCastAll
        .map((ch) => (ch.image ? normalizeTvdbImageUrl(ch.image) : null))
        .filter(Boolean),
      people: movieCastAll
        .map((ch) =>
          ch.personImgURL ? normalizeTvdbImageUrl(ch.personImgURL) : null
        )
        .filter(Boolean),
    })

    return { sources, movieCover, movieAllImages }
  }

  private static buildMovieSyncMeta(
    movie: NonNullable<Awaited<ReturnType<typeof tvdbProvider.fetchMovie>>>
  ) {
    const now = new Date()
    const nowUnix = Math.floor(now.getTime() / TIME.MS_PER_SECOND)
    const { imdbId, tmdbId } = this.parseTvdbRemoteIds(movie.remoteIds)
    const rawReleaseDate =
      movie.first_release_date ||
      movie.first_release?.date ||
      (movie.releases && movie.releases.length > 0
        ? movie.releases[0]?.date
        : undefined)
    const releaseDate = this.parseYmdDate(rawReleaseDate)

    const { ageRating, ageRatingGuide } = this.parseTvdbAgeRating(
      movie.contentRatings
    )
    const { allImages: movieImages, bannerImage } = this.extractTvdbArtworks(
      movie.image,
      movie.artworks
    )

    const { sources, movieCover, movieAllImages } = this.buildMoviePayloadMeta(
      movie,
      movieImages,
      bannerImage,
      imdbId,
      tmdbId
    )

    return {
      now,
      nowUnix,
      imdbId,
      tmdbId,
      releaseDate,
      ageRating,
      ageRatingGuide,
      bannerImage,
      sources,
      movieCover,
      movieAllImages,
      budget: this.parseBigIntAmount(movie.budget),
      revenue: this.parseBigIntAmount(movie.boxOffice),
    }
  }

  static async syncMovie(
    movieId: number,
    externalId?: number | string | null
  ): Promise<boolean> {
    try {
      let tvdbId: number | null = externalId ? Number(externalId) : null
      if (!tvdbId) {
        const record = await prisma.orm.public.Movie.where({ id: movieId })
          .select("tvDBId")
          .first()
        tvdbId = record?.tvDBId ?? null
      }
      if (!tvdbId) {
        logger.warn(
          `${c.yellow("⚠️ [Missing ID]")}: Cannot sync Movie #${movieId}: missing TVDB ID`
        )
        return false
      }

      logger.info(
        `${c.blue("📡 [1/2]")} Querying TheTVDB API v4 for Movie #${tvdbId} (Local #${movieId})...`
      )
      const movie = await tvdbProvider.fetchMovie(tvdbId)
      if (!movie) {
        logger.warn(
          `${c.yellow("⚠️ [TVDB Empty]")}: No movie data returned for TVDB #${tvdbId}`
        )
        return false
      }

      const {
        titlePrimary,
        titleSecondary,
        titleNative,
        description,
        synonyms,
      } = this.buildTvdbTitlesAndSynonyms(movie, "Unknown Movie")
      const genreRecords = await this.upsertGenres(
        movie.genres?.map((g) => g.name).filter(Boolean)
      )
      const tagRecords = await this.upsertTags(movie.tags)
      logger.info(
        `${c.blue("📥 [1/2]")} TVDB received Movie: "${c.bold(titlePrimary)}" (runtime=${movie.runtime || "N/A"}m, score=${movie.score || "N/A"}, genres=${genreRecords.length})`
      )

      const meta = this.buildMovieSyncMeta(movie)
      logger.info(
        `${c.blue("💾 [2/2]")} Upserting Movie #${movieId} record to database...`
      )
      await this.persistMovieRecord({
        movieId,
        movie,
        titlePrimary,
        titleSecondary,
        titleNative,
        description,
        synonyms,
        ...meta,
      })

      await this.syncMovieTaxonomiesAndCompanies(
        movieId,
        movie,
        genreRecords,
        tagRecords
      )

      logger.info(
        `${c.green("✅ [Sync Complete]")} Successfully synced Movie #${movieId} ("${titlePrimary}")`
      )
      return true
    } catch (err) {
      logger.error(
        `${c.red("❌ [Sync Error]")}: Failed to sync Movie #${movieId}: ${err instanceof Error ? err.message : err}`
      )
      return false
    }
  }

  /**
   * Fully synchronizes a Game entity from IGDB.
   */
  private static buildIgdbSourcesAndImages(
    game: NonNullable<Awaited<ReturnType<typeof igdbProvider.fetchGame>>>
  ) {
    const gameImages: string[] = []
    for (const sc of game.screenshots ?? []) {
      if (sc.image_id) {
        gameImages.push(
          `https://images.igdb.com/igdb/image/upload/t_screenshot_huge/${sc.image_id}.jpg`
        )
      }
    }
    for (const art of game.artworks ?? []) {
      if (art.image_id) {
        gameImages.push(
          `https://images.igdb.com/igdb/image/upload/t_1080p/${art.image_id}.jpg`
        )
      }
    }
    const sources: Record<string, unknown> = {
      igdb: {
        id: game.id,
        url: game.slug
          ? `https://www.igdb.com/games/${game.slug}`
          : `https://www.igdb.com/games/${game.id}`,
      },
    }
    for (const ws of game.websites ?? []) {
      if (!ws.url) continue
      const info = resolveIgdbWebsiteInfo(ws)
      let sourceKey = info.key
      if (sources[sourceKey]) {
        let idx = 2
        while (sources[`${sourceKey}_${idx}`]) idx++
        sourceKey = `${sourceKey}_${idx}`
      }
      sources[sourceKey] = { url: ws.url, site: info.site }
    }
    const gameCover = game.cover?.image_id
      ? `https://images.igdb.com/igdb/image/upload/t_cover_big/${game.cover.image_id}.jpg`
      : undefined
    return {
      sources,
      gameCover,
      bannerImage: gameImages[0] || undefined,
      gameAllImages: buildCategorizedImages({
        posters: [gameCover],
        igdb: gameImages,
      }),
    }
  }

  private static async syncGameTaxonomiesAndCompanies(
    gameId: number,
    game: NonNullable<Awaited<ReturnType<typeof igdbProvider.fetchGame>>>,
    genreRecords: Array<{ id: number }>,
    tagRecords: Array<{ id: number }>
  ): Promise<void> {
    if (genreRecords.length > 0) {
      try {
        await prisma.orm.public.GameGenre.where({ gameId }).deleteAll()
      } catch {
        /* ignored */
      }
      for (const g of genreRecords) {
        await prisma.orm.public.GameGenre.create({
          gameId,
          genreId: g.id,
        }).catch((err) => logger.warn("Background operation failed:", err))
      }
    }
    if (tagRecords.length > 0) {
      try {
        await prisma.orm.public.GameTag.where({ gameId }).deleteAll()
      } catch {
        /* ignored */
      }
      for (const t of tagRecords) {
        await prisma.orm.public.GameTag.create({ gameId, tagId: t.id }).catch(
          (err) => logger.warn("Background operation failed:", err)
        )
      }
    }
    for (const ic of game.involved_companies ?? []) {
      if (!ic.company?.name?.trim()) continue
      try {
        const studio = await this.upsertStudio({ name: ic.company.name.trim() })
        await this.linkMediaStudio(
          "GAME",
          gameId,
          studio.id,
          Boolean(ic.developer)
        )
      } catch (err) {
        logger.warn("Failed to link game studio:", err)
      }
    }
  }

  private static async persistGameRecord(
    gameId: number,
    game: NonNullable<Awaited<ReturnType<typeof igdbProvider.fetchGame>>>,
    gameCover: string | undefined,
    bannerImage: string | undefined,
    gameAllImages: ReturnType<typeof buildCategorizedImages>,
    releaseDateObj: Date | null,
    platforms: string[],
    synonyms: string[],
    sources: Record<string, unknown>,
    now: Date,
    nowUnix: number
  ) {
    await prisma.orm.public.Game.where({ id: gameId }).update({
      titlePrimary: game.name || undefined,
      description: game.summary || game.storyline || undefined,
      status: mapIgdbGameStatus(game.status, game.first_release_date, nowUnix),
      coverImage: gameCover,
      bannerImage,
      images: gameAllImages as Parameters<
        typeof prisma.orm.public.Game.create
      >[0]["images"],
      releaseDateYear: releaseDateObj
        ? releaseDateObj.getUTCFullYear()
        : undefined,
      releaseDateMonth: releaseDateObj
        ? releaseDateObj.getUTCMonth() + 1
        : undefined,
      releaseDateDay: releaseDateObj ? releaseDateObj.getUTCDate() : undefined,
      igdbRating: game.rating
        ? Math.round(game.rating * BOREALIS_MATH.ONE_DECIMAL_FACTOR) /
          BOREALIS_MATH.ONE_DECIMAL_FACTOR
        : undefined,
      igdbRatingCount:
        (game as { rating_count?: number }).rating_count || undefined,
      platforms,
      synonyms: synonyms.length > 0 ? synonyms : undefined,
      sources: sources as Parameters<
        typeof prisma.orm.public.Anime.create
      >[0]["sources"],
      igdbUpdatedAt: nowUnix,
      updatedAt: now,
    })
  }

  static async syncGame(
    gameId: number,
    externalId?: number | string | null
  ): Promise<boolean> {
    try {
      let igdbId: number | null = externalId ? Number(externalId) : null
      if (!igdbId) {
        const record = await prisma.orm.public.Game.where({ id: gameId })
          .select("igdbId")
          .first()
        igdbId = record?.igdbId ?? null
      }
      if (!igdbId) {
        logger.warn(
          `${c.yellow("⚠️ [Missing ID]")}: Cannot sync Game #${gameId}: missing IGDB ID`
        )
        return false
      }

      logger.info(
        `${c.magenta("📡 [1/2]")} Querying IGDB API v4 for Game #${igdbId} (Local #${gameId})...`
      )
      const game = await igdbProvider.fetchGame(igdbId)
      if (!game) {
        logger.warn(
          `${c.yellow("⚠️ [IGDB Empty]")}: No game data returned for IGDB #${igdbId}`
        )
        return false
      }

      const displayTitle = game.name || "Unknown Game"
      const genreRecords = await this.upsertGenres(
        game.genres?.map((g) => g.name).filter(Boolean)
      )
      const rawTags: Array<{ name: string; category?: string }> = [
        ...(game.themes ?? [])
          .filter((th) => th.name)
          .map((th) => ({ name: th.name!, category: "Theme" })),
        ...(game.game_modes ?? [])
          .filter((gm) => gm.name)
          .map((gm) => ({ name: gm.name!, category: "Game Mode" })),
      ]
      const tagRecords = await this.upsertTags(rawTags)
      const platforms = game.platforms?.map((p) => p.name).filter(Boolean) || []
      logger.info(
        `${c.magenta("📥 [1/2]")} IGDB received Game: "${c.bold(displayTitle)}" (rating=${game.rating ? Math.round(game.rating) : "N/A"}, platforms=${platforms.length}, genres=${genreRecords.length})`
      )

      const now = new Date()
      const nowUnix = Math.floor(now.getTime() / TIME.MS_PER_SECOND)
      const releaseDateObj = game.first_release_date
        ? new Date(game.first_release_date * TIME.MS_PER_SECOND)
        : null
      const { sources, gameCover, bannerImage, gameAllImages } =
        this.buildIgdbSourcesAndImages(game)
      const synonyms = (game.alternative_names || [])
        .map((a) => a.name)
        .filter(Boolean)

      logger.info(
        `${c.blue("💾 [2/2]")} Upserting Game #${gameId} record to database...`
      )
      await this.persistGameRecord(
        gameId,
        game,
        gameCover,
        bannerImage,
        gameAllImages,
        releaseDateObj,
        platforms,
        synonyms,
        sources,
        now,
        nowUnix
      )

      await this.syncGameTaxonomiesAndCompanies(
        gameId,
        game,
        genreRecords,
        tagRecords
      )
      logger.info(
        `${c.green("✅ [Sync Complete]")} Successfully synced Game #${gameId} ("${displayTitle}")`
      )
      return true
    } catch (err) {
      logger.error(
        `${c.red("❌ [Sync Error]")}: Failed to sync Game #${gameId}: ${err instanceof Error ? err.message : err}`
      )
      return false
    }
  }

  private static buildGoogleBookDetails(
    volumeId: string,
    info: NonNullable<
      Awaited<ReturnType<typeof googleBooksProvider.fetchBook>>
    >["volumeInfo"] & {
      imageLinks?: {
        extraLarge?: string
        large?: string
        medium?: string
        small?: string
        thumbnail?: string
        smallThumbnail?: string
      }
      industryIdentifiers?: Array<{ type: string; identifier: string }>
      averageRating?: number
      ratingsCount?: number
    }
  ) {
    const releaseDate = this.parseYmdDate(info.publishedDate)
    const cleanDescription = info.description
      ? info.description.replace(/<[^>]*>/g, "").trim()
      : undefined
    const imageLinks = info.imageLinks
    const coverImage =
      sanitizeImageUrl(
        imageLinks?.extraLarge ||
          imageLinks?.large ||
          imageLinks?.medium ||
          imageLinks?.thumbnail ||
          imageLinks?.smallThumbnail
      ) || undefined
    const bookImages = buildCategorizedImages({
      posters: [
        imageLinks?.extraLarge,
        imageLinks?.large,
        imageLinks?.medium,
        imageLinks?.thumbnail,
        imageLinks?.smallThumbnail,
      ],
    })
    const sources: Record<string, unknown> = {
      googleBooks: {
        id: volumeId,
        url: `https://books.google.com/books?id=${volumeId}`,
      },
    }
    for (const idObj of info.industryIdentifiers ?? []) {
      if (idObj?.identifier)
        sources[idObj.type || "identifier"] = idObj.identifier
    }
    return { releaseDate, cleanDescription, coverImage, bookImages, sources }
  }

  /**
   * Fully synchronizes a Book entity from Google Books.
   */
  private static async persistBookRecord(
    bookId: number,
    info: Parameters<typeof MediaEntitySyncer.buildGoogleBookDetails>[1],
    cleanDescription: string | undefined,
    coverImage: string | undefined,
    bookImages: ReturnType<typeof buildCategorizedImages>,
    releaseDate: { year?: number; month?: number; day?: number },
    sources: Record<string, unknown>,
    now: Date,
    nowUnix: number
  ) {
    await prisma.orm.public.Book.where({ id: bookId }).update({
      titlePrimary: info.title || undefined,
      titleSecondary: info.subtitle || undefined,
      description: cleanDescription,
      coverImage,
      images: bookImages as Parameters<
        typeof prisma.orm.public.Book.create
      >[0]["images"],
      pageCount: info.pageCount || undefined,
      authors: info.authors || undefined,
      publishers: info.publisher ? [info.publisher] : undefined,
      releaseDateYear: releaseDate.year,
      releaseDateMonth: releaseDate.month,
      releaseDateDay: releaseDate.day,
      googleBooksRating: info.averageRating || undefined,
      googleBooksRatingsCount: info.ratingsCount || undefined,
      sources: sources as Parameters<
        typeof prisma.orm.public.Anime.create
      >[0]["sources"],
      googleBooksUpdatedAt: nowUnix,
      updatedAt: now,
    })
  }

  static async syncBook(
    bookId: number,
    externalId?: number | string | null
  ): Promise<boolean> {
    try {
      let volumeId: string | null = externalId ? String(externalId) : null
      if (!volumeId) {
        const record = await prisma.orm.public.Book.where({ id: bookId })
          .select("googleBookId")
          .first()
        volumeId = record?.googleBookId ?? null
      }
      if (!volumeId) {
        logger.warn(
          `${c.yellow("⚠️ [Missing ID]")}: Cannot sync Book #${bookId}: missing Google Books ID`
        )
        return false
      }

      logger.info(
        `${c.yellow("📡 [1/2]")} Querying Google Books API for Volume "${volumeId}" (Local #${bookId})...`
      )
      const book = await googleBooksProvider.fetchBook(volumeId)
      if (!book) {
        logger.warn(
          `${c.yellow("⚠️ [Google Books Empty]")}: No book data returned for Google Books ID "${volumeId}"`
        )
        return false
      }

      const info = (book.volumeInfo || {}) as Parameters<
        typeof MediaEntitySyncer.buildGoogleBookDetails
      >[1]
      const displayTitle = info.title || "Unknown Book"
      const genreNames = info.categories?.filter(Boolean)
      const genreRecords = await this.upsertGenres(genreNames)
      const tagRecords = await this.upsertTags(genreNames)
      logger.info(
        `${c.yellow("📥 [1/2]")} Google Books received: "${c.bold(displayTitle)}" (pages=${info.pageCount || "N/A"}, authors=${info.authors?.join(", ") || "N/A"}, genres=${genreRecords.length})`
      )

      const now = new Date()
      const nowUnix = Math.floor(now.getTime() / TIME.MS_PER_SECOND)
      const { releaseDate, cleanDescription, coverImage, bookImages, sources } =
        this.buildGoogleBookDetails(volumeId, info)

      logger.info(
        `${c.blue("💾 [2/2]")} Upserting Book #${bookId} record to database...`
      )
      await this.persistBookRecord(
        bookId,
        info,
        cleanDescription,
        coverImage,
        bookImages,
        releaseDate,
        sources,
        now,
        nowUnix
      )

      if (genreRecords.length > 0) {
        try {
          await prisma.orm.public.BookGenre.where({ bookId }).deleteAll()
        } catch {
          /* ignored */
        }
        for (const g of genreRecords) {
          await prisma.orm.public.BookGenre.create({
            bookId,
            genreId: g.id,
          }).catch((err) => logger.warn("Background operation failed:", err))
        }
      }
      if (tagRecords.length > 0) {
        try {
          await prisma.orm.public.BookTag.where({ bookId }).deleteAll()
        } catch {
          /* ignored */
        }
        for (const t of tagRecords) {
          await prisma.orm.public.BookTag.create({ bookId, tagId: t.id }).catch(
            (err) => logger.warn("Background operation failed:", err)
          )
        }
      }

      logger.info(
        `${c.green("✅ [Sync Complete]")} Successfully synced Book #${bookId} ("${displayTitle}")`
      )
      return true
    } catch (err) {
      logger.error(
        `${c.red("❌ [Sync Error]")}: Failed to sync Book #${bookId}: ${err instanceof Error ? err.message : err}`
      )
      return false
    }
  }

  private static async syncDeezerTrack(
    musicId: number,
    track: NonNullable<Awaited<ReturnType<typeof deezerProvider.getTrack>>>,
    now: Date,
    nowUnix: number
  ): Promise<boolean> {
    logger.info(
      `${c.cyan("📥 [1/2]")} Deezer received Track: "${c.bold(track.title)}" (artist=${track.artist?.name || "N/A"}, duration=${track.duration || 0}s)`
    )
    const albumExtra = track.album as { cover_xl?: string } | undefined
    const artistExtra = track.artist as
      { picture_xl?: string; picture_big?: string } | undefined
    const trackCover =
      sanitizeImageUrl(
        albumExtra?.cover_xl ||
          track.album?.cover_big ||
          track.album?.cover_medium ||
          track.album?.cover
      ) || undefined
    const trackImages = buildCategorizedImages({
      posters: [
        albumExtra?.cover_xl,
        track.album?.cover_big,
        track.album?.cover_medium,
        track.album?.cover,
      ],
      people: [
        artistExtra?.picture_xl,
        artistExtra?.picture_big,
        track.artist?.picture_medium,
        track.artist?.picture,
      ],
    })
    logger.info(
      `${c.blue("💾 [2/2]")} Upserting Music Track #${musicId} record to database...`
    )
    await prisma.orm.public.Music.where({ id: musicId }).update({
      titlePrimary: track.title || undefined,
      artistName: track.artist?.name || undefined,
      duration: track.duration || undefined,
      audioPreviewUrl: track.preview || undefined,
      coverImage: trackCover,
      images: trackImages as Parameters<
        typeof prisma.orm.public.Music.create
      >[0]["images"],
      deezerUpdatedAt: nowUnix,
      updatedAt: now,
    })
    logger.info(
      `${c.green("✅ [Sync Complete]")} Successfully synced Music Track #${musicId} ("${track.title}")`
    )
    return true
  }

  private static async syncDeezerAlbum(
    musicId: number,
    album: NonNullable<Awaited<ReturnType<typeof deezerProvider.getAlbum>>>,
    now: Date,
    nowUnix: number
  ): Promise<boolean> {
    logger.info(
      `${c.cyan("📥 [1/2]")} Deezer received Album: "${c.bold(album.title)}" (artist=${album.artist?.name || "N/A"}, duration=${album.duration || 0}s)`
    )
    const albumExtra = album as { cover_xl?: string } | undefined
    const artistExtra = album.artist as
      | {
          picture_xl?: string
          picture_big?: string
          picture_medium?: string
        }
      | undefined
    const albumCover =
      sanitizeImageUrl(
        albumExtra?.cover_xl ||
          album.cover_big ||
          album.cover_medium ||
          album.cover
      ) || undefined
    const albumImages = buildCategorizedImages({
      posters: [
        albumExtra?.cover_xl,
        album.cover_big,
        album.cover_medium,
        album.cover,
      ],
      people: [
        artistExtra?.picture_xl,
        artistExtra?.picture_big,
        artistExtra?.picture_medium,
        album.artist?.picture,
      ],
    })
    logger.info(
      `${c.blue("💾 [2/2]")} Upserting Music Album #${musicId} record to database...`
    )
    await prisma.orm.public.Music.where({ id: musicId }).update({
      titlePrimary: album.title || undefined,
      artistName: album.artist?.name || undefined,
      duration: album.duration || undefined,
      coverImage: albumCover,
      images: albumImages as Parameters<
        typeof prisma.orm.public.Music.create
      >[0]["images"],
      deezerUpdatedAt: nowUnix,
      updatedAt: now,
    })
    logger.info(
      `${c.green("✅ [Sync Complete]")} Successfully synced Music Album #${musicId} ("${album.title}")`
    )
    return true
  }

  /**
   * Fully synchronizes a Music entity from Deezer.
   */
  static async syncMusic(
    musicId: number,
    externalId?: number | string | null
  ): Promise<boolean> {
    try {
      let deezerId: string | null = externalId ? String(externalId) : null
      if (!deezerId) {
        const record = await prisma.orm.public.Music.where({ id: musicId })
          .select("deezerId", "type")
          .first()
        deezerId = record?.deezerId ?? null
      }
      if (!deezerId) {
        logger.warn(
          `${c.yellow("⚠️ [Missing ID]")}: Cannot sync Music #${musicId}: missing Deezer ID`
        )
        return false
      }

      logger.info(
        `${c.cyan("📡 [1/2]")} Querying Deezer API for Track/Album #${deezerId} (Local #${musicId})...`
      )
      const now = new Date()
      const nowUnix = Math.floor(now.getTime() / TIME.MS_PER_SECOND)
      const track = await deezerProvider.getTrack(deezerId)
      if (track) return await this.syncDeezerTrack(musicId, track, now, nowUnix)

      const album = await deezerProvider.getAlbum(deezerId)
      if (album) return await this.syncDeezerAlbum(musicId, album, now, nowUnix)

      logger.warn(
        `${c.yellow("⚠️ [Deezer Empty]")}: No track or album data returned for Deezer ID "${deezerId}"`
      )
      return false
    } catch (err) {
      logger.error(
        `${c.red("❌ [Sync Error]")}: Failed to sync Music #${musicId}: ${err instanceof Error ? err.message : err}`
      )
      return false
    }
  }

  /**
   * Routes entity sync based on media type and returns EntitySyncResult.
   */
  static async syncEntity(
    mediaType: string,
    mediaId: number,
    externalId?: number | string | null
  ): Promise<EntitySyncResult> {
    const norm = mediaType.toUpperCase()
    switch (norm) {
      case "ANIME":
        return await this.syncAnime(mediaId, externalId)
      case "MANGA":
        return await this.syncManga(mediaId, externalId)
      case "TV": {
        const synced = await this.syncTv(mediaId, externalId)
        return { synced, discoveredRelations: [] }
      }
      case "MOVIE": {
        const synced = await this.syncMovie(mediaId, externalId)
        return { synced, discoveredRelations: [] }
      }
      case "GAME": {
        const synced = await this.syncGame(mediaId, externalId)
        return { synced, discoveredRelations: [] }
      }
      case "BOOK": {
        const synced = await this.syncBook(mediaId, externalId)
        return { synced, discoveredRelations: [] }
      }
      case "MUSIC": {
        const synced = await this.syncMusic(mediaId, externalId)
        return { synced, discoveredRelations: [] }
      }
      default:
        logger.warn(
          `${c.yellow("⚠️ [Unknown Type]")}: Unsupported media type for sync: ${mediaType}`
        )
        return { synced: false, discoveredRelations: [] }
    }
  }
}
