import { treaty } from "@elysia/eden"
import type { App } from "@NamelessLiberty/elysia"

export function getApiUrl(): string {
  if (typeof window !== "undefined") {
    return `${window.location.origin}/elysia`
  }
  const url = typeof Bun !== "undefined" ? Bun.env.ELYSIA_URL : process.env.ELYSIA_URL
  if (!url) {
    throw new Error("Missing required environment variable: ELYSIA_URL")
  }
  return url
}

export const API_URL = typeof window !== "undefined" ? `${window.location.origin}/elysia` : (typeof Bun !== "undefined" ? Bun.env.ELYSIA_URL : process.env.ELYSIA_URL) || ""

const AUTH_NO_REFRESH_PATHS = ["/eleuthia/auth/login", "/eleuthia/auth/refresh", "/eleuthia/auth/logout", "/eleuthia/auth/twofactor/"]

const LAST_REFRESH_AT_KEY = "iris-last-auth-refresh-at"
const CROSS_TAB_REFRESH_GRACE_MS = 5_000

let inFlightRefreshPromise: Promise<boolean> | null = null

async function executeRefreshRequest(): Promise<boolean> {
  try {
    // Check if another tab already refreshed the browser cookies moments ago
    try {
      const lastRefreshAt = Number(window.localStorage.getItem(LAST_REFRESH_AT_KEY) || "0")
      if (lastRefreshAt > 0 && Date.now() - lastRefreshAt < CROSS_TAB_REFRESH_GRACE_MS) {
        return true
      }
    } catch {
      // Ignore storage access errors
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    }
    applyClientDeviceHeaders(headers)

    const res = await globalThis.fetch(`${window.location.origin}/elysia/eleuthia/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers,
      body: "{}",
    })

    if (!res.ok) {
      if (res.status === 401) {
        window.dispatchEvent(new Event("iris-session-expired"))
      }
      return false
    }

    try {
      window.localStorage.setItem(LAST_REFRESH_AT_KEY, String(Date.now()))
    } catch {
      // Ignore storage access errors
    }
    return true
  } catch {
    return false
  }
}

async function refreshBrowserSession(): Promise<boolean> {
  if (inFlightRefreshPromise) {
    return inFlightRefreshPromise
  }

  inFlightRefreshPromise = (async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.locks?.request) {
        return await navigator.locks.request("iris-auth-refresh", () => executeRefreshRequest())
      }
      return await executeRefreshRequest()
    } finally {
      inFlightRefreshPromise = null
    }
  })()

  return inFlightRefreshPromise
}

function applyClientDeviceHeaders(headers: Record<string, string>): void {
  if (typeof window === "undefined") return
  if ("__TAURI_INTERNALS__" in window) {
    headers["x-client-type"] = "tauri"
    const platform = (navigator.platform || "Desktop").trim()
    headers["x-device-name"] = `IRIS Desktop (${platform})`
  }
}

function normalizeHeaders(input?: HeadersInit): Record<string, string> {
  const out: Record<string, string> = {}
  if (!input) return out
  if (input instanceof Headers) {
    input.forEach((v, k) => {
      out[k] = v
    })
  } else if (Array.isArray(input)) {
    for (const [k, v] of input) out[k] = v
  } else {
    Object.assign(out, input)
  }
  return out
}

function shouldAttemptRefresh(input: RequestInfo | URL): boolean {
  const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url
  return !AUTH_NO_REFRESH_PATHS.some((path) => url.includes(path))
}

const browserAuthFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const headers = normalizeHeaders(init?.headers)
  applyClientDeviceHeaders(headers)

  const res = await globalThis.fetch(input, {
    ...init,
    headers,
    credentials: "include",
  })

  if (res.status === 401 && shouldAttemptRefresh(input)) {
    const refreshed = await refreshBrowserSession()
    if (refreshed) {
      return await globalThis.fetch(input, {
        ...init,
        headers,
        credentials: "include",
      })
    }
  }

  return res
}) as typeof fetch

let browserClient: ReturnType<typeof treaty<App>> | null = null

function getClient(): ReturnType<typeof treaty<App>> {
  if (typeof window !== "undefined") {
    if (!browserClient) {
      browserClient = treaty<App>(`${window.location.origin}/elysia`, {
        fetcher: browserAuthFetch,
        fetch: {
          credentials: "include",
        },
      })
    }
    return browserClient
  }

  const url = typeof Bun !== "undefined" ? Bun.env.ELYSIA_URL : process.env.ELYSIA_URL
  if (!url) {
    throw new Error("Missing required environment variable: ELYSIA_URL")
  }
  return treaty<App>(url, {
    fetch: {
      credentials: "include",
    },
  })
}

export const elysia: ReturnType<typeof treaty<App>> = new Proxy({} as ReturnType<typeof treaty<App>>, {
  get(_target, prop) {
    return (getClient() as any)[prop]
  },
})

export type ElysiaClient = ReturnType<typeof treaty<App>>
