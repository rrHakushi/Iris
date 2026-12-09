import { describe, expect, it, beforeEach, afterEach } from "bun:test"
import { Elysia } from "elysia"
import { session, invalidateApiKeyCache, invalidateOAuthTokenCache, invalidateSessionTokenCache, invalidateUserSessionCache } from "../../src/core/plugins/session"
import { generateOpaqueToken, sha256Hex } from "../../src/core/utils/auth-crypto"
import { isHttpError } from "../../src/core/errors/http-errors"
import { TOKEN_PREFIX } from "../../src/constants"
import { prisma } from "@NamelessLiberty/db"

Bun.env.JWT_SECRET = "iris-default-secret-key-32-chars!!"
Bun.env.NEXT_PUBLIC_URL = "http://localhost:3000"

interface MockUser {
  id: string
  username: string
  email: string | null
  permissions: number[]
}

interface MockSessionRow {
  id: string
  userId: string
  accessTokenHash: string
  accessExpiresAt: Date
  lastActiveAt?: Date
  lastIpAddress?: string | null
}

interface MockApiKeyRow {
  id: string
  userId: string
  hash: string
  lastUsedAt?: Date | null
}

interface MockOAuthAccessTokenRow {
  id: string
  tokenHash: string
  userId: string
  expiresAt: Date
  revokedAt: Date | null
}

let mockUsers: MockUser[] = []
let mockSessions: MockSessionRow[] = []
let mockApiKeys: MockApiKeyRow[] = []
let mockOAuthTokens: MockOAuthAccessTokenRow[] = []
let originalOrm: typeof prisma.orm | null = null

function setupPrismaMock() {
  if (!originalOrm) {
    originalOrm = (prisma as unknown as Record<string, typeof prisma.orm>).orm
  }

  mockUsers = [
    {
      id: "00000000-0000-0000-0000-000000000001",
      username: "alice",
      email: "alice@example.com",
      permissions: [1, 2],
    },
    {
      id: "00000000-0000-0000-0000-000000000002",
      username: "bob",
      email: "bob@example.com",
      permissions: [],
    },
  ]
  mockSessions = []
  mockApiKeys = []
  mockOAuthTokens = []

  ;(prisma as unknown as Record<string, unknown>).orm = {
    public: {
      User: {
        select: (..._fields: string[]) => ({
          first: async (where: { id?: string }) => mockUsers.find((u) => u.id === where?.id) ?? null,
        }),
      },
      Session: {
        where: (where: { accessTokenHash?: string; id?: string }) => ({
          select: (..._fields: string[]) => ({
            first: async () => mockSessions.find((s) => (where.accessTokenHash ? s.accessTokenHash === where.accessTokenHash : s.id === where.id)) ?? null,
          }),
          update: async (data: Partial<MockSessionRow>) => {
            const row = mockSessions.find((s) => s.id === where.id)
            if (row) Object.assign(row, data)
            return row ?? null
          },
        }),
      },
      ApiKey: {
        where: (where: { hash?: string; id?: string }) => ({
          select: (..._fields: string[]) => ({
            first: async () => mockApiKeys.find((k) => (where.hash ? k.hash === where.hash : k.id === where.id)) ?? null,
          }),
          update: async (data: Partial<MockApiKeyRow>) => {
            const row = mockApiKeys.find((k) => k.id === where.id)
            if (row) Object.assign(row, data)
            return row ?? null
          },
        }),
      },
      OAuthAccessToken: {
        where: (where: { tokenHash?: string }) => ({
          select: (..._fields: string[]) => ({
            first: async () => mockOAuthTokens.find((t) => t.tokenHash === where.tokenHash) ?? null,
          }),
        }),
      },
    },
  }
}

const app = new Elysia()
  .onError(({ error, set }) => {
    if (isHttpError(error)) {
      set.status = error.status
      return error.toResponse()
    }
  })
  .use(session())
  .get("/test/optional", ({ session: userSession }) => ({
    isAuthenticated: userSession.isAuthenticated,
    sessionId: userSession.sessionId,
    authKind: userSession.authKind,
    user: userSession.getUser(),
  }))
  .get("/test/required", ({ session: userSession }) => {
    const user = userSession.requireUser()
    return {
      id: user.id,
      username: user.username,
      permissions: user.permissions,
    }
  })
  .get("/test/skipped", { skipSession: true }, ({ session: userSession }) => ({
    isAuthenticated: userSession.isAuthenticated,
    user: userSession.getUser(),
  }))

