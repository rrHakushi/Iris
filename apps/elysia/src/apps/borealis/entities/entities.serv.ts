import { PAGINATION, BOREALIS_LIMITS, CACHE_TTL } from "../constants"
import { BaseService } from "../../../core/base/base.serv"
import { prisma, or, and, countOf } from "@NamelessLiberty/db"
import { NotFound } from "../../../core/errors/http-errors"
import { resolveSingleCharacterDescription } from "../_shared/character-description.helper"
import { cache } from "../../../core/utils/cache"

export interface CharacterCatalogQuery {
  page?: number
  limit?: number
  search?: string
  gender?: string
  sortBy?: "popularity" | "favorites" | "name"
  sortOrder?: "asc" | "desc"
}

export interface PersonCatalogQuery {
  page?: number
  limit?: number
  search?: string
  occupation?: string
  language?: string
  gender?: string
  sortBy?: "popularity" | "favorites" | "name"
  sortOrder?: "asc" | "desc"
}

export interface StudioCatalogQuery {
  page?: number
  limit?: number
  search?: string
  isAnimationStudio?: boolean
  sortBy?: "popularity" | "favorites" | "name"
  sortOrder?: "asc" | "desc"
}

export class BorealisEntitiesServ extends BaseService {
  // ===========================================================================
  // 1. Characters
  // ===========================================================================

