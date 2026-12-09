import { browser } from "wxt/browser"
import { matchUri } from "@NamelessLiberty/akaromi/lib/pass-matching"
import { generateTotpCode, getTotpRemainingSeconds } from "@NamelessLiberty/akaromi/lib/pass-totp"
import * as Api from "../lib/api"
import * as Crypto from "../lib/crypto"
import * as Passkey from "../lib/passkey"

export interface DecryptedCipher {
  id: string
  type: string | number
  title: string
  favorite?: boolean
  reprompt?: boolean
  data: Record<string, any>
  deletedAt?: string | null
  createdAt?: string
  updatedAt?: string
}

let inMemoryVaultKey: Uint8Array | null = null
let inMemoryCiphers: DecryptedCipher[] = []
let pinFailedAttempts = 0
let pinLockoutUntil = 0
const pendingMfaPasswords = new Map<string, { password: string; expiresAt: number }>()
const inlineSearchAuthorizedByTab = new Map<number, { origin: string; cipherIds: Set<string>; expiresAt: number }>()
const lastAutofilledCipherByTab = new Map<number, { cipherId: string; origin: string; expiresAt: number }>()
const MFA_TTL_MS = 5 * 60 * 1000
const INLINE_SEARCH_TTL_MS = 2 * 60 * 1000
const TOTP_TAB_AUTH_TTL_MS = 5 * 60 * 1000

function isLoginCipher(c: DecryptedCipher): boolean {
  if (c.deletedAt) return false
  const t = String(c.data?.itemType || (c.type === "SSH_KEY" ? "ssh" : "login")).toLowerCase()
  return t === "login"
}

function getCallerScopeKey(rawUrl: string): string {
  try {
    return new URL(rawUrl).origin
  } catch {
    return ""
  }
}

function getMatchingLoginsForUrl(url: string): DecryptedCipher[] {
  if (!inMemoryVaultKey || !url) return []
  return inMemoryCiphers.filter((c) => {
    try {
      if (!isLoginCipher(c)) return false
      const rawUris = c.data?.uris ?? c.data?.websites
      const uris = Array.isArray(rawUris) ? rawUris : []
      return uris.some((u: any) => {
        const raw = typeof u === "string" ? u : u?.uri || ""
        const matchType = (typeof u === "string" ? "BASE_DOMAIN" : String(u?.match || "BASE_DOMAIN").toUpperCase()) as Parameters<typeof matchUri>[2]
        return raw ? matchUri(raw, url, matchType) : false
      })
    } catch {
      return false
    }
  })
}

function sanitizeCipherForInline(c: DecryptedCipher, matchTier: string) {
  const addPw = Array.isArray(c.data?.additionalPasswords) ? (c.data.additionalPasswords as Array<{ id?: string; name?: string; title?: string }>) : []
  const uris = Array.isArray(c.data?.uris) ? c.data.uris : Array.isArray(c.data?.websites) ? c.data.websites : []
  return {
    id: c.id,
    title: c.title,
    _matchTier: matchTier,
    data: {
      username: c.data?.username || c.data?.email || "",
      uris,
      additionalPasswords: addPw.map((ap, idx) => ({
        id: ap?.id || String(idx),
        name: ap?.name || ap?.title || `Password ${idx + 1}`,
      })),
    },
    hasPassword: Boolean(c.data?.password),
    hasTotp: Boolean(c.data?.totp || c.data?.totpSecret || c.data?.totpUri),
    hasPasskey: Boolean(c.data?.passkey),
  }
}
const ONE_HOUR_MS = 60 * 60 * 1000
const AUTO_LOCK_ALARM = "akaromi-auto-lock"

async function saveVaultKeyToSession() {
  if (!inMemoryVaultKey || !browser.storage.session) return
  await browser.storage.session
    .set({
      vaultKeyHex: Crypto.bytesToHex(inMemoryVaultKey),
      lastActive: Date.now(),
    })
    .catch(() => {})
}

async function resetAutoLock(preserveLastActive = false) {
  const s = await browser.storage.local.get(["autoLockMinutes"]).catch(() => ({}) as { autoLockMinutes?: number })
  const minutes = typeof s.autoLockMinutes === "number" ? s.autoLockMinutes : 15
  if (!preserveLastActive && browser.storage.session && inMemoryVaultKey) {
    await browser.storage.session.set({ lastActive: Date.now() }).catch(() => {})
  }
  await browser.alarms.clear(AUTO_LOCK_ALARM).catch(() => {})
  if (minutes > 0 && inMemoryVaultKey) {
    browser.alarms.create(AUTO_LOCK_ALARM, { delayInMinutes: minutes })
  }
}

