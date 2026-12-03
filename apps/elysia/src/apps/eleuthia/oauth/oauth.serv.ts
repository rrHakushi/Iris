import { ELEUTHIA_OAUTH, TIME } from "../constants"
import { prisma, or, toDate } from "@NamelessLiberty/db"
import { BaseService } from "../../../core/base/base.serv"
import {
  SUPPORTED_SCOPES,
  parseScopes,
  generateClientId,
  generateClientSecret,
  hashClientSecret,
  verifyClientSecret,
  verifyPkceChallenge,
  generateSecureToken,
  getIssuerUrl,
} from "../../../core/utils/oauth"
import {
  BadRequest,
  NotFound,
  Unauthorized,
} from "../../../core/errors/http-errors"
import type { SessionUser } from "../../../core/plugins/session"
import type { EleuthiaOAuthModel } from "./oauth.model"

function assertSafeOAuthRedirectUri(rawUri: string): URL {
  let parsed: URL
  try {
    parsed = new URL(rawUri)
  } catch {
    throw new BadRequest("Invalid redirect_uri format.")
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new BadRequest("redirect_uri must use http or https protocol.")
  }
  return parsed
}

export abstract class EleuthiaOAuthServ extends BaseService {
  /**
   * RFC 8414 & OpenID Connect Discovery document.
   */
  static getOpenIdConfiguration() {
    const issuer = getIssuerUrl()
    return {
      issuer,
      authorization_endpoint: `${issuer}/eleuthia/oauth/authorize`,
      token_endpoint: `${issuer}/eleuthia/oauth/token`,
      userinfo_endpoint: `${issuer}/eleuthia/oauth/userinfo`,
      revocation_endpoint: `${issuer}/eleuthia/oauth/revoke`,
      introspection_endpoint: `${issuer}/eleuthia/oauth/introspect`,
      registration_endpoint: `${issuer}/eleuthia/oauth/register`,
      scopes_supported: [...SUPPORTED_SCOPES],
      response_types_supported: ["code"],
      grant_types_supported: [
        "authorization_code",
        "refresh_token",
        "client_credentials",
      ],
      token_endpoint_auth_methods_supported: [
        "client_secret_basic",
        "client_secret_post",
        "none",
      ],
      code_challenge_methods_supported: ["S256", "plain"],
    }
  }

  /**
   * RFC 8414 OAuth 2.0 Authorization Server Metadata.
   */
  static getOAuthAuthorizationServerMetadata() {
    const issuer = getIssuerUrl()
    return {
      issuer,
      authorization_endpoint: `${issuer}/eleuthia/oauth/authorize`,
      token_endpoint: `${issuer}/eleuthia/oauth/token`,
      revocation_endpoint: `${issuer}/eleuthia/oauth/revoke`,
      introspection_endpoint: `${issuer}/eleuthia/oauth/introspect`,
      registration_endpoint: `${issuer}/eleuthia/oauth/register`,
      scopes_supported: [...SUPPORTED_SCOPES],
      response_types_supported: ["code"],
      grant_types_supported: [
        "authorization_code",
        "refresh_token",
        "client_credentials",
      ],
      code_challenge_methods_supported: ["S256", "plain"],
    }
  }

  /**
   * Validate and retrieve client details for authorization prompt.
   */
  static async getAuthorize(
    query: EleuthiaOAuthModel["authorizeQuery"],
    sessionUser: SessionUser | null
  ) {
    const {
      client_id: clientId,
      redirect_uri: redirectUri,
      scope,
      state,
    } = query

    // Step 1: Reject non-http/https redirect URIs (e.g. javascript:, data:) before client lookup/rendering.
    assertSafeOAuthRedirectUri(redirectUri)

    const client = await prisma.orm.public.OAuthClient.where({
      clientId,
    }).first()

    if (!client) {
      throw new NotFound(`OAuth application '${clientId}' was not found.`)
    }

    // Validate redirect URI against registered list if configured
    if (
      client.redirectUris.length > 0 &&
      !client.redirectUris.includes(redirectUri)
    ) {
      throw new BadRequest(
        `The redirect URI '${redirectUri}' is not registered for this client application.`
      )
    }

    const requestedScopes = parseScopes(scope)

    return {
      success: true,
      client: {
        id: client.id,
        clientId: client.clientId,
        name: client.name,
        description: client.description,
        logoUrl: client.logoUrl,
        websiteUrl: client.websiteUrl,
        isPublic: client.isPublic,
        isTrusted: client.isTrusted,
      },
      requestedScopes,
      redirectUri,
      state: state || null,
      currentUser: sessionUser
        ? {
            id: sessionUser.id,
            username: sessionUser.username,
            email: sessionUser.email,
          }
        : null,
    }
  }

