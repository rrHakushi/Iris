import { ELEUTHIA_AUTH, ELEUTHIA_LIMITS } from "../constants"
import crypto from "node:crypto"
import { prisma, and, toDate, countOf } from "@NamelessLiberty/db"
import type {
  ConnectionProvider,
  ConnectionStatus,
  ConnectionAuthType,
} from "@NamelessLiberty/db"
import {
  encryptConnectionData,
  decryptConnectionData,
  createOAuthStateToken,
  verifyOAuthStateToken,
  getConnectionAdapter,
  getSupportedProviders,
  SearchProxyManager,
} from "@NamelessLiberty/connections"
import type {
  MediaType,
  OAuthTokens,
  ConnectionCredentials,
} from "@NamelessLiberty/connections"
import { BaseService } from "../../../core/base/base.serv"
import { NotFound, BadRequest } from "../../../core/errors/http-errors"
import { BorealisListsServ } from "../../borealis/lists/lists.serv"
import { ActivityServ } from "../activity/activity.serv"
import { EleuthiaUsersServ } from "../users/users.serv"

interface LastFmMediaEntry {
  name?: string
  mbid?: string
  url?: string
  artist?: string | { name?: string }
  image?: Array<{ "#text"?: string }>
  album?: { image?: Array<{ "#text"?: string }> }
}

interface LastFmApiResponse {
  album?: LastFmMediaEntry
  track?: LastFmMediaEntry
  results?: {
    albummatches?: { album?: LastFmMediaEntry | LastFmMediaEntry[] }
    trackmatches?: { track?: LastFmMediaEntry | LastFmMediaEntry[] }
  }
}

export class EleuthiaConnectionsServ extends BaseService {
  public static readonly REGISTERED_PROVIDERS: readonly string[] = [
    "ANILIST",
    "MAL",
    "SIMKL",
    "BANGUMI",
    "RIOT_GAMES",
    "RADARR",
    "SONARR",
    "READARR",
    "LIDARR",
    "JELLYFIN",
    "PLEX",
    "DEEZER",
    "LASTFM",
    "CUSTOM",
    "HIKKA",
    "MANGAUPDATES",
    "MANGABAKA",
    "TRAKT",
    "DISCORD",
  ]

  /**
   * Helper to format a Prisma connection record for API responses (safely omitting raw tokens).
   */
  public static formatConnection(conn: {
    id: string
    userId: string
    provider: ConnectionProvider
    authType: ConnectionAuthType
    externalId: string | null
    displayName: string | null
    avatarUrl: string | null
    profileUrl: string | null
    status: ConnectionStatus
    errorMessage: string | null
    settings: Parameters<
      typeof prisma.orm.public.Connection.create
    >[0]["settings"]
    lastSyncedAt: Parameters<typeof toDate>[0] | null
    expiresAt: Parameters<typeof toDate>[0] | null
    createdAt: Parameters<typeof toDate>[0]
    updatedAt: Parameters<typeof toDate>[0]
  }) {
    return {
      id: conn.id,
      userId: conn.userId,
      provider: conn.provider,
      authType: conn.authType,
      externalId: conn.externalId,
      displayName: conn.displayName,
      avatarUrl: conn.avatarUrl,
      profileUrl: conn.profileUrl,
      status: conn.status,
      errorMessage: conn.errorMessage,
      settings: conn.settings,
      lastSyncedAt: conn.lastSyncedAt
        ? toDate(conn.lastSyncedAt).toISOString()
        : null,
      expiresAt: conn.expiresAt ? toDate(conn.expiresAt).toISOString() : null,
      createdAt: toDate(conn.createdAt).toISOString(),
      updatedAt: toDate(conn.updatedAt).toISOString(),
    }
  }

