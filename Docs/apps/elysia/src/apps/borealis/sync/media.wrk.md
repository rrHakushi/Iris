# media.wrk.ts

- **Source**: [`apps/borealis/sync/media.wrk.ts`](../../../../../../../apps/elysia/src/apps/borealis/sync/media.wrk.ts)
- **Layer / Role**: BullMQ Background Worker
- **Inheritance**: `MediaSyncWorker extends BaseBullMQWorker`

## Exported Types, Methods & Algorithms

### `function executeMediaUpdate` (L59)

- **1.** `[Sequence]` Calls `performance.now` and stores result as `syncStart`
- **2.** `[Sequence]` Define `depthStr`
  ```typescript
  const depthStr = `Depth: ${depth}${maxDepth !== undefined ? ` (max: ${maxDepth})` : ""}`
  ```
- **3.** `[Sequence]` Calls `console.info`
- **4.** `[Try]` Try block
  - **4.1.** `[Sequence]` Calls `MediaEntitySyncer.syncEntity` and stores result as `syncResult`
  - **4.2.** `[Sequence]` Calls `Math.round` and stores result as `elapsed`
  - **4.3.** `[If]` `syncResult.synced`
    - **4.3.1.** `[Sequence]` Calls `console.info`
    - **4.3.2.** `[Sequence]` Calls `enqueueDiscoveredRelations`
    - **4.3.3.** `[Return]`  — `true`
  - **4.4.** `[Sequence]` Define `now`
    ```typescript
    const now = new Date()
    ```
  - **4.5.** `[Sequence]` Calls `Math.floor` and stores result as `nowUnixSeconds`
  - **4.6.** `[Switch]` Branch on `mediaType`
    - **4.6.1.** `[Case]` Case `'ANIME'`
    - **4.6.2.** `[Case]` Case `'MANGA'`
    - **4.6.3.** `[Case]` Case `'TV'`
    - **4.6.4.** `[Case]` Case `'MOVIE'`
    - **4.6.5.** `[Case]` Case `'BOOK'`
    - **4.6.6.** `[Case]` Case `'GAME'`
    - **4.6.7.** `[Case]` Case `'MUSIC'`
    - **4.6.8.** `[Case]` Default
      - **4.6.8.1.** `[Error]` Throws `Error` — `Unsupported media type: ${mediaType}`
  - **4.7.** `[Sequence]` Calls `console.info`
  - **4.8.** `[Return]`  — `true`
- **5.** `[Catch]` Catch (`err`)
  - **5.1.** `[Sequence]` Calls `console.error`
  - **5.2.** `[Error]` Throws `err`

### `function processMediaJob` (L156)

Worker processor function handling jobs on the 'media-updates' queue.

- **1.** `[Sequence]` Define `data`
  ```typescript
  const data = job.data
  ```
- **2.** `[Sequence]` Calls `performance.now` and stores result as `jobStart`
- **3.** `[Sequence]` Calls `console.info`
- **4.** `[If]` `data.type === 'weekly-active-sync'`
  - **4.1.** `[If]` `!IS_PROD`
    - **4.1.1.** `[Sequence]` Calls `console.info`
    - **4.1.2.** `[Return]`  — `true`
  - **4.2.** `[Sequence]` Calls `console.info`
  - **4.3.** `[Sequence]` Calls `syncActiveMedia` and stores result as `stats`
  - **4.4.** `[Sequence]` Calls `Math.round` and stores result as `elapsed`
  - **4.5.** `[Sequence]` Calls `console.info`
  - **4.6.** `[Return]`  — `true`
- **5.** `[If]` `data.type === 'media-update'`
  - **5.1.** `[Sequence]` Define `depth`, `maxDepth`, `lineage`
    ```typescript
    const depth = data.depth ?? 0
    const maxDepth = data.maxDepth
    const lineage = data.lineage ?? []
    ```
  - **5.2.** `[Sequence]` Calls `executeMediaUpdate` and stores result as `result`
  - **5.3.** `[Sequence]` Calls `Math.round` and stores result as `elapsed`
  - **5.4.** `[Sequence]` Calls `console.info`
  - **5.5.** `[Return]`  — `result`
- **6.** `[Error]` Throws `Error` — `Unknown job data type: ${(data as { type?: string }).type}`

### `interface CreateMediaWorkerOptions` (L187)

### `class MediaSyncWorker` extends `BaseBullMQWorker` (L191)

#### `constructor()` (L192)

- _No executable statements_

#### `processJob(job)`: `Promise<unknown>` (L204)

- **1.** `[Return]`  — `await processMediaJob(job)`

### `function getMediaSyncWorkerInstance` (L211)

- **1.** `[If]` `!mediaSyncWorkerInstance`
  - **1.1.** `[Sequence]` Assign `mediaSyncWorkerInstance`
    ```typescript
    mediaSyncWorkerInstance = new MediaSyncWorker()
    ```
- **2.** `[Return]`  — `mediaSyncWorkerInstance`

### `function createMediaWorker` (L218)

- **1.** `[Return]`  — `getMediaSyncWorkerInstance().start()`

### `function getMediaWorker` (L225)

Returns the singleton worker instance, initializing it if necessary.

- **1.** `[Return]`  — `getMediaSyncWorkerInstance().start()`

### `function closeMediaWorker` (L232)

Graceful shutdown for the media worker to prevent orphaned jobs.

- **1.** `[If]` `mediaSyncWorkerInstance`
  - **1.1.** `[Sequence]` Calls `mediaSyncWorkerInstance.shutdown`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/borealis/constants.ts](../constants.md) ([[apps/borealis/constants]]) — `TIME`
- [constants.ts](../../../constants.md) ([[constants]]) — `IS_PROD`
- [core/bullmq/base.wrk.ts](../../../core/bullmq/base.wrk.md) ([[core/bullmq/base.wrk]]) — `BaseBullMQWorker`
- [apps/borealis/sync/media.queue.ts](./media.queue.md) ([[apps/borealis/sync/media.queue]]) — `MEDIA_QUEUE_NAME`, `syncActiveMedia`, `MediaQueueManager`
- [apps/borealis/sync/media.queue.ts](./media.queue.md) ([[apps/borealis/sync/media.queue]]) — `MediaJobData`, `MediaType`
- [apps/borealis/sync/media-entity.syncer.ts](./media-entity.syncer.md) ([[apps/borealis/sync/media-entity.syncer]]) — `MediaEntitySyncer`

### External / Workspace Packages
- `bullmq` — `Worker`, `Job`
- `@NamelessLiberty/db` — `prisma`

### Called By / Imported By
- [apps/borealis/sync/media.queue.ts](./media.queue.md) ([[apps/borealis/sync/media.queue]]) — `getMediaWorker`, `closeMediaWorker`, `executeMediaUpdate`
