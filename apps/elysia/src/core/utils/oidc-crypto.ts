import { createHash, createPrivateKey, createPublicKey, createSign } from "node:crypto"
import type { KeyObject } from "node:crypto"
import { TIME } from "../../constants"

interface CachedOidcKeypair {
  pem: string
  privateKey: KeyObject
  publicKey: KeyObject
  kid: string
  jwk: {
    kty: "RSA"
    use: "sig"
    alg: "RS256"
    kid: string
    n: string
    e: string
  }
}

let cachedKeypair: CachedOidcKeypair | null = null

function normalizePem(raw: string): string {
  return raw.replace(/\\n/g, "\n").trim()
}

function getOidcKeypair(): CachedOidcKeypair {
  const rawPem = Bun.env.OIDC_PRIVATE_KEY
  if (!rawPem) {
    throw new Error("OIDC_PRIVATE_KEY environment variable is required for OIDC id_token signing")
  }

  const pem = normalizePem(rawPem)
  if (cachedKeypair && cachedKeypair.pem === pem) {
    return cachedKeypair
  }

  const privateKey = createPrivateKey({ key: pem, format: "pem" })
  const publicKey = createPublicKey(privateKey)
  const exportedJwk = publicKey.export({ format: "jwk" }) as { kty?: string; n?: string; e?: string }

  if (exportedJwk.kty !== "RSA" || !exportedJwk.n || !exportedJwk.e) {
    throw new Error("OIDC_PRIVATE_KEY must be an RSA private key (RSA-2048 or larger)")
  }

  // RFC 7638 canonical JWK thumbprint for deterministic `kid`
  const thumbprintInput = JSON.stringify({
    e: exportedJwk.e,
    kty: exportedJwk.kty,
    n: exportedJwk.n,
  })
  const kid = createHash("sha256").update(thumbprintInput).digest("base64url")

  cachedKeypair = {
    pem,
    privateKey,
    publicKey,
    kid,
    jwk: {
      kty: "RSA",
      use: "sig",
      alg: "RS256",
      kid,
      n: exportedJwk.n,
      e: exportedJwk.e,
    },
  }

  return cachedKeypair
}

export interface OidcIdTokenClaims {
  iss: string
  sub: string
  aud: string
  expSeconds: number
  nonce?: string | null
  authTime?: number
  name?: string
  preferred_username?: string
  email?: string | null
  email_verified?: boolean
  picture?: string | null
}

/**
 * Signs an OpenID Connect `id_token` using RS256 and `OIDC_PRIVATE_KEY`.
 */
export function signOidcIdToken(claims: OidcIdTokenClaims): string {
  const { privateKey, kid } = getOidcKeypair()
  const nowSeconds = Math.floor(Date.now() / TIME.MS_PER_SECOND)

  const header = {
    alg: "RS256",
    typ: "JWT",
    kid,
  }

  const payload: Record<string, unknown> = {
    iss: claims.iss,
    sub: claims.sub,
    aud: claims.aud,
    iat: nowSeconds,
    exp: claims.expSeconds,
    auth_time: claims.authTime ?? nowSeconds,
  }

  if (claims.nonce) payload.nonce = claims.nonce
  if (claims.name !== undefined) payload.name = claims.name
  if (claims.preferred_username !== undefined) payload.preferred_username = claims.preferred_username
  if (claims.email !== undefined) {
    payload.email = claims.email
    payload.email_verified = Boolean(claims.email_verified ?? claims.email)
  }
  if (claims.picture) payload.picture = claims.picture

  const encodedHeader = Buffer.from(JSON.stringify(header)).toString("base64url")
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url")
  const signingInput = `${encodedHeader}.${encodedPayload}`

  const signer = createSign("RSA-SHA256")
  signer.update(signingInput)
  signer.end()
  const signature = signer.sign(privateKey).toString("base64url")

  return `${signingInput}.${signature}`
}

/**
 * Returns the public JSON Web Key Set (`/.well-known/jwks.json`) for verifying Eleuthia OIDC `id_token`s.
 */
export function getJwksDocument() {
  const { jwk } = getOidcKeypair()
  return {
    keys: [jwk],
  }
}
