# connections.serv.ts

- **Source**: [`apps/eleuthia/connections/connections.serv.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/connections/connections.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `EleuthiaConnectionsServ extends BaseService`

## Exported Types, Methods & Algorithms

### `class EleuthiaConnectionsServ` extends `BaseService` (L32)

#### `formatConnection(conn)` (L58)
Helper to format a Prisma connection record for API responses (safely omitting raw tokens).

- **1.** `[Return]` 
  ```json
  {
    "id": "<conn.id>",
    "userId": "<conn.userId>",
    "provider": "<conn.provider>",
    "authType": "<conn.authType>",
    "externalId": "<conn.externalId>",
    "displayName": "<conn.displayName>",
    "avatarUrl": "<conn.avatarUrl>",
    "profileUrl": "<conn.profileUrl>",
    "status": "<conn.status>",
    "errorMessage": "<conn.errorMessage>",
    "settings": "<conn.settings>",
    "lastSyncedAt": "<conn.lastSyncedAt ? toDate(conn.lastSyncedAt).toISOString() : null>",
    "expiresAt": "<conn.expiresAt ? toDate(conn.expiresAt).toISOString() : null>",
    "createdAt": "<toDate(conn.createdAt).toISOString()>",
    "updatedAt": "<toDate(conn.updatedAt).toISOString()>"
  }
  ```

#### `listConnections(userId, query)` (L97)
Lists connected accounts for authenticated user (10 per page default).

- **1.** `[Sequence]` Calls `Math.max` and stores result as `page`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `limit`
- **3.** `[Sequence]` Define `skip`
  ```typescript
  const skip = page - 1 * limit
  ```
- **4.** `[Sequence]` Database `query` on `Connection` and stores it as `queryBuilder`
- **5.** `[If]` `query?.provider?.trim()`
  - **5.1.** `[Sequence]` Define `p`
    ```typescript
    const p = query.provider.trim().toUpperCase() as ConnectionProvider
    ```
  - **5.2.** `[Sequence]` Assign `queryBuilder`
    ```typescript
    queryBuilder = queryBuilder.where((c) => c.provider.eq(p))
    ```
- **6.** `[If]` `query?.status?.trim()`
  - **6.1.** `[Sequence]` Define `s`
    ```typescript
    const s = query.status.trim().toUpperCase() as ConnectionStatus
    ```
  - **6.2.** `[Sequence]` Assign `queryBuilder`
    ```typescript
    queryBuilder = queryBuilder.where((c) => c.status.eq(s))
    ```
- **7.** `[Sequence]` Calls `Promise.all` and stores result as `[total, rawConnections]`
- **8.** `[Sequence]` Calls `Math.max` and stores result as `totalPages`
- **9.** `[Sequence]` Define `hasMore`, `connections`
  ```typescript
  const hasMore = page < totalPages
  const connections = rawConnections.map((c) => this.formatConnection(c))
  ```
- **10.** `[Return]` 
  ```json
  {
    "success": true,
    "total": "<total>",
    "connections": "<connections>",
    "pagination": {
      "page": "<page>",
      "limit": "<limit>",
      "total": "<total>",
      "totalPages": "<totalPages>",
      "hasMore": "<hasMore>"
    }
  }
  ```

#### `listProviders()` (L152)
Lists all available third-party providers with capabilities and configuration state.

- **1.** `[Sequence]` Calls `getSupportedProviders` and stores result as `providers`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "total": "<providers.length>",
    "providers": "<providers>"
  }
  ```

#### `buildManualConnectionSettings(hostUrl, settings)`: `Parameters<typeof prisma.orm.public.Connection.create>[0]["settings"]` (L164)
Manually creates or updates a connected account with API key or credentials.

- **1.** `[Return]`  — `{ librarySync: true, isPrivate: false, ...(hostUrl ? { hostUrl } : {}), ...(settings || {}), } as Parameters<typeof prisma.orm.public.Connection.create>[0]["settings"]`

#### `saveManualConnectionRecord(p)` (L173)

- **1.** `[Sequence]` Define `{ userId, provider, externalId, authType, adapterAuthType, hostUrl, username, settings, profile, encryptedData }`
  ```typescript
  const { userId, provider, externalId, authType, adapterAuthType, hostUrl, username, settings, profile, encryptedData } = p
  ```
- **2.** `[Sequence]` Database `first` on `Connection` and stores it as `existing`
- **3.** `[Sequence]` Define `displayName`
  ```typescript
  const displayName = profile?.displayName || profile?.username || username || provider
  ```
- **4.** `[Sequence]` Calls `this.buildManualConnectionSettings` and stores result as `builtSettings`
- **5.** `[Sequence]` Define `common`
  ```typescript
  const common = { displayName, avatarUrl: profile?.avatarUrl ?? null, profileUrl: profile?.profileUrl || hostUrl || null, encryptedData, status: "CONNECTED" as const, settings: builtSettings, ...
  ```
- **6.** `[If]` `existing`
  - **6.1.** `[Return]`  — `prisma.orm.public.Connection.where((c) => c.id.eq(existing.id)).update({ ...common, errorMessage: null })`
- **7.** `[Return]`  — `prisma.orm.public.Connection.create({ userId, provider, authType: (authType?.toUpperCase() as Parameters<typeof prisma.orm.public.Connection.create>[0]["authType"]) || (adapterAuthType as Parameters<typeof prisma.orm.public.Connection.create>[0]["authType"]) || "API_KEY", externalId, ...common, })`

#### `createManualConnection(userId, body)` (L215)

- **1.** `[Sequence]` Define `provider`, `adapter`
  ```typescript
  const provider = body.provider.trim().toUpperCase() as ConnectionProvider
  let adapter
  ```
- **2.** `[Try]` Try block
  - **2.1.** `[Sequence]` Assign `adapter`
    ```typescript
    adapter = getConnectionAdapter(provider)
    ```
- **3.** `[Catch]` Catch (`err`)
  - **3.1.** `[Error]` Throws `BadRequest` (HTTP 400) — `Unsupported provider: ${body.provider}`
- **4.** `[Sequence]` Define `credentials`
  ```typescript
  const credentials: ConnectionCredentials = { apiKey: body.apiKey, hostUrl: body.hostUrl, username: body.username, password: body.password, }
  ```
- **5.** `[Sequence]` Calls `adapter.testConnection` and stores result as `testResult`
- **6.** `[If]` `!testResult.ok`
  - **6.1.** `[Error]` Throws `BadRequest` (HTTP 400) — testResult.message || 'Failed to authenticate with provider'
- **7.** `[Sequence]` Define `finalCredentials`
  ```typescript
  const finalCredentials = testResult.credentials || credentials
  ```
- **8.** `[Sequence]` Calls `encryptConnectionData` and stores result as `encryptedData`
- **9.** `[Sequence]` Define `profile`, `externalId`
  ```typescript
  const profile = testResult.profile ?? null
  const externalId = profile?.id || body.username || 'default'
  ```
- **10.** `[Sequence]` Calls `this.saveManualConnectionRecord` and stores result as `connection`
- **11.** `[If]` `!connection`
  - **11.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Failed to save connection'
- **12.** `[Return]` 
  ```json
  {
    "success": true,
    "connection": {
      "id": "<connection.id>",
      "provider": "<connection.provider>",
      "displayName": "<connection.displayName>",
      "status": "<connection.status>"
    }
  }
  ```

#### `getConnection(userId, connectionId)` (L282)
Retrieves single connected account details strictly by connection ID.

- **1.** `[Sequence]` Database `first` on `Connection` and stores it as `connection`
- **2.** `[If]` `!connection || connection.userId !== userId`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'Connection not found'
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "connection": "<this.formatConnection(connection)>"
  }
  ```

#### `updateConnection(userId, connectionId, body)` (L298)
Updates settings or custom profile fields for a connected account.

- **1.** `[Sequence]` Database `first` on `Connection` and stores it as `connection`
- **2.** `[If]` `!connection || connection.userId !== userId`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'Connection not found'
- **3.** `[Sequence]` Define `mergedSettings`
  ```typescript
  let mergedSettings = connection.settings
  ```
- **4.** `[If]` `body.settings !== undefined`
  - **4.1.** `[Sequence]` Define `current`
    ```typescript
    const current = typeof connection.settings === "object" && connection.settings !== null && !Array.isArray(connection.settings) ? (connection.settings as Record<string, unknown>) : {}
    ```
  - **4.2.** `[Sequence]` Assign `mergedSettings`
    ```typescript
    mergedSettings = { ...current, ...body.settings, } as typeof connection.settings
    ```
- **5.** `[Sequence]` Database `update` on `Connection` and stores it as `updated`
- **6.** `[If]` `!updated`
  - **6.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'Connection not found'
- **7.** `[Return]` 
  ```json
  {
    "success": true,
    "connection": "<this.formatConnection(updated)>",
    "message": "Connection updated successfully"
  }
  ```

#### `deleteConnection(userId, connectionId)` (L344)
Disconnects / deletes a connected account strictly by connection ID.

- **1.** `[Sequence]` Database `first` on `Connection` and stores it as `connection`
- **2.** `[If]` `!connection || connection.userId !== userId`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'Connection not found'
- **3.** `[Sequence]` Database `deleteAll` on `Connection`
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "id": "<connection.id>",
    "message": "Connection disconnected successfully"
  }
  ```

