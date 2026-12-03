import { randomInt } from "node:crypto"
import { verify as verifyTotpCode } from "otplib"
import { prisma, toDate } from "@NamelessLiberty/db"
import { CACHE_TTL, ELEUTHIA_MFA, TIME } from "../constants"
import { BaseMfaService } from "../_shared/base-mfa.serv"
import { cache } from "../../../core/utils/cache"
import {
  verifyPassword,
  generateBackupCodes,
  decryptSecret,
  verifyBackupCode,
} from "../../../core/utils/auth-crypto"
import {
  BadRequest,
  NotFound,
  Unauthorized,
  TooManyRequests,
} from "../../../core/errors/http-errors"
import { EmailService } from "../../../core/email/email.serv"
import type { EleuthiaEmail2faModel } from "./email-2fa.model"

/**
 * Mask an email address for privacy in API responses (e.g. `al***e@example.com`).
 */
export function maskEmail(email: string): string {
  const [localPart, domain] = email.split("@")
  if (!domain || !localPart) return "***@***"

  if (localPart.length <= 2) {
    return `${localPart[0]}***@${domain}`
  }

  const firstChar = localPart[0]
  const lastChar = localPart[localPart.length - 1]
  return `${firstChar}***${lastChar}@${domain}`
}

export class EleuthiaEmail2faServ extends BaseMfaService {
  private static readonly instance = new EleuthiaEmail2faServ()

  private constructor() {
    super("EleuthiaEmail2faServ")
  }
  /**
   * Initiate Email 2FA setup for the authenticated user by generating
   * and emailing a 6-digit confirmation code.
   */
  static async setupEmail2fa(userId: string) {
    const user = await prisma.orm.public.User.where({ id: userId }).first()

    if (!user) {
      throw new NotFound(`User with ID '${userId}' was not found.`)
    }

    if (!user.email) {
      throw new BadRequest(
        "An email address must be associated with your account before enabling Email 2FA."
      )
    }

    if (user.emailMfaEnabled) {
      throw new BadRequest(
        "Email two-factor authentication is already enabled on this account."
      )
    }

    // Cooldown check (60 seconds)
    const cooldownActive = await cache.get<string>(
      `auth:email-2fa:cooldown:${user.id}`
    )
    if (cooldownActive) {
      throw new TooManyRequests(
        "Please wait a moment before requesting another verification code."
      )
    }

    // Generate cryptographically secure 6-digit numeric code
    const code = randomInt(
      ELEUTHIA_MFA.EMAIL_CODE_MIN,
      ELEUTHIA_MFA.EMAIL_CODE_MAX
    ).toString()

    // Cache pending setup for 10 minutes (600 seconds)
    await cache.set(
      `auth:email-2fa:setup:${user.id}`,
      { code, email: user.email },
      CACHE_TTL.TEN_MINUTES_SECONDS
    )

    // Set 60-second cooldown
    await cache.set(
      `auth:email-2fa:cooldown:${user.id}`,
      "1",
      CACHE_TTL.ONE_MINUTE_SECONDS
    )

    // Dispatch verification email via BullMQ / EmailService
    await EmailService.sendMfaVerificationEmail(
      user.email,
      code,
      ELEUTHIA_MFA.EMAIL_SETUP_EXPIRY_MINUTES
    )

    return {
      success: true,
      message: "Verification code sent to registered email",
      email: maskEmail(user.email),
    }
  }

  /**
   * Send or resend an email verification code.
   * Supports either:
   * 1. Login challenge: unauthenticated, provides `mfaTicket` in body.
   * 2. Logged-in setup resend: authenticated session.
   */
  private static async sendChallengeEmail2fa(mfaTicket: string) {
    const ticketData = await cache.get<{ userId: string }>(
      `auth:mfa-ticket:${mfaTicket}`
    )

    if (!ticketData || !ticketData.userId) {
      throw new BadRequest("Invalid or expired MFA session ticket.")
    }

    const user = await prisma.orm.public.User.where({ id: ticketData.userId })
      .select("id", "email", "emailMfaEnabled")
      .first()

    if (!user || !user.email) {
      throw new NotFound("User account or email address not found.")
    }

    if (!user.emailMfaEnabled) {
      throw new BadRequest("Email MFA is not enabled on this account.")
    }

    const cooldown = await cache.get<string>(
      `auth:email-2fa:cooldown:${user.id}`
    )
    if (cooldown) {
      throw new TooManyRequests(
        "Please wait a moment before requesting another verification code."
      )
    }

    const code = randomInt(
      ELEUTHIA_MFA.EMAIL_CODE_MIN,
      ELEUTHIA_MFA.EMAIL_CODE_MAX
    ).toString()

    // Cache login code for 5 minutes (300 seconds)
    await cache.set(
      `auth:mfa-email-code:${user.id}`,
      code,
      CACHE_TTL.FIVE_MINUTES_SECONDS
    )
    await cache.set(
      `auth:email-2fa:cooldown:${user.id}`,
      "1",
      CACHE_TTL.ONE_MINUTE_SECONDS
    )

    await EmailService.sendMfaVerificationEmail(
      user.email,
      code,
      ELEUTHIA_MFA.EMAIL_LOGIN_EXPIRY_MINUTES
    )

    return {
      success: true,
      message: "Verification code sent to registered email",
      email: maskEmail(user.email),
    }
  }

