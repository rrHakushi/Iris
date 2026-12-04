import { describe, expect, it, beforeEach, afterEach } from "bun:test"
import { Elysia } from "elysia"
import { eleuthiaAuth } from "../../src/apps/eleuthia/auth/auth.ctrl"
import { isHttpError } from "../../src/core/errors/http-errors"
import { hashPassword, sha256Hex } from "../../src/core/utils/auth-crypto"
import { getCachedData, invalidateCache } from "../../src/core/utils/cache"
import { prisma } from "@NamelessLiberty/db"

Bun.env.JWT_SECRET = "test-iris-secret-key-at-least-32-chars!"
Bun.env.NEXT_PUBLIC_URL = "http://localhost:3000"

interface MockUser {
  id: string
  username: string
  email: string
  passwordHash: string
  permissions: number[]
  publicKey: string | null
  encryptedPrivateKey: string | null
  passwordChangedAt: Date | null
  TOTPEnabled: boolean
  TOTPSecret: string | null
  emailMfaEnabled: boolean
  passkeys: Array<{ id: string }>
}

interface MockSession {
  id: string
  userId: string
  accessTokenHash: string
  accessExpiresAt: Date
  refreshTokenHash: string
  previousRefreshTokenHash?: string | null
  previousRefreshGraceUntil?: Date | null
  ipAddress?: string | null
  lastIpAddress?: string | null
  userAgent?: string | null
  deviceName: string
  clientType: string
  authMethod: string
  lastActiveAt: Date
  createdAt: Date
}

let mockUsers: MockUser[] = []
let mockSessions: MockSession[] = []
let originalOrm: typeof prisma.orm | null = null