#### `getAuthUrl(userId, connectionIdOrProvider, query)` (L363)
Generates OAuth authorization initiation URL for target connection or provider.

- **1.** `[Sequence]` Define `normalized`, `provider`
  ```typescript
  const normalized = connectionIdOrProvider.trim().toUpperCase()
  let provider: ConnectionProvider | null = null
  ```
- **2.** `[If]` `this.REGISTERED_PROVIDERS.includes(normalized)`
  - **2.1.** `[Sequence]` Assign `provider`
    ```typescript
    provider = normalized as ConnectionProvider
    ```
- **3.** `[Else]` Otherwise
  - **3.1.** `[Sequence]` Database `first` on `Connection` and stores it as `existing`
  - **3.2.** `[If]` `existing && existing.userId === userId`
    - **3.2.1.** `[Sequence]` Assign `provider`
      ```typescript
      provider = existing.provider
      ```
- **4.** `[If]` `!provider`
  - **4.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'Provider or connection not found'
- **5.** `[Sequence]` Calls `getConnectionAdapter` and stores result as `adapter`
- **6.** `[If]` `!adapter.capabilities.supportsOAuth`
  - **6.1.** `[Error]` Throws `BadRequest` (HTTP 400) — `Provider ${provider} does not support OAuth authentication`
