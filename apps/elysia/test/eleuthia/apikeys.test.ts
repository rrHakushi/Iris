import { describe, expect, it, beforeEach, afterEach } from "bun:test"
import { Elysia } from "elysia"
import { eleuthiaApiKeys } from "../../src/apps/eleuthia/apikeys/apikeys.ctrl"
import { isHttpError } from "../../src/core/errors/http-errors"
import { sha256Hex } from "../../src/core/utils/auth-crypto"
import { createTestSessionToken } from "../_helpers/mock-auth"
import { prisma } from "@NamelessLiberty/db"

interface MockUser {
  id: string
  username: string
  email: string | null
  permissions: number[]
}

interface MockApiKey {
  id: string
  userId: string
  name: string
  prefix: string
  hash: string
  createdAt: Date
  updatedAt: Date
  lastUsedAt: Date | null
}

let mockUsers: MockUser[] = []
let mockApiKeys: MockApiKey[] = []
let originalOrm: typeof prisma.orm | null = null

function setupPrismaMock() {
  if (!originalOrm) {
    originalOrm = (prisma as unknown as Record<string, typeof prisma.orm>).orm
  }

  mockUsers = [
    {
      id: "user-alice-123",
      username: "alice",
      email: "alice@example.com",
      permissions: [1],
    },
  ]
  mockApiKeys = []

  ;(prisma as unknown as Record<string, unknown>).orm = {
    public: {
      User: {
        select: () => ({
          first: async (where: { id?: string }) => mockUsers.find((u) => u.id === where?.id) ?? null,
        }),
      },
      ApiKey: {
        count: async () => mockApiKeys.length,
        create: async (data: { userId: string; name: string; prefix: string; hash: string }) => {
          const row: MockApiKey = {
            id: `key-${mockApiKeys.length + 1}`,
            createdAt: new Date(),
            updatedAt: new Date(),
            lastUsedAt: null,
            ...data,
          }
          mockApiKeys.push(row)
          return row
        },
        where: (whereArg: { id?: string; userId?: string; hash?: string }) => {
          const filter = () =>
            mockApiKeys.filter((k) => {
              if (whereArg.id !== undefined && k.id !== whereArg.id) return false
              if (whereArg.userId !== undefined && k.userId !== whereArg.userId) return false
              if (whereArg.hash !== undefined && k.hash !== whereArg.hash) return false
              return true
            })
          return {
            aggregate: async () => ({ count: filter().length }),
            count: async () => filter().length,
            first: async () => filter()[0] ?? null,
            select: () => ({ first: async () => filter()[0] ?? null }),
            orderBy: () => ({
              offset: () => ({
                limit: () => ({
                  all: async () => filter(),
                }),
              }),
            }),
            update: async (data: Partial<MockApiKey>) => {
              const row = filter()[0]
              if (row) {
                Object.assign(row, data, { updatedAt: new Date() })
              }
              return row ?? null
            },
            delete: async () => {
              const targets = new Set(filter().map((k) => k.id))
              mockApiKeys = mockApiKeys.filter((k) => !targets.has(k.id))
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
  .use(eleuthiaApiKeys)

describe("Eleuthia Opaque API Keys Test Suite", () => {
  beforeEach(() => {
    setupPrismaMock()
  })

  afterEach(() => {
    if (originalOrm) {
      ;(prisma as unknown as Record<string, unknown>).orm = originalOrm
    }
  })

  it("creates, lists, renames, regenerates, and deletes infinite opaque eleuthia_key_ API keys", async () => {
    const token = await createTestSessionToken(mockUsers[0]!)

    // Create
    const createRes = await app.handle(
      new Request("http://localhost/eleuthia/auth/apikeys", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: "Jellyfin Plugin" }),
      })
    )
    expect(createRes.status).toBe(200)
    const created = (await createRes.json()) as {
      success: boolean
      rawKey: string
      apiKey: { id: string; name: string; prefix: string }
    }
    expect(created.rawKey.startsWith("eleuthia_key_")).toBe(true)
    expect(mockApiKeys[0]!.hash).toBe(sha256Hex(created.rawKey))

    // List
    const listRes = await app.handle(
      new Request("http://localhost/eleuthia/auth/apikeys", {
        headers: { Authorization: `Bearer ${token}` },
      })
    )
    expect(listRes.status).toBe(200)
    const listed = (await listRes.json()) as { total: number; apiKeys: Array<{ id: string }> }
    expect(listed.total).toBe(1)

    // Rename
    const renameRes = await app.handle(
      new Request(`http://localhost/eleuthia/auth/apikeys/${created.apiKey.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: "Jellyfin Prod" }),
      })
    )
    expect(renameRes.status).toBe(200)
    const renamed = (await renameRes.json()) as { apiKey: { name: string } }
    expect(renamed.apiKey.name).toBe("Jellyfin Prod")

    // Regenerate
    const regenRes = await app.handle(
      new Request(`http://localhost/eleuthia/auth/apikeys/${created.apiKey.id}/regenerate`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      })
    )
    expect(regenRes.status).toBe(200)
    const regenerated = (await regenRes.json()) as { rawKey: string }
    expect(regenerated.rawKey.startsWith("eleuthia_key_")).toBe(true)
    expect(regenerated.rawKey).not.toBe(created.rawKey)
    expect(mockApiKeys[0]!.hash).toBe(sha256Hex(regenerated.rawKey))

    // Delete
    const delRes = await app.handle(
      new Request(`http://localhost/eleuthia/auth/apikeys/${created.apiKey.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })
    )
    expect(delRes.status).toBe(200)
    expect(mockApiKeys.length).toBe(0)
  })
})