  /**
   * Process user consent and issue a single-use authorization code.
   */
  static async postAuthorize(
    body: EleuthiaOAuthModel["authorizeBody"],
    sessionUser: SessionUser
  ) {
    const {
      client_id: clientId,
      redirect_uri: redirectUri,
      scope,
      state,
      code_challenge: codeChallenge,
      code_challenge_method: codeChallengeMethod,
    } = body

    // Step 1: Reject non-http/https redirect URIs before persisting code or building callback URL.
    const parsedUrl = assertSafeOAuthRedirectUri(redirectUri)

    const client = await prisma.orm.public.OAuthClient.where({
      clientId,
    }).first()

    if (!client) {
      throw new NotFound(`OAuth application '${clientId}' was not found.`)
    }

    if (
      client.redirectUris.length > 0 &&
      !client.redirectUris.includes(redirectUri)
    ) {
      throw new BadRequest(
        `The redirect URI '${redirectUri}' is not registered for this client application.`
      )
    }

    const requestedScopes = parseScopes(scope)

    // Record user consent for this client
    const existingConsent = await prisma.orm.public.OAuthConsent.where({
      userId: sessionUser.id,
      clientId: client.id,
    }).first()

    if (existingConsent) {
      await prisma.orm.public.OAuthConsent.where({
        id: existingConsent.id,
      }).update({
        scopes: requestedScopes,
      })
    } else {
      await prisma.orm.public.OAuthConsent.create({
        userId: sessionUser.id,
        clientId: client.id,
        scopes: requestedScopes,
      })
    }

    // Generate single-use authorization code (10 minutes TTL)
    const authCode = generateSecureToken(
      "iris_code_",
      ELEUTHIA_OAUTH.AUTH_CODE_BYTES
    )
    const expiresAt = new Date(Date.now() + ELEUTHIA_OAUTH.AUTH_CODE_TTL_MS)

    await prisma.orm.public.OAuthAuthorizationCode.create({
      code: authCode,
      clientId: client.id,
      userId: sessionUser.id,
      redirectUri,
      scopes: requestedScopes,
      codeChallenge: codeChallenge || null,
      codeChallengeMethod: codeChallengeMethod || "S256",
      expiresAt,
    })

    // Step 2: Construct callback redirect URI safely using validated URL object.
    parsedUrl.searchParams.set("code", authCode)
    if (state) {
      parsedUrl.searchParams.set("state", state)
    }
    const redirectUrl = parsedUrl.toString()

    return {
      success: true,
      code: authCode,
      redirectUrl,
      state: state || null,
    }
  }

