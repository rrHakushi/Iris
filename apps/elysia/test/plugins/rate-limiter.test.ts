import { describe, expect, it } from "bun:test"
import { Elysia } from "elysia"
import { rateLimit, memoryStore, firstOf, header, ip } from "elysia-nazli"

describe("Rate Limiter Plugin Test Suite (elysia-nazli)", () => {
  it("enforces limit, sets standard headers, and returns 429 when exhausted", async () => {
    const app = new Elysia()
      .use(
        rateLimit({
          algorithm: "gcra",
          limit: 3,
          window: "1m",
          store: memoryStore({ maxEntries: 1000 }),
          trustProxy: true,
          key: firstOf(header("x-api-key"), ip({ trustProxy: true })),
        })
      )
      .get("/limited", () => ({ ok: true }))

    const res1 = await app.handle(
      new Request("http://localhost:4000/limited", {
        headers: { "cf-connecting-ip": "9.9.9.1" },
      })
    )
    expect(res1.status).toBe(200)
    expect(res1.headers.get("ratelimit-limit")).toBe("3")
    expect(res1.headers.get("ratelimit-remaining")).toBe("2")

    const res2 = await app.handle(
      new Request("http://localhost:4000/limited", {
        headers: { "cf-connecting-ip": "9.9.9.1" },
      })
    )
    expect(res2.status).toBe(200)
    expect(res2.headers.get("ratelimit-remaining")).toBe("1")

    const res3 = await app.handle(
      new Request("http://localhost:4000/limited", {
        headers: { "cf-connecting-ip": "9.9.9.1" },
      })
    )
    expect(res3.status).toBe(200)
    expect(res3.headers.get("ratelimit-remaining")).toBe("0")

    const res4 = await app.handle(
      new Request("http://localhost:4000/limited", {
        headers: { "cf-connecting-ip": "9.9.9.1" },
      })
    )
    expect(res4.status).toBe(429)
    expect(res4.headers.get("ratelimit-remaining")).toBe("0")
    expect(res4.headers.get("retry-after")).toBeDefined()
    const json = (await res4.json()) as { error?: string; message?: string }
    expect(json.error).toBe("Too Many Requests")
  })

  it("supports skip condition", async () => {
    const app = new Elysia()
      .use(
        rateLimit({
          limit: 1,
          window: "1m",
          store: memoryStore({ maxEntries: 1000 }),
          skip: (ctx) =>
            ctx.request?.headers.get("x-internal-admin") === "true",
        })
      )
      .get("/admin", () => ({ ok: true }))

    for (let i = 0; i < 5; i++) {
      const res = await app.handle(
        new Request("http://localhost:4000/admin", {
          headers: {
            "cf-connecting-ip": "8.8.8.8",
            "x-internal-admin": "true",
          },
        })
      )
      expect(res.status).toBe(200)
    }
  })

  it("isolates keys by x-api-key header when provided", async () => {
    const app = new Elysia()
      .use(
        rateLimit({
          limit: 2,
          window: "1m",
          store: memoryStore({ maxEntries: 1000 }),
          hashKeys: true,
          trustProxy: true,
          key: firstOf(header("x-api-key"), ip({ trustProxy: true })),
        })
      )
      .get("/api/test", () => ({ ok: true }))

    const r1 = await app.handle(
      new Request("http://localhost:4000/api/test", {
        headers: { "cf-connecting-ip": "1.1.1.1", "x-api-key": "key-a" },
      })
    )
    expect(r1.status).toBe(200)
    expect(r1.headers.get("ratelimit-remaining")).toBe("1")

    const r2 = await app.handle(
      new Request("http://localhost:4000/api/test", {
        headers: { "cf-connecting-ip": "1.1.1.1", "x-api-key": "key-b" },
      })
    )
    expect(r2.status).toBe(200)
    expect(r2.headers.get("ratelimit-remaining")).toBe("1")
  })
})
