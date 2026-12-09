import { treaty } from "@elysia/eden"
import type { App } from "@NamelessLiberty/elysia"
import { browser } from "wxt/browser"

export const DEFAULT_SERVER_URL = "http://localhost:3000/elysia"
const SESSIONS_KEY = "akaromi_sessions_by_server"

export interface InstanceSession {
  token: string
  refreshToken: string
}

let onSessionInvalidCallback: (() => Promise<void> | void) | null = null
let inFlightRefresh: Promise<boolean> | null = null

export function setOnSessionInvalid(cb: (() => Promise<void> | void) | null) {
  onSessionInvalidCallback = cb
}

export function validateServerUrl(url?: string): string {
  const raw = (url || DEFAULT_SERVER_URL).trim().replace(/\/+$/, "")
  const parsed = new URL(raw)
  const host = parsed.hostname.toLowerCase()
  const isLoopback = host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host === "::1"
  if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && isLoopback)) {
    throw new Error("Server URL must use HTTPS (HTTP is only allowed for localhost)")
  }
  return parsed.origin + (parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/+$/, ""))
}

export async function getServerUrl(): Promise<string> {
  const data = await browser.storage.local.get(["serverUrl"])
  return String(data.serverUrl || DEFAULT_SERVER_URL).replace(/\/+$/, "")
}

export async function setServerUrl(url: string): Promise<string> {
  const clean = validateServerUrl(url)
  await browser.storage.local.set({ serverUrl: clean })
  return clean
}

async function getInstanceSession(serverUrl: string): Promise<InstanceSession | null> {
  const data = await browser.storage.local.get([SESSIONS_KEY])
  const map = (data[SESSIONS_KEY] as Record<string, InstanceSession> | undefined) || {}
  return map[serverUrl] || null
}

async function setInstanceSession(serverUrl: string, token: string, refreshToken: string): Promise<void> {
  const data = await browser.storage.local.get([SESSIONS_KEY])
  const map = { ...((data[SESSIONS_KEY] as Record<string, InstanceSession> | undefined) || {}) }
  if (token) {
    map[serverUrl] = { token, refreshToken: refreshToken || "" }
  } else {
    delete map[serverUrl]
  }
  await browser.storage.local.set({ [SESSIONS_KEY]: map })
}

export async function clearLocalAuth(): Promise<void> {
  const keep = await browser.storage.local.get(["serverUrl", "akaromi_theme", SESSIONS_KEY]).catch(() => ({}) as Record<string, unknown>)
  const activeUrl = String(keep.serverUrl || DEFAULT_SERVER_URL).replace(/\/+$/, "")
  const sessionsMap = { ...((keep[SESSIONS_KEY] as Record<string, InstanceSession> | undefined) || {}) }
  delete sessionsMap[activeUrl]

  await browser.storage.local.clear().catch(() => {})
  if (browser.storage.session) {
    await browser.storage.session.clear().catch(() => {})
  }

  const restore: Record<string, unknown> = {}
  if (keep.serverUrl) restore.serverUrl = keep.serverUrl
  if (keep.akaromi_theme) restore.akaromi_theme = keep.akaromi_theme
  if (Object.keys(sessionsMap).length > 0) restore[SESSIONS_KEY] = sessionsMap
  if (Object.keys(restore).length > 0) {
    await browser.storage.local.set(restore).catch(() => {})
  }
}

async function createClient() {
  const serverUrl = validateServerUrl(await getServerUrl())
  const instanceSession = await getInstanceSession(serverUrl)
  const client = treaty<App>(serverUrl, {
    fetch: {
      credentials: "omit",
    },
    headers: {
      "x-client-type": "extension",
      "x-device-name": "Akaromi Browser Extension",
      ...(instanceSession?.token ? { Authorization: `Bearer ${instanceSession.token}` } : {}),
    },
  })
  return { client, serverUrl, instanceSession }
}

async function refreshExtensionSession(): Promise<boolean> {
  if (inFlightRefresh) return inFlightRefresh
  inFlightRefresh = (async () => {
    try {
      const { client, serverUrl, instanceSession } = await createClient()
      if (!instanceSession?.refreshToken) return false

      const { data, error } = await client.eleuthia.auth.refresh.post({
        refreshToken: instanceSession.refreshToken,
      })
      if (error || !data?.token) return false
      await setInstanceSession(serverUrl, data.token, data.refreshToken || instanceSession.refreshToken)
      return true
    } catch {
      return false
    } finally {
      inFlightRefresh = null
    }
  })()
  return inFlightRefresh
}

async function handleInvalidSession(): Promise<void> {
  await clearLocalAuth()
  if (onSessionInvalidCallback) {
    try {
      await onSessionInvalidCallback()
    } catch {}
  }
}

function extractEdenError(err: { status: number; value: unknown }): string {
  const v = err.value as { detail?: string; message?: string; error?: string } | string | null
  if (typeof v === "string") return v
  if (v && typeof v === "object") return v.detail || v.message || v.error || `HTTP error ${err.status}`
  return `HTTP error ${err.status}`
}

