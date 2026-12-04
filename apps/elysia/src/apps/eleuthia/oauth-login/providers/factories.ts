import { TIME } from "../../../../constants"
import type { OAuthLoginProvider, OAuthLoginUserProfile } from "./types"

interface OidcDiscoveryDocument {
  authorization_endpoint: string
  token_endpoint: string
  userinfo_endpoint?: string
}

export interface OidcProviderOptions {
  /** Unique lowercase provider ID (e.g. "authentik", "google"). */
  id: string
  /** Display name shown in the UI (e.g. "Authentik"). */
  name: string
  /** Optional icon identifier for the UI. */
  icon?: string
  /** Base issuer URL (e.g. "https://auth.example.com/application/o/iris/"). */
  issuerUrl: string
  /** Environment variable name holding the OAuth Client ID. */
  clientIdEnv: string
  /** Environment variable name holding the OAuth Client Secret (optional for public PKCE clients). */
  clientSecretEnv?: string
  /** Requested scopes (defaults to ["openid", "profile", "email"]). */
  scopes?: string[]
  /** Optional custom mapper from userinfo/id_token claims to OAuthLoginUserProfile. */
  mapProfile?: (claims: Record<string, unknown>) => OAuthLoginUserProfile
}

export interface OAuth2ProviderOptions {
  /** Unique lowercase provider ID (e.g. "github", "discord"). */
  id: string
  /** Display name shown in the UI (e.g. "GitHub"). */
  name: string
  /** Optional icon identifier for the UI. */
  icon?: string
  authorizationUrl: string
  tokenUrl: string
  userInfoUrl: string
  clientIdEnv: string
  clientSecretEnv: string
  scopes: string[]
  /** Maps raw JSON from `userInfoUrl` into a normalized profile. */
  mapProfile: (raw: Record<string, unknown>) => OAuthLoginUserProfile
  /** Optional extra headers for the userinfo request (e.g. User-Agent). */
  userInfoHeaders?: Record<string, string>
}

function decodeJwtPayloadUnsafe(jwt: string): Record<string, unknown> | null {
  try {
    const parts = jwt.split(".")
    if (parts.length < 2 || !parts[1]) return null
    return JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as Record<string, unknown>
  } catch {
    return null
  }
}

function defaultOidcProfileMapper(claims: Record<string, unknown>): OAuthLoginUserProfile {
  const sub = claims.sub ?? claims.id
  if (!sub) {
    throw new Error("OIDC provider did not return a 'sub' claim")
  }
  return {
    providerAccountId: String(sub),
    email: typeof claims.email === "string" ? claims.email : null,
    displayName: (typeof claims.preferred_username === "string" && claims.preferred_username) || (typeof claims.name === "string" && claims.name) || (typeof claims.email === "string" && claims.email) || null,
    avatarUrl: typeof claims.picture === "string" ? claims.picture : null,
  }
}

function createOidcDiscoveryFetcher(providerId: string, issuer: string) {
  let cachedDiscovery: { doc: OidcDiscoveryDocument; expiresAt: number } | null = null

  return async (): Promise<OidcDiscoveryDocument> => {
    if (cachedDiscovery && cachedDiscovery.expiresAt > Date.now()) {
      return cachedDiscovery.doc
    }
    const res = await fetch(`${issuer}/.well-known/openid-configuration`)
    if (!res.ok) {
      throw new Error(`Failed to fetch OIDC discovery for ${providerId}: HTTP ${res.status}`)
    }
    const doc = (await res.json()) as OidcDiscoveryDocument
    if (!doc.authorization_endpoint || !doc.token_endpoint) {
      throw new Error(`Incomplete OIDC discovery document for ${providerId}`)
    }
    cachedDiscovery = { doc, expiresAt: Date.now() + TIME.MS_PER_HOUR }
    return doc
  }
}

/**
 * Factory for standard OpenID Connect providers using `.well-known/openid-configuration` + PKCE S256.
 */
