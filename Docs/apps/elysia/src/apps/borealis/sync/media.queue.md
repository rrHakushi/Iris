# media.queue.ts

- **Source**: [`apps/borealis/sync/media.queue.ts`](../../../../../../../apps/elysia/src/apps/borealis/sync/media.queue.ts)
- **Layer / Role**: BullMQ Queue Manager

## Exported Types, Methods & Algorithms

### `const MEDIA_QUEUE_NAME` (L12)

### `type MediaType` (L14)

### `interface MediaUpdateJobData` (L16)

### `interface WeeklyCronJobData` (L29)

### `type MediaJobData` (L34)

### `interface ActiveMediaSyncResult` (L36)

### `function getMediaQueue` (L66)

- **1.** `[If]` `!mediaQueueWrapper`
  - **1.1.** `[Sequence]` Assign `mediaQueueWrapper`
    ```typescript
    mediaQueueWrapper = new MediaUpdatesQueue()
    ```
  - **1.2.** `[Sequence]` Calls `console.info`
- **2.** `[Return]`  — `mediaQueueWrapper.getQueue()`

### `function syncActiveMedia` (L123)

- **1.** `[Sequence]` Calls `console.info`
- **2.** `[Sequence]` Calls `getWeekIdentifier` and stores result as `weekKey`
- **3.** `[Sequence]` Database `all` on `Anime` and stores it as `[anime, manga, tv, movie, book, game]`
- **4.** `[Sequence]` Define `result`
  ```typescript
  const result: ActiveMediaSyncResult = { anime, manga, tv, movie, book, game, ...
  ```
- **5.** `[Sequence]` Calls `console.info`
- **6.** `[Return]`  — `result`

### `const MediaQueueManager` (L184)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/borealis/constants.ts](../constants.md) ([[apps/borealis/constants]]) — `BOREALIS_LIMITS`, `TIME`
- [constants.ts](../../../constants.md) ([[constants]]) — `IS_PROD`
- [core/bullmq/base.queue.ts](../../../core/bullmq/base.queue.md) ([[core/bullmq/base.queue]]) — `BaseBullMQQueue`
- [apps/borealis/sync/media.wrk.ts](./media.wrk.md) ([[apps/borealis/sync/media.wrk]]) — `getMediaWorker`, `closeMediaWorker`, `executeMediaUpdate`
- [apps/borealis/_shared/freshness.ts](../_shared/freshness.md) ([[apps/borealis/_shared/freshness]]) — `getEntityFreshness`, `evaluateRecordFreshness`
- [apps/borealis/_shared/freshness.ts](../_shared/freshness.md) ([[apps/borealis/_shared/freshness]]) — `FreshnessRecord`

### External / Workspace Packages
- `bullmq` — `Queue`, `Job`, `JobsOptions`
- `@NamelessLiberty/db` — `prisma`, `and`, `or`, `not`, `toDate`

### Called By / Imported By
- [apps/borealis/_shared/freshness.ts](../_shared/freshness.md) ([[apps/borealis/_shared/freshness]]) — `MediaType`
- [apps/borealis/anime/anime.serv.ts](../anime/anime.serv.md) ([[apps/borealis/anime/anime.serv]]) — `MediaQueueManager`
- [apps/borealis/books/books.serv.ts](../books/books.serv.md) ([[apps/borealis/books/books.serv]]) — `MediaQueueManager`
- [apps/borealis/games/games.serv.ts](../games/games.serv.md) ([[apps/borealis/games/games.serv]]) — `MediaQueueManager`
- [apps/borealis/manga/manga.serv.ts](../manga/manga.serv.md) ([[apps/borealis/manga/manga.serv]]) — `MediaQueueManager`
- [apps/borealis/movies/movies.serv.ts](../movies/movies.serv.md) ([[apps/borealis/movies/movies.serv]]) — `MediaQueueManager`
- [apps/borealis/music/music.serv.ts](../music/music.serv.md) ([[apps/borealis/music/music.serv]]) — `MediaQueueManager`
- [apps/borealis/search/external-search.serv.ts](../search/external-search.serv.md) ([[apps/borealis/search/external-search.serv]]) — `MediaQueueManager`
- [apps/borealis/sync/full-update.serv.ts](./full-update.serv.md) ([[apps/borealis/sync/full-update.serv]]) — `executeMediaUpdate`
- [apps/borealis/sync/full-update.serv.ts](./full-update.serv.md) ([[apps/borealis/sync/full-update.serv]]) — `MediaType`
- [apps/borealis/sync/media-entity.syncer.ts](./media-entity.syncer.md) ([[apps/borealis/sync/media-entity.syncer]]) — `MediaQueueManager`
- [apps/borealis/sync/media-entity.syncer.ts](./media-entity.syncer.md) ([[apps/borealis/sync/media-entity.syncer]]) — `MediaType`
- [apps/borealis/sync/media.wrk.ts](./media.wrk.md) ([[apps/borealis/sync/media.wrk]]) — `MEDIA_QUEUE_NAME`, `syncActiveMedia`, `MediaQueueManager`
- [apps/borealis/sync/media.wrk.ts](./media.wrk.md) ([[apps/borealis/sync/media.wrk]]) — `MediaJobData`, `MediaType`
- [apps/borealis/tv/tv.serv.ts](../tv/tv.serv.md) ([[apps/borealis/tv/tv.serv]]) — `MediaQueueManager`
- [index.ts](../../../index.md) ([[index]]) — `MediaQueueManager`
- [server.ts](../../../server.md) ([[server]]) — `MediaQueueManager`
