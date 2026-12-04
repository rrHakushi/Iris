# servarr.serv.ts

- **Source**: [`apps/servarr/core/servarr.serv.ts`](../../../../../../../apps/elysia/src/apps/servarr/core/servarr.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `ServarrServ extends BaseService`

## Exported Types, Methods & Algorithms

### `type ServarrApp` (L9)

### `type ServarrCombinedAdapter` (L13)

### `interface ServarrConnectionContext` (L15)

### `interface SonarrAnimeConfig` (L24)

### `interface SonarrTvConfig` (L32)

### `interface RadarrMovieConfig` (L39)

### `interface RadarrAnimeConfig` (L46)

### `function getSourceExternalId` (L65)

- **1.** `[If]` `!Array.isArray(sources)`
  - **1.1.** `[Return]`  — `undefined`
- **2.** `[Sequence]` Calls `sources.find` and stores result as `match`
- **3.** `[Return]`  — `match?.externalId ? String(match.externalId) : undefined`

### `function resolveAnimeTvdbId` (L71)

- **1.** `[If]` `anime.tvDBId && anime.tvDBId > 0`
  - **1.1.** `[Return]`  — `anime.tvDBId`
- **2.** `[Sequence]` Define `rawId`
  ```typescript
  const rawId = getSourceExternalId(anime.sources, 'TVDB') ?? getSourceExternalId(anime.sources, 'THETVDB')
  ```
- **3.** `[If]` `rawId`
  - **3.1.** `[Sequence]` Calls `parseInt` and stores result as `parsed`
  - **3.2.** `[If]` `!isNaN(parsed) && parsed > 0`
    - **3.2.1.** `[Return]`  — `parsed`
- **4.** `[Return]`  — `undefined`

### `function resolveAnimeImdbId` (L81)

- **1.** `[Return]`  — `getSourceExternalId(anime.sources, 'IMDB')`

### `function resolveAnimeTmdbId` (L85)

- **1.** `[Sequence]` Calls `getSourceExternalId` and stores result as `rawId`
- **2.** `[If]` `rawId`
  - **2.1.** `[Sequence]` Calls `parseInt` and stores result as `parsed`
  - **2.2.** `[If]` `!isNaN(parsed) && parsed > 0`
    - **2.2.1.** `[Return]`  — `parsed`
- **3.** `[Return]`  — `undefined`

### `function resolveTvTvdbId` (L94)

- **1.** `[If]` `tv.tvDBId && tv.tvDBId > 0`
  - **1.1.** `[Return]`  — `tv.tvDBId`
- **2.** `[Sequence]` Define `rawId`
  ```typescript
  const rawId = getSourceExternalId(tv.sources, 'TVDB') ?? getSourceExternalId(tv.sources, 'THETVDB')
  ```
- **3.** `[If]` `rawId`
  - **3.1.** `[Sequence]` Calls `parseInt` and stores result as `parsed`
  - **3.2.** `[If]` `!isNaN(parsed) && parsed > 0`
    - **3.2.1.** `[Return]`  — `parsed`
- **4.** `[Return]`  — `undefined`

### `function resolveMovieTmdbId` (L104)

- **1.** `[If]` `movie.tmdbId && movie.tmdbId > 0`
  - **1.1.** `[Return]`  — `movie.tmdbId`
- **2.** `[Sequence]` Calls `getSourceExternalId` and stores result as `rawId`
- **3.** `[If]` `rawId`
  - **3.1.** `[Sequence]` Calls `parseInt` and stores result as `parsed`
  - **3.2.** `[If]` `!isNaN(parsed) && parsed > 0`
    - **3.2.1.** `[Return]`  — `parsed`
- **4.** `[Return]`  — `undefined`

### `function isSonarrEnabled` (L146)

- **1.** `[Sequence]` Calls `getServarrSettings` and stores result as `servarr`
- **2.** `[If]` `!servarr`
  - **2.1.** `[Return]`  — `true`
- **3.** `[If]` `typeofservarr.sonarrEnabled === 'boolean'`
  - **3.1.** `[Return]`  — `servarr.sonarrEnabled`
- **4.** `[If]` `typeofservarr.sonarr?.enabled === 'boolean'`
  - **4.1.** `[Return]`  — `servarr.sonarr.enabled`
- **5.** `[Return]`  — `true`

### `function isRadarrEnabled` (L154)

- **1.** `[Sequence]` Calls `getServarrSettings` and stores result as `servarr`
- **2.** `[If]` `!servarr`
  - **2.1.** `[Return]`  — `true`
- **3.** `[If]` `typeofservarr.radarrEnabled === 'boolean'`
  - **3.1.** `[Return]`  — `servarr.radarrEnabled`
- **4.** `[If]` `typeofservarr.radarr?.enabled === 'boolean'`
  - **4.1.** `[Return]`  — `servarr.radarr.enabled`
- **5.** `[Return]`  — `true`

### `function parseSonarrAnimeConfig` (L162)

- **1.** `[Sequence]` Calls `getServarrSettings` and stores result as `servarr`
- **2.** `[Sequence]` Define `cfg`
  ```typescript
  const cfg = servarr?.sonarrAnime ?? servarr?.sonarr?.anime
  ```
- **3.** `[Return]` 
  ```json
  {
    "enabled": "<cfg?.enabled ?? true>",
    "monitored": "<cfg?.monitored ?? true>",
    "listStatuses": "<listStatusesOr(cfg?.listStatuses, [\"PLANNED\", \"IN_PROGRESS\"])>",
    "animeStatuses": "<mediaStatusesOr(cfg?.animeStatuses, [\"RELEASED\", \"RELEASING\"])>",
    "animeFormats": "<Array.isArray(cfg?.animeFormats) && cfg.animeFormats.length > 0 ? cfg.animeFormats : ([\"TV\", \"TV_SHORT\"] as AnimeFormat[])>"
  }
  ```

### `function parseSonarrTvConfig` (L174)

- **1.** `[Sequence]` Calls `getServarrSettings` and stores result as `servarr`
- **2.** `[Sequence]` Define `cfg`
  ```typescript
  const cfg = servarr?.sonarrTv ?? servarr?.sonarr?.tv
  ```
- **3.** `[Return]` 
  ```json
  {
    "enabled": "<cfg?.enabled ?? true>",
    "monitored": "<cfg?.monitored ?? true>",
    "listStatuses": "<listStatusesOr(cfg?.listStatuses, [\"PLANNED\", \"IN_PROGRESS\"])>",
    "tvStatuses": "<mediaStatusesOr(cfg?.tvStatuses, [\"RELEASING\", \"RELEASED\"])>"
  }
  ```

### `function parseRadarrMovieConfig` (L185)

- **1.** `[Sequence]` Calls `getServarrSettings` and stores result as `servarr`
- **2.** `[Sequence]` Define `cfg`
  ```typescript
  const cfg = servarr?.radarrMovie ?? servarr?.radarr?.movie
  ```
- **3.** `[Return]` 
  ```json
  {
    "enabled": "<cfg?.enabled ?? true>",
    "monitored": "<cfg?.monitored ?? true>",
    "listStatuses": "<listStatusesOr(cfg?.listStatuses, [\"PLANNED\"])>",
    "movieStatuses": "<mediaStatusesOr(cfg?.movieStatuses, [\"RELEASED\"])>"
  }
  ```

### `function parseRadarrAnimeConfig` (L196)

- **1.** `[Sequence]` Calls `getServarrSettings` and stores result as `servarr`
- **2.** `[Sequence]` Define `cfg`
  ```typescript
  const cfg = servarr?.radarrAnime ?? servarr?.radarr?.anime
  ```
- **3.** `[Return]` 
  ```json
  {
    "enabled": "<cfg?.enabled ?? true>",
    "monitored": "<cfg?.monitored ?? true>",
    "listStatuses": "<listStatusesOr(cfg?.listStatuses, [\"PLANNED\"])>",
    "animeStatuses": "<mediaStatusesOr(cfg?.animeStatuses, [\"RELEASED\", \"RELEASING\"])>",
    "animeMovieFormats": "<Array.isArray(cfg?.animeMovieFormats) && cfg.animeMovieFormats.length > 0 ? cfg.animeMovieFormats : ([\"MOVIE\"] as AnimeFormat[])>"
  }
  ```

### `function findCoverUrl` (L208)

- **1.** `[If]` `!Array.isArray(images)`
  - **1.1.** `[Return]`  — `null`
- **2.** `[Sequence]` Calls `images.find` and stores result as `match`
- **3.** `[Return]`  — `match?.url || match?.remoteUrl || null`

### `function rewriteServarrImages` (L219)

Rewrites *arr `images[]` paths to authenticated Elysia proxy routes (`/elysia/servarr/:app/mediacover/:id/:filename`) so browsers never talk directly to the upstream *arr host.

- **1.** `[If]` `!item || !Array.isArray(item.images) || !item.id`
  - **1.1.** `[Return]`  — `item`
- **2.** `[Sequence]` Define `images`
  ```typescript
  const images = item.images.map((img) => { const rawUrl: string | undefined = img?.url let proxiedUrl = rawUrl if (rawUrl && typeof rawUrl === "string") { const cleanPath = rawUrl.split("?")[0] ?? "" const filePart = cleanPath.split("/").pop() if (filePart && /\.(jpg|jpeg|png|gif|webp)$/i.test(filePart)) { ...)
  ```
- **3.** `[Return]` 
  ```json
  {
    "...item": "...",
    "images": "<images>"
  }
  ```

### `function formatServarrError` (L246)

- **1.** `[If]` `err instanceof ConnectionError`
  - **1.1.** `[If]` `typeoferr.rawError === 'string' && err.rawError.trim().startsWith('[')`
    - **1.1.1.** `[Try]` Try block
      - **1.1.1.1.** `[Sequence]` Define `parsed`
        ```typescript
        const parsed = JSON.parse(err.rawError) as Array<{ propertyName?: string errorMessage?: string }>
        ```
      - **1.1.1.2.** `[If]` `Array.isArray(parsed) && parsed.length > 0`
        - **1.1.1.2.1.** `[Return]`  — `parsed.map((e) => (e.propertyName ? `${e.propertyName}: ${e.errorMessage}` : e.errorMessage)).filter(Boolean).join('; ')`
    - **1.1.2.** `[Catch]` Catch (`err`)
  - **1.2.** `[Return]`  — `err.message || fallback`
- **2.** `[Return]`  — `err instanceof Error ? err.message : String(err) || fallback`

### `function extractServarrValidationErrors` (L269)

- **1.** `[If]` `err instanceof ConnectionError && typeoferr.rawError === 'string'`
  - **1.1.** `[Try]` Try block
    - **1.1.1.** `[Sequence]` Calls `JSON.parse` and stores result as `parsed`
    - **1.1.2.** `[If]` `Array.isArray(parsed)`
      - **1.1.2.1.** `[Return]`  — `parsed.map((item) => ({ propertyName: String(item.propertyName || ""), errorMessage: String(item.errorMessage || item.message || ""), severity: item.severity ? String(item.severity) : undefined, }))`
  - **1.2.** `[Catch]` Catch (`err`)
- **2.** `[Return]`  — `[]`

### `class ServarrServ` extends `BaseService` (L287)

#### `getConnectionContext(app, userId)`: `Promise<ServarrConnectionContext>` (L291)
Resolves active connection credentials and adapter for a given servarr app and user.

- **1.** `[Sequence]` Define `provider`
  ```typescript
  const provider = app.toUpperCase() as "RADARR" | "SONARR"
  ```
- **2.** `[Sequence]` Database `first` on `Connection` and stores it as `connection`
- **3.** `[If]` `!connection`
  - **3.1.** `[Return]` 
    ```json
    {
      "connected": false,
      "provider": "<provider>",
      "error": "<`No active ${provider} connection found`>"
    }
    ```
- **4.** `[Try]` Try block
  - **4.1.** `[Sequence]` Calls `decryptConnectionData` and stores result as `credentials`
  - **4.2.** `[Sequence]` Define `adapter`, `hostUrl`
    ```typescript
    const adapter = getConnectionAdapter(provider) as unknown as ServarrCombinedAdapter
    const hostUrl = credentials.hostUrl || (connection.settings as { hostUrl?: string })?.hostUrl || connection.profileUrl || ''
    ```
  - **4.3.** `[Return]` 
    ```json
    {
      "connected": true,
      "provider": "<provider>",
      "adapter": "<adapter>",
      "credentials": "<credentials>",
      "hostUrl": "<hostUrl>"
    }
    ```
- **5.** `[Catch]` Catch (`err`)
  - **5.1.** `[Return]` 
    ```json
    {
      "connected": true,
      "provider": "<provider>",
      "error": "<`Failed to decrypt ${provider} connection credentials`>"
    }
    ```

#### `getBlocklist(app, userId, query)` (L328)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": false,
      "provider": "<ctx.provider>",
      "records": [],
      "totalRecords": 0,
      "message": "<ctx.error>"
    }
    ```
- **3.** `[If]` `ctx.error || !ctx.adapter || !ctx.credentials`
  - **3.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "records": [],
      "totalRecords": 0,
      "message": "<ctx.error>"
    }
    ```
