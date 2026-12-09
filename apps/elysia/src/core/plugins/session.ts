import { Elysia } from "elysia"
import { bearer } from "@elysia/bearer"
import { prisma as defaultPrisma, toDate } from "@NamelessLiberty/db"
import type { PrismaClient } from "@NamelessLiberty/db"
import { ELEUTHIA_SESSION } from "../../apps/eleuthia/constants"
import { CACHE_TTL, TIME, TOKEN_PREFIX } from "../../constants"
import { Unauthorized } from "../errors/http-errors"
import { sha256Hex } from "../utils/auth-crypto"
import { getCachedData, invalidateCache, setCachedData } from "../utils/cache"
import { extractClientIp } from "../utils/device-info"
import type { CachedApiKeyRecord, CachedOAuthTokenRecord, CachedSessionAccessRecord, SessionAuthKind, SessionUser } from "../types/session"

export type { SessionUser, SessionAuthKind } from "../types/session"

export class Session {
  readonly isAuthenticated: boolean
  readonly user: SessionUser | null
  readonly token: string | null
  readonly sessionId: string | null
  readonly authKind: SessionAuthKind | null

  constructor(user: SessionUser | null, token: string | null = null, sessionId: string | null = null, authKind: SessionAuthKind | null = null) {
    this.user = user
    this.isAuthenticated = user !== null
    this.token = token
    this.sessionId = sessionId
    this.authKind = authKind
  }

  getUser(): SessionUser | null {
    return this.user
  }

  requireUser(): SessionUser {
    if (!this.user) {
      throw new Unauthorized("Authentication required")
    }
    return this.user
  }
}

export async function invalidateUserSessionCache(userId: string): Promise<void> {
  await invalidateCache(`eleuthia:session:user:${userId}`)
}

export async function invalidateSessionTokenCache(accessTokenHash: string): Promise<void> {
  await invalidateCache(`eleuthia:session:at:${accessTokenHash}`)
}

export async function invalidateApiKeyCache(keyHash: string): Promise<void> {
  await invalidateCache(`eleuthia:apikey:hash:${keyHash}`)
}

export async function invalidateOAuthTokenCache(tokenHash: string): Promise<void> {
  await invalidateCache(`eleuthia:oauth:at:${tokenHash}`)
}

function extractSessionCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null
  const parts = cookieHeader.split(";")
  for (const part of parts) {
    const trimmed = part.trim()
    if (trimmed.startsWith("session=")) {
      const raw = trimmed.slice("session=".length)
      try {
        return decodeURIComponent(raw)
      } catch {
        return raw
      }
    }
  }
  return null
}

async function getSessionUser(userId: string, prisma: PrismaClient): Promise<SessionUser | null> {
  const cached = await getCachedData<SessionUser>(`eleuthia:session:user:${userId}`)
  if (cached) return cached

  const dbUser = await prisma.orm.public.User.select("id", "username", "email", "permissions").first({ id: userId })
  if (!dbUser) return null

  const user: SessionUser = {
    id: dbUser.id,
    username: dbUser.username.trim(),
    email: dbUser.email,
    permissions: [...dbUser.permissions],
  }

  await setCachedData(`eleuthia:session:user:${userId}`, user, CACHE_TTL.SESSION_USER_SECONDS)
  return user
}

function touchSessionActivity(sessionId: string, request: Request | undefined, prisma: PrismaClient): void {
  const throttleKey = `eleuthia:session:touch:${sessionId}`
  void getCachedData<string>(throttleKey)
    .then(async (recentlyTouched) => {
      if (recentlyTouched) return
      await setCachedData(throttleKey, "1", ELEUTHIA_SESSION.LAST_ACTIVE_THROTTLE_SECONDS)
      const ip = request ? extractClientIp(request) : null
      await prisma.orm.public.Session.where({ id: sessionId }).update({
        lastActiveAt: new Date(),
        ...(ip ? { lastIpAddress: ip } : {}),
      })
    })
    .catch(() => {
      /* ignore background touch errors */
    })
}

function touchApiKeyLastUsed(keyId: string, prisma: PrismaClient): void {
  const throttleKey = `eleuthia:apikey:touch:${keyId}`
  void getCachedData<string>(throttleKey)
    .then(async (recentlyTouched) => {
      if (recentlyTouched) return
      await setCachedData(throttleKey, "1", ELEUTHIA_SESSION.LAST_ACTIVE_THROTTLE_SECONDS)
      await prisma.orm.public.ApiKey.where({ id: keyId }).update({
        lastUsedAt: new Date(),
      })
    })
    .catch(() => {
      /* ignore background touch errors */
    })
}

