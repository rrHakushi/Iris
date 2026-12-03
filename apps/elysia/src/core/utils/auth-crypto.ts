import {
  createCipheriv,
  createDecipheriv,
  createHash,
  generateKeyPairSync,
  hkdfSync,
  randomBytes,
  scrypt,
} from "node:crypto"
import { promisify } from "node:util"
import { jwt } from "@elysia/jwt"
import { CRYPTO, TIME } from "../../constants"

const scryptAsync = promisify(scrypt)

/**
 * Standard password hashing utilizing native Bun Argon2id.
 */
export async function hashPassword(password: string): Promise<string> {
  return await Bun.password.hash(password, {
    algorithm: "argon2id",
    memoryCost: 65536,
    timeCost: 2,
  })
}

/**
 * Hashes an API key using SHA-256 for secure database persistence and lookup.
 */
export function hashApiKey(apiKey: string): string {
  return createHash("sha256").update(apiKey.trim()).digest("hex")
}

/**
 * Generates an array of 10 cryptographic backup recovery codes and their hashes.
 */
export async function generateBackupCodes(): Promise<{
  plain: string[]
  hashed: string[]
}> {
  const plain: string[] = []
  const hashed: string[] = []
  const CHARS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"

  const formatBackupCode = (raw: string): string => {
    const groups: string[] = []
    for (
      let idx = 0;
      idx < CRYPTO.BACKUP_CODE_BYTES;
      idx += CRYPTO.BACKUP_CODE_GROUP_SIZE
    ) {
      groups.push(raw.slice(idx, idx + CRYPTO.BACKUP_CODE_GROUP_SIZE))
    }
    return groups.join("-")
  }

  for (let i = 0; i < CRYPTO.BACKUP_CODE_COUNT; i++) {
    const bytes = randomBytes(CRYPTO.BACKUP_CODE_BYTES)
    let code = ""
    for (let b = 0; b < CRYPTO.BACKUP_CODE_BYTES; b++) {
      code += CHARS[bytes[b]! % CHARS.length]
    }
    const formatted = formatBackupCode(code)
    plain.push(formatted)
    hashed.push(await hashPassword(formatted))
  }

  return { plain, hashed }
}

/**
 * Verifies an entered backup code against an array of hashed backup codes.
 * Returns the index of the matched code in `storedHashes`, or -1 if invalid.
 */
export async function verifyBackupCode(
  inputCode: string,
  storedHashes: readonly string[]
): Promise<number> {
  const cleanCode = inputCode.trim().toUpperCase()
  const cleanNoDash = cleanCode.replaceAll("-", "")
  let reconstructedDash = cleanCode
  if (cleanNoDash.length === CRYPTO.BACKUP_CODE_BYTES) {
    const groups: string[] = []
    for (
      let idx = 0;
      idx < CRYPTO.BACKUP_CODE_BYTES;
      idx += CRYPTO.BACKUP_CODE_GROUP_SIZE
    ) {
      groups.push(cleanNoDash.slice(idx, idx + CRYPTO.BACKUP_CODE_GROUP_SIZE))
    }
    reconstructedDash = groups.join("-")
  }

  for (let i = 0; i < storedHashes.length; i++) {
    const storedHash = storedHashes[i]
    if (!storedHash) continue

    if (
      (await verifyPassword(cleanCode, storedHash)) ||
      (await verifyPassword(cleanNoDash, storedHash)) ||
      (await verifyPassword(reconstructedDash, storedHash))
    ) {
      return i
    }
  }

  return -1
}

/**
 * Derives a legacy v1 256-bit encryption key strictly from `JWT_SECRET` (kept for decrypting existing rows).
 */
function getLegacyEncryptionKey(): Buffer {
  const secret = Bun.env.JWT_SECRET
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is required")
  }
  return createHash("sha256").update(secret).digest()
}

/**
 * Derives a domain-separated 256-bit encryption key using HKDF-SHA256 from `JWT_SECRET`.
 */
function getHkdfEncryptionKey(): Buffer {
  const secret = Bun.env.JWT_SECRET
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is required")
  }
  return Buffer.from(
    hkdfSync(
      "sha256",
      Buffer.from(secret, "utf8"),
      "iris-auth-crypto-salt-v2",
      "iris-totp-secret-v2",
      CRYPTO.AES_KEY_BYTES
    )
  )
}