- **4.** `[Try]` Try block
  - **4.1.** `[Sequence]` Define `page`, `pageSize`, `sortKey`, `sortDirection`
    ```typescript
    const page = query?.page ? Number(query.page) : 1
    const pageSize = query?.pageSize ? Number(query.pageSize) : SERVARR_DEFAULT_PAGE_SIZE
    const sortKey = query?.sortKey || 'date'
    const sortDirection = query?.sortDirection || 'descending'
    ```
  - **4.2.** `[Sequence]` Calls `ctx.adapter.getBlocklist` and stores result as `data`
  - **4.3.** `[Sequence]` Define `records`, `totalRecords`
    ```typescript
    const records = Array.isArray(data) ? data : data?.records || []
    const totalRecords = typeof data?.totalRecords === "number" ? data.totalRecords : records.length
    ```
  - **4.4.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "<ctx.provider>",
      "page": "<page>",
      "pageSize": "<pageSize>",
      "totalRecords": "<totalRecords>",
      "records": "<records>"
    }
    ```
- **5.** `[Catch]` Catch (`err`)
  - **5.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "records": [],
      "totalRecords": 0,
      "message": "<err instanceof Error ? err.message : String(err) || `Failed to fetch blocklist from ${ctx.provider}`>"
    }
    ```

