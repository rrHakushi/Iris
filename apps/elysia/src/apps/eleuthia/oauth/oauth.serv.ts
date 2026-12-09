import { ELEUTHIA_OAUTH } from "../constants"
import { TOKEN_PREFIX, TIME } from "../../../constants"
import { prisma, or, toDate } from "@NamelessLiberty/db"
import { BaseService } from "../../../core/base/base.serv"
import { invalidateOAuthTokenCache } from "../../../core/plugins/session"
import type { SessionUser } from "../../../core/plugins/session"
import { sha256Hex } from "../../../core/utils/auth-crypto"
import { signOidcIdToken } from "../../../core/utils/oidc-crypto"
import {
  OIDC_COMPAT_SCOPES,
  normalizeRequestedScope,
  scopeIncludesOpenId,
  generateClientId,
  generateClientSecret,
  hashClientSecret,
  verifyClientSecret,
  verifyPkceChallenge,
  generateSecureToken,
  getIssuerUrl,
} from "../../../core/utils/oauth"
import { BadRequest, NotFound, Unauthorized } from "../../../core/errors/http-errors"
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

function extractAvatarFromCustomization(customization: unknown): string | null {
  if (!customization || typeof customization !== "object") return null
  const url = (customization as Record<string, unknown>).avatarUrl
  return typeof url === "string" && url.length > 0 ? url : null
}

export abstract class EleuthiaOAuthServ extends BaseService {
  /**
   * RFC 8414 & OpenID Connect Discovery document.
   */
  static getOpenIdConfiguration() {
    const issuer = getIssuerUrl()
    return {
      issuer,
      authorization_endpoint: `${issuer}/oauth/authorize`,
      token_endpoint: `${issuer}/elysia/eleuthia/oauth/token`,
      userinfo_endpoint: `${issuer}/elysia/eleuthia/oauth/userinfo`,
      revocation_endpoint: `${issuer}/elysia/eleuthia/oauth/revoke`,
      introspection_endpoint: `${issuer}/elysia/eleuthia/oauth/introspect`,
      registration_endpoint: `${issuer}/elysia/eleuthia/oauth/register`,
      jwks_uri: `${issuer}/.well-known/jwks.json`,
      scopes_supported: [...OIDC_COMPAT_SCOPES],
      response_types_supported: ["code"],
      grant_types_supported: ["authorization_code", "refresh_token", "client_credentials"],
      token_endpoint_auth_methods_supported: ["client_secret_basic", "client_secret_post", "none"],
      code_challenge_methods_supported: ["S256", "plain"],
      id_token_signing_alg_values_supported: ["RS256"],
      subject_types_supported: ["public"],
      claims_supported: ["sub", "id", "username", "preferred_username", "name", "email", "email_verified", "picture", "permissions"],
    }
  }

  /**
   * RFC 8414 OAuth 2.0 Authorization Server Metadata.
   */
  static getOAuthAuthorizationServerMetadata() {
    const issuer = getIssuerUrl()
    return {
      issuer,
      authorization_endpoint: `${issuer}/oauth/authorize`,
      token_endpoint: `${issuer}/elysia/eleuthia/oauth/token`,
      revocation_endpoint: `${issuer}/elysia/eleuthia/oauth/revoke`,
      introspection_endpoint: `${issuer}/elysia/eleuthia/oauth/introspect`,
      registration_endpoint: `${issuer}/elysia/eleuthia/oauth/register`,
      jwks_uri: `${issuer}/.well-known/jwks.json`,
      scopes_supported: [...OIDC_COMPAT_SCOPES],
      response_types_supported: ["code"],
      grant_types_supported: ["authorization_code", "refresh_token", "client_credentials"],
      code_challenge_methods_supported: ["S256", "plain"],
    }
  }

