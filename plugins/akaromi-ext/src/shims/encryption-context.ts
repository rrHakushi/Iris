import React, { createContext, useContext, useEffect, useState } from "react"
import { browser } from "wxt/browser"
import { hexToBytes } from "../lib/crypto"

interface ExtEncryptionContextValue {
  isActive: boolean
  secretKey: Uint8Array | null
  isLoading: boolean
  unlockVault: (password: string) => Promise<{ success: boolean; error?: string }>
  unlockWithSecretKey: (key: Uint8Array) => Promise<{ success: boolean }>
}

const ExtEncryptionContext = createContext<ExtEncryptionContextValue | null>(null)

export function ExtensionEncryptionProvider({
  initialVaultKeyHex,
  children,
}: {
  initialVaultKeyHex?: string | null
  children: React.ReactNode
}) {
  const [secretKey, setSecretKey] = useState<Uint8Array | null>(() =>
    initialVaultKeyHex ? hexToBytes(initialVaultKeyHex) : null
  )
  const [isActive, setIsActive] = useState<boolean>(() => Boolean(initialVaultKeyHex))
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (initialVaultKeyHex) {
      setSecretKey(hexToBytes(initialVaultKeyHex))
      setIsActive(true)
    } else {
      setSecretKey(null)
      setIsActive(false)
    }
  }, [initialVaultKeyHex])

  useEffect(() => {
    const listener = (msg: any) => {
      if (msg?.action === "VAULT_LOCKED" || msg?.action === "SESSION_INVALIDATED") {
        setSecretKey(null)
        setIsActive(false)
      }
    }
    browser.runtime.onMessage.addListener(listener)
    return () => browser.runtime.onMessage.removeListener(listener)
  }, [])

  const value: ExtEncryptionContextValue = {
    isActive,
    secretKey,
    isLoading,
    unlockVault: async (password: string) => {
      setIsLoading(true)
      try {
        const res = (await browser.runtime.sendMessage({
          action: "UNLOCK_VAULT",
          payload: { password },
        })) as { success?: boolean; error?: string }
        if (!res?.success) {
          return { success: false, error: res?.error || "Incorrect account password" }
        }
        const keyRes = (await browser.runtime.sendMessage({ action: "GET_VAULT_KEY" })) as {
          isUnlocked?: boolean
          vaultKeyHex?: string | null
        }
        if (keyRes?.isUnlocked && keyRes.vaultKeyHex) {
          setSecretKey(hexToBytes(keyRes.vaultKeyHex))
          setIsActive(true)
        }
        return { success: true }
      } finally {
        setIsLoading(false)
      }
    },
    unlockWithSecretKey: async (key: Uint8Array) => {
      setSecretKey(key)
      setIsActive(true)
      return { success: true }
    },
  }

  return React.createElement(ExtEncryptionContext.Provider, { value }, children)
}

export function useEncryption(): ExtEncryptionContextValue {
  const ctx = useContext(ExtEncryptionContext)
  if (ctx) return ctx

  return {
    isActive: false,
    secretKey: null,
    isLoading: false,
    unlockVault: async (password: string) => {
      const res = (await browser.runtime.sendMessage({
        action: "UNLOCK_VAULT",
        payload: { password },
      })) as { success?: boolean; error?: string }
      return res?.success ? { success: true } : { success: false, error: res?.error || "Incorrect account password" }
    },
    unlockWithSecretKey: async () => ({ success: true }),
  }
}