async function withAuthRetry<T>(
  fn: (client: ReturnType<typeof treaty<App>>) => Promise<{ data: T; error: { status: number; value: unknown } | null }>,
  options: { skipRefresh?: boolean } = {},
  isRetry = false
): Promise<T> {
  const { client } = await createClient()
  const { data, error } = await fn(client)

  if (error) {
    if (error.status === 401 && !isRetry && !options.skipRefresh) {
      const refreshed = await refreshExtensionSession()
      if (refreshed) return withAuthRetry(fn, options, true)
      await handleInvalidSession()
      throw new Error("Session expired or invalid. Please sign in again.")
    }
    if (error.status === 401 && isRetry) {
      await handleInvalidSession()
      throw new Error("Session expired or invalid. Please sign in again.")
    }
    throw new Error(extractEdenError(error))
  }

  return data
}

export async function login(identifier: string, password: string) {
  const serverUrl = validateServerUrl(await getServerUrl())
  const data = await withAuthRetry(
    (c) => c.eleuthia.auth.login.post({ identifier, password }) as Promise<{ data: any; error: any }>,
    { skipRefresh: true }
  )

  if (data?.success && !data?.mfaRequired && data?.token) {
    await setInstanceSession(serverUrl, data.token, data.refreshToken || "")
    const auth = await checkAuth().catch(() => null)
    if (auth?.authenticated && auth.user) {
      data.user = auth.user
      await browser.storage.local.set({ user: auth.user })
    }
  }
  return data
}

export async function verifyMfa(mfaTicket: string, code: string, mfaType = "totp") {
  const serverUrl = validateServerUrl(await getServerUrl())
  const trimmed = code.trim()
  const data = await withAuthRetry(
    (c) => {
      if (mfaType === "totp") return c.eleuthia.auth.twofactor.totp.verify.post({ mfaTicket, code: trimmed }) as Promise<{ data: any; error: any }>
      if (mfaType === "backup_code" || mfaType === "backupcodes") {
        return c.eleuthia.auth.twofactor.backupcodes.verify.post({ mfaTicket, code: trimmed }) as Promise<{ data: any; error: any }>
      }
      return c.eleuthia.auth.twofactor.email.verify.post({ mfaTicket, code: trimmed }) as Promise<{ data: any; error: any }>
    },
    { skipRefresh: true }
  )

  if (data?.success && data?.token) {
    await setInstanceSession(serverUrl, data.token, data.refreshToken || "")
    const auth = await checkAuth().catch(() => null)
    if (auth?.authenticated && auth.user) {
      data.user = auth.user
      await browser.storage.local.set({ user: auth.user })
    }
  }
  return data
}

export async function sendMfaEmail(mfaTicket: string) {
  return withAuthRetry(
    (c) => c.eleuthia.auth.twofactor.email.send.post({ mfaTicket }) as Promise<{ data: any; error: any }>,
    { skipRefresh: true }
  )
}

export async function logout() {
  try {
    const { client, instanceSession } = await createClient()
    if (instanceSession?.token || instanceSession?.refreshToken) {
      await client.eleuthia.auth.logout.post({ refreshToken: instanceSession?.refreshToken || "" }).catch(() => {})
    }
  } catch {}
  await clearLocalAuth()
}

export async function checkAuth(): Promise<{ authenticated: boolean; invalid: boolean; user?: unknown; error?: string }> {
  try {
    const serverUrl = validateServerUrl(await getServerUrl())
    const session = await getInstanceSession(serverUrl)
    if (!session?.token) {
      return { authenticated: false, invalid: false, error: "Not signed in" }
    }
    const sessionData = (await withAuthRetry((c) => c.eleuthia.auth.session.get() as Promise<{ data: any; error: any }>)) as {
      authenticated?: boolean
      user?: unknown
    }
    if (!sessionData?.authenticated) {
      return { authenticated: false, invalid: true, error: "Not authenticated" }
    }
    let user = sessionData.user
    try {
      const me = (await withAuthRetry((c) => c.eleuthia.users.me.get() as Promise<{ data: any; error: any }>)) as {
        user?: unknown
        id?: string
      }
      if (me?.user || me?.id) user = me.user || me
    } catch {}
    if (user) await browser.storage.local.set({ user }).catch(() => {})
    return { authenticated: true, invalid: false, user }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    const invalid = msg.includes("Session expired") || msg.includes("401") || msg.includes("Authentication required")
    return { authenticated: false, invalid, error: msg }
  }
}

export const fetchEncryptionKeys = () =>
  withAuthRetry((c) => c.akaromi.encryption.keys.get() as Promise<{ data: any; error: any }>) as Promise<{
    publicKey: string
    encryptedPrivateKey: string
  }>

export const fetchCiphers = () =>
  withAuthRetry((c) => c.akaromi.ciphers.get() as Promise<{ data: any; error: any }>) as Promise<{
    ciphers?: unknown[]
    data?: { ciphers?: unknown[] }
  }>

export const createCipher = (payload: any) => withAuthRetry((c) => c.akaromi.ciphers.post(payload) as Promise<{ data: any; error: any }>)

export const updateCipher = (id: string, payload: any) =>
  withAuthRetry((c) => c.akaromi.ciphers({ id }).patch(payload) as Promise<{ data: any; error: any }>)

export const deleteCipher = (id: string, permanent = false) =>
  withAuthRetry((c) => c.akaromi.ciphers({ id }).delete(undefined, { query: permanent ? { permanent: "true" } : undefined }) as Promise<{ data: any; error: any }>)

export const restoreCipher = (id: string) =>
  withAuthRetry((c) => c.akaromi.ciphers({ id }).restore.post() as Promise<{ data: any; error: any }>)

export const emptyTrash = () => withAuthRetry((c) => c.akaromi.ciphers.trash.delete() as Promise<{ data: any; error: any }>)
