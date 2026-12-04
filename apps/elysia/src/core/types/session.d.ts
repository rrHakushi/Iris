// types for apps\elysia\src\core\plugins\session.ts

export interface SessionUser {
  id: string
  username: string
  email: string | null
  permissions: number[]
  passwordChangedAt: Date | null
}

interface CachedApiKeyRecord {
  hash: string
  expiresAt: Date | null
}
