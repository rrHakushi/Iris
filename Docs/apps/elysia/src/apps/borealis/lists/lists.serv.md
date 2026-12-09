# lists.serv.ts

- **Source**: [`apps/borealis/lists/lists.serv.ts`](../../../../../../../apps/elysia/src/apps/borealis/lists/lists.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `BorealisListsServ extends BaseBorealisListService`

## Exported Types, Methods & Algorithms

### `interface ListQuery` (L24)

### `class BorealisListsServ` extends `BaseBorealisListService` (L900)

#### `buildAnimeListQueries(userId, query, ctx)` (L905)

- **1.** `[Sequence]` Define `{ order, qPattern, formats, mediaStatuses, genres, years }`
  ```typescript
  const { order, qPattern, formats, mediaStatuses, genres, years } = ctx
  ```
- **2.** `[Sequence]` Database `query` on `AnimeList` and stores it as `q`
- **3.** `[If]` `query?.status`
  - **3.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ status: query.status.trim().toUpperCase() as ListStatus })
    ```
- **4.** `[If]` `qPattern`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((al) => al.anime.some((a) => or(a.titlePrimary.ilike(qPattern), a.titleSecondary.ilike(qPattern))))
    ```
- **5.** `[If]` `formats.length > 0`
  - **5.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((al) => al.anime.some((a) => a.format.in(formats as Parameters<typeof a.format.in>[0])))
    ```
- **6.** `[If]` `mediaStatuses.length > 0`
  - **6.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((al) => al.anime.some((a) => a.status.in(mediaStatuses as Parameters<typeof a.status.in>[0])))
    ```
- **7.** `[If]` `genres.length > 0`
  - **7.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((al) => al.anime.some((a) => a.genres.some((g) => g.genre.some((ge) => ge.name.in(genres)))))
    ```
- **8.** `[If]` `years.length > 0`
  - **8.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((al) => al.anime.some((a) => a.startDateYear.in(years)))
    ```
- **9.** `[Sequence]` Define `itemsQ`
  ```typescript
  let itemsQ = q
  ```
- **10.** `[If]` `query?.sortBy === 'title'`
  - **10.1.** `[Sequence]` Assign `itemsQ`
    ```typescript
    itemsQ = itemsQ.orderBy((al) => (order === "asc" ? al.anime.titlePrimary.asc() : al.anime.titlePrimary.desc()))
    ```
- **11.** `[Else]` Otherwise
  - **11.1.** `[If]` `query?.sortBy === 'score'`
    - **11.1.1.** `[Sequence]` Assign `itemsQ`
      ```typescript
      itemsQ = itemsQ.orderBy((al) => (order === "asc" ? al.score.asc() : al.score.desc()))
      ```
  - **11.2.** `[Else]` Otherwise
    - **11.2.1.** `[If]` `query?.sortBy === 'progress'`
      - **11.2.1.1.** `[Sequence]` Assign `itemsQ`
        ```typescript
        itemsQ = itemsQ.orderBy((al) => (order === "asc" ? al.progress.asc() : al.progress.desc()))
        ```
    - **11.2.2.** `[Else]` Otherwise
      - **11.2.2.1.** `[If]` `query?.sortBy === 'createdAt'`
        - **11.2.2.1.1.** `[Sequence]` Assign `itemsQ`
          ```typescript
          itemsQ = itemsQ.orderBy((al) => (order === "asc" ? al.createdAt.asc() : al.createdAt.desc()))
          ```
      - **11.2.2.2.** `[Else]` Otherwise
        - **11.2.2.2.1.** `[Sequence]` Assign `itemsQ`
          ```typescript
          itemsQ = itemsQ.orderBy((al) => (order === "asc" ? al.updatedAt.asc() : al.updatedAt.desc()))
          ```
- **12.** `[Return]` 
  ```json
  {
    "q": "<q>",
    "itemsQ": "<itemsQ>"
  }
  ```

#### `getAnimeList(userId, query)` (L954)

- **1.** `[Sequence]` Calls `parseListQueryContext` and stores result as `{ page, limit, skip, order, qPattern, formats, mediaStatuses, genres, years }`
- **2.** `[Sequence]` Calls `this.buildAnimeListQueries` and stores result as `{ q, itemsQ }`
- **3.** `[Sequence]` Calls `Promise.all` and stores result as `[total, entries]`
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<formatListItemsWithGenres(entries, 'anime')>",
    "pagination": "<buildListPagination(page, limit, total)>"
  }
  ```

#### `getAnimeEntry(userId, animeId)` (L985)

- **1.** `[Sequence]` Database `first` on `AnimeList` and stores it as `entry`
- **2.** `[If]` `!entry`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "inList": false,
      "entry": null
    }
    ```
- **3.** `[Sequence]` Define `{ anime, ...entryData }`, `formattedMedia`
  ```typescript
  const { anime, ...entryData } = entry
  const formattedMedia = anime ? { ...anime, genres: (anime.genres || []).filter((g) => Boolean(g.genre)).map((g) => ({ id: g.genre!.id, name: g.genre!.name })), } : null
  ```
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "inList": true,
    "entry": "<formatEntry(entryData)>",
    "media": "<formattedMedia>"
  }
  ```

#### `loadAnimeEntryContext(userId, animeId, requestedStatus)` (L1017)

- **1.** `[Sequence]` Database `first` on `Anime` and stores it as `anime`
- **2.** `[If]` `!anime`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Anime with ID ${animeId} does not exist`
- **3.** `[Sequence]` Calls `assertNotCompletingReleasing`
- **4.** `[Sequence]` Database `first` on `AnimeList` and stores it as `existing`
- **5.** `[Return]` 
  ```json
  {
    "anime": "<anime>",
    "existing": "<existing>"
  }
  ```

#### `upsertAnimeEntry(userId, animeId, body)` (L1033)

- **1.** `[Sequence]` Calls `this.loadAnimeEntryContext` and stores result as `{ anime, existing }`
- **2.** `[Sequence]` Define `progress`
  ```typescript
  let progress = body.progress !== undefined ? Number(body.progress) : undefined
  ```
- **3.** `[If]` `progress !== undefined && anime.episodeCount && anime.episodeCount > 0`
  - **3.1.** `[Sequence]` Assign `progress`
    ```typescript
    progress = Math.min(progress, anime.episodeCount)
    ```
- **4.** `[Sequence]` Calls `parseEntryDates` and stores result as `{ startedAt, completedAt }`
- **5.** `[Sequence]` Define `updateData`
  ```typescript
  const updateData = { ...(body.status ? { status: body.status } : {}), ...(body.priority ? { priority: body.priority } : {}), ...(progress !== undefined ? { progress } : {}), ...(body.score !== undefined ? { score: body.score } : {}), ...(body.notes !== undefined ? { notes: body.notes } : {}), ...(body.rewatched !== undefined ? { rewatched: Number(body.rewatched) } : {}), ...
  ```
- **6.** `[Sequence]` Database `update` on `AnimeList` and stores it as `entry`
- **7.** `[If]` `!entry`
  - **7.1.** `[Error]` Throws `Error` — 'Failed to update anime list entry'
- **8.** `[Sequence]` Calls `finalizeListMutation`
- **9.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Anime list entry updated successfully",
    "entry": "<formatEntry(entry)>"
  }
  ```

#### `deleteAnimeEntry(userId, animeId)` (L1105)

- **1.** `[Sequence]` Database `first` on `AnimeList` and stores it as `existing`
- **2.** `[If]` `!existing`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Anime with ID ${animeId} is not in user list`
- **3.** `[Sequence]` Database `first` on `Anime` and stores it as `anime`
- **4.** `[Sequence]` Database `delete` on `AnimeList`
- **5.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **6.** `[If]` `anime`
  - **6.1.** `[Sequence]` Calls `emitListActivity`
- **7.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Anime removed from list successfully"
  }
  ```

#### `incrementAnime(userId, animeId, body)` (L1138)

- **1.** `[Sequence]` Database `first` on `Anime` and stores it as `anime`
- **2.** `[If]` `!anime`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Anime with ID ${animeId} does not exist`
- **3.** `[Sequence]` Calls `assertNotCompletingReleasing`
- **4.** `[Sequence]` Database `first` on `AnimeList` and stores it as `existing`
- **5.** `[Sequence]` Calls `Math.max` and stores result as `count`
- **6.** `[Sequence]` Calls `advanceProgressState` and stores result as `{ progress: newProgress, status: newStatus, completedAt }`
- **7.** `[Sequence]` Database `update` on `AnimeList` and stores it as `entry`
- **8.** `[If]` `!entry`
  - **8.1.** `[Error]` Throws `Error` — 'Failed to increment anime list entry'
- **9.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **10.** `[Sequence]` Calls `emitListActivity`
- **11.** `[Sequence]` Calls `enqueueListConnectionSync`
- **12.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "<`Episode progress incremented to ${entry.progress}`>",
    "entry": "<formatEntry(entry)>"
  }
  ```

#### `getAnimeStats(userId, query, isOwner = true)` (L1218)

- **1.** `[Sequence]` Database `query` on `AnimeList` and stores it as `q`
- **2.** `[If]` `!isOwner`
  - **2.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ private: false })
    ```
- **3.** `[Sequence]` Calls `q.select('status', 'progress', 'score', ...).all` and stores result as `items`
- **4.** `[Sequence]` Calls `mediaStatsService.getAnimeStats` and stores result as `data`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "data": "<data>",
    "stats": "<computeStats(items, 'progress')>"
  }
  ```

#### `getAnimeFilters(userId)` (L1236)

- **1.** `[Sequence]` Database `all` on `AnimeList` and stores it as `rawItems`
- **2.** `[Sequence]` Define `items`
  ```typescript
  const items = rawItems.map((item) => ({ status: item.status, priority: item.priority, private: item.private, notes: item.notes, connections: item.connections, anime: item.anime ...)
  ```
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "...computeFilters(items, 'anime', 'startDateYear')": "..."
  }
  ```

#### `buildMangaListQueries(userId, query, ctx)` (L1264)

- **1.** `[Sequence]` Define `{ order, qPattern, formats, mediaStatuses, genres, years }`
  ```typescript
  const { order, qPattern, formats, mediaStatuses, genres, years } = ctx
  ```
- **2.** `[Sequence]` Database `query` on `MangaList` and stores it as `q`
- **3.** `[If]` `query?.status`
  - **3.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ status: query.status.trim().toUpperCase() as ListStatus })
    ```
- **4.** `[If]` `qPattern`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((ml) => ml.manga.some((m) => or(m.titlePrimary.ilike(qPattern), m.titleSecondary.ilike(qPattern))))
    ```
- **5.** `[If]` `formats.length > 0`
  - **5.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((ml) => ml.manga.some((m) => m.format.in(formats as Parameters<typeof m.format.in>[0])))
    ```
- **6.** `[If]` `mediaStatuses.length > 0`
  - **6.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((ml) => ml.manga.some((m) => m.status.in(mediaStatuses as Parameters<typeof m.status.in>[0])))
    ```
- **7.** `[If]` `genres.length > 0`
  - **7.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((ml) => ml.manga.some((m) => m.genres.some((g) => g.genre.some((ge) => ge.name.in(genres)))))
    ```
- **8.** `[If]` `years.length > 0`
  - **8.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((ml) => ml.manga.some((m) => m.startDateYear.in(years)))
    ```
- **9.** `[Sequence]` Define `itemsQ`
  ```typescript
  let itemsQ = q
  ```
- **10.** `[If]` `query?.sortBy === 'title'`
  - **10.1.** `[Sequence]` Assign `itemsQ`
    ```typescript
    itemsQ = itemsQ.orderBy((ml) => (order === "asc" ? ml.manga.titlePrimary.asc() : ml.manga.titlePrimary.desc()))
    ```
- **11.** `[Else]` Otherwise
  - **11.1.** `[If]` `query?.sortBy === 'score'`
    - **11.1.1.** `[Sequence]` Assign `itemsQ`
      ```typescript
      itemsQ = itemsQ.orderBy((ml) => (order === "asc" ? ml.score.asc() : ml.score.desc()))
      ```
  - **11.2.** `[Else]` Otherwise
    - **11.2.1.** `[If]` `query?.sortBy === 'progress'`
      - **11.2.1.1.** `[Sequence]` Assign `itemsQ`
        ```typescript
        itemsQ = itemsQ.orderBy((ml) => (order === "asc" ? ml.chaptersProgress.asc() : ml.chaptersProgress.desc()))
        ```
    - **11.2.2.** `[Else]` Otherwise
      - **11.2.2.1.** `[If]` `query?.sortBy === 'createdAt'`
        - **11.2.2.1.1.** `[Sequence]` Assign `itemsQ`
          ```typescript
          itemsQ = itemsQ.orderBy((ml) => (order === "asc" ? ml.createdAt.asc() : ml.createdAt.desc()))
          ```
      - **11.2.2.2.** `[Else]` Otherwise
        - **11.2.2.2.1.** `[Sequence]` Assign `itemsQ`
          ```typescript
          itemsQ = itemsQ.orderBy((ml) => (order === "asc" ? ml.updatedAt.asc() : ml.updatedAt.desc()))
          ```
- **12.** `[Return]` 
  ```json
  {
    "q": "<q>",
    "itemsQ": "<itemsQ>"
  }
  ```

#### `getMangaList(userId, query)` (L1313)

- **1.** `[Sequence]` Calls `parseListQueryContext` and stores result as `{ page, limit, skip, order, qPattern, formats, mediaStatuses, genres, years }`
- **2.** `[Sequence]` Calls `this.buildMangaListQueries` and stores result as `{ q, itemsQ }`
- **3.** `[Sequence]` Calls `Promise.all` and stores result as `[total, entries]`
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<formatListItemsWithGenres(entries, 'manga')>",
    "pagination": "<buildListPagination(page, limit, total)>"
  }
  ```

#### `getMangaEntry(userId, mangaId)` (L1344)

- **1.** `[Sequence]` Database `first` on `MangaList` and stores it as `entry`
- **2.** `[If]` `!entry`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "inList": false,
      "entry": null
    }
    ```
- **3.** `[Sequence]` Define `{ manga, ...entryData }`, `formattedMedia`
  ```typescript
  const { manga, ...entryData } = entry
  const formattedMedia = manga ? { ...manga, genres: (manga.genres || []).filter((g) => Boolean(g.genre)).map((g) => ({ id: g.genre!.id, name: g.genre!.name })), } : null
  ```
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "inList": true,
    "entry": "<formatEntry(entryData)>",
    "media": "<formattedMedia>"
  }
  ```

#### `loadMangaEntryContext(userId, mangaId, requestedStatus)` (L1376)

- **1.** `[Sequence]` Database `first` on `Manga` and stores it as `manga`
- **2.** `[If]` `!manga`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Manga with ID ${mangaId} does not exist`
- **3.** `[Sequence]` Calls `assertNotCompletingReleasing`
- **4.** `[Sequence]` Database `first` on `MangaList` and stores it as `existing`
- **5.** `[Return]` 
  ```json
  {
    "manga": "<manga>",
    "existing": "<existing>"
  }
  ```

#### `upsertMangaEntry(userId, mangaId, body)` (L1392)

- **1.** `[Sequence]` Calls `this.loadMangaEntryContext` and stores result as `{ manga, existing }`
- **2.** `[Sequence]` Define `chaptersProgress`
  ```typescript
  let chaptersProgress = body.chaptersProgress !== undefined ? Number(body.chaptersProgress) : undefined
  ```
- **3.** `[If]` `chaptersProgress !== undefined && manga.chapterCount && manga.chapterCount > 0`
  - **3.1.** `[Sequence]` Assign `chaptersProgress`
    ```typescript
    chaptersProgress = Math.min(chaptersProgress, manga.chapterCount)
    ```
- **4.** `[Sequence]` Define `volumesProgress`
  ```typescript
  const volumesProgress = body.volumesProgress !== undefined ? Number(body.volumesProgress) : undefined
  ```
- **5.** `[Sequence]` Calls `parseEntryDates` and stores result as `{ startedAt, completedAt }`
- **6.** `[Sequence]` Define `updateData`
  ```typescript
  const updateData = { ...(body.status ? { status: body.status } : {}), ...(body.priority ? { priority: body.priority } : {}), ...(chaptersProgress !== undefined ? { chaptersProgress } : {}), ...(volumesProgress !== undefined ? { volumesProgress } : {}), ...(body.score !== undefined ? { score: body.score } : {}), ...(body.notes !== undefined ? { notes: body.notes } : {}), ...
  ```
- **7.** `[Sequence]` Database `update` on `MangaList` and stores it as `entry`
- **8.** `[If]` `!entry`
  - **8.1.** `[Error]` Throws `Error` — 'Failed to update manga list entry'
- **9.** `[Sequence]` Calls `finalizeListMutation`
- **10.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Manga list entry updated successfully",
    "entry": "<formatEntry(entry)>"
  }
  ```

#### `deleteMangaEntry(userId, mangaId)` (L1467)

- **1.** `[Sequence]` Database `first` on `MangaList` and stores it as `existing`
- **2.** `[If]` `!existing`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Manga with ID ${mangaId} is not in user list`
- **3.** `[Sequence]` Database `first` on `Manga` and stores it as `manga`
- **4.** `[Sequence]` Database `delete` on `MangaList`
- **5.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **6.** `[If]` `manga`
  - **6.1.** `[Sequence]` Calls `emitListActivity`