#### `deleteBlocklist(app, userId, query, body)` (L397)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": "<!!ctx.connected>",
      "provider": "<ctx.provider>",
      "message": "<ctx.error>"
    }
    ```
- **3.** `[Try]` Try block
  - **3.1.** `[If]` `body?.ids && Array.isArray(body.ids) && body.ids.length > 0`
    - **3.1.1.** `[Sequence]` Calls `ctx.adapter.deleteBlocklistBulk`
  - **3.2.** `[Else]` Otherwise
    - **3.2.1.** `[If]` `query?.id`
      - **3.2.1.1.** `[Sequence]` Calls `ctx.adapter.deleteBlocklist`
    - **3.2.2.** `[Else]` Otherwise
      - **3.2.2.1.** `[Return]` 
        ```json
        {
          "success": false,
          "connected": true,
          "provider": "<ctx.provider>",
          "message": "No blocklist ID or ids array provided"
        }
        ```
  - **3.3.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "<ctx.provider>"
    }
    ```
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "message": "<err instanceof Error ? err.message : String(err) || 'Failed to remove item from blocklist'>"
    }
    ```

#### `executeCommand(app, userId, body)` (L440)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[Sequence]` Define `commandName`
  ```typescript
  const commandName = body.name || app === "radarr" ? "RefreshMovie" : "RefreshSeries"
  ```
- **3.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **3.1.** `[Return]` 
    ```json
    {
      "success": false,
      "provider": "<ctx.provider>",
      "command": "<body.command || commandName>",
      "message": "<ctx.error || `No active ${ctx.provider} connection found`>"
    }
    ```
- **4.** `[Sequence]` Define `payload`
  ```typescript
  let payload: { name: string; [key: string]: unknown } = { name: commandName, ...body, }
  ```
- **5.** `[If]` `body.command === 'refresh'`
  - **5.1.** `[Sequence]` Assign `payload`
    ```typescript
    payload = { name: app === "radarr" ? "RefreshMovie" : "RefreshSeries" }
    ```
- **6.** `[Else]` Otherwise
  - **6.1.** `[If]` `body.command === 'rssSync'`
    - **6.1.1.** `[Sequence]` Assign `payload`
      ```typescript
      payload = { name: "RssSync" }
      ```
  - **6.2.** `[Else]` Otherwise
    - **6.2.1.** `[If]` `body.command === 'searchMissing'`
      - **6.2.1.1.** `[Sequence]` Assign `payload`
        ```typescript
        payload = { name: app === "radarr" ? "MissingMoviesSearch" : "MissingEpisodeSearch", }
        ```
    - **6.2.2.** `[Else]` Otherwise
      - **6.2.2.1.** `[If]` `body.command === 'custom' && body.name`
        - **6.2.2.1.1.** `[Sequence]` Assign `payload`
          ```typescript
          payload = { name: body.name, ...(body.body || {}) }
          ```
- **7.** `[Try]` Try block
  - **7.1.** `[Sequence]` Calls `ctx.adapter.executeCommand` and stores result as `result`
  - **7.2.** `[Return]` 
    ```json
    {
      "success": true,
      "provider": "<ctx.provider>",
      "command": "<payload.name>",
      "message": "<`${ctx.provider} command '${payload.name}' executed successfully`>",
      "data": "<result>"
    }
    ```
- **8.** `[Catch]` Catch (`err`)
  - **8.1.** `[Return]` 
    ```json
    {
      "success": false,
      "provider": "<ctx.provider>",
      "command": "<payload.name>",
      "message": "<err instanceof Error ? err.message : String(err) || `Failed to execute command on ${ctx.provider}`>"
    }
    ```

#### `getFiles(app, userId, query)` (L505)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[Sequence]` Define `movieId`, `seriesId`
  ```typescript
  const movieId = query?.movieId ? Number(query.movieId) : undefined
  const seriesId = query?.seriesId ? Number(query.seriesId) : undefined
  ```
- **3.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **3.1.** `[Return]` 
    ```json
    {
      "success": false,
      "provider": "<ctx.provider>",
      "movieId": "<movieId>",
      "seriesId": "<seriesId>",
      "files": [],
      "message": "<ctx.error || `No active ${ctx.provider} connection found`>"
    }
    ```
- **4.** `[Try]` Try block
  - **4.1.** `[Sequence]` Define `files`
    ```typescript
    let files: Record<string, unknown>[] = []
    ```
  - **4.2.** `[If]` `app === 'radarr'`
    - **4.2.1.** `[If]` `!movieId`
      - **4.2.1.1.** `[Return]` 
        ```json
        {
          "success": false,
          "provider": "<ctx.provider>",
          "movieId": "<movieId>",
          "seriesId": "<seriesId>",
          "files": [],
          "message": "movieId query parameter is required for Radarr"
        }
        ```
    - **4.2.2.** `[Sequence]` Assign `files`
      ```typescript
      files = await ctx.adapter.getMovieFiles(ctx.credentials, movieId)
      ```
  - **4.3.** `[Else]` Otherwise
    - **4.3.1.** `[If]` `!seriesId`
      - **4.3.1.1.** `[Return]` 
        ```json
        {
          "success": false,
          "provider": "<ctx.provider>",
          "movieId": "<movieId>",
          "seriesId": "<seriesId>",
          "files": [],
          "message": "seriesId query parameter is required for Sonarr"
        }
        ```
    - **4.3.2.** `[Sequence]` Assign `files`
      ```typescript
      files = await ctx.adapter.getEpisodeFiles(ctx.credentials, seriesId)
      ```
  - **4.4.** `[Return]` 
    ```json
    {
      "success": true,
      "provider": "<ctx.provider>",
      "movieId": "<movieId>",
      "seriesId": "<seriesId>",
      "files": "<Array.isArray(files) ? files : []>"
    }
    ```
- **5.** `[Catch]` Catch (`err`)
  - **5.1.** `[Return]` 
    ```json
    {
      "success": false,
      "provider": "<ctx.provider>",
      "movieId": "<movieId>",
      "seriesId": "<seriesId>",
      "files": [],
      "message": "<err instanceof Error ? err.message : \"Failed to fetch media files\">"
    }
    ```

#### `deleteFile(app, userId, query, body)` (L568)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "message": "<ctx.error || `No active ${ctx.provider} connection found`>"
    }
    ```
- **3.** `[Sequence]` Define `rawFileId`, `fileId`
  ```typescript
  const rawFileId = query?.fileId ?? body?.fileId
  const fileId = rawFileId ? Number(rawFileId) : NaN
  ```
- **4.** `[If]` `!fileId || isNaN(fileId)`
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "message": "A valid fileId is required"
    }
    ```