  /**
   * Lists connected accounts for authenticated user (10 per page default).
   */
  public static async listConnections(
    userId: string,
    query?: {
      page?: number
      limit?: number
      provider?: string
      status?: string
    }
  ) {
    const page = Math.max(1, query?.page ?? 1)
    const limit = Math.max(
      1,
      Math.min(
        ELEUTHIA_LIMITS.DEFAULT_LIST_LIMIT,
        query?.limit ?? ELEUTHIA_LIMITS.MIN_LIST_LIMIT
      )
    )
    const skip = (page - 1) * limit

    let queryBuilder = prisma.orm.public.Connection.where((c) =>
      c.userId.eq(userId)
    )

    if (query?.provider?.trim()) {
      const p = query.provider.trim().toUpperCase() as ConnectionProvider
      queryBuilder = queryBuilder.where((c) => c.provider.eq(p))
    }
    if (query?.status?.trim()) {
      const s = query.status.trim().toUpperCase() as ConnectionStatus
      queryBuilder = queryBuilder.where((c) => c.status.eq(s))
    }

    const [total, rawConnections] = await Promise.all([
      countOf(queryBuilder),
      queryBuilder
        .orderBy((c) => c.createdAt.desc())
        .offset(skip)
        .limit(limit)
        .all(),
    ])

    const totalPages = Math.max(1, Math.ceil(total / limit))
    const hasMore = page < totalPages

    const connections = rawConnections.map((c) => this.formatConnection(c))

    return {
      success: true,
      total,
      connections,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore,
      },
    }
  }

  /**
   * Lists all available third-party providers with capabilities and configuration state.
   */
  public static listProviders() {
    const providers = getSupportedProviders()
    return {
      success: true,
      total: providers.length,
      providers,
    }
  }

  /**
   * Manually creates or updates a connected account with API key or credentials.
   */
  private static buildManualConnectionSettings(
    hostUrl?: string,
    settings?: Record<string, unknown>
  ): Parameters<typeof prisma.orm.public.Connection.create>[0]["settings"] {
    return {
      librarySync: true,
      isPrivate: false,
      ...(hostUrl ? { hostUrl } : {}),
      ...(settings || {}),
    } as Parameters<typeof prisma.orm.public.Connection.create>[0]["settings"]
  }

  private static async saveManualConnectionRecord(p: {
    userId: string
    provider: ConnectionProvider
    externalId: string
    authType?: string
    adapterAuthType: string
    hostUrl?: string
    username?: string
    settings?: Record<string, unknown>
    profile: {
      displayName?: string
      username?: string
      avatarUrl?: string | null
      profileUrl?: string | null
    } | null
    encryptedData: string
  }) {
    const {
      userId,
      provider,
      externalId,
      authType,
      adapterAuthType,
      hostUrl,
      username,
      settings,
      profile,
      encryptedData,
    } = p
    const existing = await prisma.orm.public.Connection.where((c) =>
      and(
        c.userId.eq(userId),
        c.provider.eq(provider),
        c.externalId.eq(externalId)
      )
    ).first()
    const displayName =
      profile?.displayName || profile?.username || username || provider
    const builtSettings = this.buildManualConnectionSettings(hostUrl, settings)
    const common = {
      displayName,
      avatarUrl: profile?.avatarUrl ?? null,
      profileUrl: profile?.profileUrl || hostUrl || null,
      encryptedData,
      status: "CONNECTED" as const,
      settings: builtSettings,
      lastSyncedAt: new Date(),
    }
    if (existing) {
      return prisma.orm.public.Connection.where((c) =>
        c.id.eq(existing.id)
      ).update({ ...common, errorMessage: null })
    }
    return prisma.orm.public.Connection.create({
      userId,
      provider,
      authType:
        (authType?.toUpperCase() as Parameters<
          typeof prisma.orm.public.Connection.create
        >[0]["authType"]) ||
        (adapterAuthType as Parameters<
          typeof prisma.orm.public.Connection.create
        >[0]["authType"]) ||
        "API_KEY",
      externalId,
      ...common,
    })
  }

  public static async createManualConnection(
    userId: string,
    body: {
      provider: string
      authType?: string
      apiKey?: string
      hostUrl?: string
      username?: string
      password?: string
      settings?: Record<string, unknown>
    }
  ) {
    const provider = body.provider.trim().toUpperCase() as ConnectionProvider
    let adapter
    try {
      adapter = getConnectionAdapter(provider)
    } catch {
      throw new BadRequest(`Unsupported provider: ${body.provider}`)
    }

    const credentials: ConnectionCredentials = {
      apiKey: body.apiKey,
      hostUrl: body.hostUrl,
      username: body.username,
      password: body.password,
    }

    const testResult = await adapter.testConnection(credentials)
    if (!testResult.ok) {
      throw new BadRequest(
        testResult.message || "Failed to authenticate with provider"
      )
    }

    const finalCredentials = testResult.credentials || credentials
    const encryptedData = encryptConnectionData(finalCredentials, userId)
    const profile = testResult.profile ?? null
    const externalId = profile?.id || body.username || "default"
    const connection = await this.saveManualConnectionRecord({
      userId,
      provider,
      externalId,
      authType: body.authType,
      adapterAuthType: adapter.authType,
      hostUrl: body.hostUrl,
      username: body.username,
      settings: body.settings,
      profile,
      encryptedData,
    })

    if (!connection) {
      throw new BadRequest("Failed to save connection")
    }

    return {
      success: true,
      connection: {
        id: connection.id,
        provider: connection.provider,
        displayName: connection.displayName,
        status: connection.status,
      },
    }
  }

  /**
   * Retrieves single connected account details strictly by connection ID.
   */
  public static async getConnection(userId: string, connectionId: string) {
    const connection = await prisma.orm.public.Connection.where((c) =>
      c.id.eq(connectionId.trim())
    ).first()

    if (!connection || connection.userId !== userId) {
      throw new NotFound("Connection not found")
    }

    return {
      success: true,
      connection: this.formatConnection(connection),
    }
  }

  /**
   * Updates settings or custom profile fields for a connected account.
   */
  public static async updateConnection(
    userId: string,
    connectionId: string,
    body: {
      settings?: Record<string, unknown>
      displayName?: string
      avatarUrl?: string
      profileUrl?: string
    }
  ) {
    const connection = await prisma.orm.public.Connection.where((c) =>
      c.id.eq(connectionId.trim())
    ).first()

    if (!connection || connection.userId !== userId) {
      throw new NotFound("Connection not found")
    }

    let mergedSettings = connection.settings
    if (body.settings !== undefined) {
      const current =
        typeof connection.settings === "object" &&
        connection.settings !== null &&
        !Array.isArray(connection.settings)
          ? (connection.settings as Record<string, unknown>)
          : {}
      mergedSettings = {
        ...current,
        ...body.settings,
      } as typeof connection.settings
    }

    const updated = await prisma.orm.public.Connection.where((c) =>
      c.id.eq(connection.id)
    ).update({
      settings: mergedSettings ?? {},
      ...(body.displayName !== undefined
        ? { displayName: body.displayName.trim() || null }
        : {}),
      ...(body.avatarUrl !== undefined
        ? { avatarUrl: body.avatarUrl.trim() || null }
        : {}),
      ...(body.profileUrl !== undefined
        ? { profileUrl: body.profileUrl.trim() || null }
        : {}),
    })

    if (!updated) {
      throw new NotFound("Connection not found")
    }

    return {
      success: true,
      connection: this.formatConnection(updated),
      message: "Connection updated successfully",
    }
  }

  /**
   * Disconnects / deletes a connected account strictly by connection ID.
   */
  public static async deleteConnection(userId: string, connectionId: string) {
    const connection = await prisma.orm.public.Connection.where((c) =>
      c.id.eq(connectionId.trim())
    ).first()

    if (!connection || connection.userId !== userId) {
      throw new NotFound("Connection not found")
    }

    await prisma.orm.public.Connection.where((c) =>
      c.id.eq(connection.id)
    ).deleteAll()

    return {
      success: true,
      id: connection.id,
      message: "Connection disconnected successfully",
    }
  }

  /**
   * Generates OAuth authorization initiation URL for target connection or provider.
   */
  public static async getAuthUrl(
    userId: string,
    connectionIdOrProvider: string,
    query?: {
      redirectUri?: string
      hostUrl?: string
      returnTo?: string
    }
  ) {
    const normalized = connectionIdOrProvider.trim().toUpperCase()
    let provider: ConnectionProvider | null = null
    if (this.REGISTERED_PROVIDERS.includes(normalized)) {
      provider = normalized as ConnectionProvider
    } else {
      const existing = await prisma.orm.public.Connection.where((c) =>
        c.id.eq(connectionIdOrProvider.trim())
      ).first()
      if (existing && existing.userId === userId) {
        provider = existing.provider
      }
    }

    if (!provider) {
      throw new NotFound("Provider or connection not found")
    }

    const adapter = getConnectionAdapter(provider)
    if (!adapter.capabilities.supportsOAuth) {
      throw new BadRequest(
        `Provider ${provider} does not support OAuth authentication`
      )
    }

    if (!Bun.env.NEXT_PUBLIC_URL) {
      throw new Error("Missing required environment variable: NEXT_PUBLIC_URL")
    }
    const apiBaseUrl = `${Bun.env.NEXT_PUBLIC_URL.replace(/\/+$/, "")}/elysia`
    const redirectUri =
      query?.redirectUri?.trim() ||
      `${apiBaseUrl}/eleuthia/connections/${provider.toLowerCase()}/callback`
    const codeVerifier = crypto
      .randomBytes(ELEUTHIA_AUTH.TOKEN_BYTES)
      .toString("base64url")
    const stateToken = createOAuthStateToken({
      userId,
      provider,
      redirectUri,
      codeVerifier,
      hostUrl: query?.hostUrl?.trim(),
      returnTo: query?.returnTo?.trim(),
    })
    const authResult = await adapter.getAuthUrl({
      state: stateToken,
      redirectUri,
      codeVerifier,
    })

    return {
      success: true,
      url: authResult.url,
      state: stateToken,
      provider,
    }
  }

  private static async resolveOAuthCallbackContext(
    userId: string,
    connectionIdOrProvider: string,
    query: { state?: string },
    apiBaseUrl: string
  ): Promise<{
    provider: ConnectionProvider
    redirectUri: string
    codeVerifier?: string
    hostUrl?: string
  }> {
    if (query.state) {
      const statePayload = verifyOAuthStateToken(query.state)
      if (!statePayload) {
        throw new BadRequest("Invalid or expired OAuth state token")
      }
      if (statePayload.userId !== userId) {
        throw new BadRequest("OAuth state user mismatch")
      }
      return {
        provider: statePayload.provider,
        redirectUri: statePayload.redirectUri,
        codeVerifier: statePayload.codeVerifier,
        hostUrl: statePayload.hostUrl,
      }
    }

    let provider: ConnectionProvider | null = null
    const normalized = connectionIdOrProvider.trim().toUpperCase()
    if (this.REGISTERED_PROVIDERS.includes(normalized)) {
      provider = normalized as ConnectionProvider
    } else {
      const existing = await prisma.orm.public.Connection.where((c) =>
        c.id.eq(connectionIdOrProvider.trim())
      ).first()
      if (existing && existing.userId === userId) {
        provider = existing.provider
      }
    }
    if (!provider) {
      throw new BadRequest(
        "Missing OAuth state parameter and provider could not be resolved"
      )
    }
    return {
      provider,
      redirectUri: `${apiBaseUrl}/eleuthia/connections/${provider.toLowerCase()}/callback`,
    }
  }

  private static async upsertOAuthConnectionRecord(p: {
    userId: string
    connectionIdOrProvider: string
    resolvedProvider: ConnectionProvider
    adapter: ReturnType<typeof getConnectionAdapter>
    encryptedData: string
    externalId: string | null
    displayName: string | null
    avatarUrl: string | null
    profileUrl: string | null
    expiresAt: Date | null
  }) {
    const {
      userId,
      connectionIdOrProvider,
      resolvedProvider,
      adapter,
      encryptedData,
      externalId,
      displayName,
      avatarUrl,
      profileUrl,
      expiresAt,
    } = p
    // Check if target is an existing connection ID
    let target = await prisma.orm.public.Connection.where((c) =>
      c.id.eq(connectionIdOrProvider.trim())
    ).first()

    if (target && target.userId === userId) {
      target = await prisma.orm.public.Connection.where((c) =>
        c.id.eq(target!.id)
      ).update({
        encryptedData,
        status: "CONNECTED",
        errorMessage: null,
        externalId,
        displayName,
        avatarUrl,
        profileUrl,
        expiresAt,
      })
    } else {
      // Find existing connection for this user and provider/externalId, or create new

      let existingQuery = prisma.orm.public.Connection.where((c) =>
        and(c.userId.eq(userId), c.provider.eq(resolvedProvider))
      )
      if (externalId) {
        existingQuery = existingQuery.where((c) => c.externalId.eq(externalId))
      }
      const existing = await existingQuery.first()

      if (existing) {
        target = await prisma.orm.public.Connection.where((c) =>
          c.id.eq(existing.id)
        ).update({
          encryptedData,
          status: "CONNECTED",
          errorMessage: null,
          displayName,
          avatarUrl,
          profileUrl,
          expiresAt,
        })
      } else {
        target = await prisma.orm.public.Connection.create({
          userId,
          provider: resolvedProvider,
          authType: adapter.authType ?? "OAUTH2",
          encryptedData,
          status: "CONNECTED",
          externalId,
          displayName,
          avatarUrl,
          profileUrl,
          expiresAt,
        })
      }
    }

    if (!target) {
      throw new BadRequest("Failed to connect account")
    }

    return target
  }

  public static async handleOAuthCallback(
    userId: string,
    connectionIdOrProvider: string,
    query: {
      code?: string
      state?: string
      error?: string
      error_description?: string
      request_reference?: string
      reference?: string
    }
  ) {
    if (query.error) {
      throw new BadRequest(query.error_description || query.error)
    }
    const authCode = query.code || query.request_reference || query.reference
    if (!authCode) {
      throw new BadRequest("Missing required OAuth code or state parameter")
    }
    if (!Bun.env.NEXT_PUBLIC_URL) {
      throw new Error("Missing required environment variable: NEXT_PUBLIC_URL")
    }
    const apiBaseUrl = `${Bun.env.NEXT_PUBLIC_URL.replace(/\/+$/, "")}/elysia`
    const {
      provider: resolvedProvider,
      redirectUri,
      codeVerifier,
      hostUrl,
    } = await this.resolveOAuthCallbackContext(
      userId,
      connectionIdOrProvider,
      query,
      apiBaseUrl
    )

    const adapter = getConnectionAdapter(resolvedProvider)

    const tokens: OAuthTokens = await adapter.exchangeAuthCode(
      authCode,
      redirectUri,
      codeVerifier,
      { hostUrl }
    )

    const profile = await adapter.getProfile(tokens)

    // Securely encrypt tokens using AES-256-GCM derived per-user key
    const encryptedData = encryptConnectionData(tokens, userId)

    const externalId = profile.id || profile.username || null
    const displayName = profile.displayName || profile.username || null
    const avatarUrl = profile.avatarUrl || null
    const profileUrl = profile.profileUrl || null
    const expiresAt = tokens.expiresAt ? new Date(tokens.expiresAt) : null

    const target = await this.upsertOAuthConnectionRecord({
      userId,
      connectionIdOrProvider,
      resolvedProvider,
      adapter,
      encryptedData,
      externalId,
      displayName,
      avatarUrl,
      profileUrl,
      expiresAt,
    })
    return {
      success: true,
      connection: this.formatConnection(target),
      message: "Account connected successfully",
    }
  }

  /**
   * Triggers immediate synchronization of library, watchlist, or games from provider.
   */
  private static mapSyncItemForImport(
    item: {
      mediaType?: string
      title?: string
      status?: string
      progress?: number
      externalId?: string | number
      externalIds?: Record<string, unknown>
      provider?: string
      score?: number | null
      notes?: string | null
      startedAt?: string | Date | null
      completedAt?: string | Date | null
      progressVolumes?: number | null
    },
    defaultProvider: string
  ) {
    const prov = (item.provider || defaultProvider || "").toUpperCase()
    const externalIds: Record<string, unknown> = { ...(item.externalIds || {}) }
    if (prov.includes("ANILIST")) externalIds.anilistId = item.externalId
    else if (prov.includes("MAL")) externalIds.malId = item.externalId
    else if (prov.includes("SIMKL")) externalIds.simklId = item.externalId
    else if (prov.includes("BANGUMI")) externalIds.bangumiId = item.externalId
    else if (prov.includes("MANGAUPDATES"))
      externalIds.mangaUpdatesId = item.externalId
    else if (prov.includes("MANGABAKA"))
      externalIds.mangabakaId = item.externalId
    else if (prov.includes("TRAKT")) externalIds.traktId = item.externalId
    else if (prov.includes("HIKKA")) externalIds.hikkaId = item.externalId
    else if (prov.includes("RADARR")) externalIds.tmdbId = item.externalId
    else if (prov.includes("TVDB") || prov.includes("SONARR"))
      externalIds.tvDBId = item.externalId
    else if (prov.includes("DEEZER")) externalIds.deezerId = item.externalId

    return {
      mediaType: (item.mediaType || "anime").toLowerCase(),
      title: item.title,
      status: item.status || "PLANNED",
      score: item.score,
      progress: item.progress,
      progressVolumes: item.progressVolumes,
      notes: item.notes,
      startedAt: item.startedAt,
      completedAt: item.completedAt,
      externalIds,
    }
  }

  private static async fetchAdapterLibraryItems(
    adapter: ReturnType<typeof getConnectionAdapter>,
    credentials: ConnectionCredentials,
    provider: ConnectionProvider
  ) {
    const rawItems: Array<
      Parameters<typeof EleuthiaConnectionsServ.mapSyncItemForImport>[0]
    > = []
    if (adapter.getLibrary) {
      const items = await adapter.getLibrary(credentials).catch(() => [])
      if (Array.isArray(items)) rawItems.push(...items)
    } else if (adapter.getGames) {
      const games = await adapter.getGames(credentials).catch(() => [])
      if (Array.isArray(games)) {
        for (const game of games) {
          rawItems.push({
            mediaType: "game",
            title: game.name,
            status: "IN_PROGRESS",
            progress: game.playtimeMinutes,
            externalId: game.externalId,
            provider,
          })
        }
      }
    }
    return rawItems
  }

  public static async syncConnection(userId: string, connectionId: string) {
    const connection = await prisma.orm.public.Connection.where((c) =>
      c.id.eq(connectionId.trim())
    ).first()
    if (!connection || connection.userId !== userId) {
      throw new NotFound("Connection not found")
    }
    const credentials = decryptConnectionData<ConnectionCredentials>(
      connection.encryptedData,
      userId
    )
    const adapter = getConnectionAdapter(connection.provider)
    const rawItems = await this.fetchAdapterLibraryItems(
      adapter,
      credentials,
      connection.provider
    )
    const syncedItemsCount = rawItems.length

    if (rawItems.length > 0) {
      try {
        const mappedItems = rawItems.map((item) =>
          this.mapSyncItemForImport(item, connection.provider)
        )

        const importSummary = await BorealisListsServ.importUserLists(userId, {
          items: mappedItems,
          skipExisting: false,
          suppressSummaryActivity: true,
        })

        const touchedTypes = Array.from(
          new Set(
            mappedItems
              .map((i) => String(i.mediaType || "").toUpperCase())
              .filter(Boolean)
          )
        )
        ActivityServ.recordImportOrSyncSummaryActivity({
          userId,
          source: "CONNECTION_SYNC",
          provider: connection.provider,
          importedCount: importSummary?.imported ?? 0,
          updatedCount: importSummary?.updated ?? 0,
          mediaTypes: touchedTypes,
          mediaType:
            touchedTypes.length === 1 &&
            [
              "ANIME",
              "MANGA",
              "MOVIE",
              "TV",
              "GAME",
              "BOOK",
              "MUSIC",
              "OTHER",
            ].includes(touchedTypes[0]!)
              ? (touchedTypes[0] as MediaType)
              : null,
          isPrivate: Boolean(
            (connection.settings as { isPrivate?: boolean } | null)?.isPrivate
          ),
        })
        EleuthiaUsersServ.evaluateBadgesNonBlocking(userId)
      } catch (err) {
        console.error("Failed to import connection items to user lists:", err)
      }
    }

    const updated = await prisma.orm.public.Connection.where((c) =>
      c.id.eq(connection.id)
    ).update({
      lastSyncedAt: new Date(),
      status: "CONNECTED",
      errorMessage: null,
    })

    if (!updated) {
      throw new NotFound("Connection not found")
    }

    return {
      success: true,
      id: updated.id,
      lastSyncedAt: toDate(updated.lastSyncedAt!).toISOString(),
      syncedItemsCount,
      message: "Library synced successfully",
    }
  }

  /**
   * Tests connection health and validity against external provider API.
   */
  public static async testConnection(userId: string, connectionId: string) {
    const connection = await prisma.orm.public.Connection.where((c) =>
      c.id.eq(connectionId.trim())
    ).first()

    if (!connection || connection.userId !== userId) {
      throw new NotFound("Connection not found")
    }

    const credentials = decryptConnectionData<ConnectionCredentials>(
      connection.encryptedData,
      userId
    )

    const adapter = getConnectionAdapter(connection.provider)
    const testResult = await adapter.testConnection(credentials)

    const newStatus: ConnectionStatus = testResult.ok ? "CONNECTED" : "ERROR"
    const newErrorMessage = testResult.ok
      ? null
      : testResult.message || "Health check failed"

    await prisma.orm.public.Connection.where((c) =>
      c.id.eq(connection.id)
    ).update({
      status: newStatus,
      errorMessage: newErrorMessage,
    })

    return {
      success: true,
      ok: testResult.ok,
      status: newStatus,
      message:
        testResult.message ||
        (testResult.ok ? "Connection active" : "Connection failed"),
      profile: testResult.profile ?? null,
    }
  }

  /**
   * Dispatches media search query or direct ID lookup via third-party provider proxy.
   */
  private static async lookupLastFmByMbid(
    baseUrl: string,
    apiKey: string,
    mbid: string,
    isAlbum: boolean
  ) {
    const method = isAlbum ? "album.getInfo" : "track.getInfo"
    const res = await fetch(
      `${baseUrl}?method=${method}&api_key=${apiKey}&mbid=${encodeURIComponent(mbid)}&format=json`
    )
    if (res.ok) {
      const data = (await res.json()) as LastFmApiResponse
      const item = data?.album || data?.track
      if (item) {
        const img =
          (item.image || item.album?.image)
            ?.slice()
            ?.reverse()
            ?.find((i) => i["#text"]?.trim())?.["#text"] || null
        const artistName =
          typeof item.artist === "string"
            ? item.artist
            : item.artist?.name || ""
        return {
          success: true,
          provider: "LASTFM",
          results: [
            {
              id: item.mbid || item.url || mbid,
              externalId: item.url || item.mbid || mbid,
              provider: "LASTFM",
              mediaType: isAlbum ? "MUSIC_ALBUM" : "MUSIC_TRACK",
              format: isAlbum ? "ALBUM" : "TRACK",
              title: {
                userPreferred:
                  `${item.name}${artistName ? ` - ${artistName}` : ""}`.trim(),
                english: item.name,
              },
              coverImage: img ? { large: img, medium: img } : undefined,
              url: item.url,
            },
          ],
        }
      }
    }

    return null
  }

  private static async searchLastFmProxy(query: {
    q?: string
    id?: string
    type?: string
    perPage?: number
  }) {
    const apiKey = Bun.env.LASTFM_API_KEY?.trim()
    const searchQuery = (query.q || query.id || "").trim()
    if (!apiKey || !searchQuery) {
      return { success: true, provider: "LASTFM", results: [] }
    }

    try {
      const rawType = query.type?.toUpperCase()
      const isAlbum = rawType === "ALBUM" || rawType === "MUSIC_ALBUM"
      const baseUrl = "https://ws.audioscrobbler.com/2.0/"
      const idCandidate = (query.id || searchQuery).trim()
      const mbidMatch = idCandidate.match(
        /^(?:id:|mbid:|lastfm:|#)?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i
      )

      if (mbidMatch?.[1]) {
        const direct = await this.lookupLastFmByMbid(
          baseUrl,
          apiKey,
          mbidMatch[1],
          isAlbum
        )
        if (direct) return direct
      }
      const method = isAlbum ? "album.search" : "track.search"
      const paramKey = isAlbum ? "album" : "track"
      const limit = Math.min(
        query.perPage ?? ELEUTHIA_AUTH.PASSWORD_RESET_MINUTES,
        ELEUTHIA_LIMITS.DEFAULT_LIST_LIMIT
      )
      const res = await fetch(
        `${baseUrl}?method=${method}&${paramKey}=${encodeURIComponent(searchQuery)}&limit=${limit}&api_key=${apiKey}&format=json`
      )
      if (res.ok) {
        const data = (await res.json()) as LastFmApiResponse
        const list = isAlbum
          ? data?.results?.albummatches?.album
          : data?.results?.trackmatches?.track
        const normalized = Array.isArray(list) ? list : list ? [list] : []
        const results = normalized.map((item) => {
          const img =
            item.image?.reverse()?.find((i) => i["#text"]?.trim())?.["#text"] ||
            null
          return {
            id: item.mbid || item.url,
            externalId:
              item.url || item.mbid || `${item.artist} - ${item.name}`,
            provider: "LASTFM",
            mediaType: isAlbum ? "MUSIC_ALBUM" : "MUSIC_TRACK",
            format: isAlbum ? "ALBUM" : "TRACK",
            title: {
              userPreferred: `${item.name} - ${item.artist}`,
              english: item.name,
            },
            coverImage: img ? { large: img, medium: img } : undefined,
            url: item.url,
          }
        })
        return { success: true, provider: "LASTFM", results }
      }
    } catch {
      /* fall through */
    }
    return { success: true, provider: "LASTFM", results: [] }
  }

  private static async lookupDirectProxyItem(
    provider: ConnectionProvider,
    id: string,
    userConnection: Parameters<typeof SearchProxyManager.getById>[2],
    type?: string
  ) {
    try {
      const direct = await SearchProxyManager.getById(
        provider,
        id,
        userConnection,
        { type: type?.toUpperCase() as MediaType }
      )
      if (!direct) return null
      const hasValidExt =
        Boolean(direct.externalId) &&
        direct.externalId !== "undefined" &&
        direct.externalId !== "null"
      const hasValidId =
        Boolean(direct.id) && direct.id !== "undefined" && direct.id !== "null"
      const finalId = hasValidExt
        ? direct.externalId
        : hasValidId
          ? direct.id
          : id
      return {
        ...direct,
        id: hasValidId ? direct.id : finalId,
        externalId: String(finalId),
      }
    } catch {
      return null
    }
  }

  private static async resolveUserConnectionForProxy(
    userId: string,
    provider: ConnectionProvider
  ) {
    const userConnRaw = await prisma.orm.public.Connection.where((c) =>
      and(
        c.userId.eq(userId),
        c.provider.eq(provider),
        c.status.eq("CONNECTED")
      )
    ).first()
    return userConnRaw
      ? {
          ...userConnRaw,
          expiresAt: userConnRaw.expiresAt
            ? toDate(userConnRaw.expiresAt)
            : null,
        }
      : null
  }

  private static buildProxyFallbackUrl(
    prov: string,
    extId: string,
    mType?: string
  ): string {
    const isManga = mType === "MANGA" || mType === "BOOK"
    const isMovie = mType === "MOVIE"
    const isTv = mType === "TV"
    switch (prov) {
      case "ANILIST":
        return `https://anilist.co/${isManga ? "manga" : "anime"}/${extId}`
      case "MAL":
        return `https://myanimelist.net/${isManga ? "manga" : "anime"}/${extId}`
      case "BANGUMI":
        return `https://bgm.tv/subject/${extId}`
      case "HIKKA":
        return `https://hikka.io/${isManga ? "manga" : "anime"}/${extId}`
      case "MANGAUPDATES":
        return `https://www.mangaupdates.com/series/${extId}`
      case "MANGABAKA":
        return `https://mangabaka.org/series/${extId}`
      case "TRAKT":
        return `https://trakt.tv/${isMovie ? "movies" : "shows"}/${extId}`
      case "SIMKL":
      default:
        return `https://simkl.com/${isMovie ? "movies" : isTv ? "tv" : "anime"}/${extId}`
    }
  }

  private static async prepareProxySearch(
    userId: string,
    provider: ConnectionProvider,
    query: { q?: string; id?: string; type?: string }
  ) {
    const userConnection = await this.resolveUserConnectionForProxy(
      userId,
      provider
    )

    const searchQuery = (query.q || "").trim()
    const isExplicitIdOnly =
      Boolean(query.id) &&
      (!searchQuery ||
        /^(?:id:|#|[a-z]+:|https?:\/\/|tt\d+$)/i.test(searchQuery))

    const directItem = query.id
      ? await this.lookupDirectProxyItem(
          provider,
          query.id,
          userConnection,
          query.type
        )
      : null
    if (directItem && isExplicitIdOnly) {
      return {
        early: { success: true, provider, results: [directItem] } as const,
      }
    }

    if (!searchQuery) {
      return {
        early: {
          success: true,
          provider,
          results: directItem ? [directItem] : [],
        } as const,
      }
    }

    return { early: null, userConnection, searchQuery, directItem }
  }

  public static async searchProxy(
    userId: string,
    query: {
      provider: string
      q?: string
      id?: string
      type?: string
      page?: number
      perPage?: number
    }
  ) {
    const rawProvider = query.provider.trim().toUpperCase()
    const provider = rawProvider as ConnectionProvider

    if (rawProvider === "LASTFM") {
      return await this.searchLastFmProxy(query)
    }

    const prep = await this.prepareProxySearch(userId, provider, query)
    if (prep.early) return prep.early
    const { userConnection, searchQuery, directItem } = prep
    const results = await SearchProxyManager.search(
      provider,
      searchQuery,
      userConnection,
      {
        type: query.type?.toUpperCase() as MediaType,
        page: query.page,
        perPage: query.perPage,
      },
      async (connId, updatedEncrypted, expiresAt) => {
        await prisma.orm.public.Connection.where((c) => c.id.eq(connId)).update(
          {
            encryptedData: updatedEncrypted,
            expiresAt,
            status: "CONNECTED",
          }
        )
      }
    )

    const buildFallbackUrl = (prov: string, extId: string, mType?: string) =>
      this.buildProxyFallbackUrl(prov, extId, mType)

    const combinedRaw = directItem
      ? [
          directItem,
          ...(results || []).filter(
            (r) =>
              String(r.externalId || r.id) !==
              String(directItem.externalId || directItem.id)
          ),
        ]
      : results || []

    const cleanedResults = combinedRaw.map((r, idx: number) => {
      const hasValidExt =
        Boolean(r.externalId) &&
        r.externalId !== "undefined" &&
        r.externalId !== "null"
      const hasValidId =
        Boolean(r.id) && r.id !== "undefined" && r.id !== "null"
      const finalId = hasValidExt
        ? r.externalId
        : hasValidId
          ? r.id
          : String(idx)

      return {
        ...r,
        id: hasValidId ? r.id : finalId,
        externalId: finalId,
        url:
          r.url && !r.url.endsWith("/undefined")
            ? r.url
            : buildFallbackUrl(
                provider,
                String(finalId),
                r.mediaType || query.type?.toUpperCase()
              ),
      }
    })

    return {
      success: true,
      provider,
      results: cleanedResults,
    }
  }
}
