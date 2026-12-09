import { describe, expect, it, beforeEach, afterEach } from "bun:test"
import { createHash, createPublicKey, createVerify, generateKeyPairSync } from "node:crypto"
import { Elysia } from "elysia"
import { eleuthiaOAuthDiscovery } from "../../src/apps/eleuthia/oauth/oauth-discovery.ctrl"
import { eleuthiaOAuth } from "../../src/apps/eleuthia/oauth/oauth.ctrl"
import { isHttpError } from "../../src/core/errors/http-errors"
import { sha256Hex } from "../../src/core/utils/auth-crypto"
import { createTestSessionToken } from "../_helpers/mock-auth"
import { prisma } from "@NamelessLiberty/db"

const { privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
})
Bun.env.OIDC_PRIVATE_KEY = privateKey
Bun.env.NEXT_PUBLIC_URL = "http://localhost:3000"

interface MockUser {
  id: string
  username: string
  email: string | null
  permissions: number[]
  customization: Record<string, unknown> | null
}

interface MockClient {
  id: string
  clientId: string
  clientSecret: string | null
  name: string
  description: string | null
  logoUrl: string | null
  websiteUrl: string | null
  redirectUris: string[]
  isPublic: boolean
  isTrusted: boolean
  userId: string
  createdAt: Date
  updatedAt: Date
}

interface MockCode {
  id: string
  codeHash: string
  clientId: string
  userId: string
  redirectUri: string
  requestedScope: string | null
  nonce: string | null
  codeChallenge: string | null
  codeChallengeMethod: string | null
  expiresAt: Date
  usedAt: Date | null
}

interface MockAccessToken {
  id: string
  tokenHash: string
  clientId: string
  userId: string
  expiresAt: Date
  revokedAt: Date | null
}

interface MockRefreshToken {
  id: string
  tokenHash: string
  clientId: string
  userId: string
  requestedScope: string | null
  usedAt: Date | null
  revokedAt: Date | null
}

interface MockConsent {
  id: string
  userId: string
  clientId: string
  createdAt: Date
}

let mockUsers: MockUser[] = []
let mockClients: MockClient[] = []
let mockCodes: MockCode[] = []
let mockAccessTokens: MockAccessToken[] = []
let mockRefreshTokens: MockRefreshToken[] = []
let mockConsents: MockConsent[] = []
let originalOrm: typeof prisma.orm | null = null