- **7.** `[If]` `!API_URLS.next`
  - **7.1.** `[Error]` Throws `Error` — 'Missing required environment variable: NEXT_PUBLIC_URL'
- **8.** `[Sequence]` Define `apiBaseUrl`, `redirectUri`, `codeVerifier`
  ```typescript
  const apiBaseUrl = `${API_URLS.next.replace(/\/+$/, "")}/elysia`
  const redirectUri = query?.redirectUri?.trim() || `${apiBaseUrl}/eleuthia/connections/${provider.toLowerCase()}/callback`
  const codeVerifier = crypto.randomBytes(ELEUTHIA_AUTH.TOKEN_BYTES).toString('base64url')
  ```
- **9.** `[Sequence]` Calls `createOAuthStateToken` and stores result as `stateToken`
- **10.** `[Sequence]` Calls `adapter.getAuthUrl` and stores result as `authResult`
- **11.** `[Return]` 
  ```json
  {
    "success": true,
    "url": "<authResult.url>",
    "state": "<stateToken>",
    "provider": "<provider>"
  }
  ```

#### `resolveOAuthCallbackContext(userId, connectionIdOrProvider, query, apiBaseUrl)`: `Promise<{ provider: ConnectionProvider redirectUri: string codeVerifier?: string hostUrl?: string }>` (L420)

- **1.** `[If]` `query.state`
  - **1.1.** `[Sequence]` Calls `verifyOAuthStateToken` and stores result as `statePayload`
  - **1.2.** `[If]` `!statePayload`
    - **1.2.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Invalid or expired OAuth state token'
  - **1.3.** `[If]` `statePayload.userId !== userId`
    - **1.3.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'OAuth state user mismatch'
  - **1.4.** `[Return]` 
    ```json
    {
      "provider": "<statePayload.provider>",
      "redirectUri": "<statePayload.redirectUri>",
      "codeVerifier": "<statePayload.codeVerifier>",
      "hostUrl": "<statePayload.hostUrl>"
    }
    ```
- **2.** `[Sequence]` Define `provider`, `normalized`
  ```typescript
  let provider: ConnectionProvider | null = null
  const normalized = connectionIdOrProvider.trim().toUpperCase()
  ```
- **3.** `[If]` `this.REGISTERED_PROVIDERS.includes(normalized)`
  - **3.1.** `[Sequence]` Assign `provider`
    ```typescript
    provider = normalized as ConnectionProvider
    ```
- **4.** `[Else]` Otherwise
  - **4.1.** `[Sequence]` Database `first` on `Connection` and stores it as `existing`
  - **4.2.** `[If]` `existing && existing.userId === userId`
    - **4.2.1.** `[Sequence]` Assign `provider`
      ```typescript
      provider = existing.provider
      ```
- **5.** `[If]` `!provider`
  - **5.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Missing OAuth state parameter and provider could not be resolved'
- **6.** `[Return]` 
  ```json
  {
    "provider": "<provider>",
    "redirectUri": "<`${apiBaseUrl}/eleuthia/connections/${provider.toLowerCase()}/callback`>"
  }
  ```

#### `upsertOAuthConnectionRecord(p)` (L466)

- **1.** `[Sequence]` Define `{ userId, connectionIdOrProvider, resolvedProvider, adapter, encryptedData, externalId, displayName, avatarUrl, profileUrl, expiresAt }`
  ```typescript
  const { userId, connectionIdOrProvider, resolvedProvider, adapter, encryptedData, externalId, displayName, avatarUrl, profileUrl, expiresAt } = p
  ```
- **2.** `[Sequence]` Database `first` on `Connection` and stores it as `target`
- **3.** `[If]` `target && target.userId === userId`
  - **3.1.** `[Sequence]` Assign `target`
    ```typescript
    target = await prisma.orm.public.Connection.where((c) => c.id.eq(target!.id)).update({ encryptedData, status: "CONNECTED", errorMessage: null, externalId, displayName, avatarUrl, ...
    ```
