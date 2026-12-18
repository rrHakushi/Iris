import { browser } from "wxt/browser"

const PIN_KEY = "akaromi_pin_record"

export async function getPinUnlockRecord(_userId: string) {
  const s = await browser.storage.local.get([PIN_KEY]).catch(() => ({}) as Record<string, any>)
  return s[PIN_KEY] || null
}

export async function savePinUnlockRecord(_userId: string, record: unknown) {
  await browser.storage.local.set({ [PIN_KEY]: record }).catch(() => {})
}

export async function deletePinUnlockRecord(_userId: string) {
  await browser.storage.local.remove([PIN_KEY]).catch(() => {})
}

export async function getVaultRecord(_userId: string): Promise<any | null> {
  return null
}

export async function saveVaultRecord(_record: unknown): Promise<void> {}

export async function deleteVaultRecord(_userId: string): Promise<void> {}

export async function decryptPrivateKeyClient(_encryptedPayload: string, _password: string): Promise<Uint8Array> {
  throw new Error("decryptPrivateKeyClient is not available in extension shim")
}

export function calculateKeyFingerprint(_publicKeyBase64: string): string {
  return ""
}

export async function saveSessionSecretKey(_userId: string, _secretKey: Uint8Array): Promise<void> {}

export async function loadSessionSecretKey(_userId?: string): Promise<Uint8Array | null> {
  return null
}

export async function clearSessionSecretKey(_userId?: string): Promise<void> {}