  /**
   * RFC 6749 Token Endpoint: Exchange authorization code or refresh token.
   */
  private static async handleAuthorizationCodeGrant(
    body: EleuthiaOAuthModel["tokenBody"],
    effectiveClientSecret?: string
  ) {
    const {
      code,
      redirect_uri: redirectUri,
      code_verifier: codeVerifier,
    } = body
    if (!code) {
      throw new BadRequest("Missing required 'code' parameter.")
    }

    const authCode = await prisma.orm.public.OAuthAuthorizationCode.where({
      code,
    })
      .include("client")
      .include("user")
      .first()

    if (!authCode) {
      throw new BadRequest("Invalid or expired authorization code.")
    }
    if (authCode.usedAt !== null) {
      await prisma.orm.public.OAuthAccessToken.where({
        clientId: authCode.clientId,
        userId: authCode.userId,
      }).updateAll({ revokedAt: new Date() })
      throw new BadRequest(
        "Authorization code already used. Potential replay detected."
      )
    }
    if (toDate(authCode.expiresAt).getTime() < Date.now()) {
      throw new BadRequest("Authorization code has expired.")
    }
    if (authCode.redirectUri && authCode.redirectUri !== redirectUri) {
      throw new BadRequest(
        "The redirect_uri provided does not match the authorization request."
      )
    }
    if (authCode.codeChallenge) {
      if (!codeVerifier) {
        throw new BadRequest(
          "Missing 'code_verifier' required for PKCE verification."
        )
      }
      const method =
        (authCode.codeChallengeMethod as "S256" | "plain") || "S256"
      if (!verifyPkceChallenge(codeVerifier, authCode.codeChallenge, method)) {
        throw new BadRequest(
          "PKCE verification failed: code_verifier does not match challenge."
        )
      }
    }
    if (!authCode.client.isPublic && authCode.client.clientSecret) {
      if (
        !effectiveClientSecret ||
        !verifyClientSecret(effectiveClientSecret, authCode.client.clientSecret)
      ) {
        throw new Unauthorized("Client authentication failed.")
      }
    }

    await prisma.orm.public.OAuthAuthorizationCode.where({
      id: authCode.id,
    }).update({ usedAt: new Date() })

    const accessToken = generateSecureToken(
      "iris_at_",
      ELEUTHIA_OAUTH.ACCESS_TOKEN_BYTES
    )
    const refreshToken = generateSecureToken(
      "iris_rt_",
      ELEUTHIA_OAUTH.REFRESH_TOKEN_BYTES
    )
    await Promise.all([
      prisma.orm.public.OAuthAccessToken.create({
        token: accessToken,
        clientId: authCode.clientId,
        userId: authCode.userId,
        scopes: authCode.scopes,
        expiresAt: new Date(Date.now() + ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_MS),
      }),
      prisma.orm.public.OAuthRefreshToken.create({
        token: refreshToken,
        clientId: authCode.clientId,
        userId: authCode.userId,
        scopes: authCode.scopes,
        expiresAt: new Date(Date.now() + ELEUTHIA_OAUTH.REFRESH_TOKEN_TTL_MS),
      }),
    ])

    return {
      access_token: accessToken,
      token_type: "Bearer" as const,
      expires_in: ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_SECONDS,
      refresh_token: refreshToken,
      scope: authCode.scopes.join(" "),
    }
  }

  private static parseBasicAuthHeader(authHeader?: string | null): {
    clientId?: string
    clientSecret?: string
  } {
    if (!authHeader || !authHeader.startsWith("Basic ")) return {}
    try {
      const decoded = Buffer.from(
        authHeader.slice("Basic ".length).trim(),
        "base64"
      ).toString("utf-8")
      const [u, p] = decoded.split(":")
      return { clientId: u || undefined, clientSecret: p || undefined }
    } catch {
      return {}
    }
  }

  private static async handleRefreshTokenGrant(
    body: EleuthiaOAuthModel["tokenBody"]
  ) {
    const { refresh_token: refreshToken } = body
    if (!refreshToken) {
      throw new BadRequest("Missing 'refresh_token' parameter.")
    }

    const tokenRecord = await prisma.orm.public.OAuthRefreshToken.where({
      token: refreshToken,
    })
      .include("client")
      .first()

    if (
      !tokenRecord ||
      tokenRecord.revokedAt ||
      toDate(tokenRecord.expiresAt).getTime() < Date.now()
    ) {
      throw new BadRequest("Invalid, expired, or revoked refresh token.")
    }

    const newAccessToken = generateSecureToken(
      "iris_at_",
      ELEUTHIA_OAUTH.ACCESS_TOKEN_BYTES
    )
    const newRefreshToken = generateSecureToken(
      "iris_rt_",
      ELEUTHIA_OAUTH.REFRESH_TOKEN_BYTES
    )
    const accessExpiresAt = new Date(
      Date.now() + ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_MS
    )
    const refreshExpiresAt = new Date(
      Date.now() + ELEUTHIA_OAUTH.REFRESH_TOKEN_TTL_MS
    )

    // Rotate refresh token
    await prisma.orm.public.OAuthRefreshToken.where({
      id: tokenRecord.id,
    }).update({
      revokedAt: new Date(),
    })

    await Promise.all([
      prisma.orm.public.OAuthAccessToken.create({
        token: newAccessToken,
        clientId: tokenRecord.clientId,
        userId: tokenRecord.userId,
        scopes: tokenRecord.scopes,
        expiresAt: accessExpiresAt,
      }),
      prisma.orm.public.OAuthRefreshToken.create({
        token: newRefreshToken,
        clientId: tokenRecord.clientId,
        userId: tokenRecord.userId,
        scopes: tokenRecord.scopes,
        expiresAt: refreshExpiresAt,
      }),
    ])

    return {
      access_token: newAccessToken,
      token_type: "Bearer" as const,
      expires_in: ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_SECONDS,
      refresh_token: newRefreshToken,
      scope: tokenRecord.scopes.join(" "),
    }
  }

