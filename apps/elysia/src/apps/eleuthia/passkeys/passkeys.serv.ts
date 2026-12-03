import {
  generateRegistrationOptions,
  generateAuthenticationOptions,
  verifyRegistrationResponse,
  verifyAuthenticationResponse,
} from "@simplewebauthn/server"
import { prisma, countOf, or, toDate } from "@NamelessLiberty/db"
import { CACHE_TTL, TIME, ELEUTHIA_LIMITS, PAGINATION } from "../constants"
import { BaseMfaService } from "../_shared/base-mfa.serv"
import { cache } from "../../../core/utils/cache"
import { generateBackupCodes } from "../../../core/utils/auth-crypto"
import { BadRequest, NotFound } from "../../../core/errors/http-errors"
import type { EleuthiaPasskeysModel } from "./passkeys.model"
import { getDomainConfig } from "../../../core/utils/domain"

function getOriginAndRpId(request: Request) {
  const domainConfig = getDomainConfig()
  const originHeader =
    request.headers.get("origin") || request.headers.get("referer")
  const allowedOrigins = new Set<string>()

  allowedOrigins.add(domainConfig.origin)
  if (
    domainConfig.hostname === "localhost" ||
    domainConfig.hostname === "127.0.0.1"
  ) {
    allowedOrigins.add("http://localhost:3000")
    allowedOrigins.add("http://127.0.0.1:3000")
    allowedOrigins.add("http://localhost:4000")
  }

  if (originHeader) {
    try {
      const u = new URL(originHeader)
      allowedOrigins.add(`${u.protocol}//${u.host}`)
    } catch {
      /* ignored */
    }
  }

  return {
    expectedOrigin: Array.from(allowedOrigins),
    rpID: domainConfig.rpId,
  }
}

type PasskeyTransports = NonNullable<
  NonNullable<
    Parameters<typeof generateRegistrationOptions>[0]["excludeCredentials"]
  >[number]["transports"]
>

export class EleuthiaPasskeysServ extends BaseMfaService {
  private static readonly instance = new EleuthiaPasskeysServ()

  private constructor() {
    super("EleuthiaPasskeysServ")
  }
  /**
   * List registered passkeys for the user with pagination (10 per page default).
   */
  static async listPasskeys(
    userId: string,
    query: { page?: number; limit?: number } = {}
  ) {
    const page = Math.max(1, Number(query.page) || 1)
    const limit = Math.max(
      1,
      Math.min(
        PAGINATION.MAX_LIMIT,
        Number(query.limit) || ELEUTHIA_LIMITS.MIN_LIST_LIMIT
      )
    )
    const skip = (page - 1) * limit

    const [total, passkeys] = await Promise.all([
      countOf(prisma.orm.public.Passkey.where({ userId })),
      prisma.orm.public.Passkey.where({ userId })
        .orderBy((pk) => pk.createdAt.desc())
        .offset(skip)
        .limit(limit)
        .select("id", "name", "createdAt", "transports")
        .all(),
    ])

    return {
      success: true,
      total,
      page,
      limit,
      passkeys: passkeys.map((pk) => ({
        id: pk.id,
        name: pk.name,
        createdAt: toDate(pk.createdAt).toISOString(),
        transports: [...pk.transports],
      })),
    }
  }

  /**
   * Generate WebAuthn passkey registration options challenge.
   */
  static async createRegistrationChallenge(userId: string, request: Request) {
    const user = await prisma.orm.public.User.where({ id: userId })
      .include("passkeys")
      .first()

    if (!user) {
      throw new NotFound(`User with ID '${userId}' was not found.`)
    }

    const { rpID } = getOriginAndRpId(request)

    const options = await generateRegistrationOptions({
      rpName: "IRIS",
      rpID,
      userID: new Uint8Array(Buffer.from(user.id)),
      userName: user.username,
      userDisplayName: user.username,
      excludeCredentials: user.passkeys.map((pk) => ({
        id: pk.id,
        type: "public-key" as const,
        transports: pk.transports as PasskeyTransports,
      })),
      authenticatorSelection: {
        residentKey: "preferred",
        userVerification: "preferred",
      },
      attestationType: "none",
    })

    // Cache challenge for 5 minutes (300 seconds)
    await cache.set(
      `auth:passkey-reg:${user.id}`,
      options.challenge,
      CACHE_TTL.FIVE_MINUTES_SECONDS
    )

    return options
  }

