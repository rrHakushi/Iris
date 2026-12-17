"use client"

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react"
import { elysia } from "@/lib/elysia"
import { clearSessionSecretKey } from "@/lib/encryption-vault"

export interface SessionUser {
  id: string
  name?: string | null
  username?: string | null
  email?: string | null
  image?: string | null
  avatarUrl?: string | null
  permissions?: number[]
}

export interface Session {
  user: SessionUser
  expires?: string
}

export type SessionStatus = "loading" | "authenticated" | "unauthenticated"

export interface SessionContextValue {
  session: Session | null
  rawUser: Record<string, any> | null
  status: SessionStatus
  update: () => Promise<Session | null>
}

const SessionContext = createContext<SessionContextValue>({
  session: null,
  rawUser: null,
  status: "loading",
  update: async () => null,
})

export interface SessionProviderProps {
  children: React.ReactNode
  session?: Session | null
  refetchOnWindowFocus?: boolean
  refetchInterval?: number
  [key: string]: any
}

let cachedSessionResult: {
  session: Session | null
  rawUser: Record<string, any> | null
} | null = null
let cachedSessionTimestamp = 0
let inFlightSessionRequest: Promise<{
  session: Session | null
  rawUser: Record<string, any> | null
}> | null = null
const SESSION_CACHE_TTL_MS = 10_000

function mapUserToSession(u: any): Session {
  return {
    user: {
      id: u.id,
      name: u.displayName ?? u.customization?.displayName ?? u.username,
      username: u.username,
      email: u.email ?? null,
      image: u.avatarUrl ?? u.customization?.avatarUrl ?? null,
      avatarUrl: u.avatarUrl ?? u.customization?.avatarUrl ?? null,
      permissions: u.permissions ?? [],
    },
  }
}

async function fetchSessionShared(force = false): Promise<{
  session: Session | null
  rawUser: Record<string, any> | null
}> {
  if (!force && cachedSessionResult && Date.now() - cachedSessionTimestamp < SESSION_CACHE_TTL_MS) {
    return cachedSessionResult
  }

  if (!force && inFlightSessionRequest) {
    return inFlightSessionRequest
  }

  const request = (async () => {
    try {
      const { data, error } = await elysia.eleuthia.users.me.get({
        fetch: { credentials: "include" },
      })

      if (error || !data || !data.success || !data.user) {
        const empty = { session: null, rawUser: null }
        cachedSessionResult = empty
        cachedSessionTimestamp = Date.now()
        return empty
      }

      const u = data.user as any
      const result = { session: mapUserToSession(u), rawUser: u }
      cachedSessionResult = result
      cachedSessionTimestamp = Date.now()
      return result
    } catch {
      return { session: null, rawUser: null }
    } finally {
      if (inFlightSessionRequest === request) {
        inFlightSessionRequest = null
      }
    }
  })()

  inFlightSessionRequest = request
  return request
}

/**
 * Drop-in session provider backed directly by Elysia session cookie and Eden Treaty.
 */