  static async sendEmail2fa(
    userId?: string | null,
    body?: EleuthiaEmail2faModel["sendBody"] | null
  ) {
    // 1. Unauthenticated Login Challenge Flow via mfaTicket
    if (body?.mfaTicket) {
      return this.sendChallengeEmail2fa(body.mfaTicket)
    }

    // 2. Authenticated Resend Setup Flow
    if (userId) {
      const user = await prisma.orm.public.User.where({ id: userId }).first()

      if (!user) {
        throw new NotFound(`User with ID '${userId}' was not found.`)
      }

      if (!user.email) {
        throw new BadRequest("No email address registered for this account.")
      }

      if (user.emailMfaEnabled) {
        throw new BadRequest(
          "Email two-factor authentication is already enabled on this account."
        )
      }

      const cooldown = await cache.get<string>(
        `auth:email-2fa:cooldown:${user.id}`
      )
      if (cooldown) {
        throw new TooManyRequests(
          "Please wait a moment before requesting another verification code."
        )
      }

      const code = randomInt(
        ELEUTHIA_MFA.EMAIL_CODE_MIN,
        ELEUTHIA_MFA.EMAIL_CODE_MAX
      ).toString()

      await cache.set(
        `auth:email-2fa:setup:${user.id}`,
        { code, email: user.email },
        CACHE_TTL.TEN_MINUTES_SECONDS
      )
      await cache.set(
        `auth:email-2fa:cooldown:${user.id}`,
        "1",
        CACHE_TTL.ONE_MINUTE_SECONDS
      )

      await EmailService.sendMfaVerificationEmail(
        user.email,
        code,
        ELEUTHIA_MFA.EMAIL_SETUP_EXPIRY_MINUTES
      )

      return {
        success: true,
        message: "Verification code sent to registered email",
        email: maskEmail(user.email),
      }
    }

    throw new Unauthorized(
      "Authentication required or valid mfaTicket required."
    )
  }

  /**
   * Verify 2FA email code.
   * Supports either:
   * 1. Login challenge: unauthenticated, provides `mfaTicket` and `code`.
   * 2. Setup verification: authenticated session, provides `code`.
   */
  private static async verifyMfaTicketLogin(
    mfaTicket: string,
    cleanCode: string
  ) {
    const ticketData = await cache.get<{ userId: string }>(
      `auth:mfa-ticket:${mfaTicket}`
    )

    if (!ticketData || !ticketData.userId) {
      throw new BadRequest("Invalid or expired MFA session ticket.")
    }

    const user = await prisma.orm.public.User.where({
      id: ticketData.userId,
    }).first()

    if (!user) {
      throw new NotFound("User account not found.")
    }

    const hasMfaActive =
      user.emailMfaEnabled || user.TOTPEnabled || user.backupCodes.length > 0
    if (!hasMfaActive) {
      throw new BadRequest(
        "Multi-factor authentication is not active on this account."
      )
    }

    let isVerified = false
    if (user.TOTPEnabled && user.TOTPSecret) {
      try {
        const secret = decryptSecret(user.TOTPSecret)
        const totpResult = await verifyTotpCode({
          token: cleanCode,
          secret,
          epochTolerance: 30,
        })
        if (totpResult?.valid) isVerified = true
      } catch {
        /* ignored */
      }
    }

    if (!isVerified && user.emailMfaEnabled) {
      const cachedCode = await cache.get<string>(
        `auth:mfa-email-code:${user.id}`
      )
      if (cachedCode && cachedCode === cleanCode) {
        isVerified = true
        await cache.del(`auth:mfa-email-code:${user.id}`)
      }
    }

    if (!isVerified && user.backupCodes && user.backupCodes.length > 0) {
      const matchedIndex = await verifyBackupCode(cleanCode, user.backupCodes)
      if (matchedIndex !== -1) {
        isVerified = true
        const updatedCodes = [...user.backupCodes]
        updatedCodes.splice(matchedIndex, 1)
        await prisma.orm.public.User.where({ id: user.id }).update({
          backupCodes: updatedCodes,
        })
      }
    }

    if (!isVerified) {
      const attemptKey = `auth:mfa-ticket:attempts:${mfaTicket}`
      const attempts = (await cache.get<number>(attemptKey)) || 0
      if (attempts >= ELEUTHIA_MFA.MAX_CODE_ATTEMPTS) {
        await cache.del(`auth:mfa-ticket:${mfaTicket}`)
        await cache.del(attemptKey)
        throw new Unauthorized(
          "Too many failed verification attempts. Please log in again."
        )
      }
      await cache.set(attemptKey, attempts + 1, CACHE_TTL.FIVE_MINUTES_SECONDS)
      throw new Unauthorized(
        `Invalid verification code. ${ELEUTHIA_MFA.MAX_CODE_ATTEMPTS - attempts} attempt(s) remaining.`
      )
    }

    await EleuthiaEmail2faServ.instance.clearMfaTicket(mfaTicket)
    const pwdChangedAt = toDate(user.passwordChangedAt)
    const token = await EleuthiaEmail2faServ.instance.issueMfaSessionToken({
      ...user,
      passwordChangedAt: pwdChangedAt,
    })

    return {
      success: true,
      message: "Successfully verified and logged in",
      token,
      user: {
        id: user.id,
        username: user.username.trim(),
        email: user.email,
        passwordChangedAt: pwdChangedAt
          ? Math.floor(pwdChangedAt.getTime() / TIME.MS_PER_SECOND)
          : null,
      },
    }
  }