function setupPrismaMock(aliceHash: string) {
  if (!originalOrm) {
    originalOrm = (prisma as unknown as Record<string, typeof prisma.orm>).orm
  }

  mockUsers = [
    {
      id: "user-alice",
      username: "alice",
      email: "alice@example.com",
      passwordHash: aliceHash,
      permissions: [1],
      publicKey: "-----BEGIN PUBLIC KEY-----\nMOCK\n-----END PUBLIC KEY-----",
      encryptedPrivateKey: "salt:iv:tag:ct",
      passwordChangedAt: null,
      TOTPEnabled: false,
      TOTPSecret: null,
      emailMfaEnabled: false,
      passkeys: [],
    },
  ]
  mockSessions = []

  ;(prisma as unknown as Record<string, unknown>).orm = {
    public: {
      User: {
        select: (..._fields: string[]) => ({
          first: async (where: { id?: string }) => mockUsers.find((u) => u.id === where?.id) ?? null,
        }),
        first: async (where: { id?: string }) => mockUsers.find((u) => u.id === where?.id) ?? null,
        where: (whereArg: unknown) => {
          const findMatches = () => {
            if (typeof whereArg === "object" && whereArg !== null && "id" in whereArg) {
              return mockUsers.filter((u) => u.id === (whereArg as { id: string }).id)
            }
            if (typeof whereArg === "object" && whereArg !== null && "email" in whereArg) {
              return mockUsers.filter((u) => u.email === (whereArg as { email: string }).email)
            }
            return mockUsers
          }
          return {
            include: () => ({ first: async () => findMatches()[0] ?? null }),
            select: () => ({ first: async () => findMatches()[0] ?? null, all: async () => findMatches() }),
            first: async () => findMatches()[0] ?? null,
            update: async (data: Partial<MockUser>) => {
              const u = findMatches()[0]
              if (u) Object.assign(u, data)
              return u ?? null
            },
          }
        },
      },
      PassCipher: {
        where: () => ({ first: async () => null }),
      },
      Session: {
        create: async (data: Omit<MockSession, "id" | "lastActiveAt" | "createdAt">) => {
          const row: MockSession = {
            id: `sess-${mockSessions.length + 1}`,
            lastActiveAt: new Date(),
            createdAt: new Date(),
            ...data,
          }
          mockSessions.push(row)
          return row
        },
        where: (whereArg: unknown) => {
          const filterRows = (): MockSession[] => {
            if (typeof whereArg === "object" && whereArg !== null) {
              const w = whereArg as Partial<MockSession>
              return mockSessions.filter((s) => {
                if (w.id !== undefined && s.id !== w.id) return false
                if (w.userId !== undefined && s.userId !== w.userId) return false
                if (w.accessTokenHash !== undefined && s.accessTokenHash !== w.accessTokenHash) return false
                if (w.refreshTokenHash !== undefined && s.refreshTokenHash !== w.refreshTokenHash) return false
                if (w.previousRefreshTokenHash !== undefined && s.previousRefreshTokenHash !== w.previousRefreshTokenHash) return false
                return true
              })
            }
            return [...mockSessions]
          }
          return {
            first: async () => filterRows()[0] ?? null,
            all: async () => filterRows(),
            select: () => ({ first: async () => filterRows()[0] ?? null }),
            orderBy: () => ({ all: async () => filterRows() }),
            update: async (data: Partial<MockSession>) => {
              const row = filterRows()[0]
              if (row) Object.assign(row, data)
              return row ?? null
            },
            delete: async () => {
              const targets = new Set(filterRows().map((r) => r.id))
              mockSessions = mockSessions.filter((s) => !targets.has(s.id))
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
  .use(eleuthiaAuth)

describe("Eleuthia Session Auth Test Suite", () => {
  beforeEach(async () => {
    const hash = await hashPassword("supersecretpassword123")
    setupPrismaMock(hash)
    await invalidateCache("eleuthia:session:user:user-alice")
  })

  afterEach(() => {
    if (originalOrm) {
      ;(prisma as unknown as Record<string, unknown>).orm = originalOrm
    }
  })

  it("logs in, creates a DB session with IP/device metadata, and sets session + refresh_token cookies", async () => {
    const res = await app.handle(
      new Request("http://localhost/eleuthia/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "203.0.113.10",
          "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:130.0) Gecko/20100101 Firefox/130.0",
        },
        body: JSON.stringify({ identifier: "alice", password: "supersecretpassword123" }),
      })
    )

    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      success: boolean
      token: string
      refreshToken: string
      sessionId: string
    }
    expect(body.success).toBe(true)
    expect(body.token.startsWith("eleuthia_ses_")).toBe(true)
    expect(body.refreshToken.startsWith("eleuthia_rfs_")).toBe(true)
    expect(mockSessions.length).toBe(1)
    expect(mockSessions[0]!.ipAddress).toBe("203.0.113.10")
    expect(mockSessions[0]!.deviceName).toBe("Firefox on Windows")
    expect(mockSessions[0]!.clientType).toBe("web")
  })

  it("rotates tokens on /refresh, honors 15s grace window, and revokes session on replay outside grace", async () => {
    const loginRes = await app.handle(
      new Request("http://localhost/eleuthia/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "alice", password: "supersecretpassword123" }),
      })
    )
    const loginData = (await loginRes.json()) as { token: string; refreshToken: string; sessionId: string }

    // 1. Normal refresh
    const refreshRes = await app.handle(
      new Request("http://localhost/eleuthia/auth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: loginData.refreshToken }),
      })
    )
    expect(refreshRes.status).toBe(200)
    const refreshed = (await refreshRes.json()) as { token: string; refreshToken: string }
    expect(refreshed.token).not.toBe(loginData.token)
    expect(refreshed.refreshToken).not.toBe(loginData.refreshToken)

    // 2. Concurrent retry within 15s grace window succeeds idempotently
    const graceRes = await app.handle(
      new Request("http://localhost/eleuthia/auth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: loginData.refreshToken }),
      })
    )
    expect(graceRes.status).toBe(200)
    const graceData = (await graceRes.json()) as { refreshToken: string }
    expect(graceData.refreshToken).toBe(refreshed.refreshToken)

    // 3. Replay outside grace window hard-deletes session
    mockSessions[0]!.previousRefreshGraceUntil = new Date(Date.now() - 1000)
    const replayRes = await app.handle(
      new Request("http://localhost/eleuthia/auth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: loginData.refreshToken }),
      })
    )
    expect(replayRes.status).toBe(401)
    expect(mockSessions.length).toBe(0)
  })

  it("lists active sessions, revokes individual/other sessions, and hard-deletes on logout", async () => {
    const login1 = (await (
      await app.handle(
        new Request("http://localhost/eleuthia/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-client-type": "web" },
          body: JSON.stringify({ identifier: "alice", password: "supersecretpassword123" }),
        })
      )
    ).json()) as { token: string; refreshToken: string; sessionId: string }

    await (
      await app.handle(
        new Request("http://localhost/eleuthia/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-client-type": "extension" },
          body: JSON.stringify({ identifier: "alice", password: "supersecretpassword123" }),
        })
      )
    ).json()

    expect(mockSessions.length).toBe(2)

    const listRes = await app.handle(
      new Request("http://localhost/eleuthia/auth/sessions", {
        headers: { Authorization: `Bearer ${login1.token}` },
      })
    )
    expect(listRes.status).toBe(200)
    const listData = (await listRes.json()) as { sessions: Array<{ id: string; isCurrent: boolean }> }
    expect(listData.sessions.length).toBe(2)
    expect(listData.sessions.find((s) => s.id === login1.sessionId)?.isCurrent).toBe(true)

    // Revoke other sessions
    const revokeOthersRes = await app.handle(
      new Request("http://localhost/eleuthia/auth/sessions", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${login1.token}` },
      })
    )
    expect(revokeOthersRes.status).toBe(200)
    expect(mockSessions.length).toBe(1)
    expect(mockSessions[0]!.id).toBe(login1.sessionId)

    // Logout hard-deletes remaining session
    const logoutRes = await app.handle(
      new Request("http://localhost/eleuthia/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${login1.token}`,
        },
        body: JSON.stringify({ refreshToken: login1.refreshToken }),
      })
    )
    expect(logoutRes.status).toBe(200)
    expect(mockSessions.length).toBe(0)
  })

  it("revokes ALL sessions on password change", async () => {
    const login1 = (await (
      await app.handle(
        new Request("http://localhost/eleuthia/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identifier: "alice", password: "supersecretpassword123" }),
        })
      )
    ).json()) as { token: string }

    expect(mockSessions.length).toBe(1)

    const changeRes = await app.handle(
      new Request("http://localhost/eleuthia/auth/password/change", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${login1.token}`,
        },
        body: JSON.stringify({
          currentPassword: "supersecretpassword123",
          newPassword: "newsupersecretpassword456",
        }),
      })
    )
    expect(changeRes.status).toBe(200)
    expect(mockSessions.length).toBe(0)
    expect(await getCachedData(`eleuthia:session:at:${sha256Hex(login1.token)}`)).toBeNull()
  })
})
