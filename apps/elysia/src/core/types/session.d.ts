export interface SessionUser {
  id: string
  username: string
  email: string | null
  permissions: number[]
}

export type SessionAuthKind = "session" | "apikey" | "oauth"

export interface CachedSessionAccessRecord {
  sessionId: string
  userId: string
  accessExpiresAtMs: number
}

export interface CachedApiKeyRecord {
  keyId: string
  userId: string
}

export interface CachedOAuthTokenRecord {
  userId: string
  expiresAtMs: number
}
