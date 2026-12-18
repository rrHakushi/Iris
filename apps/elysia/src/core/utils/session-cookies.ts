import { ELEUTHIA_SESSION } from "../../apps/eleuthia/constants"
import { getDomainConfig } from "./domain"

export interface CookieHandle {
  value?: unknown
  set?: (opts: Record<string, unknown>) => void
  remove?: () => void
}

export interface SessionCookieBag {
  session?: CookieHandle
  refresh_token?: CookieHandle
}

export const SESSION_COOKIE_NAME = "session"
export const REFRESH_COOKIE_NAME = "refresh_token"

/**
 * Sets both `session` (15m access token) and `refresh_token` (400d browser-max, re-stamped on refresh)
 * HttpOnly cookies using canonical domain and security flags.
 */
export function setSessionCookies(cookieBag: SessionCookieBag | undefined, tokens: { accessToken: string; refreshToken: string }): void {
  if (!cookieBag) return

  const { isSecure, cookieDomain } = getDomainConfig()
  const domainOpt = cookieDomain ? { domain: cookieDomain } : {}

  cookieBag.session?.set?.({
    value: tokens.accessToken,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isSecure,
    // Expire slightly before server-side accessExpiresAt so SSR proxy refreshes before 401s
    maxAge: Math.max(60, ELEUTHIA_SESSION.ACCESS_TOKEN_TTL_SECONDS - 30),
    ...domainOpt,
  })

  cookieBag.refresh_token?.set?.({
    value: tokens.refreshToken,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isSecure,
    maxAge: ELEUTHIA_SESSION.REFRESH_COOKIE_MAX_AGE_SECONDS,
    ...domainOpt,
  })
}

/**
 * Explicitly expires both `session` and `refresh_token` cookies with matching `domain` and `path`
 * so browsers delete them reliably in both localhost and production subdomain deployments.
 */
export function clearSessionCookies(cookieBag: SessionCookieBag | undefined): void {
  if (!cookieBag) return

  const { isSecure, cookieDomain } = getDomainConfig()
  const domainOpt = cookieDomain ? { domain: cookieDomain } : {}

  for (const handle of [cookieBag.session, cookieBag.refresh_token]) {
    if (!handle) continue
    if (handle.set) {
      handle.set({
        value: "",
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isSecure,
        maxAge: 0,
        expires: new Date(0),
        ...domainOpt,
      })
    } else {
      handle.remove?.()
    }
  }
}