  /**
   * Generate WebAuthn passkey authentication/login options challenge.
   */
  static async createLoginChallenge(
    body?: { identifier?: string },
    request?: Request
  ) {
    const { rpID } = getOriginAndRpId(
      request || new Request("http://localhost")
    )

    let allowCredentials:
      | Parameters<typeof generateAuthenticationOptions>[0]["allowCredentials"]
      | undefined = undefined

    if (body?.identifier) {
      const rawIdentifier = body.identifier.trim()
      const lowerIdentifier = rawIdentifier.toLowerCase()

      const user = await prisma.orm.public.User.where((u) =>
        or(u.email.eq(lowerIdentifier), u.username.eq(rawIdentifier))
      )
        .include("passkeys")
        .first()

      if (user && user.passkeys.length > 0) {
        allowCredentials = user.passkeys.map((pk) => ({
          id: pk.id,
          type: "public-key" as const,
          transports: pk.transports as PasskeyTransports,
        }))
      }
    }

    const options = await generateAuthenticationOptions({
      rpID,
      allowCredentials,
      userVerification: "preferred",
    })

    await cache.set(
      `auth:passkey-auth:${options.challenge}`,
      options.challenge,
      CACHE_TTL.FIVE_MINUTES_SECONDS
    )

    return {
      challenge: options.challenge,
      rpId: options.rpId ?? rpID,
      allowCredentials: options.allowCredentials?.map((cred) => ({
        id: cred.id,
        type: "public-key" as const,
        transports: cred.transports,
      })),
      timeout: options.timeout ?? TIME.MS_PER_MINUTE,
      userVerification: options.userVerification,
    }
  }

  /**
   * Verify WebAuthn passkey authentication/login assertion response.
   */
  private static async verifyAssertionWithCounterFallback(params: {
    response: Parameters<typeof verifyAuthenticationResponse>[0]["response"]
    expectedChallenge: string
    expectedOrigin: string | string[]
    rpID: string
    passkey: {
      id: string
      publicKey: string
      counter: number
      transports: unknown
    }
  }) {
    try {
      return await verifyAuthenticationResponse({
        response: params.response,
        expectedChallenge: params.expectedChallenge,
        expectedOrigin: params.expectedOrigin,
        expectedRPID: params.rpID,
        credential: {
          id: params.passkey.id,
          publicKey: Buffer.from(params.passkey.publicKey, "base64url"),
          counter: params.passkey.counter,
          transports: params.passkey.transports as PasskeyTransports,
        },
      })
    } catch (err: unknown) {
      if (
        err instanceof Error &&
        err.message.includes("was lower than expected")
      ) {
        try {
          return await verifyAuthenticationResponse({
            response: params.response,
            expectedChallenge: params.expectedChallenge,
            expectedOrigin: params.expectedOrigin,
            expectedRPID: params.rpID,
            credential: {
              id: params.passkey.id,
              publicKey: Buffer.from(params.passkey.publicKey, "base64url"),
              counter: 0,
              transports: params.passkey.transports as PasskeyTransports,
            },
          })
        } catch (retryErr: unknown) {
          throw new BadRequest(
            retryErr instanceof Error
              ? retryErr.message
              : "Passkey assertion verification failed"
          )
        }
      }
      throw new BadRequest(
        err instanceof Error
          ? err.message
          : "Passkey assertion verification failed"
      )
    }
  }

  static async verifyLogin(
    body: {
      passkeyResponse: Parameters<
        typeof verifyAuthenticationResponse
      >[0]["response"]
    },
    request: Request
  ) {
    if (!body?.passkeyResponse) {
      throw new BadRequest("Missing passkey response payload.")
    }

    const resp = body.passkeyResponse
    const credentialId = resp.id || resp.rawId
    if (!credentialId) {
      throw new BadRequest("Missing passkey credential ID.")
    }

    const passkey = await prisma.orm.public.Passkey.where({ id: credentialId })
      .include("user")
      .first()

    if (!passkey || !passkey.user) {
      throw new NotFound("Passkey credential not recognized on this server.")
    }

    const clientDataJSONB64 = resp.response?.clientDataJSON
    if (!clientDataJSONB64) {
      throw new BadRequest("Missing clientDataJSON in passkey assertion.")
    }

    let clientDataJSONString: string
    try {
      clientDataJSONString = Buffer.from(
        clientDataJSONB64,
        "base64url"
      ).toString("utf8")
    } catch {
      clientDataJSONString = Buffer.from(clientDataJSONB64, "base64").toString(
        "utf8"
      )
    }

    let clientDataObj: { challenge?: string }
    try {
      clientDataObj = JSON.parse(clientDataJSONString)
    } catch {
      throw new BadRequest("Invalid clientDataJSON format.")
    }

    const challenge = clientDataObj.challenge
    if (!challenge) {
      throw new BadRequest("Missing challenge in clientDataJSON.")
    }

    const expectedChallenge = await cache.get<string>(
      `auth:passkey-auth:${challenge}`
    )
    if (!expectedChallenge) {
      throw new BadRequest(
        "Passkey authentication challenge expired or not found. Please try again."
      )
    }

    const { expectedOrigin, rpID } = getOriginAndRpId(request)

    const verification = await this.verifyAssertionWithCounterFallback({
      response: resp,
      expectedChallenge,
      expectedOrigin,
      rpID,
      passkey,
    })

    if (!verification.verified) {
      throw new BadRequest("Passkey authentication verification failed.")
    }

    const newCounter =
      verification.authenticationInfo?.newCounter ?? passkey.counter
    await prisma.orm.public.Passkey.where({ id: passkey.id }).update({
      counter: Math.max(passkey.counter, newCounter),
    })

    await cache.del(`auth:passkey-auth:${challenge}`)

    // Issue authenticated JWT session token via BaseMfaService
    const pwdChangedAt = toDate(passkey.user.passwordChangedAt)
    const token = await EleuthiaPasskeysServ.instance.issueMfaSessionToken({
      ...passkey.user,
      passwordChangedAt: pwdChangedAt,
    })

    return {
      success: true,
      token,
      user: {
        id: passkey.user.id,
        username: passkey.user.username,
        email: passkey.user.email,
        passwordChangedAt: pwdChangedAt
          ? Math.floor(pwdChangedAt.getTime() / TIME.MS_PER_SECOND)
          : null,
      },
    }
  }