- **5.** `[Try]` Try block
  - **5.1.** `[If]` `app === 'radarr'`
    - **5.1.1.** `[Sequence]` Calls `ctx.adapter.deleteMovieFile`
  - **5.2.** `[Else]` Otherwise
    - **5.2.1.** `[Sequence]` Calls `ctx.adapter.deleteEpisodeFile`
  - **5.3.** `[Return]` 
    ```json
    {
      "success": true,
      "message": "Media file deleted successfully"
    }
    ```
- **6.** `[Catch]` Catch (`err`)
  - **6.1.** `[Return]` 
    ```json
    {
      "success": false,
      "message": "<err instanceof Error ? err.message : \"Failed to delete media file\">"
    }
    ```

#### `getHistory(app, userId, query)` (L608)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": false,
      "provider": "<ctx.provider>",
      "records": [],
      "totalRecords": 0,
      "message": "<ctx.error>"
    }
    ```
- **3.** `[If]` `ctx.error || !ctx.adapter || !ctx.credentials`
  - **3.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "records": [],
      "totalRecords": 0,
      "message": "<ctx.error>"
    }
    ```
- **4.** `[Try]` Try block
  - **4.1.** `[Sequence]` Define `page`, `pageSize`, `sortKey`, `sortDirection`
    ```typescript
    const page = query?.page ? Number(query.page) : 1
    const pageSize = query?.pageSize ? Number(query.pageSize) : SERVARR_DEFAULT_PAGE_SIZE
    const sortKey = query?.sortKey || 'date'
    const sortDirection = query?.sortDirection || 'descending'
    ```
  - **4.2.** `[Sequence]` Calls `ctx.adapter.getHistory` and stores result as `data`
  - **4.3.** `[Sequence]` Define `records`, `totalRecords`
    ```typescript
    const records = Array.isArray(data) ? data : data?.records || []
    const totalRecords = typeof data?.totalRecords === "number" ? data.totalRecords : records.length
    ```
  - **4.4.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "<ctx.provider>",
      "page": "<page>",
      "pageSize": "<pageSize>",
      "totalRecords": "<totalRecords>",
      "records": "<records>"
    }
    ```
- **5.** `[Catch]` Catch (`err`)
  - **5.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "records": [],
      "totalRecords": 0,
      "message": "<err instanceof Error ? err.message : String(err) || `Failed to fetch history from ${ctx.provider}`>"
    }
    ```

#### `getIndexers(app, userId)` (L690)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "provider": "<ctx.provider>",
      "indexers": [],
      "message": "<ctx.error || `${ctx.provider} not connected`>"
    }
    ```
- **3.** `[Try]` Try block
  - **3.1.** `[Sequence]` Calls `ctx.adapter.getIndexers` and stores result as `indexers`
  - **3.2.** `[Return]` 
    ```json
    {
      "success": true,
      "provider": "<ctx.provider>",
      "indexers": "<Array.isArray(indexers) ? indexers : []>"
    }
    ```
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "provider": "<ctx.provider>",
      "indexers": [],
      "message": "<err instanceof Error ? err.message : \"Failed to fetch indexers\">"
    }
    ```

#### `getRadarrLibrary(ctx)` (L721)

- **1.** `[Try]` Try block
  - **1.1.** `[Sequence]` Calls `Promise.all` and stores result as `[rawMovies, rawProfiles]`
  - **1.2.** `[Sequence]` Define `profileMap`
    ```typescript
    const profileMap = new Map<number, string>()
    ```
  - **1.3.** `[If]` `Array.isArray(rawProfiles)`
    - **1.3.1.** `[Sequence]` Calls `rawProfiles.forEach`
  - **1.4.** `[Sequence]` Define `mapped`
    ```typescript
    const mapped = (Array.isArray(rawMovies) ? rawMovies : []) as Array< RadarrMovie & { qualityProfile?: { name?: string } sizeOnDisk?: number statistics?: { sizeOnDisk?: number } added?: string path?: string ....map((m) => { const rewritten = rewriteServarrImages(m, "radarr") const qualityName = (m.qualityProfileId ? profileMap.get(m.qualityProfileId) : null) || m.qualityProfile?.name || "Any" return { ...m, images: rewritten.images, id: m.id || m.tmdbId || m.title, ...)
    ```
  - **1.5.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "<ctx.provider>",
      "hostUrl": "<ctx.hostUrl>",
      "items": "<mapped>",
      "totalCount": "<mapped.length>"
    }
    ```
- **2.** `[Catch]` Catch (`err`)
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "hostUrl": "<ctx.hostUrl>",
      "items": [],
      "totalCount": 0,
      "message": "<formatServarrError(err, 'Failed to fetch movies from Radarr')>"
    }
    ```

#### `getSonarrLibrary(ctx)` (L792)

- **1.** `[Try]` Try block
  - **1.1.** `[Sequence]` Calls `Promise.all` and stores result as `[rawSeries, rawProfiles]`
  - **1.2.** `[Sequence]` Define `profileMap`
    ```typescript
    const profileMap = new Map<number, string>()
    ```
  - **1.3.** `[If]` `Array.isArray(rawProfiles)`
    - **1.3.1.** `[Sequence]` Calls `rawProfiles.forEach`
  - **1.4.** `[Sequence]` Define `mapped`
    ```typescript
    const mapped = (Array.isArray(rawSeries) ? rawSeries : []) as Array< SonarrSeries & { statistics?: { episodeCount?: number totalEpisodeCount?: number episodeFileCount?: number percentOfEpisodes?: number ....map((s) => { const rewritten = rewriteServarrImages(s, "sonarr") const qualityName = (s.qualityProfileId ? profileMap.get(s.qualityProfileId) : null) || "Any" const epCount = s.statistics?.episodeCount ?? s.statistics?.totalEpisodeCount ?? 0 const epFileCount = s.statistics?.episodeFileCount ?? 0 const hasAllFiles = epCount > 0 && epFileCount >= epCount return { ...)
    ```
  - **1.5.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "<ctx.provider>",
      "hostUrl": "<ctx.hostUrl>",
      "items": "<mapped>",
      "totalCount": "<mapped.length>"
    }
    ```
- **2.** `[Catch]` Catch (`err`)
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "hostUrl": "<ctx.hostUrl>",
      "items": [],
      "totalCount": 0,
      "message": "<formatServarrError(err, 'Failed to fetch series from Sonarr')>"
    }
    ```

#### `getLibrary(app, userId)` (L874)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": false,
      "provider": "<ctx.provider>",
      "items": [],
      "totalCount": 0,
      "message": "<ctx.error>"
    }
    ```
- **3.** `[If]` `ctx.error || !ctx.adapter || !ctx.credentials`
  - **3.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "items": [],
      "totalCount": 0,
      "message": "<ctx.error>"
    }
    ```
- **4.** `[Sequence]` Define `readyCtx`
  ```typescript
  const readyCtx = { ...ctx, adapter: ctx.adapter, credentials: ctx.credentials, }
  ```
- **5.** `[Return]`  — `app === "radarr" ? await this.getRadarrLibrary(readyCtx) : await this.getSonarrLibrary(readyCtx)`

#### `lookup(app, userId, query)` (L908)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": false,
      "provider": "<ctx.provider>",
      "records": [],
      "message": "<ctx.error>"
    }
    ```
- **3.** `[If]` `ctx.error || !ctx.adapter || !ctx.credentials`
  - **3.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "records": [],
      "message": "<ctx.error>"
    }
    ```
