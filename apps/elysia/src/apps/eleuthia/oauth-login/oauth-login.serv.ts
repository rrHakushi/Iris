import { createHash, randomBytes, timingSafeEqual } from "node:crypto"
import { prisma, and, toDate } from "@NamelessLiberty/db"
import { API_URLS, CACHE_TTL, OAUTH_BYTES } from "../../../constants"
import { ELEUTHIA_OAUTH } from "../constants"
import { BaseService } from "../../../core/base/base.serv"
import { getCachedData, invalidateCache, setCachedData } from "../../../core/utils/cache"
import { SessionServ } from "../../../core/services/session.serv"
import { BadRequest, Conflict, NotFound, Unauthorized } from "../../../core/errors/http-errors"
import { getConfiguredOAuthLoginProviders, getOAuthLoginProvider } from "./providers"
import type { OAuthLoginProvider } from "./providers/types"

interface CachedOAuthLoginState {
  provider: string
  mode: "login" | "link"
  codeVerifier: string
  userId?: string
  callbackUrl?: string
}

const STATE_CACHE_PREFIX = "eleuthia:oauth:state:"

function getSafeWebBaseUrl(): string {
  const raw = API_URLS.next
  if (!raw) {
    throw new Error("Missing required environment variable: NEXT_PUBLIC_URL")
  }
  return raw.replace(/\/+$/, "")
}

function resolveSafeCallbackPath(raw?: string): string {
  if (!raw) return "/"
  const trimmed = raw.trim()
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed
  }
  try {
    const base = new URL(getSafeWebBaseUrl())
    const parsed = new URL(trimmed)
    if (parsed.origin === base.origin) {
      return parsed.pathname + parsed.search + parsed.hash
    }
  } catch {
    /* ignore */
  }
  return "/"
}

