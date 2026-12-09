import { prisma, and, or } from "@NamelessLiberty/db"
import type { MediaType } from "@NamelessLiberty/db"

export interface HydratedMediaTarget {
  id: number
  titlePrimary: string
  titleSecondary?: string | null
  titleNative?: string | null
  coverImage?: string | null
  bannerImage?: string | null
  description?: string | null
  format?: string | null
  status?: string | null
  seasonYear?: number | null
  averageScore?: number | null
  genres?: Array<{ id: number; name: string }> | string[]
}

export interface HydratedMediaRelationItem {
  id: number
  sourceType: string
  sourceId: number
  targetType: string
  targetId: number
  type: string
  target: HydratedMediaTarget | null
}

function invertRelationType(type: string): string {
  switch (type) {
    case "PREQUEL":
      return "SEQUEL"
    case "SEQUEL":
      return "PREQUEL"
    case "PARENT":
      return "SIDE_STORY"
    case "SIDE_STORY":
      return "PARENT"
    case "SUMMARY":
      return "PARENT"
    default:
      return type
  }
}

export async function fetchMediaRelations(sourceType: MediaType, sourceId: number): Promise<HydratedMediaRelationItem[]> {
  const rawRelations = await prisma.orm.public.MediaRelation.where((r) => or(and(r.sourceType.eq(sourceType), r.sourceId.eq(sourceId)), and(r.targetType.eq(sourceType), r.targetId.eq(sourceId)))).all()

  if (!rawRelations || rawRelations.length === 0) {
    return []
  }

  const relationMap = new Map<
    string,
    {
      id: number
      sourceType: string
      sourceId: number
      targetType: string
      targetId: number
      type: string
    }
  >()

  for (const rel of rawRelations) {
    if (rel.sourceType === sourceType && rel.sourceId === sourceId) {
      const key = `${rel.targetType}:${rel.targetId}:${rel.type}`
      relationMap.set(key, {
        id: rel.id,
        sourceType: rel.sourceType,
        sourceId: rel.sourceId,
        targetType: rel.targetType,
        targetId: rel.targetId,
        type: rel.type,
      })
    } else if (rel.targetType === sourceType && rel.targetId === sourceId) {
      const invertedType = invertRelationType(rel.type)
      const key = `${rel.sourceType}:${rel.sourceId}:${invertedType}`
      if (!relationMap.has(key)) {
        relationMap.set(key, {
          id: rel.id,
          sourceType,
          sourceId,
          targetType: rel.sourceType,
          targetId: rel.sourceId,
          type: invertedType,
        })
      }
    }
  }

  const relations = Array.from(relationMap.values())
  if (relations.length === 0) {
    return []
  }

  const { animeIds, mangaIds, movieIds, tvIds, gameIds, bookIds, musicIds } = groupRelationTargetIds(relations)

  const targetMap = new Map<string, HydratedMediaTarget>()
  const queries: PromiseLike<void>[] = []

  appendAnimeAndMangaQueries(animeIds, mangaIds, targetMap, queries)
  appendMovieAndTvQueries(movieIds, tvIds, targetMap, queries)
  appendGameBookMusicQueries(gameIds, bookIds, musicIds, targetMap, queries)

  await Promise.all(queries)

  return relations.map((r) => ({
    ...r,
    target: targetMap.get(`${r.targetType}:${r.targetId}`) ?? null,
  }))
}

function appendAnimeAndMangaQueries(animeIds: number[], mangaIds: number[], targetMap: Map<string, HydratedMediaTarget>, queries: PromiseLike<void>[]) {
  if (animeIds.length > 0) {
    queries.push(
      prisma.orm.public.Anime.where((a) => a.id.in(Array.from(new Set(animeIds))))
        .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "format", "status", "averageScore", "seasonYear", "startDateYear")
        .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))
        .all()
        .then((items) => {
          for (const item of items) {
            targetMap.set(`ANIME:${item.id}`, {
              id: item.id,
              titlePrimary: item.titlePrimary,
              titleSecondary: item.titleSecondary,
              titleNative: item.titleNative,
              coverImage: item.coverImage,
              bannerImage: item.bannerImage,
              description: item.description,
              format: item.format ? String(item.format) : null,
              status: item.status ? String(item.status) : null,
              averageScore: item.averageScore,
              seasonYear: item.seasonYear ?? item.startDateYear ?? null,
              genres: (item.genres || []).filter((g) => Boolean(g.genre)).map((g) => g.genre!),
            })
          }
        })
    )
  }

  if (mangaIds.length > 0) {
    queries.push(
      prisma.orm.public.Manga.where((m) => m.id.in(Array.from(new Set(mangaIds))))
        .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "format", "status", "averageScore", "startDateYear")
        .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))
        .all()
        .then((items) => {
          for (const item of items) {
            targetMap.set(`MANGA:${item.id}`, {
              id: item.id,
              titlePrimary: item.titlePrimary,
              titleSecondary: item.titleSecondary,
              titleNative: item.titleNative,
              coverImage: item.coverImage,
              bannerImage: item.bannerImage,
              description: item.description,
              format: item.format ? String(item.format) : null,
              status: item.status ? String(item.status) : null,
              averageScore: item.averageScore,
              seasonYear: item.startDateYear ?? null,
              genres: (item.genres || []).filter((g) => Boolean(g.genre)).map((g) => g.genre!),
            })
          }
        })
    )
  }
}