- **4.** `[Try]` Try block
  - **4.1.** `[Sequence]` Calls `Promise.all` and stores result as `[rootFolders, qualityProfiles]`
  - **4.2.** `[Sequence]` Define `records`
    ```typescript
    let records: Array<RadarrMovie | SonarrSeries> = []
    ```
  - **4.3.** `[If]` `query?.term && query.term.trim()`
    - **4.3.1.** `[Sequence]` Define `term`
      ```typescript
      const term = query.term.trim()
      ```
    - **4.3.2.** `[Sequence]` Assign `records`
      ```typescript
      records = app === "radarr" ? await ctx.adapter.lookupMovies(ctx.credentials, term) : await ctx.adapter.lookupSeries(ctx.credentials, term)
      ```
  - **4.4.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "<ctx.provider>",
      "records": "<Array.isArray(records) ? records : []>",
      "rootFolders": "<Array.isArray(rootFolders) ? rootFolders : []>",
      "qualityProfiles": "<Array.isArray(qualityProfiles) ? qualityProfiles : []>"
    }
    ```
- **5.** `[Catch]` Catch (`err`)
  - **5.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "records": [],
      "message": "<err instanceof Error ? err.message : String(err) || `Failed to lookup items in ${ctx.provider}`>"
    }
    ```

#### `addMedia(app, userId, body)` (L957)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": "<!!ctx.connected>",
      "provider": "<ctx.provider>",
      "message": "<ctx.error || `No active ${ctx.provider} connection found`>"
    }
    ```
- **3.** `[Try]` Try block
  - **3.1.** `[If]` `app === 'radarr'`
    - **3.1.1.** `[Sequence]` Calls `ctx.adapter.addMovie` and stores result as `movie`
    - **3.1.2.** `[Return]` 
      ```json
      {
        "success": true,
        "connected": true,
        "provider": "<ctx.provider>",
        "movie": "<movie>",
        "data": "<movie>"
      }
      ```
  - **3.2.** `[Else]` Otherwise
    - **3.2.1.** `[Sequence]` Calls `ctx.adapter.addSeries` and stores result as `series`
    - **3.2.2.** `[Return]` 
      ```json
      {
        "success": true,
        "connected": true,
        "provider": "<ctx.provider>",
        "series": "<series>",
        "data": "<series>"
      }
      ```
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "message": "<err instanceof Error ? err.message : String(err) || `Failed to add media in ${ctx.provider}`>"
    }
    ```

#### `bulkUpdate(app, userId, body)` (L1001)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "message": "<ctx.error || `No active ${ctx.provider} connection found`>"
    }
    ```
- **3.** `[Try]` Try block
  - **3.1.** `[If]` `app === 'radarr'`
    - **3.1.1.** `[Sequence]` Define `movieIds`
      ```typescript
      const movieIds = body.movieIds || body.ids || []
      ```
    - **3.1.2.** `[Sequence]` Calls `ctx.adapter.bulkUpdateMovies` and stores result as `result`
    - **3.1.3.** `[Return]` 
      ```json
      {
        "success": true,
        "message": "<`Successfully updated ${movieIds.length} movies`>",
        "data": "<result>"
      }
      ```
  - **3.2.** `[Else]` Otherwise
    - **3.2.1.** `[Sequence]` Define `seriesIds`
      ```typescript
      const seriesIds = body.seriesIds || body.ids || []
      ```
    - **3.2.2.** `[Sequence]` Calls `ctx.adapter.bulkUpdateSeries` and stores result as `result`
    - **3.2.3.** `[Return]` 
      ```json
      {
        "success": true,
        "message": "<`Successfully updated ${seriesIds.length} series`>",
        "data": "<result>"
      }
      ```
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "message": "<err instanceof Error ? err.message : \"Failed to update library items\">"
    }
    ```

#### `bulkDelete(app, userId, body)` (L1063)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "message": "<ctx.error || `No active ${ctx.provider} connection found`>"
    }
    ```
- **3.** `[Try]` Try block
  - **3.1.** `[If]` `app === 'radarr'`
    - **3.1.1.** `[Sequence]` Define `movieIds`
      ```typescript
      const movieIds = body.movieIds || body.ids || []
      ```
    - **3.1.2.** `[Sequence]` Calls `ctx.adapter.bulkDeleteMovies`
    - **3.1.3.** `[Return]` 
      ```json
      {
        "success": true,
        "message": "<`Successfully deleted ${movieIds.length} movies`>"
      }
      ```
  - **3.2.** `[Else]` Otherwise
    - **3.2.1.** `[Sequence]` Define `seriesIds`
      ```typescript
      const seriesIds = body.seriesIds || body.ids || []
      ```
    - **3.2.2.** `[Sequence]` Calls `ctx.adapter.bulkDeleteSeries`
    - **3.2.3.** `[Return]` 
      ```json
      {
        "success": true,
        "message": "<`Successfully deleted ${seriesIds.length} series`>"
      }
      ```
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "message": "<err instanceof Error ? err.message : \"Failed to delete library items\">"
    }
    ```

#### `getManualImport(app, userId, query)` (L1117)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "provider": "<ctx.provider>",
      "items": [],
      "message": "<ctx.error || `No active ${ctx.provider} connection found`>"
    }
    ```
- **3.** `[Try]` Try block
  - **3.1.** `[Sequence]` Calls `ctx.adapter.getManualImport` and stores result as `items`
  - **3.2.** `[Return]` 
    ```json
    {
      "success": true,
      "provider": "<ctx.provider>",
      "items": "<Array.isArray(items) ? items : []>"
    }
    ```
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "provider": "<ctx.provider>",
      "items": [],
      "message": "<err instanceof Error ? err.message : \"Failed to scan manual import\">"
    }
    ```

#### `executeManualImport(app, userId, body)` (L1162)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "message": "<ctx.error || `No active ${ctx.provider} connection found`>"
    }
    ```
- **3.** `[Try]` Try block
  - **3.1.** `[Sequence]` Calls `ctx.adapter.executeManualImport` and stores result as `result`
  - **3.2.** `[Return]` 
    ```json
    {
      "success": true,
      "message": "Manual import initiated successfully",
      "data": "<result>"
    }
    ```
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "message": "<err instanceof Error ? err.message : \"Failed to execute manual import\">"
    }
    ```

#### `getQueue(app, userId, query)` (L1189)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": false,
      "provider": "<ctx.provider>",
      "records": [],
      "totalRecords": 0,
      "message": "<ctx.error>"
    }
    ```
- **3.** `[If]` `ctx.error || !ctx.adapter || !ctx.credentials`
  - **3.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "records": [],
      "totalRecords": 0,
      "message": "<ctx.error>"
    }
    ```