- **4.** `[Else]` Otherwise
  - **4.1.** `[Sequence]` Database `query` on `Connection` and stores it as `existingQuery`
  - **4.2.** `[If]` `externalId`
    - **4.2.1.** `[Sequence]` Assign `existingQuery`
      ```typescript
      existingQuery = existingQuery.where((c) => c.externalId.eq(externalId))
      ```
  - **4.3.** `[Sequence]` Calls `existingQuery.first` and stores result as `existing`
  - **4.4.** `[If]` `existing`
    - **4.4.1.** `[Sequence]` Assign `target`
      ```typescript
      target = await prisma.orm.public.Connection.where((c) => c.id.eq(existing.id)).update({ encryptedData, status: "CONNECTED", errorMessage: null, displayName, avatarUrl, profileUrl, ...
      ```
  - **4.5.** `[Else]` Otherwise
    - **4.5.1.** `[Sequence]` Assign `target`
      ```typescript
      target = await prisma.orm.public.Connection.create({ userId, provider: resolvedProvider, authType: adapter.authType ?? "OAUTH2", encryptedData, status: "CONNECTED", externalId, ...
      ```
- **5.** `[If]` `!target`
  - **5.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Failed to connect account'
- **6.** `[Return]`  — `target`

#### `handleOAuthCallback(userId, connectionIdOrProvider, query)` (L535)

- **1.** `[If]` `query.error`
  - **1.1.** `[Error]` Throws `BadRequest` (HTTP 400) — query.error_description || query.error
- **2.** `[Sequence]` Define `authCode`
  ```typescript
  const authCode = query.code || query.request_reference || query.reference
  ```
- **3.** `[If]` `!authCode`
  - **3.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Missing required OAuth code or state parameter'
- **4.** `[If]` `!API_URLS.next`
  - **4.1.** `[Error]` Throws `Error` — 'Missing required environment variable: NEXT_PUBLIC_URL'
- **5.** `[Sequence]` Define `apiBaseUrl`
  ```typescript
  const apiBaseUrl = `${API_URLS.next.replace(/\/+$/, "")}/elysia`
  ```
- **6.** `[Sequence]` Calls `this.resolveOAuthCallbackContext` and stores result as `{ provider: resolvedProvider, redirectUri, codeVerifier, hostUrl }`
- **7.** `[Sequence]` Calls `getConnectionAdapter` and stores result as `adapter`
- **8.** `[Sequence]` Calls `adapter.exchangeAuthCode` and stores result as `tokens`
- **9.** `[Sequence]` Calls `adapter.getProfile` and stores result as `profile`
- **10.** `[Sequence]` Calls `encryptConnectionData` and stores result as `encryptedData`
- **11.** `[Sequence]` Define `externalId`, `displayName`, `avatarUrl`, `profileUrl`, `expiresAt`
  ```typescript
  const externalId = profile.id || profile.username || null
  const displayName = profile.displayName || profile.username || null
  const avatarUrl = profile.avatarUrl || null
  const profileUrl = profile.profileUrl || null
  const expiresAt = tokens.expiresAt ? new Date(tokens.expiresAt) : null
  ```
- **12.** `[Sequence]` Calls `this.upsertOAuthConnectionRecord` and stores result as `target`
- **13.** `[Return]` 
  ```json
  {
    "success": true,
    "connection": "<this.formatConnection(target)>",
    "message": "Account connected successfully"
  }
  ```

#### `mapSyncItemForImport(item, defaultProvider)` (L597)
Triggers immediate synchronization of library, watchlist, or games from provider.

- **1.** `[Sequence]` Define `prov`, `externalIds`
  ```typescript
  const prov = item.provider || defaultProvider || ''.toUpperCase()
  const externalIds: Record<string, unknown> = { ...(item.externalIds || {}) }
  ```
- **2.** `[If]` `prov.includes('ANILIST')`
  - **2.1.** `[Sequence]` Assign `externalIds.anilistId`
    ```typescript
    externalIds.anilistId = item.externalId
    ```