describe("Opaque Session Plugin Test Suite", () => {
  const ALICE_ID = "00000000-0000-0000-0000-000000000001"

  beforeEach(async () => {
    setupPrismaMock()
    await invalidateUserSessionCache(ALICE_ID)
  })

  afterEach(() => {
    if (originalOrm) {
      ;(prisma as unknown as Record<string, unknown>).orm = originalOrm
    }
  })

  it("authenticates a valid eleuthia_ses_ Bearer token and Cookie safely", async () => {
    const rawToken = generateOpaqueToken(TOKEN_PREFIX.SESSION_ACCESS, 24)
    const tokenHash = sha256Hex(rawToken)
    mockSessions.push({
      id: "sess-1",
      userId: ALICE_ID,
      accessTokenHash: tokenHash,
      accessExpiresAt: new Date(Date.now() + 60_000),
    })

    const resBearer = await app.handle(
      new Request("http://localhost/test/optional", {
        headers: { Authorization: `Bearer ${rawToken}` },
      })
    )
    expect(resBearer.status).toBe(200)
    const bodyBearer = (await resBearer.json()) as { isAuthenticated: boolean; sessionId: string; authKind: string; user: MockUser }
    expect(bodyBearer.isAuthenticated).toBe(true)
    expect(bodyBearer.sessionId).toBe("sess-1")
    expect(bodyBearer.authKind).toBe("session")
    expect(bodyBearer.user.id).toBe(ALICE_ID)

    const resCookie = await app.handle(
      new Request("http://localhost/test/optional", {
        headers: { Cookie: `session=${rawToken}` },
      })
    )
    expect(resCookie.status).toBe(200)
    const bodyCookie = (await resCookie.json()) as { isAuthenticated: boolean; user: MockUser }
    expect(bodyCookie.isAuthenticated).toBe(true)
    expect(bodyCookie.user.username).toBe("alice")
  })

  it("rejects expired eleuthia_ses_ tokens", async () => {
    const rawToken = generateOpaqueToken(TOKEN_PREFIX.SESSION_ACCESS, 24)
    mockSessions.push({
      id: "sess-expired",
      userId: ALICE_ID,
      accessTokenHash: sha256Hex(rawToken),
      accessExpiresAt: new Date(Date.now() - 5_000),
    })

    const res = await app.handle(
      new Request("http://localhost/test/required", {
        headers: { Authorization: `Bearer ${rawToken}` },
      })
    )
    expect(res.status).toBe(401)
  })

  it("rejects arbitrary non-prefixed JWTs", async () => {
    const res = await app.handle(
      new Request("http://localhost/test/required", {
        headers: { Authorization: "Bearer eyJhbGciOiJIUzI1NiJ9.eyJpZCI6IjEifQ.sig" },
      })
    )
    expect(res.status).toBe(401)
  })

  it("authenticates eleuthia_key_ API keys with live user permissions and supports cache eviction", async () => {
    const rawKey = generateOpaqueToken(TOKEN_PREFIX.API_KEY, 24)
    const keyHash = sha256Hex(rawKey)
    mockApiKeys.push({
      id: "key-1",
      userId: ALICE_ID,
      hash: keyHash,
    })

    const res = await app.handle(
      new Request("http://localhost/test/required", {
        headers: { "x-api-key": rawKey },
      })
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { id: string; permissions: number[] }
    expect(body.id).toBe(ALICE_ID)
    expect(body.permissions).toEqual([1, 2])

    // Revoke key & evict cache -> must immediately 401
    mockApiKeys = []
    await invalidateApiKeyCache(keyHash)

    const resAfter = await app.handle(
      new Request("http://localhost/test/required", {
        headers: { "x-api-key": rawKey },
      })
    )
    expect(resAfter.status).toBe(401)
  })

  it("authenticates eleuthia_oat_ OAuth tokens with full access and respects revocation", async () => {
    const rawOAuth = generateOpaqueToken(TOKEN_PREFIX.OAUTH_ACCESS, 24)
    const tokenHash = sha256Hex(rawOAuth)
    mockOAuthTokens.push({
      id: "oat-1",
      tokenHash,
      userId: ALICE_ID,
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
    })

    const res = await app.handle(
      new Request("http://localhost/test/optional", {
        headers: { Authorization: `Bearer ${rawOAuth}` },
      })
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { isAuthenticated: boolean; authKind: string; user: MockUser }
    expect(body.isAuthenticated).toBe(true)
    expect(body.authKind).toBe("oauth")
    expect(body.user.id).toBe(ALICE_ID)

    mockOAuthTokens[0]!.revokedAt = new Date()
    await invalidateOAuthTokenCache(tokenHash)

    const resRevoked = await app.handle(
      new Request("http://localhost/test/required", {
        headers: { Authorization: `Bearer ${rawOAuth}` },
      })
    )
    expect(resRevoked.status).toBe(401)
  })

  it("supports skipSession macro and missing Cookie headers without throwing", async () => {
    const rawToken = generateOpaqueToken(TOKEN_PREFIX.SESSION_ACCESS, 24)
    const tokenHash = sha256Hex(rawToken)
    mockSessions.push({
      id: "sess-skip",
      userId: ALICE_ID,
      accessTokenHash: tokenHash,
      accessExpiresAt: new Date(Date.now() + 60_000),
    })

    const resSkipped = await app.handle(
      new Request("http://localhost/test/skipped", {
        headers: { Authorization: `Bearer ${rawToken}` },
      })
    )
    expect(resSkipped.status).toBe(200)
    const skippedBody = (await resSkipped.json()) as { isAuthenticated: boolean }
    expect(skippedBody.isAuthenticated).toBe(false)

    await invalidateSessionTokenCache(tokenHash)
    const resNoCookie = await app.handle(new Request("http://localhost/test/optional"))
    expect(resNoCookie.status).toBe(200)
  })
})
