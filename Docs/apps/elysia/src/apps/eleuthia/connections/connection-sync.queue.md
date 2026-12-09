# connection-sync.queue.ts

- **Source**: [`apps/eleuthia/connections/connection-sync.queue.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/connections/connection-sync.queue.ts)
- **Layer / Role**: BullMQ Queue Manager

## Exported Types, Methods & Algorithms

### `const SYNC_PROVIDERS` (L9)

### `function isProviderSupportedForMediaType` (L14)

Returns whether an external provider adapter supports updating a specific media category.

- **1.** `[Switch]` Branch on `provider`
  - **1.1.** `[Case]` Case `'ANILIST'`
  - **1.2.** `[Case]` Case `'MAL'`
  - **1.3.** `[Case]` Case `'HIKKA'`
    - **1.3.1.** `[Return]`  — `mediaType === 'ANIME' || mediaType === 'MANGA'`
  - **1.4.** `[Case]` Case `'MANGAUPDATES'`
  - **1.5.** `[Case]` Case `'MANGABAKA'`
    - **1.5.1.** `[Return]`  — `mediaType === 'MANGA' || mediaType === 'BOOK'`
  - **1.6.** `[Case]` Case `'SIMKL'`
    - **1.6.1.** `[Return]`  — `mediaType === 'ANIME' || mediaType === 'TV' || mediaType === 'MOVIE'`
  - **1.7.** `[Case]` Case `'TRAKT'`
    - **1.7.1.** `[Return]`  — `mediaType === 'TV' || mediaType === 'MOVIE'`
  - **1.8.** `[Case]` Case `'BANGUMI'`
    - **1.8.1.** `[Return]`  — `mediaType === 'ANIME' || mediaType === 'MANGA' || mediaType === 'BOOK' || mediaType === 'GAME' || mediaType === 'MUSIC'`
  - **1.9.** `[Case]` Default
    - **1.9.1.** `[Return]`  — `false`

### `interface EnqueueSyncOptions` (L34)

### `function getConnectionSyncQueue` (L62)

Returns a dedicated BullMQ queue for a specific connection provider. Queues are isolated per provider so outages and rate-limiting on one service never delay operations on others.

- **1.** `[Sequence]` Calls `providerQueues.get` and stores result as `wrapper`
- **2.** `[If]` `!wrapper`
  - **2.1.** `[Sequence]` Assign `wrapper`
    ```typescript
    wrapper = new ConnectionSyncProviderQueue(provider)
    ```
  - **2.2.** `[Sequence]` Calls `providerQueues.set`
  - **2.3.** `[Sequence]` Calls `console.info`
- **3.** `[Return]`  — `wrapper.getQueue()`

### `class ConnectionSyncQueueManager` (L99)

#### `getQueue(provider)`: `Queue<ConnectionSyncJobData>` (L103)
Retrieves or initializes the provider's dedicated queue.

- **1.** `[Return]`  — `getConnectionSyncQueue(provider)`

#### `resolveProviderMediaId(rawConn)`: `number | string | null` (L112)
Enqueues connection sync jobs for each valid provider configured on the entry. Performs validation, resolves progress/status overrides, and dispatches to provider-specific BullMQ queues in fire-and-forget mode.

- **1.** `[Sequence]` Define `rawMediaId`
  ```typescript
  const rawMediaId = rawConn.id ?? rawConn.slug ?? rawConn.simklId ?? rawConn.providerId ?? rawConn.malId ?? rawConn.anilistId ?? rawConn.bangumiId
  ```
- **2.** `[If]` `rawMediaId === undefined || rawMediaId === null || String(rawMediaId).trim() === ''`
  - **2.1.** `[Return]`  — `null`
- **3.** `[Sequence]` Define `isPureNumeric`, `providerMediaId`
  ```typescript
  const isPureNumeric = typeofrawMediaId === 'number' || typeofrawMediaId === 'string' && /^\d+$/.test(rawMediaId.trim())
  const providerMediaId: number | string = isPureNumeric ? Number(rawMediaId) : String(rawMediaId).trim()
  ```
- **4.** `[If]` `typeofproviderMediaId === 'number' && Number.isNaN(providerMediaId) || providerMediaId <= 0`
  - **4.1.** `[Return]`  — `null`
- **5.** `[Return]`  — `providerMediaId`

#### `buildProviderJobData(options, normProvider, rawVal)`: `ConnectionSyncJobData | null` (L125)

- **1.** `[Sequence]` Define `{ userId, mediaType, mediaId, mediaTitle, entry }`, `rawConn`
  ```typescript
  const { userId, mediaType, mediaId, mediaTitle, entry } = options
  let rawConn: RawConnectionSyncEntry
  ```
- **2.** `[If]` `typeofrawVal === 'number' || typeofrawVal === 'string'`
  - **2.1.** `[Sequence]` Assign `rawConn`
    ```typescript
    rawConn = { id: rawVal }
    ```
- **3.** `[Else]` Otherwise
  - **3.1.** `[If]` `rawVal && typeofrawVal === 'object'`
    - **3.1.1.** `[Sequence]` Assign `rawConn`
      ```typescript
      rawConn = rawVal
      ```
  - **3.2.** `[Else]` Otherwise
    - **3.2.1.** `[Return]`  — `null`
- **4.** `[If]` `rawConn.sync === false`
  - **4.1.** `[Return]`  — `null`
- **5.** `[Sequence]` Calls `this.resolveProviderMediaId` and stores result as `providerMediaId`
- **6.** `[If]` `providerMediaId === null`
  - **6.1.** `[Return]`  — `null`
- **7.** `[Sequence]` Define `connStatus`, `connProgress`
  ```typescript
  const connStatus = rawConn.overrideStatus && rawConn.status ? rawConn.status : entry.status
  let connProgress = entry.progress
  ```
- **8.** `[If]` `rawConn.progressOffset !== undefined && rawConn.progressOffset !== null`
  - **8.1.** `[Sequence]` Assign `connProgress`
    ```typescript
    connProgress = (entry.progress || 0) + Number(rawConn.progressOffset)
    ```
- **9.** `[Else]` Otherwise
  - **9.1.** `[If]` `rawConn.overrideProgress && rawConn.progress !== undefined && rawConn.progress !== null`
    - **9.1.1.** `[Sequence]` Assign `connProgress`
      ```typescript
      connProgress = Number(rawConn.progress)
      ```
- **10.** `[Sequence]` Define `connScore`, `connStartedAt`, `connCompletedAt`, `connNotes`, `connRewatched`
  ```typescript
  const connScore = rawConn.score !== undefined && rawConn.score !== null ? Number(rawConn.score) : entry.score
  const connStartedAt = rawConn.overrideDates && rawConn.startedAt !== undefined ? rawConn.startedAt : entry.startedAt
  const connCompletedAt = rawConn.overrideDates && rawConn.completedAt !== undefined ? rawConn.completedAt : entry.completedAt
  const connNotes = rawConn.notes !== undefined ? rawConn.notes : entry.notes
  const connRewatched = rawConn.rewatched !== undefined ? Number(rawConn.rewatched) : entry.rewatched
  ```
- **11.** `[Return]` 
  ```json
  {
    "userId": "<userId>",
    "provider": "<normProvider>",
    "providerMediaId": "<providerMediaId>",
    "mediaType": "<mediaType>",
    "mediaId": "<mediaId>",
    "mediaTitle": "<mediaTitle>",
    "autoInjected": "<Boolean(rawConn.autoInjected)>",
    "payload": {
      "status": "<connStatus>",
      "progress": "<connProgress>",
      "score": "<connScore>",
      "notes": "<connNotes>",
      "rewatched": "<connRewatched>",
      "startedAt": "<connStartedAt ? (connStartedAt instanceof Date ? connStartedAt.toISOString() : String(connStartedAt)) : null>",
      "completedAt": "<connCompletedAt ? (connCompletedAt instanceof Date ? connCompletedAt.toISOString() : String(connCompletedAt)) : null>",
      "seasonNumber": "<entry.seasonNumber>",
      "episodeNumber": "<entry.episodeNumber>",
      "extra": "<entry.extra>"
    }
  }
  ```

#### `enqueueSyncJobs(options)`: `Promise<void>` (L176)

- **1.** `[Sequence]` Define `{ connections }`
  ```typescript
  const { connections } = options
  ```
- **2.** `[If]` `!connections || typeofconnections !== 'object'`
  - **2.1.** `[Return]`  — `void`
- **3.** `[Sequence]` Define `{ userId, mediaType, mediaId, mediaTitle }`
  ```typescript
  const { userId, mediaType, mediaId, mediaTitle } = options
  ```
- **4.** `[Sequence]` Calls `Object.keys` and stores result as `providerKeys`
- **5.** `[If]` `providerKeys.length === 0`
  - **5.1.** `[Return]`  — `void`
- **6.** `[Loop]` Iterate `const rawKey` over `providerKeys`
  - **6.1.** `[Sequence]` Define `normProvider`
    ```typescript
    const normProvider = rawKey.trim().toUpperCase() as ConnectionProvider
    ```
  - **6.2.** `[If]` `!SYNC_PROVIDERS.includes(normProvider)`
  - **6.3.** `[If]` `!isProviderSupportedForMediaType(normProvider, mediaType)`
  - **6.4.** `[Sequence]` Calls `this.buildProviderJobData` and stores result as `jobData`
  - **6.5.** `[If]` `!jobData`
  - **6.6.** `[Try]` Try block
    - **6.6.1.** `[Sequence]` Calls `this.getQueue` and stores result as `queue`
    - **6.6.2.** `[Sequence]` Calls `queue.add`
    - **6.6.3.** `[Sequence]` Calls `console.info`
  - **6.7.** `[Catch]` Catch (`err`)
    - **6.7.1.** `[Warning]` Logs warning — `${"⚠️ [Sync Enqueue Error]"}: Failed to enqueue ${normProvider} job for media #${mediaId}: ${err instanceof Error ? err.message : err}`

#### `initWorkers()`: `void` (L219)
Initializes all provider background workers.

- **1.** `[Sequence]` Calls `initConnectionWorkers`

#### `shutdown()`: `Promise<void>` (L226)
Graceful shutdown of all connection sync queues and workers.

- **1.** `[If]` `isShuttingDown`
  - **1.1.** `[Return]`  — `void`
- **2.** `[Sequence]` Assign `isShuttingDown`
  ```typescript
  isShuttingDown = true
  ```
- **3.** `[Sequence]` Calls `console.info`
- **4.** `[Try]` Try block
  - **4.1.** `[Sequence]` Calls `closeConnectionWorkers`
- **5.** `[Catch]` Catch (`err`)
- **6.** `[Loop]` Iterate `const [provider, wrapper]` over `providerQueues.entries()`
  - **6.1.** `[Try]` Try block
    - **6.1.1.** `[Sequence]` Calls `wrapper.close`
  - **6.2.** `[Catch]` Catch (`err`)
    - **6.2.1.** `[Warning]` Logs warning — `Error closing queue for ${provider}: ${err instanceof Error ? err.message : err}`
- **7.** `[Sequence]` Calls `providerQueues.clear`
- **8.** `[Sequence]` Assign `isShuttingDown`
  ```typescript
  isShuttingDown = false
  ```
- **9.** `[Sequence]` Calls `console.info`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/eleuthia/connections/connection-sync-provider.queue.ts](./connection-sync-provider.queue.md) ([[apps/eleuthia/connections/connection-sync-provider.queue]]) — `ConnectionSyncProviderQueue`
- [apps/eleuthia/connections/connection-sync.wrk.ts](./connection-sync.wrk.md) ([[apps/eleuthia/connections/connection-sync.wrk]]) — `initConnectionWorkers`, `closeConnectionWorkers`
- [apps/eleuthia/connections/connection-sync.wrk.ts](./connection-sync.wrk.md) ([[apps/eleuthia/connections/connection-sync.wrk]]) — `ConnectionSyncJobData`

### External / Workspace Packages
- `bullmq` — `Queue`
- `@NamelessLiberty/db` — `ConnectionProvider`, `MediaType`

### Called By / Imported By
- [apps/borealis/lists/lists.serv.ts](../../borealis/lists/lists.serv.md) ([[apps/borealis/lists/lists.serv]]) — `ConnectionSyncQueueManager`
- [index.ts](../../../index.md) ([[index]]) — `ConnectionSyncQueueManager`
