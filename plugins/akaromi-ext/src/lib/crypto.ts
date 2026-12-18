import { gcm } from "@noble/ciphers/aes.js"
import { hkdf } from "@noble/hashes/hkdf.js"
import { scrypt } from "@noble/hashes/scrypt.js"
import { sha256 } from "@noble/hashes/sha2.js"

const encoder = new TextEncoder()
const decoder = new TextDecoder()

const VAULT_SALT = encoder.encode("iris-pass-salt-v1")
const VAULT_INFO = encoder.encode("iris-pass-vault-v1")

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim()
  const out = new Uint8Array(clean.length / 2)
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16)
  }
  return out
}

export function zeroize(buf: Uint8Array | null | undefined) {
  if (buf) buf.fill(0)
}

export function decryptPrivateKey(encryptedPrivateKey: string, password: string): Uint8Array {
  const parts = String(encryptedPrivateKey || "")
    .trim()
    .split(":")
  if (parts.length !== 4 && parts.length !== 3) {
    throw new Error(`Invalid encrypted private key format (parts=${parts.length})`)
  }

  let saltHex: string
  let ivHex: string
  let ciphertextWithTag: Uint8Array

  if (parts.length === 4) {
    const [s, i, authTagHex, cipherHex] = parts
    if (!s || !i || !authTagHex || !cipherHex) throw new Error("Invalid encrypted private key segment")
    saltHex = s
    ivHex = i
    const authTag = hexToBytes(authTagHex)
    const cipher = hexToBytes(cipherHex)
    if (authTag.length !== 16) throw new Error("Invalid GCM authTag length")
    ciphertextWithTag = new Uint8Array(cipher.length + authTag.length)
    ciphertextWithTag.set(cipher, 0)
    ciphertextWithTag.set(authTag, cipher.length)
  } else {
    const [s, i, cipherWithTagHex] = parts
    if (!s || !i || !cipherWithTagHex) throw new Error("Invalid encrypted private key segment")
    saltHex = s
    ivHex = i
    ciphertextWithTag = hexToBytes(cipherWithTagHex)
  }

  const salt = hexToBytes(saltHex)
  const iv = hexToBytes(ivHex)
  if (iv.length !== 12) throw new Error("Invalid GCM IV length")

  const kek = scrypt(password.normalize("NFKC"), salt, { N: 16384, r: 8, p: 1, dkLen: 32 })

  try {
    return gcm(kek, iv).decrypt(ciphertextWithTag)
  } finally {
    zeroize(kek)
  }
}

export function deriveVaultKey(secretKeyBytes: Uint8Array): Uint8Array {
  return hkdf(sha256, secretKeyBytes, VAULT_SALT, VAULT_INFO, 32)
}

export function encryptVaultData(plaintext: string, vaultKey: Uint8Array): string {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ciphertextWithTag = gcm(vaultKey, iv).encrypt(encoder.encode(plaintext))
  const cipher = ciphertextWithTag.slice(0, -16)
  const authTag = ciphertextWithTag.slice(-16)
  return `${bytesToHex(iv)}:${bytesToHex(authTag)}:${bytesToHex(cipher)}`
}

export function decryptVaultData(ciphertext: string, vaultKey: Uint8Array): string {
  const parts = String(ciphertext || "").split(":")
  if (parts.length !== 3) throw new Error("Invalid encrypted data format")
  const [ivHex, authTagHex, cipherHex] = parts
  if (!ivHex || !authTagHex || !cipherHex) throw new Error("Missing encrypted payload segments")

  const iv = hexToBytes(ivHex)
  const authTag = hexToBytes(authTagHex)
  const cipher = hexToBytes(cipherHex)
  if (iv.length !== 12 || authTag.length !== 16) {
    throw new Error("Invalid GCM envelope lengths")
  }

  const ciphertextWithTag = new Uint8Array(cipher.length + authTag.length)
  ciphertextWithTag.set(cipher, 0)
  ciphertextWithTag.set(authTag, cipher.length)

  const pt = gcm(vaultKey, iv).decrypt(ciphertextWithTag)
  return decoder.decode(pt)
}