function appendMovieAndTvQueries(movieIds: number[], tvIds: number[], targetMap: Map<string, HydratedMediaTarget>, queries: PromiseLike<void>[]) {
  if (movieIds.length > 0) {
    queries.push(
      prisma.orm.public.Movie.where((m) => m.id.in(Array.from(new Set(movieIds))))
        .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "status", "averageScore", "releaseDateYear")
        .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))
        .all()
        .then((items) => {
          for (const item of items) {
            targetMap.set(`MOVIE:${item.id}`, {
              id: item.id,
              titlePrimary: item.titlePrimary,
              titleSecondary: item.titleSecondary,
              titleNative: item.titleNative,
              coverImage: item.coverImage,
              bannerImage: item.bannerImage,
              description: item.description,
              format: "MOVIE",
              status: item.status ? String(item.status) : null,
              averageScore: item.averageScore,
              seasonYear: item.releaseDateYear ?? null,
              genres: (item.genres || []).filter((g) => Boolean(g.genre)).map((g) => g.genre!),
            })
          }
        })
    )
  }

  if (tvIds.length > 0) {
    queries.push(
      prisma.orm.public.Tv.where((t) => t.id.in(Array.from(new Set(tvIds))))
        .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "showType", "status", "averageScore", "firstAiredYear")
        .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))
        .all()
        .then((items) => {
          for (const item of items) {
            targetMap.set(`TV:${item.id}`, {
              id: item.id,
              titlePrimary: item.titlePrimary,
              titleSecondary: item.titleSecondary,
              titleNative: item.titleNative,
              coverImage: item.coverImage,
              bannerImage: item.bannerImage,
              description: item.description,
              format: item.showType || "TV",
              status: item.status ? String(item.status) : null,
              averageScore: item.averageScore,
              seasonYear: item.firstAiredYear ?? null,
              genres: (item.genres || []).filter((g) => Boolean(g.genre)).map((g) => g.genre!),
            })
          }
        })
    )
  }
}

function appendGameBookMusicQueries(gameIds: number[], bookIds: number[], musicIds: number[], targetMap: Map<string, HydratedMediaTarget>, queries: PromiseLike<void>[]) {
  if (gameIds.length > 0) {
    queries.push(
      prisma.orm.public.Game.where((g) => g.id.in(Array.from(new Set(gameIds))))
        .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "backgroundImage", "description", "status", "averageScore", "releaseDateYear")
        .include("genres", (ge) => ge.include("genre", (gen) => gen.select("id", "name")))
        .all()
        .then((items) => {
          for (const item of items) {
            targetMap.set(`GAME:${item.id}`, {
              id: item.id,
              titlePrimary: item.titlePrimary,
              titleSecondary: item.titleSecondary,
              titleNative: item.titleNative,
              coverImage: item.coverImage,
              bannerImage: item.bannerImage || item.backgroundImage,
              description: item.description,
              format: "GAME",
              status: item.status ? String(item.status) : null,
              averageScore: item.averageScore,
              seasonYear: item.releaseDateYear ?? null,
              genres: (item.genres || []).filter((g) => Boolean(g.genre)).map((g) => g.genre!),
            })
          }
        })
    )
  }

  if (bookIds.length > 0) {
    queries.push(
      prisma.orm.public.Book.where((b) => b.id.in(Array.from(new Set(bookIds))))
        .select("id", "titlePrimary", "titleSecondary", "coverImage", "bannerImage", "description", "format", "status", "averageScore", "releaseDateYear")
        .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))
        .all()
        .then((items) => {
          for (const item of items) {
            targetMap.set(`BOOK:${item.id}`, {
              id: item.id,
              titlePrimary: item.titlePrimary,
              titleSecondary: item.titleSecondary,
              titleNative: null,
              coverImage: item.coverImage,
              bannerImage: item.bannerImage,
              description: item.description,
              format: item.format || "BOOK",
              status: item.status ? String(item.status) : null,
              averageScore: item.averageScore,
              seasonYear: item.releaseDateYear ?? null,
              genres: (item.genres || []).filter((g) => Boolean(g.genre)).map((g) => g.genre!),
            })
          }
        })
    )
  }

  appendMusicQuery(musicIds, targetMap, queries)
}