  static async postToken(
    body: EleuthiaOAuthModel["tokenBody"],
    authHeader?: string | null
  ) {
    const basicAuth = this.parseBasicAuthHeader(authHeader)
    const effectiveClientId = body.client_id || basicAuth.clientId
    const effectiveClientSecret = body.client_secret || basicAuth.clientSecret
    const { grant_type: grantType } = body

    if (grantType === "authorization_code") {
      return await this.handleAuthorizationCodeGrant(
        body,
        effectiveClientSecret
      )
    }

    // -------------------------------------------------------------------------
    // 2. Refresh Token Grant
    // -------------------------------------------------------------------------
    if (grantType === "refresh_token") {
      return await this.handleRefreshTokenGrant(body)
    }

    // -------------------------------------------------------------------------
    // 3. Client Credentials Grant
    // -------------------------------------------------------------------------
    if (grantType === "client_credentials") {
      if (!effectiveClientId || !effectiveClientSecret) {
        throw new Unauthorized("Client ID and Client Secret are required.")
      }

      const client = await prisma.orm.public.OAuthClient.where({
        clientId: effectiveClientId,
      }).first()

      if (
        !client ||
        !client.clientSecret ||
        !verifyClientSecret(effectiveClientSecret, client.clientSecret)
      ) {
        throw new Unauthorized("Invalid client credentials.")
      }

      const accessToken = generateSecureToken(
        "iris_at_",
        ELEUTHIA_OAUTH.ACCESS_TOKEN_BYTES
      )
      const accessExpiresAt = new Date(
        Date.now() + ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_MS
      )
      const scopes = parseScopes(body.scope)

      await prisma.orm.public.OAuthAccessToken.create({
        token: accessToken,
        clientId: client.id,
        userId: client.userId,
        scopes,
        expiresAt: accessExpiresAt,
      })

      return {
        access_token: accessToken,
        token_type: "Bearer" as const,
        expires_in: ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_SECONDS,
        scope: scopes.join(" "),
      }
    }

    throw new BadRequest(`Unsupported grant_type '${grantType}'.`)
  }

  /**
   * OIDC UserInfo endpoint: returns identity claims for the authenticated subject.
   */
  static async getUserinfo(sessionUser: SessionUser) {
    const user = await prisma.orm.public.User.where({ id: sessionUser.id })
      .select("id", "username", "email", "permissions")
      .first()

    if (!user) {
      throw new NotFound("User profile not found.")
    }

    return {
      sub: user.id,
      id: user.id,
      username: user.username,
      name: user.username,
      email: user.email,
      email_verified: Boolean(user.email),
      permissions: [...user.permissions],
    }
  }

  /**
   * RFC 7009 Token Revocation endpoint.
   */
  static async postRevoke(body: EleuthiaOAuthModel["revokeBody"]) {
    const { token } = body
    if (token) {
      await Promise.all([
        prisma.orm.public.OAuthAccessToken.where({ token }).updateAll({
          revokedAt: new Date(),
        }),
        prisma.orm.public.OAuthRefreshToken.where({ token }).updateAll({
          revokedAt: new Date(),
        }),
      ])
    }

    return {
      success: true,
      message: "Token has been revoked",
    }
  }

  /**
   * RFC 7662 Token Introspection endpoint.
   */
  static async postIntrospect(body: EleuthiaOAuthModel["introspectBody"]) {
    const { token } = body
    if (!token) {
      return { active: false }
    }

    // 1. Check access token
    const accessToken = await prisma.orm.public.OAuthAccessToken.where({
      token,
    })
      .include("client")
      .first()

    if (
      accessToken &&
      !accessToken.revokedAt &&
      toDate(accessToken.expiresAt).getTime() > Date.now()
    ) {
      return {
        active: true,
        client_id: accessToken.client.clientId,
        sub: accessToken.userId,
        scope: accessToken.scopes.join(" "),
        exp: Math.floor(
          toDate(accessToken.expiresAt).getTime() / TIME.MS_PER_SECOND
        ),
      }
    }

    // 2. Check refresh token
    const refreshToken = await prisma.orm.public.OAuthRefreshToken.where({
      token,
    })
      .include("client")
      .first()

    if (
      refreshToken &&
      !refreshToken.revokedAt &&
      toDate(refreshToken.expiresAt).getTime() > Date.now()
    ) {
      return {
        active: true,
        client_id: refreshToken.client.clientId,
        sub: refreshToken.userId,
        scope: refreshToken.scopes.join(" "),
        exp: Math.floor(
          toDate(refreshToken.expiresAt).getTime() / TIME.MS_PER_SECOND
        ),
      }
    }

    return { active: false }
  }

