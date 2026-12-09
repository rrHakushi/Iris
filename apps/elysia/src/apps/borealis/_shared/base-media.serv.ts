import { PAGINATION, BOREALIS_LIMITS } from "../constants"
import { prisma, or } from "@NamelessLiberty/db"
import { getProfileCustomization } from "@NamelessLiberty/shared"
import { BaseService } from "../../../core/base/base.serv"

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNextPage: boolean
  hasPrevPage: boolean
  nextCursor: number | null
}

/**
 * Abstract base service for Borealis media domain services (`anime`, `manga`, `tv`, `movies`, `books`, `games`, `music`, `other`).
 * Centralizes list-query parsing, cursor/page pagination math, accepted-friend resolution,
 * and common user summary formatting.
 */
export abstract class BaseBorealisMediaService extends BaseService {
  protected constructor(loggerName: string) {
    super(loggerName)
  }

  /**
   * Parses a comma-separated query parameter into trimmed non-empty strings.
   */
  protected parseCsvList(val?: unknown): string[] {
    if (!val || typeof val !== "string") return []
    return val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  }

  /**
   * Parses a comma-separated numeric query parameter into finite numbers.
   */
  protected parseCsvNumbers(val?: unknown): number[] {
    return this.parseCsvList(val)
      .map((v) => Number(v))
      .filter((n) => Number.isFinite(n))
  }

  /**
   * Resolves catalog pagination parameters supporting both cursor and page/limit modes.
   */
  protected resolveCatalogPagination(query?: { cursor?: number; page?: number; limit?: number }, defaultLimit = BOREALIS_LIMITS.DEFAULT_LIST, maxLimit = PAGINATION.MAX_LIMIT) {
    // Step 1: Normalize page and clamp limit
    const { page, limit } = this.clampPagination(query?.page, query?.limit, defaultLimit, maxLimit)
    // Step 2: Disable offset skip when cursor pagination is active
    const skip = query?.cursor ? 0 : (page - 1) * limit
    return { page, limit, skip }
  }

  /**
   * Builds standardized catalog pagination metadata from queried items.
   */
  protected buildPaginationMeta<T extends { id: number }>(items: T[], total: number, page: number, limit: number, hasCursor?: boolean): PaginationMeta {
    const totalPages = Math.max(1, Math.ceil(total / limit))
    const nextCursor = items.length === limit ? (items[items.length - 1]?.id ?? null) : null
    return {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: hasCursor ? nextCursor !== null : page < totalPages,
      hasPrevPage: page > 1,
      nextCursor,
    }
  }

  /**
   * Resolves accepted friend user IDs for the authenticated caller.
   */
  protected async getAcceptedFriendIds(userId?: string | null): Promise<string[]> {
    if (!userId) return []

    // Step 1: Query friendships in either direction
    const friendships = await prisma.orm.public.Friend.where((f) => or(f.userId.eq(userId), f.friendId.eq(userId)))
      .select("userId", "friendId")
      .all()

    // Step 2: Return the opposite participant IDs
    return friendships.map((f) => (f.userId === userId ? f.friendId : f.userId))
  }

  /**
   * Formats a minimal public user header (id, username, displayName, avatarUrl).
   */
  protected formatPublicUserSummary(user: { id: string; username: string; customization?: unknown }) {
    const profile = getProfileCustomization(user.customization)
    const displayName = typeof profile.displayName === "string" && profile.displayName.trim().length > 0 ? profile.displayName.trim() : null

    return {
      id: user.id,
      username: user.username.trim(),
      displayName,
      avatarUrl: profile.avatarUrl ?? null,
    }
  }

  /**
   * Formats raw catalog items into standardized response objects for media catalog endpoints.
   */
  protected static formatCatalogItems<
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
    return rawItems.map((m) => ({
      id: m.id,
      titlePrimary: m.titlePrimary,
      titleSecondary: m.titleSecondary ?? null,
      titleNative: m.titleNative ?? null,
      coverImage: m.coverImage ?? null,
      bannerImage: m.bannerImage ?? null,
      averageScore: m.averageScore ?? null,
      format: m.format ?? null,
      type: m.type ?? null,
      status: m.status ?? null,
      startDateYear: m.startDateYear ?? m.seasonYear ?? m.releaseDateYear ?? m.firstAiredYear ?? null,
      seasonYear: m.seasonYear ?? m.startDateYear ?? m.releaseDateYear ?? m.firstAiredYear ?? null,
      artistName: m.artistName ?? null,
      duration: m.duration ?? null,
      description: m.description ?? null,
      genres: (m.genres ?? []).map((g) => g.genre).filter((g): g is { id: number; name: string } => Boolean(g)),
      tags: (m.tags ?? []).map((t) => t.tag).filter((t): t is { id: number; name: string } => Boolean(t)),
    }))
  }
}
