# user-stats.serv.ts

- **Source**: [`apps/borealis/lists/user-stats.serv.ts`](../../../../../../../apps/elysia/src/apps/borealis/lists/user-stats.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `MediaStatsService extends BaseMediaStatsService`

## Exported Types, Methods & Algorithms

### `interface PeriodFilter` (L6)

### `interface ScoreDistributionItem` (L12)

### `interface DistributionItem` (L17)

### `interface YearGraphItem` (L23)

### `interface LengthBucketItem` (L30)

### `interface TopGenreItem` (L36)

### `interface TopCreatorItem` (L43)

### `interface MonthlyActivityItem` (L49)

### `interface WeeklyActivityItem` (L55)

### `interface DayOfWeekItem` (L61)

### `interface RewindHighlights` (L67)

### `interface MediaStatsResponse` (L81)

### `interface CombinedStatsResponse` (L118)

### `function normalizeScoreTo10` (L207)

- **1.** `[If]` `s === null || s === undefined || s <= 0`
  - **1.1.** `[Return]`  — `null`
- **2.** `[Sequence]` Define `normalized`
  ```typescript
  const normalized = s > 10 ? s / 10 : s
  ```
- **3.** `[Return]`  — `Math.min(10, Math.max(0.1, Math.round(normalized * 100) / 100))`

### `class MediaStatsService` extends `BaseMediaStatsService` (L316)

#### `constructor()` (L319)

- _No executable statements_

#### `getInstance()`: `MediaStatsService` (L323)

- **1.** `[If]` `!MediaStatsService.instance`
  - **1.1.** `[Sequence]` Assign `MediaStatsService.instance`
    ```typescript
    MediaStatsService.instance = new MediaStatsService()
    ```
- **2.** `[Return]`  — `MediaStatsService.instance`

#### `buildStatsCacheKey(userId, domain, isOwner, period)`: `Promise<string>` (L330)

- **1.** `[Sequence]` Cache `get` -> `ver`
- **2.** `[Return]`  — ``iris:stats:v${typeof ver === "number" ? ver : 0}:${userId}:${domain}:${period?.year ?? "all"}:${period?.quarter ?? "all"}:${period?.month ?? "all"}:${isOwner ? "1" : "0"}``

#### `getAnimeStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L343)
Calculates comprehensive stats for user's anime list.

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, async () => { const { start, end } = resolveDateRange(period) const isPeriodFiltered = Boolean(start || end) let q = prisma.orm.public.AnimeList.where({ userId }) if (!isOwner) { q = q.where({ private: false }) ..., STATS_CACHE_TTL_SECONDS)`

#### `getMangaStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L797)
Calculates comprehensive stats for user's manga list. Rates: 7m Manga, 4m Manhwa, 20m Light Novel / ch; 1.5h Manga, 1h Manhwa, 3h Light Novel / vol.

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, async () => { const { start, end } = resolveDateRange(period) const isPeriodFiltered = Boolean(start || end) let q = prisma.orm.public.MangaList.where({ userId }) if (!isOwner) { q = q.where({ private: false }) ..., STATS_CACHE_TTL_SECONDS)`

#### `getMovieStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L1257)
Calculates comprehensive stats for user's movie list.

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, async () => { const { start, end } = resolveDateRange(period) const isPeriodFiltered = Boolean(start || end) let q = prisma.orm.public.MovieList.where({ userId }) if (!isOwner) { q = q.where({ private: false }) ..., STATS_CACHE_TTL_SECONDS)`

#### `getTvStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L1600)
Calculates comprehensive stats for user's tv list.

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, async () => { const { start, end } = resolveDateRange(period) const isPeriodFiltered = Boolean(start || end) let q = prisma.orm.public.TvList.where({ userId }) if (!isOwner) { q = q.where({ private: false }) ..., STATS_CACHE_TTL_SECONDS)`

#### `getGameStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L1951)
Calculates comprehensive stats for user's game list.

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, async () => { const { start, end } = resolveDateRange(period) const isPeriodFiltered = Boolean(start || end) let q = prisma.orm.public.GameList.where({ userId }) if (!isOwner) { q = q.where({ private: false }) ..., STATS_CACHE_TTL_SECONDS)`

#### `getBookStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L2288)
Calculates comprehensive stats for user's book list.

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, async () => { const { start, end } = resolveDateRange(period) const isPeriodFiltered = Boolean(start || end) let q = prisma.orm.public.BookList.where({ userId }) if (!isOwner) { q = q.where({ private: false }) ..., STATS_CACHE_TTL_SECONDS)`

#### `getMusicStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L2633)
Calculates comprehensive stats for user's music list.

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, async () => { const { start, end } = resolveDateRange(period) const isPeriodFiltered = Boolean(start || end) let q = prisma.orm.public.MusicList.where({ userId }) if (!isOwner) { q = q.where({ private: false }) ..., STATS_CACHE_TTL_SECONDS)`

#### `getOtherStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L2786)
Calculates comprehensive stats for user's Other list.

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, async () => { let q = prisma.orm.public.OtherList.where({ userId }) if (!isOwner) { q = q.where({ private: false }) } const entries: any[] = await q ..., STATS_CACHE_TTL_SECONDS)`

#### `getCombinedStats(userId, isOwner, period)`: `Promise<CombinedStatsResponse>` (L3188)
Calculates overarching combined stats across all 8 media types.

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, async () => { const [anime, manga, movie, tv, game, book, music, other] = await Promise.all([ this.getAnimeStats(userId, isOwner, period), this.getMangaStats(userId, isOwner, period), this.getMovieStats(userId, isOwner, period), this.getTvStats(userId, isOwner, period), ..., STATS_CACHE_TTL_SECONDS)`

#### `invalidateUserStats(userId)`: `Promise<void>` (L3504)
Invalidate stats cache for a user.

- **1.** `[Sequence]` Define `verKey`
  ```typescript
  const verKey = `iris:stats:ver:${userId}`
  ```
- **2.** `[Sequence]` Cache `get` -> `current`
- **3.** `[Sequence]` Cache `set`

### `const mediaStatsService` (L3515)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/borealis/lists/_base/base-stats.serv.ts](./_base/base-stats.serv.md) ([[apps/borealis/lists/_base/base-stats.serv]]) — `BaseMediaStatsService`
- [apps/borealis/constants.ts](../constants.md) ([[apps/borealis/constants]]) — `BOREALIS_MATH`, `BOREALIS_TIME`, `TIME`
- [core/utils/cache.ts](../../../core/utils/cache.md) ([[core/utils/cache]]) — `cache`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`

### Called By / Imported By
- [apps/borealis/lists/lists.serv.ts](./lists.serv.md) ([[apps/borealis/lists/lists.serv]]) — `mediaStatsService`
