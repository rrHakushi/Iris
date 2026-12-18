import { prisma, or, toDate } from "@NamelessLiberty/db"
import { ELEUTHIA_SESSION } from "../../apps/eleuthia/constants"
import { OAUTH_BYTES, TOKEN_PREFIX } from "../../constants"
import { BadRequest, Unauthorized, NotFound } from "../errors/http-errors"
import { generateOpaqueToken, sha256Hex } from "../utils/auth-crypto"
import { getCachedData, invalidateCache, setCachedData } from "../utils/cache"
import { extractClientIp, extractDeviceMetadata } from "../utils/device-info"
import type { CachedSessionAccessRecord } from "../types/session"

export interface CreateSessionOptions {
  userId: string
  request: Request
  authMethod?: string
  deviceName?: string | null
}

export interface IssuedSessionPair {
  sessionId: string
  accessToken: string
  refreshToken: string
  accessExpiresAt: number
}

interface GraceRefreshPayload {
  sessionId: string
  accessToken: string
  refreshToken: string
  accessExpiresAt: number
}

const SESSION_ACCESS_CACHE_PREFIX = "eleuthia:session:at:"
const SESSION_RT_GRACE_CACHE_PREFIX = "eleuthia:session:rt-grace:"

export abstract class SessionServ {
  /**
   * Creates a new server-backed Session with a 15m opaque access token (`eleuthia_ses_`)
   * and an infinite-duration rotating refresh token (`eleuthia_rfs_`).
   */
  static async createSession(opts: CreateSessionOptions): Promise<IssuedSessionPair> {
    const accessToken = generateOpaqueToken(TOKEN_PREFIX.SESSION_ACCESS, OAUTH_BYTES.DEFAULT_TOKEN)
    const refreshToken = generateOpaqueToken(TOKEN_PREFIX.SESSION_REFRESH, OAUTH_BYTES.DEFAULT_TOKEN)
    const accessTokenHash = sha256Hex(accessToken)
    const refreshTokenHash = sha256Hex(refreshToken)
    const accessExpiresAtDate = new Date(Date.now() + ELEUTHIA_SESSION.ACCESS_TOKEN_TTL_MS)
    const meta = extractDeviceMetadata(opts.request, opts.deviceName)

    const created = await prisma.orm.public.Session.create({
      userId: opts.userId,
      accessTokenHash,
      accessExpiresAt: accessExpiresAtDate,
      refreshTokenHash,
      ipAddress: meta.ipAddress,
      lastIpAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      deviceName: meta.deviceName,
      clientType: meta.clientType,
      authMethod: opts.authMethod ?? "password",
    })

    const accessCacheRecord: CachedSessionAccessRecord = {
      sessionId: created.id,
      userId: opts.userId,
      accessExpiresAtMs: accessExpiresAtDate.getTime(),
    }

    await setCachedData(`${SESSION_ACCESS_CACHE_PREFIX}${accessTokenHash}`, accessCacheRecord, ELEUTHIA_SESSION.ACCESS_TOKEN_TTL_SECONDS)

    return {
      sessionId: created.id,
      accessToken,
      refreshToken,
      accessExpiresAt: accessExpiresAtDate.getTime(),
    }
  }

  private static readonly inFlightRefreshes = new Map<string, Promise<IssuedSessionPair>>()