function setupPrismaMock() {
  if (!originalOrm) {
    originalOrm = (prisma as unknown as Record<string, typeof prisma.orm>).orm
  }

  mockUsers = [
    {
      id: "user-alice",
      username: "alice",
      email: "alice@example.com",
      permissions: [1],
      customization: { avatarUrl: "https://example.com/alice.png" },
    },
  ]
  mockClients = []
  mockCodes = []
  mockAccessTokens = []
  mockRefreshTokens = []
  mockConsents = []

  ;(prisma as unknown as Record<string, unknown>).orm = {
    public: {
      User: {
        select: () => ({
          first: async (where: { id?: string }) => mockUsers.find((u) => u.id === where?.id) ?? null,
        }),
        where: (where: { id?: string }) => ({
          select: () => ({
            first: async () => mockUsers.find((u) => u.id === where.id) ?? null,
          }),
        }),
      },
      OAuthClient: {
        create: async (data: Omit<MockClient, "id" | "createdAt" | "updatedAt" | "description" | "logoUrl" | "websiteUrl" | "isTrusted"> & Partial<MockClient>) => {
          const row: MockClient = {
            id: `client-${mockClients.length + 1}`,
            description: null,
            logoUrl: null,
            websiteUrl: null,
            isTrusted: false,
            createdAt: new Date(),
            updatedAt: new Date(),
            ...data,
          }
          mockClients.push(row)
          return row
        },
        where: (whereArg: Partial<MockClient> | ((c: unknown) => unknown)) => {
          const filter = () => {
            if (typeof whereArg === "object" && whereArg !== null) {
              return mockClients.filter((c) => {
                if (whereArg.clientId && c.clientId !== whereArg.clientId) return false
                if (whereArg.userId && c.userId !== whereArg.userId) return false
                if (whereArg.id && c.id !== whereArg.id) return false
                return true
              })
            }
            return mockClients
          }
          return {
            first: async () => filter()[0] ?? null,
            where: () => ({ first: async () => filter()[0] ?? null }),
            orderBy: () => ({ all: async () => filter() }),
            update: async (data: Partial<MockClient>) => {
              const c = filter()[0]
              if (c) Object.assign(c, data, { updatedAt: new Date() })
              return c ?? null
            },
            delete: async () => {
              const ids = new Set(filter().map((c) => c.id))
              mockClients = mockClients.filter((c) => !ids.has(c.id))
              return null
            },
          }
        },
      },
      OAuthConsent: {
        create: async (data: { userId: string; clientId: string }) => {
          const row = { id: `consent-${mockConsents.length + 1}`, createdAt: new Date(), ...data }
          mockConsents.push(row)
          return row
        },
        where: (whereArg: { userId?: string; clientId?: string; id?: string }) => {
          const filter = () =>
            mockConsents.filter((c) => {
              if (whereArg.userId && c.userId !== whereArg.userId) return false
              if (whereArg.clientId && c.clientId !== whereArg.clientId) return false
              if (whereArg.id && c.id !== whereArg.id) return false
              return true
            })
          return {
            first: async () => filter()[0] ?? null,
            where: () => ({ first: async () => filter()[0] ?? null }),
            include: () => ({
              orderBy: () => ({
                all: async () =>
                  filter().map((c) => ({
                    ...c,
                    client: mockClients.find((cl) => cl.id === c.clientId)!,
                  })),
              }),
            }),
            delete: async () => {
              const ids = new Set(filter().map((c) => c.id))
              mockConsents = mockConsents.filter((c) => !ids.has(c.id))
              return null
            },
          }
        },
      },
      OAuthAuthorizationCode: {
        create: async (data: Omit<MockCode, "id" | "usedAt">) => {
          const row: MockCode = { id: `code-${mockCodes.length + 1}`, usedAt: null, ...data }
          mockCodes.push(row)
          return row
        },
        where: (whereArg: { codeHash?: string; id?: string }) => {
          const filter = () =>
            mockCodes.filter((c) => {
              if (whereArg.codeHash && c.codeHash !== whereArg.codeHash) return false
              if (whereArg.id && c.id !== whereArg.id) return false
              return true
            })
          const withIncludes = () => ({
            include: () => withIncludes(),
            first: async () => {
              const row = filter()[0]
              if (!row) return null
              return {
                ...row,
                client: mockClients.find((cl) => cl.id === row.clientId)!,
                user: mockUsers.find((u) => u.id === row.userId)!,
              }
            },
          })
          return {
            ...withIncludes(),
            update: async (data: Partial<MockCode>) => {
              const row = filter()[0]
              if (row) Object.assign(row, data)
              return row ?? null
            },
          }
        },
      },
      OAuthAccessToken: {
        create: async (data: Omit<MockAccessToken, "id" | "revokedAt">) => {
          const row: MockAccessToken = { id: `at-${mockAccessTokens.length + 1}`, revokedAt: null, ...data }
          mockAccessTokens.push(row)
          return row
        },
        where: (whereArg: Partial<MockAccessToken>) => {
          const filter = () =>
            mockAccessTokens.filter((t) => {
              if (whereArg.tokenHash && t.tokenHash !== whereArg.tokenHash) return false
              if (whereArg.userId && t.userId !== whereArg.userId) return false
              if (whereArg.clientId && t.clientId !== whereArg.clientId) return false
              return true
            })
          return {
            select: () => ({
              first: async () => filter()[0] ?? null,
              all: async () => filter(),
            }),
            include: () => ({
              first: async () => {
                const row = filter()[0]
                if (!row) return null
                return { ...row, client: mockClients.find((cl) => cl.id === row.clientId)! }
              },
            }),
            updateAll: async (data: Partial<MockAccessToken>) => {
              for (const row of filter()) Object.assign(row, data)
              return null
            },
          }
        },
      },
      OAuthRefreshToken: {
        create: async (data: Omit<MockRefreshToken, "id" | "usedAt" | "revokedAt">) => {
          const row: MockRefreshToken = { id: `rt-${mockRefreshTokens.length + 1}`, usedAt: null, revokedAt: null, ...data }
          mockRefreshTokens.push(row)
          return row
        },
        where: (whereArg: Partial<MockRefreshToken>) => {
          const filter = () =>
            mockRefreshTokens.filter((t) => {
              if (whereArg.tokenHash && t.tokenHash !== whereArg.tokenHash) return false
              if (whereArg.userId && t.userId !== whereArg.userId) return false
              if (whereArg.clientId && t.clientId !== whereArg.clientId) return false
              if (whereArg.id && t.id !== whereArg.id) return false
              return true
            })
          const withIncludes = () => ({
            include: () => withIncludes(),
            first: async () => {
              const row = filter()[0]
              if (!row) return null
              return {
                ...row,
                client: mockClients.find((cl) => cl.id === row.clientId)!,
                user: mockUsers.find((u) => u.id === row.userId)!,
              }
            },
          })
          return {
            ...withIncludes(),
            update: async (data: Partial<MockRefreshToken>) => {
              const row = filter()[0]
              if (row) Object.assign(row, data)
              return row ?? null
            },
            updateAll: async (data: Partial<MockRefreshToken>) => {
              for (const row of filter()) Object.assign(row, data)
              return null
            },
          }
        },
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
  .use(eleuthiaOAuthDiscovery)
  .use(eleuthiaOAuth)

describe("Eleuthia OAuth 2.0 / OIDC Provider Test Suite", () => {
  beforeEach(() => {
    setupPrismaMock()
  })

  afterEach(() => {
    if (originalOrm) {
      ;(prisma as unknown as Record<string, unknown>).orm = originalOrm
    }
  })

  it("exposes OIDC discovery and RS256 JWKS endpoints", async () => {
    const configRes = await app.handle(new Request("http://localhost/.well-known/openid-configuration"))
    expect(configRes.status).toBe(200)
    const config = (await configRes.json()) as { issuer: string; jwks_uri: string; token_endpoint: string }
    expect(config.issuer).toBe("http://localhost:3000")
    expect(config.jwks_uri).toBe("http://localhost:3000/.well-known/jwks.json")
    expect(config.token_endpoint).toBe("http://localhost:3000/elysia/eleuthia/oauth/token")

    const jwksRes = await app.handle(new Request("http://localhost/.well-known/jwks.json"))
    expect(jwksRes.status).toBe(200)
    const jwks = (await jwksRes.json()) as { keys: Array<{ kty: string; alg: string; kid: string }> }
    expect(jwks.keys.length).toBe(1)
    expect(jwks.keys[0]!.alg).toBe("RS256")
  })

  it("completes PKCE authorization code flow, verifies RS256 id_token via JWKS, rotates refresh token, and detects replay", async () => {
    const sessionToken = await createTestSessionToken(mockUsers[0]!)

    // 1. Create OAuth client
    const createClientRes = await app.handle(
      new Request("http://localhost/eleuthia/oauth/apps", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          name: "External App",
          redirectUris: ["https://app.example.com/callback"],
          isPublic: false,
        }),
      })
    )
    expect(createClientRes.status).toBe(200)
    const clientData = (await createClientRes.json()) as {
      client: { clientId: string; clientSecret: string }
    }
    expect(clientData.client.clientId.startsWith("eleuthia_app_")).toBe(true)
    expect(clientData.client.clientSecret.startsWith("eleuthia_sec_")).toBe(true)

    // 2. Authorize (PKCE + nonce + openid)
    const codeVerifier = "my-super-secret-pkce-verifier-string-1234567890"
    const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url")

    const authRes = await app.handle(
      new Request("http://localhost/eleuthia/oauth/authorize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          client_id: clientData.client.clientId,
          redirect_uri: "https://app.example.com/callback",
          scope: "openid profile email",
          nonce: "nonce-xyz",
          code_challenge: codeChallenge,
          code_challenge_method: "S256",
        }),
      })
    )
    expect(authRes.status).toBe(200)
    const authData = (await authRes.json()) as { code: string }
    expect(authData.code.startsWith("eleuthia_code_")).toBe(true)
    expect(mockCodes[0]!.codeHash).toBe(sha256Hex(authData.code))

    // 3. Token exchange
    const tokenRes = await app.handle(
      new Request("http://localhost/eleuthia/oauth/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grant_type: "authorization_code",
          code: authData.code,
          redirect_uri: "https://app.example.com/callback",
          client_id: clientData.client.clientId,
          client_secret: clientData.client.clientSecret,
          code_verifier: codeVerifier,
        }),
      })
    )
    expect(tokenRes.status).toBe(200)
    const tokens = (await tokenRes.json()) as {
      access_token: string
      refresh_token: string
      id_token: string
      expires_in: number
    }
    expect(tokens.access_token.startsWith("eleuthia_oat_")).toBe(true)
    expect(tokens.refresh_token.startsWith("eleuthia_ort_")).toBe(true)
    expect(tokens.expires_in).toBe(3600)
    expect(tokens.id_token).toBeTruthy()

    // 4. Verify RS256 id_token signature using JWKS
    const jwksRes = await app.handle(new Request("http://localhost/.well-known/jwks.json"))
    const jwks = (await jwksRes.json()) as { keys: Array<JsonWebKey> }
    const pubKey = createPublicKey({ key: jwks.keys[0]! as unknown as JsonWebKey, format: "jwk" })
    const [hdr, pay, sig] = tokens.id_token.split(".") as [string, string, string]
    const verifier = createVerify("RSA-SHA256")
    verifier.update(`${hdr}.${pay}`)
    expect(verifier.verify(pubKey, Buffer.from(sig, "base64url"))).toBe(true)
    const claims = JSON.parse(Buffer.from(pay, "base64url").toString("utf8")) as { sub: string; nonce: string; aud: string }
    expect(claims.sub).toBe("user-alice")
    expect(claims.nonce).toBe("nonce-xyz")
    expect(claims.aud).toBe(clientData.client.clientId)

    // 5. UserInfo with eleuthia_oat_
    const userinfoRes = await app.handle(
      new Request("http://localhost/eleuthia/oauth/userinfo", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      })
    )
    expect(userinfoRes.status).toBe(200)
    const userinfo = (await userinfoRes.json()) as { sub: string; preferred_username: string }
    expect(userinfo.sub).toBe("user-alice")
    expect(userinfo.preferred_username).toBe("alice")

    // 6. Refresh token requires confidential client secret & rotates token
    const badRefresh = await app.handle(
      new Request("http://localhost/eleuthia/oauth/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grant_type: "refresh_token",
          refresh_token: tokens.refresh_token,
          client_id: clientData.client.clientId,
        }),
      })
    )
    expect(badRefresh.status).toBe(401)

    const goodRefresh = await app.handle(
      new Request("http://localhost/eleuthia/oauth/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grant_type: "refresh_token",
          refresh_token: tokens.refresh_token,
          client_id: clientData.client.clientId,
          client_secret: clientData.client.clientSecret,
        }),
      })
    )
    expect(goodRefresh.status).toBe(200)

    // 7. Replay of old refresh token revokes all tokens
    const replayRefresh = await app.handle(
      new Request("http://localhost/eleuthia/oauth/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grant_type: "refresh_token",
          refresh_token: tokens.refresh_token,
          client_id: clientData.client.clientId,
          client_secret: clientData.client.clientSecret,
        }),
      })
    )
    expect(replayRefresh.status).toBe(400)
    expect(mockAccessTokens.every((t) => t.revokedAt !== null)).toBe(true)
  })
})
