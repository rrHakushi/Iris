import { BYTE_SIZE } from "../../../constants"
import { prisma, and, or, countOf, toDate } from "@NamelessLiberty/db"
import type { ActivityType, FavoriteType, MediaType } from "@NamelessLiberty/db"
import {
  getBadgeById,
  getProfileCustomization,
  setProfileCustomization,
} from "@NamelessLiberty/shared"
import { IRISBitField, IRISFlags } from "@NamelessLiberty/permissions"
import { BaseService } from "../../../core/base/base.serv"
import {
  BadRequest,
  Forbidden,
  NotFound,
} from "../../../core/errors/http-errors"
import {
  uploadPublicAsset,
  deletePublicAsset,
  extractS3Key,
} from "../../../core/utils/s3"
import { ActivityServ } from "../activity/activity.serv"
import {
  CUSTOM_LIST_BADGE_IDS,
  CUSTOM_LIST_MILESTONES,
  IMAGE_MAGIC,
  MEDIA_BADGE_MAP,
  MEDIA_MILESTONES,
  ELEUTHIA_LIMITS,
} from "../constants"

function matchesImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < IMAGE_MAGIC.MIN_HEADER_BYTES) return false
  if (mimeType === "image/jpeg") {
    return (
      buffer[0] === IMAGE_MAGIC.JPEG_BYTE_0 &&
      buffer[1] === IMAGE_MAGIC.JPEG_BYTE_1 &&
      buffer[2] === IMAGE_MAGIC.JPEG_BYTE_2
    )
  }
  if (mimeType === "image/png") {
    return IMAGE_MAGIC.PNG_BYTES.every((byte, idx) => buffer[idx] === byte)
  }
  if (mimeType === "image/gif") {
    const header = buffer
      .subarray(0, IMAGE_MAGIC.GIF_HEADER_BYTES)
      .toString("ascii")
    return header === "GIF87a" || header === "GIF89a"
  }
  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, IMAGE_MAGIC.RIFF_BYTES).toString("ascii") === "RIFF" &&
      buffer
        .subarray(IMAGE_MAGIC.WEBP_OFFSET_START, IMAGE_MAGIC.WEBP_OFFSET_END)
        .toString("ascii") === "WEBP"
    )
  }
  return false
}

/**
 * Activity category groupings
 */
const ACTIVITY_CATEGORIES: Record<string, ActivityType[]> = {
  media: [
    "LIST_ITEM_ADDED",
    "LIST_STATUS_UPDATED",
    "LIST_PROGRESS_UPDATED",
    "LIST_SCORE_UPDATED",
    "LIST_COMPLETED",
    "LIST_REWATCH_STARTED",
    "LIST_ITEM_REMOVED",
    "WATCHLIST_CREATED",
    "CUSTOM_LIST_CREATED",
  ],
  lists: [
    "LIST_ITEM_ADDED",
    "LIST_STATUS_UPDATED",
    "LIST_PROGRESS_UPDATED",
    "LIST_SCORE_UPDATED",
    "LIST_COMPLETED",
    "LIST_REWATCH_STARTED",
    "LIST_ITEM_REMOVED",
    "WATCHLIST_CREATED",
    "CUSTOM_LIST_CREATED",
  ],
  social: [
    "REVIEW_POSTED",
    "REVIEW_VOTED",
    "RECOMMENDATION_POSTED",
    "FRIEND_ADDED",
    "FAVORITE_ADDED",
    "FAVORITE_REMOVED",
  ],
  posts: ["STATUS_POST", "USER_MILESTONE"],
  status: ["STATUS_POST", "USER_MILESTONE"],
}

/**
 * Supported media domains for list activity filtering
 */
const MEDIA_ACTIVITY_DOMAINS: Record<string, MediaType> = {
  anime: "ANIME",
  manga: "MANGA",
  movie: "MOVIE",
  tv: "TV",
  game: "GAME",
  book: "BOOK",
  music: "MUSIC",
  other: "OTHER",
}

/**
 * Filter action mapping for UI pills (All, Added, Progress, Status, Completed, Scored, Removed)
 */
const ACTION_TYPE_MAP: Record<string, ActivityType[]> = {
  added: ["LIST_ITEM_ADDED"],
  progress: ["LIST_PROGRESS_UPDATED"],
  status: ["LIST_STATUS_UPDATED"],
  completed: ["LIST_COMPLETED"],
  score: ["LIST_SCORE_UPDATED"],
  scored: ["LIST_SCORE_UPDATED"],
  removed: ["LIST_ITEM_REMOVED"],
  rewatch: ["LIST_REWATCH_STARTED"],
}

/**
 * Supported favorite type string mapping
 */
const FAVORITE_TYPE_MAP: Record<string, FavoriteType> = {
  anime: "ANIME",
  manga: "MANGA",
  movie: "MOVIE",
  tv: "TV",
  game: "GAME",
  book: "BOOK",
  music: "MUSIC_ALBUM",
  music_album: "MUSIC_ALBUM",
  musicalbum: "MUSIC_ALBUM",
  music_track: "MUSIC_TRACK",
  track: "MUSIC_TRACK",
  character: "CHARACTER",
  other: "OTHER",
  person: "PERSON",
  studio: "STUDIO",
  user: "USER",
}

function formatEntry<
  T extends {
    startedAt?: unknown
    completedAt?: unknown
    createdAt?: unknown
    updatedAt?: unknown
    score?: number | null
  },
>(entry: T | null | undefined) {
  if (!entry) return null
  return {
    ...entry,
    startedAt: entry.startedAt
      ? entry.startedAt instanceof Date
        ? entry.startedAt.toISOString()
        : String(entry.startedAt)
      : null,
    completedAt: entry.completedAt
      ? entry.completedAt instanceof Date
        ? entry.completedAt.toISOString()
        : String(entry.completedAt)
      : null,
    createdAt: entry.createdAt
      ? entry.createdAt instanceof Date
        ? entry.createdAt.toISOString()
        : String(entry.createdAt)
      : new Date().toISOString(),
    updatedAt: entry.updatedAt
      ? entry.updatedAt instanceof Date
        ? entry.updatedAt.toISOString()
        : String(entry.updatedAt)
      : new Date().toISOString(),
  }
}

function formatMedia<
  T extends {
    genres?: Array<{
      id?: number
      name?: string
      genre?: { id?: number; name?: string } | null
    }>
  },
>(media: T | null | undefined) {
  if (!media) return null
  const genres = (media.genres || [])
    .filter((g) => Boolean(g?.genre || g?.name))
    .map((g) => ({
      id: g.genre?.id ?? g.id,
      name: g.genre?.name ?? g.name,
    }))
  return {
    ...media,
    genres,
  }
}

export class EleuthiaUsersServ extends BaseService {
  private static readonly instance = new EleuthiaUsersServ()

  private constructor() {
    super("EleuthiaUsersServ")
  }
  /**
   * Resolves a user strictly by database user ID.
   */
  public static async resolveUser(identifier: string) {
    const trimmed = identifier.trim()
    if (!trimmed) {
      throw new NotFound("User not found")
    }

    const user = await prisma.orm.public.User.where({ id: trimmed }).first()

    if (!user) {
      throw new NotFound(`User "${trimmed}" not found`)
    }

    return user
  }

  /**
   * Resolves a user profile by case-insensitive username.
   */
  public static async getUserProfileByUsername(username: string) {
    const trimmed = username.trim()
    if (!trimmed) {
      throw new NotFound("User not found")
    }

    const user = await prisma.orm.public.User.where((u) =>
      u.username.ilike(trimmed)
    ).first()

    if (!user) {
      throw new NotFound(`User "${trimmed}" not found`)
    }

    return await this.getUserProfile(user.id)
  }