export function createOidcProvider(opts: OidcProviderOptions): OAuthLoginProvider {
  const issuer = opts.issuerUrl.replace(/\/+$/, "")
  const scopes = opts.scopes ?? ["openid", "profile", "email"]
  const getDiscovery = createOidcDiscoveryFetcher(opts.id, issuer)

  const getCredentials = () => ({
    clientId: Bun.env[opts.clientIdEnv]?.trim() || "",
    clientSecret: opts.clientSecretEnv ? Bun.env[opts.clientSecretEnv]?.trim() || "" : "",
  })

  return {
    id: opts.id,
    name: opts.name,
    icon: opts.icon,
    isConfigured() {
      const { clientId, clientSecret } = getCredentials()
      if (!clientId) return false
      if (opts.clientSecretEnv && !clientSecret) return false
      return true
    },
    async getAuthorizationUrl({ state, codeChallenge, redirectUri }) {
      const { clientId } = getCredentials()
      const doc = await getDiscovery()
      const url = new URL(doc.authorization_endpoint)
      url.searchParams.set("client_id", clientId)
      url.searchParams.set("redirect_uri", redirectUri)
      url.searchParams.set("response_type", "code")
      url.searchParams.set("scope", scopes.join(" "))
      url.searchParams.set("state", state)
      url.searchParams.set("code_challenge", codeChallenge)
      url.searchParams.set("code_challenge_method", "S256")
      return url.toString()
    },
    async exchangeCode({ code, codeVerifier, redirectUri }) {
      const { clientId, clientSecret } = getCredentials()
      const doc = await getDiscovery()
      const form = new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
        client_id: clientId,
        code_verifier: codeVerifier,
      })
      if (clientSecret) {
        form.set("client_secret", clientSecret)
      }

      const res = await fetch(doc.token_endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body: form.toString(),
      })
      if (!res.ok) {
        throw new Error(`OIDC token exchange failed for ${opts.id}: HTTP ${res.status}`)
      }
      const data = (await res.json()) as { access_token?: string; id_token?: string }
      if (!data.access_token) {
        throw new Error(`OIDC token endpoint for ${opts.id} did not return access_token`)
      }
      return {
        accessToken: data.access_token,
        idToken: data.id_token,
      }
    },
    async fetchUserProfile({ accessToken, idToken }) {
      const doc = await getDiscovery()
      let claims: Record<string, unknown> | null = null

      if (doc.userinfo_endpoint) {
        const res = await fetch(doc.userinfo_endpoint, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: "application/json",
          },
        })
        if (res.ok) {
          claims = (await res.json()) as Record<string, unknown>
        }
      }

      if (!claims && idToken) {
        claims = decodeJwtPayloadUnsafe(idToken)
      }

      if (!claims) {
        throw new Error(`Failed to resolve user profile from ${opts.id}`)
      }

      return opts.mapProfile ? opts.mapProfile(claims) : defaultOidcProfileMapper(claims)
    },
  }
}

/**
 * Factory for standard OAuth 2.0 providers with explicit endpoints + PKCE S256.
 */
export function createOAuth2Provider(opts: OAuth2ProviderOptions): OAuthLoginProvider {
  const getCredentials = () => ({
    clientId: Bun.env[opts.clientIdEnv]?.trim() || "",
    clientSecret: Bun.env[opts.clientSecretEnv]?.trim() || "",
  })

  return {
    id: opts.id,
    name: opts.name,
    icon: opts.icon,
    isConfigured() {
      const { clientId, clientSecret } = getCredentials()
      return Boolean(clientId && clientSecret)
    },
    async getAuthorizationUrl({ state, codeChallenge, redirectUri }) {
      const { clientId } = getCredentials()
      const url = new URL(opts.authorizationUrl)
      url.searchParams.set("client_id", clientId)
      url.searchParams.set("redirect_uri", redirectUri)
      url.searchParams.set("response_type", "code")
      url.searchParams.set("scope", opts.scopes.join(" "))
      url.searchParams.set("state", state)
      url.searchParams.set("code_challenge", codeChallenge)
      url.searchParams.set("code_challenge_method", "S256")
      return url.toString()
    },
    async exchangeCode({ code, codeVerifier, redirectUri }) {
      const { clientId, clientSecret } = getCredentials()
      const form = new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
        client_id: clientId,
        client_secret: clientSecret,
        code_verifier: codeVerifier,
      })

      const res = await fetch(opts.tokenUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body: form.toString(),
      })
      if (!res.ok) {
        throw new Error(`OAuth2 token exchange failed for ${opts.id}: HTTP ${res.status}`)
      }
      const data = (await res.json()) as { access_token?: string }
      if (!data.access_token) {
        throw new Error(`OAuth2 token endpoint for ${opts.id} did not return access_token`)
      }
      return { accessToken: data.access_token }
    },
    async fetchUserProfile({ accessToken }) {
      const res = await fetch(opts.userInfoUrl, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: "application/json",
          ...(opts.userInfoHeaders ?? {}),
        },
      })
      if (!res.ok) {
        throw new Error(`OAuth2 userinfo request failed for ${opts.id}: HTTP ${res.status}`)
      }
      const raw = (await res.json()) as Record<string, unknown>
      return opts.mapProfile(raw)
    },
  }
}
