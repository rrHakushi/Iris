import { decryptVaultData, decryptVaultObject, encryptVaultData } from "../lib/crypto"

export { decryptVaultData, decryptVaultObject, encryptVaultData }

export function encryptVaultObject(obj: unknown, vaultKey: Uint8Array): string {
  return encryptVaultData(JSON.stringify(obj), vaultKey)
}

/**
 * In the extension, `secretKey` provided by `useEncryption()` is already the 32-byte HKDF-derived vault key
 * kept in the background worker's memory/session.
 */
export function deriveVaultKey(vaultKey: Uint8Array): Uint8Array {
  return vaultKey
}

export function setupPinUnlock(_pin: string, _secretKey: Uint8Array) {
  throw new Error("PIN unlock is managed in extension settings")
}

export function unlockWithPin(_pin: string, _record: unknown): Uint8Array {
  throw new Error("PIN unlock is managed in extension settings")
}