  /**
   * RFC 7591 Dynamic Client Registration endpoint.
   */
  static async postRegisterClient(
    body: EleuthiaOAuthModel["registerClientBody"],
    sessionUser: SessionUser | null
  ) {
    if (!sessionUser?.id) {
      throw new Unauthorized(
        "Authentication required to register an OAuth application."
      )
    }
    const ownerUserId = sessionUser.id

    const clientId = generateClientId()
    const isPublic = Boolean(body.is_public)
    let rawSecret: string | undefined = undefined
    let hashedSecret: string | null = null

    if (!isPublic) {
      rawSecret = generateClientSecret()
      hashedSecret = hashClientSecret(rawSecret)
    }

    const scopes = parseScopes(body.scope)

    const client = await prisma.orm.public.OAuthClient.create({
      clientId,
      clientSecret: hashedSecret,
      name: body.client_name.trim(),
      redirectUris: body.redirect_uris,
      logoUrl: body.logo_uri || null,
      websiteUrl: body.client_uri || null,
      allowedScopes: scopes,
      isPublic,
      userId: ownerUserId,
    })

    return {
      client_id: client.clientId,
      client_secret: rawSecret,
      client_name: client.name,
      redirect_uris: [...client.redirectUris],
      scopes: [...client.allowedScopes],
    }
  }

  // ===========================================================================
  // Developer Apps Management
  // ===========================================================================

  static async listApps(userId: string) {
    const clients = await prisma.orm.public.OAuthClient.where({ userId })
      .orderBy((c) => c.createdAt.desc())
      .all()

    return {
      success: true,
      clients: clients.map((c) => ({
        id: c.id,
        clientId: c.clientId,
        name: c.name,
        description: c.description,
        logoUrl: c.logoUrl,
        websiteUrl: c.websiteUrl,
        redirectUris: [...c.redirectUris],
        isPublic: c.isPublic,
        isTrusted: c.isTrusted,
        createdAt: toDate(c.createdAt).toISOString(),
      })),
    }
  }

  static async createApp(
    userId: string,
    body: EleuthiaOAuthModel["createAppBody"]
  ) {
    const clientId = generateClientId()
    const isPublic = Boolean(body.isPublic)
    let rawSecret: string | undefined = undefined
    let hashedSecret: string | null = null

    if (!isPublic) {
      rawSecret = generateClientSecret()
      hashedSecret = hashClientSecret(rawSecret)
    }

    const client = await prisma.orm.public.OAuthClient.create({
      clientId,
      clientSecret: hashedSecret,
      name: body.name.trim(),
      description: body.description?.trim() || null,
      redirectUris: body.redirectUris,
      logoUrl: body.logoUrl?.trim() || null,
      websiteUrl: body.websiteUrl?.trim() || null,
      allowedScopes: [...SUPPORTED_SCOPES],
      isPublic,
      userId,
    })

    return {
      success: true,
      client: {
        id: client.id,
        clientId: client.clientId,
        clientSecret: rawSecret,
        name: client.name,
        description: client.description,
        logoUrl: client.logoUrl,
        websiteUrl: client.websiteUrl,
        redirectUris: [...client.redirectUris],
        isPublic: client.isPublic,
        isTrusted: client.isTrusted,
        createdAt: toDate(client.createdAt).toISOString(),
      },
    }
  }

  static async getApp(userId: string, idOrClientId: string) {
    const client = await prisma.orm.public.OAuthClient.where({ userId })
      .where((c) => or(c.id.eq(idOrClientId), c.clientId.eq(idOrClientId)))
      .first()

    if (!client) {
      throw new NotFound(`OAuth application '${idOrClientId}' was not found.`)
    }

    return {
      success: true,
      client: {
        id: client.id,
        clientId: client.clientId,
        name: client.name,
        description: client.description,
        logoUrl: client.logoUrl,
        websiteUrl: client.websiteUrl,
        redirectUris: [...client.redirectUris],
        isPublic: client.isPublic,
        isTrusted: client.isTrusted,
        createdAt: toDate(client.createdAt).toISOString(),
        updatedAt: toDate(client.updatedAt).toISOString(),
      },
    }
  }

