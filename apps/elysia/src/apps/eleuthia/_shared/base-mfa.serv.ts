import { CACHE_TTL, ELEUTHIA_MFA } from "../constants"
import { BaseService } from "../../../core/base/base.serv"
import { BadRequest, Unauthorized } from "../../../core/errors/http-errors"
import { SessionServ } from "../../../core/services/session.serv"
import type { IssuedSessionPair } from "../../../core/services/session.serv"

export interface MfaTicketPayload {
  userId: string
  authMethod?: string
}

/**
 * Abstract base service for Eleuthia Multi-Factor Authentication flows (TOTP, Email 2FA, Backup Codes, Passkeys).
 * Centralizes MFA ticket validation, brute-force attempt throttling, ticket cleanup,
 * user cache invalidation, and server-backed Session issuance.
 */
export abstract class BaseMfaService extends BaseService {
  protected constructor(loggerName: string) {
    super(loggerName)
  }

  /**
   * Resolves an active MFA ticket payload from cache, or throws HTTP 401 when missing/expired.
   */
  protected async resolveMfaTicket(mfaTicket: string): Promise<MfaTicketPayload> {
    const ticketData = await this.cache.get<MfaTicketPayload>(`eleuthia:auth:mfa-ticket:${mfaTicket}`)
    if (!ticketData?.userId) {
      throw new Unauthorized("MFA challenge ticket is invalid or has expired. Please sign in again.")
    }
    return ticketData
  }

  /**
   * Increments failed MFA verification attempts for a ticket and invalidates it after `maxAttempts`.
   */
  protected async recordFailedMfaAttempt(mfaTicket: string, maxAttempts: number = ELEUTHIA_MFA.MAX_VERIFY_ATTEMPTS): Promise<void> {
    const attemptKey = `eleuthia:auth:mfa-ticket:attempts:${mfaTicket}`
    const attempts = (await this.cache.get<number>(attemptKey)) || 0

    if (attempts + 1 >= maxAttempts) {
      await this.cache.del(`eleuthia:auth:mfa-ticket:${mfaTicket}`)
      await this.cache.del(attemptKey)
      throw new BadRequest("Too many failed MFA verification attempts. Please sign in again.")
    }

    await this.cache.set(attemptKey, attempts + 1, CACHE_TTL.FIVE_MINUTES_SECONDS)
  }

  /**
   * Deletes an MFA ticket and its attempt counter after successful verification.
   */
  protected async clearMfaTicket(mfaTicket: string): Promise<void> {
    await this.cache.del(`eleuthia:auth:mfa-ticket:${mfaTicket}`)
    await this.cache.del(`eleuthia:auth:mfa-ticket:attempts:${mfaTicket}`)
  }

  /**
   * Invalidates cached user profile keys when MFA security state changes.
   */
  protected async invalidateUserMfaCache(userId: string): Promise<void> {
    await this.cache.del(`users:me:user:${userId}`)
    await this.cache.del(`user:${userId}`)
  }

  /**
   * Creates a server-backed Session + rotating refresh token after MFA completion.
   */
  protected async issueMfaSession(userId: string, request: Request, authMethod?: string): Promise<IssuedSessionPair> {
    return await SessionServ.createSession({
      userId,
      request,
      authMethod: authMethod ?? "password",
    })
  }
}
