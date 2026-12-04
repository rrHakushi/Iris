import { Elysia } from "elysia"
import { bearer } from "@elysia/bearer"
import { prisma as defaultPrisma, toDate } from "@NamelessLiberty/db"
import type { PrismaClient } from "@NamelessLiberty/db"
import { CACHE_TTL, IS_TEST, TIME } from "../../constants"
import { Unauthorized } from "../errors/http-errors"
import { hashApiKey, verifyJwtToken } from "../utils/auth-crypto"
import { cache, getCachedData, setCachedData } from "../utils/cache"
import type { SessionUser, CachedApiKeyRecord } from "../types/session"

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

function extractSessionCookie(cookieHeader: string): string | null {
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

async function getUserSession(userId: string, prisma: DatabaseClient): Promise<SessionUser | null> {
  let user: SessionUser | null = await getCachedData(`session:user:${userId}`)
  if (user) return user

  const dbUser = await prisma.orm.public.User.select("id", "username", "email", "permissions", "passwordChangedAt").first({ id: userId })
  if (!dbUser) return null

  user = {
    id: dbUser.id,
    username: dbUser.username,
    email: dbUser.email,
    permissions: [...dbUser.permissions],
    passwordChangedAt: dbUser.passwordChangedAt ?? null,
  }

  await setCachedData(`session:user:${userId}`, user, CACHE_TTL.SESSION_USER_SECONDS)

  return user
}

async function getApiKey(keyId: string, prisma: DatabaseClient): Promise<CachedApiKeyRecord | null> {
  let key: CachedApiKeyRecord | null = await getCachedData(`apikeys:${keyId}`)
  if (key) return key

  const dbKey = await prisma.orm.public.ApiKey.where({ id: keyId }).select("hash", "expiresAt").first()
  if (!dbKey) return null

  key = {
    hash: dbKey.hash,
    expiresAt: dbKey.expiresAt ? toDate(dbKey.expiresAt) : null,
  }

  await setCachedData(`apikeys:${keyId}`, key, CACHE_TTL.SESSION_APIKEY_SECONDS)

  return key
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
function extractRequestCredentials(request: Request): {
  rawToken: string | null
  fromBearerOrCookie: boolean
  candidateJwt: string | null
} {
  const authHeader = request.headers.get("authorization")

  const rawToken =
    (authHeader?.startsWith("Bearer ") ? authHeader.slice("Bearer ".length).trim() : null) ||
    extractSessionCookie(request.headers.get("cookie")!) ||
    null

  const apiKeyHeader =
    request.headers.get("x-api-key") ??
    request.headers.get("apikey") ??
    request.headers.get("x-api") ??
    (authHeader?.startsWith("ApiKey ") ? authHeader.slice("ApiKey ".length) : null)

  return {
    rawToken,
    fromBearerOrCookie: Boolean(rawToken),
    candidateJwt: rawToken || apiKeyHeader?.trim() || null,
  }
}

export async function resolveSessionFromRequest(request: Request, prisma: DatabaseClient = defaultPrisma): Promise<{ user: SessionUser | null; token: string | null }> {
  const { rawToken, fromBearerOrCookie, candidateJwt } = extractRequestCredentials(request)

  if (candidateJwt) {
    try {
      const payload = await verifyJwtToken(candidateJwt)

      if (payload) {
        // Signed API Key JWT
        if (payload.type === "apikey" && typeof payload.keyId === "string") {
          const cachedKey = await getCachedApiKeyRecord(payload.keyId, prisma)
          if (cachedKey && cachedKey.hash === hashApiKey(candidateJwt) && (!cachedKey.expiresAt || cachedKey.expiresAt > Date.now())) {
            return {
              user: {
                id: String(payload.id),
                username: String(payload.username ?? "").trim(),
                email: typeof payload.email === "string" && payload.email.length > 0 ? payload.email : null,
                permissions: Array.isArray(payload.permissions) ? [...payload.permissions] : [],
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
              const pwdChangedSeconds = Math.floor(toDate(dbUser.passwordChangedAt).getTime() / TIME.MS_PER_SECOND)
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
          .include("user", (u) => u.select("id", "username", "email", "permissions"))
          .first()

        if (oauthToken && oauthToken.user && !oauthToken.revokedAt && toDate(oauthToken.expiresAt).getTime() > Date.now()) {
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

const skippedRequests = new WeakSet<Request>()

function createSessionPlugin(prismaClient: DatabaseClient = defaultPrisma) {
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
          session: new Session(null, null),
        }
      }
      const { user, token } = await resolveSessionFromRequest(request, prismaClient, bearerToken, cookie?.session?.value as string | undefined)
      return {
        session: new Session(user, token),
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