async function resolveOpaqueSessionAccessToken(rawToken: string, request: Request | undefined, prisma: PrismaClient): Promise<{ user: SessionUser | null; token: string | null; sessionId: string | null; authKind: SessionAuthKind | null }> {
  const tokenHash = sha256Hex(rawToken)
  const cacheKey = `eleuthia:session:at:${tokenHash}`
  let record = await getCachedData<CachedSessionAccessRecord>(cacheKey)

  if (!record) {
    const dbSession = await prisma.orm.public.Session.where({ accessTokenHash: tokenHash }).select("id", "userId", "accessExpiresAt").first()

    if (!dbSession) {
      return { user: null, token: null, sessionId: null, authKind: null }
    }

    const accessExpiresAtMs = toDate(dbSession.accessExpiresAt).getTime()
    if (accessExpiresAtMs <= Date.now()) {
      return { user: null, token: null, sessionId: null, authKind: null }
    }

    record = {
      sessionId: dbSession.id,
      userId: dbSession.userId,
      accessExpiresAtMs,
    }

    const remainingSeconds = Math.max(1, Math.floor((accessExpiresAtMs - Date.now()) / TIME.MS_PER_SECOND))
    await setCachedData(cacheKey, record, Math.min(remainingSeconds, ELEUTHIA_SESSION.ACCESS_TOKEN_TTL_SECONDS))
  } else if (record.accessExpiresAtMs <= Date.now()) {
    await invalidateCache(cacheKey)
    return { user: null, token: null, sessionId: null, authKind: null }
  }

  const user = await getSessionUser(record.userId, prisma)
  if (!user) {
    return { user: null, token: null, sessionId: null, authKind: null }
  }

  touchSessionActivity(record.sessionId, request, prisma)

  return {
    user,
    token: rawToken,
    sessionId: record.sessionId,
    authKind: "session",
  }
}

async function resolveOpaqueApiKey(rawKey: string, prisma: PrismaClient): Promise<{ user: SessionUser | null; token: string | null; sessionId: string | null; authKind: SessionAuthKind | null }> {
  const keyHash = sha256Hex(rawKey)
  const cacheKey = `eleuthia:apikey:hash:${keyHash}`
  let record = await getCachedData<CachedApiKeyRecord>(cacheKey)

  if (!record) {
    const dbKey = await prisma.orm.public.ApiKey.where({ hash: keyHash }).select("id", "userId").first()
    if (!dbKey) {
      return { user: null, token: null, sessionId: null, authKind: null }
    }

    record = {
      keyId: dbKey.id,
      userId: dbKey.userId,
    }

    await setCachedData(cacheKey, record, CACHE_TTL.SESSION_APIKEY_SECONDS)
  }

  const user = await getSessionUser(record.userId, prisma)
  if (!user) {
    return { user: null, token: null, sessionId: null, authKind: null }
  }

  touchApiKeyLastUsed(record.keyId, prisma)

  return {
    user,
    token: null,
    sessionId: null,
    authKind: "apikey",
  }
}

async function resolveOpaqueOAuthAccessToken(rawToken: string, prisma: PrismaClient): Promise<{ user: SessionUser | null; token: string | null; sessionId: string | null; authKind: SessionAuthKind | null }> {
  const tokenHash = sha256Hex(rawToken)
  const cacheKey = `eleuthia:oauth:at:${tokenHash}`
  let record = await getCachedData<CachedOAuthTokenRecord>(cacheKey)

  if (!record) {
    const dbToken = await prisma.orm.public.OAuthAccessToken.where({ tokenHash }).select("userId", "expiresAt", "revokedAt").first()

    if (!dbToken || dbToken.revokedAt) {
      return { user: null, token: null, sessionId: null, authKind: null }
    }

    const expiresAtMs = toDate(dbToken.expiresAt).getTime()
    if (expiresAtMs <= Date.now()) {
      return { user: null, token: null, sessionId: null, authKind: null }
    }

    record = {
      userId: dbToken.userId,
      expiresAtMs,
    }

    const remainingSeconds = Math.max(1, Math.floor((expiresAtMs - Date.now()) / TIME.MS_PER_SECOND))
    await setCachedData(cacheKey, record, Math.min(remainingSeconds, CACHE_TTL.FIVE_MINUTES_SECONDS))
  } else if (record.expiresAtMs <= Date.now()) {
    await invalidateCache(cacheKey)
    return { user: null, token: null, sessionId: null, authKind: null }
  }

  const user = await getSessionUser(record.userId, prisma)
  if (!user) {
    return { user: null, token: null, sessionId: null, authKind: null }
  }

  return {
    user,
    token: rawToken,
    sessionId: null,
    authKind: "oauth",
  }
}