- **7.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Manga removed from list successfully"
  }
  ```

#### `loadIncrementMangaContext(userId, mangaId, requestedStatus)` (L1500)

- **1.** `[Sequence]` Database `first` on `Manga` and stores it as `manga`
- **2.** `[If]` `!manga`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Manga with ID ${mangaId} does not exist`
- **3.** `[Sequence]` Calls `assertNotCompletingReleasing`
- **4.** `[Sequence]` Database `first` on `MangaList` and stores it as `existing`
- **5.** `[Return]` 
  ```json
  {
    "manga": "<manga>",
    "existing": "<existing>"
  }
  ```

#### `saveIncrementedMangaEntry(p)` (L1515)

- **1.** `[Sequence]` Define `{ userId, mangaId, existing, newStatus, chaptersProgress, volumesProgress, completedAt, connections }`
  ```typescript
  const { userId, mangaId, existing, newStatus, chaptersProgress, volumesProgress, completedAt, connections } = p
  ```
- **2.** `[Sequence]` Database `update` on `MangaList` and stores it as `entry`
- **3.** `[If]` `!entry`
  - **3.1.** `[Error]` Throws `Error` — 'Failed to increment manga list entry'
- **4.** `[Return]`  — `entry`

#### `incrementManga(userId, mangaId, body)` (L1551)

- **1.** `[Sequence]` Calls `this.loadIncrementMangaContext` and stores result as `{ manga, existing }`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `count`
- **3.** `[Sequence]` Define `type`, `chaptersProgress`, `volumesProgress`, `newStatus`, `completedAt`
  ```typescript
  const type = body?.type ?? 'chapter'
  let chaptersProgress = existing?.chaptersProgress ?? 0
  let volumesProgress = existing?.volumesProgress ?? 0
  let newStatus: ListStatus
  let completedAt: Date | null
  ```
- **4.** `[If]` `type === 'volume'`
  - **4.1.** `[Sequence]` Calls `advanceProgressState` and stores result as `next`
  - **4.2.** `[Sequence]` Assign `volumesProgress`
    ```typescript
    volumesProgress = next.progress
    ```
  - **4.3.** `[Sequence]` Assign `newStatus`
    ```typescript
    newStatus = next.status
    ```
  - **4.4.** `[Sequence]` Assign `completedAt`
    ```typescript
    completedAt = next.completedAt
    ```
- **5.** `[Else]` Otherwise
  - **5.1.** `[Sequence]` Calls `advanceProgressState` and stores result as `next`
  - **5.2.** `[Sequence]` Assign `chaptersProgress`
    ```typescript
    chaptersProgress = next.progress
    ```
  - **5.3.** `[Sequence]` Assign `newStatus`
    ```typescript
    newStatus = next.status
    ```
  - **5.4.** `[Sequence]` Assign `completedAt`
    ```typescript
    completedAt = next.completedAt
    ```
- **6.** `[Sequence]` Calls `this.saveIncrementedMangaEntry` and stores result as `entry`
- **7.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **8.** `[Sequence]` Calls `emitListActivity`
- **9.** `[Sequence]` Calls `enqueueListConnectionSync`
- **10.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "<`Progress incremented to ${type === \"volume\" ? `${volumesProgress} volumes` : `${chaptersProgress} chapters`}`>",
    "entry": "<formatEntry(entry)>"
  }
  ```

#### `getMangaStats(userId, query, isOwner = true)` (L1626)

- **1.** `[Sequence]` Database `query` on `MangaList` and stores it as `q`
- **2.** `[If]` `!isOwner`
  - **2.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ private: false })
    ```
- **3.** `[Sequence]` Calls `q.select('status', 'chaptersProgress', 'volumesProgress', ...).all` and stores result as `items`
- **4.** `[Sequence]` Calls `mediaStatsService.getMangaStats` and stores result as `data`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "data": "<data>",
    "stats": "<computeStats(items, 'chaptersProgress')>"
  }
  ```

#### `getMangaFilters(userId)` (L1644)

- **1.** `[Sequence]` Database `all` on `MangaList` and stores it as `rawItems`
- **2.** `[Sequence]` Define `items`
  ```typescript
  const items = rawItems.map((item) => ({ status: item.status, priority: item.priority, private: item.private, notes: item.notes, connections: item.connections, manga: item.manga ...)
  ```
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "...computeFilters(items, 'manga', 'startDateYear')": "..."
  }
  ```

#### `getMovieList(userId, query)` (L1672)

- **1.** `[Sequence]` Calls `parseListQueryContext` and stores result as `{ page, limit, skip, order, qPattern, mediaStatuses, genres, years }`
- **2.** `[Sequence]` Database `query` on `MovieList` and stores it as `q`
- **3.** `[If]` `query?.status`
  - **3.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ status: query.status.trim().toUpperCase() as ListStatus })
    ```
- **4.** `[If]` `qPattern`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((ml) => ml.movie.some((m) => or(m.titlePrimary.ilike(qPattern), m.titleSecondary.ilike(qPattern))))
    ```
- **5.** `[If]` `mediaStatuses.length > 0`
  - **5.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((ml) => ml.movie.some((m) => m.status.in(mediaStatuses as Parameters<typeof m.status.in>[0])))
    ```
- **6.** `[If]` `genres.length > 0`
  - **6.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((ml) => ml.movie.some((m) => m.genres.some((g) => g.genre.some((ge) => ge.name.in(genres)))))
    ```
- **7.** `[If]` `years.length > 0`
  - **7.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((ml) => ml.movie.some((m) => m.releaseDateYear.in(years)))
    ```
- **8.** `[Sequence]` Define `itemsQ`
  ```typescript
  let itemsQ = q
  ```
- **9.** `[If]` `query?.sortBy === 'title'`
  - **9.1.** `[Sequence]` Assign `itemsQ`
    ```typescript
    itemsQ = itemsQ.orderBy((ml) => (order === "asc" ? ml.movie.titlePrimary.asc() : ml.movie.titlePrimary.desc()))
    ```
- **10.** `[Else]` Otherwise
  - **10.1.** `[If]` `query?.sortBy === 'score'`
    - **10.1.1.** `[Sequence]` Assign `itemsQ`
      ```typescript
      itemsQ = itemsQ.orderBy((ml) => (order === "asc" ? ml.score.asc() : ml.score.desc()))
      ```
  - **10.2.** `[Else]` Otherwise
    - **10.2.1.** `[If]` `query?.sortBy === 'createdAt'`
      - **10.2.1.1.** `[Sequence]` Assign `itemsQ`
        ```typescript
        itemsQ = itemsQ.orderBy((ml) => (order === "asc" ? ml.createdAt.asc() : ml.createdAt.desc()))
        ```
    - **10.2.2.** `[Else]` Otherwise
      - **10.2.2.1.** `[Sequence]` Assign `itemsQ`
        ```typescript
        itemsQ = itemsQ.orderBy((ml) => (order === "asc" ? ml.updatedAt.asc() : ml.updatedAt.desc()))
        ```
- **11.** `[Sequence]` Calls `Promise.all` and stores result as `[total, entries]`
- **12.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<entries.map((e) => { const { movie, ...entryData } = e const formattedMedia = movie ? { ...movie, genres: (movie.genres || []).filter((g) => Boolean(g.genre)).map((g) => ({ id: g.genre!.id, name: g.genre!.name })), } ...)>",
    "pagination": "<buildListPagination(page, limit, total)>"
  }
  ```

#### `getMovieEntry(userId, movieId)` (L1733)

- **1.** `[Sequence]` Database `first` on `MovieList` and stores it as `entry`
- **2.** `[If]` `!entry`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "inList": false,
      "entry": null
    }
    ```
- **3.** `[Sequence]` Define `{ movie, ...entryData }`, `formattedMedia`
  ```typescript
  const { movie, ...entryData } = entry
  const formattedMedia = movie ? { ...movie, genres: (movie.genres || []).filter((g) => Boolean(g.genre)).map((g) => ({ id: g.genre!.id, name: g.genre!.name })), } : null
  ```
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "inList": true,
    "entry": "<formatEntry(entryData)>",
    "media": "<formattedMedia>"
  }
  ```

#### `upsertMovieEntry(userId, movieId, body)` (L1763)

- **1.** `[Sequence]` Database `first` on `Movie` and stores it as `movie`
- **2.** `[If]` `!movie`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Movie with ID ${movieId} does not exist`
- **3.** `[Sequence]` Calls `assertNotCompletingReleasing`
- **4.** `[Sequence]` Database `first` on `MovieList` and stores it as `existing`
- **5.** `[Sequence]` Calls `parseEntryDates` and stores result as `{ startedAt, completedAt }`
- **6.** `[Sequence]` Define `updateData`
  ```typescript
  const updateData = { ...(body.status ? { status: body.status } : {}), ...(body.priority ? { priority: body.priority } : {}), ...(body.score !== undefined ? { score: body.score } : {}), ...(body.notes !== undefined ? { notes: body.notes } : {}), ...(body.rewatched !== undefined ? { rewatched: Number(body.rewatched) } : {}), ...(body.private !== undefined ? { private: Boolean(body.private) } : {}), ...
  ```
- **7.** `[Sequence]` Database `update` on `MovieList` and stores it as `entry`
- **8.** `[If]` `!entry`
  - **8.1.** `[Error]` Throws `Error` — 'Failed to update movie list entry'
- **9.** `[Sequence]` Calls `finalizeListMutation`
- **10.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Movie list entry updated successfully",
    "entry": "<formatEntry(entry)>"
  }
  ```

#### `deleteMovieEntry(userId, movieId)` (L1839)

- **1.** `[Sequence]` Database `first` on `MovieList` and stores it as `existing`
- **2.** `[If]` `!existing`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Movie with ID ${movieId} is not in user list`
- **3.** `[Sequence]` Database `first` on `Movie` and stores it as `movie`
- **4.** `[Sequence]` Database `delete` on `MovieList`
- **5.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **6.** `[If]` `movie`
  - **6.1.** `[Sequence]` Calls `emitListActivity`
- **7.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Movie removed from list successfully"
  }
  ```

#### `incrementMovie(userId, movieId, body)` (L1872)

- **1.** `[Sequence]` Database `first` on `Movie` and stores it as `movie`
- **2.** `[If]` `!movie`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Movie with ID ${movieId} does not exist`
- **3.** `[Sequence]` Calls `assertNotCompletingReleasing`
- **4.** `[Sequence]` Database `first` on `MovieList` and stores it as `existing`
- **5.** `[Sequence]` Calls `Math.max` and stores result as `count`
- **6.** `[Sequence]` Define `newRewatched`
  ```typescript
  const newRewatched = existing?.rewatched ?? 0 + count
  ```
- **7.** `[Sequence]` Database `update` on `MovieList` and stores it as `entry`
- **8.** `[If]` `!entry`
  - **8.1.** `[Error]` Throws `Error` — 'Failed to increment movie list entry'
- **9.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **10.** `[Sequence]` Calls `emitListActivity`
- **11.** `[Sequence]` Calls `enqueueListConnectionSync`
- **12.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "<`Rewatch count incremented to ${entry.rewatched}`>",
    "entry": "<formatEntry(entry)>"
  }
  ```

#### `getMovieStats(userId, query, isOwner = true)` (L1943)

- **1.** `[Sequence]` Database `query` on `MovieList` and stores it as `q`
- **2.** `[If]` `!isOwner`
  - **2.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ private: false })
    ```
- **3.** `[Sequence]` Calls `q.select('status', 'score', 'rewatched').all` and stores result as `items`
- **4.** `[Sequence]` Calls `mediaStatsService.getMovieStats` and stores result as `data`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "data": "<data>",
    "stats": "<computeStats(items, 'rewatched')>"
  }
  ```

#### `getMovieFilters(userId)` (L1961)

- **1.** `[Sequence]` Database `all` on `MovieList` and stores it as `rawItems`
- **2.** `[Sequence]` Define `items`
  ```typescript
  const items = rawItems.map((item) => ({ status: item.status, priority: item.priority, private: item.private, notes: item.notes, connections: item.connections, movie: item.movie ...)
  ```
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "...computeFilters(items, 'movie', 'releaseDateYear')": "..."
  }
  ```

#### `getTvList(userId, query)` (L1989)

- **1.** `[Sequence]` Calls `parseListQueryContext` and stores result as `{ page, limit, skip, order, qPattern, mediaStatuses, genres, years }`
- **2.** `[Sequence]` Database `query` on `TvList` and stores it as `q`
- **3.** `[If]` `query?.status`
  - **3.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ status: query.status.trim().toUpperCase() as ListStatus })
    ```
- **4.** `[If]` `qPattern`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((tl) => tl.tv.some((t) => or(t.titlePrimary.ilike(qPattern), t.titleSecondary.ilike(qPattern))))
    ```
- **5.** `[If]` `mediaStatuses.length > 0`
  - **5.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((tl) => tl.tv.some((t) => t.status.in(mediaStatuses as Parameters<typeof t.status.in>[0])))
    ```
- **6.** `[If]` `genres.length > 0`
  - **6.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((tl) => tl.tv.some((t) => t.genres.some((g) => g.genre.some((ge) => ge.name.in(genres)))))
    ```
- **7.** `[If]` `years.length > 0`
  - **7.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((tl) => tl.tv.some((t) => t.firstAiredYear.in(years)))
    ```
- **8.** `[Sequence]` Define `itemsQ`
  ```typescript
  let itemsQ = q
  ```
- **9.** `[If]` `query?.sortBy === 'title'`
  - **9.1.** `[Sequence]` Assign `itemsQ`
    ```typescript
    itemsQ = itemsQ.orderBy((tl) => (order === "asc" ? tl.tv.titlePrimary.asc() : tl.tv.titlePrimary.desc()))
    ```
- **10.** `[Else]` Otherwise
  - **10.1.** `[If]` `query?.sortBy === 'score'`
    - **10.1.1.** `[Sequence]` Assign `itemsQ`
      ```typescript
      itemsQ = itemsQ.orderBy((tl) => (order === "asc" ? tl.score.asc() : tl.score.desc()))
      ```
  - **10.2.** `[Else]` Otherwise
    - **10.2.1.** `[If]` `query?.sortBy === 'progress'`
      - **10.2.1.1.** `[Sequence]` Assign `itemsQ`
        ```typescript
        itemsQ = itemsQ.orderBy((tl) => (order === "asc" ? tl.progress.asc() : tl.progress.desc()))
        ```
    - **10.2.2.** `[Else]` Otherwise
      - **10.2.2.1.** `[If]` `query?.sortBy === 'createdAt'`
        - **10.2.2.1.1.** `[Sequence]` Assign `itemsQ`
          ```typescript
          itemsQ = itemsQ.orderBy((tl) => (order === "asc" ? tl.createdAt.asc() : tl.createdAt.desc()))
          ```
      - **10.2.2.2.** `[Else]` Otherwise
        - **10.2.2.2.1.** `[Sequence]` Assign `itemsQ`
          ```typescript
          itemsQ = itemsQ.orderBy((tl) => (order === "asc" ? tl.updatedAt.asc() : tl.updatedAt.desc()))
          ```
- **11.** `[Sequence]` Calls `Promise.all` and stores result as `[total, entries]`
- **12.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<formatListItemsWithGenres(entries, 'tv')>",
    "pagination": "<buildListPagination(page, limit, total)>"
  }
  ```

#### `getTvEntry(userId, tvId)` (L2043)

- **1.** `[Sequence]` Database `first` on `TvList` and stores it as `entry`
- **2.** `[If]` `!entry`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "inList": false,
      "entry": null
    }
    ```