/**
 * Encrypts sensitive credentials (such as TOTP base32 secrets) using AES-256-GCM with HKDF key separation (`enc:v2:`).
 */
export function encryptSecret(plaintext: string): string {
  // Step 1: Derive domain-separated 256-bit key and generate 96-bit random IV
  const key = getHkdfEncryptionKey()
  const iv = randomBytes(CRYPTO.AES_GCM_IV_BYTES)
  const cipher = createCipheriv("aes-256-gcm", key, iv)

  // Step 2: Encrypt UTF-8 plaintext and attach authentication tag
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ])
  const authTag = cipher.getAuthTag()

  return `enc:v2:${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`
}

/**
 * Decrypts data encrypted with `encryptSecret` (supports both `enc:v2:` HKDF and legacy v1 `iv:tag:ct`).
 */
export function decryptSecret(serialized: string): string {
  // Step 1: Handle versioned HKDF v2 payloads strictly (fail closed on tampering)
  if (serialized.startsWith("enc:v2:")) {
    const prefix = "enc:v2:"
    const parts = serialized.slice(prefix.length).split(":")
    if (
      parts.length !== CRYPTO.CIPHER_V2_PARTS ||
      !parts[0] ||
      !parts[1] ||
      !parts[2]
    ) {
      throw new Error("Malformed encrypted v2 secret payload")
    }
    const [ivHex, authTagHex, encryptedHex] = parts as [string, string, string]
    const decipher = createDecipheriv(
      "aes-256-gcm",
      getHkdfEncryptionKey(),
      Buffer.from(ivHex, "hex")
    )
    decipher.setAuthTag(Buffer.from(authTagHex, "hex"))
    return Buffer.concat([
      decipher.update(Buffer.from(encryptedHex, "hex")),
      decipher.final(),
    ]).toString("utf8")
  }

  // Step 2: Fall back to legacy v1 format (iv:tag:ct) or unencrypted legacy base32 secrets
  if (!serialized.includes(":")) {
    return serialized
  }

  const [ivHex, authTagHex, encryptedHex] = serialized.split(":")
  if (!ivHex || !authTagHex || !encryptedHex) {
    throw new Error("Malformed legacy encrypted secret payload")
  }

  const key = getLegacyEncryptionKey()
  const iv = Buffer.from(ivHex, "hex")
  const authTag = Buffer.from(authTagHex, "hex")
  const encrypted = Buffer.from(encryptedHex, "hex")

  const decipher = createDecipheriv("aes-256-gcm", key, iv)
  decipher.setAuthTag(authTag)

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ])

  return decrypted.toString("utf8")
}

/**
 * Password verification utilizing native Bun.password.
 */
export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  if (!password || !storedHash) {
    return false
  }

  try {
    return await Bun.password.verify(password, storedHash)
  } catch {
    return false
  }
}

export interface UserSessionTokenData {
  id: string
  username: string
  email: string | null
  passwordChangedAt?: Date | null
  permissions?: number[]
}

export interface ApiKeyTokenData {
  keyId: string
  id: string
  username: string
  email: string | null
  permissions?: number[]
  expiresAt?: Date | null
}

type JwtHelper = ReturnType<
  typeof createJwtPlugin
>["~Singleton"]["decorator"]["jwt"]

function createJwtPlugin(secret: string) {
  return jwt({
    name: "jwt",
    secret,
    alg: "HS256",
    exp: "365d",
  })
}

const jwtHelperCache = new Map<string, JwtHelper>()

/**
 * Returns a cached @elysia/jwt helper bound to the active JWT_SECRET.
 * Caches by secret value so production reuses one instance while tests that
 * rotate Bun.env.JWT_SECRET pick up the new secret cleanly.
 */
export function getJwtHelper(): JwtHelper {
  const secret = Bun.env.JWT_SECRET
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is required")
  }

  let helper = jwtHelperCache.get(secret)
  if (!helper) {
    const plugin = createJwtPlugin(secret) as unknown as {
      "~ext"?: { decorator?: { jwt?: JwtHelper } }
      decorator?: { jwt?: JwtHelper }
    }
    const resolved = plugin["~ext"]?.decorator?.jwt ?? plugin.decorator?.jwt
    if (!resolved) {
      throw new Error("Failed to initialize @elysia/jwt helper")
    }
    helper = resolved
    jwtHelperCache.set(secret, helper)
  }
  return helper
}

