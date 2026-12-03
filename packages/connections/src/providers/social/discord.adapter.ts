import {
  BaseConnectionAdapter,
  ConnectionAuthError,
  ConnectionError,
} from "../base.adapter.js"
import type {
  AuthUrlOptions,
  AuthUrlResult,
  ConnectionAuthType,
  ConnectionCategory,
  ConnectionCredentials,
  ConnectionProvider,
  ConnectionUserProfile,
  OAuthTokens,
  ProviderCapability,
} from "../../types/index.js"

interface DiscordTokenResponse {
  access_token: string
  token_type: string
  expires_in: number
  refresh_token?: string
  scope: string
}

interface DiscordUserResponse {
  id: string
  username: string
  discriminator: string
  global_name?: string | null
  avatar?: string | null
}

export class DiscordAdapter extends BaseConnectionAdapter {
  readonly provider: ConnectionProvider = "DISCORD"
  readonly category: ConnectionCategory = "SOCIAL"
  readonly authType: ConnectionAuthType = "OAUTH2"
  readonly iconUrl = "/icons/connections/discord.svg"

  readonly requiredEnvVars = [
    "DISCORD_CLIENT_ID",
    "DISCORD_CLIENT_SECRET",
  ] as const

  readonly capabilities: ProviderCapability = {
    authType: "OAUTH2",
    category: "SOCIAL",
    supportsOAuth: true,
    supportsApiKey: false,
    supportsCredentials: false,
    supportsSearch: false,
    supportsLibrarySync: false,
    supportsScrobble: false,
    supportsGamingLibrary: false,
  }

  private getClientId(): string {
    const id = Bun.env.DISCORD_CLIENT_ID
    if (!id)
      throw new Error(
        "Missing required environment variable: DISCORD_CLIENT_ID"
      )
    return id
  }

  private getClientSecret(): string {
    const secret = Bun.env.DISCORD_CLIENT_SECRET
    if (!secret)
      throw new Error(
        "Missing required environment variable: DISCORD_CLIENT_SECRET"
      )
    return secret
  }

  async getAuthUrl(options: AuthUrlOptions): Promise<AuthUrlResult> {
    const clientId = this.getClientId()
    const state = options.state || Math.random().toString(36).substring(2)
    const scopes = options.scopes?.length ? options.scopes : ["identify"]

    const url = new URL("https://discord.com/oauth2/authorize")
    url.searchParams.set("client_id", clientId)
    url.searchParams.set("response_type", "code")
    url.searchParams.set("redirect_uri", options.redirectUri)
    url.searchParams.set("scope", scopes.join(" "))
    url.searchParams.set("state", state)

    return {
      url: url.toString(),
      state,
    }
  }

  async exchangeAuthCode(
    code: string,
    redirectUri: string
  ): Promise<OAuthTokens> {
    const clientId = this.getClientId()
    const clientSecret = this.getClientSecret()

    const body = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: clientId,
      client_secret: clientSecret,
    })

    const res = await this.fetchJson<DiscordTokenResponse>(
      "https://discord.com/api/oauth2/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: body.toString(),
      }
    )

    if (!res.access_token) {
      throw new ConnectionAuthError(
        "Discord failed to return access token",
        "DISCORD"
      )
    }

    return {
      accessToken: res.access_token,
      refreshToken: res.refresh_token,
      tokenType: res.token_type,
      scope: res.scope,
      expiresAt: res.expires_in
        ? new Date(Date.now() + res.expires_in * 1000)
        : null,
    }
  }

  async refreshAccessToken(refreshToken: string): Promise<OAuthTokens> {
    const clientId = this.getClientId()
    const clientSecret = this.getClientSecret()

    const body = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
    })

    const res = await this.fetchJson<DiscordTokenResponse>(
      "https://discord.com/api/oauth2/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: body.toString(),
      }
    )

    if (!res.access_token) {
      throw new ConnectionAuthError(
        "Discord failed to refresh access token",
        "DISCORD"
      )
    }

    return {
      accessToken: res.access_token,
      refreshToken: res.refresh_token || refreshToken,
      tokenType: res.token_type,
      scope: res.scope,
      expiresAt: res.expires_in
        ? new Date(Date.now() + res.expires_in * 1000)
        : null,
    }
  }

  async getProfile(
    credentials: ConnectionCredentials
  ): Promise<ConnectionUserProfile> {
    const token = credentials.accessToken
    if (!token) {
      throw new ConnectionAuthError("Missing Discord access token", "DISCORD")
    }

    const user = await this.fetchJson<DiscordUserResponse>(
      "https://discord.com/api/users/@me",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )

    if (!user?.id) {
      throw new ConnectionError(
        "Failed to fetch Discord user profile",
        "DISCORD"
      )
    }

    const avatarUrl = user.avatar
      ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${user.avatar.startsWith("a_") ? "gif" : "png"}?size=256`
      : undefined

    return {
      id: user.id,
      username: user.username,
      displayName: user.global_name || user.username,
      avatarUrl,
      profileUrl: `https://discord.com/users/${user.id}`,
      rawMetadata: user as unknown as Record<string, unknown>,
    }
  }

  async testConnection(credentials: ConnectionCredentials) {
    try {
      const profile = await this.getProfile(credentials)
      return {
        ok: true,
        profile,
      }
    } catch (error) {
      return {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to verify Discord connection",
      }
    }
  }
}
