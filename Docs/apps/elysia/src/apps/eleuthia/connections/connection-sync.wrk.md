# connection-sync.wrk.ts

- **Source**: [`apps/eleuthia/connections/connection-sync.wrk.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/connections/connection-sync.wrk.ts)
- **Layer / Role**: BullMQ Background Worker
- **Inheritance**: `ConnectionProviderWorker extends BaseBullMQWorker`

## Exported Types, Methods & Algorithms

### `interface ConnectionSyncJobData` (L11)

### `const PROVIDER_DISPLAY_NAMES` (L33)

### `const PROVIDER_WORKER_CONFIGS` (L47)

Provider-specific rate limits and concurrency limits

### `interface ProcessConnectionSyncJobDeps` (L61)

### `function processConnectionSyncJob` (L222)

- **1.** `[Sequence]` Define `{ userId, provider, providerMediaId, mediaType, mediaTitle, payload }`
  ```typescript
  const { userId, provider, providerMediaId, mediaType, mediaTitle, payload } = job.data
  ```
- **2.** `[Sequence]` Calls `resolveSyncContext` and stores result as `syncCtx`
- **3.** `[If]` `!syncCtx`
  - **3.1.** `[Return]`  — `false`
- **4.** `[Sequence]` Define `{ adapter, userConn, displayName, encryptFn }`, `{ credentials }`
  ```typescript
  const { adapter, userConn, displayName, encryptFn } = syncCtx
  let { credentials } = syncCtx
  ```
- **5.** `[Sequence]` Assign `credentials`
  ```typescript
  credentials = await proactiveRefreshCredentials({ userConn, credentials, adapter, provider, userId, encryptFn, ...
  ```
- **6.** `[Sequence]` Define `updatePayload`
  ```typescript
  const updatePayload: UpdateMediaPayload = { mediaId: providerMediaId, mediaType: mediaType as UpdateMediaPayload["mediaType"], status: payload.status, progress: payload.progress, score: payload.score, notes: payload.notes, ...
  ```
- **7.** `[Sequence]` Calls `executeSyncEntryWithRetry`
- **8.** `[Sequence]` Database `update` on `Connection`
- **9.** `[Sequence]` Calls `console.info`
- **10.** `[Return]`  — `true`

### `function handleJobFailure` (L280)

Handles failed connection sync attempts and complete exhaustion notifications.

- **1.** `[If]` `!job`
  - **1.1.** `[Return]`  — `void`
- **2.** `[Sequence]` Define `maxAttempts`, `isRateLimit`, `is404`, `isUnrecoverable`, `discardableJob`
  ```typescript
  const maxAttempts = job.opts.attempts ?? ELEUTHIA_MFA.MAX_CODE_ATTEMPTS
  const isRateLimit = err instanceof ConnectionRateLimitError || err?.statusCode === HTTP_STATUS.TOO_MANY_REQUESTS || /rate limit|too many requests/i.test(err instanceof Error ? err.message : "")
  const is404 = err?.statusCode === HTTP_STATUS.NOT_FOUND || /status 404|404 (page not found|not found)|"status":\s*404/i.test(err instanceof Error ? err.message : "")
  const isUnrecoverable = err instanceof UnrecoverableError || err?.name === 'UnrecoverableError' || is404 || !isRateLimit
  const discardableJob = job as { discard?: () => Promise<void> }
  ```
- **3.** `[If]` `isUnrecoverable && typeofdiscardableJob.discard === 'function'`
  - **3.1.** `[Try]` Try block
    - **3.1.1.** `[Sequence]` Calls `discardableJob.discard`
  - **3.2.** `[Catch]` Catch (`err`)
- **4.** `[Sequence]` Define `isExhausted`, `isTerminal`
  ```typescript
  const isExhausted = job.attemptsMade >= maxAttempts
  const isTerminal = isUnrecoverable || isExhausted
  ```
- **5.** `[If]` `is404`
  - **5.1.** `[Warning]` Logs warning — `${"❌ [Job Dropped (404 Not Found)]"}: [${provider}] "${job.data.mediaTitle}" was not found on ${provider}. Discarding job without retrying.`
- **6.** `[Else]` Otherwise
  - **6.1.** `[Warning]` Logs warning — `${"❌ [Job Attempt Failed]"}: [${provider}] Attempt ${job.attemptsMade}/${maxAttempts} failed: ${err instanceof Error ? err.message : err}`
- **7.** `[If]` `isTerminal`
  - **7.1.** `[Sequence]` Define `displayName`, `errMsg`
    ```typescript
    const displayName = PROVIDER_DISPLAY_NAMES[provider] || provider
    const errMsg = err instanceof Error ? err.message : String(err) || String(err)
    ```
  - **7.2.** `[Sequence]` Calls `console.error`
  - **7.3.** `[Sequence]` Define `adapter`
    ```typescript
    let adapter
    ```
  - **7.4.** `[Try]` Try block
    - **7.4.1.** `[Sequence]` Assign `adapter`
      ```typescript
      adapter = getConnectionAdapter(provider)
      ```
  - **7.5.** `[Catch]` Catch (`err`)
  - **7.6.** `[Warning]` Logs warning — await EleuthiaNotificationsServ.createNotification({ userId: job.data.userId, app: "Borealis", category: "Connections", type: "INFO", priority: "HIGH", content: { ...).catch((notifErr) => { console.warn(`Failed to dispatch failure notification: ${notifErr?.message || notifErr}`) })
  - **7.7.** `[Warning]` Logs warning — await prisma.orm.public.Connection.where((c) => and(c.userId.eq(job.data.userId), c.provider.eq(provider))).updateAndCount({ errorMessage: `Sync failed: ${errMsg}`, }).catch((err) => { console.warn("Background operation failed:", err) })

### `class ConnectionProviderWorker` extends `BaseBullMQWorker` (L356)

BullMQ worker subclass handling connection sync jobs for a single external provider.

#### `constructor(provider)` (L359)

- **1.** `[Sequence]` Define `config`
  ```typescript
  const config = PROVIDER_WORKER_CONFIGS[provider] || { concurrency: 2, max: 30, duration: 60000, }
  ```
- **2.** `[Sequence]` Assign `this.provider`
  ```typescript
  this.provider = provider
  ```

#### `processJob(job)`: `Promise<unknown>` (L379)
Executes a single connection sync job with provider-specific rate-limit & auth handling.

- **1.** `[Return]`  — `await processConnectionSyncJob(job, workerInstances.get(this.provider))`

### `function createConnectionProviderWorker` (L388)

Creates and initializes a production-ready BullMQ worker for a specific connection provider.

- **1.** `[Sequence]` Define `instance`
  ```typescript
  const instance = new ConnectionProviderWorker(provider)
  ```
- **2.** `[Sequence]` Calls `instance.start` and stores result as `worker`
- **3.** `[Sequence]` Calls `worker.on`
- **4.** `[Sequence]` Calls `managedWorkers.set`
- **5.** `[Sequence]` Calls `workerInstances.set`
- **6.** `[Return]`  — `worker`

### `function getConnectionWorker` (L406)

Returns worker instance for a provider, instantiating it if not yet running.

- **1.** `[Sequence]` Calls `workerInstances.get` and stores result as `worker`
- **2.** `[If]` `!worker && !isShuttingDown`
  - **2.1.** `[Sequence]` Assign `worker`
    ```typescript
    worker = createConnectionProviderWorker(provider)
    ```
- **3.** `[Return]`  — `worker!`

### `function initConnectionWorkers` (L417)

Initializes all provider workers simultaneously.

- **1.** `[Sequence]` Define `providers`
  ```typescript
  const providers: ConnectionProvider[] = ["ANILIST", "MAL", "SIMKL", "BANGUMI", "HIKKA", "MANGAUPDATES", "MANGABAKA", "TRAKT"]
  ```
- **2.** `[Loop]` Iterate `const provider` over `providers`
  - **2.1.** `[Sequence]` Calls `getConnectionWorker`

### `function closeConnectionWorkers` (L427)

Gracefully shuts down all active provider workers.

- **1.** `[If]` `isShuttingDown`
  - **1.1.** `[Return]`  — `void`
- **2.** `[Sequence]` Assign `isShuttingDown`
  ```typescript
  isShuttingDown = true
  ```
- **3.** `[Sequence]` Calls `console.info`
- **4.** `[Loop]` Iterate `const [provider, worker]` over `workerInstances.entries()`
  - **4.1.** `[Try]` Try block
    - **4.1.1.** `[Sequence]` Calls `worker.pause`
    - **4.1.2.** `[Sequence]` Calls `worker.close`
  - **4.2.** `[Catch]` Catch (`err`)
    - **4.2.1.** `[Warning]` Logs warning — `Error closing worker for ${provider}: ${err instanceof Error ? err.message : err}`
- **5.** `[Sequence]` Calls `workerInstances.clear`
- **6.** `[Sequence]` Assign `isShuttingDown`
  ```typescript
  isShuttingDown = false
  ```
- **7.** `[Sequence]` Calls `console.info`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/eleuthia/constants.ts](../constants.md) ([[apps/eleuthia/constants]]) — `ELEUTHIA_SYNC`, `HTTP_STATUS`, `TIME`, `ELEUTHIA_MFA`
- [core/bullmq/base.wrk.ts](../../../core/bullmq/base.wrk.md) ([[core/bullmq/base.wrk]]) — `BaseBullMQWorker`
- [apps/eleuthia/notifications/notifications.serv.ts](../notifications/notifications.serv.md) ([[apps/eleuthia/notifications/notifications.serv]]) — `EleuthiaNotificationsServ`

### External / Workspace Packages
- `bullmq` — `Worker`, `UnrecoverableError`
- `bullmq` — `Job`
- `@NamelessLiberty/db` — `prisma`, `and`, `toDate`
- `@NamelessLiberty/db` — `ConnectionProvider`, `MediaType`
- `@NamelessLiberty/connections` — `getConnectionAdapter`, `decryptConnectionData`, `encryptConnectionData`, `ConnectionAuthError`, `ConnectionRateLimitError`
- `@NamelessLiberty/connections` — `ConnectionCredentials`, `UpdateMediaPayload`

### Called By / Imported By
- [apps/eleuthia/connections/connection-sync-provider.queue.ts](./connection-sync-provider.queue.md) ([[apps/eleuthia/connections/connection-sync-provider.queue]]) — `ConnectionSyncJobData`
- [apps/eleuthia/connections/connection-sync.queue.ts](./connection-sync.queue.md) ([[apps/eleuthia/connections/connection-sync.queue]]) — `initConnectionWorkers`, `closeConnectionWorkers`
- [apps/eleuthia/connections/connection-sync.queue.ts](./connection-sync.queue.md) ([[apps/eleuthia/connections/connection-sync.queue]]) — `ConnectionSyncJobData`
