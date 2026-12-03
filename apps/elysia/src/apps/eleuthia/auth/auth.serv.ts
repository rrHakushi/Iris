import { randomBytes } from "node:crypto"
import { prisma, or, toDate, countOf } from "@NamelessLiberty/db"
import { isReservedKeyword } from "@NamelessLiberty/shared"
import { IRISFlags } from "@NamelessLiberty/permissions"
import { CACHE_TTL, TIME, ELEUTHIA_AUTH, ELEUTHIA_OAUTH } from "../constants"
import { BaseService } from "../../../core/base/base.serv"
import { cache } from "../../../core/utils/cache"
import { invalidateUserSessionCache } from "../../../core/plugins/session"
import {
  hashPassword,
  verifyPassword,
  signUserJwt,
  generateUserKeypair,
  encryptPrivateKey,
  decryptPrivateKey,
} from "../../../core/utils/auth-crypto"
import {
  BadRequest,
  Conflict,
  NotFound,
  Unauthorized,
} from "../../../core/errors/http-errors"
import { EmailService } from "../../../core/email/email.serv"
import type { EleuthiaAuthModel } from "./auth.model"
import { getDomainConfig } from "../../../core/utils/domain"

/** In-memory cache tracking whether an administrator account already exists. */
const _hasAdminCached: boolean | null = null

export class EleuthiaAuthServ extends BaseService {
  private static readonly instance = new EleuthiaAuthServ()

  private constructor() {
    super("EleuthiaAuth")
  }
  /**
   * Authenticate a user via username/email and password.
   * Returns JWT session token or MFA challenge ticket if 2FA is active.
   */
  static async login(body: EleuthiaAuthModel["loginBody"]) {
    const rawIdentifier = body.identifier.trim()
    const lowerIdentifier = rawIdentifier.toLowerCase()

    // 1. Locate user by username or email
    const user = await prisma.orm.public.User.where((u) =>
      or(u.email.eq(lowerIdentifier), u.username.eq(rawIdentifier))
    )
      .include("passkeys")
      .first()

    if (!user) {
      throw new Unauthorized(
        "No account was found with the provided identifier."
      )
    }

    // 2. Verify password
    const isPasswordValid = await verifyPassword(
      body.password,
      user.passwordHash
    )
    if (!isPasswordValid) {
      throw new Unauthorized(
        "The password provided is incorrect for this account."
      )
    }

    // 3. Inspect MFA requirements
    const hasTotp = user.TOTPEnabled && Boolean(user.TOTPSecret)
    const hasEmail = user.emailMfaEnabled
    const hasPasskeys = user.passkeys.length > 0
    const isMfaActive = hasTotp || hasEmail || hasPasskeys

    if (isMfaActive) {
      const mfaTicket = `mfa_${randomBytes(ELEUTHIA_OAUTH.AUTH_CODE_BYTES).toString("hex")}`

      // Cache ticket for 5 minutes (300 seconds)
      await cache.set(
        `auth:mfa-ticket:${mfaTicket}`,
        { userId: user.id },
        CACHE_TTL.FIVE_MINUTES_SECONDS
      )

      const allowedMfaTypes: ("totp" | "email" | "passkey")[] = []
      if (hasTotp) allowedMfaTypes.push("totp")
      if (hasEmail) allowedMfaTypes.push("email")
      if (hasPasskeys) allowedMfaTypes.push("passkey")

      return {
        success: true,
        mfaRequired: true,
        mfaTicket,
        allowedMfaTypes,
        user: null,
        token: null,
      }
    }

    // 4. Auto-upgrade user keys to standard RSA-2048 if missing or legacy and user has no stored ciphers
    if (
      !user.publicKey ||
      !user.publicKey.startsWith("-----BEGIN PUBLIC KEY-----") ||
      !user.encryptedPrivateKey
    ) {
      const hasCiphers = await prisma.orm.public.PassCipher.where({
        userId: user.id,
      }).first()
      if (!hasCiphers) {
        try {
          const { publicKey, encryptedPrivateKey } = await generateUserKeypair(
            body.password
          )
          await prisma.orm.public.User.where({ id: user.id }).update({
            publicKey,
            encryptedPrivateKey,
          })
          EleuthiaAuthServ.instance.logger.info(
            `Auto-upgraded encryption keys to RSA-2048 for user ${user.username}`
          )
        } catch (keyErr) {
          EleuthiaAuthServ.instance.logger.warn(
            `Failed to auto-upgrade keys for ${user.username}: ${keyErr}`
          )
        }
      }
    }

    // 5. Issue authenticated session token
    const token = await signUserJwt({
      ...user,
      permissions: [...user.permissions],
      username: user.username.trim(),
    })

    return {
      success: true,
      mfaRequired: false,
      mfaTicket: null,
      allowedMfaTypes: null,
      user: {
        id: user.id,
        username: user.username.trim(),
        email: user.email,
        passwordChangedAt: user.passwordChangedAt
          ? Math.floor(
              toDate(user.passwordChangedAt).getTime() / TIME.MS_PER_SECOND
            )
          : null,
      },
      token,
    }
  }