export function decryptVaultObject<T = Record<string, unknown>>(ciphertext: string, vaultKey: Uint8Array): T {
  const json = decryptVaultData(ciphertext, vaultKey)
  return JSON.parse(json) as T
}

export interface PinUnlockData {
  saltHex: string
  ivHex: string
  authTagHex: string
  cipherHex: string
  kdf: { N: number; r: number; p: number }
}

const PIN_SCRYPT_N = 16384
const PIN_SCRYPT_R = 8
const PIN_SCRYPT_P = 1

export function isWeakPin(pin: string): boolean {
  if (/^(.)\1+$/.test(pin)) return true
  const digits = pin.split("").map(Number)
  if (digits.every((d) => !Number.isNaN(d))) {
    let asc = true
    let desc = true
    for (let i = 1; i < digits.length; i++) {
      if (digits[i] !== (digits[i - 1] + 1) % 10) asc = false
      if (digits[i] !== (digits[i - 1] + 9) % 10) desc = false
    }
    if (asc || desc) return true
  }
  return false
}

export function setupPinUnlock(pin: string, vaultKey: Uint8Array): PinUnlockData {
  if (!pin || pin.length < 4) throw new Error("PIN must be at least 4 characters")
  if (isWeakPin(pin)) {
    throw new Error("PIN is too predictable (avoid repeated or sequential digits)")
  }

  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const pinKey = scrypt(pin.normalize("NFKC"), salt, {
    N: PIN_SCRYPT_N,
    r: PIN_SCRYPT_R,
    p: PIN_SCRYPT_P,
    dkLen: 32,
  })

  let ciphertextWithTag: Uint8Array
  try {
    ciphertextWithTag = gcm(pinKey, iv).encrypt(vaultKey)
  } finally {
    zeroize(pinKey)
  }

  const cipher = ciphertextWithTag.slice(0, -16)
  const authTag = ciphertextWithTag.slice(-16)

  return {
    saltHex: bytesToHex(salt),
    ivHex: bytesToHex(iv),
    authTagHex: bytesToHex(authTag),
    cipherHex: bytesToHex(cipher),
    kdf: { N: PIN_SCRYPT_N, r: PIN_SCRYPT_R, p: PIN_SCRYPT_P },
  }
}

export function unlockWithPin(pin: string, pinData: PinUnlockData): Uint8Array {
  if (!pinData?.saltHex || !pinData?.ivHex || !pinData?.authTagHex || !pinData?.cipherHex) {
    throw new Error("Invalid or missing PIN unlock data")
  }

  const salt = hexToBytes(pinData.saltHex)
  const iv = hexToBytes(pinData.ivHex)
  const authTag = hexToBytes(pinData.authTagHex)
  const cipher = hexToBytes(pinData.cipherHex)
  if (iv.length !== 12 || authTag.length !== 16) {
    throw new Error("Invalid GCM envelope lengths")
  }

  const kdfN = Number.isInteger(pinData.kdf?.N) && pinData.kdf.N >= 16384 && pinData.kdf.N <= 1048576 ? pinData.kdf.N : PIN_SCRYPT_N
  const kdfR = Number.isInteger(pinData.kdf?.r) && pinData.kdf.r >= 1 && pinData.kdf.r <= 32 ? pinData.kdf.r : PIN_SCRYPT_R
  const kdfP = Number.isInteger(pinData.kdf?.p) && pinData.kdf.p >= 1 && pinData.kdf.p <= 8 ? pinData.kdf.p : PIN_SCRYPT_P

  const pinKey = scrypt(pin.normalize("NFKC"), salt, { N: kdfN, r: kdfR, p: kdfP, dkLen: 32 })
  const ciphertextWithTag = new Uint8Array(cipher.length + authTag.length)
  ciphertextWithTag.set(cipher, 0)
  ciphertextWithTag.set(authTag, cipher.length)

  try {
    return gcm(pinKey, iv).decrypt(ciphertextWithTag)
  } finally {
    zeroize(pinKey)
  }
}