  /**
   * Generates a new access + refresh token pair for an existing session, updates DB, and updates Redis caches.
   */
  private static async issueRotatedTokens(
    session: { id: string; userId: string; accessTokenHash: string },
    oldRefreshHash: string,
    request: Request
  ): Promise<IssuedSessionPair> {
    const newAccessToken = generateOpaqueToken(TOKEN_PREFIX.SESSION_ACCESS, OAUTH_BYTES.DEFAULT_TOKEN)
    const newRefreshToken = generateOpaqueToken(TOKEN_PREFIX.SESSION_REFRESH, OAUTH_BYTES.DEFAULT_TOKEN)
    const newAccessHash = sha256Hex(newAccessToken)
    const newRefreshHash = sha256Hex(newRefreshToken)
    const now = new Date()
    const accessExpiresAtDate = new Date(now.getTime() + ELEUTHIA_SESSION.ACCESS_TOKEN_TTL_MS)
    const graceUntilDate = new Date(now.getTime() + ELEUTHIA_SESSION.REFRESH_GRACE_MS)
    const currentIp = extractClientIp(request)

    await prisma.orm.public.Session.where({ id: session.id }).update({
      accessTokenHash: newAccessHash,
      accessExpiresAt: accessExpiresAtDate,
      refreshTokenHash: newRefreshHash,
      previousRefreshTokenHash: oldRefreshHash,
      previousRefreshGraceUntil: graceUntilDate,
      lastActiveAt: now,
      ...(currentIp ? { lastIpAddress: currentIp } : {}),
    })

    const issued: IssuedSessionPair = {
      sessionId: session.id,
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      accessExpiresAt: accessExpiresAtDate.getTime(),
    }

    const accessCacheRecord: CachedSessionAccessRecord = {
      sessionId: session.id,
      userId: session.userId,
      accessExpiresAtMs: accessExpiresAtDate.getTime(),
    }

    await Promise.all([
      invalidateCache([`${SESSION_ACCESS_CACHE_PREFIX}${session.accessTokenHash}`]),
      setCachedData(`${SESSION_ACCESS_CACHE_PREFIX}${newAccessHash}`, accessCacheRecord, ELEUTHIA_SESSION.ACCESS_TOKEN_TTL_SECONDS),
      setCachedData(`${SESSION_RT_GRACE_CACHE_PREFIX}${oldRefreshHash}`, issued satisfies GraceRefreshPayload, ELEUTHIA_SESSION.REFRESH_GRACE_SECONDS),
    ])

    return issued
  }

  /**
   * Rotates a session's access and refresh tokens.
   * Uses a 60-second grace window for concurrent client retries; any reuse outside
   * the grace window is treated as token theft/replay and hard-deletes the session.
   */
  static async refreshSession(rawRefreshToken: string, request: Request): Promise<IssuedSessionPair> {
    const trimmed = rawRefreshToken.trim()
    if (!trimmed.startsWith(TOKEN_PREFIX.SESSION_REFRESH)) {
      throw new Unauthorized("Invalid refresh token.")
    }

    const oldRefreshHash = sha256Hex(trimmed)

    const existingPromise = SessionServ.inFlightRefreshes.get(oldRefreshHash)
    if (existingPromise) {
      return await existingPromise
    }

    const promise = (async (): Promise<IssuedSessionPair> => {
      // 0. Fast grace-cache check for concurrent multi-tab / SSR retries
      const cachedGraceEarly = await getCachedData<GraceRefreshPayload>(`${SESSION_RT_GRACE_CACHE_PREFIX}${oldRefreshHash}`)
      if (cachedGraceEarly) {
        return cachedGraceEarly
      }

      // 1. Normal path: match active refreshTokenHash
      const session = await prisma.orm.public.Session.where({
        refreshTokenHash: oldRefreshHash,
      }).first()

      if (session) {
        return await SessionServ.issueRotatedTokens(session, oldRefreshHash, request)
      }

      // 2. Grace / Replay path: check previousRefreshTokenHash
      const previousMatch = await prisma.orm.public.Session.where({
        previousRefreshTokenHash: oldRefreshHash,
      }).first()

      if (previousMatch) {
        const graceUntilMs = previousMatch.previousRefreshGraceUntil ? toDate(previousMatch.previousRefreshGraceUntil).getTime() : 0

        if (graceUntilMs > Date.now()) {
          const cachedGrace = await getCachedData<GraceRefreshPayload>(`${SESSION_RT_GRACE_CACHE_PREFIX}${oldRefreshHash}`)
          if (cachedGrace) {
            return cachedGrace
          }
          // Grace window is still active, but cache missed (e.g. Redis restart/eviction).
          // Issue a fresh pair instead of revoking a legitimate concurrent retry.
          return await SessionServ.issueRotatedTokens(previousMatch, oldRefreshHash, request)
        }

        // Reject stale token outside grace window without deleting the active session,
        // so a backgrounded/throttled browser tab waking up late does not log out other tabs.
        throw new Unauthorized("Refresh token expired or already rotated.")
      }

      throw new Unauthorized("Invalid or revoked refresh token.")
    })()

    SessionServ.inFlightRefreshes.set(oldRefreshHash, promise)
    try {
      return await promise
    } finally {
      SessionServ.inFlightRefreshes.delete(oldRefreshHash)
    }
  }

