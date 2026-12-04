# external-search.serv.ts

- **Source**: [`apps/borealis/search/external-search.serv.ts`](../../../../../../../apps/elysia/src/apps/borealis/search/external-search.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `BorealisExternalSearchServ extends BaseService`

## Exported Types, Methods & Algorithms

### `class BorealisExternalSearchServ` extends `BaseService` (L12)

#### `enqueueSearchFetch(category, query, limit = PAGINATION.DEFAULT_LIMIT, forceRefresh = false)`: `Promise<PreviewResult[]>` (L19)
Queries external providers for media matching the query string, creates/retrieves initial search preview stubs in Prisma, enqueues background BullMQ update jobs with deterministic IDs, and returns preview items immediately tagged with queuedForFetch: true.

- **1.** `[Sequence]` Define `cleanQuery`
  ```typescript
  const cleanQuery = query.trim()
  ```
- **2.** `[If]` `!cleanQuery`
  - **2.1.** `[Return]`  — `[]`
- **3.** `[Sequence]` Define `normalizedCategory`, `throttleKey`
  ```typescript
  const normalizedCategory = category.toLowerCase()
  const throttleKey = `iris:search-throttle:${normalizedCategory}:${cleanQuery.toLowerCase()}`
  ```
- **4.** `[If]` `!forceRefresh`
  - **4.1.** `[Sequence]` Cache `get` -> `isThrottled`
  - **4.2.** `[If]` `isThrottled`
    - **4.2.1.** `[Sequence]` Calls `console.info`
    - **4.2.2.** `[Return]`  — `[]`
- **5.** `[Warning]` Logs warning — await cache.set(throttleKey, true, CACHE_TTL.FIVE_MINUTES_SECONDS).catch((err) => { console.warn("Background operation failed:", err) })
- **6.** `[Sequence]` Calls `console.info`
- **7.** `[Sequence]` Define `results`
  ```typescript
  const results: PreviewResult[] = []
  ```
- **8.** `[If]` `["anime", "manga", "tv", "movies", "games", "books"].includes(normalizedCategory)`
  - **8.1.** `[Sequence]` Calls `this.fetchMediaCategoryPreviews`
- **9.** `[Else]` Otherwise
  - **9.1.** `[If]` `normalizedCategory === 'music'`
    - **9.1.1.** `[Sequence]` Calls `this.fetchMusicCategoryPreviews`
  - **9.2.** `[Else]` Otherwise
    - **9.2.1.** `[If]` `["characters", "people", "staff"].includes(normalizedCategory)`
      - **9.2.1.1.** `[Sequence]` Calls `this.fetchEntityCategoryPreviews`
- **10.** `[Sequence]` Calls `console.info`
- **11.** `[Return]`  — `results`

#### `fetchMediaCategoryPreviews(normalizedCategory, cleanQuery, limit, results)`: `Promise<void>` (L54)

- **1.** `[Switch]` Branch on `normalizedCategory`
  - **1.1.** `[Case]` Case `'anime'`
  - **1.2.** `[Case]` Case `'manga'`
  - **1.3.** `[Case]` Case `'tv'`
  - **1.4.** `[Case]` Default
    - **1.4.1.** `[Sequence]` Calls `this.fetchSecondaryMediaCategoryPreviews`

#### `fetchSecondaryMediaCategoryPreviews(normalizedCategory, cleanQuery, limit, results)`: `Promise<void>` (L128)

- **1.** `[Switch]` Branch on `normalizedCategory`
  - **1.1.** `[Case]` Case `'movies'`
  - **1.2.** `[Case]` Case `'games'`
  - **1.3.** `[Case]` Case `'books'`
  - **1.4.** `[Case]` Default

#### `fetchMusicCategoryPreviews(cleanQuery, limit, results)`: `Promise<void>` (L201)

- **1.** `[Sequence]` Calls `Promise.all` and stores result as `[tracks, albums]`
- **2.** `[Sequence]` Calls `console.info`
- **3.** `[Loop]` Iterate `const track` over `tracks`
  - **3.1.** `[Try]` Try block
    - **3.1.1.** `[Sequence]` Calls `MediaPreviewSyncer.upsertMusicTrackSearchPreview` and stores result as `stub`
    - **3.1.2.** `[If]` `stub.queuedForFetch !== false`
      - **3.1.2.1.** `[Sequence]` Calls `MediaQueueManager.enqueueMediaUpdate`
  - **3.2.** `[Catch]` Catch (`err`)
    - **3.2.1.** `[Warning]` Logs warning — `${"⚠️ [Music Track Error]"}: Failed to upsert track preview: ${err instanceof Error ? err.message : err}`
- **4.** `[Loop]` Iterate `const album` over `albums`
  - **4.1.** `[Try]` Try block
    - **4.1.1.** `[Sequence]` Calls `MediaPreviewSyncer.upsertMusicAlbumSearchPreview` and stores result as `stub`
    - **4.1.2.** `[If]` `stub.queuedForFetch !== false`
      - **4.1.2.1.** `[Sequence]` Calls `MediaQueueManager.enqueueMediaUpdate`
  - **4.2.** `[Catch]` Catch (`err`)
    - **4.2.1.** `[Warning]` Logs warning — `${"⚠️ [Music Album Error]"}: Failed to upsert album preview: ${err instanceof Error ? err.message : err}`

#### `fetchEntityCategoryPreviews(normalizedCategory, cleanQuery, limit, results)`: `Promise<void>` (L241)

- **1.** `[If]` `normalizedCategory === 'characters'`
  - **1.1.** `[Sequence]` Calls `anilistProvider.searchCharacters` and stores result as `items`
  - **1.2.** `[Sequence]` Calls `console.info`
  - **1.3.** `[Sequence]` Define `syncedCharacterIds`, `knownAnilistToLocal`
    ```typescript
    const syncedCharacterIds: number[] = []
    const knownAnilistToLocal = new Map<number, number>()
    ```
  - **1.4.** `[Loop]` Iterate `const item` over `items`
    - **1.4.1.** `[Try]` Try block
      - **1.4.1.1.** `[Sequence]` Define `charImage`
        ```typescript
        const charImage = item.image?.large || item.image?.medium || null
        ```
      - **1.4.1.2.** `[Sequence]` Database `first` on `Character` and stores it as `existing`
      - **1.4.1.3.** `[If]` `!existing`
        - **1.4.1.3.1.** `[Sequence]` Assign `existing`
          ```typescript
          existing = await prisma.orm.public.Character.create({ anilistId: item.id, namePrimary: item.name.full, nameNative: item.name.native || null, nameAlternative: item.name.alternative || [], nameAlternativeSpoiler: [], image: charImage, ...
          ```
      - **1.4.1.4.** `[Sequence]` Calls `knownAnilistToLocal.set`
    - **1.4.2.** `[Catch]` Catch (`err`)
      - **1.4.2.1.** `[Warning]` Logs warning — `${"⚠️ [Character Preview Error]"}: ${err instanceof Error ? err.message : err}`
  - **1.5.** `[If]` `syncedCharacterIds.length > 0`
    - **1.5.1.** `[Sequence]` Calls `resolveCharacterDescriptionLinks(syncedCharacterIds, knownAnilistToLocal).catch` and stores result as `updatedDescriptions`
    - **1.5.2.** `[Loop]` Iterate `const entry` over `results as Array<PreviewResult & { description?: string | null }>`
      - **1.5.2.1.** `[Sequence]` Calls `updatedDescriptions.get` and stores result as `updatedDesc`
      - **1.5.2.2.** `[If]` `updatedDesc !== undefined`
        - **1.5.2.2.1.** `[Sequence]` Assign `entry.description`
          ```typescript
          entry.description = updatedDesc
          ```
  - **1.6.** `[Return]`  — `void`
- **2.** `[Sequence]` Calls `anilistProvider.searchStaff` and stores result as `items`
- **3.** `[Sequence]` Calls `console.info`
- **4.** `[Loop]` Iterate `const item` over `items`
  - **4.1.** `[Try]` Try block
    - **4.1.1.** `[Sequence]` Define `staffImage`
      ```typescript
      const staffImage = item.image?.large || item.image?.medium || null
      ```
    - **4.1.2.** `[Sequence]` Database `first` on `Person` and stores it as `existing`
    - **4.1.3.** `[If]` `!existing`
      - **4.1.3.1.** `[Sequence]` Assign `existing`
        ```typescript
        existing = await prisma.orm.public.Person.create({ anilistId: item.id, namePrimary: item.name.full, nameNative: item.name.native || null, nameAlternative: item.name.alternative || [], image: staffImage, description: item.description || null, ...
        ```
  - **4.2.** `[Catch]` Catch (`err`)
    - **4.2.1.** `[Warning]` Logs warning — `${"⚠️ [Staff Preview Error]"}: ${err instanceof Error ? err.message : err}`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/borealis/constants.ts](../constants.md) ([[apps/borealis/constants]]) — `PAGINATION`