  public static async getCharacterCatalog(query?: CharacterCatalogQuery) {
    const page = Math.max(1, Number(query?.page ?? 1))
    const limit = Math.max(
      1,
      Math.min(
        PAGINATION.MAX_LIMIT,
        Number(query?.limit ?? BOREALIS_LIMITS.GRID_LIST)
      )
    )
    const skip = (page - 1) * limit

    const search = query?.search?.trim()
    const gender = query?.gender?.trim()
    const sortBy = query?.sortBy ?? "popularity"
    const sortOrder = query?.sortOrder ?? (sortBy === "name" ? "asc" : "desc")

    let q = prisma.orm.public.Character
    if (search) {
      q = q.where((c) =>
        or(
          c.namePrimary.ilike(`%${search}%`),
          c.nameNative.ilike(`%${search}%`)
        )
      )
    }
    if (gender) {
      q = q.where((c) => c.gender.ilike(gender))
    }

    let itemsQ = q
    if (sortBy === "name") {
      itemsQ = itemsQ.orderBy([
        (c) =>
          sortOrder === "desc" ? c.namePrimary.desc() : c.namePrimary.asc(),
        (c) => c.id.asc(),
      ])
    } else {
      itemsQ = itemsQ.orderBy([
        (c) => (sortOrder === "asc" ? c.favorites.asc() : c.favorites.desc()),
        (c) => c.id.asc(),
      ])
    }

    const [total, items] = await Promise.all([
      countOf(q),
      itemsQ
        .offset(skip)
        .limit(limit)
        .select(
          "id",
          "namePrimary",
          "nameNative",
          "image",
          "gender",
          "age",
          "description",
          "dateOfBirthYear",
          "dateOfBirthMonth",
          "dateOfBirthDay",
          "favorites"
        )
        .all(),
    ])

    return {
      success: true,
      items: items.map((c) => ({
        id: c.id,
        namePrimary: c.namePrimary,
        nameNative: c.nameNative,
        image: c.image,
        gender: c.gender,
        age: c.age,
        description: c.description,
        dateOfBirthYear: c.dateOfBirthYear,
        dateOfBirthMonth: c.dateOfBirthMonth,
        dateOfBirthDay: c.dateOfBirthDay,
        favorites: c.favorites,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
        hasMore: skip + items.length < total,
      },
    }
  }

  public static async getCharacterFilters() {
    return cache.getOrSet(
      "borealis:filters:characters",
      async () => {
        const [genders, total] = await Promise.all([
          prisma.orm.public.Character.groupBy("gender").aggregate((a) => ({
            count: a.count(),
          })),
          countOf(prisma.orm.public.Character),
        ])

        return {
          success: true,
          genders: genders
            .filter((r) => Boolean(r.gender))
            .map((r) => ({ value: r.gender as string, count: r.count }))
            .sort((a, b) => b.count - a.count),
          total,
        }
      },
      CACHE_TTL.TEN_MINUTES_SECONDS
    )
  }

  private static async fetchCharacterScreenMedia(characterId: number) {
    return await prisma.orm.public.MediaCharacter.where((mc) =>
      and(
        mc.characterId.eq(characterId),
        mc.mediaType.in(["ANIME", "MANGA", "MOVIE"])
      )
    )
      .include("actor")
      .include("anime", (a) =>
        a
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "titleNative",
            "coverImage",
            "bannerImage",
            "description",
            "format",
            "status",
            "seasonYear",
            "startDateYear",
            "episodeCount",
            "averageScore",
            "popularity",
            "favorites"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .include("manga", (m) =>
        m
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "titleNative",
            "coverImage",
            "bannerImage",
            "description",
            "format",
            "status",
            "startDateYear",
            "chapterCount",
            "volumeCount",
            "averageScore",
            "popularity",
            "favorites"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .include("movie", (m) =>
        m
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
            "runtime",
            "averageScore",
            "popularity",
            "favorites"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .orderBy((m) => m.order.asc())
      .all()
  }

  private static async fetchCharacterTvAndBookMedia(characterId: number) {
    return await prisma.orm.public.MediaCharacter.where((mc) =>
      and(mc.characterId.eq(characterId), mc.mediaType.in(["TV", "BOOK"]))
    )
      .include("actor")
      .include("tv", (t) =>
        t
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "titleNative",
            "coverImage",
            "bannerImage",
            "description",
            "showType",
            "status",
            "firstAiredYear",
            "episodeCount",
            "seasonCount",
            "averageScore",
            "popularity",
            "favorites"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .include("book", (b) =>
        b
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "coverImage",
            "bannerImage",
            "description",
            "format",
            "status",
            "releaseDateYear",
            "pageCount",
            "chapterCount",
            "volumeCount",
            "averageScore",
            "popularity",
            "favorites"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .orderBy((m) => m.order.asc())
      .all()
  }

  private static async fetchCharacterMedia(characterId: number) {
    const [screen, tvBook] = await Promise.all([
      this.fetchCharacterScreenMedia(characterId),
      this.fetchCharacterTvAndBookMedia(characterId),
    ])
    return [...screen, ...tvBook].sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0)
    )
  }
  public static async getCharacterById(id: number) {
    const [character, mediaCharacters] = await Promise.all([
      prisma.orm.public.Character.where({ id }).first(),
      this.fetchCharacterMedia(id),
    ])

    if (!character) {
      throw new NotFound(`Character with ID ${id} not found`)
    }

    const fullCharacter = { ...character, mediaCharacters }
    const resolvedDescription =
      await resolveSingleCharacterDescription(fullCharacter)

    return {
      success: true,
      character:
        resolvedDescription !== fullCharacter.description
          ? { ...fullCharacter, description: resolvedDescription }
          : fullCharacter,
    }
  }

  // ===========================================================================
  // 2. People
  // ===========================================================================

  private static buildPeopleCatalogQuery(query?: PersonCatalogQuery) {
    const search = query?.search?.trim()
    const occupation = query?.occupation?.trim()
    const language = query?.language?.trim()
    const gender = query?.gender?.trim()
    const sortBy = query?.sortBy ?? "popularity"
    const sortOrder = query?.sortOrder ?? (sortBy === "name" ? "asc" : "desc")

    let q = prisma.orm.public.Person
    if (search) {
      q = q.where((p) =>
        or(
          p.namePrimary.ilike(`%${search}%`),
          p.nameNative.ilike(`%${search}%`),
          p.givenName.ilike(`%${search}%`),
          p.familyName.ilike(`%${search}%`)
        )
      )
    }
    if (occupation) {
      q = q.where((p) => p.primaryOccupations.ilike(`%${occupation}%`))
    }
    if (language) {
      q = q.where((p) => p.language.ilike(language))
    }
    if (gender) {
      q = q.where((p) => p.gender.ilike(gender))
    }

    const itemsQ =
      sortBy === "name"
        ? q.orderBy([
            (p) =>
              sortOrder === "desc" ? p.namePrimary.desc() : p.namePrimary.asc(),
            (p) => p.id.asc(),
          ])
        : q.orderBy([
            (p) =>
              sortOrder === "asc" ? p.favorites.asc() : p.favorites.desc(),
            (p) => p.id.asc(),
          ])
    return { q, itemsQ }
  }

  public static async getPeopleCatalog(query?: PersonCatalogQuery) {
    const page = Math.max(1, Number(query?.page ?? 1))
    const limit = Math.max(
      1,
      Math.min(
        PAGINATION.MAX_LIMIT,
        Number(query?.limit ?? BOREALIS_LIMITS.GRID_LIST)
      )
    )
    const skip = (page - 1) * limit
    const { q, itemsQ } = this.buildPeopleCatalogQuery(query)

    const [total, items] = await Promise.all([
      countOf(q),
      itemsQ
        .offset(skip)
        .limit(limit)
        .select(
          "id",
          "namePrimary",
          "nameNative",
          "image",
          "primaryOccupations",
          "language",
          "gender",
          "description",
          "bloodType",
          "homeTown",
          "birthPlace",
          "dateOfBirthYear",
          "dateOfBirthMonth",
          "dateOfBirthDay",
          "favorites"
        )
        .all(),
    ])

    return {
      success: true,
      items: items.map((p) => ({
        id: p.id,
        namePrimary: p.namePrimary,
        nameNative: p.nameNative,
        image: p.image,
        primaryOccupations: [...p.primaryOccupations],
        language: p.language,
        gender: p.gender,
        description: p.description,
        bloodType: p.bloodType,
        homeTown: p.homeTown,
        birthPlace: p.birthPlace,
        dateOfBirthYear: p.dateOfBirthYear,
        dateOfBirthMonth: p.dateOfBirthMonth,
        dateOfBirthDay: p.dateOfBirthDay,
        favorites: p.favorites,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
        hasMore: skip + items.length < total,
      },
    }
  }

  public static async getPeopleFilters() {
    return cache.getOrSet(
      "borealis:filters:people",
      async () => {
        const [languages, genders, occupationRows, total] = await Promise.all([
          prisma.orm.public.Person.groupBy("language").aggregate((a) => ({
            count: a.count(),
          })),
          prisma.orm.public.Person.groupBy("gender").aggregate((a) => ({
            count: a.count(),
          })),
          prisma.orm.public.Person.select("primaryOccupations").all(),
          countOf(prisma.orm.public.Person),
        ])

        const occupationCounts: Record<string, number> = {}
        for (const p of occupationRows) {
          if (Array.isArray(p.primaryOccupations)) {
            for (const occ of p.primaryOccupations) {
              if (occ) occupationCounts[occ] = (occupationCounts[occ] || 0) + 1
            }
          }
        }

        return {
          success: true,
          occupations: Object.entries(occupationCounts)
            .map(([value, count]) => ({ value, count }))
            .sort((a, b) => b.count - a.count),
          languages: languages
            .filter((r) => Boolean(r.language))
            .map((r) => ({ value: r.language as string, count: r.count }))
            .sort((a, b) => b.count - a.count),
          genders: genders
            .filter((r) => Boolean(r.gender))
            .map((r) => ({ value: r.gender as string, count: r.count }))
            .sort((a, b) => b.count - a.count),
          total,
        }
      },
      CACHE_TTL.TEN_MINUTES_SECONDS
    )
  }

  private static async fetchPersonVoicedAnimeMovie(actorId: number) {
    return await prisma.orm.public.MediaCharacter.where((v) =>
      and(v.actorId.eq(actorId), v.mediaType.in(["ANIME", "MOVIE"]))
    )
      .include("character")
      .include("anime", (a) =>
        a
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "titleNative",
            "coverImage",
            "bannerImage",
            "description",
            "format",
            "status",
            "seasonYear",
            "startDateYear",
            "episodeCount",
            "averageScore",
            "popularity",
            "favorites"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .include("movie", (m) =>
        m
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
            "runtime",
            "averageScore",
            "popularity",
            "favorites"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .orderBy((v) => v.order.asc())
      .all()
  }

  private static async fetchPersonVoicedTvBook(actorId: number) {
    return await prisma.orm.public.MediaCharacter.where((v) =>
      and(v.actorId.eq(actorId), v.mediaType.in(["TV", "BOOK"]))
    )
      .include("character")
      .include("tv", (t) =>
        t
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "titleNative",
            "coverImage",
            "bannerImage",
            "description",
            "showType",
            "status",
            "firstAiredYear",
            "episodeCount",
            "seasonCount",
            "averageScore",
            "popularity",
            "favorites"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .include("book", (b) =>
        b
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "coverImage",
            "bannerImage",
            "description",
            "format",
            "status",
            "releaseDateYear",
            "pageCount",
            "chapterCount",
            "volumeCount",
            "averageScore",
            "popularity",
            "favorites"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .orderBy((v) => v.order.asc())
      .all()
  }

  private static async fetchPersonVoicedCharacters(actorId: number) {
    const [am, tb] = await Promise.all([
      this.fetchPersonVoicedAnimeMovie(actorId),
      this.fetchPersonVoicedTvBook(actorId),
    ])
    return [...am, ...tb].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  }
  private static async fetchPersonPrintAndAnimeStaff(personId: number) {
    return await prisma.orm.public.MediaStaff.where((ms) =>
      and(ms.personId.eq(personId), ms.mediaType.in(["ANIME", "MANGA", "BOOK"]))
    )
      .include("anime", (a) =>
        a
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "titleNative",
            "coverImage",
            "bannerImage",
            "description",
            "format",
            "status",
            "seasonYear",
            "startDateYear",
            "episodeCount",
            "averageScore",
            "popularity",
            "favorites"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .include("manga", (m) =>
        m
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "titleNative",
            "coverImage",
            "bannerImage",
            "description",
            "format",
            "status",
            "startDateYear",
            "chapterCount",
            "volumeCount",
            "averageScore",
            "popularity",
            "favorites"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .include("book", (b) =>
        b
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "coverImage",
            "bannerImage",
            "description",
            "format",
            "status",
            "releaseDateYear",
            "pageCount",
            "chapterCount",
            "volumeCount",
            "averageScore",
            "popularity",
            "favorites"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .all()
  }

  private static async fetchPersonScreenAndMusicStaff(personId: number) {
    return await prisma.orm.public.MediaStaff.where((ms) =>
      and(ms.personId.eq(personId), ms.mediaType.in(["MOVIE", "TV", "MUSIC"]))
    )
      .include("movie", (m) =>
        m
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
            "runtime",
            "averageScore",
            "popularity",
            "favorites"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .include("tv", (t) =>
        t
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "titleNative",
            "coverImage",
            "bannerImage",
            "description",
            "showType",
            "status",
            "firstAiredYear",
            "episodeCount",
            "seasonCount",
            "averageScore",
            "popularity",
            "favorites"
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .include("music", (mu) =>
        mu
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "titleNative",
            "coverImage",
            "description",
            "status",
            "type",
            "recordType",
            "duration",
            "listeners",
            "playCount",
            "popularity",
            "favorites",
            "releaseDateYear",
            "albumId",
            "trackPosition",
            "artistName"
          )
          .include("album", (al) =>
            al.select("id", "titlePrimary", "coverImage")
          )
          .include("genres", (g) =>
            g.include("genre", (ge) => ge.select("id", "name"))
          )
      )
      .all()
  }

  private static async fetchPersonMediaStaff(personId: number) {
    const [pa, sm] = await Promise.all([
      this.fetchPersonPrintAndAnimeStaff(personId),
      this.fetchPersonScreenAndMusicStaff(personId),
    ])
    return [...pa, ...sm]
  }
  private static async fetchPersonMusicTracks(
    artistId: number,
    namePrimary?: string | null
  ) {
    const linked = await prisma.orm.public.Music.where({ artistId })
      .select(
        "id",
        "titlePrimary",
        "titleSecondary",
        "titleNative",
        "type",
        "coverImage",
        "description",
        "status",
        "duration",
        "listeners",
        "playCount",
        "popularity",
        "favorites",
        "releaseDateYear",
        "recordType",
        "albumId",
        "trackPosition",
        "artistName"
      )
      .include("album", (al) => al.select("id", "titlePrimary", "coverImage"))
      .include("genres", (g) =>
        g.include("genre", (ge) => ge.select("id", "name"))
      )
      .orderBy((m) => m.popularity.desc())
      .limit(BOREALIS_LIMITS.DEFAULT_LIST)
      .all()

    if (linked.length > 0 || !namePrimary) return linked

    return await prisma.orm.public.Music.where((m) =>
      m.artistName.ilike(namePrimary)
    )
      .select(
        "id",
        "titlePrimary",
        "titleSecondary",
        "titleNative",
        "type",
        "coverImage",
        "description",
        "status",
        "duration",
        "listeners",
        "playCount",
        "popularity",
        "favorites",
        "releaseDateYear",
        "recordType",
        "albumId",
        "trackPosition",
        "artistName"
      )
      .include("album", (al) => al.select("id", "titlePrimary", "coverImage"))
      .include("genres", (g) =>
        g.include("genre", (ge) => ge.select("id", "name"))
      )
      .orderBy((m) => m.popularity.desc())
      .limit(BOREALIS_LIMITS.DEFAULT_LIST)
      .all()
  }

  public static async getPersonById(id: number) {
    const [person, voicedCharacters, mediaStaff] = await Promise.all([
      prisma.orm.public.Person.where({ id }).first(),
      this.fetchPersonVoicedCharacters(id),
      this.fetchPersonMediaStaff(id),
    ])

    if (!person) {
      throw new NotFound(`Person with ID ${id} not found`)
    }

    const musicTracks = await this.fetchPersonMusicTracks(
      id,
      person.namePrimary
    )

    return {
      success: true,
      person: {
        ...person,
        voicedCharacters,
        mediaStaff,
        musicTracks,
      },
    }
  }

  // ===========================================================================
  // 3. Studios
  // ===========================================================================

  public static async getStudioCatalog(query?: StudioCatalogQuery) {
    const page = Math.max(1, Number(query?.page ?? 1))
    const limit = Math.max(
      1,
      Math.min(
        PAGINATION.MAX_LIMIT,
        Number(query?.limit ?? BOREALIS_LIMITS.GRID_LIST)
      )
    )
    const skip = (page - 1) * limit

    const search = query?.search?.trim()
    const isAnimationStudio = query?.isAnimationStudio
    const sortBy = query?.sortBy ?? "popularity"
    const sortOrder = query?.sortOrder ?? (sortBy === "name" ? "asc" : "desc")

    let q = prisma.orm.public.Studio
    if (search) {
      q = q.where((s) => s.name.ilike(`%${search}%`))
    }
    if (typeof isAnimationStudio === "boolean") {
      q = q.where({ isAnimationStudio })
    }

    let itemsQ = q
    if (sortBy === "name") {
      itemsQ = itemsQ.orderBy([
        (s) => (sortOrder === "desc" ? s.name.desc() : s.name.asc()),
        (s) => s.id.asc(),
      ])
    } else {
      itemsQ = itemsQ.orderBy([
        (s) => (sortOrder === "asc" ? s.favorites.asc() : s.favorites.desc()),
        (s) => s.id.asc(),
      ])
    }

    const [total, items] = await Promise.all([
      countOf(q),
      itemsQ
        .offset(skip)
        .limit(limit)
        .select("id", "name", "isAnimationStudio", "siteUrl", "favorites")
        .all(),
    ])

    return {
      success: true,
      items: items.map((s) => ({
        id: s.id,
        name: s.name,
        isAnimationStudio: s.isAnimationStudio,
        siteUrl: s.siteUrl,
        favorites: s.favorites,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
        hasMore: skip + items.length < total,
      },
    }
  }

  public static async getStudioFilters() {
    const [animationCount, total] = await Promise.all([
      countOf(prisma.orm.public.Studio.where({ isAnimationStudio: true })),
      countOf(prisma.orm.public.Studio),
    ])

    const otherCount = Math.max(0, total - animationCount)

    return {
      success: true,
      types: [
        { value: "Animation Studio", count: animationCount },
        { value: "Other Studio / Producer", count: otherCount },
      ],
      total,
    }
  }

  private static async fetchStudioMediaRecords(studioId: number) {
    return await prisma.orm.public.MediaStudio.where({ studioId })
      .include("anime", (a) =>
        a.select(
          "id",
          "titlePrimary",
          "titleSecondary",
          "titleNative",
          "coverImage",
          "bannerImage",
          "format",
          "seasonYear",
          "startDateYear",
          "averageScore",
          "popularity",
          "favorites",
          "status"
        )
      )
      .include("movie", (m) =>
        m.select(
          "id",
          "titlePrimary",
          "titleSecondary",
          "titleNative",
          "coverImage",
          "bannerImage",
          "releaseDateYear",
          "averageScore",
          "popularity",
          "favorites",
          "status"
        )
      )
      .include("tv", (t) =>
        t.select(
          "id",
          "titlePrimary",
          "titleSecondary",
          "titleNative",
          "coverImage",
          "bannerImage",
          "firstAiredYear",
          "averageScore",
          "popularity",
          "favorites",
          "status"
        )
      )
      .include("game", (g) =>
        g.select(
          "id",
          "titlePrimary",
          "titleSecondary",
          "titleNative",
          "coverImage",
          "bannerImage",
          "backgroundImage",
          "releaseDateYear",
          "averageScore",
          "popularity",
          "favorites",
          "status"
        )
      )
      .include("book", (b) =>
        b.select(
          "id",
          "titlePrimary",
          "titleSecondary",
          "coverImage",
          "bannerImage",
          "releaseDateYear",
          "averageScore",
          "popularity",
          "favorites",
          "status"
        )
      )
      .orderBy((ms) => ms.id.desc())
      .limit(BOREALIS_LIMITS.DEFAULT_LIST)
      .all()
  }

  private static formatStudioCreation(
    record: Awaited<
      ReturnType<typeof BorealisEntitiesServ.fetchStudioMediaRecords>
    >[number]
  ) {
    if (record.anime) {
      return {
        id: record.id,
        mediaType: "anime",
        mediaId: record.anime.id,
        titlePrimary: record.anime.titlePrimary,
        titleSecondary: record.anime.titleSecondary,
        titleNative: record.anime.titleNative,
        coverImage: record.anime.coverImage,
        bannerImage: record.anime.bannerImage,
        format: String(record.anime.format),
        year: record.anime.seasonYear ?? record.anime.startDateYear,
        averageScore: record.anime.averageScore,
        popularity: record.anime.popularity,
        status: String(record.anime.status),
      }
    }
    if (record.movie) {
      return {
        id: record.id,
        mediaType: "movie",
        mediaId: record.movie.id,
        titlePrimary: record.movie.titlePrimary,
        titleSecondary: record.movie.titleSecondary,
        titleNative: record.movie.titleNative,
        coverImage: record.movie.coverImage,
        bannerImage: record.movie.bannerImage,
        format: "MOVIE",
        year: record.movie.releaseDateYear,
        averageScore: record.movie.averageScore,
        popularity: record.movie.popularity,
        status: String(record.movie.status),
      }
    }
    if (record.tv) {
      return {
        id: record.id,
        mediaType: "tv",
        mediaId: record.tv.id,
        titlePrimary: record.tv.titlePrimary,
        titleSecondary: record.tv.titleSecondary,
        titleNative: record.tv.titleNative,
        coverImage: record.tv.coverImage,
        bannerImage: record.tv.bannerImage,
        format: "TV",
        year: record.tv.firstAiredYear,
        averageScore: record.tv.averageScore,
        popularity: record.tv.popularity,
        status: String(record.tv.status),
      }
    }
    if (record.game) {
      return {
        id: record.id,
        mediaType: "game",
        mediaId: record.game.id,
        titlePrimary: record.game.titlePrimary,
        titleSecondary: record.game.titleSecondary,
        titleNative: record.game.titleNative,
        coverImage: record.game.coverImage,
        bannerImage: record.game.bannerImage || record.game.backgroundImage,
        format: "GAME",
        year: record.game.releaseDateYear,
        averageScore: record.game.averageScore,
        popularity: record.game.popularity,
        status: String(record.game.status),
      }
    }
    if (record.book) {
      return {
        id: record.id,
        mediaType: "book",
        mediaId: record.book.id,
        titlePrimary: record.book.titlePrimary,
        titleSecondary: record.book.titleSecondary,
        titleNative: null,
        coverImage: record.book.coverImage,
        bannerImage: record.book.bannerImage,
        format: "BOOK",
        year: record.book.releaseDateYear,
        averageScore: record.book.averageScore,
        popularity: record.book.popularity,
        status: String(record.book.status),
      }
    }
    return null
  }

  public static async getStudioById(id: number) {
    const studio = await prisma.orm.public.Studio.where({ id }).first()

    if (!studio) {
      throw new NotFound(`Studio with ID ${id} not found`)
    }

    const [mediaStudioRecords, totalCreations] = await Promise.all([
      this.fetchStudioMediaRecords(id),
      countOf(prisma.orm.public.MediaStudio.where({ studioId: id })),
    ])

    const creations = mediaStudioRecords
      .map((record) => this.formatStudioCreation(record))
      .filter(Boolean)

    return {
      success: true,
      studio: {
        ...studio,
        creationsCount: totalCreations,
        creations,
      },
    }
  }
}