- **4.** `[Try]` Try block
  - **4.1.** `[Sequence]` Define `page`, `pageSize`, `sortKey`, `sortDirection`
    ```typescript
    const page = query?.page ? Number(query.page) : 1
    const pageSize = query?.pageSize ? Number(query.pageSize) : SERVARR_DEFAULT_PAGE_SIZE
    const sortKey = query?.sortKey
    const sortDirection = query?.sortDirection
    ```
  - **4.2.** `[Sequence]` Calls `ctx.adapter.getQueue` and stores result as `data`
  - **4.3.** `[Sequence]` Define `records`, `totalRecords`
    ```typescript
    const records = Array.isArray(data) ? data : data?.records || []
    const totalRecords = typeof data?.totalRecords === "number" ? data.totalRecords : records.length
    ```
  - **4.4.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "<ctx.provider>",
      "page": "<page>",
      "pageSize": "<pageSize>",
      "totalRecords": "<totalRecords>",
      "records": "<records>"
    }
    ```
- **5.** `[Catch]` Catch (`err`)
  - **5.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "records": [],
      "totalRecords": 0,
      "message": "<err instanceof Error ? err.message : String(err) || `Failed to fetch ${ctx.provider} queue`>"
    }
    ```

#### `deleteQueue(app, userId, query, body)` (L1261)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "message": "<ctx.error || `No active ${ctx.provider} connection found`>"
    }
    ```
- **3.** `[Sequence]` Define `rawId`, `itemId`
  ```typescript
  const rawId = query?.id ?? body?.id
  const itemId = rawId ? Number(rawId) : NaN
  ```
- **4.** `[If]` `!itemId || isNaN(itemId)`
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "message": "A valid queue item ID is required"
    }
    ```
- **5.** `[Sequence]` Define `removeFromClient`, `blocklist`, `skipRedownload`
  ```typescript
  const removeFromClient = query?.removeFromClient === 'true' || query?.removeFromClient === true || body?.removeFromClient === true || query?.removeFromClient === undefined && body?.removeFromClient === undefined
  const blocklist = query?.blocklist === 'true' || query?.blocklist === true || body?.blocklist === true
  const skipRedownload = query?.skipRedownload === 'true' || query?.skipRedownload === true || body?.skipRedownload === true
  ```
- **6.** `[Try]` Try block
  - **6.1.** `[Sequence]` Calls `ctx.adapter.deleteQueueItem`
  - **6.2.** `[Return]` 
    ```json
    {
      "success": true,
      "message": "Download removed from queue successfully"
    }
    ```
- **7.** `[Catch]` Catch (`err`)
  - **7.1.** `[Return]` 
    ```json
    {
      "success": false,
      "message": "<err instanceof Error ? err.message : \"Failed to remove item from queue\">"
    }
    ```

#### `getReleases(app, userId, query)` (L1320)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "provider": "<ctx.provider>",
      "releases": [],
      "message": "<ctx.error || `No active ${ctx.provider} connection found`>"
    }
    ```
- **3.** `[Try]` Try block
  - **3.1.** `[Sequence]` Calls `ctx.adapter.getReleases` and stores result as `releases`
  - **3.2.** `[Return]` 
    ```json
    {
      "success": true,
      "provider": "<ctx.provider>",
      "releases": "<Array.isArray(releases) ? releases : []>"
    }
    ```
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "provider": "<ctx.provider>",
      "releases": [],
      "message": "<err instanceof Error ? err.message : \"Failed to fetch releases\">"
    }
    ```

#### `grabRelease(app, userId, body)` (L1367)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "message": "<ctx.error || `No active ${ctx.provider} connection found`>"
    }
    ```
- **3.** `[Try]` Try block
  - **3.1.** `[Sequence]` Calls `ctx.adapter.downloadRelease` and stores result as `result`
  - **3.2.** `[Return]` 
    ```json
    {
      "success": true,
      "message": "Release grabbed and queued for download",
      "data": "<result>"
    }
    ```
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "message": "<err instanceof Error ? err.message : \"Failed to grab release\">"
    }
    ```

#### `getRenamePreview(app, userId, query)` (L1406)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": false,
      "provider": "<ctx.provider>",
      "records": [],
      "message": "<ctx.error>"
    }
    ```
- **3.** `[If]` `ctx.error || !ctx.adapter || !ctx.credentials`
  - **3.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "records": [],
      "message": "<ctx.error>"
    }
    ```
- **4.** `[Try]` Try block
  - **4.1.** `[Sequence]` Calls `ctx.adapter.getRenamePreview` and stores result as `records`
  - **4.2.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "<ctx.provider>",
      "records": "<Array.isArray(records) ? records : []>"
    }
    ```
- **5.** `[Catch]` Catch (`err`)
  - **5.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "records": [],
      "message": "<err instanceof Error ? err.message : String(err) || `Failed to preview ${ctx.provider} file rename`>"
    }
    ```

#### `executeRename(app, userId, body)` (L1451)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": "<!!ctx.connected>",
      "provider": "<ctx.provider>",
      "message": "<ctx.error>"
    }
    ```
- **3.** `[Try]` Try block
  - **3.1.** `[Sequence]` Calls `ctx.adapter.executeCommand`
  - **3.2.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "<ctx.provider>"
    }
    ```
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "message": "<err instanceof Error ? err.message : String(err) || `Failed to execute ${ctx.provider} file rename`>"
    }
    ```

#### `getWantedCutoff(app, userId, query)` (L1488)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": false,
      "provider": "<ctx.provider>",
      "records": [],
      "totalRecords": 0,
      "message": "<ctx.error>"
    }
    ```
- **3.** `[If]` `ctx.error || !ctx.adapter || !ctx.credentials`
  - **3.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "records": [],
      "totalRecords": 0,
      "message": "<ctx.error>"
    }
    ```
- **4.** `[Try]` Try block
  - **4.1.** `[Sequence]` Define `page`, `pageSize`, `sortKey`, `sortDirection`, `monitored`
    ```typescript
    const page = query?.page ? Number(query.page) : 1
    const pageSize = query?.pageSize ? Number(query.pageSize) : SERVARR_DEFAULT_PAGE_SIZE
    const sortKey = query?.sortKey || 'title'
    const sortDirection = query?.sortDirection || 'ascending'
    const monitored = query?.monitored !== undefined ? query.monitored === "true" || query.monitored === true : true
    ```
  - **4.2.** `[Sequence]` Calls `ctx.adapter.getWantedCutoff` and stores result as `data`
  - **4.3.** `[Sequence]` Define `records`, `totalRecords`
    ```typescript
    const records = Array.isArray(data) ? data : data?.records || []
    const totalRecords = typeof data?.totalRecords === "number" ? data.totalRecords : records.length
    ```
  - **4.4.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "<ctx.provider>",
      "page": "<page>",
      "pageSize": "<pageSize>",
      "totalRecords": "<totalRecords>",
      "records": "<records>"
    }
    ```
- **5.** `[Catch]` Catch (`err`)
  - **5.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "records": [],
      "totalRecords": 0,
      "message": "<err instanceof Error ? err.message : String(err) || `Failed to fetch cutoff unmet items from ${ctx.provider}`>"
    }
    ```

#### `getWantedMissing(app, userId, query)` (L1560)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": false,
      "provider": "<ctx.provider>",
      "records": [],
      "totalRecords": 0,
      "message": "<ctx.error>"
    }
    ```