- **3.** `[Sequence]` Define `{ tv, ...entryData }`, `formattedMedia`
  ```typescript
  const { tv, ...entryData } = entry
  const formattedMedia = tv ? { ...tv, genres: (tv.genres || []).filter((g) => Boolean(g.genre)).map((g) => ({ id: g.genre!.id, name: g.genre!.name })), } : null
  ```
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "inList": true,
    "entry": "<formatEntry(entryData)>",
    "media": "<formattedMedia>"
  }
  ```

#### `loadTvEntryContext(userId, tvId, requestedStatus)` (L2076)

- **1.** `[Sequence]` Database `first` on `Tv` and stores it as `tv`
- **2.** `[If]` `!tv`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `TV series with ID ${tvId} does not exist`
- **3.** `[Sequence]` Calls `assertNotCompletingReleasing`
- **4.** `[Sequence]` Database `first` on `TvList` and stores it as `existing`
- **5.** `[Return]` 
  ```json
  {
    "tv": "<tv>",
    "existing": "<existing>"
  }
  ```

#### `upsertTvEntry(userId, tvId, body)` (L2092)

- **1.** `[Sequence]` Calls `this.loadTvEntryContext` and stores result as `{ tv, existing }`
- **2.** `[Sequence]` Define `progress`
  ```typescript
  let progress = body.progress !== undefined ? Number(body.progress) : undefined
  ```
- **3.** `[If]` `progress !== undefined && tv.episodeCount && tv.episodeCount > 0`
  - **3.1.** `[Sequence]` Assign `progress`
    ```typescript
    progress = Math.min(progress, tv.episodeCount)
    ```
- **4.** `[Sequence]` Calls `parseEntryDates` and stores result as `{ startedAt, completedAt }`
- **5.** `[Sequence]` Define `updateData`
  ```typescript
  const updateData = { ...(body.status ? { status: body.status } : {}), ...(body.priority ? { priority: body.priority } : {}), ...(progress !== undefined ? { progress } : {}), ...(body.score !== undefined ? { score: body.score } : {}), ...(body.notes !== undefined ? { notes: body.notes } : {}), ...(body.rewatched !== undefined ? { rewatched: Number(body.rewatched) } : {}), ...
  ```
- **6.** `[Sequence]` Database `update` on `TvList` and stores it as `entry`
- **7.** `[If]` `!entry`
  - **7.1.** `[Error]` Throws `Error` — 'Failed to update TV list entry'
- **8.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **9.** `[Sequence]` Calls `emitListActivity`
- **10.** `[Sequence]` Calls `enqueueListConnectionSync`
- **11.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "TV list entry updated successfully",
    "entry": "<formatEntry(entry)>"
  }
  ```

#### `deleteTvEntry(userId, tvId)` (L2172)

- **1.** `[Sequence]` Database `first` on `TvList` and stores it as `existing`
- **2.** `[If]` `!existing`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `TV show with ID ${tvId} is not in user list`
- **3.** `[Sequence]` Database `first` on `Tv` and stores it as `tv`
- **4.** `[Sequence]` Database `delete` on `TvList`
- **5.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **6.** `[If]` `tv`
  - **6.1.** `[Sequence]` Calls `emitListActivity`
- **7.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "TV show removed from list successfully"
  }
  ```

#### `incrementTv(userId, tvId, body)` (L2205)

- **1.** `[Sequence]` Database `first` on `Tv` and stores it as `tv`
- **2.** `[If]` `!tv`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `TV series with ID ${tvId} does not exist`
- **3.** `[Sequence]` Calls `assertNotCompletingReleasing`
- **4.** `[Sequence]` Database `first` on `TvList` and stores it as `existing`
- **5.** `[Sequence]` Calls `Math.max` and stores result as `count`
- **6.** `[Sequence]` Calls `advanceProgressState` and stores result as `{ progress: newProgress, status: newStatus, completedAt }`
- **7.** `[Sequence]` Database `update` on `TvList` and stores it as `entry`
- **8.** `[If]` `!entry`
  - **8.1.** `[Error]` Throws `Error` — 'Failed to increment TV list entry'
- **9.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **10.** `[Sequence]` Calls `emitListActivity`
- **11.** `[Sequence]` Calls `enqueueListConnectionSync`
- **12.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "<`Episode progress incremented to ${entry.progress}`>",
    "entry": "<formatEntry(entry)>"
  }
  ```

#### `getTvStats(userId, query, isOwner = true)` (L2285)

- **1.** `[Sequence]` Database `query` on `TvList` and stores it as `q`
- **2.** `[If]` `!isOwner`
  - **2.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ private: false })
    ```
- **3.** `[Sequence]` Calls `q.select('status', 'progress', 'score', ...).all` and stores result as `items`
- **4.** `[Sequence]` Calls `mediaStatsService.getTvStats` and stores result as `data`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "data": "<data>",
    "stats": "<computeStats(items, 'progress')>"
  }
  ```

#### `getTvFilters(userId)` (L2303)

- **1.** `[Sequence]` Database `all` on `TvList` and stores it as `rawItems`
- **2.** `[Sequence]` Define `items`
  ```typescript
  const items = rawItems.map((item) => ({ status: item.status, priority: item.priority, private: item.private, notes: item.notes, connections: item.connections, tv: item.tv ...)
  ```
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "...computeFilters(items, 'tv', 'firstAiredYear')": "..."
  }
  ```

#### `getGameList(userId, query)` (L2331)

- **1.** `[Sequence]` Calls `parseListQueryContext` and stores result as `{ page, limit, skip, order, qPattern, mediaStatuses, genres, years }`
- **2.** `[Sequence]` Database `query` on `GameList` and stores it as `q`
- **3.** `[If]` `query?.status`
  - **3.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ status: query.status.trim().toUpperCase() as ListStatus })
    ```
- **4.** `[If]` `qPattern`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((gl) => gl.game.some((g) => or(g.titlePrimary.ilike(qPattern), g.titleSecondary.ilike(qPattern), g.titleNative.ilike(qPattern))))
    ```
- **5.** `[If]` `mediaStatuses.length > 0`
  - **5.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((gl) => gl.game.some((g) => g.status.in(mediaStatuses as Parameters<typeof g.status.in>[0])))
    ```
- **6.** `[If]` `genres.length > 0`
  - **6.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((gl) => gl.game.some((g) => g.genres.some((ge) => ge.genre.some((gn) => gn.name.in(genres)))))
    ```
- **7.** `[If]` `years.length > 0`
  - **7.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((gl) => gl.game.some((g) => g.releaseDateYear.in(years)))
    ```
- **8.** `[Sequence]` Define `itemsQ`
  ```typescript
  let itemsQ = q
  ```
- **9.** `[If]` `query?.sortBy === 'title'`
  - **9.1.** `[Sequence]` Assign `itemsQ`
    ```typescript
    itemsQ = itemsQ.orderBy((gl) => (order === "asc" ? gl.game.titlePrimary.asc() : gl.game.titlePrimary.desc()))
    ```
- **10.** `[Else]` Otherwise
  - **10.1.** `[If]` `query?.sortBy === 'score'`
    - **10.1.1.** `[Sequence]` Assign `itemsQ`
      ```typescript
      itemsQ = itemsQ.orderBy((gl) => (order === "asc" ? gl.score.asc() : gl.score.desc()))
      ```
  - **10.2.** `[Else]` Otherwise
    - **10.2.1.** `[If]` `query?.sortBy === 'progress'`
      - **10.2.1.1.** `[Sequence]` Assign `itemsQ`
        ```typescript
        itemsQ = itemsQ.orderBy((gl) => (order === "asc" ? gl.progress.asc() : gl.progress.desc()))
        ```
    - **10.2.2.** `[Else]` Otherwise
      - **10.2.2.1.** `[If]` `query?.sortBy === 'createdAt'`
        - **10.2.2.1.1.** `[Sequence]` Assign `itemsQ`
          ```typescript
          itemsQ = itemsQ.orderBy((gl) => (order === "asc" ? gl.createdAt.asc() : gl.createdAt.desc()))
          ```
      - **10.2.2.2.** `[Else]` Otherwise
        - **10.2.2.2.1.** `[Sequence]` Assign `itemsQ`
          ```typescript
          itemsQ = itemsQ.orderBy((gl) => (order === "asc" ? gl.updatedAt.asc() : gl.updatedAt.desc()))
          ```
- **11.** `[Sequence]` Calls `Promise.all` and stores result as `[total, entries]`
- **12.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<formatListItemsWithGenres(entries, 'game')>",
    "pagination": "<buildListPagination(page, limit, total)>"
  }
  ```

#### `getGameEntry(userId, gameId)` (L2384)

- **1.** `[Sequence]` Database `first` on `GameList` and stores it as `entry`
- **2.** `[If]` `!entry`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "inList": false,
      "entry": null
    }
    ```
- **3.** `[Sequence]` Define `{ game, ...entryData }`, `formattedMedia`
  ```typescript
  const { game, ...entryData } = entry
  const formattedMedia = game ? { ...game, genres: (game.genres || []).filter((g) => Boolean(g.genre)).map((g) => ({ id: g.genre!.id, name: g.genre!.name })), } : null
  ```
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "inList": true,
    "entry": "<formatEntry(entryData)>",
    "media": "<formattedMedia>"
  }
  ```

#### `upsertGameEntry(userId, gameId, body)` (L2416)

- **1.** `[Sequence]` Database `first` on `Game` and stores it as `game`
- **2.** `[If]` `!game`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Game with ID ${gameId} does not exist`
- **3.** `[Sequence]` Calls `assertNotCompletingReleasing`
- **4.** `[Sequence]` Database `first` on `GameList` and stores it as `existing`
- **5.** `[Sequence]` Define `progress`
  ```typescript
  const progress = body.progress !== undefined ? Number(body.progress) : undefined
  ```
- **6.** `[Sequence]` Calls `parseEntryDates` and stores result as `{ startedAt, completedAt }`
- **7.** `[Sequence]` Define `updateData`
  ```typescript
  const updateData = { ...(body.status ? { status: body.status } : {}), ...(body.priority ? { priority: body.priority } : {}), ...(progress !== undefined ? { progress } : {}), ...(body.score !== undefined ? { score: body.score } : {}), ...(body.notes !== undefined ? { notes: body.notes } : {}), ...(body.replayed !== undefined ? { replayed: Number(body.replayed) } : {}), ...
  ```
- **8.** `[Sequence]` Database `update` on `GameList` and stores it as `entry`
- **9.** `[If]` `!entry`
  - **9.1.** `[Error]` Throws `Error` — 'Failed to update game list entry'
- **10.** `[Sequence]` Calls `finalizeListMutation`
- **11.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Game list entry updated successfully",
    "entry": "<formatEntry(entry)>"
  }
  ```

#### `deleteGameEntry(userId, gameId)` (L2495)

- **1.** `[Sequence]` Database `first` on `GameList` and stores it as `existing`
- **2.** `[If]` `!existing`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Game with ID ${gameId} is not in user list`
- **3.** `[Sequence]` Database `first` on `Game` and stores it as `game`
- **4.** `[Sequence]` Database `delete` on `GameList`
- **5.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **6.** `[If]` `game`
  - **6.1.** `[Sequence]` Calls `emitListActivity`
- **7.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Game removed from list successfully"
  }
  ```

#### `incrementGame(userId, gameId, body)` (L2528)

- **1.** `[Sequence]` Database `first` on `Game` and stores it as `game`
- **2.** `[If]` `!game`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Game with ID ${gameId} does not exist`
- **3.** `[Sequence]` Database `first` on `GameList` and stores it as `existing`
- **4.** `[Sequence]` Calls `Math.max` and stores result as `count`
- **5.** `[Sequence]` Define `currentProgress`, `newProgress`, `newStatus`
  ```typescript
  const currentProgress = existing?.progress ?? 0
  const newProgress = currentProgress + count
  let newStatus = body?.status ?? existing?.status ?? 'IN_PROGRESS'
  ```
- **6.** `[If]` `newStatus !== 'IN_PROGRESS'`
  - **6.1.** `[Sequence]` Assign `newStatus`
    ```typescript
    newStatus = "IN_PROGRESS"
    ```
- **7.** `[Sequence]` Database `update` on `GameList` and stores it as `entry`
- **8.** `[If]` `!entry`
  - **8.1.** `[Error]` Throws `Error` — 'Failed to increment game list entry'
- **9.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **10.** `[Sequence]` Calls `emitListActivity`
- **11.** `[Sequence]` Calls `enqueueListConnectionSync`
- **12.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "<`Playtime progress incremented to ${entry.progress} hours`>",
    "entry": "<formatEntry(entry)>"
  }
  ```

#### `getGameStats(userId, query, isOwner = true)` (L2611)

- **1.** `[Sequence]` Database `query` on `GameList` and stores it as `q`
- **2.** `[If]` `!isOwner`
  - **2.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ private: false })
    ```
- **3.** `[Sequence]` Calls `q.select('status', 'progress', 'score', ...).all` and stores result as `items`
- **4.** `[Sequence]` Calls `mediaStatsService.getGameStats` and stores result as `data`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "data": "<data>",
    "stats": "<computeStats(items, 'progress')>"
  }
  ```

#### `getGameFilters(userId)` (L2629)

- **1.** `[Sequence]` Database `all` on `GameList` and stores it as `rawItems`
- **2.** `[Sequence]` Define `items`
  ```typescript
  const items = rawItems.map((item) => ({ status: item.status, priority: item.priority, private: item.private, notes: item.notes, connections: item.connections, game: item.game ...)
  ```
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "...computeFilters(items, 'game', 'releaseDateYear')": "..."
  }
  ```

#### `buildBookListQueries(userId, query, ctx)` (L2657)

- **1.** `[Sequence]` Define `{ order, qPattern, formats, mediaStatuses, genres, years }`
  ```typescript
  const { order, qPattern, formats, mediaStatuses, genres, years } = ctx
  ```
- **2.** `[Sequence]` Database `query` on `BookList` and stores it as `q`
- **3.** `[If]` `query?.status`
  - **3.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ status: query.status.trim().toUpperCase() as ListStatus })
    ```
- **4.** `[If]` `qPattern`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((bl) => bl.book.some((b) => or(b.titlePrimary.ilike(qPattern), b.titleSecondary.ilike(qPattern))))
    ```
- **5.** `[If]` `formats.length > 0`
  - **5.1.** `[Sequence]` Define `bookFormats`
    ```typescript
    const bookFormats = query?.format || query?.mediaFormat || ''.split(',').map((f) => f.trim()).filter(Boolean)
    ```
  - **5.2.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((bl) => bl.book.some((b) => b.format.in(bookFormats as Parameters<typeof b.format.in>[0])))
    ```
- **6.** `[If]` `mediaStatuses.length > 0`
  - **6.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((bl) => bl.book.some((b) => b.status.in(mediaStatuses as Parameters<typeof b.status.in>[0])))
    ```
- **7.** `[If]` `genres.length > 0`
  - **7.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((bl) => bl.book.some((b) => b.genres.some((ge) => ge.genre.some((gn) => gn.name.in(genres)))))
    ```
- **8.** `[If]` `years.length > 0`
  - **8.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((bl) => bl.book.some((b) => b.releaseDateYear.in(years)))
    ```
- **9.** `[Sequence]` Define `itemsQ`
  ```typescript
  let itemsQ = q
  ```
- **10.** `[If]` `query?.sortBy === 'title'`
  - **10.1.** `[Sequence]` Assign `itemsQ`
    ```typescript
    itemsQ = itemsQ.orderBy((bl) => (order === "asc" ? bl.book.titlePrimary.asc() : bl.book.titlePrimary.desc()))
    ```
- **11.** `[Else]` Otherwise
  - **11.1.** `[If]` `query?.sortBy === 'score'`
    - **11.1.1.** `[Sequence]` Assign `itemsQ`
      ```typescript
      itemsQ = itemsQ.orderBy((bl) => (order === "asc" ? bl.score.asc() : bl.score.desc()))
      ```
  - **11.2.** `[Else]` Otherwise
    - **11.2.1.** `[If]` `query?.sortBy === 'progress'`
      - **11.2.1.1.** `[Sequence]` Assign `itemsQ`
        ```typescript
        itemsQ = itemsQ.orderBy((bl) => (order === "asc" ? bl.progressChapters.asc() : bl.progressChapters.desc()))
        ```
    - **11.2.2.** `[Else]` Otherwise
      - **11.2.2.1.** `[If]` `query?.sortBy === 'createdAt'`
        - **11.2.2.1.1.** `[Sequence]` Assign `itemsQ`
          ```typescript
          itemsQ = itemsQ.orderBy((bl) => (order === "asc" ? bl.createdAt.asc() : bl.createdAt.desc()))
          ```
      - **11.2.2.2.** `[Else]` Otherwise
        - **11.2.2.2.1.** `[Sequence]` Assign `itemsQ`
          ```typescript
          itemsQ = itemsQ.orderBy((bl) => (order === "asc" ? bl.updatedAt.asc() : bl.updatedAt.desc()))
          ```
- **12.** `[Return]` 
  ```json
  {
    "q": "<q>",
    "itemsQ": "<itemsQ>"
  }
  ```

#### `getBookList(userId, query)` (L2710)

- **1.** `[Sequence]` Calls `parseListQueryContext` and stores result as `{ page, limit, skip, order, qPattern, formats, mediaStatuses, genres, years }`
- **2.** `[Sequence]` Calls `this.buildBookListQueries` and stores result as `{ q, itemsQ }`
- **3.** `[Sequence]` Calls `Promise.all` and stores result as `[total, entries]`
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<formatListItemsWithGenres(entries, 'book')>",
    "pagination": "<buildListPagination(page, limit, total)>"
  }
  ```

#### `getBookEntry(userId, bookId)` (L2741)

- **1.** `[Sequence]` Database `first` on `BookList` and stores it as `entry`
- **2.** `[If]` `!entry`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "inList": false,
      "entry": null
    }
    ```