function lockVault() {
  if (inMemoryVaultKey) {
    Crypto.zeroize(inMemoryVaultKey)
    inMemoryVaultKey = null
  }
  inMemoryCiphers = []
  browser.storage.session?.remove(["vaultKeyHex", "lastActive"]).catch(() => {})
  browser.alarms.clear(AUTO_LOCK_ALARM).catch(() => {})
  browser.action?.setBadgeText?.({ text: "" }).catch(() => {})
}

async function decryptCachedVault(vaultKey: Uint8Array) {
  const s = await browser.storage.local.get(["cachedEncryptedCiphers"])
  const raw = (s.cachedEncryptedCiphers as any[]) || []
  if (raw.length === 0) {
    await syncVault({ force: true }).catch(() => {})
    return
  }
  const decrypted: DecryptedCipher[] = []
  for (const c of raw) {
    try {
      const title = Crypto.decryptVaultData(c.encryptedTitle, vaultKey)
      const data = Crypto.decryptVaultObject<Record<string, any>>(c.encryptedData, vaultKey)
      decrypted.push({
        id: c.id,
        type: c.type,
        title,
        favorite: c.favorite,
        reprompt: c.reprompt,
        data,
        deletedAt: c.deletedAt,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      })
    } catch {}
  }
  inMemoryCiphers = decrypted
}

async function syncVault(options: { force?: boolean } = {}) {
  if (!inMemoryVaultKey) return { success: false, error: "Vault is locked" }
  const s = await browser.storage.local.get(["lastSyncTimestamp"])
  const lastSync = Number(s.lastSyncTimestamp || 0)

  if (!options.force && lastSync && Date.now() - lastSync < ONE_HOUR_MS) {
    if (inMemoryCiphers.length === 0) await decryptCachedVault(inMemoryVaultKey)
    return { success: true, fromCache: true, cipherCount: inMemoryCiphers.length }
  }

  const res = await Api.fetchCiphers()
  const raw = (res?.ciphers || res?.data?.ciphers || []) as any[]
  await browser.storage.local.set({
    cachedEncryptedCiphers: raw,
    lastSyncTimestamp: Date.now(),
  })

  const decrypted: DecryptedCipher[] = []
  for (const c of raw) {
    try {
      const title = Crypto.decryptVaultData(c.encryptedTitle, inMemoryVaultKey)
      const data = Crypto.decryptVaultObject<Record<string, any>>(c.encryptedData, inMemoryVaultKey)
      decrypted.push({
        id: c.id,
        type: c.type,
        title,
        favorite: c.favorite,
        reprompt: c.reprompt,
        data,
        deletedAt: c.deletedAt,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      })
    } catch {}
  }
  inMemoryCiphers = decrypted
  return { success: true, fromCache: false, cipherCount: inMemoryCiphers.length }
}

async function ensureVaultActive(): Promise<boolean> {
  if (inMemoryVaultKey) {
    if (inMemoryCiphers.length === 0) await decryptCachedVault(inMemoryVaultKey)
    return true
  }
  if (browser.storage.session) {
    const s = await browser.storage.session.get(["vaultKeyHex", "lastActive"]).catch(() => ({}) as Record<string, any>)
    if (s.vaultKeyHex) {
      const settings = await browser.storage.local.get(["autoLockMinutes"]).catch(() => ({}) as Record<string, any>)
      const minutes = typeof settings.autoLockMinutes === "number" ? settings.autoLockMinutes : 15
      if (minutes > 0 && s.lastActive && Date.now() - Number(s.lastActive) >= minutes * 60 * 1000) {
        lockVault()
        return false
      }
      inMemoryVaultKey = Crypto.hexToBytes(String(s.vaultKeyHex))
      await decryptCachedVault(inMemoryVaultKey)
      await resetAutoLock(true)
      return true
    }
  }
  return false
}

async function unlockWithPassword(password: string) {
  const keys = await Api.fetchEncryptionKeys()
  const encryptedPrivateKey = keys?.encryptedPrivateKey || (keys as any)?.data?.encryptedPrivateKey
  if (!encryptedPrivateKey) {
    throw new Error("No encryption keys configured on this account yet.")
  }
  const secretKey = Crypto.decryptPrivateKey(encryptedPrivateKey, password)
  inMemoryVaultKey = Crypto.deriveVaultKey(secretKey)
  Crypto.zeroize(secretKey)
  await saveVaultKeyToSession()
  await syncVault({ force: true })
  await resetAutoLock()
}

async function clearPinUnlockData() {
  pinFailedAttempts = 0
  pinLockoutUntil = 0
  await browser.storage.local.remove(["pinUnlockData", "pinUnlockEnabled", "akaromi_pin_lockout"]).catch(() => {})
}

