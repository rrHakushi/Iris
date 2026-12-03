import { Elysia } from "elysia"
import { bearer } from "@elysia/bearer"
import { prisma as defaultPrisma, toDate } from "@NamelessLiberty/db"
import type { PrismaClient } from "@NamelessLiberty/db"
import { CACHE_TTL, TIME } from "../../constants"
import { Unauthorized } from "../errors/http-errors"
import { hashApiKey, verifyJwtToken } from "../utils/auth-crypto"
import { cache } from "../utils/cache"

export type DatabaseClient = PrismaClient

export interface SessionUser {
  id: string
  username: string
  email: string | null
  permissions: number[]
}

interface CachedSessionUser {
  id: string
  username: string
  email: string | null
  permissions: number[]
  passwordChangedAt: string | number | Date | null
}

interface CachedApiKeyRecord {
  hash: string
  expiresAt: number | null
}

function isTestMode(): boolean {
  return Bun.env.BUN_ENV === "test" || Bun.env.NODE_ENV === "test"
}

export async function invalidateUserSessionCache(
  userId: string
): Promise<void> {
  await cache.del(`session:user:${userId}`)
}

export async function invalidateApiKeyCache(keyId: string): Promise<void> {
  await cache.del(`apikey:valid:${keyId}`)
}

export class Session {
  readonly isAuthenticated: boolean
  readonly user: SessionUser | null
  readonly token: string | null