- **3.** `[Sequence]` Define `{ book, ...entryData }`, `formattedMedia`
  ```typescript
  const { book, ...entryData } = entry
  const formattedMedia = book ? { ...book, genres: (book.genres || []).filter((g) => Boolean(g.genre)).map((g) => ({ id: g.genre!.id, name: g.genre!.name })), } : null
  ```
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "inList": true,
    "entry": "<formatEntry(entryData)>",
    "media": "<formattedMedia>"
  }
  ```

#### `clampBookProgress(body, book)` (L2773)

- **1.** `[Sequence]` Define `progressPages`
  ```typescript
  let progressPages = body.progressPages !== undefined ? Number(body.progressPages) : undefined
  ```
- **2.** `[If]` `progressPages !== undefined && book.pageCount && book.pageCount > 0`
  - **2.1.** `[Sequence]` Assign `progressPages`
    ```typescript
    progressPages = Math.min(progressPages, book.pageCount)
    ```
- **3.** `[Sequence]` Define `progressChapters`, `progressVolumes`
  ```typescript
  const progressChapters = body.progressChapters !== undefined ? Number(body.progressChapters) : undefined
  const progressVolumes = body.progressVolumes !== undefined ? Number(body.progressVolumes) : undefined
  ```
- **4.** `[Return]` 
  ```json
  {
    "progressPages": "<progressPages>",
    "progressChapters": "<progressChapters>",
    "progressVolumes": "<progressVolumes>"
  }
  ```

#### `loadBookEntryContext(userId, bookId, requestedStatus)` (L2796)

- **1.** `[Sequence]` Database `first` on `Book` and stores it as `book`
- **2.** `[If]` `!book`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Book with ID ${bookId} does not exist`
- **3.** `[Sequence]` Calls `assertNotCompletingReleasing`
- **4.** `[Sequence]` Database `first` on `BookList` and stores it as `existing`
- **5.** `[Return]` 
  ```json
  {
    "book": "<book>",
    "existing": "<existing>"
  }
  ```

#### `upsertBookEntry(userId, bookId, body)` (L2812)

- **1.** `[Sequence]` Calls `this.loadBookEntryContext` and stores result as `{ book, existing }`
- **2.** `[Sequence]` Calls `this.clampBookProgress` and stores result as `{ progressPages, progressChapters, progressVolumes }`
- **3.** `[Sequence]` Calls `parseEntryDates` and stores result as `{ startedAt, completedAt }`
- **4.** `[Sequence]` Define `updateData`
  ```typescript
  const updateData = { ...(body.status ? { status: body.status } : {}), ...(body.priority ? { priority: body.priority } : {}), ...(progressPages !== undefined ? { progressPages } : {}), ...(progressChapters !== undefined ? { progressChapters } : {}), ...(progressVolumes !== undefined ? { progressVolumes } : {}), ...(body.score !== undefined ? { score: body.score } : {}), ...
  ```
- **5.** `[Sequence]` Database `update` on `BookList` and stores it as `entry`
- **6.** `[If]` `!entry`
  - **6.1.** `[Error]` Throws `Error` — 'Failed to update book list entry'
- **7.** `[Sequence]` Calls `finalizeListMutation`
- **8.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Book list entry updated successfully",
    "entry": "<formatEntry(entry)>"
  }
  ```

#### `deleteBookEntry(userId, bookId)` (L2884)

- **1.** `[Sequence]` Database `first` on `BookList` and stores it as `existing`
- **2.** `[If]` `!existing`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Book with ID ${bookId} is not in user list`
- **3.** `[Sequence]` Database `first` on `Book` and stores it as `book`
- **4.** `[Sequence]` Database `delete` on `BookList`
- **5.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **6.** `[Sequence]` Calls `emitListActivity`
- **7.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Book removed from list successfully"
  }
  ```

#### `loadIncrementBookContext(userId, bookId, requestedStatus)` (L2914)

- **1.** `[Sequence]` Database `first` on `Book` and stores it as `book`
- **2.** `[If]` `!book`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Book with ID ${bookId} does not exist`
- **3.** `[Sequence]` Calls `assertNotCompletingReleasing`
- **4.** `[Sequence]` Database `first` on `BookList` and stores it as `existing`
- **5.** `[Return]` 
  ```json
  {
    "book": "<book>",
    "existing": "<existing>"
  }
  ```

#### `resolveIncrementedBookProgress(p)` (L2926)

- **1.** `[Sequence]` Define `{ type, count, book, existing }`, `progressPages`, `progressChapters`, `progressVolumes`, `newStatus`, `completedAt`
  ```typescript
  const { type, count, book, existing } = p
  let progressPages = existing?.progressPages ?? 0
  let progressChapters = existing?.progressChapters ?? 0
  let progressVolumes = existing?.progressVolumes ?? 0
  let newStatus: ListStatus
  let completedAt: Date | null
  ```
- **2.** `[If]` `type === 'chapter'`
  - **2.1.** `[Sequence]` Calls `advanceProgressState` and stores result as `next`
  - **2.2.** `[Sequence]` Assign `progressChapters`
    ```typescript
    progressChapters = next.progress
    ```
  - **2.3.** `[Sequence]` Assign `newStatus`
    ```typescript
    newStatus = next.status
    ```
  - **2.4.** `[Sequence]` Assign `completedAt`
    ```typescript
    completedAt = next.completedAt
    ```
- **3.** `[Else]` Otherwise
  - **3.1.** `[If]` `type === 'volume'`
    - **3.1.1.** `[Sequence]` Calls `advanceProgressState` and stores result as `next`
    - **3.1.2.** `[Sequence]` Assign `progressVolumes`
      ```typescript
      progressVolumes = next.progress
      ```
    - **3.1.3.** `[Sequence]` Assign `newStatus`
      ```typescript
      newStatus = next.status
      ```
    - **3.1.4.** `[Sequence]` Assign `completedAt`
      ```typescript
      completedAt = next.completedAt
      ```
  - **3.2.** `[Else]` Otherwise
    - **3.2.1.** `[Sequence]` Calls `advanceProgressState` and stores result as `next`
    - **3.2.2.** `[Sequence]` Assign `progressPages`
      ```typescript
      progressPages = next.progress
      ```
    - **3.2.3.** `[Sequence]` Assign `newStatus`
      ```typescript
      newStatus = next.status
      ```
    - **3.2.4.** `[Sequence]` Assign `completedAt`
      ```typescript
      completedAt = next.completedAt
      ```
- **4.** `[Return]` 
  ```json
  {
    "progressPages": "<progressPages>",
    "progressChapters": "<progressChapters>",
    "progressVolumes": "<progressVolumes>",
    "newStatus": "<newStatus>",
    "completedAt": "<completedAt>"
  }
  ```

#### `incrementBook(userId, bookId, body)` (L2964)

- **1.** `[Sequence]` Calls `this.loadIncrementBookContext` and stores result as `{ book, existing }`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `count`
- **3.** `[Sequence]` Define `type`
  ```typescript
  const type = body?.type ?? 'chapter'
  ```
- **4.** `[Sequence]` Calls `this.resolveIncrementedBookProgress` and stores result as `{ progressPages, progressChapters, progressVolumes, newStatus, completedAt }`
- **5.** `[Sequence]` Database `update` on `BookList` and stores it as `entry`
- **6.** `[If]` `!entry`
  - **6.1.** `[Error]` Throws `Error` — 'Failed to increment book list entry'
- **7.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **8.** `[Sequence]` Calls `emitListActivity`
- **9.** `[Sequence]` Calls `enqueueListConnectionSync`
- **10.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Book progress incremented",
    "entry": "<formatEntry(entry)>"
  }
  ```

#### `getBookStats(userId, query, isOwner = true)` (L3042)

- **1.** `[Sequence]` Database `query` on `BookList` and stores it as `q`
- **2.** `[If]` `!isOwner`
  - **2.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ private: false })
    ```
- **3.** `[Sequence]` Calls `q.select('status', 'progressPages', 'progressChapters', ...).all` and stores result as `items`
- **4.** `[Sequence]` Calls `mediaStatsService.getBookStats` and stores result as `data`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "data": "<data>",
    "stats": "<computeStats(items, 'progressChapters')>"
  }
  ```

#### `getBookFilters(userId)` (L3060)

- **1.** `[Sequence]` Database `all` on `BookList` and stores it as `rawItems`
- **2.** `[Sequence]` Define `items`
  ```typescript
  const items = rawItems.map((item) => ({ status: item.status, priority: item.priority, private: item.private, notes: item.notes, connections: item.connections, book: item.book ...)
  ```
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "...computeFilters(items, 'book', 'releaseDateYear')": "..."
  }
  ```

#### `buildMusicListQueries(userId, query, ctx)` (L3088)

- **1.** `[Sequence]` Define `{ order, qPattern, formats, mediaStatuses, genres, years }`
  ```typescript
  const { order, qPattern, formats, mediaStatuses, genres, years } = ctx
  ```
- **2.** `[Sequence]` Database `query` on `MusicList` and stores it as `q`
- **3.** `[If]` `query?.status`
  - **3.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ status: query.status.trim().toUpperCase() as ListStatus })
    ```
- **4.** `[If]` `qPattern`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((ml) => ml.music.some((m) => or(m.titlePrimary.ilike(qPattern), m.titleSecondary.ilike(qPattern), m.artistName.ilike(qPattern))))
    ```
- **5.** `[If]` `formats.length > 0`
  - **5.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((ml) => ml.music.some((m) => m.type.in(formats as Parameters<typeof m.type.in>[0])))
    ```
- **6.** `[If]` `mediaStatuses.length > 0`
  - **6.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((ml) => ml.music.some((m) => m.status.in(mediaStatuses as Parameters<typeof m.status.in>[0])))
    ```
- **7.** `[If]` `genres.length > 0`
  - **7.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((ml) => ml.music.some((m) => m.genres.some((ge) => ge.genre.some((gn) => gn.name.in(genres)))))
    ```
- **8.** `[If]` `years.length > 0`
  - **8.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((ml) => ml.music.some((m) => m.releaseDateYear.in(years)))
    ```
- **9.** `[Sequence]` Define `itemsQ`
  ```typescript
  let itemsQ = q
  ```
- **10.** `[If]` `query?.sortBy === 'title'`
  - **10.1.** `[Sequence]` Assign `itemsQ`
    ```typescript
    itemsQ = itemsQ.orderBy((ml) => (order === "asc" ? ml.music.titlePrimary.asc() : ml.music.titlePrimary.desc()))
    ```
- **11.** `[Else]` Otherwise
  - **11.1.** `[If]` `query?.sortBy === 'score'`
    - **11.1.1.** `[Sequence]` Assign `itemsQ`
      ```typescript
      itemsQ = itemsQ.orderBy((ml) => (order === "asc" ? ml.score.asc() : ml.score.desc()))
      ```
  - **11.2.** `[Else]` Otherwise
    - **11.2.1.** `[If]` `query?.sortBy === 'progress' || query?.sortBy === 'playCount'`
      - **11.2.1.1.** `[Sequence]` Assign `itemsQ`
        ```typescript
        itemsQ = itemsQ.orderBy((ml) => (order === "asc" ? ml.playCount.asc() : ml.playCount.desc()))
        ```
    - **11.2.2.** `[Else]` Otherwise
      - **11.2.2.1.** `[If]` `query?.sortBy === 'createdAt'`
        - **11.2.2.1.1.** `[Sequence]` Assign `itemsQ`
          ```typescript
          itemsQ = itemsQ.orderBy((ml) => (order === "asc" ? ml.createdAt.asc() : ml.createdAt.desc()))
          ```
      - **11.2.2.2.** `[Else]` Otherwise
        - **11.2.2.2.1.** `[Sequence]` Assign `itemsQ`
          ```typescript
          itemsQ = itemsQ.orderBy((ml) => (order === "asc" ? ml.updatedAt.asc() : ml.updatedAt.desc()))
          ```
- **12.** `[Return]` 
  ```json
  {
    "q": "<q>",
    "itemsQ": "<itemsQ>"
  }
  ```

#### `getMusicList(userId, query)` (L3137)

- **1.** `[Sequence]` Calls `parseListQueryContext` and stores result as `{ page, limit, skip, order, qPattern, formats, mediaStatuses, genres, years }`
- **2.** `[Sequence]` Calls `this.buildMusicListQueries` and stores result as `{ q, itemsQ }`
- **3.** `[Sequence]` Calls `Promise.all` and stores result as `[total, entries]`
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<formatListItemsWithGenres(entries, 'music')>",
    "pagination": "<buildListPagination(page, limit, total)>"
  }
  ```

#### `getMusicEntry(userId, musicId)` (L3168)

- **1.** `[Sequence]` Database `first` on `MusicList` and stores it as `entry`
- **2.** `[If]` `!entry`
  - **2.1.** `[Return]` 
    ```json
    {
      "success": true,
      "inList": false,
      "entry": null
    }
    ```
- **3.** `[Sequence]` Define `{ music, ...entryData }`, `formattedMedia`
  ```typescript
  const { music, ...entryData } = entry
  const formattedMedia = music ? { ...music, genres: (music.genres || []).filter((g) => Boolean(g.genre)).map((g) => ({ id: g.genre!.id, name: g.genre!.name })), } : null
  ```
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "inList": true,
    "entry": "<formatEntry(entryData)>",
    "media": "<formattedMedia>"
  }
  ```

#### `upsertMusicEntry(userId, musicId, body)` (L3200)

- **1.** `[Sequence]` Database `first` on `Music` and stores it as `music`
- **2.** `[If]` `!music`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Music with ID ${musicId} does not exist`
- **3.** `[Sequence]` Database `first` on `MusicList` and stores it as `existing`
- **4.** `[Sequence]` Calls `parseEntryDates` and stores result as `{ startedAt, completedAt }`
- **5.** `[Sequence]` Define `updateData`
  ```typescript
  const updateData = { ...(body.status ? { status: body.status } : {}), ...(body.priority ? { priority: body.priority } : {}), ...(body.score !== undefined ? { score: body.score } : {}), ...(body.playCount !== undefined ? { playCount: Number(body.playCount) } : {}), ...(body.notes !== undefined ? { notes: body.notes } : {}), ...(body.private !== undefined ? { private: Boolean(body.private) } : {}), ...
  ```
- **6.** `[Sequence]` Database `update` on `MusicList` and stores it as `entry`
- **7.** `[If]` `!entry`
  - **7.1.** `[Error]` Throws `Error` — 'Failed to update music list entry'
- **8.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **9.** `[Sequence]` Calls `emitListActivity`
- **10.** `[Sequence]` Calls `enqueueListConnectionSync`
- **11.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Music list entry updated successfully",
    "entry": "<formatEntry(entry)>"
  }
  ```

#### `deleteMusicEntry(userId, musicId)` (L3288)

- **1.** `[Sequence]` Database `first` on `MusicList` and stores it as `existing`
- **2.** `[If]` `!existing`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Music with ID ${musicId} is not in user list`
- **3.** `[Sequence]` Database `first` on `Music` and stores it as `music`
- **4.** `[Sequence]` Database `delete` on `MusicList`
- **5.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **6.** `[Sequence]` Calls `emitListActivity`
- **7.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Music removed from list successfully"
  }
  ```

#### `incrementMusic(userId, musicId, body)` (L3324)

- **1.** `[Sequence]` Database `first` on `Music` and stores it as `music`
- **2.** `[If]` `!music`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Music with ID ${musicId} does not exist`
- **3.** `[Sequence]` Database `first` on `MusicList` and stores it as `existing`
- **4.** `[Sequence]` Calls `Math.max` and stores result as `count`
- **5.** `[Sequence]` Define `newPlayCount`, `newStatus`
  ```typescript
  const newPlayCount = existing?.playCount ?? 0 + count
  let newStatus = existing?.status ?? 'IN_PROGRESS'
  ```
- **6.** `[If]` `newStatus !== 'IN_PROGRESS'`
  - **6.1.** `[Sequence]` Assign `newStatus`
    ```typescript
    newStatus = "IN_PROGRESS"
    ```
- **7.** `[Sequence]` Database `update` on `MusicList` and stores it as `entry`
- **8.** `[If]` `!entry`
  - **8.1.** `[Error]` Throws `Error` — 'Failed to increment music list entry'
- **9.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **10.** `[Sequence]` Calls `emitListActivity`
- **11.** `[Sequence]` Calls `enqueueListConnectionSync`
- **12.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "<`Listen count incremented to ${entry.playCount}`>",
    "entry": "<formatEntry(entry)>"
  }
  ```

#### `getMusicStats(userId, query, isOwner = true)` (L3405)

- **1.** `[Sequence]` Database `query` on `MusicList` and stores it as `q`
- **2.** `[If]` `!isOwner`
  - **2.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ private: false })
    ```
- **3.** `[Sequence]` Calls `q.select('status', 'playCount', 'score').all` and stores result as `items`
- **4.** `[Sequence]` Calls `mediaStatsService.getMusicStats` and stores result as `data`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "data": "<data>",
    "stats": "<computeStats(items, 'playCount')>"
  }
  ```

#### `getMusicFilters(userId)` (L3423)

