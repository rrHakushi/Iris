import { generateOpaqueToken, sha256Hex } from "../../src/core/utils/auth-crypto"
import { setCachedData } from "../../src/core/utils/cache"
import { TOKEN_PREFIX } from "../../src/constants"
import type { SessionUser } from "../../src/core/types/session"

/**
 * Seeds Redis/memory cache with a valid opaque `eleuthia_ses_` token for unit tests
 * that mock `prisma.orm` without a `Session` table mock.
 */
export async function createTestSessionToken(user: { id: string; username: string; email?: string | null; permissions?: number[] }): Promise<string> {
  const token = generateOpaqueToken(TOKEN_PREFIX.SESSION_ACCESS, 24)
  const hash = sha256Hex(token)
  const sessionUser: SessionUser = {
    id: user.id,
    username: user.username.trim(),
    email: user.email ?? null,
    permissions: user.permissions ?? [],
  }

  await Promise.all([
    setCachedData(
      `eleuthia:session:at:${hash}`,
      {
        sessionId: `test-session-${user.id}`,
        userId: user.id,
        accessExpiresAtMs: Date.now() + 15 * 60 * 1000,
      },
      900
    ),
    setCachedData(`eleuthia:session:user:${user.id}`, sessionUser, 30),
  ])

  return token
}