  /**
   * Search / list public users with pagination (10 per page default).
   */
  public static async listUsers(query?: {
    q?: string
    page?: number
    limit?: number
  }) {
    const page = Math.max(1, query?.page ?? 1)
    const limit = Math.max(
      1,
      Math.min(
        ELEUTHIA_LIMITS.DEFAULT_LIST_LIMIT,
        query?.limit ?? ELEUTHIA_LIMITS.MIN_LIST_LIMIT
      )
    )
    const skip = (page - 1) * limit

    const searchTerm = query?.q?.trim()
    let queryUsers = prisma.orm.public.User
    if (searchTerm) {
      queryUsers = queryUsers.where((u) => u.username.ilike(`%${searchTerm}%`))
    }

    const [total, rawUsers] = await Promise.all([
      countOf(queryUsers),
      queryUsers
        .orderBy((u) => u.createdAt.desc())
        .offset(skip)
        .limit(limit)
        .select("id", "username", "customization", "badges", "createdAt")
        .all(),
    ])

    const totalPages = Math.max(1, Math.ceil(total / limit))
    const hasMore = page < totalPages

    const users = rawUsers.map((u) => {
      const profile = getProfileCustomization(u.customization)
      return {
        id: u.id,
        username: u.username,
        displayName: profile.displayName || null,
        avatarUrl: profile.avatarUrl || null,
        avatarFrame: profile.avatarFrame || null,
        bannerUrl: profile.bannerUrl || null,
        bio: profile.bio || null,
        badges: [...u.badges],
        createdAt: toDate(u.createdAt).toISOString(),
      }
    })

    return {
      success: true,
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore,
      },
    }
  }

  /**
   * Get user public profile info by ID or username.
   */
  public static async getUserProfile(
    identifier: string,
    viewerUserId?: string
  ) {
    const target = await this.resolveUser(identifier)
    const isOwner = viewerUserId === target.id

    const [friendsCount, favoritesCount, rawConnections] = await Promise.all([
      countOf(prisma.orm.public.Friend.where({ userId: target.id })),
      countOf(prisma.orm.public.Favorite.where({ userId: target.id })),
      prisma.orm.public.Connection.where({
        userId: target.id,
        status: "CONNECTED",
      })
        .select(
          "id",
          "provider",
          "displayName",
          "avatarUrl",
          "profileUrl",
          "status",
          "settings",
          "createdAt"
        )
        .orderBy((c) => c.createdAt.desc())
        .all(),
    ])

    const connections = rawConnections
      .filter(
        (c) =>
          isOwner ||
          (c.settings as { isPrivate?: boolean } | null)?.isPrivate !== true
      )
      .map((c) => ({
        id: c.id,
        provider: c.provider,
        displayName: c.displayName,
        avatarUrl: c.avatarUrl,
        profileUrl: c.profileUrl,
        status: c.status,
        createdAt: toDate(c.createdAt).toISOString(),
      }))

    const profile = getProfileCustomization(target.customization)

    return {
      success: true,
      user: {
        id: target.id,
        username: target.username,
        displayName: profile.displayName || null,
        avatarUrl: profile.avatarUrl || null,
        avatarFrame: profile.avatarFrame || null,
        bannerUrl: profile.bannerUrl || null,
        bannerOverlayUrl: profile.bannerOverlayUrl || null,
        nameplateUrl: profile.nameplateUrl || null,
        bio: profile.bio || null,
        statusText: profile.statusText || null,
        pronouns: profile.pronouns || null,
        badges: [...target.badges],
        customization: target.customization as Record<string, unknown> | null,
        createdAt: toDate(target.createdAt).toISOString(),
        stats: {
          friendsCount,
          favoritesCount,
          badgesCount: target.badges.length,
        },
        connections,
      },
    }
  }

  /**
   * Block a target user.
   */
  public static async blockUser(
    currentUserId: string,
    targetIdentifier: string
  ) {
    const target = await this.resolveUser(targetIdentifier)

    if (target.id === currentUserId) {
      throw new BadRequest("You cannot block yourself")
    }

    // 1. Upsert block record
    const existingBlock = await prisma.orm.public.UserBlock.where({
      blockerId: currentUserId,
      blockedId: target.id,
    }).first()

    if (!existingBlock) {
      await prisma.orm.public.UserBlock.create({
        blockerId: currentUserId,
        blockedId: target.id,
      })
    }

    // 2. Sever existing friendship & pending requests
    await Promise.all([
      prisma.orm.public.Friend.where((f) =>
        or(
          and(f.userId.eq(currentUserId), f.friendId.eq(target.id)),
          and(f.userId.eq(target.id), f.friendId.eq(currentUserId))
        )
      ).deleteAll(),
      prisma.orm.public.FriendRequest.where((r) =>
        or(
          and(r.senderId.eq(currentUserId), r.receiverId.eq(target.id)),
          and(r.senderId.eq(target.id), r.receiverId.eq(currentUserId))
        )
      ).deleteAll(),
    ])

    return {
      success: true,
      message: "User blocked successfully",
      blockedId: target.id,
    }
  }

  /**
   * Unblock a target user.
   */
  public static async unblockUser(
    currentUserId: string,
    targetIdentifier: string
  ) {
    const target = await this.resolveUser(targetIdentifier)

    await prisma.orm.public.UserBlock.where({
      blockerId: currentUserId,
      blockedId: target.id,
    }).deleteAll()

    return {
      success: true,
      message: "User unblocked successfully",
    }
  }

  /**
   * Get friendship & relation status between authenticated user and target user.
   */
  public static async getFriendshipStatus(
    currentUserId: string,
    targetIdentifier: string
  ) {
    const target = await this.resolveUser(targetIdentifier)

    if (target.id === currentUserId) {
      return {
        success: true,
        status: "self" as const,
        isFriend: false,
        isBlocked: false,
        isBlockedBy: false,
        isPending: false,
        requestId: null,
      }
    }

    // Check if blocked by caller
    const blockedByCaller = await prisma.orm.public.UserBlock.where({
      blockerId: currentUserId,
      blockedId: target.id,
    }).first()

    if (blockedByCaller) {
      return {
        success: true,
        status: "blocked" as const,
        isFriend: false,
        isBlocked: true,
        isBlockedBy: false,
        isPending: false,
        requestId: null,
      }
    }

    // Check if caller is blocked by target
    const blockedByTarget = await prisma.orm.public.UserBlock.where({
      blockerId: target.id,
      blockedId: currentUserId,
    }).first()

    if (blockedByTarget) {
      return {
        success: true,
        status: "blocked_by" as const,
        isFriend: false,
        isBlocked: false,
        isBlockedBy: true,
        isPending: false,
        requestId: null,
      }
    }

    // Check if friends
    const friend = await prisma.orm.public.Friend.where((f) =>
      or(
        and(f.userId.eq(currentUserId), f.friendId.eq(target.id)),
        and(f.userId.eq(target.id), f.friendId.eq(currentUserId))
      )
    ).first()

    if (friend) {
      return {
        success: true,
        status: "friends" as const,
        isFriend: true,
        isBlocked: false,
        isBlockedBy: false,
        isPending: false,
        requestId: null,
      }
    }

    // Check pending friend requests
    const friendReq = await prisma.orm.public.FriendRequest.where((r) =>
      and(
        r.status.eq("PENDING"),
        or(
          and(r.senderId.eq(currentUserId), r.receiverId.eq(target.id)),
          and(r.senderId.eq(target.id), r.receiverId.eq(currentUserId))
        )
      )
    ).first()

    if (friendReq) {
      const isOutgoing = friendReq.senderId === currentUserId
      return {
        success: true,
        status: isOutgoing
          ? ("outgoing_request" as const)
          : ("incoming_request" as const),
        isFriend: false,
        isBlocked: false,
        isBlockedBy: false,
        isPending: true,
        requestId: friendReq.id,
      }
    }

    return {
      success: true,
      status: "none" as const,
      isFriend: false,
      isBlocked: false,
      isBlockedBy: false,
      isPending: false,
      requestId: null,
    }
  }

  /**
   * Get user public assets (avatar, banner, decor).
   */
  public static async getUserAssets(targetIdentifier: string) {
    const target = await this.resolveUser(targetIdentifier)
    const profile = getProfileCustomization(target.customization)

    return {
      success: true,
      assets: {
        avatarUrl: profile.avatarUrl || null,
        avatarFrame: profile.avatarFrame || null,
        bannerUrl: profile.bannerUrl || null,
        bannerOverlayUrl: profile.bannerOverlayUrl || null,
        nameplateUrl: profile.nameplateUrl || null,
        sidebarBannerUrl: profile.sidebarBannerUrl || null,
        accentColor: profile.accentColor || null,
      },
    }
  }

  /**
   * Get user badges mapped with metadata from @NamelessLiberty/shared.
   */
  public static async getUserBadges(targetIdentifier: string) {
    const target = await this.resolveUser(targetIdentifier)

    const richBadges = target.badges
      .map((id) => getBadgeById(id))
      .filter((b): b is NonNullable<typeof b> => Boolean(b))
      .map((badge) => ({
        id: badge.id,
        name: badge.name,
        description: badge.description,
        icon: badge.icon,
        color: badge.color,
        category: badge.category,
        earnable: badge.earnable,
      }))

    return {
      success: true,
      badges: richBadges,
      total: richBadges.length,
    }
  }

  /**
   * Evaluate and award eligible badges for target user.
   */
  public static async evaluateBadges(
    currentUser: { id: string; permissions: number[] },
    targetIdentifier: string
  ) {
    const target =
      targetIdentifier === "me"
        ? await this.resolveUser(currentUser.id)
        : await this.resolveUser(targetIdentifier)

    const isSelf = target.id === currentUser.id
    const isAdmin = new IRISBitField(currentUser.permissions).has(
      IRISFlags.ADMINISTRATOR
    )

    if (!isSelf && !isAdmin) {
      throw new Forbidden("You cannot evaluate badges for other users")
    }

    // 1. Media counts across domains
    const [
      animeCount,
      mangaCount,
      movieCount,
      tvCount,
      gameCount,
      bookCount,
      musicCount,
      customListCount,
    ] = await Promise.all([
      countOf(prisma.orm.public.AnimeList.where({ userId: target.id })),
      countOf(prisma.orm.public.MangaList.where({ userId: target.id })),
      countOf(prisma.orm.public.MovieList.where({ userId: target.id })),
      countOf(prisma.orm.public.TvList.where({ userId: target.id })),
      countOf(prisma.orm.public.GameList.where({ userId: target.id })),
      countOf(prisma.orm.public.BookList.where({ userId: target.id })),
      countOf(prisma.orm.public.MusicList.where({ userId: target.id })),
      countOf(prisma.orm.public.CustomList.where({ userId: target.id })),
    ])

    const earnedBadgeIds = new Set<number>()

    // Evaluate media milestones
    const evaluateTrack = (count: number, badgeIds?: readonly number[]) => {
      if (!badgeIds) return
      for (let i = 0; i < MEDIA_MILESTONES.length; i++) {
        const threshold = MEDIA_MILESTONES[i]
        const badgeId = badgeIds[i]
        if (
          threshold !== undefined &&
          badgeId !== undefined &&
          count >= threshold
        ) {
          earnedBadgeIds.add(badgeId)
        }
      }
    }

    evaluateTrack(animeCount, MEDIA_BADGE_MAP.ANIME)
    evaluateTrack(mangaCount, MEDIA_BADGE_MAP.MANGA)
    evaluateTrack(movieCount, MEDIA_BADGE_MAP.MOVIE)
    evaluateTrack(tvCount, MEDIA_BADGE_MAP.TV)
    evaluateTrack(gameCount, MEDIA_BADGE_MAP.GAME)
    evaluateTrack(bookCount, MEDIA_BADGE_MAP.BOOK)
    evaluateTrack(musicCount, MEDIA_BADGE_MAP.MUSIC)

    // Evaluate custom list milestones
    for (let i = 0; i < CUSTOM_LIST_MILESTONES.length; i++) {
      const threshold = CUSTOM_LIST_MILESTONES[i]
      const badgeId = CUSTOM_LIST_BADGE_IDS[i]
      if (
        threshold !== undefined &&
        badgeId !== undefined &&
        customListCount >= threshold
      ) {
        earnedBadgeIds.add(badgeId)
      }
    }

    // Role badge #2 for Admin
    const targetIsAdmin = new IRISBitField(target.permissions).has(
      IRISFlags.ADMINISTRATOR
    )
    if (targetIsAdmin) {
      earnedBadgeIds.add(2)
    }

    const currentBadgesSet = new Set(target.badges)
    const newlyAwardedBadgeIds = Array.from(earnedBadgeIds).filter(
      (id) => !currentBadgesSet.has(id)
    )

    let updatedBadges = [...target.badges]
    if (newlyAwardedBadgeIds.length > 0) {
      updatedBadges = [...target.badges, ...newlyAwardedBadgeIds]
      await prisma.orm.public.User.where({ id: target.id }).update({
        badges: updatedBadges,
      })
      for (const badgeId of newlyAwardedBadgeIds) {
        ActivityServ.recordBadgeMilestone(target.id, badgeId)
      }
    }

    return {
      success: true,
      newlyAwardedCount: newlyAwardedBadgeIds.length,
      newlyAwardedBadgeIds,
      badges: updatedBadges,
      message:
        newlyAwardedBadgeIds.length > 0
          ? `Successfully unlocked ${newlyAwardedBadgeIds.length} new badge(s)!`
          : "All badge achievements are up to date.",
    }
  }

  /**
   * Fires background badge evaluation for a user after list or playlist milestones.
   */
  public static evaluateBadgesNonBlocking(userId: string): void {
    setImmediate(() => {
      this.evaluateBadges({ id: userId, permissions: [] }, userId).catch(
        (err) => {
          console.warn("Background badge evaluation failed:", err)
        }
      )
    })
  }

  /**
   * Get user full activity feed with pagination and privacy gating.
   */
  public static async getUserActivity(
    targetIdentifier: string,
    query?: { page?: number; limit?: number },
    sessionUser?: { id: string; permissions: number[] } | null
  ) {
    const target = await this.resolveUser(targetIdentifier)
    const page = Math.max(1, query?.page ?? 1)
    const limit = Math.max(
      1,
      Math.min(
        ELEUTHIA_LIMITS.DEFAULT_LIST_LIMIT,
        query?.limit ?? ELEUTHIA_LIMITS.MIN_LIST_LIMIT
      )
    )
    const skip = (page - 1) * limit

    const isOwner = sessionUser?.id === target.id
    const isAdmin = sessionUser
      ? new IRISBitField(sessionUser.permissions).has(IRISFlags.ADMINISTRATOR)
      : false

    let activityQuery = prisma.orm.public.ActivityLog.where({
      userId: target.id,
    })
    if (!isOwner && !isAdmin) {
      activityQuery = activityQuery.where({ isPrivate: false })
    }

    const [total, rawActivities] = await Promise.all([
      countOf(activityQuery),
      activityQuery
        .orderBy((a) => a.createdAt.desc())
        .offset(skip)
        .limit(limit)
        .include("user")
        .all(),
    ])

    const totalPages = Math.max(1, Math.ceil(total / limit))
    const hasMore = page < totalPages

    const activities = await ActivityServ.formatActivityEntries(rawActivities, {
      viewerUserId: sessionUser?.id ?? null,
      isOwner,
      isAdmin,
    })

    return {
      success: true,
      activities,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore,
      },
    }
  }

  /**
   * Get user activity feed filtered by category or media domain.
   */
  private static readonly ALL_ACTIVITY_ENUM_KEYS: readonly ActivityType[] = [
    "LIST_ITEM_ADDED",
    "LIST_STATUS_UPDATED",
    "LIST_PROGRESS_UPDATED",
    "LIST_SCORE_UPDATED",
    "LIST_COMPLETED",
    "LIST_REWATCH_STARTED",
    "LIST_ITEM_REMOVED",
    "REVIEW_POSTED",
    "REVIEW_VOTED",
    "RECOMMENDATION_POSTED",
    "WATCHLIST_CREATED",
    "CUSTOM_LIST_CREATED",
    "FAVORITE_ADDED",
    "FAVORITE_REMOVED",
    "FRIEND_ADDED",
    "STATUS_POST",
    "USER_MILESTONE",
  ]

  private static readonly MEDIA_DOMAIN_ACTIVITY_TYPES: ActivityType[] = [
    "LIST_ITEM_ADDED",
    "LIST_STATUS_UPDATED",
    "LIST_PROGRESS_UPDATED",
    "LIST_SCORE_UPDATED",
    "LIST_COMPLETED",
    "LIST_REWATCH_STARTED",
    "LIST_ITEM_REMOVED",
    "FAVORITE_ADDED",
    "FAVORITE_REMOVED",
    "RECOMMENDATION_POSTED",
    "USER_MILESTONE",
    "STATUS_POST",
  ]

  public static async getUserActivityByCategory(
    targetIdentifier: string,
    category: string,
    query?: { page?: number; limit?: number; action?: string },
    sessionUser?: { id: string; permissions: number[] } | null
  ) {
    const target = await this.resolveUser(targetIdentifier)
    const normCategory = category.toLowerCase().trim()

    let mediaTypeFilter: MediaType | undefined
    let allowedTypes: ActivityType[] | undefined

    if (normCategory === "all" || normCategory === "overview") {
      allowedTypes = undefined
    } else if (MEDIA_ACTIVITY_DOMAINS[normCategory]) {
      mediaTypeFilter = MEDIA_ACTIVITY_DOMAINS[normCategory]
      allowedTypes = [...this.MEDIA_DOMAIN_ACTIVITY_TYPES]
    } else if (ACTIVITY_CATEGORIES[normCategory]) {
      allowedTypes = ACTIVITY_CATEGORIES[normCategory]
    } else {
      const upper = category.toUpperCase().trim() as ActivityType
      if (this.ALL_ACTIVITY_ENUM_KEYS.includes(upper)) {
        allowedTypes = [upper]
      } else {
        throw new BadRequest(
          `Invalid activity category "${category}". Valid categories: anime, manga, movie, tv, game, book, music, other, media, lists, social, posts, status.`
        )
      }
    }

    if (query?.action) {
      const normAction = query.action.toLowerCase().trim()
      if (ACTION_TYPE_MAP[normAction]) {
        allowedTypes = ACTION_TYPE_MAP[normAction]
      } else {
        const upperAction = query.action.toUpperCase().trim() as ActivityType
        if (
          this.ALL_ACTIVITY_ENUM_KEYS.includes(upperAction) &&
          (!allowedTypes || allowedTypes.includes(upperAction))
        ) {
          allowedTypes = [upperAction]
        }
      }
    }

    const page = Math.max(1, query?.page ?? 1)
    const limit = Math.max(
      1,
      Math.min(
        ELEUTHIA_LIMITS.DEFAULT_LIST_LIMIT,
        query?.limit ?? ELEUTHIA_LIMITS.MIN_LIST_LIMIT
      )
    )
    const skip = (page - 1) * limit

    const isOwner = sessionUser?.id === target.id
    const isAdmin = sessionUser
      ? new IRISBitField(sessionUser.permissions).has(IRISFlags.ADMINISTRATOR)
      : false

    let activityQuery = prisma.orm.public.ActivityLog.where({
      userId: target.id,
    })
    if (mediaTypeFilter) {
      activityQuery = activityQuery.where({ mediaType: mediaTypeFilter })
    }
    if (allowedTypes && allowedTypes.length > 0) {
      activityQuery = activityQuery.where((a) => a.type.in(allowedTypes!))
    }
    if (!isOwner && !isAdmin) {
      activityQuery = activityQuery.where({ isPrivate: false })
    }

    const [total, rawActivities] = await Promise.all([
      countOf(activityQuery),
      activityQuery
        .orderBy((a) => a.createdAt.desc())
        .offset(skip)
        .limit(limit)
        .include("user")
        .all(),
    ])

    const totalPages = Math.max(1, Math.ceil(total / limit))
    const hasMore = page < totalPages

    const activities = await ActivityServ.formatActivityEntries(rawActivities, {
      viewerUserId: sessionUser?.id ?? null,
      isOwner,
      isAdmin,
    })

    return {
      success: true,
      activities,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore,
      },
    }
  }

  /**
   * Delete an activity log item.
   */
  public static async deleteActivity(
    currentUserId: string,
    currentUserPermissions: number[],
    activityId: string
  ) {
    const activity = await prisma.orm.public.ActivityLog.where({
      id: activityId,
    }).first()

    if (!activity) {
      throw new NotFound("Activity item not found")
    }

    const isAuthor = activity.userId === currentUserId
    const isAdmin = new IRISBitField(currentUserPermissions).has(
      IRISFlags.ADMINISTRATOR
    )

    if (!isAuthor && !isAdmin) {
      throw new Forbidden(
        "You do not have permission to delete this activity item"
      )
    }

    await prisma.orm.public.ActivityLog.where({ id: activityId }).delete()

    return {
      success: true,
      message: "Activity item deleted successfully",
    }
  }

  /**
   * Helper to enrich raw favorite records with entity metadata (title, cover, link, format, score, list entry, media).
   */
  private static async enrichFavoritesWithEntities(
    rawFavorites: Array<{
      id: string
      userId: string
      type: FavoriteType
      targetId: number
      createdAt: Parameters<typeof toDate>[0]
    }>,
    targetUserId: string
  ) {
    if (!rawFavorites.length) return []

    const maps = await this.loadFavoriteEntityAndUserMaps(
      rawFavorites,
      targetUserId
    )
    return rawFavorites.map((f) =>
      this.buildEnrichedFavorite(f, targetUserId, maps)
    )
  }

  private static groupFavoriteTargetIds(
    rawFavorites: Array<{ type: FavoriteType; targetId: number }>
  ) {
    const ids = {
      anime: [] as number[],
      manga: [] as number[],
      movie: [] as number[],
      tv: [] as number[],
      game: [] as number[],
      book: [] as number[],
      music: [] as number[],
      other: [] as number[],
      character: [] as number[],
      person: [] as number[],
      studio: [] as number[],
    }
    for (const item of rawFavorites) {
      if (item.type === "ANIME") ids.anime.push(item.targetId)
      else if (item.type === "MANGA") ids.manga.push(item.targetId)
      else if (item.type === "MOVIE") ids.movie.push(item.targetId)
      else if (item.type === "TV") ids.tv.push(item.targetId)
      else if (item.type === "GAME") ids.game.push(item.targetId)
      else if (item.type === "BOOK") ids.book.push(item.targetId)
      else if (item.type === "MUSIC_ALBUM" || item.type === "MUSIC_TRACK")
        ids.music.push(item.targetId)
      else if (item.type === "OTHER") ids.other.push(item.targetId)
      else if (item.type === "CHARACTER") ids.character.push(item.targetId)
      else if (item.type === "PERSON") ids.person.push(item.targetId)
      else if (item.type === "STUDIO") ids.studio.push(item.targetId)
    }
    return ids
  }

  private static async loadFavoriteVisualMediaMaps(
    ids: ReturnType<typeof EleuthiaUsersServ.groupFavoriteTargetIds>
  ) {
    const [animeList, mangaList, movieList, tvList] = await Promise.all([
      ids.anime.length
        ? prisma.orm.public.Anime.where((m) => m.id.in(ids.anime))
            .select(
              "id",
              "titlePrimary",
              "titleSecondary",
              "titleNative",
              "coverImage",
              "bannerImage",
              "format",
              "status",
              "episodeCount",
              "averageScore",
              "startDateYear",
              "description"
            )
            .include("genres", (g) =>
              g.include("genre", (ge) => ge.select("id", "name"))
            )
            .all()
        : [],
      ids.manga.length
        ? prisma.orm.public.Manga.where((m) => m.id.in(ids.manga))
            .select(
              "id",
              "titlePrimary",
              "titleSecondary",
              "titleNative",
              "coverImage",
              "bannerImage",
              "format",
              "status",
              "chapterCount",
              "volumeCount",
              "averageScore",
              "startDateYear",
              "description"
            )
            .include("genres", (g) =>
              g.include("genre", (ge) => ge.select("id", "name"))
            )
            .all()
        : [],
      ids.movie.length
        ? prisma.orm.public.Movie.where((m) => m.id.in(ids.movie))
            .select(
              "id",
              "titlePrimary",
              "titleSecondary",
              "titleNative",
              "coverImage",
              "bannerImage",
              "status",
              "runtime",
              "averageScore",
              "releaseDateYear",
              "description"
            )
            .include("genres", (g) =>
              g.include("genre", (ge) => ge.select("id", "name"))
            )
            .all()
        : [],
      ids.tv.length
        ? prisma.orm.public.Tv.where((m) => m.id.in(ids.tv))
            .select(
              "id",
              "titlePrimary",
              "titleSecondary",
              "titleNative",
              "coverImage",
              "bannerImage",
              "status",
              "episodeCount",
              "seasonCount",
              "averageScore",
              "firstAiredYear",
              "description"
            )
            .include("genres", (g) =>
              g.include("genre", (ge) => ge.select("id", "name"))
            )
            .all()
        : [],
    ])
    return {
      animeMap: new Map(animeList.map((i) => [i.id, i] as const)),
      mangaMap: new Map(mangaList.map((i) => [i.id, i] as const)),
      movieMap: new Map(movieList.map((i) => [i.id, i] as const)),
      tvMap: new Map(tvList.map((i) => [i.id, i] as const)),
    }
  }

  private static async loadFavoriteOtherMediaMaps(
    ids: ReturnType<typeof EleuthiaUsersServ.groupFavoriteTargetIds>
  ) {
    const [gameList, bookList, musicList, otherList] = await Promise.all([
      ids.game.length
        ? prisma.orm.public.Game.where((m) => m.id.in(ids.game))
            .select(
              "id",
              "titlePrimary",
              "titleSecondary",
              "titleNative",
              "coverImage",
              "bannerImage",
              "status",
              "averageScore",
              "releaseDateYear",
              "description"
            )
            .include("genres", (g) =>
              g.include("genre", (ge) => ge.select("id", "name"))
            )
            .all()
        : [],
      ids.book.length
        ? prisma.orm.public.Book.where((m) => m.id.in(ids.book))
            .select(
              "id",
              "titlePrimary",
              "titleSecondary",
              "coverImage",
              "bannerImage",
              "format",
              "status",
              "pageCount",
              "averageScore",
              "releaseDateYear",
              "description"
            )
            .include("genres", (g) =>
              g.include("genre", (ge) => ge.select("id", "name"))
            )
            .all()
        : [],
      ids.music.length
        ? prisma.orm.public.Music.where((m) => m.id.in(ids.music))
            .select(
              "id",
              "titlePrimary",
              "titleSecondary",
              "artistName",
              "coverImage",
              "type",
              "duration",
              "releaseDateYear",
              "description"
            )
            .include("genres", (g) =>
              g.include("genre", (ge) => ge.select("id", "name"))
            )
            .all()
        : [],
      ids.other.length
        ? prisma.orm.public.Other.where((m) => m.id.in(ids.other))
            .select(
              "id",
              "titlePrimary",
              "titleSecondary",
              "titleNative",
              "coverImage",
              "bannerImage",
              "format",
              "status",
              "averageScore",
              "startDateYear",
              "description"
            )
            .include("genres", (g) =>
              g.include("genre", (ge) => ge.select("id", "name"))
            )
            .all()
        : [],
    ])
    return {
      gameMap: new Map(gameList.map((i) => [i.id, i] as const)),
      bookMap: new Map(bookList.map((i) => [i.id, i] as const)),
      musicMap: new Map(musicList.map((i) => [i.id, i] as const)),
      otherMap: new Map(otherList.map((i) => [i.id, i] as const)),
    }
  }

  private static async loadFavoriteUserListMaps(
    ids: ReturnType<typeof EleuthiaUsersServ.groupFavoriteTargetIds>,
    targetUserId: string
  ) {
    const [
      userAnimeEntries,
      userMangaEntries,
      userMovieEntries,
      userTvEntries,
      userGameEntries,
      userBookEntries,
      userOtherEntries,
    ] = await Promise.all([
      ids.anime.length
        ? prisma.orm.public.AnimeList.where((l) =>
            and(l.userId.eq(targetUserId), l.animeId.in(ids.anime))
          ).all()
        : [],
      ids.manga.length
        ? prisma.orm.public.MangaList.where((l) =>
            and(l.userId.eq(targetUserId), l.mangaId.in(ids.manga))
          ).all()
        : [],
      ids.movie.length
        ? prisma.orm.public.MovieList.where((l) =>
            and(l.userId.eq(targetUserId), l.movieId.in(ids.movie))
          ).all()
        : [],
      ids.tv.length
        ? prisma.orm.public.TvList.where((l) =>
            and(l.userId.eq(targetUserId), l.tvId.in(ids.tv))
          ).all()
        : [],
      ids.game.length
        ? prisma.orm.public.GameList.where((l) =>
            and(l.userId.eq(targetUserId), l.gameId.in(ids.game))
          ).all()
        : [],
      ids.book.length
        ? prisma.orm.public.BookList.where((l) =>
            and(l.userId.eq(targetUserId), l.bookId.in(ids.book))
          ).all()
        : [],
      ids.other.length
        ? prisma.orm.public.OtherList.where((l) =>
            and(l.userId.eq(targetUserId), l.otherId.in(ids.other))
          ).all()
        : [],
    ])
    return {
      userAnimeMap: new Map(
        userAnimeEntries.map((e) => [e.animeId, formatEntry(e)] as const)
      ),
      userMangaMap: new Map(
        userMangaEntries.map((e) => [e.mangaId, formatEntry(e)] as const)
      ),
      userMovieMap: new Map(
        userMovieEntries.map((e) => [e.movieId, formatEntry(e)] as const)
      ),
      userTvMap: new Map(
        userTvEntries.map((e) => [e.tvId, formatEntry(e)] as const)
      ),
      userGameMap: new Map(
        userGameEntries.map((e) => [e.gameId, formatEntry(e)] as const)
      ),
      userBookMap: new Map(
        userBookEntries.map((e) => [e.bookId, formatEntry(e)] as const)
      ),
      userOtherMap: new Map(
        userOtherEntries.map((e) => [e.otherId, formatEntry(e)] as const)
      ),
    }
  }

  private static async loadFavoriteEntityAndUserMaps(
    rawFavorites: Array<{ type: FavoriteType; targetId: number }>,
    targetUserId: string
  ) {
    const ids = this.groupFavoriteTargetIds(rawFavorites)
    const [
      visualMaps,
      otherMaps,
      userMaps,
      characterList,
      personList,
      studioList,
    ] = await Promise.all([
      this.loadFavoriteVisualMediaMaps(ids),
      this.loadFavoriteOtherMediaMaps(ids),
      this.loadFavoriteUserListMaps(ids, targetUserId),
      ids.character.length
        ? prisma.orm.public.Character.where((c) => c.id.in(ids.character))
            .select("id", "namePrimary", "nameNative", "image")
            .all()
        : [],
      ids.person.length
        ? prisma.orm.public.Person.where((p) => p.id.in(ids.person))
            .select("id", "namePrimary", "nameNative", "image")
            .all()
        : [],
      ids.studio.length
        ? prisma.orm.public.Studio.where((s) => s.id.in(ids.studio))
            .select("id", "name")
            .all()
        : [],
    ])
    return {
      ...visualMaps,
      ...otherMaps,
      ...userMaps,
      characterMap: new Map(characterList.map((i) => [i.id, i] as const)),
      personMap: new Map(personList.map((i) => [i.id, i] as const)),
      studioMap: new Map(studioList.map((i) => [i.id, i] as const)),
    }
  }

  private static buildEnrichedFavorite(
    f: {
      id: string
      userId: string
      type: FavoriteType
      targetId: number
      createdAt: Parameters<typeof toDate>[0]
    },
    targetUserId: string,
    maps: Awaited<
      ReturnType<typeof EleuthiaUsersServ.loadFavoriteEntityAndUserMaps>
    >
  ) {
    const { animeMap, mangaMap, userAnimeMap, userMangaMap } = maps
    let title: string
    let subtitle: string | null
    let coverImage: string | null
    let link: string
    let format: string | null
    let userEntry: ReturnType<typeof formatEntry> | null
    let media: Record<string, unknown> | null

    if (f.type === "ANIME") {
      const item = animeMap.get(f.targetId)
      media = item ? formatMedia(item) : null
      userEntry = userAnimeMap.get(f.targetId) || {
        id: 0,
        userId: targetUserId,
        animeId: f.targetId,
        status: null,
        score: null,
        progress: 0,
        notes: null,
        private: false,
        startedAt: null,
        completedAt: null,
        createdAt: toDate(f.createdAt).toISOString(),
        updatedAt: toDate(f.createdAt).toISOString(),
      }
      title =
        item?.titlePrimary || item?.titleSecondary || `Anime #${f.targetId}`
      subtitle = item?.titleSecondary || item?.titleNative || null
      coverImage = item?.coverImage || null
      link = `/borealis/anime/${f.targetId}`
      format = item?.format || "ANIME"
    } else if (f.type === "MANGA") {
      const item = mangaMap.get(f.targetId)
      media = item ? formatMedia(item) : null
      userEntry = userMangaMap.get(f.targetId) || {
        id: 0,
        userId: targetUserId,
        mangaId: f.targetId,
        status: null,
        score: null,
        chaptersProgress: 0,
        volumesProgress: 0,
        notes: null,
        private: false,
        startedAt: null,
        completedAt: null,
        createdAt: toDate(f.createdAt).toISOString(),
        updatedAt: toDate(f.createdAt).toISOString(),
      }
      title =
        item?.titlePrimary || item?.titleSecondary || `Manga #${f.targetId}`
      subtitle = item?.titleSecondary || item?.titleNative || null
      coverImage = item?.coverImage || null
      link = `/borealis/manga/${f.targetId}`
      format = item?.format || "MANGA"
    } else if (f.type === "MOVIE" || f.type === "TV" || f.type === "GAME") {
      ;({ title, subtitle, coverImage, link, format, userEntry, media } =
        this.resolveMidFavoriteFields(f, targetUserId, maps))
    } else {
      ;({ title, subtitle, coverImage, link, format, userEntry, media } =
        this.resolveSecondaryFavoriteFields(f, targetUserId, maps))
    }
    return {
      id: f.id,
      userId: f.userId,
      type: f.type,
      targetId: f.targetId,
      createdAt: toDate(f.createdAt).toISOString(),
      entry: userEntry,
      media,
      entity: {
        id: f.targetId,
        title,
        subtitle,
        coverImage,
        link,
        format,
        score: userEntry?.score ?? null,
        raw: media,
      },
    }
  }

  private static buildEmptyFavoriteEntry(
    targetUserId: string,
    extra: Record<string, unknown>,
    createdAt: Parameters<typeof toDate>[0]
  ) {
    return {
      id: 0,
      userId: targetUserId,
      status: null,
      score: null,
      notes: null,
      private: false,
      startedAt: null,
      completedAt: null,
      createdAt: toDate(createdAt).toISOString(),
      updatedAt: toDate(createdAt).toISOString(),
      ...extra,
    }
  }

  private static resolveMidFavoriteFields(
    f: {
      id: string
      userId: string
      type: FavoriteType
      targetId: number
      createdAt: Parameters<typeof toDate>[0]
    },
    targetUserId: string,
    maps: Awaited<
      ReturnType<typeof EleuthiaUsersServ.loadFavoriteEntityAndUserMaps>
    >
  ) {
    const { movieMap, tvMap, gameMap, userMovieMap, userTvMap, userGameMap } =
      maps
    let title: string
    let subtitle: string | null
    let coverImage: string | null
    let link: string
    let format: string | null
    let userEntry: ReturnType<typeof formatEntry> | null
    let media: Record<string, unknown> | null

    if (f.type === "MOVIE") {
      const item = movieMap.get(f.targetId)
      media = item ? formatMedia(item) : null
      userEntry =
        userMovieMap.get(f.targetId) ||
        this.buildEmptyFavoriteEntry(
          targetUserId,
          { movieId: f.targetId },
          f.createdAt
        )
      title =
        item?.titlePrimary || item?.titleSecondary || `Movie #${f.targetId}`
      subtitle = item?.titleSecondary || item?.titleNative || null
      coverImage = item?.coverImage || null
      link = `/borealis/movies/${f.targetId}`
      format = "MOVIE"
    } else if (f.type === "TV") {
      const item = tvMap.get(f.targetId)
      media = item ? formatMedia(item) : null
      userEntry =
        userTvMap.get(f.targetId) ||
        this.buildEmptyFavoriteEntry(
          targetUserId,
          { tvId: f.targetId },
          f.createdAt
        )
      title =
        item?.titlePrimary || item?.titleSecondary || `TV Series #${f.targetId}`
      subtitle = item?.titleSecondary || item?.titleNative || null
      coverImage = item?.coverImage || null
      link = `/borealis/tv/${f.targetId}`
      format = "TV"
    } else if (f.type === "GAME") {
      const item = gameMap.get(f.targetId)
      media = item ? formatMedia(item) : null
      userEntry =
        userGameMap.get(f.targetId) ||
        this.buildEmptyFavoriteEntry(
          targetUserId,
          { gameId: f.targetId },
          f.createdAt
        )
      title =
        item?.titlePrimary || item?.titleSecondary || `Game #${f.targetId}`
      subtitle = item?.titleSecondary || null
      coverImage = item?.coverImage || null
      link = `/borealis/games/${f.targetId}`
      format = "GAME"
    } else {
      title = ""
      subtitle = null
      coverImage = null
      link = ""
      format = null
      userEntry = null
      media = null
    }
    return { title, subtitle, coverImage, link, format, userEntry, media }
  }

  private static resolveSecondaryFavoriteFields(
    f: {
      id: string
      userId: string
      type: FavoriteType
      targetId: number
      createdAt: Parameters<typeof toDate>[0]
    },
    targetUserId: string,
    maps: Awaited<
      ReturnType<typeof EleuthiaUsersServ.loadFavoriteEntityAndUserMaps>
    >
  ) {
    const {
      bookMap,
      musicMap,
      otherMap,
      characterMap,
      personMap,
      studioMap,
      userBookMap,
      userOtherMap,
    } = maps
    let title: string
    let subtitle: string | null = null
    let coverImage: string | null = null
    let link = ""
    let format: string | null
    let userEntry: ReturnType<typeof formatEntry> | null = null
    let media: Record<string, unknown> | null = null

    if (f.type === "BOOK") {
      const item = bookMap.get(f.targetId)
      media = item ? formatMedia(item) : null
      userEntry =
        userBookMap.get(f.targetId) ||
        this.buildEmptyFavoriteEntry(
          targetUserId,
          { bookId: f.targetId },
          f.createdAt
        )
      title =
        item?.titlePrimary || item?.titleSecondary || `Book #${f.targetId}`
      subtitle = item?.titleSecondary || null
      coverImage = item?.coverImage || null
      link = `/borealis/books/${f.targetId}`
      format = "BOOK"
    } else if (f.type === "MUSIC_ALBUM" || f.type === "MUSIC_TRACK") {
      const item = musicMap.get(f.targetId)
      title =
        item?.titlePrimary || item?.titleSecondary || `Music #${f.targetId}`
      subtitle = item?.titleSecondary || null
      coverImage = item?.coverImage || null
      const subPath = item?.type === "ALBUM" ? "albums" : "tracks"
      link = `/borealis/music/${subPath}/${f.targetId}`
      format = item?.type || "MUSIC"
    } else if (f.type === "CHARACTER") {
      const item = characterMap.get(f.targetId)
      title = item?.namePrimary || `Character #${f.targetId}`
      subtitle = item?.nameNative || null
      coverImage = item?.image || null
      link = `/borealis/characters/${f.targetId}`
      format = "CHARACTER"
      media = item ? { ...item } : null
    } else if (f.type === "PERSON") {
      const item = personMap.get(f.targetId)
      title = item?.namePrimary || `Person #${f.targetId}`
      subtitle = item?.nameNative || null
      coverImage = item?.image || null
      link = `/borealis/people/${f.targetId}`
      format = "PERSON"
      media = item ? { ...item } : null
    } else if (f.type === "STUDIO") {
      const item = studioMap.get(f.targetId)
      title = item?.name || `Studio #${f.targetId}`
      link = `/borealis/studios/${f.targetId}`
      format = "STUDIO"
      media = item ? { ...item } : null
    } else if (f.type === "OTHER") {
      const item = otherMap.get(f.targetId)
      media = item ? formatMedia(item) : null
      userEntry =
        userOtherMap.get(f.targetId) ||
        this.buildEmptyFavoriteEntry(
          targetUserId,
          { otherId: f.targetId },
          f.createdAt
        )
      title =
        item?.titlePrimary || item?.titleSecondary || `Item #${f.targetId}`
      subtitle = item?.titleSecondary || null
      coverImage = item?.coverImage || null
      link = `/borealis/other/${f.targetId}`
      format = "OTHER"
    } else {
      title = `${f.type} #${f.targetId}`
      format = f.type
    }

    return { title, subtitle, coverImage, link, format, userEntry, media }
  }
  /**
   * Get user favorites with pagination.
   */
  public static async getUserFavorites(
    targetIdentifier: string,
    query?: { page?: number; limit?: number }
  ) {
    const target = await this.resolveUser(targetIdentifier)
    const page = Math.max(1, query?.page ?? 1)
    const limit = Math.max(
      1,
      Math.min(
        ELEUTHIA_LIMITS.DEFAULT_LIST_LIMIT,
        query?.limit ?? ELEUTHIA_LIMITS.MIN_LIST_LIMIT
      )
    )
    const skip = (page - 1) * limit

    const favQuery = prisma.orm.public.Favorite.where({ userId: target.id })

    const [total, rawFavorites] = await Promise.all([
      countOf(favQuery),
      favQuery
        .orderBy((f) => f.createdAt.desc())
        .offset(skip)
        .limit(limit)
        .all(),
    ])

    const totalPages = Math.max(1, Math.ceil(total / limit))
    const hasMore = page < totalPages

    const favorites = await this.enrichFavoritesWithEntities(
      rawFavorites,
      target.id
    )

    return {
      success: true,
      favorites,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore,
      },
    }
  }

  /**
   * Get user favorites filtered by category.
   */
  public static async getUserFavoritesByCategory(
    targetIdentifier: string,
    category: string,
    query?: { page?: number; limit?: number }
  ) {
    const target = await this.resolveUser(targetIdentifier)
    const normCategory = category.toLowerCase().trim()
    const targetType = FAVORITE_TYPE_MAP[normCategory]

    if (!targetType) {
      throw new BadRequest(
        `Invalid favorite category "${category}". Valid categories: anime, manga, movie, tv, game, book, music, other, character, person, studio, user.`
      )
    }

    const page = Math.max(1, query?.page ?? 1)
    const limit = Math.max(
      1,
      Math.min(
        ELEUTHIA_LIMITS.DEFAULT_LIST_LIMIT,
        query?.limit ?? ELEUTHIA_LIMITS.MIN_LIST_LIMIT
      )
    )
    const skip = (page - 1) * limit

    const favQuery = prisma.orm.public.Favorite.where({
      userId: target.id,
      type: targetType,
    })

    const [total, rawFavorites] = await Promise.all([
      countOf(favQuery),
      favQuery
        .orderBy((f) => f.createdAt.desc())
        .offset(skip)
        .limit(limit)
        .all(),
    ])

    const totalPages = Math.max(1, Math.ceil(total / limit))
    const hasMore = page < totalPages

    const favorites = await this.enrichFavoritesWithEntities(
      rawFavorites,
      target.id
    )

    return {
      success: true,
      favorites,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore,
      },
    }
  }

  /**
   * Get all user favorites grouped by category at once (excludes music).
   */
  public static async getAllUserFavorites(
    targetIdentifier: string,
    query?: { limit?: number }
  ) {
    const target = await this.resolveUser(targetIdentifier)
    const limitPerCategory = Math.max(
      1,
      Math.min(
        ELEUTHIA_LIMITS.MAX_CATEGORY_LIMIT,
        Number(query?.limit ?? ELEUTHIA_LIMITS.DEFAULT_LIST_LIMIT)
      )
    )

    const allowedTypes: FavoriteType[] = [
      "ANIME",
      "MANGA",
      "MOVIE",
      "TV",
      "GAME",
      "BOOK",
      "CHARACTER",
      "PERSON",
      "STUDIO",
      "OTHER",
    ]

    const rawFavorites = await prisma.orm.public.Favorite.where({
      userId: target.id,
    })
      .where((f) => f.type.in(allowedTypes))
      .orderBy((f) => f.createdAt.desc())
      .all()

    const enriched = await this.enrichFavoritesWithEntities(
      rawFavorites,
      target.id
    )

    const categories: Record<string, Array<Record<string, unknown>>> = {
      anime: [],
      manga: [],
      movie: [],
      tv: [],
      game: [],
      book: [],
      character: [],
      person: [],
      studio: [],
      other: [],
    }

    const counts: Record<string, number> = {
      anime: 0,
      manga: 0,
      movie: 0,
      tv: 0,
      game: 0,
      book: 0,
      character: 0,
      person: 0,
      studio: 0,
      other: 0,
      total: enriched.length,
    }

    for (const fav of enriched) {
      let cat = "other"
      if (fav.type === "ANIME") cat = "anime"
      else if (fav.type === "MANGA") cat = "manga"
      else if (fav.type === "MOVIE") cat = "movie"
      else if (fav.type === "TV") cat = "tv"
      else if (fav.type === "GAME") cat = "game"
      else if (fav.type === "BOOK") cat = "book"
      else if (fav.type === "CHARACTER") cat = "character"
      else if (fav.type === "PERSON") cat = "person"
      else if (fav.type === "STUDIO") cat = "studio"
      else if (fav.type === "OTHER") cat = "other"

      counts[cat] = (counts[cat] || 0) + 1
      const targetCategoryList = categories[cat]
      if (targetCategoryList && targetCategoryList.length < limitPerCategory) {
        targetCategoryList.push(fav)
      }
    }

    return {
      success: true,
      favorites: categories,
      counts: counts as {
        anime: number
        manga: number
        movie: number
        tv: number
        game: number
        book: number
        character: number
        person: number
        studio: number
        other: number
        total: number
      },
    }
  }

  /**
   * Get user public friends with pagination.
   */
  public static async getUserFriends(
    targetIdentifier: string,
    query?: { page?: number; limit?: number },
    viewerUserId?: string
  ) {
    const target = await this.resolveUser(targetIdentifier)
    const isOwner = viewerUserId === target.id
    const page = Math.max(1, query?.page ?? 1)
    const limit = Math.max(
      1,
      Math.min(
        ELEUTHIA_LIMITS.DEFAULT_LIST_LIMIT,
        query?.limit ?? ELEUTHIA_LIMITS.MIN_LIST_LIMIT
      )
    )
    const skip = (page - 1) * limit

    let friendQuery = prisma.orm.public.Friend.where({ userId: target.id })
    if (!isOwner) {
      friendQuery = friendQuery.where({ isPrivate: false })
    }

    const [total, rawFriends] = await Promise.all([
      countOf(friendQuery),
      friendQuery
        .orderBy((f) => f.createdAt.desc())
        .offset(skip)
        .limit(limit)
        .include("friend")
        .all(),
    ])

    const totalPages = Math.max(1, Math.ceil(total / limit))
    const hasMore = page < totalPages

    const friends = rawFriends.map((f) => {
      const profile = getProfileCustomization(f.friend.customization)
      return {
        id: f.id,
        friendId: f.friendId,
        nickname: isOwner ? f.nickname : null,
        isPrivate: f.isPrivate,
        createdAt: toDate(f.createdAt).toISOString(),
        user: {
          id: f.friend.id,
          username: f.friend.username,
          displayName: profile.displayName || null,
          avatarUrl: profile.avatarUrl || null,
          avatarFrame: profile.avatarFrame || null,
          badges: [...f.friend.badges],
        },
      }
    })

    return {
      success: true,
      friends,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore,
      },
    }
  }

  /**
   * Return full account info for authenticated user.
   */
  public static async getMe(currentUserId: string) {
    const dbUser = await prisma.orm.public.User.where({
      id: currentUserId,
    }).first()

    if (!dbUser) {
      throw new NotFound("User not found")
    }

    return {
      success: true,
      user: {
        id: dbUser.id,
        username: dbUser.username,
        email: dbUser.email,
        customization: dbUser.customization as Record<string, unknown> | null,
        settings: dbUser.settings as Record<string, unknown> | null,
        permissions: [...dbUser.permissions],
        badges: [...dbUser.badges],
        TOTPEnabled: dbUser.TOTPEnabled,
        emailMfaEnabled: dbUser.emailMfaEnabled,
        publicKey: dbUser.publicKey,
        createdAt: toDate(dbUser.createdAt).toISOString(),
        updatedAt: toDate(dbUser.updatedAt).toISOString(),
      },
    }
  }

  /**
   * Update account info, customization, settings, and assets for authenticated user.
   */
  private static async validateUniqueIdentityUpdates(
    currentUser: { username: string; email: string },
    currentUserId: string,
    body?: { username?: string; email?: string } | null
  ): Promise<{ username?: string; email?: string }> {
    const identityUpdates: { username?: string; email?: string } = {}
    if (body?.username) {
      const newUsername = body.username.trim()
      if (newUsername.toLowerCase() !== currentUser.username.toLowerCase()) {
        const existingUser = await prisma.orm.public.User.where((u) =>
          and(u.username.ilike(newUsername), u.id.neq(currentUserId))
        ).first()
        if (existingUser)
          throw new BadRequest(`Username "${newUsername}" is already taken`)
        identityUpdates.username = newUsername
      }
    }
    if (body?.email) {
      const newEmail = body.email.trim().toLowerCase()
      if (newEmail !== currentUser.email.toLowerCase()) {
        const existingEmail = await prisma.orm.public.User.where((u) =>
          and(u.email.ilike(newEmail), u.id.neq(currentUserId))
        ).first()
        if (existingEmail)
          throw new BadRequest(`Email "${newEmail}" is already in use`)
        identityUpdates.email = newEmail
      }
    }
    return identityUpdates
  }

  public static async updateMe(
    currentUserId: string,
    body?: {
      username?: string
      email?: string
      customization?: Record<string, unknown>
      settings?: Record<string, unknown>
      assets?: {
        avatarUrl?: string | null
        bannerUrl?: string | null
        bannerOverlayUrl?: string | null
        nameplateUrl?: string | null
        avatarFrame?: string | null
      }
    } | null
  ) {
    const currentUser = await prisma.orm.public.User.where({
      id: currentUserId,
    }).first()

    if (!currentUser) {
      throw new NotFound("User not found")
    }

    const updates: Record<string, unknown> = {}

    Object.assign(
      updates,
      await this.validateUniqueIdentityUpdates(currentUser, currentUserId, body)
    )

    // Handle customization and assets merging
    let currentCustomization =
      body?.customization !== undefined
        ? body.customization
        : currentUser.customization

    if (body?.assets) {
      const patchAssets: Record<string, string | null> = {}
      if (body.assets.avatarUrl !== undefined)
        patchAssets.avatarUrl = body.assets.avatarUrl
      if (body.assets.bannerUrl !== undefined)
        patchAssets.bannerUrl = body.assets.bannerUrl
      if (body.assets.bannerOverlayUrl !== undefined)
        patchAssets.bannerOverlayUrl = body.assets.bannerOverlayUrl
      if (body.assets.nameplateUrl !== undefined)
        patchAssets.nameplateUrl = body.assets.nameplateUrl
      if (body.assets.avatarFrame !== undefined)
        patchAssets.avatarFrame = body.assets.avatarFrame

      currentCustomization = setProfileCustomization(
        currentCustomization ?? {},
        patchAssets
      )
    }

    if (currentCustomization !== undefined) {
      updates.customization = currentCustomization as Parameters<
        typeof prisma.orm.public.User.update
      >[0]["customization"]
    }

    // Handle settings merging
    if (body?.settings !== undefined) {
      const existingSettings =
        typeof currentUser.settings === "object" &&
        currentUser.settings !== null
          ? (currentUser.settings as Record<string, unknown>)
          : {}
      const patchSettings =
        typeof body.settings === "object" && body.settings !== null
          ? (body.settings as Record<string, unknown>)
          : {}
      updates.settings = {
        ...existingSettings,
        ...patchSettings,
      } as Parameters<typeof prisma.orm.public.User.update>[0]["settings"]
    }

    const updatedUser = await prisma.orm.public.User.where({
      id: currentUserId,
    }).update(updates)

    if (!updatedUser) {
      throw new NotFound("User not found")
    }

    return {
      success: true,
      message: "Account updated successfully",
      user: {
        id: updatedUser.id,
        username: updatedUser.username,
        email: updatedUser.email,
        customization: updatedUser.customization as Record<
          string,
          unknown
        > | null,
        settings: updatedUser.settings as Record<string, unknown> | null,
        permissions: [...updatedUser.permissions],
        badges: [...updatedUser.badges],
        TOTPEnabled: updatedUser.TOTPEnabled,
        emailMfaEnabled: updatedUser.emailMfaEnabled,
        publicKey: updatedUser.publicKey,
        createdAt: toDate(updatedUser.createdAt).toISOString(),
        updatedAt: toDate(updatedUser.updatedAt).toISOString(),
      },
    }
  }

  /**
   * Upload user asset (avatar, banner, etc.) to RustFS S3 storage.
   */
  public static async uploadAsset(
    userId: string,
    body: {
      file: File
      assetType:
        | "avatar"
        | "banner"
        | "bannerOverlay"
        | "nameplate"
        | "sidebarBanner"
        | "avatarFrame"
    }
  ) {
    const { file, assetType } = body

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"]

    if (!allowedTypes.includes(file.type)) {
      throw new BadRequest(
        "Unsupported file format. Please upload JPEG, PNG, WebP, or GIF."
      )
    }

    // Max size: 10MB
    const maxSizeBytes = ELEUTHIA_LIMITS.MIN_LIST_LIMIT * BYTE_SIZE.MB
    if (file.size > maxSizeBytes) {
      throw new BadRequest("File size exceeds 10MB limit.")
    }

    // Clean up previous asset of this type
    try {
      const user = await prisma.orm.public.User.where({ id: userId })
        .select("customization")
        .first()

      if (user) {
        const profile = getProfileCustomization(user.customization)
        let oldUrl: string | null | undefined = null

        if (assetType === "avatar") oldUrl = profile.avatarUrl
        else if (assetType === "banner") oldUrl = profile.bannerUrl
        else if (assetType === "bannerOverlay")
          oldUrl = profile.bannerOverlayUrl
        else if (assetType === "nameplate" || assetType === "sidebarBanner") {
          oldUrl = profile.nameplateUrl || profile.sidebarBannerUrl
        } else if (assetType === "avatarFrame") oldUrl = profile.avatarFrame

        if (oldUrl) {
          const oldKey = extractS3Key(oldUrl)
          if (oldKey && oldKey.startsWith(`users/${userId}/`)) {
            await deletePublicAsset(oldKey)
          }
        }
      }
    } catch (cleanupErr) {
      console.warn("[Assets] Warning during old asset cleanup:", cleanupErr)
    }

    let ext = "png"
    if (file.type === "image/jpeg") ext = "jpg"
    else if (file.type === "image/webp") ext = "webp"
    else if (file.type === "image/gif") ext = "gif"

    const key = `users/${userId}/${assetType}-${Date.now()}.${ext}`
    const buffer = Buffer.from(await file.arrayBuffer())

    // Step 1: Verify magic bytes match declared image MIME type to prevent spoofed uploads.
    if (!matchesImageMagicBytes(buffer, file.type)) {
      throw new BadRequest(
        "Uploaded file contents do not match the declared image format."
      )
    }

    const { publicUrl } = await uploadPublicAsset({
      key,
      body: buffer,
      contentType: file.type,
    })

    return {
      success: true,
      url: publicUrl,
      key,
      assetType,
    }
  }

  /**
   * Delete user asset from RustFS S3 storage.
   */
  public static async deleteAsset(userId: string, key: string) {
    const targetKey = extractS3Key(key) || key

    if (!targetKey.startsWith(`users/${userId}/`)) {
      throw new Forbidden("Cannot delete another user's asset")
    }

    const success = await deletePublicAsset(targetKey)
    return { success }
  }
}