- **3.** `[If]` `ctx.error || !ctx.adapter || !ctx.credentials`
  - **3.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "records": [],
      "totalRecords": 0,
      "message": "<ctx.error>"
    }
    ```
- **4.** `[Try]` Try block
  - **4.1.** `[Sequence]` Define `page`, `pageSize`, `sortKey`, `sortDirection`, `monitored`
    ```typescript
    const page = query?.page ? Number(query.page) : 1
    const pageSize = query?.pageSize ? Number(query.pageSize) : SERVARR_DEFAULT_PAGE_SIZE
    const sortKey = query?.sortKey || 'title'
    const sortDirection = query?.sortDirection || 'ascending'
    const monitored = query?.monitored !== undefined ? query.monitored === "true" || query.monitored === true : true
    ```
  - **4.2.** `[Sequence]` Calls `ctx.adapter.getWantedMissing` and stores result as `data`
  - **4.3.** `[Sequence]` Define `records`, `totalRecords`
    ```typescript
    const records = Array.isArray(data) ? data : data?.records || []
    const totalRecords = typeof data?.totalRecords === "number" ? data.totalRecords : records.length
    ```
  - **4.4.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "<ctx.provider>",
      "page": "<page>",
      "pageSize": "<pageSize>",
      "totalRecords": "<totalRecords>",
      "records": "<records>"
    }
    ```
- **5.** `[Catch]` Catch (`err`)
  - **5.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "<ctx.provider>",
      "records": [],
      "totalRecords": 0,
      "message": "<err instanceof Error ? err.message : String(err) || `Failed to fetch missing items from ${ctx.provider}`>"
    }
    ```

#### `getRadarrMoviesFeed(userId)` (L1635)

- **1.** `[Sequence]` Database `first` on `User` and stores it as `user`
- **2.** `[Sequence]` Calls `parseRadarrMovieConfig` and stores result as `config`
- **3.** `[If]` `!isRadarrEnabled(user?.settings) || !config.enabled`
  - **3.1.** `[Return]`  — `[]`
- **4.** `[Sequence]` Database `all` on `MovieList` and stores it as `movieEntries`
- **5.** `[Sequence]` Define `filteredEntries`, `results`
  ```typescript
  const filteredEntries = movieEntries.filter((e) => !!e.movie && config.movieStatuses.includes(e.movie.status))
  const results: Array<{ title: string tmdbId: number imdbId?: string year?: number monitored: boolean hasFile: boolean ... = []
  ```
- **6.** `[Loop]` Iterate `const entry` over `filteredEntries`
  - **6.1.** `[If]` `!entry.movie`
  - **6.2.** `[Sequence]` Calls `resolveMovieTmdbId` and stores result as `tmdbId`
  - **6.3.** `[If]` `!tmdbId`
- **7.** `[Return]`  — `results`

#### `getRadarrAnimeMoviesFeed(userId)` (L1677)

- **1.** `[Sequence]` Database `first` on `User` and stores it as `user`
- **2.** `[Sequence]` Calls `parseRadarrAnimeConfig` and stores result as `config`
- **3.** `[If]` `!isRadarrEnabled(user?.settings) || !config.enabled`
  - **3.1.** `[Return]`  — `[]`
- **4.** `[Sequence]` Database `all` on `AnimeList` and stores it as `animeEntries`
- **5.** `[Sequence]` Define `filteredEntries`, `results`
  ```typescript
  const filteredEntries = animeEntries.filter((e) => !!e.anime && config.animeMovieFormats.includes(e.anime.format) && config.animeStatuses.includes(e.anime.status))
  const results: Array<{ title: string tmdbId?: number imdbId?: string year?: number monitored: boolean hasFile: boolean ... = []
  ```
- **6.** `[Loop]` Iterate `const entry` over `filteredEntries`
  - **6.1.** `[If]` `!entry.anime`
  - **6.2.** `[Sequence]` Calls `resolveAnimeTmdbId` and stores result as `tmdbId`
  - **6.3.** `[Sequence]` Calls `resolveAnimeImdbId` and stores result as `imdbId`
  - **6.4.** `[If]` `!tmdbId && !imdbId`
- **7.** `[Return]`  — `results`

#### `getRadarrMovieById(userId, id)` (L1721)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": false,
      "provider": "RADARR",
      "message": "<ctx.error>"
    }
    ```
- **3.** `[If]` `ctx.error || !ctx.adapter || !ctx.credentials`
  - **3.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "RADARR",
      "message": "<ctx.error>"
    }
    ```
- **4.** `[Try]` Try block
  - **4.1.** `[Sequence]` Calls `Number` and stores result as `movieId`
  - **4.2.** `[Sequence]` Calls `Promise.all` and stores result as `[movie, files]`
  - **4.3.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "RADARR",
      "movie": "<rewriteServarrImages(movie, 'radarr')>",
      "files": "<Array.isArray(files) ? files : []>"
    }
    ```
- **5.** `[Catch]` Catch (`err`)
  - **5.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "RADARR",
      "message": "<err instanceof Error ? err.message : String(err) || 'Failed to fetch Radarr movie details'>"
    }
    ```

#### `updateRadarrMovie(userId, id, body)` (L1761)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": "<!!ctx.connected>",
      "provider": "RADARR",
      "message": "<ctx.error>"
    }
    ```
- **3.** `[Try]` Try block
  - **3.1.** `[Sequence]` Calls `Number` and stores result as `movieId`
  - **3.2.** `[Sequence]` Calls `ctx.adapter.updateMovie` and stores result as `updated`
  - **3.3.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "RADARR",
      "movie": "<updated>"
    }
    ```
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "RADARR",
      "message": "<err instanceof Error ? err.message : String(err) || 'Failed to update Radarr movie'>"
    }
    ```

