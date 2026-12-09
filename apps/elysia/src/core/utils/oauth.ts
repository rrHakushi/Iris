import { API_URLS, OAUTH_BYTES, TOKEN_PREFIX } from "../../constants"
import { createHash, randomBytes, timingSafeEqual } from "node:crypto"

/**
 * Standard OIDC/OAuth2 compatibility scope names advertised in discovery metadata.
 * Under Eleuthia's "no scopes, everything accessible" policy, all authenticated tokens
 * have full access; scope strings are only echoed for client compatibility.
 */
export const OIDC_COMPAT_SCOPES = ["openid", "profile", "email", "offline_access"] as const

/**
 * Normalizes a requested scope string for OIDC compatibility (defaults to "openid profile email").
 */
export function normalizeRequestedScope(scopeString?: string | null): string {
  if (!scopeString || !scopeString.trim()) {
    return "openid profile email"
  }
  const parts = Array.from(
    new Set(
      scopeString
        .split(/[\s,]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
    )
  )
  return parts.length > 0 ? parts.join(" ") : "openid profile email"
}

export function scopeIncludesOpenId(scopeString?: string | null): boolean {
  if (!scopeString) return false
  return scopeString.split(/[\s,]+/).includes("openid")
}

/**
 * Generates a public Client ID for registered OAuth applications.
 */
export function generateClientId(): string {
  return `${TOKEN_PREFIX.OAUTH_CLIENT_ID}${randomBytes(OAUTH_BYTES.CLIENT_ID).toString("hex")}`
}

/**
 * Generates a secure random Client Secret.
 */
export function generateClientSecret(): string {
  return `${TOKEN_PREFIX.OAUTH_CLIENT_SECRET}${randomBytes(OAUTH_BYTES.CLIENT_SECRET).toString("base64url")}`
}

/**
 * Computes a SHA-256 digest of a client secret or token for database storage.
 */
export function hashClientSecret(secret: string): string {
  return createHash("sha256").update(secret.trim()).digest("hex")
}

/**
 * Constant-time comparison to verify a submitted client secret against the stored hash.
 */
export function verifyClientSecret(submittedSecret: string, storedHash: string): boolean {
  try {
    const submittedHash = hashClientSecret(submittedSecret)
    const a = Buffer.from(submittedHash, "hex")
    const b = Buffer.from(storedHash, "hex")
    if (a.length === 0 || a.length !== b.length) return false
    return timingSafeEqual(a, b)
  } catch {
    return false
  }
}

/**
 * Verifies RFC 7636 PKCE code verifier against code challenge.
 */
export function verifyPkceChallenge(codeVerifier: string, codeChallenge: string, method: "S256" | "plain" = "S256"): boolean {
  if (!codeVerifier || !codeChallenge) return false

  if (method === "plain") {
    return codeVerifier.trim() === codeChallenge.trim()
  }

  const hashed = createHash("sha256").update(codeVerifier.trim()).digest("base64url")

  return hashed === codeChallenge.trim()
}

/**
 * Generates an opaque, cryptographically secure bearer token or code with a custom prefix.
 */
export function generateSecureToken(prefix = "", bytes: number = OAUTH_BYTES.DEFAULT_TOKEN): string {
  return `${prefix}${randomBytes(bytes).toString("base64url")}`
}

/**
 * Resolves the server base URL for discovery metadata and issuer identification.
 */
export function getIssuerUrl(): string {
  const url = API_URLS.next
  if (!url) {
    throw new Error("Missing required environment variable: NEXT_PUBLIC_URL")
  }
  return url.replace(/\/+$/, "")
}