- [constants.ts](../../../constants.md) ([[constants]]) — `CACHE_TTL`
- [core/base/base.serv.ts](../../../core/base/base.serv.md) ([[core/base/base.serv]]) — `BaseService`
- [core/utils/cache.ts](../../../core/utils/cache.md) ([[core/utils/cache]]) — `cache`
- [apps/borealis/sync/media.queue.ts](../sync/media.queue.md) ([[apps/borealis/sync/media.queue]]) — `MediaQueueManager`
- [apps/borealis/providers/index.ts](../providers/index.md) ([[apps/borealis/providers/index]]) — `anilistProvider`, `tvdbProvider`, `igdbProvider`, `googleBooksProvider`, `deezerProvider`
- [apps/borealis/sync/media-preview.syncer.ts](../sync/media-preview.syncer.md) ([[apps/borealis/sync/media-preview.syncer]]) — `MediaPreviewSyncer`
- [apps/borealis/sync/media-preview.syncer.ts](../sync/media-preview.syncer.md) ([[apps/borealis/sync/media-preview.syncer]]) — `PreviewResult`
- [apps/borealis/_shared/character-description.helper.ts](../_shared/character-description.helper.md) ([[apps/borealis/_shared/character-description.helper]]) — `resolveCharacterDescriptionLinks`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`

### Called By / Imported By
- [apps/borealis/search/search.serv.ts](./search.serv.md) ([[apps/borealis/search/search.serv]]) — `BorealisExternalSearchServ`
