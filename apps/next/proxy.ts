import { NextResponse, type NextRequest } from "next/server"
import { getDomainConfig } from "@/lib/domain"

function getElysiaInternalUrl(): string {
  const url = typeof Bun !== "undefined" ? Bun.env.ELYSIA_URL : process.env.ELYSIA_URL
  return (url || "http://localhost:4000").replace(/\/+$/, "")
}

function extractSetCookieHeaders(headers: Headers): string[] {
  const withGetSetCookie = headers as Headers & { getSetCookie?: () => string[] }
  if (typeof withGetSetCookie.getSetCookie === "function") {
    return withGetSetCookie.getSetCookie()
  }
  const single = headers.get("set-cookie")
  return single ? [single] : []
}

function parseSessionCookieValue(setCookieHeaders: string[]): string | null {
  for (const header of setCookieHeaders) {
    const match = header.match(/^session=([^;]+)/)
    if (match?.[1]) {
      return match[1]
    }
  }
  return null
}

function upsertCookieInHeader(cookieHeader: string | null, name: string, value: string): string {
  const parts = (cookieHeader ?? "")
    .split(";")
    .map((p) => p.trim())
    .filter((p) => p.length > 0 && !p.startsWith(`${name}=`))
  parts.push(`${name}=${value}`)
  return parts.join("; ")
}

type RefreshProxyResult =
  | { status: "ok"; setCookies: string[]; newSessionVal: string | null }
  | { status: "unauthorized" }
  | { status: "error" }

const inFlightProxyRefreshes = new Map<string, Promise<RefreshProxyResult>>()

async function performProxyRefresh(refreshCookie: string, request: NextRequest): Promise<RefreshProxyResult> {
  const existing = inFlightProxyRefreshes.get(refreshCookie)
  if (existing) {
    return existing
  }

  const promise = (async (): Promise<RefreshProxyResult> => {
    try {
      const refreshHeaders: Record<string, string> = {
        "Content-Type": "application/json",
        Cookie: `refresh_token=${refreshCookie}`,
      }
      const ua = request.headers.get("user-agent")
      if (ua) refreshHeaders["user-agent"] = ua
      const xff = request.headers.get("x-forwarded-for")
      if (xff) refreshHeaders["x-forwarded-for"] = xff

      const refreshRes = await fetch(`${getElysiaInternalUrl()}/eleuthia/auth/refresh`, {
        method: "POST",
        headers: refreshHeaders,
        body: "{}",
        cache: "no-store",
      })

      if (refreshRes.ok) {
        const setCookies = extractSetCookieHeaders(refreshRes.headers)
        const newSessionVal = parseSessionCookieValue(setCookies)
        return { status: "ok", setCookies, newSessionVal }
      }

      if (refreshRes.status === 401) {
        return { status: "unauthorized" }
      }

      return { status: "error" }
    } catch {
      return { status: "error" }
    } finally {
      setTimeout(() => {
        if (inFlightProxyRefreshes.get(refreshCookie) === promise) {
          inFlightProxyRefreshes.delete(refreshCookie)
        }
      }, 5_000)
    }
  })()

  inFlightProxyRefreshes.set(refreshCookie, promise)
  return promise
}

export default async function proxy(request: NextRequest) {
  const sessionCookie = request.cookies.get("session")?.value
  const refreshCookie = request.cookies.get("refresh_token")?.value

  // Transparently refresh expired/missing access cookie when a refresh_token cookie exists
  if (!sessionCookie && refreshCookie) {
    const result = await performProxyRefresh(refreshCookie, request)

    if (result.status === "ok") {
      const forwardedHeaders = new Headers(request.headers)
      if (result.newSessionVal) {
        forwardedHeaders.set("cookie", upsertCookieInHeader(request.headers.get("cookie"), "session", result.newSessionVal))
      }

      const response = NextResponse.next({
        request: {
          headers: forwardedHeaders,
        },
      })

      for (const sc of result.setCookies) {
        response.headers.append("set-cookie", sc)
      }
      return response
    }

    if (result.status === "unauthorized") {
      const response = NextResponse.next()
      const { cookieDomain, isSecure } = getDomainConfig()
      const domainOpt = cookieDomain ? { domain: cookieDomain } : {}
      response.cookies.set("session", "", { path: "/", httpOnly: true, secure: isSecure, sameSite: "lax", maxAge: 0, ...domainOpt })
      response.cookies.set("refresh_token", "", { path: "/", httpOnly: true, secure: isSecure, sameSite: "lax", maxAge: 0, ...domainOpt })
      return response
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|images/|icons/|banners/|public/|elysia/|\\.well-known/|site\\.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|woff2?)$).*)"],
}