- **1.** `[Sequence]` Database `all` on `MusicList` and stores it as `rawItems`
- **2.** `[Sequence]` Define `items`
  ```typescript
  const items = rawItems.map((item) => ({ status: item.status, priority: item.priority, private: item.private, notes: item.notes, connections: item.connections, music: item.music ...)
  ```
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "...computeFilters(items, 'music', 'releaseDateYear')": "..."
  }
  ```

#### `formatOtherListItems(entries)` (L3453)

- **1.** `[Sequence]` Define `items`
  ```typescript
  const items = entries.map((e) => { const incKey = e.other?.incrementFieldKey const prog = incKey && (e.progressValues as Record<string, number> | null | undefined)?.[incKey] !== undefined ? Number((e.progressValues as Record<string, number> | null | undefined)?.[incKey]) : 0 return { entry: { ...e, progress: prog, ...)
  ```
- **2.** `[Return]`  — `items`

#### `buildOtherListQueries(userId, query, ctx)` (L3475)

- **1.** `[Sequence]` Define `{ qPattern, formats, years }`
  ```typescript
  const { qPattern, formats, years } = ctx
  ```
- **2.** `[Sequence]` Database `query` on `OtherList` and stores it as `q`
- **3.** `[If]` `query?.status && query.status !== 'ALL'`
  - **3.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ status: query.status as ListStatus })
    ```
- **4.** `[If]` `qPattern`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((ol) => ol.other.some((o) => o.titlePrimary.ilike(qPattern)))
    ```
- **5.** `[If]` `formats.length > 0`
  - **5.1.** `[Sequence]` Define `otherFormats`
    ```typescript
    const otherFormats = formats.map((f) => f.toLowerCase())
    ```
  - **5.2.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((ol) => ol.other.some((o) => o.format.in(otherFormats as Parameters<typeof o.format.in>[0])))
    ```
- **6.** `[If]` `years.length > 0`
  - **6.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((ol) => ol.other.some((o) => or( ...years.map((y) => and( o.startDate.gte(new Date(y, 0, 1)), o.startDate.lte(new Date(y, BOREALIS_LIST_STATS.DECEMBER_INDEX, BOREALIS_LIST_STATS.END_OF_MONTH_DAY, BOREALIS_END_OF_DAY.HOUR, BOREALIS_END_OF_DAY.MINUTE, BOREALIS_END_OF_DAY.SECOND, BOREALIS_END_OF_DAY.MS)) ...
    ```
- **7.** `[Sequence]` Define `itemsQ`, `sortField`, `sortOrder`
  ```typescript
  let itemsQ = q
  const sortField = query?.sortBy ?? 'updatedAt'
  const sortOrder = query?.order ?? 'desc'
  ```
- **8.** `[If]` `sortField === 'score'`
  - **8.1.** `[Sequence]` Assign `itemsQ`
    ```typescript
    itemsQ = itemsQ.orderBy((ol) => (sortOrder === "asc" ? ol.score.asc() : ol.score.desc()))
    ```
- **9.** `[Else]` Otherwise
  - **9.1.** `[If]` `sortField === 'createdAt'`
    - **9.1.1.** `[Sequence]` Assign `itemsQ`
      ```typescript
      itemsQ = itemsQ.orderBy((ol) => (sortOrder === "asc" ? ol.createdAt.asc() : ol.createdAt.desc()))
      ```
  - **9.2.** `[Else]` Otherwise
    - **9.2.1.** `[If]` `sortField === 'title'`
      - **9.2.1.1.** `[Sequence]` Assign `itemsQ`
        ```typescript
        itemsQ = itemsQ.orderBy((ol) => (sortOrder === "asc" ? ol.other.titlePrimary.asc() : ol.other.titlePrimary.desc()))
        ```
    - **9.2.2.** `[Else]` Otherwise
      - **9.2.2.1.** `[Sequence]` Assign `itemsQ`
        ```typescript
        itemsQ = itemsQ.orderBy((ol) => (sortOrder === "asc" ? ol.updatedAt.asc() : ol.updatedAt.desc()))
        ```
- **10.** `[Return]` 
  ```json
  {
    "q": "<q>",
    "itemsQ": "<itemsQ>"
  }
  ```

#### `getOtherList(userId, query)` (L3530)

- **1.** `[Sequence]` Calls `parseListQueryContext` and stores result as `{ page, limit, skip, order, qPattern, formats, mediaStatuses, genres, years }`
- **2.** `[Sequence]` Calls `this.buildOtherListQueries` and stores result as `{ q, itemsQ }`
- **3.** `[Sequence]` Calls `Promise.all` and stores result as `[total, entries]`
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<this.formatOtherListItems(entries)>",
    "pagination": "<buildListPagination(page, limit, total)>"
  }
  ```

#### `getOtherEntry(userId, otherId)` (L3583)

- **1.** `[Sequence]` Database `first` on `OtherList` and stores it as `existing`
- **2.** `[If]` `existing`
  - **2.1.** `[Sequence]` Define `incKey`, `prog`
    ```typescript
    const incKey = existing.other?.incrementFieldKey
    const prog = incKey && (existing.progressValues as Record<string, number> | null | undefined)?.[incKey] !== undefined ? Number((existing.progressValues as Record<string, number> | null | undefined)?.[incKey]) : 0
    ```
  - **2.2.** `[Return]` 
    ```json
    {
      "success": true,
      "inList": true,
      "entry": {
        "...existing": "...",
        "progress": "<prog>"
      },
      "media": "<existing.other>"
    }
    ```
- **3.** `[Sequence]` Database `first` on `Other` and stores it as `item`
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "inList": false,
    "entry": null,
    "media": "<item>"
  }
  ```

#### `resolveOtherEntryDatesAndProgress(body, status, incKey, existing)` (L3615)

- **1.** `[Sequence]` Define `progressValues`
  ```typescript
  let progressValues: Record<string, number> = body?.progressValues !== undefined ? (body.progressValues as Record<string, number>) : (existing?.progressValues as Record<string, number> | null | undefined) || {}
  ```
- **2.** `[If]` `body?.progress !== undefined`
  - **2.1.** `[Sequence]` Assign `progressValues`
    ```typescript
    progressValues = { ...progressValues, [incKey]: Number(body.progress), }
    ```
- **3.** `[Sequence]` Define `startedAt`, `completedAt`
  ```typescript
  const startedAt = body?.startedAt !== undefined ? (body.startedAt ? new Date(body.startedAt) : null) : status === "IN_PROGRESS" && !existing?.startedAt ? new Date() : (existing?.startedAt ?? null)
  const completedAt = body?.completedAt !== undefined ? (body.completedAt ? new Date(body.completedAt) : null) : status === "COMPLETED" && !existing?.completedAt ? new Date() : (existing?.completedAt ?? null)
  ```
- **4.** `[Return]` 
  ```json
  {
    "progressValues": "<progressValues>",
    "startedAt": "<startedAt>",
    "completedAt": "<completedAt>"
  }
  ```

#### `loadUpsertOtherEntryContext(userId, otherId, requestedStatus)` (L3641)

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `item`
- **2.** `[If]` `!item`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Custom item with ID ${otherId} does not exist`
- **3.** `[Sequence]` Calls `assertNotCompletingReleasing`
- **4.** `[Sequence]` Database `first` on `OtherList` and stores it as `existing`
- **5.** `[Return]` 
  ```json
  {
    "item": "<item>",
    "existing": "<existing>"
  }
  ```

#### `saveOtherListEntry(p)` (L3656)

- **1.** `[Sequence]` Define `{ userId, otherId, existing, body, status, progressValues, startedAt, completedAt }`
  ```typescript
  const { userId, otherId, existing, body, status, progressValues, startedAt, completedAt } = p
  ```
- **2.** `[Sequence]` Database `update` on `OtherList` and stores it as `entry`
- **3.** `[If]` `!entry`
  - **3.1.** `[Error]` Throws `Error` — 'Failed to update other list entry'
- **4.** `[Return]`  — `entry`

#### `upsertOtherEntry(userId, otherId, body)` (L3701)

- **1.** `[Sequence]` Calls `this.loadUpsertOtherEntryContext` and stores result as `{ item, existing }`
- **2.** `[Sequence]` Define `status`, `incKey`
  ```typescript
  const status = body?.status ?? existing?.status ?? 'PLANNED'
  const incKey = item.incrementFieldKey || 'progress'
  ```
- **3.** `[Sequence]` Calls `this.resolveOtherEntryDatesAndProgress` and stores result as `{ progressValues, startedAt, completedAt }`
- **4.** `[Sequence]` Calls `this.saveOtherListEntry` and stores result as `entry`
- **5.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **6.** `[Sequence]` Define `prog`
  ```typescript
  const prog = (entry.progressValues as Record<string, number> | null | undefined)?.[incKey] ?? 0
  ```
- **7.** `[Sequence]` Calls `item.progressFields as Array<{ key?: string label?: string unit?: string max?: number | null }> || [].find` and stores result as `incFieldSpec`
- **8.** `[Sequence]` Calls `emitListActivity`
- **9.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Other list entry updated successfully",
    "entry": {
      "...entry": "...",
      "progress": "<Number(prog)>"
    }
  }
  ```

#### `deleteOtherEntry(userId, otherId)` (L3767)

- **1.** `[Sequence]` Database `first` on `OtherList` and stores it as `existing`
- **2.** `[Sequence]` Database `deleteAll` on `OtherList`
- **3.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **4.** `[If]` `existing`
  - **4.1.** `[Sequence]` Define `incKey`
    ```typescript
    const incKey = existing.other?.incrementFieldKey || 'progress'
    ```
  - **4.2.** `[Sequence]` Calls `emitListActivity`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Item removed from other list successfully"
  }
  ```

#### `loadIncrementOtherContext(userId, otherId, requestedStatus)` (L3806)

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `item`
- **2.** `[If]` `!item`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Custom item with ID ${otherId} does not exist`
- **3.** `[Sequence]` Calls `assertNotCompletingReleasing`
- **4.** `[Sequence]` Database `first` on `OtherList` and stores it as `existing`
- **5.** `[Return]` 
  ```json
  {
    "item": "<item>",
    "existing": "<existing>"
  }
  ```

#### `incrementOther(userId, otherId, body)` (L3821)

- **1.** `[Sequence]` Calls `this.loadIncrementOtherContext` and stores result as `{ item, existing }`
- **2.** `[Sequence]` Define `incKey`
  ```typescript
  const incKey = item.incrementFieldKey || ( item.progressFields as Array<{ key?: string label?: string unit?: string max?: number | null }> ... || 'progress'
  ```
- **3.** `[Sequence]` Calls `item.progressFields as Array<{ key?: string label?: string unit?: string max?: number | null }> || [].find` and stores result as `fieldSpec`
- **4.** `[Sequence]` Define `maxVal`
  ```typescript
  const maxVal = fieldSpec?.max ?? null
  ```
- **5.** `[Sequence]` Calls `Math.max` and stores result as `count`
- **6.** `[Sequence]` Define `existingProgValues`
  ```typescript
  const existingProgValues = existing?.progressValues as Record<string, number> | null | undefined || {}
  ```
- **7.** `[Sequence]` Calls `advanceProgressState` and stores result as `{ progress: newVal, status: newStatus, completedAt }`
- **8.** `[Sequence]` Define `updatedProgValues`
  ```typescript
  const updatedProgValues = { ...existingProgValues, [incKey]: newVal }
  ```
- **9.** `[Sequence]` Database `update` on `OtherList` and stores it as `entry`
- **10.** `[If]` `!entry`
  - **10.1.** `[Error]` Throws `Error` — 'Failed to increment other list entry'
- **11.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
- **12.** `[Sequence]` Calls `emitListActivity`
- **13.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "<`Custom progress incremented by ${count}`>",
    "entry": {
      "...entry": "...",
      "progress": "<newVal>"
    }
  }
  ```

#### `getOtherStats(userId, query, isOwner = true)` (L3905)

- **1.** `[Sequence]` Database `query` on `OtherList` and stores it as `q`
- **2.** `[If]` `!isOwner`
  - **2.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ private: false })
    ```
- **3.** `[Sequence]` Calls `q.select('status', 'progressValues', 'score', ...).all` and stores result as `items`
- **4.** `[Sequence]` Calls `mediaStatsService.getOtherStats` and stores result as `data`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "data": "<data>",
    "stats": "<computeStats(items, 'progressValues')>"
  }
  ```

#### `getOtherFilters(userId)` (L3923)

- **1.** `[Sequence]` Database `all` on `OtherList` and stores it as `entries`
- **2.** `[Sequence]` Define `statusCounts`, `formatCounts`, `genreCounts`, `yearCounts`, `priorityCounts`, `publicCount`, `privateCount`, `withNotesCount`, `withoutNotesCount`
  ```typescript
  const statusCounts: Record<string, number> = {}
  const formatCounts: Record<string, number> = {}
  const genreCounts: Record<string, number> = {}
  const yearCounts: Record<number, number> = {}
  const priorityCounts: Record<string, number> = { LOW: 0, MEDIUM: 0, HIGH: 0, ULTRA: 0, }
  let publicCount = 0
  let privateCount = 0
  let withNotesCount = 0
  let withoutNotesCount = 0
  ```
- **3.** `[Loop]` Iterate `const item` over `entries`
  - **3.1.** `[If]` `item.status`
    - **3.1.1.** `[Sequence]` Assign `statusCounts[item.status]`
      ```typescript
      statusCounts[item.status] = (statusCounts[item.status] || 0) + 1
      ```
  - **3.2.** `[Sequence]` Define `prio`
    ```typescript
    const prio = item.priority || 'LOW'.toUpperCase()
    ```
  - **3.3.** `[Sequence]` Assign `priorityCounts[prio]`
    ```typescript
    priorityCounts[prio] = (priorityCounts[prio] || 0) + 1
    ```
  - **3.4.** `[If]` `item.private`
  - **3.5.** `[Else]` Otherwise
  - **3.6.** `[If]` `item.notes && item.notes.trim()`
  - **3.7.** `[Else]` Otherwise
  - **3.8.** `[If]` `item.other?.format`
    - **3.8.1.** `[Sequence]` Define `fmt`
      ```typescript
      const fmt = item.other.format.trim().toLowerCase()
      ```
    - **3.8.2.** `[Sequence]` Assign `formatCounts[fmt]`
      ```typescript
      formatCounts[fmt] = (formatCounts[fmt] || 0) + 1
      ```
  - **3.9.** `[Sequence]` Define `yr`
    ```typescript
    const yr = item.other?.startDateYear ?? item.other?.startDate ? new Date(item.other.startDate).getFullYear() : NaN
    ```
  - **3.10.** `[If]` `!isNaN(yr)`
    - **3.10.1.** `[Sequence]` Assign `yearCounts[yr]`
      ```typescript
      yearCounts[yr] = (yearCounts[yr] || 0) + 1
      ```
  - **3.11.** `[Loop]` Iterate `const g` over `item.other?.genres || []`
    - **3.11.1.** `[Sequence]` Define `name`
      ```typescript
      const name = g?.genre?.name
      ```
    - **3.11.2.** `[If]` `name`
      - **3.11.2.1.** `[Sequence]` Assign `genreCounts[name]`
        ```typescript
        genreCounts[name] = (genreCounts[name] || 0) + 1
        ```
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "statuses": "<Object.entries(statusCounts).map(([value, count]) => ({ value, count, }))>",
    "formats": "<Object.entries(formatCounts).map(([value, count]) => ({ value, count, }))>",
    "genres": "<Object.entries(genreCounts).map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count)>",
    "years": "<Object.entries(yearCounts).map(([value, count]) => ({ value: Number(value), count, })).sort((a, b) => b.value - a.value)>",
    "priorities": "<Object.entries(priorityCounts).map(([value, count]) => ({ value, count, }))>",
    "connections": [],
    "companies": [],
    "seasons": [],
    "countries": [],
    "privacyCounts": {
      "public": "<publicCount>",
      "private": "<privateCount>"
    },
    "notesCounts": {
      "withNotes": "<withNotesCount>",
      "withoutNotes": "<withoutNotesCount>"
    },
    "adultCounts": {
      "sfw": "<entries.length>",
      "nsfw": 0
    }
  }
  ```

#### `exportAnimeDomain(userId)`: `Promise<object[]>` (L4011)

- **1.** `[Sequence]` Database `all` on `AnimeList` and stores it as `items`
- **2.** `[Return]`  — `items.map((item) => ({ externalIds: { anilistId: item.anime?.anilistId, malId: item.anime?.malId, aniDBId: item.anime?.aniDBId, tvDBId: item.anime?.tvDBId, bangumiId: item.anime?.bangumiId, ...)`

#### `exportMangaDomain(userId)`: `Promise<object[]>` (L4039)

- **1.** `[Sequence]` Database `all` on `MangaList` and stores it as `items`
- **2.** `[Return]`  — `items.map((item) => ({ externalIds: { anilistId: item.manga?.anilistId, malId: item.manga?.malId, mangaUpdatesId: item.manga?.mangaUpdatesId, bangumiId: item.manga?.bangumiId, kitsuId: item.manga?.kitsuId, ...)`

#### `exportTvOrMovieDomain(userId, type)`: `Promise<object[]>` (L4067)

- **1.** `[If]` `type === 'tv'`
  - **1.1.** `[Sequence]` Database `all` on `TvList` and stores it as `items`
  - **1.2.** `[Return]`  — `items.map((item) => ({ externalIds: { tvDBId: item.tv?.tvDBId, tmdbId: item.tv?.tmdbId, imdbId: item.tv?.imdbId, simklId: item.tv?.simklId, tvmazeId: item.tv?.tvmazeId, ...)`
- **2.** `[Sequence]` Database `all` on `MovieList` and stores it as `items`
- **3.** `[Return]`  — `items.map((item) => ({ externalIds: { tvDBId: item.movie?.tvDBId, tmdbId: item.movie?.tmdbId, imdbId: item.movie?.imdbId, simklId: item.movie?.simklId, }, ...)`

#### `fetchExportedDomain(userId, type)`: `Promise<object[]>` (L4119)

- **1.** `[If]` `type === 'anime'`
  - **1.1.** `[Return]`  — `await this.exportAnimeDomain(userId)`
- **2.** `[If]` `type === 'manga'`
  - **2.1.** `[Return]`  — `await this.exportMangaDomain(userId)`
- **3.** `[If]` `type === 'tv' || type === 'movie'`
  - **3.1.** `[Return]`  — `await this.exportTvOrMovieDomain(userId, type)`
- **4.** `[Return]`  — `[]`

#### `exportGameOrBookDomain(userId, type)`: `Promise<object[]>` (L4126)

- **1.** `[If]` `type === 'game'`
  - **1.1.** `[Sequence]` Database `all` on `GameList` and stores it as `items`
  - **1.2.** `[Return]`  — `items.map((item) => ({ externalIds: { igdbId: item.game?.igdbId, steamAppId: item.game?.steamAppId, rawgId: item.game?.rawgId, giantbombId: item.game?.giantbombId, vndbId: item.game?.vndbId, ...)`
- **2.** `[Sequence]` Database `all` on `BookList` and stores it as `items`
- **3.** `[Return]`  — `items.map((item) => ({ externalIds: { googleBookId: item.book?.googleBookId, isbn10: item.book?.isbn10, isbn13: item.book?.isbn13, openLibraryId: item.book?.openLibraryId, }, ...)`

#### `fetchExportedSecondaryDomain(userId, type)`: `Promise<object[]>` (L4181)

- **1.** `[If]` `type === 'game' || type === 'book'`
  - **1.1.** `[Return]`  — `await this.exportGameOrBookDomain(userId, type)`
- **2.** `[If]` `type === 'music'`
  - **2.1.** `[Sequence]` Database `all` on `MusicList` and stores it as `items`
  - **2.2.** `[Return]`  — `items.map((item) => ({ externalIds: { deezerId: item.music?.deezerId, isrc: item.music?.isrc, upc: item.music?.upc, deezerArtistId: item.music?.deezerArtistId, }, ...)`
- **3.** `[If]` `type === 'custom_lists' || type === 'customlists'`
  - **3.1.** `[Sequence]` Database `all` on `CustomList` and stores it as `customLists`
  - **3.2.** `[Return]`  — `customLists.map((list) => ({ id: list.id, name: list.name, description: list.description, isPrivate: list.isPrivate, coverImage: list.coverImage, order: list.order, ...)`
- **4.** `[Return]`  — `[]`

#### `exportUserLists(userId, query)` (L4230)

- **1.** `[Sequence]` Database `first` on `User` and stores it as `user`
- **2.** `[If]` `!user`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'User not found'
- **3.** `[Sequence]` Define `requestedTypes`, `lists`
  ```typescript
  const requestedTypes = query?.types ? query.types .split(",") .map((s) => s.trim().toLowerCase()) .filter(Boolean) : ["anime", "manga", "tv", "movie", "game", "book", "music", "custom_lists"]
  const lists: Record<string, object[]> = {}
  ```
- **4.** `[Loop]` Iterate `const type` over `["anime", "manga", "tv", "movie"]`
  - **4.1.** `[If]` `requestedTypes.includes(type)`
    - **4.1.1.** `[Sequence]` Assign `lists[type]`
      ```typescript
      lists[type] = await this.fetchExportedDomain(userId, type)
      ```
- **5.** `[Loop]` Iterate `const type` over `["game", "book", "music"]`
  - **5.1.** `[If]` `requestedTypes.includes(type)`
    - **5.1.1.** `[Sequence]` Assign `lists[type]`
      ```typescript
      lists[type] = await this.fetchExportedSecondaryDomain(userId, type)
      ```
- **6.** `[If]` `requestedTypes.includes('custom_lists') || requestedTypes.includes('customlists')`
  - **6.1.** `[Sequence]` Assign `lists.customLists`
    ```typescript
    lists.customLists = await this.fetchExportedSecondaryDomain(userId, "custom_lists")
    ```
- **7.** `[Return]` 
  ```json
  {
    "success": true,
    "version": "1.0",
    "exportedAt": "<new Date().toISOString()>",
    "source": "IRIS",
    "username": "<user.username>",
    "lists": "<lists>"
  }
  ```

#### `collectImportItems(body)`: `ImportListItem[]` (L4266)

- **1.** `[Sequence]` Define `items`
  ```typescript
  const items: ImportListItem[] = Array.isArray(body?.items) ? [...body.items] : []
  ```
- **2.** `[If]` `!body?.lists || typeofbody.lists !== 'object'`
  - **2.1.** `[Return]`  — `items`
- **3.** `[Sequence]` Define `lists`, `pushTyped`
  ```typescript
  const lists = body.lists
  const pushTyped = (arr: ImportListItem[] | undefined, mediaType: string) => { if (Array.isArray(arr)) items.push(...arr.map((x) => ({ ...x, mediaType }))) }
  ```
- **4.** `[Sequence]` Calls `pushTyped`
- **5.** `[Sequence]` Calls `pushTyped`
- **6.** `[Sequence]` Calls `pushTyped`
- **7.** `[Sequence]` Calls `pushTyped`
- **8.** `[Sequence]` Calls `pushTyped`
- **9.** `[Sequence]` Calls `pushTyped`
- **10.** `[Sequence]` Calls `pushTyped`
- **11.** `[Sequence]` Calls `pushTyped`
- **12.** `[Return]`  — `items`

#### `normalizeImportScore(raw)`: `number | null` (L4284)

- **1.** `[If]` `raw === undefined || raw === null`
  - **1.1.** `[Return]`  — `null`
- **2.** `[Sequence]` Calls `Number` and stores result as `num`
- **3.** `[If]` `isNaN(num)`
  - **3.1.** `[Return]`  — `null`
- **4.** `[Sequence]` Define `s`
  ```typescript
  let s = num
  ```
- **5.** `[If]` `s > MATH.SCORE_SCALE_MAX`
  - **5.1.** `[Sequence]` Assign `s`
    ```typescript
    s = s / MATH.SCORE_SCALE_MAX
    ```
- **6.** `[If]` `s < 0`
  - **6.1.** `[Sequence]` Assign `s`
    ```typescript
    s = 0
    ```
- **7.** `[If]` `s > MATH.SCORE_SCALE_MAX`
  - **7.1.** `[Sequence]` Assign `s`
    ```typescript
    s = MATH.SCORE_SCALE_MAX
    ```
- **8.** `[Return]`  — `Math.round(s * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR`

#### `importAnimeImportItem(ctx)`: `Promise<void>` (L4295)

- **1.** `[Sequence]` Define `{ userId, item, title, status, score, notes, isPrivate, startedAt, completedAt }`, `anilistId`, `malId`, `tvDBId`
  ```typescript
  const { userId, item, title, status, score, notes, isPrivate, startedAt, completedAt } = ctx
  const anilistId = item.externalIds?.anilistId ? Number(item.externalIds.anilistId) : null
  const malId = item.externalIds?.malId ? Number(item.externalIds.malId) : null
  const tvDBId = item.externalIds?.tvDBId ? Number(item.externalIds.tvDBId) : null
  ```
- **2.** `[Sequence]` Database `first` on `Anime` and stores it as `anime`
- **3.** `[If]` `!anime`
  - **3.1.** `[Sequence]` Assign `anime`
    ```typescript
    anime = await prisma.orm.public.Anime.create({ titlePrimary: title, anilistId, malId, tvDBId, synonyms: [], })
    ```
- **4.** `[If]` `!anime`
  - **4.1.** `[Return]`  — `void`
- **5.** `[Sequence]` Database `first` on `AnimeList` and stores it as `existing`
- **6.** `[If]` `existing`
  - **6.1.** `[If]` `ctx.skipExisting`
  - **6.2.** `[Else]` Otherwise
    - **6.2.1.** `[Sequence]` Database `update` on `AnimeList`
    - **6.2.2.** `[Sequence]` Calls `ctx.touchedMedia.set`
- **7.** `[Else]` Otherwise
  - **7.1.** `[Sequence]` Database `create` on `AnimeList`
  - **7.2.** `[Sequence]` Calls `ctx.touchedMedia.set`

#### `importMangaImportItem(ctx)`: `Promise<void>` (L4367)

- **1.** `[Sequence]` Define `{ userId, item, title, status, score, notes, isPrivate, startedAt, completedAt }`, `anilistId`, `malId`, `mangaUpdatesId`
  ```typescript
  const { userId, item, title, status, score, notes, isPrivate, startedAt, completedAt } = ctx
  const anilistId = item.externalIds?.anilistId ? Number(item.externalIds.anilistId) : null
  const malId = item.externalIds?.malId ? Number(item.externalIds.malId) : null
  const mangaUpdatesId = item.externalIds?.mangaUpdatesId ? String(item.externalIds.mangaUpdatesId) : null
  ```
- **2.** `[Sequence]` Database `first` on `Manga` and stores it as `manga`
- **3.** `[If]` `!manga`
  - **3.1.** `[Sequence]` Assign `manga`
    ```typescript
    manga = await prisma.orm.public.Manga.create({ titlePrimary: title, anilistId, malId, mangaUpdatesId, synonyms: [], })
    ```
- **4.** `[If]` `!manga`
  - **4.1.** `[Return]`  — `void`
- **5.** `[Sequence]` Database `first` on `MangaList` and stores it as `existing`
- **6.** `[If]` `existing`
  - **6.1.** `[If]` `ctx.skipExisting`
  - **6.2.** `[Else]` Otherwise
    - **6.2.1.** `[Sequence]` Database `update` on `MangaList`
    - **6.2.2.** `[Sequence]` Calls `ctx.touchedMedia.set`
- **7.** `[Else]` Otherwise
  - **7.1.** `[Sequence]` Database `create` on `MangaList`
  - **7.2.** `[Sequence]` Calls `ctx.touchedMedia.set`

#### `importMovieImportItem(ctx)`: `Promise<void>` (L4439)

- **1.** `[Sequence]` Define `{ userId, item, title, status, score, notes, isPrivate, startedAt, completedAt }`, `tmdbId`, `imdbId`
  ```typescript
  const { userId, item, title, status, score, notes, isPrivate, startedAt, completedAt } = ctx
  const tmdbId = item.externalIds?.tmdbId ? Number(item.externalIds.tmdbId) : null
  const imdbId = item.externalIds?.imdbId ? String(item.externalIds.imdbId) : null
  ```
- **2.** `[Sequence]` Database `first` on `Movie` and stores it as `movie`
- **3.** `[If]` `!movie`
  - **3.1.** `[Sequence]` Assign `movie`
    ```typescript
    movie = await prisma.orm.public.Movie.create({ titlePrimary: title, tmdbId, imdbId, synonyms: [], })
    ```
- **4.** `[If]` `!movie`
  - **4.1.** `[Return]`  — `void`
- **5.** `[Sequence]` Database `first` on `MovieList` and stores it as `existing`
- **6.** `[If]` `existing`
  - **6.1.** `[If]` `ctx.skipExisting`
  - **6.2.** `[Else]` Otherwise
    - **6.2.1.** `[Sequence]` Database `update` on `MovieList`
    - **6.2.2.** `[Sequence]` Calls `ctx.touchedMedia.set`
- **7.** `[Else]` Otherwise
  - **7.1.** `[Sequence]` Database `create` on `MovieList`
  - **7.2.** `[Sequence]` Calls `ctx.touchedMedia.set`

#### `importTvImportItem(ctx)`: `Promise<void>` (L4503)

- **1.** `[Sequence]` Define `{ userId, item, title, status, score, notes, isPrivate, startedAt, completedAt }`, `tmdbId`, `tvDBId`
  ```typescript
  const { userId, item, title, status, score, notes, isPrivate, startedAt, completedAt } = ctx
  const tmdbId = item.externalIds?.tmdbId ? Number(item.externalIds.tmdbId) : null
  const tvDBId = item.externalIds?.tvDBId ? Number(item.externalIds.tvDBId) : null
  ```
- **2.** `[Sequence]` Database `first` on `Tv` and stores it as `tv`
- **3.** `[If]` `!tv`
  - **3.1.** `[Sequence]` Assign `tv`
    ```typescript
    tv = await prisma.orm.public.Tv.create({ titlePrimary: title, tmdbId, tvDBId, broadcastDays: [], networks: [], synonyms: [], ...
    ```
- **4.** `[If]` `!tv`
  - **4.1.** `[Return]`  — `void`
- **5.** `[Sequence]` Database `first` on `TvList` and stores it as `existing`
- **6.** `[If]` `existing`
  - **6.1.** `[If]` `ctx.skipExisting`
  - **6.2.** `[Else]` Otherwise
    - **6.2.1.** `[Sequence]` Database `update` on `TvList`
    - **6.2.2.** `[Sequence]` Calls `ctx.touchedMedia.set`
- **7.** `[Else]` Otherwise
  - **7.1.** `[Sequence]` Database `create` on `TvList`
  - **7.2.** `[Sequence]` Calls `ctx.touchedMedia.set`

#### `importGameImportItem(ctx)`: `Promise<void>` (L4564)

- **1.** `[Sequence]` Define `{ userId, item, title, status, score, notes, isPrivate, startedAt, completedAt }`, `igdbId`, `steamAppId`
  ```typescript
  const { userId, item, title, status, score, notes, isPrivate, startedAt, completedAt } = ctx
  const igdbId = item.externalIds?.igdbId ? Number(item.externalIds.igdbId) : null
  const steamAppId = item.externalIds?.steamAppId ? Number(item.externalIds.steamAppId) : null
  ```
- **2.** `[Sequence]` Database `first` on `Game` and stores it as `game`
- **3.** `[If]` `!game`
  - **3.1.** `[Sequence]` Assign `game`
    ```typescript
    game = await prisma.orm.public.Game.create({ titlePrimary: title, igdbId, developers: [], gameModes: [], languages: [], platforms: [], ...
    ```
- **4.** `[If]` `!game`
  - **4.1.** `[Return]`  — `void`
- **5.** `[Sequence]` Database `first` on `GameList` and stores it as `existing`
- **6.** `[If]` `existing`
  - **6.1.** `[If]` `ctx.skipExisting`
  - **6.2.** `[Else]` Otherwise
    - **6.2.1.** `[Sequence]` Database `update` on `GameList`
    - **6.2.2.** `[Sequence]` Calls `ctx.touchedMedia.set`
- **7.** `[Else]` Otherwise
  - **7.1.** `[Sequence]` Database `create` on `GameList`
  - **7.2.** `[Sequence]` Calls `ctx.touchedMedia.set`

#### `importBookImportItem(ctx)`: `Promise<void>` (L4631)

- **1.** `[Sequence]` Define `{ userId, item, title, status, score, notes, isPrivate, startedAt, completedAt }`, `googleBookId`, `isbn13`
  ```typescript
  const { userId, item, title, status, score, notes, isPrivate, startedAt, completedAt } = ctx
  const googleBookId = item.externalIds?.googleBookId ? String(item.externalIds.googleBookId) : null
  const isbn13 = item.externalIds?.isbn13 ? String(item.externalIds.isbn13) : null
  ```
- **2.** `[Sequence]` Database `first` on `Book` and stores it as `book`
- **3.** `[If]` `!book`
  - **3.1.** `[Sequence]` Assign `book`
    ```typescript
    book = await prisma.orm.public.Book.create({ titlePrimary: title, googleBookId, subjects: [], publishers: [], authors: [], synonyms: [], ...
    ```
- **4.** `[If]` `!book`
  - **4.1.** `[Return]`  — `void`
- **5.** `[Sequence]` Database `first` on `BookList` and stores it as `existing`
- **6.** `[If]` `existing`
  - **6.1.** `[If]` `ctx.skipExisting`
  - **6.2.** `[Else]` Otherwise
    - **6.2.1.** `[Sequence]` Database `update` on `BookList`
    - **6.2.2.** `[Sequence]` Calls `ctx.touchedMedia.set`
- **7.** `[Else]` Otherwise
  - **7.1.** `[Sequence]` Database `create` on `BookList`
  - **7.2.** `[Sequence]` Calls `ctx.touchedMedia.set`

#### `importMusicImportItem(ctx)`: `Promise<void>` (L4695)

- **1.** `[Sequence]` Define `{ userId, item, title, status, score, notes, isPrivate, startedAt, completedAt }`, `deezerId`
  ```typescript
  const { userId, item, title, status, score, notes, isPrivate, startedAt, completedAt } = ctx
  const deezerId = item.externalIds?.deezerId ? String(item.externalIds.deezerId) : null
  ```
- **2.** `[Sequence]` Database `first` on `Music` and stores it as `music`
- **3.** `[If]` `!music`
  - **3.1.** `[Sequence]` Assign `music`
    ```typescript
    music = await prisma.orm.public.Music.create({ titlePrimary: title, artistName: item.artistName || "Unknown Artist", deezerId, })
    ```
- **4.** `[If]` `!music`
  - **4.1.** `[Return]`  — `void`
- **5.** `[Sequence]` Database `first` on `MusicList` and stores it as `existing`
- **6.** `[If]` `existing`
  - **6.1.** `[If]` `ctx.skipExisting`
  - **6.2.** `[Else]` Otherwise
    - **6.2.1.** `[Sequence]` Database `update` on `MusicList`
    - **6.2.2.** `[Sequence]` Calls `ctx.touchedMedia.set`
- **7.** `[Else]` Otherwise
  - **7.1.** `[Sequence]` Database `create` on `MusicList`
  - **7.2.** `[Sequence]` Calls `ctx.touchedMedia.set`

#### `importCustomListImportItem(ctx)`: `Promise<void>` (L4757)

- **1.** `[Sequence]` Define `{ userId, item, title, isPrivate }`, `listName`
  ```typescript
  const { userId, item, title, isPrivate } = ctx
  const listName = item.customListName || item.name || title
  ```
- **2.** `[Sequence]` Database `first` on `CustomList` and stores it as `cList`
- **3.** `[If]` `!cList`
  - **3.1.** `[Sequence]` Database `create` on `CustomList`

#### `dispatchImportItem(ctx, mediaType)`: `Promise<void>` (L4776)

- **1.** `[Switch]` Branch on `mediaType`
  - **1.1.** `[Case]` Case `'anime'`
    - **1.1.1.** `[Return]`  — `await this.importAnimeImportItem(ctx)`
  - **1.2.** `[Case]` Case `'manga'`
    - **1.2.1.** `[Return]`  — `await this.importMangaImportItem(ctx)`
  - **1.3.** `[Case]` Case `'movie'`
    - **1.3.1.** `[Return]`  — `await this.importMovieImportItem(ctx)`
  - **1.4.** `[Case]` Case `'tv'`
    - **1.4.1.** `[Return]`  — `await this.importTvImportItem(ctx)`
  - **1.5.** `[Case]` Case `'game'`
    - **1.5.1.** `[Return]`  — `await this.importGameImportItem(ctx)`
  - **1.6.** `[Case]` Case `'book'`
    - **1.6.1.** `[Return]`  — `await this.importBookImportItem(ctx)`
  - **1.7.** `[Case]` Case `'music'`
    - **1.7.1.** `[Return]`  — `await this.importMusicImportItem(ctx)`
  - **1.8.** `[Case]` Case `'custom_lists'`
    - **1.8.1.** `[Return]`  — `await this.importCustomListImportItem(ctx)`
  - **1.9.** `[Case]` Default

#### `importUserLists(userId, body)` (L4799)

- **1.** `[Sequence]` Calls `this.collectImportItems` and stores result as `items`
- **2.** `[Sequence]` Calls `Boolean` and stores result as `skipExisting`
- **3.** `[Sequence]` Define `touchedMedia`, `counts`
  ```typescript
  const touchedMedia = new Map<string, { type: string; id: number }>()
  const counts = { imported: 0, updated: 0, skipped: 0 }
  ```
- **4.** `[Loop]` Iterate `const item` over `items`
  - **4.1.** `[Sequence]` Define `mediaType`, `ctx`
    ```typescript
    const mediaType = item.mediaType || ''.toLowerCase()
    const ctx: ImportItemContext = { userId, item, title: item.title || "Untitled", status: normalizeListStatus(item.status), score: this.normalizeImportScore(item.score), notes: item.notes ?? null, ...
    ```
  - **4.2.** `[Try]` Try block
    - **4.2.1.** `[Sequence]` Calls `this.dispatchImportItem`
  - **4.3.** `[Catch]` Catch (`err`)
    - **4.3.1.** `[Warning]` Logs warning — `Import item failed (${mediaType}):`, err
- **5.** `[Loop]` Iterate `const item` over `touchedMedia.values()`
  - **5.1.** `[Try]` Try block
    - **5.1.1.** `[Sequence]` Calls `MediaStatsServ.recalculateMediaStats`
  - **5.2.** `[Catch]` Catch (`err`)
    - **5.2.1.** `[Sequence]` Calls `console.error`
- **6.** `[If]` `!body?.suppressSummaryActivity && counts.imported + counts.updated > 0`
  - **6.1.** `[Sequence]` Calls `Array.from` and stores result as `touchedTypes`
  - **6.2.** `[Sequence]` Calls `ActivityServ.recordImportOrSyncSummaryActivity`
  - **6.3.** `[Sequence]` Calls `EleuthiaUsersServ.evaluateBadgesNonBlocking`
- **7.** `[Return]` 
  ```json
  {
    "success": true,
    "imported": "<counts.imported>",
    "updated": "<counts.updated>",
    "skipped": "<counts.skipped>",
    "queued": 0,
    "total": "<items.length>"
  }
  ```

#### `fetchRemoteExport(rawUrl, password)` (L4861)

- **1.** `[Sequence]` Define `targetUrl`
  ```typescript
  let targetUrl = rawUrl.trim()
  ```
- **2.** `[If]` `!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')`
  - **2.1.** `[Sequence]` Assign `targetUrl`
    ```typescript
    targetUrl = `https://${targetUrl}`
    ```
- **3.** `[Sequence]` Calls `BorealisListsServ.validateRemoteImportUrl` and stores result as `validatedUrl`
- **4.** `[Try]` Try block
  - **4.1.** `[Sequence]` Calls `fetch` and stores result as `res`
  - **4.2.** `[If]` `!res.ok`
    - **4.2.1.** `[Sequence]` Calls `res.text` and stores result as `text`
    - **4.2.2.** `[Sequence]` Define `errMessage`
      ```typescript
      let errMessage = 'Failed to fetch from remote URL'
      ```
    - **4.2.3.** `[Try]` Try block
      - **4.2.3.1.** `[Sequence]` Calls `JSON.parse` and stores result as `json`
      - **4.2.3.2.** `[If]` `json.message`
        - **4.2.3.2.1.** `[Sequence]` Assign `errMessage`
          ```typescript
          errMessage = json.message
          ```
    - **4.2.4.** `[Catch]` Catch (`err`)
    - **4.2.5.** `[Error]` Throws `BadRequest` (HTTP 400) — errMessage
  - **4.3.** `[Sequence]` Calls `res.json` and stores result as `json`
  - **4.4.** `[Return]` 
    ```json
    {
      "success": true,
      "data": "<json.data || json>"
    }
    ```
- **5.** `[Catch]` Catch (`err`)
  - **5.1.** `[If]` `err instanceof BadRequest`
    - **5.1.1.** `[Error]` Throws `err`
  - **5.2.** `[Error]` Throws `BadRequest` (HTTP 400) — err instanceof Error ? err.message : String(err) || 'Network error fetching remote export'

#### `buildStatsDateRange(query)` (L4906)

- **1.** `[Sequence]` Calls `Boolean` and stores result as `isPeriodFiltered`
- **2.** `[Sequence]` Calls `new Date().getUTCFullYear` and stores result as `currentYear`
- **3.** `[Sequence]` Define `filterYear`, `filterQuarter`, `filterMonth`, `startDate`, `endDate`
  ```typescript
  const filterYear = query?.year ? Number(query.year) : isPeriodFiltered ? currentYear : undefined
  const filterQuarter = query?.quarter ? Number(query.quarter) : undefined
  const filterMonth = query?.month ? Number(query.month) : undefined
  let startDate: Date | null = null
  let endDate: Date | null = null
  ```
- **4.** `[If]` `filterYear`
  - **4.1.** `[If]` `filterMonth`
    - **4.1.1.** `[Sequence]` Assign `startDate`
      ```typescript
      startDate = new Date(Date.UTC(filterYear, filterMonth - 1, 1))
      ```
    - **4.1.2.** `[Sequence]` Assign `endDate`
      ```typescript
      endDate = new Date(Date.UTC(filterYear, filterMonth, 1))
      ```
  - **4.2.** `[Else]` Otherwise
    - **4.2.1.** `[If]` `filterQuarter`
      - **4.2.1.1.** `[Sequence]` Define `startM`
        ```typescript
        const startM = filterQuarter - 1 * BOREALIS_TIME.MONTHS_PER_QUARTER
        ```
      - **4.2.1.2.** `[Sequence]` Assign `startDate`
        ```typescript
        startDate = new Date(Date.UTC(filterYear, startM, 1))
        ```
      - **4.2.1.3.** `[Sequence]` Assign `endDate`
        ```typescript
        endDate = new Date(Date.UTC(filterYear, startM + BOREALIS_TIME.MONTHS_PER_QUARTER, 1))
        ```
    - **4.2.2.** `[Else]` Otherwise
      - **4.2.2.1.** `[Sequence]` Assign `startDate`
        ```typescript
        startDate = new Date(Date.UTC(filterYear, 0, 1))
        ```
      - **4.2.2.2.** `[Sequence]` Assign `endDate`
        ```typescript
        endDate = new Date(Date.UTC(filterYear + 1, 0, 1))
        ```
- **5.** `[Return]` 
  ```json
  {
    "isPeriodFiltered": "<isPeriodFiltered>",
    "filterYear": "<filterYear>",
    "filterQuarter": "<filterQuarter>",
    "filterMonth": "<filterMonth>",
    "startDate": "<startDate>",
    "endDate": "<endDate>"
  }
  ```

#### `normalizeStatsGenres(items, mediaKey)` (L4938)

- **1.** `[Return]`  — `items.map((item) => { const media = item[mediaKey] if (!media) return item return { ...item, [mediaKey]: { ...media, ...)`

#### `fetchAllUserListsForStats(userId)` (L4952)

- **1.** `[Sequence]` Database `all` on `AnimeList` and stores it as `[animeRaw, mangaRaw, tvRaw, movieRaw, gameRaw, bookRaw, musicRaw]`
- **2.** `[Return]` 
  ```json
  {
    "animeRaw": "<animeRaw>",
    "mangaRaw": "<mangaRaw>",
    "tvRaw": "<tvRaw>",
    "movieRaw": "<movieRaw>",
    "gameRaw": "<gameRaw>",
    "bookRaw": "<bookRaw>",
    "musicRaw": "<musicRaw>"
  }
  ```

#### `fetchGlobalStatsLists(userId, query)` (L4980)

- **1.** `[Sequence]` Calls `this.buildStatsDateRange` and stores result as `{ isPeriodFiltered, filterYear, filterQuarter, filterMonth, startDate, endDate }`
- **2.** `[Sequence]` Define `inRange`
  ```typescript
  const inRange = (d: Date | null) => { if (!startDate && !endDate) return true if (!d) return false const t = d.getTime() if (startDate && t < startDate.getTime()) return false if (endDate && t >= endDate.getTime()) return false return true ...
  ```
- **3.** `[Sequence]` Calls `this.fetchAllUserListsForStats` and stores result as `{ animeRaw, mangaRaw, tvRaw, movieRaw, gameRaw, bookRaw, musicRaw }`
- **4.** `[Sequence]` Define `filterEntries`
  ```typescript
  const filterEntries = < T extends { completedAt?: Date | null startedAt?: Date | null createdAt?: Date | null }, >( ...
  ```
- **5.** `[Return]` 
  ```json
  {
    "isPeriodFiltered": "<isPeriodFiltered>",
    "filterYear": "<filterYear>",
    "filterQuarter": "<filterQuarter>",
    "filterMonth": "<filterMonth>",
    "fAnime": "<filterEntries(this.normalizeStatsGenres(animeRaw, 'anime'))>",
    "fManga": "<filterEntries(this.normalizeStatsGenres(mangaRaw, 'manga'))>",
    "fTv": "<filterEntries(this.normalizeStatsGenres(tvRaw, 'tv'))>",
    "fMovie": "<filterEntries(this.normalizeStatsGenres(movieRaw, 'movie'))>",
    "fGame": "<filterEntries(this.normalizeStatsGenres(gameRaw, 'game'))>",
    "fBook": "<filterEntries(this.normalizeStatsGenres(bookRaw, 'book'))>",
    "fMusic": "<filterEntries(this.normalizeStatsGenres(musicRaw, 'music'))>"
  }
  ```

#### `computeDomainMinutes(data)` (L5017)

- **1.** `[Sequence]` Define `completedTitles`, `planningCount`, `track`, `animeMinutes`
  ```typescript
  let completedTitles = 0
  let planningCount = 0
  const track = (st?: string | null) => { if (st === "COMPLETED") completedTitles++ if (st === "PLANNED") planningCount++ }
  let animeMinutes = 0
  ```
- **2.** `[Loop]` Iterate `const e` over `data.fAnime`
  - **2.1.** `[Sequence]` Assign `animeMinutes`
    ```typescript
    animeMinutes += (e.progress ?? 0) * BOREALIS_TIME.DEFAULT_ANIME_EPISODE_MINUTES
    ```
  - **2.2.** `[Sequence]` Calls `track`
- **3.** `[Sequence]` Define `mangaMinutes`
  ```typescript
  let mangaMinutes = 0
  ```
- **4.** `[Loop]` Iterate `const e` over `data.fManga`
  - **4.1.** `[Sequence]` Assign `mangaMinutes`
    ```typescript
    mangaMinutes += (e.chaptersProgress ?? 0) * BOREALIS_LIST_STATS.MANGA_CHAPTER_MINUTES
    ```
  - **4.2.** `[Sequence]` Calls `track`
- **5.** `[Sequence]` Define `tvMinutes`
  ```typescript
  let tvMinutes = 0
  ```
- **6.** `[Loop]` Iterate `const e` over `data.fTv`
  - **6.1.** `[Sequence]` Assign `tvMinutes`
    ```typescript
    tvMinutes += (e.progress ?? 0) * BOREALIS_TIME.DEFAULT_TV_EPISODE_MINUTES
    ```
  - **6.2.** `[Sequence]` Calls `track`
- **7.** `[Sequence]` Define `movieMinutes`
  ```typescript
  let movieMinutes = 0
  ```
- **8.** `[Loop]` Iterate `const e` over `data.fMovie`
  - **8.1.** `[Sequence]` Assign `movieMinutes`
    ```typescript
    movieMinutes += (e.status === "COMPLETED" ? 1 : 0) * (e.movie?.runtime ?? BOREALIS_LIST_STATS.MOVIE_RUNTIME_MINUTES)
    ```
  - **8.2.** `[Sequence]` Calls `track`
- **9.** `[Sequence]` Define `gameMinutes`
  ```typescript
  let gameMinutes = 0
  ```
- **10.** `[Loop]` Iterate `const e` over `data.fGame`
  - **10.1.** `[Sequence]` Assign `gameMinutes`
    ```typescript
    gameMinutes += (e.progress ?? 0) * TIME.SECONDS_PER_MINUTE
    ```
  - **10.2.** `[Sequence]` Calls `track`
- **11.** `[Sequence]` Define `bookMinutes`
  ```typescript
  let bookMinutes = 0
  ```
- **12.** `[Loop]` Iterate `const e` over `data.fBook`
  - **12.1.** `[Sequence]` Assign `bookMinutes`
    ```typescript
    bookMinutes += (e.progressPages ?? 0) * BOREALIS_LIST_STATS.BOOK_PAGE_MINUTES
    ```
  - **12.2.** `[Sequence]` Calls `track`
- **13.** `[Sequence]` Define `musicMinutes`
  ```typescript
  let musicMinutes = 0
  ```
- **14.** `[Loop]` Iterate `const e` over `data.fMusic`
  - **14.1.** `[Sequence]` Define `dur`
    ```typescript
    const dur = e.music?.duration ? e.music.duration / TIME.SECONDS_PER_MINUTE : BOREALIS_LIST_STATS.MUSIC_DEFAULT_MINUTES
    ```
  - **14.2.** `[Sequence]` Assign `musicMinutes`
    ```typescript
    musicMinutes += (e.playCount ?? 0) * dur
    ```
  - **14.3.** `[Sequence]` Calls `track`
- **15.** `[Sequence]` Calls `Math.round` and stores result as `totalTimeMinutes`
- **16.** `[Return]` 
  ```json
  {
    "completedTitles": "<completedTitles>",
    "planningCount": "<planningCount>",
    "animeMinutes": "<animeMinutes>",
    "mangaMinutes": "<mangaMinutes>",
    "tvMinutes": "<tvMinutes>",
    "movieMinutes": "<movieMinutes>",
    "gameMinutes": "<gameMinutes>",
    "bookMinutes": "<bookMinutes>",
    "musicMinutes": "<musicMinutes>",
    "totalTimeMinutes": "<totalTimeMinutes>"
  }
  ```

#### `tallyGlobalEntryDetails(allEntries, maps, onScored, onUnrated)` (L5075)

- **1.** `[Loop]` Iterate `const e` over `allEntries`
  - **1.1.** `[If]` `e.status`
    - **1.1.1.** `[Sequence]` Assign `maps.statusCounts[e.status]`
      ```typescript
      maps.statusCounts[e.status] = (maps.statusCounts[e.status] ?? 0) + 1
      ```
  - **1.2.** `[Sequence]` Define `sc`
    ```typescript
    const sc = e.score
    ```
  - **1.3.** `[If]` `typeofsc === 'number' && sc > 0`
    - **1.3.1.** `[Sequence]` Calls `onScored`
    - **1.3.2.** `[Sequence]` Calls `Math.min` and stores result as `bucket`
    - **1.3.3.** `[Sequence]` Assign `maps.scoreBuckets[bucket]`
      ```typescript
      maps.scoreBuckets[bucket] = (maps.scoreBuckets[bucket] ?? 0) + 1
      ```
  - **1.4.** `[Else]` Otherwise
    - **1.4.1.** `[Sequence]` Calls `onUnrated`
  - **1.5.** `[Sequence]` Define `dt`
    ```typescript
    const dt = e.completedAt || e.startedAt || e.createdAt
    ```
  - **1.6.** `[If]` `dt`
    - **1.6.1.** `[Sequence]` Define `d`
      ```typescript
      const d = new Date(dt)
      ```
    - **1.6.2.** `[If]` `!Number.isNaN(d.getTime())`
      - **1.6.2.1.** `[Sequence]` Calls `d.getUTCFullYear` and stores result as `yr`
      - **1.6.2.2.** `[Sequence]` Define `mo`
        ```typescript
        const mo = d.getUTCMonth() + 1
        ```
      - **1.6.2.3.** `[Sequence]` Assign `maps.yearActivityMap[yr]`
        ```typescript
        maps.yearActivityMap[yr] = (maps.yearActivityMap[yr] ?? 0) + 1
        ```
      - **1.6.2.4.** `[Sequence]` Define `key`, `prev`
        ```typescript
        const key = `${yr}-${String(mo).padStart(2, "0")}`
        const prev = maps.monthlyActivityMap[key]
        ```
      - **1.6.2.5.** `[Sequence]` Assign `maps.monthlyActivityMap[key]`
        ```typescript
        maps.monthlyActivityMap[key] = prev ? { ...prev, count: prev.count + 1 } : { year: yr, month: mo, count: 1 }
        ```
  - **1.7.** `[Sequence]` Define `media`
    ```typescript
    const media = (e.anime ?? e.manga ?? e.tv ?? e.movie ?? e.game ?? e.book ?? e.music) as | { genres?: Array<{ name?: string | null genre?: { name?: string | null } | null }> } ...
    ```
  - **1.8.** `[Loop]` Iterate `const g` over `media?.genres ?? []`
    - **1.8.1.** `[Sequence]` Define `name`
      ```typescript
      const name = g.genre?.name ?? g.name
      ```
    - **1.8.2.** `[If]` `!name`
    - **1.8.3.** `[Sequence]` Define `cur`
      ```typescript
      const cur = maps.genreMap[name] ?? { count: 0, scoreSum: 0, scoredCount: 0, }
      ```
    - **1.8.4.** `[If]` `typeofsc === 'number' && sc > 0`
      - **1.8.4.1.** `[Sequence]` Assign `cur.scoreSum`
        ```typescript
        cur.scoreSum += sc
        ```
    - **1.8.5.** `[Sequence]` Assign `maps.genreMap[name]`
      ```typescript
      maps.genreMap[name] = cur
      ```

#### `tallyGlobalEntryStats(allEntries)` (L5147)

- **1.** `[Sequence]` Define `totalScoreSum`, `scoredCount`, `unratedCount`, `scoresList`, `statusCounts`, `scoreBuckets`, `genreMap`, `yearActivityMap`, `monthlyActivityMap`
  ```typescript
  let totalScoreSum = 0
  let scoredCount = 0
  let unratedCount = 0
  const scoresList: number[] = []
  const statusCounts: Record<string, number> = {}
  const scoreBuckets: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, ...
  const genreMap: Record<string, { count: number; scoreSum: number; scoredCount: number }> = {}
  const yearActivityMap: Record<number, number> = {}
  const monthlyActivityMap: Record<string, { year: number; month: number; count: number }> = {}
  ```
- **2.** `[Sequence]` Calls `this.tallyGlobalEntryDetails`
- **3.** `[Return]` 
  ```json
  {
    "totalScoreSum": "<totalScoreSum>",
    "scoredCount": "<scoredCount>",
    "unratedCount": "<unratedCount>",
    "scoresList": "<scoresList>",
    "statusCounts": "<statusCounts>",
    "scoreBuckets": "<scoreBuckets>",
    "genreMap": "<genreMap>",
    "yearActivityMap": "<yearActivityMap>",
    "monthlyActivityMap": "<monthlyActivityMap>"
  }
  ```

#### `accumulateGlobalStatsEntries(data)` (L5209)

- **1.** `[Sequence]` Define `allEntries`, `totalTitles`
  ```typescript
  const allEntries = [...data.fAnime, ...data.fManga, ...data.fTv, ...data.fMovie, ...data.fGame, ...data.fBook, ...data.fMusic]
  const totalTitles = allEntries.length
  ```
- **2.** `[Sequence]` Calls `this.computeDomainMinutes` and stores result as `mins`
- **3.** `[Sequence]` Define `daysConsumed`, `daysPlanned`
  ```typescript
  const daysConsumed = Math.round(mins.totalTimeMinutes / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR
  const daysPlanned = Math.round(mins.planningCount * BOREALIS_LIST_STATS.PLANNED_ITEM_MINUTES / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR
  ```
- **4.** `[Sequence]` Calls `this.tallyGlobalEntryStats` and stores result as `{ totalScoreSum, scoredCount, unratedCount, scoresList, statusCounts, scoreBuckets, genreMap, yearActivityMap, monthlyActivityMap }`
- **5.** `[Sequence]` Define `meanScore`, `variance`, `standardDeviation`
  ```typescript
  const meanScore = scoredCount > 0 ? Math.round((totalScoreSum / scoredCount) * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR : 0
  const variance = scoredCount > 1 ? scoresList.reduce((acc, val) => acc + Math.pow(val - meanScore, 2), 0) / scoredCount : 0
  const standardDeviation = scoredCount > 1 ? Math.round(Math.sqrt(variance) * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR : 0
  ```
- **6.** `[Return]` 
  ```json
  {
    "totalTitles": "<totalTitles>",
    "...mins": "...",
    "daysConsumed": "<daysConsumed>",
    "daysPlanned": "<daysPlanned>",
    "meanScore": "<meanScore>",
    "standardDeviation": "<standardDeviation>",
    "scoredCount": "<scoredCount>",
    "statusCounts": "<statusCounts>",
    "scoreBuckets": "<scoreBuckets>",
    "unratedCount": "<unratedCount>",
    "yearActivityMap": "<yearActivityMap>",
    "monthlyActivityMap": "<monthlyActivityMap>",
    "genreMap": "<genreMap>"
  }
  ```

#### `formatGlobalMediaBreakdown(p)` (L5238)

- **1.** `[Sequence]` Define `mediaMinutesMap`
  ```typescript
  const mediaMinutesMap = [ { mediaType: "ANIME", count: p.fAnime.length, mins: p.animeMinutes }, { mediaType: "MANGA", count: p.fManga.length, mins: p.mangaMinutes }, { mediaType: "TV", count: p.fTv.length, mins: p.tvMinutes }, { mediaType: "MOVIE", count: p.fMovie.length, mins: p.movieMinutes }, { mediaType: "GAME", count: p.fGame.length, mins: p.gameMinutes }, { mediaType: "BOOK", count: p.fBook.length, mins: p.bookMinutes }, ...
  ```
- **2.** `[Return]`  — `mediaMinutesMap.map((m) => ({ mediaType: m.mediaType, count: m.count, hours: Math.round((m.mins / TIME.MINUTES_PER_HOUR) * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR, percentage: p.totalTitles > 0 ? Math.round((m.count / p.totalTitles) * BOREALIS_LIST_STATS.PERCENT_SCALE_FACTOR) / BOREALIS_LIST_STATS.PERCENT_ROUND_DIVISOR : 0, }))`

#### `formatGlobalStatsDistributions(p)` (L5272)

- **1.** `[Sequence]` Define `{ totalTitles, totalTimeMinutes, meanScore, statusCounts, scoreBuckets, unratedCount, yearActivityMap, monthlyActivityMap, genreMap }`
  ```typescript
  const { totalTitles, totalTimeMinutes, meanScore, statusCounts, scoreBuckets, unratedCount, yearActivityMap, monthlyActivityMap, genreMap } = p
  ```
- **2.** `[Sequence]` Calls `this.formatGlobalMediaBreakdown` and stores result as `mediaBreakdown`
- **3.** `[Sequence]` Define `statusDistribution`, `scoreDistribution`, `activityYearGraph`, `topGenres`
  ```typescript
  const statusDistribution = Object.entries(statusCounts).map(([name, count]) => ({ name, count, percentage: totalTitles > 0 ? Math.round((count / totalTitles) * BOREALIS_LIST_STATS.PERCENT_SCALE_FACTOR) / BOREALIS_LIST_STATS.PERCENT_ROUND_DIVISOR : 0, }))
  const scoreDistribution = { scores: Object.entries(scoreBuckets).map(([score, count]) => ({ score: Number(score), count, })), unratedCount, }
  const activityYearGraph = Object.entries(yearActivityMap).map(([year, titles]) => ({ year: Number(year), titles, meanScore, hours: Math.round((totalTimeMinutes / TIME.MINUTES_PER_HOUR) * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR, }))
  const topGenres = Object.entries(genreMap).map(([genre, data]) => ({ genre, count: data.count, meanScore: data.scoredCount > 0 ? Math.round((data.scoreSum / data.scoredCount) * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR : 0, hours: 0, })).sort((a, b) => b.count - a.count).slice(0, BOREALIS_LIST_STATS.TOP_GENRES)
  ```
- **4.** `[Sequence]` Calls `Object.values(monthlyActivityMap).sort` and stores result as `monthlyActivity`
- **5.** `[Return]` 
  ```json
  {
    "mediaBreakdown": "<mediaBreakdown>",
    "statusDistribution": "<statusDistribution>",
    "scoreDistribution": "<scoreDistribution>",
    "activityYearGraph": "<activityYearGraph>",
    "topGenres": "<topGenres>",
    "monthlyActivity": "<monthlyActivity>"
  }
  ```

#### `getGlobalListStats(userId, query)` (L5333)

- **1.** `[Sequence]` Calls `this.fetchGlobalStatsLists` and stores result as `data`
- **2.** `[Sequence]` Calls `this.accumulateGlobalStatsEntries` and stores result as `acc`
- **3.** `[Sequence]` Calls `this.formatGlobalStatsDistributions` and stores result as `distributions`
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "data": {
      "isPeriodFiltered": "<data.isPeriodFiltered>",
      "period": "<data.isPeriodFiltered ? { year: data.filterYear, quarter: data.filterQuarter, month: data.filterMonth, } : null>",
      "overview": {
        "totalTitles": "<acc.totalTitles>",
        "completedTitles": "<acc.completedTitles>",
        "planningCount": "<acc.planningCount>",
        "totalTimeMinutes": "<acc.totalTimeMinutes>",
        "daysConsumed": "<acc.daysConsumed>",
        "daysPlanned": "<acc.daysPlanned>",
        "meanScore": "<acc.meanScore>",
        "standardDeviation": "<acc.standardDeviation>",
        "scoredCount": "<acc.scoredCount>"
      },
      "...distributions": "..."
    }
  }
  ```

#### `listExportShares(userId)` (L5367)

- **1.** `[Sequence]` Database `all` on `ListExportShare` and stores it as `shares`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "shares": "<shares.map((s) => ({ id: s.id, description: s.description, mediaTypes: s.mediaTypes, createdAt: s.createdAt.toISOString(), expiresAt: s.expiresAt?.toISOString() ?? null, lastUsedAt: s.lastUsedAt?.toISOString() ?? null, ...)>"
  }
  ```

#### `createExportShare(userId, params)` (L5386)

- **1.** `[If]` `!params.password || params.password.length < BOREALIS_LIST_STATS.MIN_SHARE_PASSWORD_LENGTH`
  - **1.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Export password must be at least 4 characters'
- **2.** `[If]` `!params.mediaTypes || params.mediaTypes.length === 0`
  - **2.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Please select at least one media type to export'
- **3.** `[Sequence]` Calls `hashPassword` and stores result as `passwordHash`
- **4.** `[Sequence]` Define `expiresAt`
  ```typescript
  let expiresAt: Date | null = null
  ```
- **5.** `[If]` `params.expiresInHours && params.expiresInHours > 0`
  - **5.1.** `[Sequence]` Assign `expiresAt`
    ```typescript
    expiresAt = new Date(Date.now() + params.expiresInHours * TIME.MS_PER_HOUR)
    ```
- **6.** `[Sequence]` Database `create` on `ListExportShare` and stores it as `share`
- **7.** `[Return]` 
  ```json
  {
    "success": true,
    "shareId": "<share.id>",
    "expiresAt": "<share.expiresAt?.toISOString() ?? null>"
  }
  ```

#### `revokeExportShare(userId, shareId)` (L5425)

- **1.** `[Sequence]` Database `first` on `ListExportShare` and stores it as `share`
- **2.** `[If]` `!share`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'Export share link not found'
- **3.** `[Sequence]` Database `delete` on `ListExportShare`
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Export share link revoked successfully"
  }
  ```

#### `getAllWatchingMedia(userId, limit = BOREALIS_LIMITS.DEFAULT_LIST)` (L5446)
Get all watching / in-progress media across all 7 lists at once (excludes music).

- **1.** `[Sequence]` Calls `Math.max` and stores result as `lim`
- **2.** `[Sequence]` Define `q`
  ```typescript
  const q = { status: "IN_PROGRESS", limit: lim, sortBy: "updatedAt" as const, order: "desc" as const, }
  ```
- **3.** `[Sequence]` Calls `Promise.all` and stores result as `[animeRes, tvRes, movieRes, mangaRes, gameRes, bookRes, otherRes]`
- **4.** `[Sequence]` Define `counts`
  ```typescript
  const counts = { anime: animeRes.pagination.total, tv: tvRes.pagination.total, movie: movieRes.pagination.total, manga: mangaRes.pagination.total, game: gameRes.pagination.total, book: bookRes.pagination.total, ...
  ```
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "lists": {
      "anime": "<animeRes.items>",
      "tv": "<tvRes.items>",
      "movie": "<movieRes.items>",
      "manga": "<mangaRes.items>",
      "game": "<gameRes.items>",
      "book": "<bookRes.items>",
      "other": "<otherRes.items>"
    },
    "counts": "<counts>"
  }
  ```

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/borealis/constants.ts](../constants.md) ([[apps/borealis/constants]]) — `MATH`, `BOREALIS_MATH`, `BOREALIS_LIST_STATS`, `BOREALIS_END_OF_DAY`, `BOREALIS_LIMITS`, `BOREALIS_PROVIDERS`, `BOREALIS_TIME`, `TIME`
- [apps/borealis/lists/_base/base-list.serv.ts](./_base/base-list.serv.md) ([[apps/borealis/lists/_base/base-list.serv]]) — `BaseBorealisListService`
- [core/errors/http-errors.ts](../../../core/errors/http-errors.md) ([[core/errors/http-errors]]) — `NotFound`, `BadRequest`
- [core/utils/auth-crypto.ts](../../../core/utils/auth-crypto.md) ([[core/utils/auth-crypto]]) — `hashPassword`
- [apps/eleuthia/connections/connection-sync.queue.ts](../../eleuthia/connections/connection-sync.queue.md) ([[apps/eleuthia/connections/connection-sync.queue]]) — `ConnectionSyncQueueManager`
- [apps/eleuthia/activity/activity.serv.ts](../../eleuthia/activity/activity.serv.md) ([[apps/eleuthia/activity/activity.serv]]) — `ActivityServ`, `normalizeDisplayScore`
- [apps/eleuthia/activity/activity.serv.ts](../../eleuthia/activity/activity.serv.md) ([[apps/eleuthia/activity/activity.serv]]) — `ActivityDiffChange`, `MediaListAction`
- [apps/eleuthia/users/users.serv.ts](../../eleuthia/users/users.serv.md) ([[apps/eleuthia/users/users.serv]]) — `EleuthiaUsersServ`
- [apps/borealis/_shared/media-stats.serv.ts](../_shared/media-stats.serv.md) ([[apps/borealis/_shared/media-stats.serv]]) — `MediaStatsServ`
- [apps/borealis/lists/user-stats.serv.ts](./user-stats.serv.md) ([[apps/borealis/lists/user-stats.serv]]) — `mediaStatsService`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`, `countOf`, `and`, `or`, `normalizeListStatus`
- `@NamelessLiberty/db` — `MediaType`, `ListStatus`

### Called By / Imported By
- [apps/borealis/lists/lists.ctrl.ts](./lists.ctrl.md) ([[apps/borealis/lists/lists.ctrl]]) — `BorealisListsServ`
- [apps/eleuthia/connections/connections.serv.ts](../../eleuthia/connections/connections.serv.md) ([[apps/eleuthia/connections/connections.serv]]) — `BorealisListsServ`