- **3.** `[Else]` Otherwise
  - **3.1.** `[If]` `prov.includes('MAL')`
    - **3.1.1.** `[Sequence]` Assign `externalIds.malId`
      ```typescript
      externalIds.malId = item.externalId
      ```
  - **3.2.** `[Else]` Otherwise
    - **3.2.1.** `[If]` `prov.includes('SIMKL')`
      - **3.2.1.1.** `[Sequence]` Assign `externalIds.simklId`
        ```typescript
        externalIds.simklId = item.externalId
        ```
    - **3.2.2.** `[Else]` Otherwise
      - **3.2.2.1.** `[If]` `prov.includes('BANGUMI')`
        - **3.2.2.1.1.** `[Sequence]` Assign `externalIds.bangumiId`
          ```typescript
          externalIds.bangumiId = item.externalId
          ```
      - **3.2.2.2.** `[Else]` Otherwise
        - **3.2.2.2.1.** `[If]` `prov.includes('MANGAUPDATES')`
          - **3.2.2.2.1.1.** `[Sequence]` Assign `externalIds.mangaUpdatesId`
            ```typescript
            externalIds.mangaUpdatesId = item.externalId
            ```
        - **3.2.2.2.2.** `[Else]` Otherwise
          - **3.2.2.2.2.1.** `[If]` `prov.includes('MANGABAKA')`
            - **3.2.2.2.2.1.1.** `[Sequence]` Assign `externalIds.mangabakaId`
              ```typescript
              externalIds.mangabakaId = item.externalId
              ```
          - **3.2.2.2.2.2.** `[Else]` Otherwise
            - **3.2.2.2.2.2.1.** `[If]` `prov.includes('TRAKT')`
              - **3.2.2.2.2.2.1.1.** `[Sequence]` Assign `externalIds.traktId`
                ```typescript
                externalIds.traktId = item.externalId
                ```
            - **3.2.2.2.2.2.2.** `[Else]` Otherwise
              - **3.2.2.2.2.2.2.1.** `[If]` `prov.includes('HIKKA')`
                - **3.2.2.2.2.2.2.1.1.** `[Sequence]` Assign `externalIds.hikkaId`
                  ```typescript
                  externalIds.hikkaId = item.externalId
                  ```
              - **3.2.2.2.2.2.2.2.** `[Else]` Otherwise
                - **3.2.2.2.2.2.2.2.1.** `[If]` `prov.includes('RADARR')`
                  - **3.2.2.2.2.2.2.2.1.1.** `[Sequence]` Assign `externalIds.tmdbId`
                    ```typescript
                    externalIds.tmdbId = item.externalId
                    ```
                - **3.2.2.2.2.2.2.2.2.** `[Else]` Otherwise
                  - **3.2.2.2.2.2.2.2.2.1.** `[If]` `prov.includes('TVDB') || prov.includes('SONARR')`
                    - **3.2.2.2.2.2.2.2.2.1.1.** `[Sequence]` Assign `externalIds.tvDBId`
                      ```typescript
                      externalIds.tvDBId = item.externalId
                      ```
                  - **3.2.2.2.2.2.2.2.2.2.** `[Else]` Otherwise
                    - **3.2.2.2.2.2.2.2.2.2.1.** `[If]` `prov.includes('DEEZER')`
                      - **3.2.2.2.2.2.2.2.2.2.1.1.** `[Sequence]` Assign `externalIds.deezerId`
                        ```typescript
                        externalIds.deezerId = item.externalId
                        ```
- **4.** `[Return]` 
  ```json
  {
    "mediaType": "<item.mediaType || 'anime'.toLowerCase()>",
    "title": "<item.title>",
    "status": "<item.status || 'PLANNED'>",
    "score": "<item.score>",
    "progress": "<item.progress>",
    "progressVolumes": "<item.progressVolumes>",
    "notes": "<item.notes>",
    "startedAt": "<item.startedAt>",
    "completedAt": "<item.completedAt>",
    "externalIds": "<externalIds>"
  }
  ```

#### `fetchAdapterLibraryItems(adapter, credentials, provider)` (L642)

- **1.** `[Sequence]` Define `rawItems`
  ```typescript
  const rawItems: Array<Parameters<typeof EleuthiaConnectionsServ.mapSyncItemForImport>[0]> = []
  ```
- **2.** `[If]` `adapter.getLibrary`
  - **2.1.** `[Sequence]` Calls `adapter.getLibrary(credentials).catch` and stores result as `items`
  - **2.2.** `[If]` `Array.isArray(items)`
- **3.** `[Else]` Otherwise
  - **3.1.** `[If]` `adapter.getGames`
    - **3.1.1.** `[Sequence]` Calls `adapter.getGames(credentials).catch` and stores result as `games`
    - **3.1.2.** `[If]` `Array.isArray(games)`
      - **3.1.2.1.** `[Loop]` Iterate `const game` over `games`
- **4.** `[Return]`  — `rawItems`

#### `syncConnection(userId, connectionId)` (L665)

- **1.** `[Sequence]` Database `first` on `Connection` and stores it as `connection`
- **2.** `[If]` `!connection || connection.userId !== userId`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'Connection not found'
- **3.** `[Sequence]` Calls `decryptConnectionData` and stores result as `credentials`
- **4.** `[Sequence]` Calls `getConnectionAdapter` and stores result as `adapter`
- **5.** `[Sequence]` Calls `this.fetchAdapterLibraryItems` and stores result as `rawItems`
- **6.** `[Sequence]` Define `syncedItemsCount`
  ```typescript
  const syncedItemsCount = rawItems.length
  ```
- **7.** `[If]` `rawItems.length > 0`
  - **7.1.** `[Try]` Try block
    - **7.1.1.** `[Sequence]` Define `mappedItems`
      ```typescript
      const mappedItems = rawItems.map((item) => this.mapSyncItemForImport(item, connection.provider))
      ```
    - **7.1.2.** `[Sequence]` Calls `BorealisListsServ.importUserLists` and stores result as `importSummary`
    - **7.1.3.** `[Sequence]` Calls `Array.from` and stores result as `touchedTypes`
    - **7.1.4.** `[Sequence]` Calls `ActivityServ.recordImportOrSyncSummaryActivity`
    - **7.1.5.** `[Sequence]` Calls `EleuthiaUsersServ.evaluateBadgesNonBlocking`
  - **7.2.** `[Catch]` Catch (`err`)
    - **7.2.1.** `[Sequence]` Calls `console.error`