  static async verifyEmail2fa(
    userId?: string | null,
    body?: EleuthiaEmail2faModel["verifyBody"]
  ) {
    if (!body || !body.code) {
      throw new BadRequest("Verification code is required.")
    }

    const cleanCode = body.code.trim()

    // 1. Unauthenticated Login Challenge Verification
    if (body.mfaTicket) {
      return await this.verifyMfaTicketLogin(body.mfaTicket, cleanCode)
    }

    // 2. Authenticated 2FA Setup Verification
    if (userId) {
      const user = await prisma.orm.public.User.where({ id: userId })
        .include("passkeys")
        .first()

      if (!user) {
        throw new NotFound(`User with ID '${userId}' was not found.`)
      }

      const cachedSetup = await cache.get<{ code: string; email: string }>(
        `auth:email-2fa:setup:${user.id}`
      )

      if (!cachedSetup) {
        throw new BadRequest(
          "Email 2FA setup session expired or was not initiated. Please request a new verification code."
        )
      }

      if (cachedSetup.code !== cleanCode) {
        throw new BadRequest("Invalid verification code.")
      }

      // Generate initial recovery backup codes if this is the first MFA method enabled
      let plainBackupCodes: string[] | undefined = undefined
      let hashedBackupCodes: string[] | undefined = undefined

      const otherMfaActive = user.TOTPEnabled || user.passkeys.length > 0
      if (!otherMfaActive && user.backupCodes.length === 0) {
        const generated = await generateBackupCodes()
        plainBackupCodes = generated.plain
        hashedBackupCodes = generated.hashed
      }

      await prisma.orm.public.User.where({ id: user.id }).update({
        emailMfaEnabled: true,
        ...(hashedBackupCodes ? { backupCodes: hashedBackupCodes } : {}),
      })

      // Clean up caches
      await cache.del(`auth:email-2fa:setup:${user.id}`)
      await cache.del(`users:me:user:${user.id}`)
      await cache.del(`user:${user.id}`)

      return {
        success: true,
        message: "Email two-factor authentication has been enabled",
        backupCodes: plainBackupCodes,
      }
    }

    throw new Unauthorized(
      "Authentication required or valid mfaTicket required."
    )
  }

  /**
   * Remove Email 2FA from account.
   * Requires an authenticated session. Optionally accepts a confirmation password or verification code.
   */
  static async deleteEmail2fa(
    userId: string,
    body?: EleuthiaEmail2faModel["deleteBody"] | null
  ) {
    const user = await prisma.orm.public.User.where({ id: userId })
      .include("passkeys")
      .first()

    if (!user) {
      throw new NotFound(`User with ID '${userId}' was not found.`)
    }

    if (!user.emailMfaEnabled) {
      throw new BadRequest(
        "Email two-factor authentication is not currently enabled on this account."
      )
    }

    // Enforce password confirmation to prevent unauthorized 2FA disablement
    if (user.passwordHash) {
      if (!body?.password) {
        throw new BadRequest(
          "Account password confirmation is required to disable Email 2FA."
        )
      }
      const isPasswordValid = await verifyPassword(
        body.password,
        user.passwordHash
      )
      if (!isPasswordValid) {
        throw new Unauthorized("Incorrect password confirmation.")
      }
    }

    const remainingMfa = user.TOTPEnabled || user.passkeys.length > 0

    await prisma.orm.public.User.where({ id: user.id }).update({
      emailMfaEnabled: false,
      ...(!remainingMfa ? { backupCodes: [] } : {}),
    })

    // Invalidate user cache
    await cache.del(`users:me:user:${user.id}`)
    await cache.del(`user:${user.id}`)

    return {
      success: true,
      message: "Email two-factor authentication has been disabled",
    }
  }
}