function getProviderCallbackUrl(providerId: string): string {
  return `${getSafeWebBaseUrl()}/elysia/eleuthia/auth/oauth/${encodeURIComponent(providerId)}/callback`
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8")
  const bufB = Buffer.from(b, "utf8")
  if (bufA.length === 0 || bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

export abstract class EleuthiaOAuthLoginServ extends BaseService {
  static listConfiguredProviders(registry?: readonly OAuthLoginProvider[]) {
    return getConfiguredOAuthLoginProviders(registry).map((p) => ({
      id: p.id,
      name: p.name,
      ...(p.icon ? { icon: p.icon } : {}),
    }))
  }

  static async listUserAccounts(userId: string, registry?: readonly OAuthLoginProvider[]) {
    const configured = getConfiguredOAuthLoginProviders(registry)
    const linked = await prisma.orm.public.OAuthAccount.where({ userId }).all()
    const linkedMap = new Map(linked.map((acc) => [acc.provider.toLowerCase(), acc]))

    const accounts = configured.map((provider) => {
      const row = linkedMap.get(provider.id.toLowerCase())
      return {
        provider: provider.id,
        name: provider.name,
        ...(provider.icon ? { icon: provider.icon } : {}),
        linked: Boolean(row),
        providerAccountId: row?.providerAccountId ?? null,
        email: row?.email ?? null,
        displayName: row?.displayName ?? null,
        avatarUrl: row?.avatarUrl ?? null,
        linkedAt: row ? toDate(row.createdAt).toISOString() : null,
      }
    })

    // Also include any linked rows whose provider is no longer configured so users can still unlink them
    for (const row of linked) {
      if (!configured.some((p) => p.id.toLowerCase() === row.provider.toLowerCase())) {
        accounts.push({
          provider: row.provider,
          name: row.provider,
          linked: true,
          providerAccountId: row.providerAccountId,
          email: row.email ?? null,
          displayName: row.displayName ?? null,
          avatarUrl: row.avatarUrl ?? null,
          linkedAt: toDate(row.createdAt).toISOString(),
        })
      }
    }

    return accounts
  }

  static async unlinkAccount(userId: string, providerId: string) {
    const normalized = providerId.trim().toLowerCase()
    const existing = await prisma.orm.public.OAuthAccount.where((a) => and(a.userId.eq(userId), a.provider.eq(normalized))).first()

    if (!existing) {
      throw new NotFound(`No linked '${providerId}' account found.`)
    }

    await prisma.orm.public.OAuthAccount.where({ id: existing.id }).delete()
    return {
      success: true,
      message: `Unlinked ${providerId} account.`,
    }
  }

  static async startFlow(
    params: {
      providerId: string
      mode: "login" | "link"
      userId?: string | null
      callbackUrl?: string
    },
    registry?: readonly OAuthLoginProvider[]
  ): Promise<{ redirectUrl: string; state: string }> {
    const provider = getOAuthLoginProvider(params.providerId, registry)
    if (!provider) {
      throw new NotFound(`OAuth login provider '${params.providerId}' is not configured.`)
    }

    if (params.mode === "link" && !params.userId) {
      throw new Unauthorized("Authentication required to link an external OAuth account.")
    }

    const state = randomBytes(ELEUTHIA_OAUTH.AUTH_CODE_BYTES).toString("base64url")
    const codeVerifier = randomBytes(OAUTH_BYTES.VERIFIER).toString("base64url")
    const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url")

    const cachedState: CachedOAuthLoginState = {
      provider: provider.id,
      mode: params.mode,
      codeVerifier,
      ...(params.userId ? { userId: params.userId } : {}),
      callbackUrl: resolveSafeCallbackPath(params.callbackUrl),
    }

    await setCachedData(`${STATE_CACHE_PREFIX}${state}`, cachedState, CACHE_TTL.TEN_MINUTES_SECONDS)

    const redirectUri = getProviderCallbackUrl(provider.id)
    const redirectUrl = await provider.getAuthorizationUrl({
      state,
      codeChallenge,
      redirectUri,
    })

    return { redirectUrl, state }
  }

  static async handleCallback(
    params: {
      providerId: string
      code?: string
      state?: string
      cookieState?: string
      error?: string
      request: Request
    },
    registry?: readonly OAuthLoginProvider[]
  ): Promise<{
    redirectUrl: string
    sessionTokens?: { accessToken: string; refreshToken: string }
  }> {
    const baseUrl = getSafeWebBaseUrl()
    const provider = getOAuthLoginProvider(params.providerId, registry)
    if (!provider) {
      return { redirectUrl: `${baseUrl}/eleuthia/auth/login?error=oauth_provider_not_found` }
    }

    if (params.error) {
      return { redirectUrl: `${baseUrl}/eleuthia/auth/login?error=${encodeURIComponent(params.error)}` }
    }

    if (!params.state || !params.cookieState || !constantTimeStringEqual(params.state, params.cookieState)) {
      throw new BadRequest("Invalid OAuth state.")
    }

    const stateKey = `${STATE_CACHE_PREFIX}${params.state}`
    const stateData = await getCachedData<CachedOAuthLoginState>(stateKey)
    await invalidateCache(stateKey)

    if (!stateData || stateData.provider.toLowerCase() !== provider.id.toLowerCase()) {
      throw new BadRequest("OAuth login state expired or invalid.")
    }

    if (!params.code) {
      throw new BadRequest("Missing authorization code from OAuth provider.")
    }

    const redirectUri = getProviderCallbackUrl(provider.id)
    const tokens = await provider.exchangeCode({
      code: params.code,
      codeVerifier: stateData.codeVerifier,
      redirectUri,
    })
    const profile = await provider.fetchUserProfile(tokens)

    if (stateData.mode === "link") {
      return await this.handleLinkCallback({
        baseUrl,
        providerId: provider.id,
        userId: stateData.userId,
        profile,
      })
    }

    return await this.handleLoginCallback({
      baseUrl,
      providerId: provider.id,
      profile,
      callbackUrl: stateData.callbackUrl,
      request: params.request,
    })
  }

  private static async handleLinkCallback(params: { baseUrl: string; providerId: string; userId?: string; profile: { providerAccountId: string; email?: string | null; displayName?: string | null; avatarUrl?: string | null } }) {
    if (!params.userId) {
      throw new Unauthorized("Missing authenticated user for OAuth linking.")
    }

    const providerKey = params.providerId.toLowerCase()
    const existingOwner = await prisma.orm.public.OAuthAccount.where((a) => and(a.provider.eq(providerKey), a.providerAccountId.eq(params.profile.providerAccountId))).first()

    if (existingOwner && existingOwner.userId !== params.userId) {
      throw new Conflict("This external account is already linked to a different user.")
    }

    const existingForUser = await prisma.orm.public.OAuthAccount.where((a) => and(a.userId.eq(params.userId!), a.provider.eq(providerKey))).first()

    if (existingForUser) {
      await prisma.orm.public.OAuthAccount.where({ id: existingForUser.id }).update({
        providerAccountId: params.profile.providerAccountId,
        email: params.profile.email ?? null,
        displayName: params.profile.displayName ?? null,
        avatarUrl: params.profile.avatarUrl ?? null,
      })
    } else {
      await prisma.orm.public.OAuthAccount.create({
        userId: params.userId,
        provider: providerKey,
        providerAccountId: params.profile.providerAccountId,
        email: params.profile.email ?? null,
        displayName: params.profile.displayName ?? null,
        avatarUrl: params.profile.avatarUrl ?? null,
      })
    }

    return {
      redirectUrl: `${params.baseUrl}/?tab=security&oauthLinked=${encodeURIComponent(params.providerId)}`,
    }
  }

  private static async handleLoginCallback(params: { baseUrl: string; providerId: string; profile: { providerAccountId: string }; callbackUrl?: string; request: Request }) {
    const providerKey = params.providerId.toLowerCase()
    const linkedAccount = await prisma.orm.public.OAuthAccount.where((a) => and(a.provider.eq(providerKey), a.providerAccountId.eq(params.profile.providerAccountId))).first()

    if (!linkedAccount) {
      return {
        redirectUrl: `${params.baseUrl}/eleuthia/auth/login?error=oauth_not_linked`,
      }
    }

    const user = await prisma.orm.public.User.where({ id: linkedAccount.userId }).include("passkeys").first()

    if (!user) {
      return {
        redirectUrl: `${params.baseUrl}/eleuthia/auth/login?error=oauth_not_linked`,
      }
    }

    const hasTotp = user.TOTPEnabled && Boolean(user.TOTPSecret)
    const hasEmail = user.emailMfaEnabled
    const hasPasskeys = user.passkeys.length > 0
    const safeCallback = resolveSafeCallbackPath(params.callbackUrl)

    if (hasTotp || hasEmail || hasPasskeys) {
      const mfaTicket = `mfa_${randomBytes(ELEUTHIA_OAUTH.AUTH_CODE_BYTES).toString("hex")}`
      await setCachedData(`eleuthia:auth:mfa-ticket:${mfaTicket}`, { userId: user.id, authMethod: `oauth:${providerKey}` }, CACHE_TTL.FIVE_MINUTES_SECONDS)

      const allowedMfaTypes: string[] = []
      if (hasTotp) allowedMfaTypes.push("totp")
      if (hasEmail) allowedMfaTypes.push("email")
      if (hasPasskeys) allowedMfaTypes.push("passkey")

      const loginUrl = new URL(`${params.baseUrl}/eleuthia/auth/login`)
      loginUrl.searchParams.set("mfaTicket", mfaTicket)
      loginUrl.searchParams.set("mfaTypes", allowedMfaTypes.join(","))
      if (safeCallback !== "/") {
        loginUrl.searchParams.set("callbackUrl", safeCallback)
      }

      return { redirectUrl: loginUrl.toString() }
    }

    const issued = await SessionServ.createSession({
      userId: user.id,
      request: params.request,
      authMethod: `oauth:${providerKey}`,
    })

    return {
      redirectUrl: `${params.baseUrl}${safeCallback}`,
      sessionTokens: {
        accessToken: issued.accessToken,
        refreshToken: issued.refreshToken,
      },
    }
  }
}