- **8.** `[Sequence]` Database `update` on `Connection` and stores it as `updated`
- **9.** `[If]` `!updated`
  - **9.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'Connection not found'
- **10.** `[Return]` 
  ```json
  {
    "success": true,
    "id": "<updated.id>",
    "lastSyncedAt": "<toDate(updated.lastSyncedAt!).toISOString()>",
    "syncedItemsCount": "<syncedItemsCount>",
    "message": "Library synced successfully"
  }
  ```

#### `testConnection(userId, connectionId)` (L724)
Tests connection health and validity against external provider API.

- **1.** `[Sequence]` Database `first` on `Connection` and stores it as `connection`
- **2.** `[If]` `!connection || connection.userId !== userId`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'Connection not found'
- **3.** `[Sequence]` Calls `decryptConnectionData` and stores result as `credentials`
- **4.** `[Sequence]` Calls `getConnectionAdapter` and stores result as `adapter`
- **5.** `[Sequence]` Calls `adapter.testConnection` and stores result as `testResult`
- **6.** `[Sequence]` Define `newStatus`, `newErrorMessage`
  ```typescript
  const newStatus: ConnectionStatus = testResult.ok ? "CONNECTED" : "ERROR"
  const newErrorMessage = testResult.ok ? null : testResult.message || "Health check failed"
  ```
- **7.** `[Sequence]` Database `update` on `Connection`
- **8.** `[Return]` 
  ```json
  {
    "success": true,
    "ok": "<testResult.ok>",
    "status": "<newStatus>",
    "message": "<testResult.message || testResult.ok ? \"Connection active\" : \"Connection failed\">",
    "profile": "<testResult.profile ?? null>"
  }
  ```

#### `lookupLastFmByMbid(baseUrl, apiKey, mbid, isAlbum)` (L756)
Dispatches media search query or direct ID lookup via third-party provider proxy.

- **1.** `[Sequence]` Define `method`
  ```typescript
  const method = isAlbum ? "album.getInfo" : "track.getInfo"
  ```
- **2.** `[Sequence]` Calls `fetch` and stores result as `res`
- **3.** `[If]` `res.ok`
  - **3.1.** `[Sequence]` Define `data`, `item`
    ```typescript
    const data = (await res.json()) as LastFmApiResponse
    const item = data?.album || data?.track
    ```
  - **3.2.** `[If]` `item`
    - **3.2.1.** `[Sequence]` Define `img`, `artistName`
      ```typescript
      const img = (item.image || item.album?.image) ?.slice() ?.reverse() ?.find((i) => i["#text"]?.trim())?.["#text"] || null
      const artistName = typeof item.artist === "string" ? item.artist : item.artist?.name || ""
      ```
    - **3.2.2.** `[Return]` 
      ```json
      {
        "success": true,
        "provider": "LASTFM",
        "results": [
          {
            "id": "<item.mbid || item.url || mbid>",
            "externalId": "<item.url || item.mbid || mbid>",
            "provider": "LASTFM",
            "mediaType": "<isAlbum ? \"MUSIC_ALBUM\" : \"MUSIC_TRACK\">",
            "format": "<isAlbum ? \"ALBUM\" : \"TRACK\">",
            "title": {
              "userPreferred": "<`${item.name}${artistName ? ` - ${artistName}` : \"\"}`.trim()>",
              "english": "<item.name>"
            },
            "coverImage": "<img ? { large: img, medium: img } : undefined>",
            "url": "<item.url>"
          }
        ]
      }
      ```
- **4.** `[Return]`  — `null`

#### `searchLastFmProxy(query)` (L794)

- **1.** `[Sequence]` Define `apiKey`, `searchQuery`
  ```typescript
  const apiKey = Bun.env.LASTFM_API_KEY?.trim()
  const searchQuery = query.q || query.id || ''.trim()
  ```
- **2.** `[If]` `!apiKey || !searchQuery`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "provider": "LASTFM",
      "results": []
    }
    ```
