import { describe, expect, it, beforeEach, afterEach } from "bun:test"
import { Elysia } from "elysia"
import { session } from "../../src/core/plugins/session"
import { signUserJwt } from "../../src/core/utils/auth-crypto"
import { isHttpError } from "../../src/core/errors/http-errors"
import { prisma } from "@NamelessLiberty/db"

Bun.env.JWT_SECRET = "iris-default-secret-key-32-chars!!"
Bun.env.NEXT_PUBLIC_URL = "http://localhost:3000"

interface MockUser {
  id: string
  username: string
  email: string | null
  permissions: number[]
  passwordChangedAt: Date | null
}

let mockUsers: MockUser[] = []
let originalOrm: typeof prisma.orm | null = null

function setupPrismaMock() {
  if (!originalOrm) {
    originalOrm = (prisma as unknown as Record<string, Record<string, (...args: never[]) => Promise<object | null | number> | object | void>>).orm
  }
  mockUsers = [
    {
      id: "00000000-0000-0000-0000-000000000001",
      username: "alice",
      email: "alice@example.com",
      permissions: [1, 2],
      passwordChangedAt: null,
    },
    {
      id: "00000000-0000-0000-0000-000000000002",
      username: "bob",
      email: "bob@example.com",
      permissions: [],
      passwordChangedAt: new Date(Date.now() + 10000), // Password changed in future relative to old token
    },
  ]

  ;(prisma as unknown as Record<string, unknown>).orm = {
    public: {
      User: {
        select: (..._fields: string[]) => ({
          first: async (where) => {
            return mockUsers.find((u) => u.id === where?.id) ?? null
          },
        }),
        where: (where) => ({
          first: async () => {
            return mockUsers.find((u) => u.id === where?.id) ?? null
          },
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
  .get("/test/optional", ({ session: userSession }) => {
    return {
      isAuthenticated: userSession.isAuthenticated,
      user: userSession.getUser(),
    }
  })
  .get("/test/required", ({ session: userSession }) => {
    const user = userSession.requireUser()
    return {
      id: user.id,
      username: user.username,
      permissions: user.permissions,
    }
  })
  .get("/test/skipped", { skipSession: true }, ({ session: userSession }) => {
    return {
      isAuthenticated: userSession.isAuthenticated,
      user: userSession.getUser(),
    }
  })

describe("Session Plugin Test Suite", () => {
  const SECRET = "test-iris-secret-key-at-least-32-chars!"
  const ALICE_ID = "00000000-0000-0000-0000-000000000001"

  beforeEach(() => {
    Bun.env.JWT_SECRET = SECRET
    setupPrismaMock()
  })

  afterEach(() => {
    if (originalOrm) {
      ;(prisma as unknown as Record<string, Record<string, (...args: never[]) => Promise<object | null | number> | object | void>>).orm = originalOrm
    }
  })

  it("handles unauthenticated requests gracefully", async () => {
    const resOpt = await app.handle(new Request("http://localhost/test/optional"))
    expect(resOpt.status).toBe(200)
    const dataOpt = await resOpt.json()
    expect(dataOpt.isAuthenticated).toBe(false)
    expect(dataOpt.user).toBeNull()

    const resReq = await app.handle(new Request("http://localhost/test/required"))
    expect(resReq.status).toBe(401)
  })

  it("authenticates user via Authorization header Bearer token", async () => {
    const token = await signUserJwt({
      id: ALICE_ID,
      username: "alice",
      email: "alice@example.com",
    })

    const res = await app.handle(
      new Request("http://localhost/test/required", {
        headers: { Authorization: `Bearer ${token}` },
      })
    )
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.id).toBe(ALICE_ID)
    expect(data.username).toBe("alice")
    expect(data.permissions).toEqual([1, 2])
  })

  it("authenticates user via session cookie headers", async () => {
    const token = await signUserJwt({
      id: ALICE_ID,
      username: "alice",
      email: "alice@example.com",
    })

    const res = await app.handle(
      new Request("http://localhost/test/required", {
        headers: { Cookie: `session=${token}` },
      })
    )
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.id).toBe(ALICE_ID)
  })

  it("invalidates tokens issued before passwordChangedAt", async () => {
    // Bob's passwordChangedAt is set in the future relative to token iat
    const token = await signUserJwt({
      id: "00000000-0000-0000-0000-000000000002",
      username: "bob",
      email: "bob@example.com",
    })

    const res = await app.handle(
      new Request("http://localhost/test/required", {
        headers: { Authorization: `Bearer ${token}` },
      })
    )
    expect(res.status).toBe(401)
  })

  it("rejects tokens when user does not exist in database", async () => {
    const token = await signUserJwt({
      id: "00000000-0000-0000-0000-999999999999",
      username: "ghost",
      email: "ghost@example.com",
    })

    const res = await app.handle(
      new Request("http://localhost/test/required", {
        headers: { Authorization: `Bearer ${token}` },
      })
    )
    expect(res.status).toBe(401)
  })

  it("skips session extraction on routes with skipSession: true", async () => {
    const token = await signUserJwt({
      id: ALICE_ID,
      username: "alice",
      email: "alice@example.com",
    })

    const res = await app.handle(
      new Request("http://localhost/test/skipped", {
        headers: { Authorization: `Bearer ${token}` },
      })
    )
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.isAuthenticated).toBe(false)
    expect(data.user).toBeNull()
  })

  it("does not leak session derivation to sibling or parent apps without .use(session())", async () => {
    const scopedController = new Elysia().use(session()).get("/scoped", ({ session: s }) => ({
      hasSession: Boolean(s),
    }))
    const publicController = new Elysia().get("/public", (ctx) => ({
      hasSession: "session" in ctx,
    }))
    const root = new Elysia().use(scopedController).use(publicController)

    const scopedRes = await root.handle(new Request("http://localhost/scoped"))
    expect(await scopedRes.json()).toEqual({ hasSession: true })

    const publicRes = await root.handle(new Request("http://localhost/public"))
    expect(await publicRes.json()).toEqual({ hasSession: false })
  })
})