/**
 * Resolves any prefixed Eleuthia credential (`eleuthia_ses_`, `eleuthia_key_`, `eleuthia_oat_`)
 * using O(1) prefix routing against Redis + PostgreSQL.
 */
export async function resolveSessionToken(rawToken: string, request?: Request, prisma: PrismaClient = defaultPrisma): Promise<{ user: SessionUser | null; token: string | null; sessionId: string | null; authKind: SessionAuthKind | null }> {
  const token = rawToken.trim()
  if (!token) {
    return { user: null, token: null, sessionId: null, authKind: null }
  }

  try {
    if (token.startsWith(TOKEN_PREFIX.SESSION_ACCESS)) {
      return await resolveOpaqueSessionAccessToken(token, request, prisma)
    }
    if (token.startsWith(TOKEN_PREFIX.API_KEY)) {
      return await resolveOpaqueApiKey(token, prisma)
    }
    if (token.startsWith(TOKEN_PREFIX.OAUTH_ACCESS)) {
      return await resolveOpaqueOAuthAccessToken(token, prisma)
    }
  } catch {
    /* fail closed */
  }

  return { user: null, token: null, sessionId: null, authKind: null }
}

function extractRequestCandidateToken(request: Request, bearerOverride?: string | null, cookieOverride?: string | null): string | null {
  const authHeader = request.headers.get("authorization")

  const bearerToken = bearerOverride?.trim() || (authHeader?.startsWith("Bearer ") ? authHeader.slice("Bearer ".length).trim() : null)

  if (bearerToken) return bearerToken

  const apiKeyHeader = request.headers.get("x-api-key") ?? request.headers.get("apikey") ?? request.headers.get("x-api") ?? (authHeader?.startsWith("ApiKey ") ? authHeader.slice("ApiKey ".length) : null)

  if (apiKeyHeader?.trim()) return apiKeyHeader.trim()

  const cookieToken = cookieOverride?.trim() || extractSessionCookie(request.headers.get("cookie"))
  return cookieToken || null
}

export async function resolveSessionFromRequest(
  request: Request,
  prisma: PrismaClient = defaultPrisma,
  bearerOverride?: string | null,
  cookieOverride?: string | null
): Promise<{ user: SessionUser | null; token: string | null; sessionId: string | null; authKind: SessionAuthKind | null }> {
  const candidate = extractRequestCandidateToken(request, bearerOverride, cookieOverride)
  if (!candidate) {
    return { user: null, token: null, sessionId: null, authKind: null }
  }

  return await resolveSessionToken(candidate, request, prisma)
}

export interface SessionPluginOptions {
  prisma?: PrismaClient
}

const skippedRequests = new WeakSet<Request>()

function createSessionPlugin(prismaClient: PrismaClient = defaultPrisma) {
  return new Elysia({ name: "iris-session" })
    .use(bearer())
    .macro({
      skipSession: {
        transform({ request }) {
          skippedRequests.add(request)
        },
      },
    })
    .derive("plugin", async ({ request, bearer: bearerToken, cookie }) => {
      if (skippedRequests.has(request)) {
        return {
          session: new Session(null, null, null, null),
        }
      }
      const { user, token, sessionId, authKind } = await resolveSessionFromRequest(request, prismaClient, bearerToken, cookie?.session?.value as string | undefined)
      return {
        session: new Session(user, token, sessionId, authKind),
      }
    })
}

const sharedSessionPlugin = createSessionPlugin(defaultPrisma)

/**
 * Elysia session plugin providing plugin-scoped session resolution.
 * Reuses a singleton plugin instance when called without custom options.
 *
 * Scoped to `"plugin"` so it only runs on controllers that `.use(session())`.
 * Individual routes in the same controller can opt out via `{ skipSession: true }`.
 */
export const session = (options?: SessionPluginOptions) => {
  if (options?.prisma && options.prisma !== defaultPrisma) {
    return createSessionPlugin(options.prisma)
  }
  return sharedSessionPlugin
}

export default session