- **3.** `[Try]` Try block
  - **3.1.** `[Sequence]` Define `rawType`, `isAlbum`, `baseUrl`, `idCandidate`
    ```typescript
    const rawType = query.type?.toUpperCase()
    const isAlbum = rawType === 'ALBUM' || rawType === 'MUSIC_ALBUM'
    const baseUrl = API_URLS.lastFm
    const idCandidate = query.id || searchQuery.trim()
    ```
  - **3.2.** `[Sequence]` Calls `idCandidate.match` and stores result as `mbidMatch`
  - **3.3.** `[If]` `mbidMatch?.[1]`
    - **3.3.1.** `[Sequence]` Calls `this.lookupLastFmByMbid` and stores result as `direct`
    - **3.3.2.** `[If]` `direct`
      - **3.3.2.1.** `[Return]`  — `direct`
  - **3.4.** `[Sequence]` Define `method`, `paramKey`
    ```typescript
    const method = isAlbum ? "album.search" : "track.search"
    const paramKey = isAlbum ? "album" : "track"
    ```
  - **3.5.** `[Sequence]` Calls `Math.min` and stores result as `limit`
  - **3.6.** `[Sequence]` Calls `fetch` and stores result as `res`
  - **3.7.** `[If]` `res.ok`
    - **3.7.1.** `[Sequence]` Define `data`, `list`, `normalized`, `results`
      ```typescript
      const data = (await res.json()) as LastFmApiResponse
      const list = isAlbum ? data?.results?.albummatches?.album : data?.results?.trackmatches?.track
      const normalized = Array.isArray(list) ? list : list ? [list] : []
      const results = normalized.map((item) => { const img = item.image?.reverse()?.find((i) => i["#text"]?.trim())?.["#text"] || null return { id: item.mbid || item.url, externalId: item.url || item.mbid || `${item.artist} - ${item.name}`, provider: "LASTFM", mediaType: isAlbum ? "MUSIC_ALBUM" : "MUSIC_TRACK", ...)
      ```
    - **3.7.2.** `[Return]` 
      ```json
      {
        "success": true,
        "provider": "LASTFM",
        "results": "<results>"
      }
      ```
