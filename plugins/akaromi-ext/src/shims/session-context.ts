import { useEffect, useState } from "react"
import { browser } from "wxt/browser"
import { clearRestoredMfaParams } from "./next-navigation"

export const MFA_DRAFT_KEY = "akaromi_mfa_draft"

export async function signIn(_provider: string, options: Record<string, any>) {
  if (options.mfaTicket && options.mfaCode) {
    const res = (await browser.runtime.sendMessage({
      action: "VERIFY_MFA",
      payload: {
        mfaTicket: options.mfaTicket,
        code: options.mfaCode,
        mfaType: options.mfaType || "totp",
      },
    })) as { success?: boolean; error?: string }

    if (!res?.success) {
      return { ok: false, error: res?.error || "Invalid verification code" }
    }
    await browser.storage.local.remove([MFA_DRAFT_KEY]).catch(() => {})
    clearRestoredMfaParams()
    return { ok: true }
  }

  const res = (await browser.runtime.sendMessage({
    action: "LOGIN",
    payload: {
      identifier: options.identifier,
      password: options.password,
    },
  })) as {
    success?: boolean
    mfaRequired?: boolean
    mfaTicket?: string
    allowedMfaTypes?: string[]
    error?: string
  }

  if (res?.mfaRequired && res?.mfaTicket) {
    const filteredTypes = (res.allowedMfaTypes || ["totp"]).filter((t) => t !== "passkey")
    const types = filteredTypes.length > 0 ? filteredTypes : ["totp"]
    await browser.storage.local
      .set({
        [MFA_DRAFT_KEY]: {
          mfaTicket: res.mfaTicket,
          allowedMfaTypes: types,
          expiresAt: Date.now() + 5 * 60 * 1000,
        },
      })
      .catch(() => {})
    return {
      ok: false,
      mfaRequired: true,
      mfaTicket: res.mfaTicket,
      allowedMfaTypes: types,
    }
  }

  if (!res?.success) {
    return { ok: false, error: res?.error || "Invalid username or password" }
  }

  await browser.storage.local.remove([MFA_DRAFT_KEY]).catch(() => {})
  clearRestoredMfaParams()
  return { ok: true }
}

export function useSession() {
  const [user, setUser] = useState<{ id?: string; username?: string; email?: string } | null>(null)

  useEffect(() => {
    browser.storage.local
      .get(["user"])
      .then((s) => {
        if (s?.user) setUser(s.user as { id?: string; username?: string; email?: string })
      })
      .catch(() => {})
  }, [])

  return {
    data: user ? { user } : null,
    status: user ? ("authenticated" as const) : ("unauthenticated" as const),
  }
}