export function SessionProvider({ children, session: initialSession = null, refetchOnWindowFocus = false, refetchInterval = 0 }: SessionProviderProps) {
  const [session, setSession] = useState<Session | null>(() => initialSession ?? cachedSessionResult?.session ?? null)
  const [rawUser, setRawUser] = useState<Record<string, any> | null>(() => cachedSessionResult?.rawUser ?? null)
  const [status, setStatus] = useState<SessionStatus>(() => (initialSession || cachedSessionResult?.session ? "authenticated" : "loading"))

  const fetchSession = useCallback(async (force = false): Promise<Session | null> => {
    const result = await fetchSessionShared(force)
    setRawUser(result.rawUser)
    setSession(result.session)
    setStatus(result.session ? "authenticated" : "unauthenticated")
    return result.session
  }, [])

  useEffect(() => {
    fetchSession(false)

    const onSessionUpdate = () => {
      cachedSessionResult = null
      fetchSession(true)
    }
    const onSessionExpired = () => {
      cachedSessionResult = { session: null, rawUser: null }
      cachedSessionTimestamp = Date.now()
      setRawUser(null)
      setSession(null)
      setStatus("unauthenticated")
    }
    window.addEventListener("iris-session-updated", onSessionUpdate)
    window.addEventListener("iris-session-expired", onSessionExpired)

    if (refetchOnWindowFocus) {
      window.addEventListener("focus", onSessionUpdate)
    }

    let intervalId: any = null
    if (refetchInterval && refetchInterval > 0) {
      intervalId = setInterval(() => fetchSession(true), refetchInterval * 1000)
    }

    return () => {
      window.removeEventListener("iris-session-updated", onSessionUpdate)
      window.removeEventListener("iris-session-expired", onSessionExpired)
      if (refetchOnWindowFocus) {
        window.removeEventListener("focus", onSessionUpdate)
      }
      if (intervalId) {
        clearInterval(intervalId)
      }
    }
  }, [fetchSession, refetchOnWindowFocus, refetchInterval])

  const updateSession = useCallback(() => fetchSession(true), [fetchSession])

  const value = useMemo(
    () => ({
      session,
      rawUser,
      status,
      update: updateSession,
    }),
    [session, rawUser, status, updateSession]
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

/**
 * Client hook accessing current session state.
 */
export function useSession() {
  const { session, rawUser, status, update } = useContext(SessionContext)
  return {
    data: session,
    rawUser,
    status,
    update,
  }
}

/**
 * Asynchronously fetch current active session.
 */
export async function getSession(): Promise<Session | null> {
  const { session } = await fetchSessionShared(false)
  return session
}

/**
 * Client sign in handler.
 */
export async function signIn(provider?: string, options?: any) {
  if (!provider || provider === "credentials") {
    if (!options?.identifier && !options?.mfaTicket && !options?.isPasskeyOnly && options?.mfaType !== "passkey" && !options?.isLoginCode) {
      window.location.href = "/eleuthia/auth/login"
      return { ok: true, error: null }
    }

    // Credentials login
    if (options?.identifier) {
      try {
        const { data, error } = await elysia.eleuthia.auth.login.post(
          {
            identifier: options.identifier,
            password: options.password,
          },
          { fetch: { credentials: "include" } }
        )

        if (error || !data) {
          return {
            ok: false,
            error: (error?.value as any)?.message || "Invalid credentials",
          }
        }

        if ((data as any).mfaRequired || (data as any).error === "MFA_REQUIRED") {
          return {
            ok: false,
            mfaRequired: true,
            mfaTicket: (data as any).mfaTicket,
            allowedMfaTypes: (data as any).allowedMfaTypes,
            error: JSON.stringify(data),
          }
        }

        if (data.success && !(data as any).mfaRequired) {
          window.dispatchEvent(new Event("iris-session-updated"))
          return { ok: true, error: null }
        }

        return { ok: false, error: "Invalid credentials" }
      } catch (err: any) {
        return { ok: false, error: err.message || "Login failed" }
      }
    }

    // Quick Connect login code
    if (options?.isLoginCode) {
      window.dispatchEvent(new Event("iris-session-updated"))
      return { ok: true, error: null }
    }

    // Passkey authentication (passwordless or MFA)
    if (options?.isPasskeyOnly || options?.mfaType === "passkey") {
      try {
        const parsedResponse = typeof options.passkeyResponse === "string" ? JSON.parse(options.passkeyResponse) : options.passkeyResponse

        const res = await elysia.eleuthia.auth.twofactor.passkeys.login.verify.post(
          {
            passkeyResponse: parsedResponse,
          },
          { fetch: { credentials: "include" } }
        )

        if (res.error || !res.data?.success) {
          return {
            ok: false,
            error: (res.error?.value as any)?.message || "Passkey verification failed",
          }
        }

        window.dispatchEvent(new Event("iris-session-updated"))
        return { ok: true, error: null }
      } catch (err: any) {
        return {
          ok: false,
          error: err.message || "Passkey verification failed",
        }
      }
    }

    // MFA challenge verify
    if (options?.mfaTicket) {
      try {
        const mfaType = options.mfaType || "totp"
        let res: any

        if (mfaType === "backup" || mfaType === "backupcodes") {
          res = await elysia.eleuthia.auth.twofactor.backupcodes.verify.post({ code: options.mfaCode, mfaTicket: options.mfaTicket }, { fetch: { credentials: "include" } })
        } else if (mfaType === "email") {
          res = await elysia.eleuthia.auth.twofactor.email.verify.post({ code: options.mfaCode, mfaTicket: options.mfaTicket }, { fetch: { credentials: "include" } })
        } else {
          res = await elysia.eleuthia.auth.twofactor.totp.verify.post({ code: options.mfaCode, mfaTicket: options.mfaTicket }, { fetch: { credentials: "include" } })
        }

        if (res.error || !res.data?.success) {
          return {
            ok: false,
            error: (res.error?.value as any)?.message || "Invalid MFA code",
          }
        }

        window.dispatchEvent(new Event("iris-session-updated"))
        return { ok: true, error: null }
      } catch (err: any) {
        return { ok: false, error: err.message || "MFA verification failed" }
      }
    }
  }

  window.location.href = "/eleuthia/auth/login"
  return { ok: true, error: null }
}

/**
 * Client sign out handler.
 */
export async function signOut(options?: { callbackUrl?: string; redirect?: boolean }) {
  try {
    await elysia.eleuthia.auth.logout.post({}, { fetch: { credentials: "include" } })
  } catch (err) {
    console.error("Logout error:", err)
  }

  await clearSessionSecretKey()
  cachedSessionResult = { session: null, rawUser: null }
  cachedSessionTimestamp = Date.now()
  window.dispatchEvent(new Event("iris-session-updated"))
  const redirectUrl = options?.callbackUrl || "/eleuthia/auth/login"
  if (options?.redirect !== false) {
    window.location.href = redirectUrl
  }
  return { url: redirectUrl }
}