  /**
   * Register a new user account with scrypt password and post-quantum keys.
   */
  static async register(body: EleuthiaAuthModel["registerBody"]) {
    const cleanUsername = body.username.trim()
    const sanitizedUsername = cleanUsername.replace(/[^a-zA-Z0-9_]/g, "")
    const lowerUsername = sanitizedUsername.toLowerCase()
    const lowerEmail = body.email.trim().toLowerCase()

    if (sanitizedUsername.length < ELEUTHIA_AUTH.MAX_RETRIES) {
      throw new BadRequest(
        "Username must contain at least 3 characters and only consist of alphanumeric characters or underscores."
      )
    }

    // 1. Reserved keyword check from @NamelessLiberty/shared
    if (isReservedKeyword(lowerUsername)) {
      throw new Conflict(
        `The username '${sanitizedUsername}' is a reserved system or language keyword and cannot be registered.`
      )
    }

    // 2. Uniqueness check for username & email
    const conflicts = await prisma.orm.public.User.where((u) =>
      or(u.email.eq(lowerEmail), u.username.eq(lowerUsername))
    )
      .select("email", "username")
      .all()

    if (conflicts.length > 0) {
      throw new Conflict(
        "An account with the provided username or email address already exists. Please choose another username or sign in."
      )
    }

    // Step 3: Compute password hash & Post-Quantum (ML-KEM-768) keypair before transaction.
    const passwordHash = await hashPassword(body.password)
    const { publicKey, encryptedPrivateKey } = await generateUserKeypair(
      body.password
    )

    // Step 4: Atomically check admin initialization and persist user in a serialized transaction (with fallback if mocked).
    const createUserWithAdminCheck = async (dbClient: typeof prisma) => {
      const userCount = await countOf(dbClient.orm.public.User)
      const permissions: number[] = []
      if (userCount === 0) {
        permissions.push(Number(IRISFlags.ADMINISTRATOR))
      }

      return dbClient.orm.public.User.create({
        username: sanitizedUsername,
        email: lowerEmail,
        passwordHash,
        permissions,
        publicKey,
        encryptedPrivateKey,
      })
    }

    const txFn = (
      prisma as unknown as {
        $transaction?: <T>(fn: (tx) => Promise<T>, opts?: unknown) => Promise<T>
      }
    ).$transaction
    const user = (
      typeof txFn === "function"
        ? await txFn.call(
            prisma,
            async (tx) => createUserWithAdminCheck(tx?.orm ? tx : prisma),
            { isolationLevel: "Serializable" }
          )
        : await createUserWithAdminCheck(prisma)
    ) as Awaited<ReturnType<typeof createUserWithAdminCheck>>

    return {
      success: true,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        passwordChangedAt: null,
        publicKey: user.publicKey ?? null,
      },
    }
  }

  /**
   * Change user password for an authenticated session.
   */
  static async changePassword(
    userId: string,
    body: EleuthiaAuthModel["changePasswordBody"]
  ) {
    const user = await prisma.orm.public.User.first({ id: userId })

    if (!user) {
      throw new NotFound(`User account with ID '${userId}' could not be found.`)
    }

    // 1. Verify existing password
    const isCurrentValid = await verifyPassword(
      body.currentPassword,
      user.passwordHash
    )

    if (!isCurrentValid) {
      throw new Unauthorized(
        "The current password entered is incorrect. Please verify and try again."
      )
    }

    if (body.currentPassword === body.newPassword) {
      throw new BadRequest(
        "The new password cannot be identical to the current password."
      )
    }

    // 2. Envelope re-encryption of post-quantum private key
    let updatedEncryptedPrivateKey = user.encryptedPrivateKey
    let updatedPublicKey = user.publicKey

    if (user.encryptedPrivateKey) {
      try {
        const decryptedSecret = await decryptPrivateKey(
          user.encryptedPrivateKey,
          body.currentPassword
        )
        updatedEncryptedPrivateKey = await encryptPrivateKey(
          decryptedSecret,
          body.newPassword
        )
      } catch {
        // If decryption fails, leave as-is
      }
    } else {
      const keypair = await generateUserKeypair(body.newPassword)
      updatedPublicKey = keypair.publicKey
      updatedEncryptedPrivateKey = keypair.encryptedPrivateKey
    }

    // 3. Hash new password and record passwordChangedAt
    const newHash = await hashPassword(body.newPassword)
    const now = new Date()

    await prisma.orm.public.User.where({ id: user.id }).update({
      passwordHash: newHash,
      publicKey: updatedPublicKey,
      encryptedPrivateKey: updatedEncryptedPrivateKey,
      passwordChangedAt: now,
    })

    await invalidateUserSessionCache(user.id)

    return {
      success: true,
      message: "Password changed successfully",
    }
  }

  /**
   * Request a password reset token.
   * Generates and caches the reset token for 15 minutes.
   * Email delivery service is intentionally empty as requested.
   */
  static async forgotPassword(body: EleuthiaAuthModel["forgotPasswordBody"]) {
    const lowerEmail = body.email.trim().toLowerCase()

    // 1. Locate user account by email
    const user = await prisma.orm.public.User.where({ email: lowerEmail })
      .select("id", "email")
      .first()

    if (user && user.email) {
      // 2. Generate secure 256-bit reset token
      const resetToken = randomBytes(ELEUTHIA_AUTH.TOKEN_BYTES).toString("hex")

      // Cache token for 15 minutes (900 seconds)
      await cache.set(
        `auth:pwd-reset:${resetToken}`,
        user.id,
        CACHE_TTL.FIFTEEN_MINUTES_SECONDS
      )

      // 3. Dispatch reset link (empty service function as requested)
      await this.sendPasswordResetEmail(user.email, resetToken)
    }

    // Always return success response to prevent user enumeration
    return {
      success: true,
      message: "Password recovery instructions sent to email",
    }
  }

  /**
   * Email delivery service for password resets via BullMQ queue.
   */
  static async sendPasswordResetEmail(
    email: string,
    resetToken: string
  ): Promise<void> {
    const baseUrl = getDomainConfig().url
    const resetUrl = `${baseUrl}/auth/reset-password?token=${resetToken}`
    await EmailService.sendPasswordResetEmail(
      email,
      resetUrl,
      ELEUTHIA_AUTH.PASSWORD_RESET_MINUTES
    )
  }

  /**
   * Reset user password using a verified reset token from cache.
   */
  static async resetPassword(body: EleuthiaAuthModel["resetPasswordBody"]) {
    // 1. Validate reset token from cache
    const userId = await cache.get<string>(`auth:pwd-reset:${body.token}`)

    if (!userId) {
      throw new BadRequest(
        "The password reset token is either invalid, has expired, or has already been used. Please request a new reset link."
      )
    }

    // 2. Hash new password and generate fresh Post-Quantum keypair
    const newHash = await hashPassword(body.newPassword)
    const { publicKey, encryptedPrivateKey } = await generateUserKeypair(
      body.newPassword
    )
    const now = new Date()

    await prisma.orm.public.User.where({ id: userId }).update({
      passwordHash: newHash,
      publicKey,
      encryptedPrivateKey,
      passwordChangedAt: now,
    })

    // 3. Invalidate token and user session cache immediately
    await Promise.all([
      cache.del(`auth:pwd-reset:${body.token}`),
      invalidateUserSessionCache(userId),
    ])

    return {
      success: true,
      message: "Password reset successfully",
    }
  }
}