  /**
   * Validate and retrieve client details for authorization prompt.
   */
  static async getAuthorize(query: EleuthiaOAuthModel["authorizeQuery"], sessionUser: SessionUser | null) {
    const { client_id: clientId, redirect_uri: redirectUri, state } = query

    assertSafeOAuthRedirectUri(redirectUri)

    const client = await prisma.orm.public.OAuthClient.where({
      clientId,
    }).first()

    if (!client) {
      throw new NotFound(`OAuth application '${clientId}' was not found.`)
    }

    if (client.redirectUris.length === 0 || !client.redirectUris.includes(redirectUri)) {
      throw new BadRequest(`The redirect URI '${redirectUri}' is not registered for this client application.`)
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
        isPublic: client.isPublic,
        isTrusted: client.isTrusted,
      },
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
   * Process user consent and issue a single-use authorization code (SHA-256 hashed in DB).
   */
  static async postAuthorize(body: EleuthiaOAuthModel["authorizeBody"], sessionUser: SessionUser) {
    const { client_id: clientId, redirect_uri: redirectUri, scope, state, nonce, code_challenge: codeChallenge, code_challenge_method: codeChallengeMethod } = body

    const parsedUrl = assertSafeOAuthRedirectUri(redirectUri)

    const client = await prisma.orm.public.OAuthClient.where({
      clientId,
    }).first()

    if (!client) {
      throw new NotFound(`OAuth application '${clientId}' was not found.`)
    }

    if (client.redirectUris.length === 0 || !client.redirectUris.includes(redirectUri)) {
      throw new BadRequest(`The redirect URI '${redirectUri}' is not registered for this client application.`)
    }

    const existingConsent = await prisma.orm.public.OAuthConsent.where({
      userId: sessionUser.id,
      clientId: client.id,
    }).first()

    if (!existingConsent) {
      await prisma.orm.public.OAuthConsent.create({
        userId: sessionUser.id,
        clientId: client.id,
      })
    }

    const authCode = generateSecureToken(TOKEN_PREFIX.OAUTH_CODE, ELEUTHIA_OAUTH.AUTH_CODE_BYTES)
    const codeHash = sha256Hex(authCode)
    const expiresAt = new Date(Date.now() + ELEUTHIA_OAUTH.AUTH_CODE_TTL_MS)

    await prisma.orm.public.OAuthAuthorizationCode.create({
      codeHash,
      clientId: client.id,
      userId: sessionUser.id,
      redirectUri,
      requestedScope: scope?.trim() || null,
      nonce: nonce?.trim() || null,
      codeChallenge: codeChallenge || null,
      codeChallengeMethod: codeChallengeMethod || "S256",
      expiresAt,
    })

    parsedUrl.searchParams.set("code", authCode)
    if (state) {
      parsedUrl.searchParams.set("state", state)
    }

    return {
      success: true,
      code: authCode,
      redirectUrl: parsedUrl.toString(),
      state: state || null,
    }
  }

  private static parseBasicAuthHeader(authHeader?: string | null): {
    clientId?: string
    clientSecret?: string
  } {
    if (!authHeader || !authHeader.startsWith("Basic ")) return {}
    try {
      const decoded = Buffer.from(authHeader.slice("Basic ".length).trim(), "base64").toString("utf-8")
      const idx = decoded.indexOf(":")
      if (idx === -1) return { clientId: decoded || undefined }
      const u = decodeURIComponent(decoded.slice(0, idx))
      const p = decodeURIComponent(decoded.slice(idx + 1))
      return { clientId: u || undefined, clientSecret: p || undefined }
    } catch {
      return {}
    }
  }

  private static async revokeAllUserClientTokens(userId: string, clientId: string): Promise<void> {
    const activeAccessTokens = await prisma.orm.public.OAuthAccessToken.where({ userId, clientId }).select("tokenHash").all()

    await Promise.all([
      prisma.orm.public.OAuthAccessToken.where({ userId, clientId }).updateAll({ revokedAt: new Date() }),
      prisma.orm.public.OAuthRefreshToken.where({ userId, clientId }).updateAll({ revokedAt: new Date() }),
      ...activeAccessTokens.map((t) => invalidateOAuthTokenCache(t.tokenHash)),
    ])
  }

  private static buildIdTokenForUser(params: { user: { id: string; username: string; email: string | null; customization?: unknown }; clientId: string; nonce?: string | null }): string {
    const issuer = getIssuerUrl()
    const expSeconds = Math.floor((Date.now() + ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_MS) / TIME.MS_PER_SECOND)
    return signOidcIdToken({
      iss: issuer,
      sub: params.user.id,
      aud: params.clientId,
      expSeconds,
      nonce: params.nonce,
      name: params.user.username.trim(),
      preferred_username: params.user.username.trim(),
      email: params.user.email,
      email_verified: Boolean(params.user.email),
      picture: extractAvatarFromCustomization(params.user.customization),
    })
  }

  private static async handleAuthorizationCodeGrant(body: EleuthiaOAuthModel["tokenBody"], effectiveClientId?: string, effectiveClientSecret?: string) {
    const { code, redirect_uri: redirectUri, code_verifier: codeVerifier } = body
    if (!code) {
      throw new BadRequest("Missing required 'code' parameter.")
    }

    const authCode = await prisma.orm.public.OAuthAuthorizationCode.where({
      codeHash: sha256Hex(code),
    })
      .include("client")
      .include("user")
      .first()

    if (!authCode) {
      throw new BadRequest("Invalid or expired authorization code.")
    }
    if (authCode.usedAt !== null) {
      await this.revokeAllUserClientTokens(authCode.userId, authCode.clientId)
      throw new BadRequest("Authorization code already used. Potential replay detected.")
    }
    if (toDate(authCode.expiresAt).getTime() < Date.now()) {
      throw new BadRequest("Authorization code has expired.")
    }
    if (effectiveClientId && authCode.client.clientId !== effectiveClientId) {
      throw new Unauthorized("Client ID mismatch.")
    }
    if (authCode.redirectUri && authCode.redirectUri !== redirectUri) {
      throw new BadRequest("The redirect_uri provided does not match the authorization request.")
    }
    if (authCode.codeChallenge) {
      if (!codeVerifier) {
        throw new BadRequest("Missing 'code_verifier' required for PKCE verification.")
      }
      const method = (authCode.codeChallengeMethod as "S256" | "plain") || "S256"
      if (!verifyPkceChallenge(codeVerifier, authCode.codeChallenge, method)) {
        throw new BadRequest("PKCE verification failed: code_verifier does not match challenge.")
      }
    }
    if (!authCode.client.isPublic && authCode.client.clientSecret) {
      if (!effectiveClientSecret || !verifyClientSecret(effectiveClientSecret, authCode.client.clientSecret)) {
        throw new Unauthorized("Client authentication failed.")
      }
    }

    await prisma.orm.public.OAuthAuthorizationCode.where({
      id: authCode.id,
    }).update({ usedAt: new Date() })

    const accessToken = generateSecureToken(TOKEN_PREFIX.OAUTH_ACCESS, ELEUTHIA_OAUTH.ACCESS_TOKEN_BYTES)
    const refreshToken = generateSecureToken(TOKEN_PREFIX.OAUTH_REFRESH, ELEUTHIA_OAUTH.REFRESH_TOKEN_BYTES)

    await Promise.all([
      prisma.orm.public.OAuthAccessToken.create({
        tokenHash: sha256Hex(accessToken),
        clientId: authCode.clientId,
        userId: authCode.userId,
        expiresAt: new Date(Date.now() + ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_MS),
      }),
      prisma.orm.public.OAuthRefreshToken.create({
        tokenHash: sha256Hex(refreshToken),
        clientId: authCode.clientId,
        userId: authCode.userId,
        requestedScope: authCode.requestedScope,
      }),
    ])

    const normalizedScope = normalizeRequestedScope(authCode.requestedScope)
    const includeIdToken = scopeIncludesOpenId(authCode.requestedScope) || Boolean(authCode.nonce)

    return {
      access_token: accessToken,
      token_type: "Bearer" as const,
      expires_in: ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_SECONDS,
      refresh_token: refreshToken,
      ...(includeIdToken
        ? {
            id_token: this.buildIdTokenForUser({
              user: authCode.user,
              clientId: authCode.client.clientId,
              nonce: authCode.nonce,
            }),
          }
        : {}),
      scope: normalizedScope,
    }
  }

  private static async handleRefreshTokenGrant(body: EleuthiaOAuthModel["tokenBody"], effectiveClientId?: string, effectiveClientSecret?: string) {
    const { refresh_token: refreshToken } = body
    if (!refreshToken) {
      throw new BadRequest("Missing 'refresh_token' parameter.")
    }

    const tokenRecord = await prisma.orm.public.OAuthRefreshToken.where({
      tokenHash: sha256Hex(refreshToken),
    })
      .include("client")
      .include("user")
      .first()

    if (!tokenRecord) {
      throw new BadRequest("Invalid or revoked refresh token.")
    }

    // Detect refresh token replay -> revoke all issued tokens for this user+client
    if (tokenRecord.usedAt !== null || tokenRecord.revokedAt !== null) {
      await this.revokeAllUserClientTokens(tokenRecord.userId, tokenRecord.clientId)
      throw new BadRequest("Refresh token already used or revoked. Potential replay detected.")
    }

    if (effectiveClientId && tokenRecord.client.clientId !== effectiveClientId) {
      throw new Unauthorized("Client ID mismatch.")
    }

    if (!tokenRecord.client.isPublic && tokenRecord.client.clientSecret) {
      if (!effectiveClientSecret || !verifyClientSecret(effectiveClientSecret, tokenRecord.client.clientSecret)) {
        throw new Unauthorized("Client authentication failed.")
      }
    }

    const newAccessToken = generateSecureToken(TOKEN_PREFIX.OAUTH_ACCESS, ELEUTHIA_OAUTH.ACCESS_TOKEN_BYTES)
    const newRefreshToken = generateSecureToken(TOKEN_PREFIX.OAUTH_REFRESH, ELEUTHIA_OAUTH.REFRESH_TOKEN_BYTES)
    const accessExpiresAt = new Date(Date.now() + ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_MS)

    await prisma.orm.public.OAuthRefreshToken.where({
      id: tokenRecord.id,
    }).update({
      usedAt: new Date(),
      revokedAt: new Date(),
    })

    await Promise.all([
      prisma.orm.public.OAuthAccessToken.create({
        tokenHash: sha256Hex(newAccessToken),
        clientId: tokenRecord.clientId,
        userId: tokenRecord.userId,
        expiresAt: accessExpiresAt,
      }),
      prisma.orm.public.OAuthRefreshToken.create({
        tokenHash: sha256Hex(newRefreshToken),
        clientId: tokenRecord.clientId,
        userId: tokenRecord.userId,
        requestedScope: tokenRecord.requestedScope,
      }),
    ])

    const normalizedScope = normalizeRequestedScope(tokenRecord.requestedScope)
    const includeIdToken = scopeIncludesOpenId(tokenRecord.requestedScope)

    return {
      access_token: newAccessToken,
      token_type: "Bearer" as const,
      expires_in: ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_SECONDS,
      refresh_token: newRefreshToken,
      ...(includeIdToken
        ? {
            id_token: this.buildIdTokenForUser({
              user: tokenRecord.user,
              clientId: tokenRecord.client.clientId,
            }),
          }
        : {}),
      scope: normalizedScope,
    }
  }

  static async postToken(body: EleuthiaOAuthModel["tokenBody"], authHeader?: string | null) {
    const basicAuth = this.parseBasicAuthHeader(authHeader)
    const effectiveClientId = body.client_id || basicAuth.clientId
    const effectiveClientSecret = body.client_secret || basicAuth.clientSecret
    const { grant_type: grantType } = body

    if (grantType === "authorization_code") {
      return await this.handleAuthorizationCodeGrant(body, effectiveClientId, effectiveClientSecret)
    }

    if (grantType === "refresh_token") {
      return await this.handleRefreshTokenGrant(body, effectiveClientId, effectiveClientSecret)
    }

    if (grantType === "client_credentials") {
      if (!effectiveClientId || !effectiveClientSecret) {
        throw new Unauthorized("Client ID and Client Secret are required.")
      }

      const client = await prisma.orm.public.OAuthClient.where({
        clientId: effectiveClientId,
      }).first()

      if (!client || !client.clientSecret || !verifyClientSecret(effectiveClientSecret, client.clientSecret)) {
        throw new Unauthorized("Invalid client credentials.")
      }

      const accessToken = generateSecureToken(TOKEN_PREFIX.OAUTH_ACCESS, ELEUTHIA_OAUTH.ACCESS_TOKEN_BYTES)
      const accessExpiresAt = new Date(Date.now() + ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_MS)

      await prisma.orm.public.OAuthAccessToken.create({
        tokenHash: sha256Hex(accessToken),
        clientId: client.id,
        userId: client.userId,
        expiresAt: accessExpiresAt,
      })

      return {
        access_token: accessToken,
        token_type: "Bearer" as const,
        expires_in: ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_SECONDS,
        scope: normalizeRequestedScope(body.scope),
      }
    }

    throw new BadRequest(`Unsupported grant_type '${grantType}'.`)
  }

  /**
   * OIDC UserInfo endpoint: returns identity claims for the authenticated subject.
   */
  static async getUserinfo(sessionUser: SessionUser) {
    const user = await prisma.orm.public.User.where({ id: sessionUser.id }).select("id", "username", "email", "permissions", "customization").first()

    if (!user) {
      throw new NotFound("User profile not found.")
    }

    return {
      sub: user.id,
      id: user.id,
      username: user.username.trim(),
      preferred_username: user.username.trim(),
      name: user.username.trim(),
      email: user.email,
      email_verified: Boolean(user.email),
      picture: extractAvatarFromCustomization(user.customization),
      permissions: [...user.permissions],
    }
  }

  /**
   * RFC 7009 Token Revocation endpoint.
   */
  static async postRevoke(body: EleuthiaOAuthModel["revokeBody"]) {
    const { token } = body
    if (token) {
      const tokenHash = sha256Hex(token)
      await Promise.all([
        prisma.orm.public.OAuthAccessToken.where({ tokenHash }).updateAll({
          revokedAt: new Date(),
        }),
        prisma.orm.public.OAuthRefreshToken.where({ tokenHash }).updateAll({
          revokedAt: new Date(),
        }),
        invalidateOAuthTokenCache(tokenHash),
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

    const tokenHash = sha256Hex(token)

    const accessToken = await prisma.orm.public.OAuthAccessToken.where({
      tokenHash,
    })
      .include("client")
      .first()

    if (accessToken && !accessToken.revokedAt && toDate(accessToken.expiresAt).getTime() > Date.now()) {
      return {
        active: true,
        client_id: accessToken.client.clientId,
        sub: accessToken.userId,
        scope: "openid profile email",
        exp: Math.floor(toDate(accessToken.expiresAt).getTime() / TIME.MS_PER_SECOND),
      }
    }

    const refreshToken = await prisma.orm.public.OAuthRefreshToken.where({
      tokenHash,
    })
      .include("client")
      .first()

    if (refreshToken && !refreshToken.revokedAt && !refreshToken.usedAt) {
      return {
        active: true,
        client_id: refreshToken.client.clientId,
        sub: refreshToken.userId,
        scope: normalizeRequestedScope(refreshToken.requestedScope),
      }
    }

    return { active: false }
  }

  /**
   * RFC 7591 Dynamic Client Registration endpoint.
   */
  static async postRegisterClient(body: EleuthiaOAuthModel["registerClientBody"], sessionUser: SessionUser | null) {
    if (!sessionUser?.id) {
      throw new Unauthorized("Authentication required to register an OAuth application.")
    }
    if (!body.redirect_uris || body.redirect_uris.length === 0) {
      throw new BadRequest("At least one redirect_uri is required.")
    }
    for (const uri of body.redirect_uris) {
      assertSafeOAuthRedirectUri(uri)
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

    const client = await prisma.orm.public.OAuthClient.create({
      clientId,
      clientSecret: hashedSecret,
      name: body.client_name.trim(),
      redirectUris: body.redirect_uris,
      logoUrl: body.logo_uri || null,
      websiteUrl: body.client_uri || null,
      isPublic,
      userId: ownerUserId,
    })

    return {
      client_id: client.clientId,
      client_secret: rawSecret,
      client_name: client.name,
      redirect_uris: [...client.redirectUris],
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

  static async createApp(userId: string, body: EleuthiaOAuthModel["createAppBody"]) {
    if (!body.redirectUris || body.redirectUris.length === 0) {
      throw new BadRequest("At least one redirect URI is required.")
    }
    for (const uri of body.redirectUris) {
      assertSafeOAuthRedirectUri(uri)
    }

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

  static async updateApp(userId: string, idOrClientId: string, body: EleuthiaOAuthModel["updateAppBody"]) {
    const client = await prisma.orm.public.OAuthClient.where({ userId })
      .where((c) => or(c.id.eq(idOrClientId), c.clientId.eq(idOrClientId)))
      .first()

    if (!client) {
      throw new NotFound(`OAuth application '${idOrClientId}' was not found.`)
    }

    if (body.redirectUris !== undefined) {
      if (body.redirectUris.length === 0) {
        throw new BadRequest("At least one redirect URI is required.")
      }
      for (const uri of body.redirectUris) {
        assertSafeOAuthRedirectUri(uri)
      }
    }

    const updated = await prisma.orm.public.OAuthClient.where({
      id: client.id,
    }).update({
      ...(body.name !== undefined ? { name: body.name.trim() } : {}),
      ...(body.description !== undefined ? { description: body.description.trim() || null } : {}),
      ...(body.redirectUris !== undefined ? { redirectUris: body.redirectUris } : {}),
      ...(body.logoUrl !== undefined ? { logoUrl: body.logoUrl.trim() || null } : {}),
      ...(body.websiteUrl !== undefined ? { websiteUrl: body.websiteUrl.trim() || null } : {}),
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

    const activeTokens = await prisma.orm.public.OAuthAccessToken.where({ clientId: client.id }).select("tokenHash").all()
    await prisma.orm.public.OAuthClient.where({ id: client.id }).delete()
    await Promise.all(activeTokens.map((t) => invalidateOAuthTokenCache(t.tokenHash)))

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
        authorizedAt: toDate(c.createdAt).toISOString(),
      })),
    }
  }

  static async revokeAuthorization(userId: string, idOrClientId: string) {
    const targetClient = await prisma.orm.public.OAuthClient.where((c) => or(c.id.eq(idOrClientId), c.clientId.eq(idOrClientId))).first()

    const consent = await prisma.orm.public.OAuthConsent.where({ userId })
      .where((c) => (targetClient ? or(c.id.eq(idOrClientId), c.clientId.eq(targetClient.id)) : c.id.eq(idOrClientId)))
      .first()

    if (!consent) {
      throw new NotFound("User authorization grant not found.")
    }

    await Promise.all([prisma.orm.public.OAuthConsent.where({ id: consent.id }).delete(), this.revokeAllUserClientTokens(userId, consent.clientId)])

    return {
      success: true,
      message: "Authorization grant and associated tokens have been revoked.",
    }
  }
}