- **4.** `[Catch]` Catch (`err`)
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "provider": "LASTFM",
    "results": []
  }
  ```

#### `lookupDirectProxyItem(provider, id, userConnection, type)` (L844)

- **1.** `[Try]` Try block
  - **1.1.** `[Sequence]` Calls `SearchProxyManager.getById` and stores result as `direct`
  - **1.2.** `[If]` `!direct`
    - **1.2.1.** `[Return]`  — `null`
  - **1.3.** `[Sequence]` Define `hasValidExt`, `hasValidId`, `finalId`
    ```typescript
    const hasValidExt = Boolean(direct.externalId) && direct.externalId !== 'undefined' && direct.externalId !== 'null'
    const hasValidId = Boolean(direct.id) && direct.id !== 'undefined' && direct.id !== 'null'
    const finalId = hasValidExt ? direct.externalId : hasValidId ? direct.id : id
    ```
  - **1.4.** `[Return]` 
    ```json
    {
      "...direct": "...",
      "id": "<hasValidId ? direct.id : finalId>",
      "externalId": "<String(finalId)>"
    }
    ```
- **2.** `[Catch]` Catch (`err`)
  - **2.1.** `[Return]`  — `null`

#### `resolveUserConnectionForProxy(userId, provider)` (L861)

- **1.** `[Sequence]` Database `first` on `Connection` and stores it as `userConnRaw`
- **2.** `[Return]`  — `userConnRaw ? { ...userConnRaw, expiresAt: userConnRaw.expiresAt ? toDate(userConnRaw.expiresAt) : null, } : null`

#### `buildProxyFallbackUrl(prov, extId, mType)`: `string` (L871)

- **1.** `[Sequence]` Define `isManga`, `isMovie`, `isTv`
  ```typescript
  const isManga = mType === 'MANGA' || mType === 'BOOK'
  const isMovie = mType === 'MOVIE'
  const isTv = mType === 'TV'
  ```
- **2.** `[Switch]` Branch on `prov`
  - **2.1.** `[Case]` Case `'ANILIST'`
    - **2.1.1.** `[Return]`  — ``https://anilist.co/${isManga ? "manga" : "anime"}/${extId}``
  - **2.2.** `[Case]` Case `'MAL'`
    - **2.2.1.** `[Return]`  — ``https://myanimelist.net/${isManga ? "manga" : "anime"}/${extId}``
  - **2.3.** `[Case]` Case `'BANGUMI'`
    - **2.3.1.** `[Return]`  — ``https://bgm.tv/subject/${extId}``
  - **2.4.** `[Case]` Case `'HIKKA'`
    - **2.4.1.** `[Return]`  — ``https://hikka.io/${isManga ? "manga" : "anime"}/${extId}``
  - **2.5.** `[Case]` Case `'MANGAUPDATES'`
    - **2.5.1.** `[Return]`  — ``https://www.mangaupdates.com/series/${extId}``
  - **2.6.** `[Case]` Case `'MANGABAKA'`
    - **2.6.1.** `[Return]`  — ``https://mangabaka.org/series/${extId}``
  - **2.7.** `[Case]` Case `'TRAKT'`
    - **2.7.1.** `[Return]`  — ``https://trakt.tv/${isMovie ? "movies" : "shows"}/${extId}``
  - **2.8.** `[Case]` Case `'SIMKL'`
  - **2.9.** `[Case]` Default
    - **2.9.1.** `[Return]`  — ``https://simkl.com/${isMovie ? "movies" : isTv ? "tv" : "anime"}/${extId}``

#### `prepareProxySearch(userId, provider, query)` (L896)

- **1.** `[Sequence]` Calls `this.resolveUserConnectionForProxy` and stores result as `userConnection`
- **2.** `[Sequence]` Define `searchQuery`, `isExplicitIdOnly`, `directItem`
  ```typescript
  const searchQuery = query.q || ''.trim()
  const isExplicitIdOnly = Boolean(query.id) && !searchQuery || /^(?:id:|#|[a-z]+:|https?:\/\/|tt\d+$)/i.test(searchQuery)
  const directItem = query.id ? await this.lookupDirectProxyItem(provider, query.id, userConnection, query.type) : null
  ```
- **3.** `[If]` `directItem && isExplicitIdOnly`
  - **3.1.** `[Return]` 
    ```json
    {
      "early": "<{ success: true, provider, results: [directItem] } as const>"
    }
    ```
- **4.** `[If]` `!searchQuery`
  - **4.1.** `[Return]` 
    ```json
    {
      "early": "<{ success: true, provider, results: directItem ? [directItem] : [], } as const>"
    }
    ```
- **5.** `[Return]` 
  ```json
  {
    "early": null,
    "userConnection": "<userConnection>",
    "searchQuery": "<searchQuery>",
    "directItem": "<directItem>"
  }
  ```

#### `searchProxy(userId, query)` (L922)

- **1.** `[Sequence]` Define `rawProvider`, `provider`
  ```typescript
  const rawProvider = query.provider.trim().toUpperCase()
  const provider = rawProvider as ConnectionProvider
  ```
- **2.** `[If]` `rawProvider === 'LASTFM'`
  - **2.1.** `[Return]`  — `await this.searchLastFmProxy(query)`
- **3.** `[Sequence]` Calls `this.prepareProxySearch` and stores result as `prep`
- **4.** `[If]` `prep.early`
  - **4.1.** `[Return]`  — `prep.early`
- **5.** `[Sequence]` Define `{ userConnection, searchQuery, directItem }`
  ```typescript
  const { userConnection, searchQuery, directItem } = prep
  ```
- **6.** `[Sequence]` Calls `SearchProxyManager.search` and stores result as `results`
- **7.** `[Sequence]` Define `buildFallbackUrl`, `combinedRaw`, `cleanedResults`
  ```typescript
  const buildFallbackUrl = (prov: string, extId: string, mType?: string) => this.buildProxyFallbackUrl(prov, extId, mType)
  const combinedRaw = directItem ? [directItem, ...(results || []).filter((r) => String(r.externalId || r.id) !== String(directItem.externalId || directItem.id))] : results || []
  const cleanedResults = combinedRaw.map((r, idx: number) => { const hasValidExt = Boolean(r.externalId) && r.externalId !== "undefined" && r.externalId !== "null" const hasValidId = Boolean(r.id) && r.id !== "undefined" && r.id !== "null" const finalId = hasValidExt ? r.externalId : hasValidId ? r.id : String(idx) return { ...r, ...)
  ```
- **8.** `[Return]` 
  ```json
  {
    "success": true,
    "provider": "<provider>",
    "results": "<cleanedResults>"
  }
  ```

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/eleuthia/constants.ts](../constants.md) ([[apps/eleuthia/constants]]) — `ELEUTHIA_AUTH`, `ELEUTHIA_LIMITS`
- [constants.ts](../../../constants.md) ([[constants]]) — `API_URLS`
- [core/base/base.serv.ts](../../../core/base/base.serv.md) ([[core/base/base.serv]]) — `BaseService`
- [core/errors/http-errors.ts](../../../core/errors/http-errors.md) ([[core/errors/http-errors]]) — `NotFound`, `BadRequest`
- [apps/borealis/lists/lists.serv.ts](../../borealis/lists/lists.serv.md) ([[apps/borealis/lists/lists.serv]]) — `BorealisListsServ`
- [apps/eleuthia/activity/activity.serv.ts](../activity/activity.serv.md) ([[apps/eleuthia/activity/activity.serv]]) — `ActivityServ`
- [apps/eleuthia/users/users.serv.ts](../users/users.serv.md) ([[apps/eleuthia/users/users.serv]]) — `EleuthiaUsersServ`

### External / Workspace Packages
- `node:crypto` — `crypto`
- `@NamelessLiberty/db` — `prisma`, `and`, `toDate`, `countOf`
- `@NamelessLiberty/db` — `ConnectionProvider`, `ConnectionStatus`, `ConnectionAuthType`
- `@NamelessLiberty/connections` — `encryptConnectionData`, `decryptConnectionData`, `createOAuthStateToken`, `verifyOAuthStateToken`, `getConnectionAdapter`, `getSupportedProviders`, `SearchProxyManager`
- `@NamelessLiberty/connections` — `MediaType`, `OAuthTokens`, `ConnectionCredentials`

### Called By / Imported By
- [apps/eleuthia/connections/connections.ctrl.ts](./connections.ctrl.md) ([[apps/eleuthia/connections/connections.ctrl]]) — `EleuthiaConnectionsServ`