let isPurging = false
async function purgeInvalidSession() {
  if (isPurging) return
  isPurging = true
  try {
    lockVault()
    pendingMfaPasswords.clear()
    await clearPinUnlockData()
    await Api.clearLocalAuth()
    browser.runtime.sendMessage({ action: "SESSION_INVALIDATED" }).catch(() => {})
  } finally {
    isPurging = false
  }
}

export default defineBackground(() => {
  Api.setOnSessionInvalid(purgeInvalidSession)

  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === AUTO_LOCK_ALARM) {
      lockVault()
      browser.runtime.sendMessage({ action: "VAULT_LOCKED" }).catch(() => {})
    }
  })

  browser.runtime.onMessage.addListener((msg: any, _sender, sendResponse) => {
    const { action, payload } = msg || {}

    const run = async () => {
      if (action === "GET_STATUS") {
        await ensureVaultActive()
        const s = await browser.storage.local.get([
          "user",
          "lastSyncTimestamp",
          "autoLockMinutes",
          "pinUnlockEnabled",
          "pinUnlockData",
        ])
        const serverUrl = await Api.getServerUrl()
        let user = (s.user as any) || null
        const pinUnlockEnabled = Boolean(s.pinUnlockEnabled && s.pinUnlockData)

        let auth: { authenticated: boolean; invalid: boolean; user?: unknown } = { authenticated: false, invalid: false }
        try {
          auth = await Api.checkAuth()
        } catch {
          if (user) auth = { authenticated: true, invalid: false, user }
        }

        if (auth.invalid || !auth.authenticated) {
          if (user || inMemoryVaultKey) await purgeInvalidSession()
          return {
            isAuthenticated: false,
            isUnlocked: false,
            serverUrl,
            user: null,
            autoLockMinutes: s.autoLockMinutes ?? 15,
            pinUnlockEnabled: false,
          }
        }

        if (auth.user) {
          user = auth.user
          await browser.storage.local.set({ user })
        }

        return {
          isAuthenticated: true,
          isUnlocked: Boolean(inMemoryVaultKey),
          serverUrl,
          user,
          cipherCount: inMemoryCiphers.length,
          lastSyncTimestamp: s.lastSyncTimestamp || 0,
          autoLockMinutes: s.autoLockMinutes ?? 15,
          pinUnlockEnabled,
        }
      }

      if (action === "LOGIN") {
        const { identifier, password, serverUrl } = payload || {}
        if (!identifier || !password) throw new Error("Username/email and password required")
        if (serverUrl) await Api.setServerUrl(serverUrl)

        const loginData = await Api.login(identifier, password)
        if (!loginData?.success) throw new Error("Invalid username or password")

        if (loginData.mfaRequired) {
          if (loginData.mfaTicket) {
            pendingMfaPasswords.set(loginData.mfaTicket, {
              password,
              expiresAt: Date.now() + MFA_TTL_MS,
            })
          }
          return {
            success: true,
            mfaRequired: true,
            mfaTicket: loginData.mfaTicket,
            allowedMfaTypes: loginData.allowedMfaTypes || ["totp"],
          }
        }

        try {
          await unlockWithPassword(password)
        } catch (e) {
          console.warn("[Akaromi] Login ok, unlock deferred:", e)
        }

        return {
          success: true,
          user: loginData.user,
          isUnlocked: Boolean(inMemoryVaultKey),
        }
      }

      if (action === "VERIFY_MFA") {
        const { mfaTicket, code, mfaType = "totp", password } = payload || {}
        if (!mfaTicket || !code) throw new Error("Verification code is required")

        const mfaData = await Api.verifyMfa(mfaTicket, code, mfaType)
        if (!mfaData?.success) throw new Error("Invalid verification code")

        const cached = pendingMfaPasswords.get(mfaTicket)
        const effectivePassword = password || (cached && cached.expiresAt > Date.now() ? cached.password : "")
        pendingMfaPasswords.delete(mfaTicket)

        if (effectivePassword) {
          try {
            await unlockWithPassword(effectivePassword)
          } catch (e) {
            console.warn("[Akaromi] MFA ok, unlock failed:", e)
          }
        }

        return {
          success: true,
          user: mfaData.user,
          isUnlocked: Boolean(inMemoryVaultKey),
        }
      }

      if (action === "SEND_MFA_EMAIL") {
        const res = await Api.sendMfaEmail(payload?.mfaTicket)
        return { success: true, ...(res as object) }
      }

      if (action === "UNLOCK_VAULT") {
        if (!payload?.password) throw new Error("Password is required")
        await unlockWithPassword(payload.password)
        pinFailedAttempts = 0
        pinLockoutUntil = 0
        await browser.storage.local.remove(["akaromi_pin_lockout"]).catch(() => {})
        return { success: true, isUnlocked: true }
      }

      if (action === "SETUP_PIN_UNLOCK") {
        await ensureVaultActive()
        if (!inMemoryVaultKey) throw new Error("Vault is locked")
        const pin = String(payload?.pin || "")
        if (pin.length < 4) throw new Error("PIN must be at least 4 characters")

        const pinData = Crypto.setupPinUnlock(pin, inMemoryVaultKey)
        pinFailedAttempts = 0
        pinLockoutUntil = 0
        await browser.storage.local.set({
          pinUnlockData: pinData,
          pinUnlockEnabled: true,
        })
        await browser.storage.local.remove(["akaromi_pin_lockout"]).catch(() => {})
        return { success: true }
      }

      if (action === "UNLOCK_WITH_PIN") {
        const pin = String(payload?.pin || "")
        if (!pin) throw new Error("PIN is required")

        const s = await browser.storage.local.get(["pinUnlockEnabled", "pinUnlockData", "akaromi_pin_lockout"])
        const storedLockout = (s.akaromi_pin_lockout as { failedAttempts?: number; lockoutUntil?: number }) || {}
        pinFailedAttempts = Math.max(pinFailedAttempts, Number(storedLockout.failedAttempts) || 0)
        pinLockoutUntil = Math.max(pinLockoutUntil, Number(storedLockout.lockoutUntil) || 0)

        if (pinLockoutUntil > Date.now()) {
          const remainingSec = Math.ceil((pinLockoutUntil - Date.now()) / 1000)
          throw new Error(`PIN unlock temporarily locked. Please wait ${remainingSec}s.`)
        }

        if (!s.pinUnlockEnabled || !s.pinUnlockData) {
          throw new Error("PIN unlock is not enabled on this device")
        }

        let vaultKey: Uint8Array
        try {
          vaultKey = Crypto.unlockWithPin(pin, s.pinUnlockData as Crypto.PinUnlockData)
        } catch {
          pinFailedAttempts++
          if (pinFailedAttempts >= 5) {
            await clearPinUnlockData()
            throw new Error("Too many incorrect attempts (5). PIN unlock disabled for security. Please unlock with your account password.")
          }
          if (pinFailedAttempts >= 3) {
            pinLockoutUntil = Date.now() + 5000
          }
          await browser.storage.local.set({
            akaromi_pin_lockout: { failedAttempts: pinFailedAttempts, lockoutUntil: pinLockoutUntil },
          })
          throw new Error(
            pinFailedAttempts >= 3
              ? `Incorrect PIN (${pinFailedAttempts}/5 attempts). Please wait 5 seconds.`
              : `Incorrect PIN (${pinFailedAttempts}/5 attempts)`
          )
        }

        pinFailedAttempts = 0
        pinLockoutUntil = 0
        await browser.storage.local.remove(["akaromi_pin_lockout"]).catch(() => {})
        inMemoryVaultKey = vaultKey
        await saveVaultKeyToSession()
        await decryptCachedVault(inMemoryVaultKey)
        await resetAutoLock()
        return { success: true, isUnlocked: true }
      }

      if (action === "DISABLE_PIN_UNLOCK") {
        await clearPinUnlockData()
        return { success: true }
      }

      if (action === "LOCK_VAULT") {
        lockVault()
        return { success: true }
      }

      if (action === "LOGOUT") {
        lockVault()
        pendingMfaPasswords.clear()
        await clearPinUnlockData()
        await Api.logout()
        return { success: true }
      }

      if (action === "SYNC_VAULT") {
        await ensureVaultActive()
        return await syncVault({ force: Boolean(payload?.force) })
      }

      if (action === "GET_ALL_CIPHERS") {
        await ensureVaultActive()
        await resetAutoLock()
        return {
          ciphers: inMemoryCiphers,
          isUnlocked: Boolean(inMemoryVaultKey),
        }
      }

      if (action === "GET_VAULT_KEY") {
        await ensureVaultActive()
        return {
          isUnlocked: Boolean(inMemoryVaultKey),
          vaultKeyHex: inMemoryVaultKey ? Crypto.bytesToHex(inMemoryVaultKey) : null,
        }
      }

      if (action === "GET_MATCHING_LOGINS") {
        await ensureVaultActive()
        const targetUrl = String(payload?.url || _sender?.url || _sender?.tab?.url || "")
        const matches = getMatchingLoginsForUrl(targetUrl).map((c) => sanitizeCipherForInline(c, "exact"))
        return {
          matches,
          url: targetUrl,
          isUnlocked: Boolean(inMemoryVaultKey),
        }
      }

      if (action === "SEARCH_LOGINS_FOR_INLINE_FILL") {
        await ensureVaultActive()
        if (!inMemoryVaultKey) return { ciphers: [], isUnlocked: false }
        const query = String(payload?.query || "").trim().toLowerCase()
        if (!query) return { ciphers: [], isUnlocked: true }

        const matched = inMemoryCiphers.filter((c) => {
          if (!isLoginCipher(c)) return false
          const hay = [
            c.title,
            c.data?.username,
            c.data?.email,
            ...(Array.isArray(c.data?.uris) ? c.data.uris.map((u: any) => (typeof u === "string" ? u : u?.uri || "")) : []),
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
          return hay.includes(query)
        })

        if (_sender?.tab?.id) {
          const scopeKey = getCallerScopeKey(_sender.url || _sender.tab?.url || "")
          if (scopeKey) {
            inlineSearchAuthorizedByTab.set(_sender.tab.id, {
              origin: scopeKey,
              cipherIds: new Set(matched.map((c) => c.id)),
              expiresAt: Date.now() + INLINE_SEARCH_TTL_MS,
            })
          }
        }

        return {
          ciphers: matched.map((c) => sanitizeCipherForInline(c, "all")),
          isUnlocked: true,
        }
      }

      if (action === "CLEAR_INLINE_SEARCH_AUTH") {
        if (_sender?.tab?.id) inlineSearchAuthorizedByTab.delete(_sender.tab.id)
        return { success: true }
      }

      if (action === "GET_CREDENTIAL_FOR_AUTOFILL") {
        await ensureVaultActive()
        if (!inMemoryVaultKey) throw new Error("Vault is locked")
        const { cipherId, subPasswordId, userSelected } = payload || {}
        if (!cipherId) throw new Error("cipherId is required")

        const cipher = inMemoryCiphers.find((c) => !c.deletedAt && c.id === cipherId)
        if (!cipher || !isLoginCipher(cipher)) throw new Error("Cipher not found")

        const callerUrl = _sender?.url || _sender?.tab?.url || ""
        const uriMatched = Boolean(callerUrl && getMatchingLoginsForUrl(callerUrl).some((m) => m.id === cipher.id))
        let searchAuthorized = false
        if (!uriMatched && userSelected && _sender?.tab?.id) {
          const scopeKey = getCallerScopeKey(callerUrl)
          const searchAuth = inlineSearchAuthorizedByTab.get(_sender.tab.id)
          searchAuthorized = Boolean(searchAuth && scopeKey && searchAuth.origin === scopeKey && Date.now() < searchAuth.expiresAt && searchAuth.cipherIds.has(cipher.id))
        }
        if (!uriMatched && !searchAuthorized) {
          throw new Error("Credential URI does not match sender origin")
        }

        if (_sender?.tab?.id) {
          inlineSearchAuthorizedByTab.delete(_sender.tab.id)
          const callerOrigin = getCallerScopeKey(callerUrl)
          lastAutofilledCipherByTab.set(_sender.tab.id, {
            cipherId: cipher.id,
            origin: callerOrigin,
            expiresAt: Date.now() + TOTP_TAB_AUTH_TTL_MS,
          })
        }

        let passwordToFill = String(cipher.data?.password || "")
        if (subPasswordId !== undefined && subPasswordId !== null) {
          const subList = (cipher.data?.additionalPasswords || []) as Array<{ id?: string; value?: string; password?: string }>
          const found = subList.find((p, idx) => (p.id ? p.id === subPasswordId : String(idx) === String(subPasswordId)))
          if (found?.value || found?.password) {
            passwordToFill = String(found.value || found.password)
          }
        }

        const rawTotp = String(cipher.data?.totpSecret || cipher.data?.totp || cipher.data?.totpUri || "").trim()
        const totpCode = rawTotp ? generateTotpCode(rawTotp) : ""

        return {
          success: true,
          cipherId: cipher.id,
          hasTotp: Boolean(rawTotp),
          username: String(cipher.data?.username || cipher.data?.email || ""),
          password: passwordToFill,
          totpCode,
        }
      }

      if (action === "GET_TOTP_CODE_FOR_CIPHER") {
        await ensureVaultActive()
        if (!inMemoryVaultKey) throw new Error("Vault is locked")
        const cipher = inMemoryCiphers.find((c) => !c.deletedAt && c.id === payload?.cipherId)
        if (!cipher) throw new Error("Cipher not found")

        const callerUrl = _sender?.url || _sender?.tab?.url || ""
        const callerOrigin = getCallerScopeKey(callerUrl)
        const uriMatched = Boolean(callerUrl && getMatchingLoginsForUrl(callerUrl).some((m) => m.id === cipher.id))
        const tabAuth = _sender?.tab?.id ? lastAutofilledCipherByTab.get(_sender.tab.id) : undefined
        const wasAutofilled = Boolean(tabAuth && tabAuth.cipherId === cipher.id && tabAuth.origin === callerOrigin && Date.now() < tabAuth.expiresAt)
        if (!uriMatched && !wasAutofilled) throw new Error("Cipher not authorized for this tab")

        const rawTotp = String(cipher.data?.totpSecret || cipher.data?.totp || cipher.data?.totpUri || "").trim()
        if (!rawTotp) throw new Error("No 2FA configured on this item")

        return {
          success: true,
          totpCode: generateTotpCode(rawTotp),
          remainingSeconds: getTotpRemainingSeconds(),
        }
      }

      if (action === "OPEN_UNLOCK_WINDOW") {
        const unlockUrl = browser.runtime.getURL("/popup.html?mode=unlock")
        if (browser.windows?.create) {
          await browser.windows.create({ url: unlockUrl, type: "popup", width: 420, height: 320 })
          return { success: true, method: "window" }
        }
        await browser.tabs.create({ url: unlockUrl })
        return { success: true, method: "tab" }
      }

      if (action === "PING_ACTIVITY") {
        await resetAutoLock()
        return { success: true }
      }

      if (action === "CREATE_CIPHER") {
        await ensureVaultActive()
        if (!inMemoryVaultKey) throw new Error("Vault is locked")
        const { title, type = "LOGIN", data, favorite = false } = payload || {}
        const encryptedTitle = Crypto.encryptVaultData(title || "Untitled", inMemoryVaultKey)
        const encryptedData = Crypto.encryptVaultData(JSON.stringify(data || {}), inMemoryVaultKey)
        await Api.createCipher({ type, encryptedTitle, encryptedData, favorite })
        await syncVault({ force: true })
        return { success: true }
      }

      if (action === "UPDATE_CIPHER") {
        await ensureVaultActive()
        if (!inMemoryVaultKey) throw new Error("Vault is locked")
        const { id, title, type = "LOGIN", data, favorite = false } = payload || {}
        const encryptedTitle = Crypto.encryptVaultData(title || "Untitled", inMemoryVaultKey)
        const encryptedData = Crypto.encryptVaultData(JSON.stringify(data || {}), inMemoryVaultKey)
        await Api.updateCipher(id, { type, encryptedTitle, encryptedData, favorite })
        await syncVault({ force: true })
        return { success: true }
      }

      if (action === "DELETE_CIPHER") {
        await ensureVaultActive()
        if (!inMemoryVaultKey) throw new Error("Vault is locked")
        await Api.deleteCipher(payload?.id, Boolean(payload?.permanent))
        await syncVault({ force: true })
        return { success: true }
      }

      if (action === "RESTORE_CIPHER") {
        await ensureVaultActive()
        if (!inMemoryVaultKey) throw new Error("Vault is locked")
        await Api.restoreCipher(payload?.id)
        await syncVault({ force: true })
        return { success: true }
      }

      if (action === "EMPTY_TRASH") {
        await ensureVaultActive()
        if (!inMemoryVaultKey) throw new Error("Vault is locked")
        await Api.emptyTrash()
        await syncVault({ force: true })
        return { success: true }
      }

      if (action === "SET_AUTO_LOCK") {
        await browser.storage.local.set({ autoLockMinutes: Number(payload?.minutes ?? 15) })
        await resetAutoLock()
        return { success: true }
      }

      if (action === "SET_SERVER_URL") {
        const clean = await Api.setServerUrl(String(payload?.serverUrl || ""))
        return { success: true, serverUrl: clean }
      }

      if (action === "PASSKEY_GET_CREDENTIALS") {
        await ensureVaultActive()
        if (!inMemoryVaultKey) {
          return { success: false, isUnlocked: false, credentials: [], passkeys: [], error: "Vault is locked" }
        }
        const callerUrl = _sender?.url || _sender?.tab?.url || ""
        const rpCheck = Passkey.validateWebAuthnCaller(callerUrl, payload?.rpId)
        if (!rpCheck.ok) {
          return { success: false, isUnlocked: true, credentials: [], passkeys: [], error: rpCheck.error }
        }

        const rawAllowed =
          Array.isArray(payload?.allowCredentials) && payload.allowCredentials.length > 0
            ? payload.allowCredentials.map((c: any) => (typeof c === "string" ? c : c?.id))
            : null
        const allowedIds = rawAllowed ? rawAllowed.map(Passkey.normalizeB64) : null

        const matched: any[] = []
        for (const cipher of inMemoryCiphers) {
          if (!isLoginCipher(cipher)) continue
          const passkey = cipher.data?.passkey
          if (!passkey) continue
          if (!Passkey.isPasskeyRpIdAuthorized(passkey.rpId || "", rpCheck.validatedRpId)) continue
          const normCredId = Passkey.normalizeB64(passkey.credentialId)
          if (allowedIds && !allowedIds.includes(normCredId)) continue
          matched.push({
            id: passkey.credentialId,
            credentialId: passkey.credentialId,
            rawId: passkey.credentialId,
            type: "public-key",
            userName: passkey.userName || cipher.data?.username || "Account",
            userDisplayName: passkey.userDisplayName || cipher.title || cipher.data?.username || "Account",
            userHandle: passkey.userHandle || "",
            cipherId: cipher.id,
            cipherTitle: cipher.title || "Passkey",
            title: cipher.title || passkey.userName || "Passkey",
          })
        }

        return { success: true, isUnlocked: true, credentials: matched, passkeys: matched }
      }

      if (action === "PASSKEY_CREATE_CREDENTIAL") {
        await ensureVaultActive()
        if (!inMemoryVaultKey) throw new Error("Vault is locked. Please unlock Akaromi first.")

        const callerUrl = _sender?.url || _sender?.tab?.url || ""
        const { rpId, rpName, userId, userName, userDisplayName, challenge, targetCipherId } = payload || {}
        if (typeof challenge !== "string" || !challenge) throw new Error("Missing WebAuthn challenge")

        const rpCheck = Passkey.validateWebAuthnCaller(callerUrl, rpId)
        if (!rpCheck.ok) throw new Error(rpCheck.error)

        const keyPair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])
        const spki = await crypto.subtle.exportKey("spki", keyPair.publicKey)
        const privJwk = await crypto.subtle.exportKey("jwk", keyPair.privateKey)
        const pubJwk = await crypto.subtle.exportKey("jwk", keyPair.publicKey)

        const xBytes = new Uint8Array(Passkey.base64UrlToBuffer(pubJwk.x || ""))
        const yBytes = new Uint8Array(Passkey.base64UrlToBuffer(pubJwk.y || ""))
        const coseKey = new Uint8Array([0xa5, 0x01, 0x02, 0x03, 0x26, 0x20, 0x01, 0x21, 0x58, 0x20, ...xBytes, 0x22, 0x58, 0x20, ...yBytes])

        const credIdBytes = crypto.getRandomValues(new Uint8Array(32))
        const credIdB64 = Passkey.bufferToBase64Url(credIdBytes)

        const clientDataJSON = new TextEncoder().encode(
          JSON.stringify({ type: "webauthn.create", challenge, origin: rpCheck.callerOrigin, crossOrigin: false })
        )
        const rpIdHash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(rpCheck.validatedRpId)))
        const credIdLen = new Uint8Array([(credIdBytes.length >> 8) & 0xff, credIdBytes.length & 0xff])
        const authData = new Uint8Array([
          ...rpIdHash,
          0x45,
          0,
          0,
          0,
          0,
          ...new Uint8Array(16),
          ...credIdLen,
          ...credIdBytes,
          ...coseKey,
        ])
        const attestationObject = Passkey.encodeCborAttestation(authData)

        const passkeyData = {
          credentialId: credIdB64,
          rpId: rpCheck.validatedRpId,
          rpName: rpName || rpCheck.validatedRpId,
          userName: userName || userDisplayName || "User",
          userDisplayName: userDisplayName || userName || "User",
          userHandle: userId || "",
          privateKey: privJwk,
          publicKeySpki: Passkey.bufferToBase64Url(spki),
          signCount: 0,
          createdAt: new Date().toISOString(),
        }

        let targetCipher: DecryptedCipher | undefined
        if (targetCipherId && targetCipherId !== "new") {
          const allowedMatches = getMatchingLoginsForUrl(callerUrl)
          if (allowedMatches.some((m) => m.id === targetCipherId)) {
            targetCipher = inMemoryCiphers.find((c) => !c.deletedAt && c.id === targetCipherId)
          }
        }

        if (targetCipher) {
          const updatedData = { ...targetCipher.data, passkey: passkeyData }
          await Api.updateCipher(targetCipher.id, {
            type: String(targetCipher.type || "LOGIN"),
            encryptedTitle: Crypto.encryptVaultData(targetCipher.title, inMemoryVaultKey),
            encryptedData: Crypto.encryptVaultData(JSON.stringify(updatedData), inMemoryVaultKey),
            favorite: Boolean(targetCipher.favorite),
          })
        } else {
          const title = rpName || rpCheck.validatedRpId
          const data = {
            username: userName || "Account",
            uris: callerUrl ? [{ uri: callerUrl, match: "BASE_DOMAIN" }] : [],
            passkey: passkeyData,
          }
          await Api.createCipher({
            type: "LOGIN",
            encryptedTitle: Crypto.encryptVaultData(title, inMemoryVaultKey),
            encryptedData: Crypto.encryptVaultData(JSON.stringify(data), inMemoryVaultKey),
          })
        }

        await syncVault({ force: true })

        return {
          success: true,
          credential: {
            id: credIdB64,
            rawId: credIdB64,
            clientDataJSON: Passkey.bufferToBase64Url(clientDataJSON),
            attestationObject: Passkey.bufferToBase64Url(attestationObject),
            authenticatorData: Passkey.bufferToBase64Url(authData),
            spki: Passkey.bufferToBase64Url(spki),
          },
        }
      }

      if (action === "PASSKEY_SIGN_ASSERTION") {
        await ensureVaultActive()
        if (!inMemoryVaultKey) throw new Error("Vault is locked. Please unlock Akaromi.")

        const callerUrl = _sender?.url || _sender?.tab?.url || ""
        const rpCheck = Passkey.validateWebAuthnCaller(callerUrl, payload?.rpId)
        if (!rpCheck.ok) throw new Error(rpCheck.error)

        const { credentialId, challenge } = payload || {}
        if (!credentialId) throw new Error("Missing credential ID")
        if (typeof challenge !== "string" || !challenge) throw new Error("Missing WebAuthn challenge")

        const normTargetCredId = Passkey.normalizeB64(credentialId)
        let matchedPasskey: any = null
        let matchedCipher: DecryptedCipher | null = null
        for (const c of inMemoryCiphers) {
          if (!isLoginCipher(c)) continue
          if (Passkey.normalizeB64(c.data?.passkey?.credentialId) === normTargetCredId) {
            matchedPasskey = c.data.passkey
            matchedCipher = c
            break
          }
        }

        if (!matchedPasskey || !matchedCipher) throw new Error("Passkey not found or not authorized for this origin")
        if (!Passkey.isPasskeyRpIdAuthorized(matchedPasskey.rpId || "", rpCheck.validatedRpId)) {
          throw new Error("Passkey not found or not authorized for this origin")
        }

        const enc = new TextEncoder()
        const clientDataJSON = enc.encode(
          JSON.stringify({ type: "webauthn.get", challenge, origin: rpCheck.callerOrigin, crossOrigin: false })
        )
        const clientDataHash = new Uint8Array(await crypto.subtle.digest("SHA-256", clientDataJSON))
        const rpIdHash = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(rpCheck.validatedRpId)))

        matchedPasskey.signCount = (matchedPasskey.signCount || 0) + 1
        const signCount = matchedPasskey.signCount
        const authData = new Uint8Array([
          ...rpIdHash,
          0x1d,
          (signCount >>> 24) & 0xff,
          (signCount >>> 16) & 0xff,
          (signCount >>> 8) & 0xff,
          signCount & 0xff,
        ])

        const signData = new Uint8Array([...authData, ...clientDataHash])
        const privKey = await crypto.subtle.importKey("jwk", matchedPasskey.privateKey, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"])
        const rawSig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privKey, signData)
        const derSig = Passkey.rawToDerSignature(new Uint8Array(rawSig))

        void Api.updateCipher(matchedCipher.id, {
          type: String(matchedCipher.type || "LOGIN"),
          encryptedTitle: Crypto.encryptVaultData(matchedCipher.title, inMemoryVaultKey),
          encryptedData: Crypto.encryptVaultData(JSON.stringify(matchedCipher.data), inMemoryVaultKey),
          favorite: Boolean(matchedCipher.favorite),
        }).catch(() => {})

        return {
          success: true,
          credential: {
            id: matchedPasskey.credentialId,
            rawId: matchedPasskey.credentialId,
            clientDataJSON: Passkey.bufferToBase64Url(clientDataJSON),
            authenticatorData: Passkey.bufferToBase64Url(authData),
            signature: Passkey.bufferToBase64Url(derSig),
            userHandle: matchedPasskey.userHandle || "",
          },
          userName: matchedPasskey.userName,
        }
      }

      return { error: `Unknown action: ${action}` }
    }

    run()
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ success: false, error: err instanceof Error ? err.message : String(err) }))

    return true
  })
})
