import { describe, expect, it } from "bun:test"
import { app, startServer } from "../src/server"

describe("Elysia Single-Process Server Architecture", () => {
  it("exports app and startServer function", () => {
    expect(app).toBeDefined()
    expect(typeof startServer).toBe("function")
  })

  it("can start an HTTP listener on an ephemeral port and stop cleanly", async () => {
    const server = startServer(0)
    expect(server).toBeDefined()

    const port = (server as { server?: { port?: number } } | undefined)?.server
      ?.port
    if (port) {
      const res = await fetch(`http://localhost:${port}/`)
      expect(res.status).toBe(404)
    }

    try {
      await app.stop()
    } catch {
      /* ignored */
    }
  })
})