  static async updateApp(
    userId: string,
    idOrClientId: string,
    body: EleuthiaOAuthModel["updateAppBody"]
  ) {
    const client = await prisma.orm.public.OAuthClient.where({ userId })
      .where((c) => or(c.id.eq(idOrClientId), c.clientId.eq(idOrClientId)))
      .first()

    if (!client) {
      throw new NotFound(`OAuth application '${idOrClientId}' was not found.`)
    }

    const updated = await prisma.orm.public.OAuthClient.where({
      id: client.id,
    }).update({
      ...(body.name !== undefined ? { name: body.name.trim() } : {}),
      ...(body.description !== undefined
        ? { description: body.description.trim() || null }
        : {}),
      ...(body.redirectUris !== undefined
        ? { redirectUris: body.redirectUris }
        : {}),
      ...(body.logoUrl !== undefined
        ? { logoUrl: body.logoUrl.trim() || null }
        : {}),
      ...(body.websiteUrl !== undefined
        ? { websiteUrl: body.websiteUrl.trim() || null }
        : {}),
      ...(body.isPublic !== undefined ? { isPublic: body.isPublic } : {}),
    })

    if (!updated) {
      throw new NotFound(`OAuth application '${idOrClientId}' was not found.`)
    }

    return {
      success: true,
      client: {
        id: updated.id,
        clientId: updated.clientId,
        name: updated.name,
        description: updated.description,
        logoUrl: updated.logoUrl,
        websiteUrl: updated.websiteUrl,
        redirectUris: [...updated.redirectUris],
        isPublic: updated.isPublic,
        isTrusted: updated.isTrusted,
        createdAt: toDate(updated.createdAt).toISOString(),
        updatedAt: toDate(updated.updatedAt).toISOString(),
      },
    }
  }

  static async deleteApp(userId: string, idOrClientId: string) {
    const client = await prisma.orm.public.OAuthClient.where({ userId })
      .where((c) => or(c.id.eq(idOrClientId), c.clientId.eq(idOrClientId)))
      .first()

    if (!client) {
      throw new NotFound(`OAuth application '${idOrClientId}' was not found.`)
    }

    await prisma.orm.public.OAuthClient.where({ id: client.id }).delete()

    return {
      success: true,
      message: `OAuth application '${client.name}' deleted successfully.`,
    }
  }

  static async regenerateSecret(userId: string, idOrClientId: string) {
    const client = await prisma.orm.public.OAuthClient.where({ userId })
      .where((c) => or(c.id.eq(idOrClientId), c.clientId.eq(idOrClientId)))
      .first()

    if (!client) {
      throw new NotFound(`OAuth application '${idOrClientId}' was not found.`)
    }

    const newSecret = generateClientSecret()
    const hashed = hashClientSecret(newSecret)

    await prisma.orm.public.OAuthClient.where({ id: client.id }).update({
      clientSecret: hashed,
    })

    return {
      success: true,
      clientSecret: newSecret,
    }
  }

  // ===========================================================================
  // User Grants Management
  // ===========================================================================

  static async listAuthorizations(userId: string) {
    const consents = await prisma.orm.public.OAuthConsent.where({ userId })
      .include("client")
      .orderBy((c) => c.createdAt.desc())
      .all()

    return {
      success: true,
      authorizations: consents.map((c) => ({
        id: c.id,
        clientId: c.client.clientId,
        appName: c.client.name,
        appLogo: c.client.logoUrl,
        websiteUrl: c.client.websiteUrl,
        scopes: [...c.scopes],
        authorizedAt: toDate(c.createdAt).toISOString(),
      })),
    }
  }

  static async revokeAuthorization(userId: string, idOrClientId: string) {
    const targetClient = await prisma.orm.public.OAuthClient.where((c) =>
      or(c.id.eq(idOrClientId), c.clientId.eq(idOrClientId))
    ).first()

    const consent = await prisma.orm.public.OAuthConsent.where({ userId })
      .where((c) =>
        targetClient
          ? or(c.id.eq(idOrClientId), c.clientId.eq(targetClient.id))
          : c.id.eq(idOrClientId)
      )
      .first()

    if (!consent) {
      throw new NotFound("User authorization grant not found.")
    }

    await Promise.all([
      prisma.orm.public.OAuthConsent.where({ id: consent.id }).delete(),
      prisma.orm.public.OAuthAccessToken.where({
        userId,
        clientId: consent.clientId,
      }).updateAll({
        revokedAt: new Date(),
      }),
      prisma.orm.public.OAuthRefreshToken.where({
        userId,
        clientId: consent.clientId,
      }).updateAll({
        revokedAt: new Date(),
      }),
    ])

    return {
      success: true,
      message: "Authorization grant and associated tokens have been revoked.",
    }
  }
}
