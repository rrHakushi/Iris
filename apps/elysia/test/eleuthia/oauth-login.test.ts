import { describe, expect, it, beforeEach, afterEach } from "bun:test"
import { EleuthiaOAuthLoginServ } from "../../src/apps/eleuthia/oauth-login/oauth-login.serv"
import type { OAuthLoginProvider } from "../../src/apps/eleuthia/oauth-login/providers/types"
import { prisma } from "@NamelessLiberty/db"

Bun.env.NEXT_PUBLIC_URL = "http://localhost:3000"

interface MockOAuthAccount {
  id: string
  userId: string
  provider: string
  providerAccountId: string
  email: string | null
  displayName: string | null
  avatarUrl: string | null
  createdAt: Date
}

interface MockUser {
  id: string
  username: string
  email: string
  TOTPEnabled: boolean
  TOTPSecret: string | null
  emailMfaEnabled: boolean
  passkeys: unknown[]
}

let mockUsers: MockUser[] = []
let mockOAuthAccounts: MockOAuthAccount[] = []
let mockSessions: Array<Record<string, unknown>> = []
let originalOrm: typeof prisma.orm | null = null

const mockProvider: OAuthLoginProvider = {
  id: "mockoidc",
  name: "Mock OIDC",
  isConfigured: () => true,
  getAuthorizationUrl: async ({ state, codeChallenge, redirectUri }) => `https://idp.example.com/authorize?state=${state}&code_challenge=${codeChallenge}&redirect_uri=${encodeURIComponent(redirectUri)}`,
  exchangeCode: async () => ({ accessToken: "mock-ext-at", idToken: "mock-ext-id" }),
  fetchUserProfile: async () => ({
    providerAccountId: "ext-user-42",
    email: "alice@example.com",
    displayName: "Alice External",
    avatarUrl: "https://idp.example.com/avatar.png",
  }),
}

function setupPrismaMock() {
  if (!originalOrm) {
    originalOrm = (prisma as unknown as Record<string, typeof prisma.orm>).orm
  }

  mockUsers = [
    {
      id: "user-alice",
      username: "alice",
      email: "alice@example.com",
      TOTPEnabled: false,
      TOTPSecret: null,
      emailMfaEnabled: false,
      passkeys: [],
    },
  ]
  mockOAuthAccounts = []
  mockSessions = []

  ;(prisma as unknown as Record<string, unknown>).orm = {
    public: {
      OAuthAccount: {
        where: (whereArg: unknown) => {
          const match = (row: MockOAuthAccount) => {
            if (typeof whereArg === "object" && whereArg !== null && "userId" in whereArg) {
              return row.userId === (whereArg as { userId: string }).userId
            }
            return true
          }
          return {
            all: async () => mockOAuthAccounts.filter(match),
            first: async () => {
              // Handle predicate `and(...)` or object
              if (typeof whereArg === "function") {
                return mockOAuthAccounts[0] ?? null
              }
              return mockOAuthAccounts.find(match) ?? null
            },
            update: async (data: Partial<MockOAuthAccount>) => {
              const target = mockOAuthAccounts[0]
              if (target) Object.assign(target, data)
              return target ?? null
            },
            delete: async () => {
              mockOAuthAccounts = []
              return null
            },
          }
        },
        create: async (data: Omit<MockOAuthAccount, "id" | "createdAt">) => {
          const row: MockOAuthAccount = {
            id: `oa-${mockOAuthAccounts.length + 1}`,
            createdAt: new Date(),
            ...data,
          }
          mockOAuthAccounts.push(row)
          return row
        },
      },
      User: {
        where: (where: { id?: string }) => ({
          include: () => ({
            first: async () => mockUsers.find((u) => u.id === where.id) ?? null,
          }),
        }),
      },
      Session: {
        create: async (data: Record<string, unknown>) => {
          const row = { id: `sess-${mockSessions.length + 1}`, ...data }
          mockSessions.push(row)
          return row
        },
      },
    },
  }
}

describe("Eleuthia External OAuth Login Registry", () => {
  beforeEach(() => {
    setupPrismaMock()
  })

  afterEach(() => {
    if (originalOrm) {
      ;(prisma as unknown as Record<string, unknown>).orm = originalOrm
    }
  })

  it("lists configured providers from a registry", () => {
    const providers = EleuthiaOAuthLoginServ.listConfiguredProviders([mockProvider])
    expect(providers).toEqual([{ id: "mockoidc", name: "Mock OIDC" }])
  })

  it("rejects unlinked login with oauth_not_linked (no auto-creation)", async () => {
    const { redirectUrl, state } = await EleuthiaOAuthLoginServ.startFlow({ providerId: "mockoidc", mode: "login" }, [mockProvider])
    expect(redirectUrl).toContain("https://idp.example.com/authorize")

    const result = await EleuthiaOAuthLoginServ.handleCallback(
      {
        providerId: "mockoidc",
        code: "ext-code",
        state,
        cookieState: state,
        request: new Request("http://localhost/eleuthia/auth/oauth/mockoidc/callback"),
      },
      [mockProvider]
    )
    expect(result.redirectUrl).toContain("/eleuthia/auth/login?error=oauth_not_linked")
    expect(result.sessionTokens).toBeUndefined()
  })

  it("links an account in link mode and logs in with session creation (or MFA handoff)", async () => {
    const linkStart = await EleuthiaOAuthLoginServ.startFlow({ providerId: "mockoidc", mode: "link", userId: "user-alice" }, [mockProvider])
    const linkRes = await EleuthiaOAuthLoginServ.handleCallback(
      {
        providerId: "mockoidc",
        code: "ext-code",
        state: linkStart.state,
        cookieState: linkStart.state,
        request: new Request("http://localhost/eleuthia/auth/oauth/mockoidc/callback"),
      },
      [mockProvider]
    )
    expect(linkRes.redirectUrl).toContain("oauthLinked=mockoidc")
    expect(mockOAuthAccounts.length).toBe(1)

    // Login without MFA -> issues session
    const loginStart = await EleuthiaOAuthLoginServ.startFlow({ providerId: "mockoidc", mode: "login" }, [mockProvider])
    const loginRes = await EleuthiaOAuthLoginServ.handleCallback(
      {
        providerId: "mockoidc",
        code: "ext-code",
        state: loginStart.state,
        cookieState: loginStart.state,
        request: new Request("http://localhost/eleuthia/auth/oauth/mockoidc/callback"),
      },
      [mockProvider]
    )
    expect(loginRes.sessionTokens?.accessToken.startsWith("eleuthia_ses_")).toBe(true)
    expect(loginRes.sessionTokens?.refreshToken.startsWith("eleuthia_rfs_")).toBe(true)
    expect(mockSessions.length).toBe(1)

    // Login WITH MFA enabled -> redirects to login with mfaTicket
    mockUsers[0]!.TOTPEnabled = true
    mockUsers[0]!.TOTPSecret = "enc"
    const mfaStart = await EleuthiaOAuthLoginServ.startFlow({ providerId: "mockoidc", mode: "login" }, [mockProvider])
    const mfaRes = await EleuthiaOAuthLoginServ.handleCallback(
      {
        providerId: "mockoidc",
        code: "ext-code",
        state: mfaStart.state,
        cookieState: mfaStart.state,
        request: new Request("http://localhost/eleuthia/auth/oauth/mockoidc/callback"),
      },
      [mockProvider]
    )
    expect(mfaRes.sessionTokens).toBeUndefined()
    expect(mfaRes.redirectUrl).toContain("mfaTicket=mfa_")
    expect(mfaRes.redirectUrl).toContain("mfaTypes=totp")
  })
})