  /**
   * Verify WebAuthn registration response and save new passkey.
   */
  static async verifyRegistration(
    userId: string,
    body: EleuthiaPasskeysModel["verifyBody"],
    request: Request
  ) {
    const user = await prisma.orm.public.User.where({ id: userId })
      .include("passkeys")
      .first()

    if (!user) {
      throw new NotFound(`User with ID '${userId}' was not found.`)
    }

    // 1. Retrieve challenge from cache
    const expectedChallenge = await cache.get<string>(
      `auth:passkey-reg:${user.id}`
    )
    if (!expectedChallenge) {
      throw new BadRequest(
        "Passkey registration challenge expired or not initiated."
      )
    }

    const { expectedOrigin, rpID } = getOriginAndRpId(request)

    // 2. Verify WebAuthn registration response
    let verification
    try {
      verification = await verifyRegistrationResponse({
        response: body.passkeyResponse as Parameters<
          typeof verifyRegistrationResponse
        >[0]["response"],
        expectedChallenge,
        expectedOrigin,
        expectedRPID: rpID,
      })
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Passkey registration verification error"
      throw new BadRequest(msg)
    }

    if (!verification.verified || !verification.registrationInfo) {
      throw new BadRequest("Passkey registration verification failed.")
    }

    const {
      id: credentialID,
      publicKey: credentialPublicKey,
      counter,
      transports,
    } = verification.registrationInfo.credential

    // 3. Generate initial backup codes if this is user's first 2FA setup
    let backupCodes: string[] | undefined = undefined
    const isOtherMfaActive = user.TOTPEnabled || user.emailMfaEnabled
    if (!isOtherMfaActive && user.backupCodes.length === 0) {
      const generated = await generateBackupCodes()
      await prisma.orm.public.User.where({ id: user.id }).update({
        backupCodes: generated.hashed,
      })
      backupCodes = generated.plain
    }

    // 4. Persist passkey in database
    await prisma.orm.public.Passkey.create({
      id: credentialID,
      publicKey: Buffer.from(credentialPublicKey).toString("base64url"),
      counter,
      transports: transports ?? body.passkeyResponse.response?.transports ?? [],
      name: (body.name || "").trim() || "Passkey",
      userId: user.id,
    })

    // 5. Clean up cached challenge and user cache
    await cache.del(`auth:passkey-reg:${user.id}`)
    await cache.del(`users:me:user:${user.id}`)
    await cache.del(`user:${user.id}`)

    return {
      success: true,
      message: "Passkey registered successfully",
      backupCodes,
    }
  }

  /**
   * Delete a registered passkey belonging to the user.
   */
  static async deletePasskey(userId: string, passkeyId: string) {
    const passkey = await prisma.orm.public.Passkey.where({
      id: passkeyId,
      userId,
    }).first()

    if (!passkey) {
      throw new NotFound(`Passkey with ID '${passkeyId}' was not found.`)
    }

    await prisma.orm.public.Passkey.where({ id: passkey.id }).delete()

    // Check remaining MFA methods
    const remainingUser = await prisma.orm.public.User.where({ id: userId })
      .include("passkeys")
      .first()

    if (remainingUser) {
      const remainingMfa =
        remainingUser.TOTPEnabled ||
        remainingUser.emailMfaEnabled ||
        remainingUser.passkeys.length > 0

      if (!remainingMfa && remainingUser.backupCodes.length > 0) {
        await prisma.orm.public.User.where({ id: userId }).update({
          backupCodes: [],
        })
      }
    }

    await cache.del(`users:me:user:${userId}`)
    await cache.del(`user:${userId}`)

    return {
      success: true,
      message: `Passkey '${passkeyId}' deleted successfully.`,
    }
  }
}