  /**
   * Lists all active sessions for a user, ordered by most recently active.
   */
  static async listUserSessions(userId: string, currentSessionId?: string | null) {
    const sessions = await prisma.orm.public.Session.where({ userId })
      .orderBy((s) => s.lastActiveAt.desc())
      .all()

    return sessions.map((s) => ({
      id: s.id,
      deviceName: s.deviceName,
      clientType: s.clientType,
      authMethod: s.authMethod,
      ipAddress: s.ipAddress,
      lastIpAddress: s.lastIpAddress,
      userAgent: s.userAgent,
      lastActiveAt: toDate(s.lastActiveAt).toISOString(),
      createdAt: toDate(s.createdAt).toISOString(),
      isCurrent: Boolean(currentSessionId && s.id === currentSessionId),
    }))
  }

  /**
   * Renames a specific session owned by `userId`.
   */
  static async renameSession(userId: string, sessionId: string, deviceName: string): Promise<{ deviceName: string }> {
    const trimmed = deviceName.trim().slice(0, 120)
    if (!trimmed) {
      throw new BadRequest("Device name cannot be empty.")
    }

    const existing = await prisma.orm.public.Session.where({
      id: sessionId,
      userId,
    }).first()

    if (!existing) {
      throw new NotFound("Session not found.")
    }

    await prisma.orm.public.Session.where({ id: existing.id }).update({
      deviceName: trimmed,
    })

    return { deviceName: trimmed }
  }

  /**
   * Hard-deletes a specific session owned by `userId` and evicts its access token cache.
   */
  static async revokeSessionById(userId: string, sessionId: string): Promise<void> {
    const existing = await prisma.orm.public.Session.where({
      id: sessionId,
      userId,
    }).first()

    if (!existing) {
      throw new NotFound("Session not found.")
    }

    await prisma.orm.public.Session.where({ id: existing.id }).delete()
    const keysToEvict = [`${SESSION_ACCESS_CACHE_PREFIX}${existing.accessTokenHash}`]
    if (existing.previousRefreshTokenHash) {
      keysToEvict.push(`${SESSION_RT_GRACE_CACHE_PREFIX}${existing.previousRefreshTokenHash}`)
    }
    await invalidateCache(keysToEvict)
  }

  /**
   * Hard-deletes any session matching either the raw access token or raw refresh token (used on logout).
   */
  static async revokeSessionByTokens(accessToken?: string | null, refreshToken?: string | null): Promise<void> {
    const accessHash = accessToken?.trim() ? sha256Hex(accessToken) : null
    const refreshHash = refreshToken?.trim() ? sha256Hex(refreshToken) : null

    if (!accessHash && !refreshHash) return

    const matching = await prisma.orm.public.Session.where((s) => {
      if (accessHash && refreshHash) {
        return or(s.accessTokenHash.eq(accessHash), s.refreshTokenHash.eq(refreshHash))
      }
      if (accessHash) {
        return s.accessTokenHash.eq(accessHash)
      }
      return s.refreshTokenHash.eq(refreshHash!)
    }).all()

    if (matching.length === 0) return

    const deletions = matching.map((s) => prisma.orm.public.Session.where({ id: s.id }).delete())
    const evictionKeys = matching.flatMap((s) => [`${SESSION_ACCESS_CACHE_PREFIX}${s.accessTokenHash}`, ...(s.previousRefreshTokenHash ? [`${SESSION_RT_GRACE_CACHE_PREFIX}${s.previousRefreshTokenHash}`] : [])])

    await Promise.all([...deletions, invalidateCache(evictionKeys)])
  }

  /**
   * Hard-deletes all sessions for a user (optionally keeping one current session) and evicts Redis caches.
   */
  static async revokeAllUserSessions(userId: string, exceptSessionId?: string | null): Promise<number> {
    const sessions = await prisma.orm.public.Session.where({ userId }).all()
    const targets = exceptSessionId ? sessions.filter((s) => s.id !== exceptSessionId) : sessions

    if (targets.length === 0) return 0

    const evictionKeys = targets.flatMap((s) => [`${SESSION_ACCESS_CACHE_PREFIX}${s.accessTokenHash}`, ...(s.previousRefreshTokenHash ? [`${SESSION_RT_GRACE_CACHE_PREFIX}${s.previousRefreshTokenHash}`] : [])])

    await Promise.all([...targets.map((s) => prisma.orm.public.Session.where({ id: s.id }).delete()), invalidateCache(evictionKeys)])

    return targets.length
  }
}