/**
 * Signs an arbitrary JWT payload using @elysia/jwt.
 */
export type JwtPayloadRecord = Record<
  string,
  string | number | boolean | null | undefined | string[] | number[]
>

export async function signJwtToken(
  payload: JwtPayloadRecord,
  exp?: string | number
): Promise<string> {
  const jwtHelper = getJwtHelper()
  return await jwtHelper.sign(exp !== undefined ? { ...payload, exp } : payload)
}

/**
 * Verifies a JWT token using @elysia/jwt, returning its payload or false.
 */
export async function verifyJwtToken(
  token: string
): Promise<Record<string, unknown> | false> {
  if (!token) return false
  const jwtHelper = getJwtHelper()
  return (await jwtHelper.verify(token)) as Record<string, unknown> | false
}

/**
 * Signs a standard JWT session token using @elysia/jwt (HS256).
 */
export async function signUserJwt(user: UserSessionTokenData): Promise<string> {
  const pwdChangedSeconds = user.passwordChangedAt
    ? Math.floor(user.passwordChangedAt.getTime() / TIME.MS_PER_SECOND)
    : null

  return await signJwtToken({
    id: user.id,
    username: user.username,
    email: user.email ?? "",
    passwordChangedAt: pwdChangedSeconds,
    permissions: user.permissions ?? [],
  })
}

/**
 * Signs an API key JWT token using @elysia/jwt (HS256).
 */
export async function signApiKeyJwt(data: ApiKeyTokenData): Promise<string> {
  const expSeconds = data.expiresAt
    ? Math.floor(data.expiresAt.getTime() / TIME.MS_PER_SECOND)
    : "3650d"

  return await signJwtToken(
    {
      type: "apikey",
      keyId: data.keyId,
      id: data.id,
      username: data.username,
      email: data.email ?? "",
      permissions: data.permissions ?? [],
    },
    expSeconds
  )
}

/**
 * Encrypts a private key using AES-256-GCM with a key derived
 * from the user's password via scrypt.
 */
export async function encryptPrivateKey(
  secretKey: Uint8Array | Buffer | string,
  password: string
): Promise<string> {
  const salt = randomBytes(CRYPTO.SALT_BYTES)
  const key = (await scryptAsync(
    password,
    salt,
    CRYPTO.AES_KEY_BYTES
  )) as Buffer
  const iv = randomBytes(CRYPTO.AES_GCM_IV_BYTES)

  const cipher = createCipheriv("aes-256-gcm", key, iv)
  const secretBuffer =
    typeof secretKey === "string"
      ? Buffer.from(secretKey, "utf8")
      : Buffer.from(secretKey)
  const encrypted = Buffer.concat([cipher.update(secretBuffer), cipher.final()])
  const authTag = cipher.getAuthTag()

  return `${salt.toString("hex")}:${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`
}

/**
 * Decrypts a private key previously encrypted with `encryptPrivateKey`.
 */
export async function decryptPrivateKey(
  encryptedPayload: string,
  password: string
): Promise<string> {
  const [saltHex, ivHex, authTagHex, encryptedHex] = encryptedPayload.split(":")
  if (!saltHex || !ivHex || !authTagHex || !encryptedHex) {
    throw new Error("Invalid encrypted private key format.")
  }

  const salt = Buffer.from(saltHex, "hex")
  const iv = Buffer.from(ivHex, "hex")
  const authTag = Buffer.from(authTagHex, "hex")
  const encrypted = Buffer.from(encryptedHex, "hex")

  const key = (await scryptAsync(
    password,
    salt,
    CRYPTO.AES_KEY_BYTES
  )) as Buffer
  const decipher = createDecipheriv("aes-256-gcm", key, iv)
  decipher.setAuthTag(authTag)

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ])

  return decrypted.toString("utf8")
}

/**
 * Generates a standard RSA-OAEP 2048-bit keypair and encrypts
 * the private key with the user's password using AES-256-GCM.
 */
export async function generateUserKeypair(
  password: string
): Promise<{ publicKey: string; encryptedPrivateKey: string }> {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: {
      type: "spki",
      format: "pem",
    },
    privateKeyEncoding: {
      type: "pkcs8",
      format: "pem",
    },
  })

  const encryptedPrivateKey = await encryptPrivateKey(privateKey, password)

  return {
    publicKey,
    encryptedPrivateKey,
  }
}