function groupRelationTargetIds(relations: Array<{ targetType: string; targetId: number }>) {
  const animeIds: number[] = []
  const mangaIds: number[] = []
  const movieIds: number[] = []
  const tvIds: number[] = []
  const gameIds: number[] = []
  const bookIds: number[] = []
  const musicIds: number[] = []
  for (const r of relations) {
    if (r.targetType === "ANIME") animeIds.push(r.targetId)
    else if (r.targetType === "MANGA") mangaIds.push(r.targetId)
    else if (r.targetType === "MOVIE") movieIds.push(r.targetId)
    else if (r.targetType === "TV") tvIds.push(r.targetId)
    else if (r.targetType === "GAME") gameIds.push(r.targetId)
    else if (r.targetType === "BOOK") bookIds.push(r.targetId)
    else if (["MUSIC", "MUSIC_TRACK", "MUSIC_ALBUM"].includes(r.targetType)) musicIds.push(r.targetId)
  }
  return { animeIds, mangaIds, movieIds, tvIds, gameIds, bookIds, musicIds }
}

function appendMusicQuery(musicIds: number[], targetMap: Map<string, HydratedMediaTarget>, queries: PromiseLike<void>[]) {
  if (musicIds.length > 0) {
    const uniqueMusicIds = Array.from(new Set(musicIds))
    queries.push(
      prisma.orm.public.Music.where((m) => m.id.in(uniqueMusicIds))
        .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "description", "status", "type", "releaseDateYear")
        .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))
        .all()
        .then((items) => {
          for (const item of items) {
            const entry: HydratedMediaTarget = {
              id: item.id,
              titlePrimary: item.titlePrimary,
              titleSecondary: item.titleSecondary,
              titleNative: item.titleNative,
              coverImage: item.coverImage,
              bannerImage: null,
              description: item.description,
              format: item.type || "MUSIC",
              status: item.status ? String(item.status) : null,
              averageScore: null,
              seasonYear: item.releaseDateYear ?? null,
              genres: (item.genres || []).filter((g) => Boolean(g.genre)).map((g) => g.genre!),
            }
            targetMap.set(`MUSIC:${item.id}`, entry)
            targetMap.set(`MUSIC_TRACK:${item.id}`, entry)
            targetMap.set(`MUSIC_ALBUM:${item.id}`, entry)
          }
        })
    )
  }
}

export interface MissingListRelationItem {
  targetId: number
  type: string
  sourceId: number
  target: HydratedMediaTarget | null
}

/**
 * Finds all same-type `MediaRelation` targets connected to `userMediaIds`
 * that are NOT present in `userMediaIds`, and hydrates the target metadata.
 */
export async function fetchMissingSameTypeRelations(
  mediaType: MediaType,
  userMediaIds: number[]
): Promise<MissingListRelationItem[]> {
  if (userMediaIds.length === 0) return []

  const uniqueUserIds = Array.from(new Set(userMediaIds))
  const userSet = new Set(uniqueUserIds)

  const rawRelations = await prisma.orm.public.MediaRelation.where((r) =>
    and(
      r.sourceType.eq(mediaType),
      r.targetType.eq(mediaType),
      or(r.sourceId.in(uniqueUserIds), r.targetId.in(uniqueUserIds))
    )
  ).all()

  if (!rawRelations || rawRelations.length === 0) return []

  const missingByTarget = new Map<number, { targetId: number; type: string; sourceId: number }>()

  for (const rel of rawRelations) {
    if (userSet.has(rel.sourceId) && !userSet.has(rel.targetId)) {
      if (!missingByTarget.has(rel.targetId)) {
        missingByTarget.set(rel.targetId, {
          targetId: rel.targetId,
          type: rel.type,
          sourceId: rel.sourceId,
        })
      }
    } else if (userSet.has(rel.targetId) && !userSet.has(rel.sourceId)) {
      if (!missingByTarget.has(rel.sourceId)) {
        missingByTarget.set(rel.sourceId, {
          targetId: rel.sourceId,
          type: invertRelationType(rel.type),
          sourceId: rel.targetId,
        })
      }
    }
  }

  const missingList = Array.from(missingByTarget.values())
  if (missingList.length === 0) return []

  const pseudoRelations = missingList.map((m) => ({
    targetType: String(mediaType),
    targetId: m.targetId,
  }))
  const { animeIds, mangaIds, movieIds, tvIds, gameIds, bookIds, musicIds } = groupRelationTargetIds(pseudoRelations)

  const targetMap = new Map<string, HydratedMediaTarget>()
  const queries: PromiseLike<void>[] = []
  appendAnimeAndMangaQueries(animeIds, mangaIds, targetMap, queries)
  appendMovieAndTvQueries(movieIds, tvIds, targetMap, queries)
  appendGameBookMusicQueries(gameIds, bookIds, musicIds, targetMap, queries)
  await Promise.all(queries)

  return missingList
    .map((m) => ({
      ...m,
      target: targetMap.get(`${mediaType}:${m.targetId}`) ?? null,
    }))
    .filter((m) => m.target !== null)
}
