# calendar.serv.ts

- **Source**: [`apps/borealis/calendar/calendar.serv.ts`](../../../../../../../apps/elysia/src/apps/borealis/calendar/calendar.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `BorealisCalendarServ extends BaseService`

## Exported Types, Methods & Algorithms

### `interface CalendarQuery` (L7)

### `type CalendarMediaType` (L14)

### `interface CalendarItem` (L16)

### `interface CalendarResponse` (L36)

### `class BorealisCalendarServ` extends `BaseService` (L70)

#### `resolveReleaseDate(releaseDate, year, month, day)`: `Date | null` (L71)

- **1.** `[If]` `releaseDate`
  - **1.1.** `[Return]`  — `toDate(releaseDate)`
- **2.** `[If]` `!year`
  - **2.1.** `[Return]`  — `null`
- **3.** `[Return]`  — `new Date(Date.UTC(year, (month || 1) - 1, day || 1))`

#### `isInRange(d, start, end)`: `d is Date` (L77)

- **1.** `[Return]`  — `d !== null && d >= start && d <= end`

#### `fetchUserListIds(currentUserId, isRequested)`: `Promise<Record<CalendarMediaType, Set<number>>>` (L81)

- **1.** `[If]` `!currentUserId`
  - **1.1.** `[Return]` 
    ```json
    {
      "anime": "<new Set()>",
      "manga": "<new Set()>",
      "game": "<new Set()>",
      "book": "<new Set()>",
      "movie": "<new Set()>",
      "tv": "<new Set()>",
      "music": "<new Set()>"
    }
    ```
- **2.** `[Sequence]` Database `all` on `AnimeList` and stores it as `[anime, manga, game, book, movie, tv, music]`
- **3.** `[Return]` 
  ```json
  {
    "anime": "<anime>",
    "manga": "<manga>",
    "game": "<game>",
    "book": "<book>",
    "movie": "<movie>",
    "tv": "<tv>",
    "music": "<music>"
  }
  ```

#### `fetchAnimeItems(ctx)`: `Promise<CalendarItem[]>` (L140)

- **1.** `[If]` `ctx.onlyInLists && ctx.userIds.size === 0`
  - **1.1.** `[Return]`  — `[]`
- **2.** `[Sequence]` Database `query` on `AnimeAiringSchedule` and stores it as `q`
- **3.** `[If]` `ctx.onlyInLists && ctx.currentUserId`
  - **3.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((s) => s.animeId.in(Array.from(ctx.userIds)))
    ```
- **4.** `[Sequence]` Calls `q.include('anime', (a) => a.select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "format", "status")).orderBy((s) => s.airingAt.asc()).limit(BOREALIS_LIMITS.CALENDAR_ITEMS).all` and stores result as `schedules`
- **5.** `[Return]`  — `schedules.filter((s) => Boolean(s.anime)).map((s) => ({ id: `anime-${s.id}`, mediaType: "anime" as const, mediaId: s.anime!.id, title: s.anime!.titlePrimary, titleSecondary: s.anime!.titleSecondary, titleNative: s.anime!.titleNative, ...)`

#### `fetchMangaItems(ctx)`: `Promise<CalendarItem[]>` (L172)

- **1.** `[If]` `ctx.onlyInLists && ctx.userIds.size === 0`
  - **1.1.** `[Return]`  — `[]`
- **2.** `[Sequence]` Database `query` on `Manga` and stores it as `q`
- **3.** `[If]` `ctx.onlyInLists && ctx.currentUserId`
  - **3.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.id.in(Array.from(ctx.userIds)))
    ```
- **4.** `[Sequence]` Calls `q.select('id', 'titlePrimary', 'titleSecondary', ...).limit(BOREALIS_LIMITS.CALENDAR_ITEMS).all` and stores result as `list`
- **5.** `[Sequence]` Define `items`
  ```typescript
  const items: CalendarItem[] = []
  ```
- **6.** `[Loop]` Iterate `const manga` over `list`
  - **6.1.** `[Sequence]` Calls `ctx.userIds.has` and stores result as `inUserList`
  - **6.2.** `[Sequence]` Calls `this.resolveReleaseDate` and stores result as `startD`
  - **6.3.** `[If]` `this.isInRange(startD, ctx.validStart, ctx.validEnd)`
  - **6.4.** `[Sequence]` Calls `this.resolveReleaseDate` and stores result as `endD`
  - **6.5.** `[If]` `this.isInRange(endD, ctx.validStart, ctx.validEnd)`
- **7.** `[Return]`  — `items`

#### `fetchGameItems(ctx)`: `Promise<CalendarItem[]>` (L228)

- **1.** `[If]` `ctx.onlyInLists && ctx.userIds.size === 0`
  - **1.1.** `[Return]`  — `[]`
- **2.** `[Sequence]` Database `query` on `Game` and stores it as `q`
- **3.** `[If]` `ctx.onlyInLists && ctx.currentUserId`
  - **3.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((g) => g.id.in(Array.from(ctx.userIds)))
    ```
- **4.** `[Sequence]` Calls `q.select('id', 'titlePrimary', 'titleSecondary', ...).limit(BOREALIS_LIMITS.CALENDAR_ITEMS).all` and stores result as `list`
- **5.** `[Sequence]` Define `items`
  ```typescript
  const items: CalendarItem[] = []
  ```
- **6.** `[Loop]` Iterate `const game` over `list`
  - **6.1.** `[Sequence]` Calls `this.resolveReleaseDate` and stores result as `rDate`
  - **6.2.** `[If]` `!this.isInRange(rDate, ctx.validStart, ctx.validEnd)`
  - **6.3.** `[Sequence]` Define `platforms`
    ```typescript
    const platforms = game.platforms as string[] | null
    ```
- **7.** `[Return]`  — `items`

#### `fetchBookItems(ctx)`: `Promise<CalendarItem[]>` (L262)

- **1.** `[If]` `ctx.onlyInLists && ctx.userIds.size === 0`
  - **1.1.** `[Return]`  — `[]`
- **2.** `[Sequence]` Database `query` on `Book` and stores it as `q`
- **3.** `[If]` `ctx.onlyInLists && ctx.currentUserId`
  - **3.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((b) => b.id.in(Array.from(ctx.userIds)))
    ```
- **4.** `[Sequence]` Calls `q.select('id', 'titlePrimary', 'titleSecondary', ...).limit(BOREALIS_LIMITS.CALENDAR_ITEMS).all` and stores result as `list`
- **5.** `[Sequence]` Define `items`
  ```typescript
  const items: CalendarItem[] = []
  ```
- **6.** `[Loop]` Iterate `const book` over `list`
  - **6.1.** `[Sequence]` Calls `this.resolveReleaseDate` and stores result as `rDate`
  - **6.2.** `[If]` `!this.isInRange(rDate, ctx.validStart, ctx.validEnd)`
  - **6.3.** `[Sequence]` Define `authors`
    ```typescript
    const authors = book.authors as string[] | null
    ```
- **7.** `[Return]`  — `items`

#### `fetchMovieItems(ctx)`: `Promise<CalendarItem[]>` (L295)

- **1.** `[If]` `ctx.onlyInLists && ctx.userIds.size === 0`
  - **1.1.** `[Return]`  — `[]`
- **2.** `[Sequence]` Database `query` on `Movie` and stores it as `q`
- **3.** `[If]` `ctx.onlyInLists && ctx.currentUserId`
  - **3.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.id.in(Array.from(ctx.userIds)))
    ```
- **4.** `[Sequence]` Calls `q.select('id', 'titlePrimary', 'titleSecondary', ...).limit(BOREALIS_LIMITS.CALENDAR_ITEMS).all` and stores result as `list`
- **5.** `[Sequence]` Define `items`
  ```typescript
  const items: CalendarItem[] = []
  ```
- **6.** `[Loop]` Iterate `const movie` over `list`
  - **6.1.** `[Sequence]` Calls `this.resolveReleaseDate` and stores result as `rDate`
  - **6.2.** `[If]` `!this.isInRange(rDate, ctx.validStart, ctx.validEnd)`
- **7.** `[Return]`  — `items`

#### `fetchTvItems(ctx)`: `Promise<CalendarItem[]>` (L325)

- **1.** `[If]` `ctx.onlyInLists && ctx.userIds.size === 0`
  - **1.1.** `[Return]`  — `[]`
- **2.** `[Sequence]` Database `query` on `TvEpisode` and stores it as `q`
- **3.** `[If]` `ctx.onlyInLists && ctx.currentUserId`
  - **3.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((e) => e.tvId.in(Array.from(ctx.userIds)))
    ```
- **4.** `[Sequence]` Calls `q.include('tv', (t) => t.select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "status")).include('season', (s) => s.select("seasonNumber", "titlePrimary")).orderBy((e) => e.airDate.asc()).limit(BOREALIS_LIMITS.CALENDAR_ITEMS).all` and stores result as `episodes`
- **5.** `[Sequence]` Define `items`
  ```typescript
  const items: CalendarItem[] = []
  ```
- **6.** `[Loop]` Iterate `const ep` over `episodes`
  - **6.1.** `[If]` `!ep.tv || !ep.airDate`
  - **6.2.** `[Sequence]` Define `seasonNum`
    ```typescript
    const seasonNum = ep.seasonNumber ?? ep.season?.seasonNumber ?? 1
    ```
- **7.** `[Return]`  — `items`

#### `fetchMusicItems(ctx)`: `Promise<CalendarItem[]>` (L363)

- **1.** `[If]` `ctx.onlyInLists && ctx.userIds.size === 0`
  - **1.1.** `[Return]`  — `[]`
- **2.** `[Sequence]` Database `query` on `Music` and stores it as `q`
- **3.** `[If]` `ctx.onlyInLists && ctx.currentUserId`
  - **3.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.id.in(Array.from(ctx.userIds)))
    ```
- **4.** `[Sequence]` Calls `q.select('id', 'titlePrimary', 'titleSecondary', ...).limit(BOREALIS_LIMITS.CALENDAR_ITEMS).all` and stores result as `list`
- **5.** `[Sequence]` Define `items`
  ```typescript
  const items: CalendarItem[] = []
  ```
- **6.** `[Loop]` Iterate `const music` over `list`
  - **6.1.** `[Sequence]` Calls `this.resolveReleaseDate` and stores result as `rDate`
  - **6.2.** `[If]` `!this.isInRange(rDate, ctx.validStart, ctx.validEnd)`
  - **6.3.** `[Sequence]` Define `typeLabel`
    ```typescript
    const typeLabel = music.type === "ALBUM" ? "Album" : "Track"
    ```
- **7.** `[Return]`  — `items`

#### `buildCalendar(validStart, validEnd, isRequested, onlyInLists, currentUserId)`: `Promise<CalendarResponse>` (L392)

- **1.** `[Sequence]` Calls `validStart.getUTCFullYear` and stores result as `startYear`
- **2.** `[Sequence]` Calls `validEnd.getUTCFullYear` and stores result as `endYear`
- **3.** `[Sequence]` Calls `this.fetchUserListIds` and stores result as `userLists`
- **4.** `[Sequence]` Define `makeCtx`
  ```typescript
  const makeCtx = (type: CalendarMediaType): CalendarFetchCtx => ({ validStart, validEnd, startYear, endYear, onlyInLists, currentUserId, ...
  ```
- **5.** `[Sequence]` Calls `Promise.all` and stores result as `batches`
- **6.** `[Sequence]` Calls `batches.flat().sort` and stores result as `calendarItems`
- **7.** `[Sequence]` Define `counts`
  ```typescript
  const counts: Record<string, number> = { anime: 0, manga: 0, movie: 0, tv: 0, game: 0, book: 0, ...
  ```
- **8.** `[Loop]` Iterate `const item` over `calendarItems`
  - **8.1.** `[Sequence]` Assign `counts[item.mediaType]`
    ```typescript
    counts[item.mediaType] = (counts[item.mediaType] || 0) + 1
    ```
- **9.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<calendarItems>",
    "meta": {
      "start": "<validStart.toISOString()>",
      "end": "<validEnd.toISOString()>",
      "total": "<calendarItems.length>",
      "counts": "<counts>"
    }
  }
  ```

#### `getCalendar(query, currentUserId)`: `Promise<CalendarResponse>` (L443)

- **1.** `[Sequence]` Define `now`, `defaultStart`, `defaultEnd`, `startDate`, `endDate`, `validStart`, `validEnd`
  ```typescript
  const now = new Date()
  const defaultStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0))
  const defaultEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, BOREALIS_END_OF_DAY.HOUR, BOREALIS_END_OF_DAY.MINUTE, BOREALIS_END_OF_DAY.SECOND, BOREALIS_END_OF_DAY.MS))
  const startDate = query.start ? new Date(query.start) : defaultStart
  const endDate = query.end ? new Date(query.end) : defaultEnd
  const validStart = Number.isNaN(startDate.getTime()) ? defaultStart : startDate
  const validEnd = Number.isNaN(endDate.getTime()) ? defaultEnd : endDate
  ```
- **2.** `[If]` `query.end && /^\d{4}-\d{2}-\d{2}$/.test(query.end.trim())`
  - **2.1.** `[Sequence]` Calls `validEnd.setUTCHours`
- **3.** `[Sequence]` Define `requestedTypes`
  ```typescript
  let requestedTypes: Set<CalendarMediaType> | null = null
  ```
- **4.** `[If]` `query.types && query.types.trim().length > 0`
  - **4.1.** `[Sequence]` Define `parsed`
    ```typescript
    const parsed = query.types.split(',').map((t) => TYPE_ALIAS_MAP[t.trim().toLowerCase()]).filter((t): t is CalendarMediaType => Boolean(t))
    ```
  - **4.2.** `[If]` `parsed.length > 0`
    - **4.2.1.** `[Sequence]` Assign `requestedTypes`
      ```typescript
      requestedTypes = new Set(parsed)
      ```
- **5.** `[Sequence]` Define `isRequested`, `onlyInLists`, `typesKey`, `cacheKey`
  ```typescript
  const isRequested = (type: CalendarMediaType) => !requestedTypes || requestedTypes.has(type)
  const onlyInLists = query.onlyInLists === true || query.onlyInLists === 'true'
  const typesKey = requestedTypes ? Array.from(requestedTypes).sort().join(",") : "all"
  const cacheKey = onlyInLists && currentUserId ? `borealis:calendar:u:${currentUserId}:${validStart.toISOString()}:${validEnd.toISOString()}:${typesKey}` : `borealis:calendar:public:${validStart.toISOString()}:${validEnd.toISOString()}:${typesKey}`
  ```
- **6.** `[Return]`  — `await cache.getOrSet(cacheKey, () => this.buildCalendar(validStart, validEnd, isRequested, onlyInLists, currentUserId), CACHE_TTL.ONE_DAY_SECONDS)`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/borealis/constants.ts](../constants.md) ([[apps/borealis/constants]]) — `BOREALIS_LIMITS`, `BOREALIS_END_OF_DAY`
- [constants.ts](../../../constants.md) ([[constants]]) — `CACHE_TTL`
- [core/base/base.serv.ts](../../../core/base/base.serv.md) ([[core/base/base.serv]]) — `BaseService`
- [core/utils/cache.ts](../../../core/utils/cache.md) ([[core/utils/cache]]) — `cache`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`, `and`, `or`, `toDate`

### Called By / Imported By
- [apps/borealis/calendar/calendar.ctrl.ts](./calendar.ctrl.md) ([[apps/borealis/calendar/calendar.ctrl]]) — `BorealisCalendarServ`