  constructor(user: SessionUser | null, token: string | null = null) {
    this.user = user
    this.isAuthenticated = user !== null
    this.token = token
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

function extractSessionCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null
  const parts = cookieHeader.split(";")
  for (const part of parts) {
    const trimmed = part.trim()
    if (trimmed.startsWith("session=")) {
      try {
        return decodeURIComponent(trimmed.slice("session=".length))
      } catch {
        return trimmed.slice("session=".length)
      }
    }
  }
  return null
}

async function getCachedSessionUser(
  userId: string,
  prisma: DatabaseClient
): Promise<CachedSessionUser | null> {
  const fetcher = async (): Promise<CachedSessionUser | null> => {
    const dbUser = await prisma.orm.public.User.select(
      "id",
      "username",
      "email",
      "permissions",
      "passwordChangedAt"
    ).first({ id: userId })
    if (!dbUser) return null
    return {
      id: dbUser.id,
      username: dbUser.username,
      email: dbUser.email,
      permissions: [...dbUser.permissions],
      passwordChangedAt: dbUser.passwordChangedAt ?? null,
    }
  }

  if (isTestMode()) {
    return await fetcher()
  }

  return await cache.getOrSet(
    `session:user:${userId}`,
    fetcher,
    CACHE_TTL.SESSION_USER_SECONDS
  )
}

async function getCachedApiKeyRecord(
  keyId: string,
  prisma: DatabaseClient
): Promise<CachedApiKeyRecord | null> {
  const fetcher = async (): Promise<CachedApiKeyRecord | null> => {
    const rec = await prisma.orm.public.ApiKey.where({ id: keyId })
      .select("id", "hash", "expiresAt")
      .first()
    if (!rec) return null
    return {
      hash: rec.hash,
      expiresAt: rec.expiresAt ? toDate(rec.expiresAt).getTime() : null,
    }
  }

  if (isTestMode()) {
    return await fetcher()
  }

  return await cache.getOrSet(
    `apikey:valid:${keyId}`,
    fetcher,
    CACHE_TTL.FIVE_MINUTES_SECONDS
  )
}

/**
 * Resolves an authenticated user session from a Request.
 *
 * Supports:
 * 1. Bearer Token (`Authorization: Bearer <jwt>`)
 * 2. Session Cookie (`Cookie: session=<jwt>`)
 * 3. Signed JWT API Key (`x-api-key`, `apikey`, `x-api`, `Authorization: ApiKey <jwt>`, or Bearer)
 * 4. OAuth 2.0 Access Token (`Authorization: Bearer <oauth_token>`)
 */
function extractRequestCredentials(
  request: Request,
  injectedBearer?: string,
  injectedSessionCookie?: string
): {
  rawToken: string | null
  fromBearerOrCookie: boolean
  candidateJwt: string | null
} {
  const authHeader = request.headers.get("authorization")
  let rawToken: string | null = null
  let fromBearerOrCookie = false

  if (injectedBearer && injectedBearer.trim().length > 0) {
    rawToken = injectedBearer.trim()
    fromBearerOrCookie = true
  } else if (authHeader?.startsWith("Bearer ")) {
    rawToken = authHeader.slice("Bearer ".length).trim()
    fromBearerOrCookie = true
  }

  if (!rawToken) {
    if (injectedSessionCookie && injectedSessionCookie.trim().length > 0) {
      rawToken = injectedSessionCookie.trim()
      fromBearerOrCookie = true
    } else {
      const cookieToken = extractSessionCookie(request.headers.get("cookie"))
      if (cookieToken) {
        rawToken = cookieToken
        fromBearerOrCookie = true
      }
    }
  }

  const apiKeyHeader =
    request.headers.get("x-api-key") ||
    request.headers.get("apikey") ||
    request.headers.get("x-api") ||
    (authHeader?.startsWith("ApiKey ")
      ? authHeader.slice("ApiKey ".length).trim()
      : null)

  return {
    rawToken,
    fromBearerOrCookie,
    candidateJwt: rawToken || apiKeyHeader?.trim() || null,
  }
}

export async function resolveSessionFromRequest(
  request: Request,
  prisma: DatabaseClient = defaultPrisma,
  injectedBearer?: string,
  injectedSessionCookie?: string
): Promise<{ user: SessionUser | null; token: string | null }> {
  const { rawToken, fromBearerOrCookie, candidateJwt } =
    extractRequestCredentials(request, injectedBearer, injectedSessionCookie)

  if (candidateJwt) {
    try {
      const payload = await verifyJwtToken(candidateJwt)

      if (payload) {
        // Signed API Key JWT
        if (payload.type === "apikey" && typeof payload.keyId === "string") {
          const cachedKey = await getCachedApiKeyRecord(payload.keyId, prisma)
          if (
            cachedKey &&
            cachedKey.hash === hashApiKey(candidateJwt) &&
            (!cachedKey.expiresAt || cachedKey.expiresAt > Date.now())
          ) {
            return {
              user: {
                id: String(payload.id),
                username: String(payload.username ?? "").trim(),
                email:
                  typeof payload.email === "string" && payload.email.length > 0
                    ? payload.email
                    : null,
                permissions: Array.isArray(payload.permissions)
                  ? [...payload.permissions]
                  : [],
              },
              token: null,
            }
          }
          return { user: null, token: null }
        }

        // Standard User Session JWT
        if (typeof payload.id === "string" && payload.id.length > 0) {
          const dbUser = await getCachedSessionUser(payload.id, prisma)
          if (dbUser) {
            let isRevoked = false
            if (dbUser.passwordChangedAt && typeof payload.iat === "number") {
              const pwdChangedSeconds = Math.floor(
                toDate(dbUser.passwordChangedAt).getTime() / TIME.MS_PER_SECOND
              )
              if (payload.iat < pwdChangedSeconds) {
                isRevoked = true
              }
            }

            if (!isRevoked) {
              return {
                user: {
                  id: dbUser.id,
                  username: dbUser.username,
                  email: dbUser.email,
                  permissions: [...dbUser.permissions],
                },
                token: candidateJwt,
              }
            }
          }
          return { user: null, token: null }
        }
      }
    } catch {
      // JWT decoding failed; proceed to opaque OAuth token fallback if applicable
    }

    // 4. OAuth 2.0 opaque Bearer Token fallback (skip if token came from cookie)
    if (fromBearerOrCookie && rawToken) {
      try {
        const oauthToken = await prisma.orm.public.OAuthAccessToken.where({
          token: rawToken,
        })
          .include("user", (u) =>
            u.select("id", "username", "email", "permissions")
          )
          .first()

        if (
          oauthToken &&
          oauthToken.user &&
          !oauthToken.revokedAt &&
          toDate(oauthToken.expiresAt).getTime() > Date.now()
        ) {
          return {
            user: {
              id: oauthToken.user.id,
              username: oauthToken.user.username.trim(),
              email: oauthToken.user.email,
              permissions: [...oauthToken.user.permissions],
            },
            token: rawToken,
          }
        }
      } catch {
        /* ignored */
      }
    }
  }

  return { user: null, token: null }
}

export interface SessionPluginOptions {
  prisma?: DatabaseClient
}

function createSessionPlugin(prismaClient: DatabaseClient = defaultPrisma) {
  return new Elysia({ name: "iris-session" })
    .use(bearer())
    .derive("global", async ({ request, bearer: bearerToken, cookie }) => {
      const { user, token } = await resolveSessionFromRequest(
        request,
        prismaClient,
        bearerToken,
        cookie?.session?.value as string | undefined
      )
      return {
        session: new Session(user, token),
      }
    })
}

const sharedSessionPlugin = createSessionPlugin(defaultPrisma)

/**
 * Elysia session plugin providing request-scoped session resolution.
 * Reuses a singleton plugin instance when called without custom options.
 */
export const session = (options?: SessionPluginOptions) => {
  if (options?.prisma && options.prisma !== defaultPrisma) {
    return createSessionPlugin(options.prisma)
  }
  return sharedSessionPlugin
}

export default session
