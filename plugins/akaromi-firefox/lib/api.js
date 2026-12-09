/**
 * Akaromi — Backend API Client (Session Cookie Auth)
 */
;(function (root) {
  const IrisApi = {}

  const DEFAULT_SERVER_URL = "http://localhost:3000/elysia"

  const ext = typeof browser !== "undefined" ? browser : chrome
  const storage = typeof IrisStorage !== "undefined" ? IrisStorage : ext.storage.local

  IrisApi.onSessionInvalid = null

  function validateServerUrl(url) {
    const raw = (url || DEFAULT_SERVER_URL).trim().replace(/\/+$/, "")
    let parsed
    try {
      parsed = new URL(raw)
    } catch {
      throw new Error("Invalid server URL format")
    }

    const host = parsed.hostname.toLowerCase()
    const isLoopback = host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host === "::1"
    if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && isLoopback)) {
      throw new Error("Server URL must use HTTPS (HTTP is only allowed for localhost)")
    }

    return parsed.origin + (parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/+$/, ""))
  }

  IrisApi.getServerUrl = async function () {
    const data = await storage.get(["serverUrl"])
    return (data.serverUrl || DEFAULT_SERVER_URL).replace(/\/+$/, "")
  }

  IrisApi.getValidatedServerUrl = async function () {
    const stored = await IrisApi.getServerUrl()
    return validateServerUrl(stored)
  }

  IrisApi.setServerUrl = async function (url) {
    const cleanUrl = validateServerUrl(url)
    await storage.set({ serverUrl: cleanUrl })
    return cleanUrl
  }

  const SESSIONS_KEY = "akaromi_sessions_by_server"

  async function getInstanceSession(serverUrl) {
    const data = await storage.get([SESSIONS_KEY]).catch(() => ({}))
    const map = data?.[SESSIONS_KEY] || {}
    return map[serverUrl] || null
  }

  async function setInstanceSession(serverUrl, token, refreshToken) {
    const data = await storage.get([SESSIONS_KEY]).catch(() => ({}))
    const map = { ...(data?.[SESSIONS_KEY] || {}) }
    if (token) {
      map[serverUrl] = { token, refreshToken: refreshToken || "" }
    } else {
      delete map[serverUrl]
    }
    await storage.set({ [SESSIONS_KEY]: map }).catch(() => {})
  }

  async function clearLocalAuth() {
    const serverData = await storage.get(["serverUrl", "akaromi_theme", SESSIONS_KEY]).catch(() => ({}))
    const activeUrl = serverData?.serverUrl || DEFAULT_SERVER_URL
    const sessionsMap = { ...(serverData?.[SESSIONS_KEY] || {}) }
    delete sessionsMap[activeUrl.replace(/\/+$/, "")]

    await storage.clear().catch(() => {})
    if (ext.storage?.local) {
      await ext.storage.local.clear().catch(() => {})
    }
    if (ext.storage?.session) {
      await ext.storage.session.clear().catch(() => {})
    }
    if (typeof indexedDB !== "undefined") {
      try {
        indexedDB.deleteDatabase("akaromi_auth_keystore")
      } catch {}
    }
    const restore = {}
    if (serverData?.serverUrl) restore.serverUrl = serverData.serverUrl
    if (serverData?.akaromi_theme) restore.akaromi_theme = serverData.akaromi_theme
    if (Object.keys(sessionsMap).length > 0) restore[SESSIONS_KEY] = sessionsMap
    if (Object.keys(restore).length > 0) {
      await storage.set(restore).catch(() => {})
    }
  }

  IrisApi.clearLocalAuth = clearLocalAuth

  let inFlightRefreshPromise = null

  async function refreshExtensionSession() {
    if (inFlightRefreshPromise) return inFlightRefreshPromise

    inFlightRefreshPromise = (async () => {
      try {
        const serverUrl = await IrisApi.getValidatedServerUrl()
        const currentSession = await getInstanceSession(serverUrl)
        if (!currentSession?.refreshToken) {
          return false
        }
        const res = await fetch(`${serverUrl}/eleuthia/auth/refresh`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-client-type": "extension",
            "x-device-name": "Akaromi Firefox Extension",
          },
          body: JSON.stringify({ refreshToken: currentSession.refreshToken }),
          credentials: "omit",
        })

        if (!res.ok) {
          return false
        }
        const refreshed = await res.json().catch(() => null)
        if (!refreshed?.token) {
          return false
        }
        await setInstanceSession(serverUrl, refreshed.token, refreshed.refreshToken || currentSession.refreshToken)
        return true
      } catch {
        return false
      } finally {
        inFlightRefreshPromise = null
      }
    })()

    return inFlightRefreshPromise
  }

  async function handleInvalidSession() {
    await clearLocalAuth()
    if (typeof IrisApi.onSessionInvalid === "function") {
      try {
        await IrisApi.onSessionInvalid()
      } catch {}
    }
  }

  async function request(path, options = {}, isRetry = false) {
    const serverUrl = await IrisApi.getValidatedServerUrl()
    const instanceSession = await getInstanceSession(serverUrl)

    const headers = {
      "Content-Type": "application/json",
      "x-client-type": "extension",
      "x-device-name": "Akaromi Firefox Extension",
      ...(instanceSession?.token ? { Authorization: `Bearer ${instanceSession.token}` } : {}),
      ...(options.headers || {}),
    }

    const res = await fetch(`${serverUrl}${path}`, {
      ...options,
      headers,
      credentials: "omit",
    })

    const skipRefresh =
      options.skipSessionHooks ||
      path.includes("/eleuthia/auth/login") ||
      path.includes("/eleuthia/auth/refresh") ||
      path.includes("/eleuthia/auth/logout") ||
      path.includes("/eleuthia/auth/twofactor/")

    if (res.status === 401 && !isRetry && !skipRefresh) {
      const refreshed = await refreshExtensionSession()
      if (refreshed) {
        return request(path, options, true)
      }
      await handleInvalidSession()
      throw new Error("Session expired or invalid. Please sign in again.")
    }

    if (res.status === 401 && isRetry && !options.skipSessionHooks) {
      await handleInvalidSession()
      throw new Error("Session expired or invalid. Please sign in again.")
    }

    if (!res.ok) {
      let errMessage = `HTTP error ${res.status}`
      try {
        const body = await res.json()
        if (body?.detail) errMessage = body.detail
        else if (body?.message) errMessage = body.message
        else if (body?.error) errMessage = body.error
      } catch {}
      throw new Error(errMessage)
    }

    return res.json()
  }

  IrisApi.login = async function (identifier, password) {
    const serverUrl = await IrisApi.getValidatedServerUrl()
    const data = await request("/eleuthia/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    })

    if (data?.success && !data?.mfaRequired) {
      if (data.token) {
        await setInstanceSession(serverUrl, data.token, data.refreshToken)
      }
      try {
        const auth = await IrisApi.checkAuth()
        if (auth?.authenticated && auth?.user) {
          data.user = auth.user
          await storage.set({ user: auth.user })
        }
      } catch {}
    }

    return data
  }

  IrisApi.verifyMfa = async function (mfaTicket, code, mfaType = "email") {
    const serverUrl = await IrisApi.getValidatedServerUrl()
    let endpoint = "/eleuthia/auth/twofactor/email/verify"
    if (mfaType === "totp") {
      endpoint = "/eleuthia/auth/twofactor/totp/verify"
    } else if (mfaType === "backup_code" || mfaType === "backupcodes") {
      endpoint = "/eleuthia/auth/twofactor/backupcodes/verify"
    }
    const data = await request(endpoint, {
      method: "POST",
      body: JSON.stringify({
        mfaTicket,
        code: String(code).trim(),
      }),
    })

    if (data?.success) {
      if (data.token) {
        await setInstanceSession(serverUrl, data.token, data.refreshToken)
      }
      try {
        const auth = await IrisApi.checkAuth()
        if (auth?.authenticated && auth?.user) {
          data.user = auth.user
          await storage.set({ user: auth.user })
        }
      } catch {}
    }

    return data
  }

  IrisApi.sendMfaEmail = async function (mfaTicket) {
    return request("/eleuthia/auth/twofactor/email/send", {
      method: "POST",
      body: JSON.stringify({ mfaTicket }),
    })
  }

  IrisApi.logout = async function () {
    try {
      const serverUrl = await IrisApi.getValidatedServerUrl()
      const instanceSession = await getInstanceSession(serverUrl)
      if (instanceSession?.token || instanceSession?.refreshToken) {
        await fetch(`${serverUrl}/eleuthia/auth/logout`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-client-type": "extension",
            "x-device-name": "Akaromi Firefox Extension",
            ...(instanceSession?.token ? { Authorization: `Bearer ${instanceSession.token}` } : {}),
          },
          body: JSON.stringify({ refreshToken: instanceSession?.refreshToken || "" }),
          credentials: "omit",
        }).catch(() => {})
      }
    } catch {}

    await clearLocalAuth()
  }

  IrisApi.checkAuth = async function () {
    try {
      const serverUrl = await IrisApi.getValidatedServerUrl()
      const instanceSession = await getInstanceSession(serverUrl)
      if (!instanceSession?.token) {
        return { authenticated: false, invalid: false, error: "Not signed in" }
      }
      const sessionData = await request("/eleuthia/auth/session")
      if (!sessionData?.authenticated) {
        return { authenticated: false, invalid: true, error: "Not authenticated" }
      }

      let user = sessionData.user
      try {
        const me = await request("/eleuthia/users/me")
        if (me?.user || me?.id) {
          user = me?.user || me
        }
      } catch {}

      if (user) {
        await storage.set({ user }).catch(() => {})
      }

      return { authenticated: true, user }
    } catch (err) {
      const msg = String(err?.message || "")
      const invalid = msg.includes("Session expired") || msg.includes("401") || msg.includes("Authentication required")
      return { authenticated: false, invalid, error: msg }
    }
  }

  IrisApi.fetchEncryptionKeys = async function () {
    return request("/akaromi/encryption/keys")
  }

  IrisApi.fetchCiphers = async function (query = {}) {
    const params = new URLSearchParams()
    if (query.type) params.append("type", query.type)
    if (typeof query.favorite === "boolean") params.append("favorite", String(query.favorite))
    if (typeof query.trash === "boolean") params.append("trash", String(query.trash))
    const qStr = params.toString() ? `?${params.toString()}` : ""
    return request(`/akaromi/ciphers${qStr}`)
  }

  IrisApi.createCipher = async function (payload) {
    return request("/akaromi/ciphers", {
      method: "POST",
      body: JSON.stringify(payload),
    })
  }

  IrisApi.updateCipher = async function (id, payload) {
    return request(`/akaromi/ciphers/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    })
  }

  IrisApi.deleteCipher = async function (id, permanent = false) {
    const q = permanent ? "?permanent=true" : ""
    return request(`/akaromi/ciphers/${encodeURIComponent(id)}${q}`, {
      method: "DELETE",
    })
  }

  IrisApi.restoreCipher = async function (id) {
    return request(`/akaromi/ciphers/${encodeURIComponent(id)}/restore`, {
      method: "POST",
    })
  }

  IrisApi.emptyTrash = async function () {
    return request("/akaromi/ciphers/trash", {
      method: "DELETE",
    })
  }

  IrisApi.syncVault = async function (sinceTimestamp) {
    const query = sinceTimestamp ? `?since=${sinceTimestamp}` : ""
    return request(`/akaromi/sync${query}`)
  }

  root.IrisApi = IrisApi
})(typeof self !== "undefined" ? self : this)