#### `deleteRadarrMovie(userId, id, options)` (L1794)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": "<!!ctx.connected>",
      "provider": "RADARR",
      "message": "<ctx.error>"
    }
    ```
- **3.** `[Try]` Try block
  - **3.1.** `[Sequence]` Calls `Number` and stores result as `movieId`
  - **3.2.** `[Sequence]` Calls `ctx.adapter.deleteMovie`
  - **3.3.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "RADARR"
    }
    ```
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "RADARR",
      "message": "<err instanceof Error ? err.message : String(err) || 'Failed to delete Radarr movie'>"
    }
    ```

#### `getQualityProfiles()` (L1823)

- **1.** `[Return]`  — `SERVARR_QUALITY_PROFILES`

#### `getSystemStatus()` (L1827)

- **1.** `[Return]`  — `SERVARR_SYSTEM_STATUS`

#### `getSonarrAnimeFeed(userId)` (L1834)

- **1.** `[Sequence]` Database `first` on `User` and stores it as `user`
- **2.** `[Sequence]` Calls `parseSonarrAnimeConfig` and stores result as `config`
- **3.** `[If]` `!isSonarrEnabled(user?.settings) || !config.enabled`
  - **3.1.** `[Return]`  — `[]`
- **4.** `[Sequence]` Database `all` on `AnimeList` and stores it as `animeEntries`
- **5.** `[Sequence]` Define `filteredEntries`, `results`
  ```typescript
  const filteredEntries = animeEntries.filter((e) => !!e.anime && config.animeFormats.includes(e.anime.format) && config.animeStatuses.includes(e.anime.status))
  const results: Array<{ title: string tvdbId: number imdbId?: string year?: number monitored: boolean seriesType: "anime" | "standard" ... = []
  ```
- **6.** `[Loop]` Iterate `const entry` over `filteredEntries`
  - **6.1.** `[If]` `!entry.anime`
  - **6.2.** `[Sequence]` Calls `resolveAnimeTvdbId` and stores result as `tvdbId`
  - **6.3.** `[If]` `!tvdbId`
  - **6.4.** `[Sequence]` Calls `resolveAnimeImdbId` and stores result as `imdbId`
- **7.** `[Return]`  — `results`

#### `getSonarrTvFeed(userId)` (L1880)

- **1.** `[Sequence]` Database `first` on `User` and stores it as `user`
- **2.** `[Sequence]` Calls `parseSonarrTvConfig` and stores result as `config`
- **3.** `[If]` `!isSonarrEnabled(user?.settings) || !config.enabled`
  - **3.1.** `[Return]`  — `[]`
- **4.** `[Sequence]` Database `all` on `TvList` and stores it as `tvEntries`
- **5.** `[Sequence]` Define `filteredEntries`, `results`
  ```typescript
  const filteredEntries = tvEntries.filter((e) => !!e.tv && config.tvStatuses.includes(e.tv.status))
  const results: Array<{ title: string tvdbId: number imdbId?: string year?: number monitored: boolean seriesType: "anime" | "standard" ... = []
  ```
- **6.** `[Loop]` Iterate `const entry` over `filteredEntries`
  - **6.1.** `[If]` `!entry.tv`
  - **6.2.** `[Sequence]` Calls `resolveTvTvdbId` and stores result as `tvdbId`
  - **6.3.** `[If]` `!tvdbId`
- **7.** `[Return]`  — `results`

#### `getSonarrSeriesById(userId, id)` (L1924)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": false,
      "provider": "SONARR",
      "message": "<ctx.error>"
    }
    ```
- **3.** `[If]` `ctx.error || !ctx.adapter || !ctx.credentials`
  - **3.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "SONARR",
      "message": "<ctx.error>"
    }
    ```
- **4.** `[Try]` Try block
  - **4.1.** `[Sequence]` Calls `Number` and stores result as `seriesId`
  - **4.2.** `[Sequence]` Calls `Promise.all` and stores result as `[series, episodes, files]`
  - **4.3.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "SONARR",
      "series": "<rewriteServarrImages(series, 'sonarr')>",
      "episodes": "<Array.isArray(episodes) ? episodes : []>",
      "files": "<Array.isArray(files) ? files : []>"
    }
    ```
- **5.** `[Catch]` Catch (`err`)
  - **5.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "SONARR",
      "message": "<err instanceof Error ? err.message : String(err) || 'Failed to fetch Sonarr series details'>"
    }
    ```

#### `updateSonarrSeries(userId, id, body)` (L1969)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": "<!!ctx.connected>",
      "provider": "SONARR",
      "message": "<ctx.error>"
    }
    ```
- **3.** `[Try]` Try block
  - **3.1.** `[Sequence]` Calls `Number` and stores result as `seriesId`
  - **3.2.** `[Sequence]` Calls `ctx.adapter.updateSeries` and stores result as `updated`
  - **3.3.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "SONARR",
      "series": "<updated>"
    }
    ```
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "SONARR",
      "message": "<err instanceof Error ? err.message : String(err) || 'Failed to update Sonarr series'>"
    }
    ```

#### `deleteSonarrSeries(userId, id, options)` (L2002)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": "<!!ctx.connected>",
      "provider": "SONARR",
      "message": "<ctx.error>"
    }
    ```
- **3.** `[Try]` Try block
  - **3.1.** `[Sequence]` Calls `Number` and stores result as `seriesId`
  - **3.2.** `[Sequence]` Calls `ctx.adapter.deleteSeries`
  - **3.3.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "SONARR"
    }
    ```
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "SONARR",
      "message": "<err instanceof Error ? err.message : String(err) || 'Failed to delete Sonarr series'>"
    }
    ```

#### `updateSonarrEpisode(userId, id, body)` (L2031)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": "<!!ctx.connected>",
      "provider": "SONARR",
      "message": "<ctx.error>"
    }
    ```
- **3.** `[Try]` Try block
  - **3.1.** `[Sequence]` Calls `Number` and stores result as `episodeId`
  - **3.2.** `[Sequence]` Calls `ctx.adapter.updateEpisode` and stores result as `updated`
  - **3.3.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "SONARR",
      "episode": "<updated>"
    }
    ```
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "SONARR",
      "message": "<err instanceof Error ? err.message : String(err) || 'Failed to update Sonarr episode'>"
    }
    ```

#### `setEpisodeMonitoring(userId, episodeIds, monitored)` (L2064)

- **1.** `[Sequence]` Calls `this.getConnectionContext` and stores result as `ctx`
- **2.** `[If]` `!ctx.connected || ctx.error || !ctx.adapter || !ctx.credentials`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": "<!!ctx.connected>",
      "provider": "SONARR",
      "message": "<ctx.error>"
    }
    ```
- **3.** `[Try]` Try block
  - **3.1.** `[Sequence]` Calls `ctx.adapter.setEpisodeMonitoring`
  - **3.2.** `[Return]` 
    ```json
    {
      "success": true,
      "connected": true,
      "provider": "SONARR"
    }
    ```
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Return]` 
    ```json
    {
      "success": false,
      "connected": true,
      "provider": "SONARR",
      "message": "<err instanceof Error ? err.message : String(err) || 'Failed to update episode monitoring'>"
    }
    ```

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/servarr/constants.ts](../constants.md) ([[apps/servarr/constants]]) — `SERVARR_DEFAULT_PAGE_SIZE`
- [core/base/base.serv.ts](../../../core/base/base.serv.md) ([[core/base/base.serv]]) — `BaseService`
- `apps/servarr/_shared/servarr.model.ts` — `SERVARR_QUALITY_PROFILES`, `SERVARR_SYSTEM_STATUS`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`, `and`, `normalizeListStatus`, `normalizeMediaStatus`
- `@NamelessLiberty/db` — `AnimeFormat`, `ListStatus`, `MediaStatus`
- `@NamelessLiberty/connections` — `getConnectionAdapter`, `decryptConnectionData`, `ConnectionError`
- `@NamelessLiberty/connections` — `ConnectionCredentials`, `RadarrAdapter`, `SonarrAdapter`

### Called By / Imported By
- [apps/servarr/core/servarr.ctrl.ts](./servarr.ctrl.md) ([[apps/servarr/core/servarr.ctrl]]) — `ServarrServ`
- [apps/servarr/extended/servarr-extended.serv.ts](../extended/servarr-extended.serv.md) ([[apps/servarr/extended/servarr-extended.serv]]) — `ServarrServ`, `extractServarrValidationErrors`, `formatServarrError`, `rewriteServarrImages`
- [apps/servarr/extended/servarr-extended.serv.ts](../extended/servarr-extended.serv.md) ([[apps/servarr/extended/servarr-extended.serv]]) — `ServarrApp`, `ServarrConnectionContext`
