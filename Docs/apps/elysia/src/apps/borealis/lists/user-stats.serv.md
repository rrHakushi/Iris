# user-stats.serv.ts

- **Source**: [`apps/borealis/lists/user-stats.serv.ts`](../../../../../../../apps/elysia/src/apps/borealis/lists/user-stats.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `MediaStatsService extends BaseMediaStatsService`

## Exported Types, Methods & Algorithms

### `interface PeriodFilter` (L7)

### `interface ScoreDistributionItem` (L13)

### `interface DistributionItem` (L18)

### `interface YearGraphItem` (L24)

### `interface LengthBucketItem` (L31)

### `interface TopGenreItem` (L37)

### `interface TopCreatorItem` (L44)

### `interface MonthlyActivityItem` (L50)

### `interface WeeklyActivityItem` (L56)

### `interface DayOfWeekItem` (L62)

### `interface RewindHighlights` (L68)

### `interface MediaStatsResponse` (L82)

### `interface CombinedStatsResponse` (L119)

### `function normalizeScoreTo10` (L195)

- **1.** `[If]` `s === null || s === undefined || s <= 0`
  - **1.1.** `[Return]`  — `null`
- **2.** `[Sequence]` Define `normalized`
  ```typescript
  const normalized = s > MATH.SCORE_SCALE_MAX ? s / MATH.SCORE_SCALE_MAX : s
  ```
- **3.** `[Return]`  — `Math.min(MATH.SCORE_SCALE_MAX, Math.max(BOREALIS_USER_STATS.MIN_NORMALIZED_SCORE, Math.round(normalized * MATH.PERCENT) / MATH.PERCENT))`

### `class MediaStatsService` extends `BaseMediaStatsService` (L465)

#### `constructor()` (L468)

- _No executable statements_

#### `getInstance()`: `MediaStatsService` (L472)

- **1.** `[If]` `!MediaStatsService.instance`
  - **1.1.** `[Sequence]` Assign `MediaStatsService.instance`
    ```typescript
    MediaStatsService.instance = new MediaStatsService()
    ```
- **2.** `[Return]`  — `MediaStatsService.instance`

#### `buildStatsCacheKey(userId, domain, isOwner, period)`: `Promise<string>` (L479)

- **1.** `[Sequence]` Cache `get` -> `ver`
- **2.** `[Return]`  — ``iris:stats:v${typeof ver === "number" ? ver : 0}:${userId}:${domain}:${period?.year ?? "all"}:${period?.quarter ?? "all"}:${period?.month ?? "all"}:${isOwner ? "1" : "0"}``

#### `fetchAnimeStatsEntries(userId, isOwner, period)` (L487)
Calculates comprehensive stats for user's anime list.

- **1.** `[Sequence]` Calls `resolveDateRange` and stores result as `{ start, end }`
- **2.** `[Sequence]` Calls `Boolean` and stores result as `isPeriodFiltered`
- **3.** `[Sequence]` Database `query` on `AnimeList` and stores it as `q`
- **4.** `[If]` `!isOwner`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ private: false })
    ```
- **5.** `[Sequence]` Calls `q.include('anime', (a) => a .select("id", "titlePrimary", "coverImage", "episodeCount", "episodeDuration", "format", "countryOfOrigin", "startDateYear") .include("genres", (g) => g.include("genre", (ge) => ge.select("name"))) .include("studios", (s) => s.include("studio", (st) => st.select("name")))).all` and stores result as `entries`
- **6.** `[Sequence]` Define `filteredEntries`
  ```typescript
  const filteredEntries = isPeriodFiltered ? entries.filter((e) => { const d = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt) return isDateInRange(d, start, end) }) : entries
  ```
- **7.** `[Return]` 
  ```json
  {
    "isPeriodFiltered": "<isPeriodFiltered>",
    "filteredEntries": "<filteredEntries>"
  }
  ```

#### `initAnimeAcc()` (L514)

- **1.** `[Sequence]` Define `completedCount`, `watchingCount`, `planningCount`, `onHoldCount`, `droppedCount`, `totalEpisodesWatched`, `totalTimeMinutes`, `plannedMinutes`, `scores`, `allScores`, `formatCounts`, `statusCounts`, `countryCounts`, `releaseYearMap`, `activityYearMap`, `genreMap`, `studioMap`, `monthlyActivityMap`, `weeklyActivityMap`, `dayOfWeekMap`, `lengthBuckets`
  ```typescript
  const completedCount = 0
  const watchingCount = 0
  const planningCount = 0
  const onHoldCount = 0
  const droppedCount = 0
  const totalEpisodesWatched = 0
  const totalTimeMinutes = 0
  const plannedMinutes = 0
  const scores: number[] = []
  const allScores: (number | null)[] = []
  const formatCounts: Record<string, number> = {}
  const statusCounts: Record<string, number> = {}
  const countryCounts: Record<string, number> = {}
  const releaseYearMap: Record<number, { titles: number; scores: number[]; minutes: number }> = {}
  const activityYearMap: Record<number, { titles: number; scores: number[]; minutes: number }> = {}
  const genreMap: Record<string, { count: number; scores: number[]; minutes: number }> = {}
  const studioMap: Record<string, { count: number; scores: number[] }> = {}
  const monthlyActivityMap: Record<string, number> = {}
  const weeklyActivityMap: Record<string, number> = {}
  const dayOfWeekMap: Record<number, number> = {}
  const lengthBuckets: Record<string, number> = { "Movie / Special (1 ep)": 0, "Short (2–13 eps)": 0, "Standard (14–26 eps)": 0, "Long (27–52 eps)": 0, "Massive (53+ eps)": 0, }
  ```
- **2.** `[Return]` 
  ```json
  {
    "completedCount": "<completedCount>",
    "watchingCount": "<watchingCount>",
    "planningCount": "<planningCount>",
    "onHoldCount": "<onHoldCount>",
    "droppedCount": "<droppedCount>",
    "totalEpisodesWatched": "<totalEpisodesWatched>",
    "totalTimeMinutes": "<totalTimeMinutes>",
    "plannedMinutes": "<plannedMinutes>",
    "scores": "<scores>",
    "allScores": "<allScores>",
    "formatCounts": "<formatCounts>",
    "statusCounts": "<statusCounts>",
    "countryCounts": "<countryCounts>",
    "releaseYearMap": "<releaseYearMap>",
    "activityYearMap": "<activityYearMap>",
    "genreMap": "<genreMap>",
    "studioMap": "<studioMap>",
    "monthlyActivityMap": "<monthlyActivityMap>",
    "weeklyActivityMap": "<weeklyActivityMap>",
    "dayOfWeekMap": "<dayOfWeekMap>",
    "lengthBuckets": "<lengthBuckets>"
  }
  ```

#### `stepAnimeAcc(e, acc)` (L570)

- **1.** `[Sequence]` Define `status`
  ```typescript
  const status = e.status
  ```
- **2.** `[Sequence]` Assign `acc.statusCounts[status]`
  ```typescript
  acc.statusCounts[status] = (acc.statusCounts[status] ?? 0) + 1
  ```
- **3.** `[If]` `status === 'COMPLETED'`
- **4.** `[Else]` Otherwise
  - **4.1.** `[If]` `status === 'IN_PROGRESS'`
  - **4.2.** `[Else]` Otherwise
    - **4.2.1.** `[If]` `status === 'PLANNED'`
    - **4.2.2.** `[Else]` Otherwise
      - **4.2.2.1.** `[If]` `status === 'ON_HOLD'`
      - **4.2.2.2.** `[Else]` Otherwise
        - **4.2.2.2.1.** `[If]` `status === 'DROPPED'`
- **5.** `[Sequence]` Define `progress`, `rewatched`
  ```typescript
  const progress = e.progress || 0
  const rewatched = e.rewatched || 0
  ```
- **6.** `[Sequence]` Assign `acc.totalEpisodesWatched`
  ```typescript
  acc.totalEpisodesWatched += progress * (rewatched + 1)
  ```
- **7.** `[Sequence]` Define `anime`, `duration`, `entryWatchedMinutes`
  ```typescript
  const anime = e.anime
  const duration = anime?.episodeDuration && anime.episodeDuration > 0 ? anime.episodeDuration : anime?.format === "MOVIE" ? BOREALIS_TIME.DEFAULT_MOVIE_MINUTES : BOREALIS_TIME.DEFAULT_ANIME_EPISODE_MINUTES
  const entryWatchedMinutes = progress * duration * rewatched + 1
  ```
- **8.** `[Sequence]` Assign `acc.totalTimeMinutes`
  ```typescript
  acc.totalTimeMinutes += entryWatchedMinutes
  ```
- **9.** `[If]` `status === 'PLANNED' || status === 'IN_PROGRESS'`
  - **9.1.** `[Sequence]` Define `totalEps`
    ```typescript
    const totalEps = anime?.episodeCount || progress
    ```
  - **9.2.** `[Sequence]` Calls `Math.max` and stores result as `remaining`
  - **9.3.** `[Sequence]` Assign `acc.plannedMinutes`
    ```typescript
    acc.plannedMinutes += remaining * duration
    ```
- **10.** `[If]` `typeofe.score === 'number' && e.score > 0`
- **11.** `[Sequence]` Define `fmt`
  ```typescript
  const fmt = anime?.format || 'UNKNOWN'
  ```
- **12.** `[Sequence]` Assign `acc.formatCounts[fmt]`
  ```typescript
  acc.formatCounts[fmt] = (acc.formatCounts[fmt] ?? 0) + 1
  ```
- **13.** `[Sequence]` Define `country`
  ```typescript
  const country = anime?.countryOfOrigin || 'JP'
  ```
- **14.** `[Sequence]` Assign `acc.countryCounts[country]`
  ```typescript
  acc.countryCounts[country] = (acc.countryCounts[country] ?? 0) + 1
  ```
- **15.** `[Sequence]` Define `totalEps`
  ```typescript
  const totalEps = anime?.episodeCount || progress || 1
  ```
- **16.** `[If]` `totalEps <= 1`
  - **16.1.** `[Sequence]` Assign `acc.lengthBuckets['Movie / Special (1 ep)']`
    ```typescript
    acc.lengthBuckets["Movie / Special (1 ep)"] = (acc.lengthBuckets["Movie / Special (1 ep)"] ?? 0) + 1
    ```
- **17.** `[Else]` Otherwise
  - **17.1.** `[If]` `totalEps <= BOREALIS_LIST_STATS.ANIME_SHORT_EPISODES`
    - **17.1.1.** `[Sequence]` Assign `acc.lengthBuckets['Short (2–13 eps)']`
      ```typescript
      acc.lengthBuckets["Short (2–13 eps)"] = (acc.lengthBuckets["Short (2–13 eps)"] ?? 0) + 1
      ```
  - **17.2.** `[Else]` Otherwise
    - **17.2.1.** `[If]` `totalEps <= BOREALIS_LIST_STATS.ANIME_MEDIUM_EPISODES`
      - **17.2.1.1.** `[Sequence]` Assign `acc.lengthBuckets['Standard (14–26 eps)']`
        ```typescript
        acc.lengthBuckets["Standard (14–26 eps)"] = (acc.lengthBuckets["Standard (14–26 eps)"] ?? 0) + 1
        ```
    - **17.2.2.** `[Else]` Otherwise
      - **17.2.2.1.** `[If]` `totalEps <= BOREALIS_TIME.WEEKS_PER_YEAR`
        - **17.2.2.1.1.** `[Sequence]` Assign `acc.lengthBuckets['Long (27–52 eps)']`
          ```typescript
          acc.lengthBuckets["Long (27–52 eps)"] = (acc.lengthBuckets["Long (27–52 eps)"] ?? 0) + 1
          ```
      - **17.2.2.2.** `[Else]` Otherwise
        - **17.2.2.2.1.** `[Sequence]` Assign `acc.lengthBuckets['Massive (53+ eps)']`
          ```typescript
          acc.lengthBuckets["Massive (53+ eps)"] = (acc.lengthBuckets["Massive (53+ eps)"] ?? 0) + 1
          ```
- **18.** `[Sequence]` Calls `resolveEntryDate` and stores result as `entryDate`
- **19.** `[Sequence]` Calls `recordActivityBuckets`
- **20.** `[Sequence]` Calls `Array.from` and stores result as `studioNames`
- **21.** `[Sequence]` Calls `recordGenreAndCreatorMaps`

#### `accumulateAnimeStats(filteredEntries)` (L646)

- **1.** `[Sequence]` Calls `this.initAnimeAcc` and stores result as `acc`
- **2.** `[Loop]` Iterate `const e` over `filteredEntries`
  - **2.1.** `[Sequence]` Calls `this.stepAnimeAcc`
- **3.** `[Return]`  — `acc`

#### `computeAnimeStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L654)

- **1.** `[Sequence]` Calls `this.fetchAnimeStatsEntries` and stores result as `{ isPeriodFiltered, filteredEntries }`
- **2.** `[Sequence]` Calls `this.accumulateAnimeStats` and stores result as `{ completedCount, watchingCount, planningCount, onHoldCount, droppedCount, totalEpisodesWatched, ...`
- **3.** `[Sequence]` Calls `calculateMeanAndStdDev` and stores result as `{ mean, stdDev }`
- **4.** `[Sequence]` Calls `buildScoreDistribution` and stores result as `scoreDist`
- **5.** `[Sequence]` Define `totalCount`
  ```typescript
  const totalCount = filteredEntries.length
  ```
- **6.** `[Sequence]` Calls `formatYearGraph` and stores result as `releaseYearGraph`
- **7.** `[Sequence]` Calls `formatYearGraph` and stores result as `activityYearGraph`
- **8.** `[Sequence]` Calls `formatTopGenres` and stores result as `topGenres`
- **9.** `[Sequence]` Calls `formatTopCreators` and stores result as `topCreators`
- **10.** `[Sequence]` Calls `formatMonthlyActivity` and stores result as `monthlyActivity`
- **11.** `[Sequence]` Calls `buildWeeklyAndDailyActivity` and stores result as `{ weeklyActivity, dayOfWeekActivity }`
- **12.** `[Sequence]` Define `rewindHighlights`
  ```typescript
  const rewindHighlights = isPeriodFiltered ? buildPeriodRewind(filteredEntries, monthlyActivityMap, (e) => ({ id: e.anime?.id ?? e.animeId, title: e.anime?.titlePrimary ?? "Unknown", coverImage: e.anime?.coverImage ?? null, })) : undefined
  ```
- **13.** `[Return]` 
  ```json
  {
    "mediaType": "anime",
    "isPeriodFiltered": "<isPeriodFiltered>",
    "period": "<period>",
    "overview": {
      "totalCount": "<totalCount>",
      "completedCount": "<completedCount>",
      "currentCount": "<watchingCount>",
      "planningCount": "<planningCount>",
      "onHoldCount": "<onHoldCount>",
      "droppedCount": "<droppedCount>",
      "totalUnits": "<totalEpisodesWatched>",
      "totalTimeMinutes": "<totalTimeMinutes>",
      "daysConsumed": "<Math.round(totalTimeMinutes / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR>",
      "daysPlanned": "<Math.round(plannedMinutes / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR>",
      "meanScore": "<mean>",
      "standardDeviation": "<stdDev>",
      "scoredCount": "<scores.length>"
    },
    "scoreDistribution": "<scoreDist>",
    "lengthDistribution": "<Object.entries(lengthBuckets).map(([label, count]) => ({ label, count, description: label }))>",
    "formatDistribution": "<buildDistribution(formatCounts, totalCount)>",
    "statusDistribution": "<buildDistribution(statusCounts, totalCount)>",
    "countryDistribution": "<buildDistribution(countryCounts, totalCount)>",
    "releaseYearGraph": "<releaseYearGraph>",
    "activityYearGraph": "<activityYearGraph>",
    "topGenres": "<topGenres>",
    "topCreators": "<topCreators>",
    "monthlyActivity": "<monthlyActivity>",
    "weeklyActivity": "<weeklyActivity>",
    "dayOfWeekActivity": "<dayOfWeekActivity>",
    "rewindHighlights": "<rewindHighlights>"
  }
  ```

#### `getAnimeStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L734)

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, () => this.computeAnimeStats(userId, isOwner, period), CACHE_TTL.ONE_DAY_SECONDS)`

#### `fetchMangaStatsEntries(userId, isOwner, period)` (L744)
Calculates comprehensive stats for user's manga list. Rates: 7m Manga, 4m Manhwa, 20m Light Novel / ch; 1.5h Manga, 1h Manhwa, 3h Light Novel / vol.

- **1.** `[Sequence]` Calls `resolveDateRange` and stores result as `{ start, end }`
- **2.** `[Sequence]` Calls `Boolean` and stores result as `isPeriodFiltered`
- **3.** `[Sequence]` Database `query` on `MangaList` and stores it as `q`
- **4.** `[If]` `!isOwner`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ private: false })
    ```
- **5.** `[Sequence]` Calls `q.include('manga', (m) => m .select("id", "titlePrimary", "coverImage", "volumeCount", "chapterCount", "format", "countryOfOrigin", "startDateYear") .include("genres", (g) => g.include("genre", (ge) => ge.select("name"))) .include("staff", (st) => st.include("person", (p) => p.select("namePrimary")))).all` and stores result as `entries`
- **6.** `[Sequence]` Define `filteredEntries`
  ```typescript
  const filteredEntries = isPeriodFiltered ? entries.filter((e) => { const d = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt) return isDateInRange(d, start, end) }) : entries
  ```
- **7.** `[Return]` 
  ```json
  {
    "isPeriodFiltered": "<isPeriodFiltered>",
    "filteredEntries": "<filteredEntries>"
  }
  ```

#### `initMangaAcc()` (L771)

- **1.** `[Sequence]` Define `completedCount`, `readingCount`, `planningCount`, `onHoldCount`, `droppedCount`, `totalChaptersRead`, `totalVolumesRead`, `totalTimeMinutes`, `plannedMinutes`, `scores`, `allScores`, `formatCounts`, `statusCounts`, `countryCounts`, `releaseYearMap`, `activityYearMap`, `genreMap`, `creatorMap`, `monthlyActivityMap`, `weeklyActivityMap`, `dayOfWeekMap`, `lengthBuckets`
  ```typescript
  const completedCount = 0
  const readingCount = 0
  const planningCount = 0
  const onHoldCount = 0
  const droppedCount = 0
  const totalChaptersRead = 0
  const totalVolumesRead = 0
  const totalTimeMinutes = 0
  const plannedMinutes = 0
  const scores: number[] = []
  const allScores: (number | null)[] = []
  const formatCounts: Record<string, number> = {}
  const statusCounts: Record<string, number> = {}
  const countryCounts: Record<string, number> = {}
  const releaseYearMap: Record<number, { titles: number; scores: number[]; minutes: number }> = {}
  const activityYearMap: Record<number, { titles: number; scores: number[]; minutes: number }> = {}
  const genreMap: Record<string, { count: number; scores: number[]; minutes: number }> = {}
  const creatorMap: Record<string, { count: number; scores: number[] }> = {}
  const monthlyActivityMap: Record<string, number> = {}
  const weeklyActivityMap: Record<string, number> = {}
  const dayOfWeekMap: Record<number, number> = {}
  const lengthBuckets: Record<string, number> = { "One-Shot / Short (<10 ch)": 0, "Medium (10–50 ch)": 0, "Long (51–100 ch)": 0, "Epic (100+ ch)": 0, }
  ```
- **2.** `[Return]` 
  ```json
  {
    "completedCount": "<completedCount>",
    "readingCount": "<readingCount>",
    "planningCount": "<planningCount>",
    "onHoldCount": "<onHoldCount>",
    "droppedCount": "<droppedCount>",
    "totalChaptersRead": "<totalChaptersRead>",
    "totalVolumesRead": "<totalVolumesRead>",
    "totalTimeMinutes": "<totalTimeMinutes>",
    "plannedMinutes": "<plannedMinutes>",
    "scores": "<scores>",
    "allScores": "<allScores>",
    "formatCounts": "<formatCounts>",
    "statusCounts": "<statusCounts>",
    "countryCounts": "<countryCounts>",
    "releaseYearMap": "<releaseYearMap>",
    "activityYearMap": "<activityYearMap>",
    "genreMap": "<genreMap>",
    "creatorMap": "<creatorMap>",
    "monthlyActivityMap": "<monthlyActivityMap>",
    "weeklyActivityMap": "<weeklyActivityMap>",
    "dayOfWeekMap": "<dayOfWeekMap>",
    "lengthBuckets": "<lengthBuckets>"
  }
  ```

#### `recordMangaProgressAndTime(e, acc)` (L828)

- **1.** `[Sequence]` Define `status`, `chProg`, `volProg`, `reread`
  ```typescript
  const status = e.status
  const chProg = e.chaptersProgress || 0
  const volProg = e.volumesProgress || 0
  const reread = e.reread || 0
  ```
- **2.** `[Sequence]` Assign `acc.totalChaptersRead`
  ```typescript
  acc.totalChaptersRead += chProg * (reread + 1)
  ```
- **3.** `[Sequence]` Assign `acc.totalVolumesRead`
  ```typescript
  acc.totalVolumesRead += volProg * (reread + 1)
  ```
- **4.** `[Sequence]` Define `manga`, `fmt`, `isManhwa`, `isNovel`, `chRate`, `volRate`, `entryMinutes`
  ```typescript
  const manga = e.manga
  const fmt = manga?.format || 'MANGA'
  const isManhwa = fmt === 'MANHWA' || fmt === 'MANHUA'
  const isNovel = fmt === 'NOVEL' || fmt === 'LIGHT_NOVEL'
  const chRate = isNovel ? BOREALIS_USER_STATS.NOVEL_CHAPTER_MINUTES : isManhwa ? BOREALIS_USER_STATS.MANHWA_CHAPTER_MINUTES : BOREALIS_USER_STATS.MANGA_CHAPTER_MINUTES
  const volRate = isNovel ? BOREALIS_LIST_STATS.NOVEL_VOLUME_MINUTES : isManhwa ? BOREALIS_LIST_STATS.MANHWA_VOLUME_MINUTES : BOREALIS_LIST_STATS.MANGA_VOLUME_MINUTES
  let entryMinutes = 0
  ```
- **5.** `[If]` `chProg > 0`
  - **5.1.** `[Sequence]` Assign `entryMinutes`
    ```typescript
    entryMinutes = chProg * chRate * (reread + 1)
    ```
- **6.** `[Else]` Otherwise
  - **6.1.** `[If]` `volProg > 0`
    - **6.1.1.** `[Sequence]` Assign `entryMinutes`
      ```typescript
      entryMinutes = volProg * volRate * (reread + 1)
      ```
- **7.** `[Sequence]` Assign `acc.totalTimeMinutes`
  ```typescript
  acc.totalTimeMinutes += entryMinutes
  ```
- **8.** `[If]` `status === 'PLANNED' || status === 'IN_PROGRESS'`
  - **8.1.** `[If]` `manga?.chapterCount`
    - **8.1.1.** `[Sequence]` Calls `Math.max` and stores result as `rem`
    - **8.1.2.** `[Sequence]` Assign `acc.plannedMinutes`
      ```typescript
      acc.plannedMinutes += rem * chRate
      ```
  - **8.2.** `[Else]` Otherwise
    - **8.2.1.** `[If]` `manga?.volumeCount`
      - **8.2.1.1.** `[Sequence]` Calls `Math.max` and stores result as `rem`
      - **8.2.1.2.** `[Sequence]` Assign `acc.plannedMinutes`
        ```typescript
        acc.plannedMinutes += rem * volRate
        ```
- **9.** `[Return]` 
  ```json
  {
    "fmt": "<fmt>",
    "isManhwa": "<isManhwa>",
    "chProg": "<chProg>",
    "entryMinutes": "<entryMinutes>"
  }
  ```

#### `stepMangaAcc(e, acc)` (L864)

- **1.** `[Sequence]` Define `status`
  ```typescript
  const status = e.status
  ```
- **2.** `[Sequence]` Assign `acc.statusCounts[status]`
  ```typescript
  acc.statusCounts[status] = (acc.statusCounts[status] ?? 0) + 1
  ```
- **3.** `[If]` `status === 'COMPLETED'`
- **4.** `[Else]` Otherwise
  - **4.1.** `[If]` `status === 'IN_PROGRESS'`
  - **4.2.** `[Else]` Otherwise
    - **4.2.1.** `[If]` `status === 'PLANNED'`
    - **4.2.2.** `[Else]` Otherwise
      - **4.2.2.1.** `[If]` `status === 'ON_HOLD'`
      - **4.2.2.2.** `[Else]` Otherwise
        - **4.2.2.2.1.** `[If]` `status === 'DROPPED'`
- **5.** `[Sequence]` Calls `this.recordMangaProgressAndTime` and stores result as `{ fmt, isManhwa, chProg, entryMinutes }`
- **6.** `[Sequence]` Define `manga`
  ```typescript
  const manga = e.manga
  ```
- **7.** `[If]` `typeofe.score === 'number' && e.score > 0`
- **8.** `[Sequence]` Assign `acc.formatCounts[fmt]`
  ```typescript
  acc.formatCounts[fmt] = (acc.formatCounts[fmt] ?? 0) + 1
  ```
- **9.** `[Sequence]` Define `country`
  ```typescript
  const country = manga?.countryOfOrigin || isManhwa ? "KR" : "JP"
  ```
- **10.** `[Sequence]` Assign `acc.countryCounts[country]`
  ```typescript
  acc.countryCounts[country] = (acc.countryCounts[country] ?? 0) + 1
  ```
- **11.** `[Sequence]` Define `totalChapters`
  ```typescript
  const totalChapters = manga?.chapterCount || chProg || 1
  ```
- **12.** `[If]` `totalChapters < BOREALIS_LIST_STATS.GAME_SHORT_HOURS`
  - **12.1.** `[Sequence]` Assign `acc.lengthBuckets['One-Shot / Short (<10 ch)']`
    ```typescript
    acc.lengthBuckets["One-Shot / Short (<10 ch)"] = (acc.lengthBuckets["One-Shot / Short (<10 ch)"] ?? 0) + 1
    ```
- **13.** `[Else]` Otherwise
  - **13.1.** `[If]` `totalChapters <= BOREALIS_LIST_STATS.ANIME_LONG_EPISODES`
    - **13.1.1.** `[Sequence]` Assign `acc.lengthBuckets['Medium (10–50 ch)']`
      ```typescript
      acc.lengthBuckets["Medium (10–50 ch)"] = (acc.lengthBuckets["Medium (10–50 ch)"] ?? 0) + 1
      ```
  - **13.2.** `[Else]` Otherwise
    - **13.2.1.** `[If]` `totalChapters <= BOREALIS_LIST_STATS.ANIME_VERY_LONG_EPISODES`
      - **13.2.1.1.** `[Sequence]` Assign `acc.lengthBuckets['Long (51–100 ch)']`
        ```typescript
        acc.lengthBuckets["Long (51–100 ch)"] = (acc.lengthBuckets["Long (51–100 ch)"] ?? 0) + 1
        ```
    - **13.2.2.** `[Else]` Otherwise
      - **13.2.2.1.** `[Sequence]` Assign `acc.lengthBuckets['Epic (100+ ch)']`
        ```typescript
        acc.lengthBuckets["Epic (100+ ch)"] = (acc.lengthBuckets["Epic (100+ ch)"] ?? 0) + 1
        ```
- **14.** `[Sequence]` Calls `resolveEntryDate` and stores result as `entryDate`
- **15.** `[Sequence]` Calls `recordActivityBuckets`
- **16.** `[Sequence]` Calls `Array.from` and stores result as `creatorNames`
- **17.** `[Sequence]` Calls `recordGenreAndCreatorMaps`

#### `accumulateMangaStats(filteredEntries)` (L923)

- **1.** `[Sequence]` Calls `this.initMangaAcc` and stores result as `acc`
- **2.** `[Loop]` Iterate `const e` over `filteredEntries`
  - **2.1.** `[Sequence]` Calls `this.stepMangaAcc`
- **3.** `[Return]`  — `acc`

#### `buildMangaOverview(p)` (L931)

- **1.** `[Sequence]` Define `{ totalCount, completedCount, readingCount, planningCount, onHoldCount, droppedCount, totalChaptersRead, totalVolumesRead, totalTimeMinutes, plannedMinutes, mean, stdDev, scoredCount }`
  ```typescript
  const { totalCount, completedCount, readingCount, planningCount, onHoldCount, droppedCount, totalChaptersRead, totalVolumesRead, totalTimeMinutes, plannedMinutes, mean, stdDev, scoredCount } = p
  ```
- **2.** `[Return]` 
  ```json
  {
    "totalCount": "<totalCount>",
    "completedCount": "<completedCount>",
    "currentCount": "<readingCount>",
    "planningCount": "<planningCount>",
    "onHoldCount": "<onHoldCount>",
    "droppedCount": "<droppedCount>",
    "totalUnits": "<totalChaptersRead || totalVolumesRead>",
    "totalTimeMinutes": "<totalTimeMinutes>",
    "daysConsumed": "<Math.round(totalTimeMinutes / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR>",
    "daysPlanned": "<Math.round(plannedMinutes / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR>",
    "meanScore": "<mean>",
    "standardDeviation": "<stdDev>",
    "scoredCount": "<scoredCount>"
  }
  ```

#### `computeMangaStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L964)

- **1.** `[Sequence]` Calls `this.fetchMangaStatsEntries` and stores result as `{ isPeriodFiltered, filteredEntries }`
- **2.** `[Sequence]` Calls `this.accumulateMangaStats` and stores result as `{ completedCount, readingCount, planningCount, onHoldCount, droppedCount, totalChaptersRead, ...`
- **3.** `[Sequence]` Calls `calculateMeanAndStdDev` and stores result as `{ mean, stdDev }`
- **4.** `[Sequence]` Calls `buildScoreDistribution` and stores result as `scoreDist`
- **5.** `[Sequence]` Define `totalCount`
  ```typescript
  const totalCount = filteredEntries.length
  ```
- **6.** `[Sequence]` Calls `formatYearGraph` and stores result as `releaseYearGraph`
- **7.** `[Sequence]` Calls `formatYearGraph` and stores result as `activityYearGraph`
- **8.** `[Sequence]` Calls `formatTopGenres` and stores result as `topGenres`
- **9.** `[Sequence]` Calls `formatTopCreators` and stores result as `topCreators`
- **10.** `[Sequence]` Calls `formatMonthlyActivity` and stores result as `monthlyActivity`
- **11.** `[Sequence]` Calls `buildWeeklyAndDailyActivity` and stores result as `{ weeklyActivity, dayOfWeekActivity }`
- **12.** `[Sequence]` Define `rewindHighlights`
  ```typescript
  const rewindHighlights = isPeriodFiltered ? buildPeriodRewind(filteredEntries, monthlyActivityMap, (e) => ({ id: e.manga?.id ?? e.mangaId, title: e.manga?.titlePrimary ?? "Unknown", coverImage: e.manga?.coverImage ?? null, })) : undefined
  ```
- **13.** `[Return]` 
  ```json
  {
    "mediaType": "manga",
    "isPeriodFiltered": "<isPeriodFiltered>",
    "period": "<period>",
    "overview": "<this.buildMangaOverview({ totalCount, completedCount, readingCount, planningCount, onHoldCount, droppedCount, ...)>",
    "scoreDistribution": "<scoreDist>",
    "lengthDistribution": "<Object.entries(lengthBuckets).map(([label, count]) => ({ label, count, description: label, }))>",
    "formatDistribution": "<buildDistribution(formatCounts, totalCount)>",
    "statusDistribution": "<buildDistribution(statusCounts, totalCount)>",
    "countryDistribution": "<buildDistribution(countryCounts, totalCount)>",
    "releaseYearGraph": "<releaseYearGraph>",
    "activityYearGraph": "<activityYearGraph>",
    "topGenres": "<topGenres>",
    "topCreators": "<topCreators>",
    "monthlyActivity": "<monthlyActivity>",
    "weeklyActivity": "<weeklyActivity>",
    "dayOfWeekActivity": "<dayOfWeekActivity>",
    "rewindHighlights": "<rewindHighlights>"
  }
  ```

#### `getMangaStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L1049)

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, () => this.computeMangaStats(userId, isOwner, period), CACHE_TTL.ONE_DAY_SECONDS)`

#### `fetchMovieStatsEntries(userId, isOwner, period)` (L1058)
Calculates comprehensive stats for user's movie list.

- **1.** `[Sequence]` Calls `resolveDateRange` and stores result as `{ start, end }`
- **2.** `[Sequence]` Calls `Boolean` and stores result as `isPeriodFiltered`
- **3.** `[Sequence]` Database `query` on `MovieList` and stores it as `q`
- **4.** `[If]` `!isOwner`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ private: false })
    ```
- **5.** `[Sequence]` Calls `q.include('movie', (m) => m .select("id", "titlePrimary", "coverImage", "runtime", "countryOfOrigin", "releaseDateYear") .include("genres", (g) => g.include("genre", (ge) => ge.select("name"))) .include("studios", (s) => s.include("studio", (st) => st.select("name")))).all` and stores result as `entries`
- **6.** `[Sequence]` Define `filtered`
  ```typescript
  const filtered = isPeriodFiltered ? entries.filter((e) => { const d = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt) return isDateInRange(d, start, end) }) : entries
  ```
- **7.** `[Return]` 
  ```json
  {
    "isPeriodFiltered": "<isPeriodFiltered>",
    "filtered": "<filtered>"
  }
  ```

#### `initMovieAcc()` (L1085)

- **1.** `[Sequence]` Define `completedCount`, `watchingCount`, `planningCount`, `droppedCount`, `totalMinutes`, `scores`, `allScores`, `statusCounts`, `countryCounts`, `releaseYearMap`, `activityYearMap`, `genreMap`, `studioMap`, `monthlyActivityMap`, `weeklyActivityMap`, `dayOfWeekMap`, `lengthBuckets`
  ```typescript
  const completedCount = 0
  const watchingCount = 0
  const planningCount = 0
  const droppedCount = 0
  const totalMinutes = 0
  const scores: number[] = []
  const allScores: (number | null)[] = []
  const statusCounts: Record<string, number> = {}
  const countryCounts: Record<string, number> = {}
  const releaseYearMap: Record<number, { titles: number; scores: number[]; minutes: number }> = {}
  const activityYearMap: Record<number, { titles: number; scores: number[]; minutes: number }> = {}
  const genreMap: Record<string, { count: number; scores: number[]; minutes: number }> = {}
  const studioMap: Record<string, { count: number; scores: number[] }> = {}
  const monthlyActivityMap: Record<string, number> = {}
  const weeklyActivityMap: Record<string, number> = {}
  const dayOfWeekMap: Record<number, number> = {}
  const lengthBuckets: Record<string, number> = { "Under 90m": 0, "Standard (90–120m)": 0, "Long (120–150m)": 0, "Epic (150m+)": 0, }
  ```
- **2.** `[Return]` 
  ```json
  {
    "completedCount": "<completedCount>",
    "watchingCount": "<watchingCount>",
    "planningCount": "<planningCount>",
    "droppedCount": "<droppedCount>",
    "totalMinutes": "<totalMinutes>",
    "scores": "<scores>",
    "allScores": "<allScores>",
    "statusCounts": "<statusCounts>",
    "countryCounts": "<countryCounts>",
    "releaseYearMap": "<releaseYearMap>",
    "activityYearMap": "<activityYearMap>",
    "genreMap": "<genreMap>",
    "studioMap": "<studioMap>",
    "monthlyActivityMap": "<monthlyActivityMap>",
    "weeklyActivityMap": "<weeklyActivityMap>",
    "dayOfWeekMap": "<dayOfWeekMap>",
    "lengthBuckets": "<lengthBuckets>"
  }
  ```

#### `stepMovieAcc(e, acc)` (L1131)

- **1.** `[Sequence]` Assign `acc.statusCounts[e.status]`
  ```typescript
  acc.statusCounts[e.status] = (acc.statusCounts[e.status] ?? 0) + 1
  ```
- **2.** `[If]` `e.status === 'COMPLETED'`
- **3.** `[Else]` Otherwise
  - **3.1.** `[If]` `e.status === 'IN_PROGRESS'`
  - **3.2.** `[Else]` Otherwise
    - **3.2.1.** `[If]` `e.status === 'PLANNED'`
    - **3.2.2.** `[Else]` Otherwise
      - **3.2.2.1.** `[If]` `e.status === 'DROPPED'`
- **4.** `[Sequence]` Define `movie`, `runtime`, `entryMinutes`
  ```typescript
  const movie = e.movie
  const runtime = movie?.runtime && movie.runtime > 0 ? movie.runtime : BOREALIS_LIST_STATS.MOVIE_STATS_RUNTIME_MINUTES
  const entryMinutes = e.status === "COMPLETED" ? 1 : 0 * runtime * e.rewatched + 1
  ```
- **5.** `[Sequence]` Assign `acc.totalMinutes`
  ```typescript
  acc.totalMinutes += entryMinutes
  ```
- **6.** `[If]` `typeofe.score === 'number' && e.score > 0`
- **7.** `[Sequence]` Define `country`
  ```typescript
  const country = movie?.countryOfOrigin || 'US'
  ```
- **8.** `[Sequence]` Assign `acc.countryCounts[country]`
  ```typescript
  acc.countryCounts[country] = (acc.countryCounts[country] ?? 0) + 1
  ```
- **9.** `[If]` `runtime < BOREALIS_LIST_STATS.MOVIE_SHORT_MINUTES`
  - **9.1.** `[Sequence]` Assign `acc.lengthBuckets['Under 90m']`
    ```typescript
    acc.lengthBuckets["Under 90m"] = (acc.lengthBuckets["Under 90m"] ?? 0) + 1
    ```
- **10.** `[Else]` Otherwise
  - **10.1.** `[If]` `runtime <= BOREALIS_LIST_STATS.MOVIE_MEDIUM_MINUTES`
    - **10.1.1.** `[Sequence]` Assign `acc.lengthBuckets['Standard (90–120m)']`
      ```typescript
      acc.lengthBuckets["Standard (90–120m)"] = (acc.lengthBuckets["Standard (90–120m)"] ?? 0) + 1
      ```
  - **10.2.** `[Else]` Otherwise
    - **10.2.1.** `[If]` `runtime <= BOREALIS_LIST_STATS.MOVIE_LONG_MINUTES`
      - **10.2.1.1.** `[Sequence]` Assign `acc.lengthBuckets['Long (120–150m)']`
        ```typescript
        acc.lengthBuckets["Long (120–150m)"] = (acc.lengthBuckets["Long (120–150m)"] ?? 0) + 1
        ```
    - **10.2.2.** `[Else]` Otherwise
      - **10.2.2.1.** `[Sequence]` Assign `acc.lengthBuckets['Epic (150m+)']`
        ```typescript
        acc.lengthBuckets["Epic (150m+)"] = (acc.lengthBuckets["Epic (150m+)"] ?? 0) + 1
        ```
- **11.** `[Sequence]` Calls `resolveEntryDate` and stores result as `entryDate`
- **12.** `[Sequence]` Calls `recordActivityBuckets`
- **13.** `[Sequence]` Calls `Array.from` and stores result as `studioNames`
- **14.** `[Sequence]` Calls `recordGenreAndCreatorMaps`

#### `accumulateMovieStats(filtered)` (L1180)

- **1.** `[Sequence]` Calls `this.initMovieAcc` and stores result as `acc`
- **2.** `[Loop]` Iterate `const e` over `filtered`
  - **2.1.** `[Sequence]` Calls `this.stepMovieAcc`
- **3.** `[Return]`  — `acc`

#### `computeMovieStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L1188)

- **1.** `[Sequence]` Calls `this.fetchMovieStatsEntries` and stores result as `{ isPeriodFiltered, filtered }`
- **2.** `[Sequence]` Calls `this.accumulateMovieStats` and stores result as `{ completedCount, watchingCount, planningCount, droppedCount, totalMinutes, scores, ...`
- **3.** `[Sequence]` Calls `calculateMeanAndStdDev` and stores result as `{ mean, stdDev }`
- **4.** `[Sequence]` Calls `buildScoreDistribution` and stores result as `scoreDist`
- **5.** `[Sequence]` Define `totalCount`
  ```typescript
  const totalCount = filtered.length
  ```
- **6.** `[Sequence]` Calls `buildWeeklyAndDailyActivity` and stores result as `{ weeklyActivity, dayOfWeekActivity }`
- **7.** `[Return]` 
  ```json
  {
    "mediaType": "movie",
    "isPeriodFiltered": "<isPeriodFiltered>",
    "period": "<period>",
    "overview": {
      "totalCount": "<totalCount>",
      "completedCount": "<completedCount>",
      "currentCount": "<watchingCount>",
      "planningCount": "<planningCount>",
      "onHoldCount": 0,
      "droppedCount": "<droppedCount>",
      "totalUnits": "<completedCount>",
      "totalTimeMinutes": "<totalMinutes>",
      "daysConsumed": "<Math.round(totalMinutes / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR>",
      "daysPlanned": "<Math.round(planningCount * BOREALIS_LIST_STATS.MOVIE_STATS_RUNTIME_MINUTES / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR>",
      "meanScore": "<mean>",
      "standardDeviation": "<stdDev>",
      "scoredCount": "<scores.length>"
    },
    "scoreDistribution": "<scoreDist>",
    "lengthDistribution": "<Object.entries(lengthBuckets).map(([label, count]) => ({ label, count, description: label, }))>",
    "formatDistribution": [
      {
        "name": "MOVIE",
        "count": "<totalCount>",
        "percentage": 100
      }
    ],
    "statusDistribution": "<buildDistribution(statusCounts, totalCount)>",
    "countryDistribution": "<buildDistribution(countryCounts, totalCount)>",
    "releaseYearGraph": "<formatYearGraph(releaseYearMap)>",
    "activityYearGraph": "<formatYearGraph(activityYearMap)>",
    "topGenres": "<formatTopGenres(genreMap, BOREALIS_USER_STATS.TOP_ITEMS_LIMIT_25)>",
    "topCreators": "<formatTopCreators(studioMap, BOREALIS_USER_STATS.TOP_ITEMS_LIMIT_30)>",
    "monthlyActivity": "<formatMonthlyActivity(monthlyActivityMap)>",
    "weeklyActivity": "<weeklyActivity>",
    "dayOfWeekActivity": "<dayOfWeekActivity>"
  }
  ```

#### `getMovieStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L1252)

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, () => this.computeMovieStats(userId, isOwner, period), CACHE_TTL.ONE_DAY_SECONDS)`

#### `fetchTvStatsEntries(userId, isOwner, period)` (L1261)
Calculates comprehensive stats for user's tv list.

- **1.** `[Sequence]` Calls `resolveDateRange` and stores result as `{ start, end }`
- **2.** `[Sequence]` Calls `Boolean` and stores result as `isPeriodFiltered`
- **3.** `[Sequence]` Database `query` on `TvList` and stores it as `q`
- **4.** `[If]` `!isOwner`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ private: false })
    ```
- **5.** `[Sequence]` Calls `q.include('tv', (t) => t.select("id", "titlePrimary", "coverImage", "episodeCount", "averageRuntime", "countryOfOrigin", "firstAiredYear", "networks").include("genres", (g) => g.include("genre", (ge) => ge.select("name")))).all` and stores result as `entries`
- **6.** `[Sequence]` Define `filtered`
  ```typescript
  const filtered = isPeriodFiltered ? entries.filter((e) => { const d = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt) return isDateInRange(d, start, end) }) : entries
  ```
- **7.** `[Return]` 
  ```json
  {
    "isPeriodFiltered": "<isPeriodFiltered>",
    "filtered": "<filtered>"
  }
  ```

#### `initTvAcc()` (L1283)

- **1.** `[Sequence]` Define `completedCount`, `watchingCount`, `planningCount`, `onHoldCount`, `droppedCount`, `totalEpisodes`, `totalMinutes`, `scores`, `allScores`, `statusCounts`, `countryCounts`, `releaseYearMap`, `activityYearMap`, `genreMap`, `networkMap`, `monthlyActivityMap`, `weeklyActivityMap`, `dayOfWeekMap`
  ```typescript
  const completedCount = 0
  const watchingCount = 0
  const planningCount = 0
  const onHoldCount = 0
  const droppedCount = 0
  const totalEpisodes = 0
  const totalMinutes = 0
  const scores: number[] = []
  const allScores: (number | null)[] = []
  const statusCounts: Record<string, number> = {}
  const countryCounts: Record<string, number> = {}
  const releaseYearMap: Record<number, { titles: number; scores: number[]; minutes: number }> = {}
  const activityYearMap: Record<number, { titles: number; scores: number[]; minutes: number }> = {}
  const genreMap: Record<string, { count: number; scores: number[]; minutes: number }> = {}
  const networkMap: Record<string, { count: number; scores: number[] }> = {}
  const monthlyActivityMap: Record<string, number> = {}
  const weeklyActivityMap: Record<string, number> = {}
  const dayOfWeekMap: Record<number, number> = {}
  ```
- **2.** `[Return]` 
  ```json
  {
    "completedCount": "<completedCount>",
    "watchingCount": "<watchingCount>",
    "planningCount": "<planningCount>",
    "onHoldCount": "<onHoldCount>",
    "droppedCount": "<droppedCount>",
    "totalEpisodes": "<totalEpisodes>",
    "totalMinutes": "<totalMinutes>",
    "scores": "<scores>",
    "allScores": "<allScores>",
    "statusCounts": "<statusCounts>",
    "countryCounts": "<countryCounts>",
    "releaseYearMap": "<releaseYearMap>",
    "activityYearMap": "<activityYearMap>",
    "genreMap": "<genreMap>",
    "networkMap": "<networkMap>",
    "monthlyActivityMap": "<monthlyActivityMap>",
    "weeklyActivityMap": "<weeklyActivityMap>",
    "dayOfWeekMap": "<dayOfWeekMap>"
  }
  ```

#### `stepTvAcc(e, acc)` (L1325)

- **1.** `[Sequence]` Assign `acc.statusCounts[e.status]`
  ```typescript
  acc.statusCounts[e.status] = (acc.statusCounts[e.status] ?? 0) + 1
  ```
- **2.** `[If]` `e.status === 'COMPLETED'`
- **3.** `[Else]` Otherwise
  - **3.1.** `[If]` `e.status === 'IN_PROGRESS'`
  - **3.2.** `[Else]` Otherwise
    - **3.2.1.** `[If]` `e.status === 'PLANNED'`
    - **3.2.2.** `[Else]` Otherwise
      - **3.2.2.1.** `[If]` `e.status === 'ON_HOLD'`
      - **3.2.2.2.** `[Else]` Otherwise
        - **3.2.2.2.1.** `[If]` `e.status === 'DROPPED'`
- **4.** `[Sequence]` Define `progress`
  ```typescript
  const progress = e.progress || 0
  ```
- **5.** `[Sequence]` Assign `acc.totalEpisodes`
  ```typescript
  acc.totalEpisodes += progress * (e.rewatched + 1)
  ```
- **6.** `[Sequence]` Define `tv`, `runtime`, `entryMinutes`
  ```typescript
  const tv = e.tv
  const runtime = tv?.averageRuntime || BOREALIS_TIME.DEFAULT_TV_EPISODE_MINUTES
  const entryMinutes = progress * runtime * e.rewatched + 1
  ```
- **7.** `[Sequence]` Assign `acc.totalMinutes`
  ```typescript
  acc.totalMinutes += entryMinutes
  ```
- **8.** `[If]` `typeofe.score === 'number' && e.score > 0`
- **9.** `[Sequence]` Define `country`
  ```typescript
  const country = tv?.countryOfOrigin || 'US'
  ```
- **10.** `[Sequence]` Assign `acc.countryCounts[country]`
  ```typescript
  acc.countryCounts[country] = (acc.countryCounts[country] ?? 0) + 1
  ```
- **11.** `[If]` `tv?.firstAiredYear`
  - **11.1.** `[Sequence]` Define `y`, `node`
    ```typescript
    const y = tv.firstAiredYear
    let node = acc.releaseYearMap[y]
    ```
  - **11.2.** `[If]` `!node`
    - **11.2.1.** `[Sequence]` Assign `node`
      ```typescript
      node = { titles: 0, scores: [], minutes: 0 }
      ```
    - **11.2.2.** `[Sequence]` Assign `acc.releaseYearMap[y]`
      ```typescript
      acc.releaseYearMap[y] = node
      ```
  - **11.3.** `[Sequence]` Assign `node.minutes`
    ```typescript
    node.minutes += entryMinutes
    ```
  - **11.4.** `[If]` `typeofe.score === 'number' && e.score > 0`
- **12.** `[Sequence]` Calls `resolveEntryDate` and stores result as `entryDate`
- **13.** `[Sequence]` Calls `entryDate.getUTCFullYear` and stores result as `actYear`
- **14.** `[Sequence]` Define `actNode`
  ```typescript
  let actNode = acc.activityYearMap[actYear]
  ```
- **15.** `[If]` `!actNode`
  - **15.1.** `[Sequence]` Assign `actNode`
    ```typescript
    actNode = { titles: 0, scores: [], minutes: 0 }
    ```
  - **15.2.** `[Sequence]` Assign `acc.activityYearMap[actYear]`
    ```typescript
    acc.activityYearMap[actYear] = actNode
    ```
- **16.** `[Sequence]` Assign `actNode.minutes`
  ```typescript
  actNode.minutes += entryMinutes
  ```
- **17.** `[If]` `typeofe.score === 'number' && e.score > 0`
- **18.** `[Sequence]` Define `monthKey`
  ```typescript
  const monthKey = `${entryDate.getUTCFullYear()}-${entryDate.getUTCMonth() + 1}`
  ```
- **19.** `[Sequence]` Assign `acc.monthlyActivityMap[monthKey]`
  ```typescript
  acc.monthlyActivityMap[monthKey] = (acc.monthlyActivityMap[monthKey] ?? 0) + 1
  ```
- **20.** `[Sequence]` Calls `getISOWeekNumber` and stores result as `weekNum`
- **21.** `[Sequence]` Define `weekKey`
  ```typescript
  const weekKey = `${entryDate.getUTCFullYear()}-${weekNum}`
  ```
- **22.** `[Sequence]` Assign `acc.weeklyActivityMap[weekKey]`
  ```typescript
  acc.weeklyActivityMap[weekKey] = (acc.weeklyActivityMap[weekKey] ?? 0) + 1
  ```
- **23.** `[Sequence]` Assign `acc.dayOfWeekMap[entryDate.getUTCDay()]`
  ```typescript
  acc.dayOfWeekMap[entryDate.getUTCDay()] = (acc.dayOfWeekMap[entryDate.getUTCDay()] ?? 0) + 1
  ```
- **24.** `[Loop]` Iterate `const g` over `(tv?.genres || []) as Array<{ genre?: { id?: number; name?: string } | null studio?: { id?: number; name?: string } | null person?: { id?: number; namePrimary?: string } | null id?: number name?: string namePrimary?: string ...`
  - **24.1.** `[Sequence]` Define `gName`
    ```typescript
    const gName = g?.genre?.name || g?.name
    ```
  - **24.2.** `[If]` `!gName`
  - **24.3.** `[Sequence]` Define `gNode`
    ```typescript
    let gNode = acc.genreMap[gName]
    ```
  - **24.4.** `[If]` `!gNode`
    - **24.4.1.** `[Sequence]` Assign `gNode`
      ```typescript
      gNode = { count: 0, scores: [], minutes: 0 }
      ```
    - **24.4.2.** `[Sequence]` Assign `acc.genreMap[gName]`
      ```typescript
      acc.genreMap[gName] = gNode
      ```
  - **24.5.** `[Sequence]` Assign `gNode.minutes`
    ```typescript
    gNode.minutes += entryMinutes
    ```
  - **24.6.** `[If]` `typeofe.score === 'number' && e.score > 0`
- **25.** `[Loop]` Iterate `const net` over `tv?.networks || []`
  - **25.1.** `[If]` `!net`
  - **25.2.** `[Sequence]` Define `nNode`
    ```typescript
    let nNode = acc.networkMap[net]
    ```
  - **25.3.** `[If]` `!nNode`
    - **25.3.1.** `[Sequence]` Assign `nNode`
      ```typescript
      nNode = { count: 0, scores: [] }
      ```
    - **25.3.2.** `[Sequence]` Assign `acc.networkMap[net]`
      ```typescript
      acc.networkMap[net] = nNode
      ```
  - **25.4.** `[If]` `typeofe.score === 'number' && e.score > 0`

#### `accumulateTvStats(filtered)` (L1409)

- **1.** `[Sequence]` Calls `this.initTvAcc` and stores result as `acc`
- **2.** `[Loop]` Iterate `const e` over `filtered`
  - **2.1.** `[Sequence]` Calls `this.stepTvAcc`
- **3.** `[Return]`  — `acc`

#### `buildTvLengthDistribution(filtered)`: `LengthBucketItem[]` (L1417)

- **1.** `[Return]`  — `[ { label: "Mini-Series (1–6 eps)", count: filtered.filter((i) => ((i.tv?.episodeCount ?? 0) || i.progress) <= BOREALIS_USER_STATS.TV_SHORT_SEASONS_EPISODES).length, description: "1-6 episodes", }, { ...`

#### `computeTvStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L1442)

- **1.** `[Sequence]` Calls `this.fetchTvStatsEntries` and stores result as `{ isPeriodFiltered, filtered }`
- **2.** `[Sequence]` Calls `this.accumulateTvStats` and stores result as `{ completedCount, watchingCount, planningCount, onHoldCount, droppedCount, totalEpisodes, ...`
- **3.** `[Sequence]` Calls `calculateMeanAndStdDev` and stores result as `{ mean, stdDev }`
- **4.** `[Sequence]` Calls `buildScoreDistribution` and stores result as `scoreDist`
- **5.** `[Sequence]` Define `totalCount`
  ```typescript
  const totalCount = filtered.length
  ```
- **6.** `[Return]` 
  ```json
  {
    "mediaType": "tv",
    "isPeriodFiltered": "<isPeriodFiltered>",
    "period": "<period>",
    "overview": {
      "totalCount": "<totalCount>",
      "completedCount": "<completedCount>",
      "currentCount": "<watchingCount>",
      "planningCount": "<planningCount>",
      "onHoldCount": "<onHoldCount>",
      "droppedCount": "<droppedCount>",
      "totalUnits": "<totalEpisodes>",
      "totalTimeMinutes": "<totalMinutes>",
      "daysConsumed": "<Math.round(totalMinutes / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR>",
      "daysPlanned": "<Math.round(planningCount * BOREALIS_TIME.DEFAULT_TV_EPISODE_MINUTES * BOREALIS_USER_STATS.TV_PLANNED_EPISODES_ESTIMATE / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR>",
      "meanScore": "<mean>",
      "standardDeviation": "<stdDev>",
      "scoredCount": "<scores.length>"
    },
    "scoreDistribution": "<scoreDist>",
    "lengthDistribution": "<this.buildTvLengthDistribution(filtered)>",
    "formatDistribution": [
      {
        "name": "SERIES",
        "count": "<totalCount>",
        "percentage": 100
      }
    ],
    "statusDistribution": "<buildDistribution(statusCounts, totalCount)>",
    "countryDistribution": "<buildDistribution(countryCounts, totalCount)>",
    "releaseYearGraph": "<formatYearGraph(releaseYearMap)>",
    "activityYearGraph": "<formatYearGraph(activityYearMap)>",
    "topGenres": "<formatTopGenres(genreMap, BOREALIS_MATH.TOP_GENRES_LIMIT)>",
    "topCreators": "<formatTopCreators(networkMap, BOREALIS_USER_STATS.TOP_ITEMS_LIMIT_30)>",
    "monthlyActivity": "<formatMonthlyActivity(monthlyActivityMap)>",
    "weeklyActivity": "<buildWeeklyAndDailyActivity(weeklyActivityMap, dayOfWeekMap).weeklyActivity>",
    "dayOfWeekActivity": "<buildWeeklyAndDailyActivity(weeklyActivityMap, dayOfWeekMap).dayOfWeekActivity>"
  }
  ```

#### `getTvStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L1503)

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, () => this.computeTvStats(userId, isOwner, period), CACHE_TTL.ONE_DAY_SECONDS)`

#### `fetchGameStatsEntries(userId, isOwner, period)` (L1512)
Calculates comprehensive stats for user's game list.

- **1.** `[Sequence]` Calls `resolveDateRange` and stores result as `{ start, end }`
- **2.** `[Sequence]` Calls `Boolean` and stores result as `isPeriodFiltered`
- **3.** `[Sequence]` Database `query` on `GameList` and stores it as `q`
- **4.** `[If]` `!isOwner`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ private: false })
    ```
- **5.** `[Sequence]` Calls `q.include('game', (g) => g.select("id", "titlePrimary", "coverImage", "platforms", "developers", "publishers", "releaseDateYear").include("genres", (ge) => ge.include("genre", (g) => g.select("name")))).all` and stores result as `entries`
- **6.** `[Sequence]` Define `filtered`
  ```typescript
  const filtered = isPeriodFiltered ? entries.filter((e) => { const d = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt) return isDateInRange(d, start, end) }) : entries
  ```
- **7.** `[Return]` 
  ```json
  {
    "isPeriodFiltered": "<isPeriodFiltered>",
    "filtered": "<filtered>"
  }
  ```

#### `initGameAcc()` (L1532)

- **1.** `[Sequence]` Define `completedCount`, `playingCount`, `planningCount`, `onHoldCount`, `droppedCount`, `totalPlaytimeHours`, `scores`, `allScores`, `statusCounts`, `platformCounts`, `releaseYearMap`, `activityYearMap`, `genreMap`, `devMap`, `monthlyActivityMap`, `weeklyActivityMap`, `dayOfWeekMap`
  ```typescript
  const completedCount = 0
  const playingCount = 0
  const planningCount = 0
  const onHoldCount = 0
  const droppedCount = 0
  const totalPlaytimeHours = 0
  const scores: number[] = []
  const allScores: (number | null)[] = []
  const statusCounts: Record<string, number> = {}
  const platformCounts: Record<string, number> = {}
  const releaseYearMap: Record<number, { titles: number; scores: number[]; minutes: number }> = {}
  const activityYearMap: Record<number, { titles: number; scores: number[]; minutes: number }> = {}
  const genreMap: Record<string, { count: number; scores: number[]; minutes: number }> = {}
  const devMap: Record<string, { count: number; scores: number[] }> = {}
  const monthlyActivityMap: Record<string, number> = {}
  const weeklyActivityMap: Record<string, number> = {}
  const dayOfWeekMap: Record<number, number> = {}
  ```
- **2.** `[Return]` 
  ```json
  {
    "completedCount": "<completedCount>",
    "playingCount": "<playingCount>",
    "planningCount": "<planningCount>",
    "onHoldCount": "<onHoldCount>",
    "droppedCount": "<droppedCount>",
    "totalPlaytimeHours": "<totalPlaytimeHours>",
    "scores": "<scores>",
    "allScores": "<allScores>",
    "statusCounts": "<statusCounts>",
    "platformCounts": "<platformCounts>",
    "releaseYearMap": "<releaseYearMap>",
    "activityYearMap": "<activityYearMap>",
    "genreMap": "<genreMap>",
    "devMap": "<devMap>",
    "monthlyActivityMap": "<monthlyActivityMap>",
    "weeklyActivityMap": "<weeklyActivityMap>",
    "dayOfWeekMap": "<dayOfWeekMap>"
  }
  ```

#### `stepGameAcc(e, acc)` (L1572)

- **1.** `[Sequence]` Assign `acc.statusCounts[e.status]`
  ```typescript
  acc.statusCounts[e.status] = (acc.statusCounts[e.status] ?? 0) + 1
  ```
- **2.** `[If]` `e.status === 'COMPLETED'`
- **3.** `[Else]` Otherwise
  - **3.1.** `[If]` `e.status === 'IN_PROGRESS'`
  - **3.2.** `[Else]` Otherwise
    - **3.2.1.** `[If]` `e.status === 'PLANNED'`
    - **3.2.2.** `[Else]` Otherwise
      - **3.2.2.1.** `[If]` `e.status === 'ON_HOLD'`
      - **3.2.2.2.** `[Else]` Otherwise
        - **3.2.2.2.1.** `[If]` `e.status === 'DROPPED'`
- **4.** `[Sequence]` Define `hours`
  ```typescript
  const hours = e.progress || 0
  ```
- **5.** `[Sequence]` Assign `acc.totalPlaytimeHours`
  ```typescript
  acc.totalPlaytimeHours += hours
  ```
- **6.** `[Sequence]` Define `entryMinutes`
  ```typescript
  const entryMinutes = hours * TIME.MINUTES_PER_HOUR
  ```
- **7.** `[If]` `typeofe.score === 'number' && e.score > 0`
- **8.** `[Sequence]` Define `game`
  ```typescript
  const game = e.game
  ```
- **9.** `[Loop]` Iterate `const p` over `game?.platforms || []`
  - **9.1.** `[Sequence]` Assign `acc.platformCounts[p]`
    ```typescript
    acc.platformCounts[p] = (acc.platformCounts[p] ?? 0) + 1
    ```
- **10.** `[If]` `game?.releaseDateYear`
  - **10.1.** `[Sequence]` Define `y`, `node`
    ```typescript
    const y = game.releaseDateYear
    let node = acc.releaseYearMap[y]
    ```
  - **10.2.** `[If]` `!node`
    - **10.2.1.** `[Sequence]` Assign `node`
      ```typescript
      node = { titles: 0, scores: [], minutes: 0 }
      ```
    - **10.2.2.** `[Sequence]` Assign `acc.releaseYearMap[y]`
      ```typescript
      acc.releaseYearMap[y] = node
      ```
  - **10.3.** `[Sequence]` Assign `node.minutes`
    ```typescript
    node.minutes += entryMinutes
    ```
  - **10.4.** `[If]` `typeofe.score === 'number' && e.score > 0`
- **11.** `[Sequence]` Calls `resolveEntryDate` and stores result as `entryDate`
- **12.** `[Sequence]` Calls `entryDate.getUTCFullYear` and stores result as `actYear`
- **13.** `[Sequence]` Define `actNode`
  ```typescript
  let actNode = acc.activityYearMap[actYear]
  ```
- **14.** `[If]` `!actNode`
  - **14.1.** `[Sequence]` Assign `actNode`
    ```typescript
    actNode = { titles: 0, scores: [], minutes: 0 }
    ```
  - **14.2.** `[Sequence]` Assign `acc.activityYearMap[actYear]`
    ```typescript
    acc.activityYearMap[actYear] = actNode
    ```
- **15.** `[Sequence]` Assign `actNode.minutes`
  ```typescript
  actNode.minutes += entryMinutes
  ```
- **16.** `[If]` `typeofe.score === 'number' && e.score > 0`
- **17.** `[Sequence]` Define `monthKey`
  ```typescript
  const monthKey = `${entryDate.getUTCFullYear()}-${entryDate.getUTCMonth() + 1}`
  ```
- **18.** `[Sequence]` Assign `acc.monthlyActivityMap[monthKey]`
  ```typescript
  acc.monthlyActivityMap[monthKey] = (acc.monthlyActivityMap[monthKey] ?? 0) + 1
  ```
- **19.** `[Sequence]` Calls `getISOWeekNumber` and stores result as `weekNum`
- **20.** `[Sequence]` Define `weekKey`
  ```typescript
  const weekKey = `${entryDate.getUTCFullYear()}-${weekNum}`
  ```
- **21.** `[Sequence]` Assign `acc.weeklyActivityMap[weekKey]`
  ```typescript
  acc.weeklyActivityMap[weekKey] = (acc.weeklyActivityMap[weekKey] ?? 0) + 1
  ```
- **22.** `[Sequence]` Assign `acc.dayOfWeekMap[entryDate.getUTCDay()]`
  ```typescript
  acc.dayOfWeekMap[entryDate.getUTCDay()] = (acc.dayOfWeekMap[entryDate.getUTCDay()] ?? 0) + 1
  ```
- **23.** `[Loop]` Iterate `const g` over `(game?.genres || []) as Array<{ genre?: { id?: number; name?: string } | null studio?: { id?: number; name?: string } | null person?: { id?: number; namePrimary?: string } | null id?: number name?: string namePrimary?: string ...`
  - **23.1.** `[Sequence]` Define `gName`
    ```typescript
    const gName = g?.genre?.name || g?.name
    ```
  - **23.2.** `[If]` `!gName`
  - **23.3.** `[Sequence]` Define `gNode`
    ```typescript
    let gNode = acc.genreMap[gName]
    ```
  - **23.4.** `[If]` `!gNode`
    - **23.4.1.** `[Sequence]` Assign `gNode`
      ```typescript
      gNode = { count: 0, scores: [], minutes: 0 }
      ```
    - **23.4.2.** `[Sequence]` Assign `acc.genreMap[gName]`
      ```typescript
      acc.genreMap[gName] = gNode
      ```
  - **23.5.** `[Sequence]` Assign `gNode.minutes`
    ```typescript
    gNode.minutes += entryMinutes
    ```
  - **23.6.** `[If]` `typeofe.score === 'number' && e.score > 0`
- **24.** `[Loop]` Iterate `const d` over `game?.developers || []`
  - **24.1.** `[If]` `!d`
  - **24.2.** `[Sequence]` Define `dNode`
    ```typescript
    let dNode = acc.devMap[d]
    ```
  - **24.3.** `[If]` `!dNode`
    - **24.3.1.** `[Sequence]` Assign `dNode`
      ```typescript
      dNode = { count: 0, scores: [] }
      ```
    - **24.3.2.** `[Sequence]` Assign `acc.devMap[d]`
      ```typescript
      acc.devMap[d] = dNode
      ```
  - **24.4.** `[If]` `typeofe.score === 'number' && e.score > 0`

#### `accumulateGameStats(filtered)` (L1655)

- **1.** `[Sequence]` Calls `this.initGameAcc` and stores result as `acc`
- **2.** `[Loop]` Iterate `const e` over `filtered`
  - **2.1.** `[Sequence]` Calls `this.stepGameAcc`
- **3.** `[Return]`  — `acc`

#### `buildGameLengthDistribution(filtered)`: `LengthBucketItem[]` (L1663)

- **1.** `[Return]`  — `[ { label: "Quick (<10 hrs)", count: filtered.filter((i) => (i.progress || 0) < BOREALIS_LIST_STATS.GAME_SHORT_HOURS).length, description: "<10 hours", }, { ...`

#### `computeGameStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L1688)

- **1.** `[Sequence]` Calls `this.fetchGameStatsEntries` and stores result as `{ isPeriodFiltered, filtered }`
- **2.** `[Sequence]` Calls `this.accumulateGameStats` and stores result as `{ completedCount, playingCount, planningCount, onHoldCount, droppedCount, totalPlaytimeHours, ...`
- **3.** `[Sequence]` Calls `calculateMeanAndStdDev` and stores result as `{ mean, stdDev }`
- **4.** `[Sequence]` Calls `buildScoreDistribution` and stores result as `scoreDist`
- **5.** `[Sequence]` Define `totalCount`
  ```typescript
  const totalCount = filtered.length
  ```
- **6.** `[Return]` 
  ```json
  {
    "mediaType": "game",
    "isPeriodFiltered": "<isPeriodFiltered>",
    "period": "<period>",
    "overview": {
      "totalCount": "<totalCount>",
      "completedCount": "<completedCount>",
      "currentCount": "<playingCount>",
      "planningCount": "<planningCount>",
      "onHoldCount": "<onHoldCount>",
      "droppedCount": "<droppedCount>",
      "totalUnits": "<totalPlaytimeHours>",
      "totalTimeMinutes": "<totalPlaytimeHours * TIME.MINUTES_PER_HOUR>",
      "daysConsumed": "<Math.round(totalPlaytimeHours * TIME.MINUTES_PER_HOUR / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR>",
      "daysPlanned": "<Math.round(planningCount * BOREALIS_LIST_STATS.GAME_COMPLETION_HOURS * TIME.MINUTES_PER_HOUR / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR>",
      "meanScore": "<mean>",
      "standardDeviation": "<stdDev>",
      "scoredCount": "<scores.length>"
    },
    "scoreDistribution": "<scoreDist>",
    "lengthDistribution": "<this.buildGameLengthDistribution(filtered)>",
    "formatDistribution": "<buildDistribution(platformCounts, totalCount)>",
    "statusDistribution": "<buildDistribution(statusCounts, totalCount)>",
    "countryDistribution": [],
    "releaseYearGraph": "<formatYearGraph(releaseYearMap)>",
    "activityYearGraph": "<formatYearGraph(activityYearMap)>",
    "topGenres": "<formatTopGenres(genreMap, BOREALIS_MATH.TOP_GENRES_LIMIT)>",
    "topCreators": "<Object.entries(devMap).map(([name, data]) => ({ name, count: data.count, meanScore: data.scores.length > 0 ? Math.round((data.scores.reduce((a, b) => a + b, 0) / data.scores.length) * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR : 0, })).sort((a, b) => b.count - a.count).slice(0, BOREALIS_USER_STATS.TOP_ITEMS_LIMIT_30)>",
    "monthlyActivity": "<formatMonthlyActivity(monthlyActivityMap)>",
    "weeklyActivity": "<buildWeeklyAndDailyActivity(weeklyActivityMap, dayOfWeekMap).weeklyActivity>",
    "dayOfWeekActivity": "<buildWeeklyAndDailyActivity(weeklyActivityMap, dayOfWeekMap).dayOfWeekActivity>"
  }
  ```

#### `getGameStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L1754)

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, () => this.computeGameStats(userId, isOwner, period), CACHE_TTL.ONE_DAY_SECONDS)`

#### `fetchBookStatsEntries(userId, isOwner, period)` (L1763)
Calculates comprehensive stats for user's book list.

- **1.** `[Sequence]` Calls `resolveDateRange` and stores result as `{ start, end }`
- **2.** `[Sequence]` Calls `Boolean` and stores result as `isPeriodFiltered`
- **3.** `[Sequence]` Database `query` on `BookList` and stores it as `q`
- **4.** `[If]` `!isOwner`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ private: false })
    ```
- **5.** `[Sequence]` Calls `q.include('book', (b) => b.select("id", "titlePrimary", "coverImage", "pageCount", "authors", "publishers", "releaseDateYear").include("genres", (g) => g.include("genre", (ge) => ge.select("name")))).all` and stores result as `entries`
- **6.** `[Sequence]` Define `filtered`
  ```typescript
  const filtered = isPeriodFiltered ? entries.filter((e) => { const d = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt) return isDateInRange(d, start, end) }) : entries
  ```
- **7.** `[Return]` 
  ```json
  {
    "isPeriodFiltered": "<isPeriodFiltered>",
    "filtered": "<filtered>"
  }
  ```

#### `initBookAcc()` (L1783)

- **1.** `[Sequence]` Define `completedCount`, `readingCount`, `planningCount`, `onHoldCount`, `droppedCount`, `totalPages`, `totalMinutes`, `scores`, `allScores`, `statusCounts`, `releaseYearMap`, `activityYearMap`, `genreMap`, `authorMap`, `monthlyActivityMap`, `weeklyActivityMap`, `dayOfWeekMap`
  ```typescript
  const completedCount = 0
  const readingCount = 0
  const planningCount = 0
  const onHoldCount = 0
  const droppedCount = 0
  const totalPages = 0
  const totalMinutes = 0
  const scores: number[] = []
  const allScores: (number | null)[] = []
  const statusCounts: Record<string, number> = {}
  const releaseYearMap: Record<number, { titles: number; scores: number[]; minutes: number }> = {}
  const activityYearMap: Record<number, { titles: number; scores: number[]; minutes: number }> = {}
  const genreMap: Record<string, { count: number; scores: number[]; minutes: number }> = {}
  const authorMap: Record<string, { count: number; scores: number[] }> = {}
  const monthlyActivityMap: Record<string, number> = {}
  const weeklyActivityMap: Record<string, number> = {}
  const dayOfWeekMap: Record<number, number> = {}
  ```
- **2.** `[Return]` 
  ```json
  {
    "completedCount": "<completedCount>",
    "readingCount": "<readingCount>",
    "planningCount": "<planningCount>",
    "onHoldCount": "<onHoldCount>",
    "droppedCount": "<droppedCount>",
    "totalPages": "<totalPages>",
    "totalMinutes": "<totalMinutes>",
    "scores": "<scores>",
    "allScores": "<allScores>",
    "statusCounts": "<statusCounts>",
    "releaseYearMap": "<releaseYearMap>",
    "activityYearMap": "<activityYearMap>",
    "genreMap": "<genreMap>",
    "authorMap": "<authorMap>",
    "monthlyActivityMap": "<monthlyActivityMap>",
    "weeklyActivityMap": "<weeklyActivityMap>",
    "dayOfWeekMap": "<dayOfWeekMap>"
  }
  ```

#### `stepBookAcc(e, acc)` (L1823)

- **1.** `[Sequence]` Assign `acc.statusCounts[e.status]`
  ```typescript
  acc.statusCounts[e.status] = (acc.statusCounts[e.status] ?? 0) + 1
  ```
- **2.** `[If]` `e.status === 'COMPLETED'`
- **3.** `[Else]` Otherwise
  - **3.1.** `[If]` `e.status === 'IN_PROGRESS'`
  - **3.2.** `[Else]` Otherwise
    - **3.2.1.** `[If]` `e.status === 'PLANNED'`
    - **3.2.2.** `[Else]` Otherwise
      - **3.2.2.1.** `[If]` `e.status === 'ON_HOLD'`
      - **3.2.2.2.** `[Else]` Otherwise
        - **3.2.2.2.1.** `[If]` `e.status === 'DROPPED'`
- **4.** `[Sequence]` Define `book`, `pages`
  ```typescript
  const book = e.book
  const pages = e.progressPages || e.status === "COMPLETED" ? book?.pageCount || BOREALIS_USER_STATS.BOOK_STATS_DEFAULT_PAGES : 0
  ```
- **5.** `[Sequence]` Assign `acc.totalPages`
  ```typescript
  acc.totalPages += pages * (e.reread + 1)
  ```
- **6.** `[Sequence]` Calls `Math.round` and stores result as `entryMinutes`
- **7.** `[Sequence]` Assign `acc.totalMinutes`
  ```typescript
  acc.totalMinutes += entryMinutes
  ```
- **8.** `[If]` `typeofe.score === 'number' && e.score > 0`
- **9.** `[If]` `book?.releaseDateYear`
  - **9.1.** `[Sequence]` Define `y`, `node`
    ```typescript
    const y = book.releaseDateYear
    let node = acc.releaseYearMap[y]
    ```
  - **9.2.** `[If]` `!node`
    - **9.2.1.** `[Sequence]` Assign `node`
      ```typescript
      node = { titles: 0, scores: [], minutes: 0 }
      ```
    - **9.2.2.** `[Sequence]` Assign `acc.releaseYearMap[y]`
      ```typescript
      acc.releaseYearMap[y] = node
      ```
  - **9.3.** `[Sequence]` Assign `node.minutes`
    ```typescript
    node.minutes += entryMinutes
    ```
  - **9.4.** `[If]` `typeofe.score === 'number' && e.score > 0`
- **10.** `[Sequence]` Calls `resolveEntryDate` and stores result as `entryDate`
- **11.** `[Sequence]` Calls `entryDate.getUTCFullYear` and stores result as `actYear`
- **12.** `[Sequence]` Define `actNode`
  ```typescript
  let actNode = acc.activityYearMap[actYear]
  ```
- **13.** `[If]` `!actNode`
  - **13.1.** `[Sequence]` Assign `actNode`
    ```typescript
    actNode = { titles: 0, scores: [], minutes: 0 }
    ```
  - **13.2.** `[Sequence]` Assign `acc.activityYearMap[actYear]`
    ```typescript
    acc.activityYearMap[actYear] = actNode
    ```
- **14.** `[Sequence]` Assign `actNode.minutes`
  ```typescript
  actNode.minutes += entryMinutes
  ```
- **15.** `[If]` `typeofe.score === 'number' && e.score > 0`
- **16.** `[Sequence]` Define `monthKey`
  ```typescript
  const monthKey = `${entryDate.getUTCFullYear()}-${entryDate.getUTCMonth() + 1}`
  ```
- **17.** `[Sequence]` Assign `acc.monthlyActivityMap[monthKey]`
  ```typescript
  acc.monthlyActivityMap[monthKey] = (acc.monthlyActivityMap[monthKey] ?? 0) + 1
  ```
- **18.** `[Sequence]` Calls `getISOWeekNumber` and stores result as `weekNum`
- **19.** `[Sequence]` Define `weekKey`
  ```typescript
  const weekKey = `${entryDate.getUTCFullYear()}-${weekNum}`
  ```
- **20.** `[Sequence]` Assign `acc.weeklyActivityMap[weekKey]`
  ```typescript
  acc.weeklyActivityMap[weekKey] = (acc.weeklyActivityMap[weekKey] ?? 0) + 1
  ```
- **21.** `[Sequence]` Assign `acc.dayOfWeekMap[entryDate.getUTCDay()]`
  ```typescript
  acc.dayOfWeekMap[entryDate.getUTCDay()] = (acc.dayOfWeekMap[entryDate.getUTCDay()] ?? 0) + 1
  ```
- **22.** `[Loop]` Iterate `const g` over `(book?.genres || []) as Array<{ genre?: { id?: number; name?: string } | null studio?: { id?: number; name?: string } | null person?: { id?: number; namePrimary?: string } | null id?: number name?: string namePrimary?: string ...`
  - **22.1.** `[Sequence]` Define `gName`
    ```typescript
    const gName = g?.genre?.name || g?.name
    ```
  - **22.2.** `[If]` `!gName`
  - **22.3.** `[Sequence]` Define `gNode`
    ```typescript
    let gNode = acc.genreMap[gName]
    ```
  - **22.4.** `[If]` `!gNode`
    - **22.4.1.** `[Sequence]` Assign `gNode`
      ```typescript
      gNode = { count: 0, scores: [], minutes: 0 }
      ```
    - **22.4.2.** `[Sequence]` Assign `acc.genreMap[gName]`
      ```typescript
      acc.genreMap[gName] = gNode
      ```
  - **22.5.** `[Sequence]` Assign `gNode.minutes`
    ```typescript
    gNode.minutes += entryMinutes
    ```
  - **22.6.** `[If]` `typeofe.score === 'number' && e.score > 0`
- **23.** `[Loop]` Iterate `const a` over `book?.authors || []`
  - **23.1.** `[If]` `!a`
  - **23.2.** `[Sequence]` Define `aNode`
    ```typescript
    let aNode = acc.authorMap[a]
    ```
  - **23.3.** `[If]` `!aNode`
    - **23.3.1.** `[Sequence]` Assign `aNode`
      ```typescript
      aNode = { count: 0, scores: [] }
      ```
    - **23.3.2.** `[Sequence]` Assign `acc.authorMap[a]`
      ```typescript
      acc.authorMap[a] = aNode
      ```
  - **23.4.** `[If]` `typeofe.score === 'number' && e.score > 0`

#### `accumulateBookStats(filtered)` (L1903)

- **1.** `[Sequence]` Calls `this.initBookAcc` and stores result as `acc`
- **2.** `[Loop]` Iterate `const e` over `filtered`
  - **2.1.** `[Sequence]` Calls `this.stepBookAcc`
- **3.** `[Return]`  — `acc`

#### `buildBookLengthDistribution(filtered)`: `LengthBucketItem[]` (L1911)

- **1.** `[Return]`  — `[ { label: "Novella (<200 pages)", count: filtered.filter((i) => (i.book?.pageCount || BOREALIS_LIST_STATS.BOOK_DEFAULT_PAGES) < BOREALIS_LIST_STATS.BOOK_SHORT_MAX_PAGES).length, description: "<200 pages", }, { ...`

#### `computeBookStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L1940)

- **1.** `[Sequence]` Calls `this.fetchBookStatsEntries` and stores result as `{ isPeriodFiltered, filtered }`
- **2.** `[Sequence]` Calls `this.accumulateBookStats` and stores result as `{ completedCount, readingCount, planningCount, onHoldCount, droppedCount, totalPages, ...`
- **3.** `[Sequence]` Calls `calculateMeanAndStdDev` and stores result as `{ mean, stdDev }`
- **4.** `[Sequence]` Calls `buildScoreDistribution` and stores result as `scoreDist`
- **5.** `[Sequence]` Define `totalCount`
  ```typescript
  const totalCount = filtered.length
  ```
- **6.** `[Return]` 
  ```json
  {
    "mediaType": "book",
    "isPeriodFiltered": "<isPeriodFiltered>",
    "period": "<period>",
    "overview": {
      "totalCount": "<totalCount>",
      "completedCount": "<completedCount>",
      "currentCount": "<readingCount>",
      "planningCount": "<planningCount>",
      "onHoldCount": "<onHoldCount>",
      "droppedCount": "<droppedCount>",
      "totalUnits": "<totalPages>",
      "totalTimeMinutes": "<totalMinutes>",
      "daysConsumed": "<Math.round(totalMinutes / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR>",
      "daysPlanned": "<Math.round(planningCount * BOREALIS_USER_STATS.BOOK_STATS_DEFAULT_PAGES * BOREALIS_USER_STATS.BOOK_STATS_PAGE_MINUTES / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR>",
      "meanScore": "<mean>",
      "standardDeviation": "<stdDev>",
      "scoredCount": "<scores.length>"
    },
    "scoreDistribution": "<scoreDist>",
    "lengthDistribution": "<this.buildBookLengthDistribution(filtered)>",
    "formatDistribution": [
      {
        "name": "BOOK",
        "count": "<totalCount>",
        "percentage": 100
      }
    ],
    "statusDistribution": "<buildDistribution(statusCounts, totalCount)>",
    "countryDistribution": [],
    "releaseYearGraph": "<formatYearGraph(releaseYearMap)>",
    "activityYearGraph": "<formatYearGraph(activityYearMap)>",
    "topGenres": "<formatTopGenres(genreMap, BOREALIS_MATH.TOP_GENRES_LIMIT)>",
    "topCreators": "<formatTopCreators(authorMap, BOREALIS_USER_STATS.TOP_ITEMS_LIMIT_30)>",
    "monthlyActivity": "<formatMonthlyActivity(monthlyActivityMap)>",
    "weeklyActivity": "<buildWeeklyAndDailyActivity(weeklyActivityMap, dayOfWeekMap).weeklyActivity>",
    "dayOfWeekActivity": "<buildWeeklyAndDailyActivity(weeklyActivityMap, dayOfWeekMap).dayOfWeekActivity>"
  }
  ```

#### `getBookStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L2000)

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, () => this.computeBookStats(userId, isOwner, period), CACHE_TTL.ONE_DAY_SECONDS)`

#### `fetchMusicStatsEntries(userId, isOwner, period)` (L2009)
Calculates comprehensive stats for user's music list.

- **1.** `[Sequence]` Calls `resolveDateRange` and stores result as `{ start, end }`
- **2.** `[Sequence]` Calls `Boolean` and stores result as `isPeriodFiltered`
- **3.** `[Sequence]` Database `query` on `MusicList` and stores it as `q`
- **4.** `[If]` `!isOwner`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ private: false })
    ```
- **5.** `[Sequence]` Calls `q.include('music', (m) => m.select("id", "titlePrimary", "coverImage", "duration", "type", "releaseDateYear").include("genres", (g) => g.include("genre", (ge) => ge.select("name")))).all` and stores result as `entries`
- **6.** `[Sequence]` Define `filtered`
  ```typescript
  const filtered = isPeriodFiltered ? entries.filter((e) => { const d = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt) return isDateInRange(d, start, end) }) : entries
  ```
- **7.** `[Return]` 
  ```json
  {
    "isPeriodFiltered": "<isPeriodFiltered>",
    "filtered": "<filtered>"
  }
  ```

#### `accumulateMusicStats(filtered)` (L2029)

- **1.** `[Sequence]` Define `totalPlays`, `totalMinutes`, `scores`, `allScores`, `statusCounts`, `formatCounts`, `monthlyActivityMap`, `weeklyActivityMap`, `dayOfWeekMap`
  ```typescript
  let totalPlays = 0
  let totalMinutes = 0
  const scores: number[] = []
  const allScores: (number | null)[] = []
  const statusCounts: Record<string, number> = {}
  const formatCounts: Record<string, number> = {}
  const monthlyActivityMap: Record<string, number> = {}
  const weeklyActivityMap: Record<string, number> = {}
  const dayOfWeekMap: Record<number, number> = {}
  ```
- **2.** `[Loop]` Iterate `const e` over `filtered`
  - **2.1.** `[Sequence]` Assign `statusCounts[e.status]`
    ```typescript
    statusCounts[e.status] = (statusCounts[e.status] ?? 0) + 1
    ```
  - **2.2.** `[Sequence]` Define `plays`
    ```typescript
    const plays = e.playCount || 1
    ```
  - **2.3.** `[Sequence]` Assign `totalPlays`
    ```typescript
    totalPlays += plays
    ```
  - **2.4.** `[Sequence]` Define `music`, `durSec`
    ```typescript
    const music = e.music
    const durSec = music?.duration || BOREALIS_LIST_STATS.MUSIC_DEFAULT_SECONDS
    ```
  - **2.5.** `[Sequence]` Assign `totalMinutes`
    ```typescript
    totalMinutes += Math.round((plays * durSec) / TIME.MINUTES_PER_HOUR)
    ```
  - **2.6.** `[If]` `typeofe.score === 'number' && e.score > 0`
  - **2.7.** `[Sequence]` Define `fmt`
    ```typescript
    const fmt = music?.type || 'TRACK'
    ```
  - **2.8.** `[Sequence]` Assign `formatCounts[fmt]`
    ```typescript
    formatCounts[fmt] = (formatCounts[fmt] ?? 0) + 1
    ```
  - **2.9.** `[Sequence]` Calls `resolveEntryDate` and stores result as `entryDate`
  - **2.10.** `[Sequence]` Define `monthKey`
    ```typescript
    const monthKey = `${entryDate.getUTCFullYear()}-${entryDate.getUTCMonth() + 1}`
    ```
  - **2.11.** `[Sequence]` Assign `monthlyActivityMap[monthKey]`
    ```typescript
    monthlyActivityMap[monthKey] = (monthlyActivityMap[monthKey] ?? 0) + 1
    ```
  - **2.12.** `[Sequence]` Calls `getISOWeekNumber` and stores result as `weekNum`
  - **2.13.** `[Sequence]` Define `weekKey`
    ```typescript
    const weekKey = `${entryDate.getUTCFullYear()}-${weekNum}`
    ```
  - **2.14.** `[Sequence]` Assign `weeklyActivityMap[weekKey]`
    ```typescript
    weeklyActivityMap[weekKey] = (weeklyActivityMap[weekKey] ?? 0) + 1
    ```
  - **2.15.** `[Sequence]` Assign `dayOfWeekMap[entryDate.getUTCDay()]`
    ```typescript
    dayOfWeekMap[entryDate.getUTCDay()] = (dayOfWeekMap[entryDate.getUTCDay()] ?? 0) + 1
    ```
- **3.** `[Return]` 
  ```json
  {
    "totalPlays": "<totalPlays>",
    "totalMinutes": "<totalMinutes>",
    "scores": "<scores>",
    "allScores": "<allScores>",
    "statusCounts": "<statusCounts>",
    "formatCounts": "<formatCounts>",
    "monthlyActivityMap": "<monthlyActivityMap>",
    "weeklyActivityMap": "<weeklyActivityMap>",
    "dayOfWeekMap": "<dayOfWeekMap>"
  }
  ```

#### `computeMusicStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L2078)

- **1.** `[Sequence]` Calls `this.fetchMusicStatsEntries` and stores result as `{ isPeriodFiltered, filtered }`
- **2.** `[Sequence]` Calls `this.accumulateMusicStats` and stores result as `{ totalPlays, totalMinutes, scores, allScores, statusCounts, formatCounts, monthlyActivityMap, weeklyActivityMap, dayOfWeekMap }`
- **3.** `[Sequence]` Calls `calculateMeanAndStdDev` and stores result as `{ mean, stdDev }`
- **4.** `[Sequence]` Calls `buildScoreDistribution` and stores result as `scoreDist`
- **5.** `[Sequence]` Define `totalCount`
  ```typescript
  const totalCount = filtered.length
  ```
- **6.** `[Return]` 
  ```json
  {
    "mediaType": "music",
    "isPeriodFiltered": "<isPeriodFiltered>",
    "period": "<period>",
    "overview": {
      "totalCount": "<totalCount>",
      "completedCount": "<filtered.filter((i) => i.status === \"COMPLETED\").length>",
      "currentCount": "<filtered.filter((i) => i.status === \"IN_PROGRESS\").length>",
      "planningCount": "<filtered.filter((i) => i.status === \"PLANNED\").length>",
      "onHoldCount": 0,
      "droppedCount": "<filtered.filter((i) => i.status === \"DROPPED\").length>",
      "totalUnits": "<totalPlays>",
      "totalTimeMinutes": "<totalMinutes>",
      "daysConsumed": "<Math.round(totalMinutes / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR>",
      "daysPlanned": 0,
      "meanScore": "<mean>",
      "standardDeviation": "<stdDev>",
      "scoredCount": "<scores.length>"
    },
    "scoreDistribution": "<scoreDist>",
    "lengthDistribution": [],
    "formatDistribution": "<buildDistribution(formatCounts, totalCount)>",
    "statusDistribution": "<buildDistribution(statusCounts, totalCount)>",
    "countryDistribution": [],
    "releaseYearGraph": [],
    "activityYearGraph": [],
    "topGenres": [],
    "topCreators": [],
    "monthlyActivity": "<formatMonthlyActivity(monthlyActivityMap)>",
    "weeklyActivity": "<buildWeeklyAndDailyActivity(weeklyActivityMap, dayOfWeekMap).weeklyActivity>",
    "dayOfWeekActivity": "<buildWeeklyAndDailyActivity(weeklyActivityMap, dayOfWeekMap).dayOfWeekActivity>"
  }
  ```

#### `getMusicStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L2119)

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, () => this.computeMusicStats(userId, isOwner, period), CACHE_TTL.ONE_DAY_SECONDS)`

#### `fetchOtherStatsEntries(userId, isOwner, period)` (L2128)
Calculates comprehensive stats for user's Other list.

- **1.** `[Sequence]` Calls `resolveDateRange` and stores result as `{ start, end }`
- **2.** `[Sequence]` Calls `Boolean` and stores result as `isPeriodFiltered`
- **3.** `[Sequence]` Database `query` on `OtherList` and stores it as `q`
- **4.** `[If]` `!isOwner`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ private: false })
    ```
- **5.** `[Sequence]` Calls `q.include('other', (o) => o .select("id", "titlePrimary", "format", "status", "startDateYear", "countryOfOrigin", "episodeDuration", "runtime", "duration", "progressFields", "incrementFieldKey") .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name"))) .include("studios", (s) => s.include("studio", (st) => st.select("id", "name")))).all` and stores result as `entries`
- **6.** `[Sequence]` Define `filteredEntries`
  ```typescript
  const filteredEntries = isPeriodFiltered ? entries.filter((e) => { const d = resolveEntryDate(e.completedAt, e.startedAt, e.createdAt) return isDateInRange(d, start, end) }) : entries
  ```
- **7.** `[Return]` 
  ```json
  {
    "isPeriodFiltered": "<isPeriodFiltered>",
    "filteredEntries": "<filteredEntries>"
  }
  ```

#### `initOtherAcc()` (L2152)

- **1.** `[Sequence]` Define `completedCount`, `currentCount`, `planningCount`, `onHoldCount`, `droppedCount`, `totalUnits`, `totalTimeMinutes`, `plannedMinutes`, `scores`, `allScores`, `formatCounts`, `statusCounts`, `countryCounts`, `releaseYearMap`, `activityYearMap`, `genreMap`, `studioMap`, `monthlyActivityMap`, `weeklyActivityMap`, `dayOfWeekMap`
  ```typescript
  const completedCount = 0
  const currentCount = 0
  const planningCount = 0
  const onHoldCount = 0
  const droppedCount = 0
  const totalUnits = 0
  const totalTimeMinutes = 0
  const plannedMinutes = 0
  const scores: number[] = []
  const allScores: (number | null)[] = []
  const formatCounts: Record<string, number> = {}
  const statusCounts: Record<string, number> = {}
  const countryCounts: Record<string, number> = {}
  const releaseYearMap: Record<number, { titles: number; scores: number[]; minutes: number }> = {}
  const activityYearMap: Record<number, { titles: number; scores: number[]; minutes: number }> = {}
  const genreMap: Record<string, { count: number; scores: number[]; minutes: number }> = {}
  const studioMap: Record<string, { count: number; scores: number[] }> = {}
  const monthlyActivityMap: Record<string, number> = {}
  const weeklyActivityMap: Record<string, number> = {}
  const dayOfWeekMap: Record<number, number> = {}
  ```
- **2.** `[Return]` 
  ```json
  {
    "completedCount": "<completedCount>",
    "currentCount": "<currentCount>",
    "planningCount": "<planningCount>",
    "onHoldCount": "<onHoldCount>",
    "droppedCount": "<droppedCount>",
    "totalUnits": "<totalUnits>",
    "totalTimeMinutes": "<totalTimeMinutes>",
    "plannedMinutes": "<plannedMinutes>",
    "scores": "<scores>",
    "allScores": "<allScores>",
    "formatCounts": "<formatCounts>",
    "statusCounts": "<statusCounts>",
    "countryCounts": "<countryCounts>",
    "releaseYearMap": "<releaseYearMap>",
    "activityYearMap": "<activityYearMap>",
    "genreMap": "<genreMap>",
    "studioMap": "<studioMap>",
    "monthlyActivityMap": "<monthlyActivityMap>",
    "weeklyActivityMap": "<weeklyActivityMap>",
    "dayOfWeekMap": "<dayOfWeekMap>"
  }
  ```

#### `computeOtherEntryMinutes(item, status, activeField, effectiveUnits, rewatched)` (L2199)

- **1.** `[Sequence]` Define `unit`, `entryMinutes`
  ```typescript
  const unit = activeField?.unit || ''
  let entryMinutes = 0
  ```
- **2.** `[If]` `/hour|hr/i.test(unit)`
  - **2.1.** `[Sequence]` Assign `entryMinutes`
    ```typescript
    entryMinutes = Math.round(effectiveUnits * TIME.MINUTES_PER_HOUR)
    ```
- **3.** `[Else]` Otherwise
  - **3.1.** `[If]` `/min/i.test(unit)`
    - **3.1.1.** `[Sequence]` Assign `entryMinutes`
      ```typescript
      entryMinutes = Math.round(effectiveUnits)
      ```
  - **3.2.** `[Else]` Otherwise
    - **3.2.1.** `[If]` `/sec/i.test(unit)`
      - **3.2.1.1.** `[Sequence]` Assign `entryMinutes`
        ```typescript
        entryMinutes = Math.round(effectiveUnits / TIME.MINUTES_PER_HOUR)
        ```
    - **3.2.2.** `[Else]` Otherwise
      - **3.2.2.1.** `[If]` `item?.episodeDuration && effectiveUnits > 0`
        - **3.2.2.1.1.** `[Sequence]` Assign `entryMinutes`
          ```typescript
          entryMinutes = Math.round(effectiveUnits * item.episodeDuration)
          ```
      - **3.2.2.2.** `[Else]` Otherwise
        - **3.2.2.2.1.** `[If]` `item?.runtime && status === 'COMPLETED' || effectiveUnits > 0`
          - **3.2.2.2.1.1.** `[Sequence]` Assign `entryMinutes`
            ```typescript
            entryMinutes = Math.round(item.runtime * Math.max(1, rewatched + (status === "COMPLETED" ? 1 : 0)))
            ```
        - **3.2.2.2.2.** `[Else]` Otherwise
          - **3.2.2.2.2.1.** `[If]` `item?.duration && status === 'COMPLETED' || effectiveUnits > 0`
            - **3.2.2.2.2.1.1.** `[Sequence]` Assign `entryMinutes`
              ```typescript
              entryMinutes = Math.round((item.duration / TIME.MINUTES_PER_HOUR) * Math.max(1, rewatched + (status === "COMPLETED" ? 1 : 0)))
              ```
- **4.** `[Sequence]` Define `plannedDelta`
  ```typescript
  let plannedDelta = 0
  ```
- **5.** `[If]` `status === 'PLANNED' || status === 'MAYBE' && activeField?.max`
  - **5.1.** `[If]` `/hour|hr/i.test(unit)`
    - **5.1.1.** `[Sequence]` Assign `plannedDelta`
      ```typescript
      plannedDelta = Math.round(activeField.max * TIME.MINUTES_PER_HOUR)
      ```
  - **5.2.** `[Else]` Otherwise
    - **5.2.1.** `[If]` `/min/i.test(unit)`
      - **5.2.1.1.** `[Sequence]` Assign `plannedDelta`
        ```typescript
        plannedDelta = Math.round(activeField.max)
        ```
    - **5.2.2.** `[Else]` Otherwise
      - **5.2.2.1.** `[If]` `item?.episodeDuration`
        - **5.2.2.1.1.** `[Sequence]` Assign `plannedDelta`
          ```typescript
          plannedDelta = Math.round(activeField.max * item.episodeDuration)
          ```
      - **5.2.2.2.** `[Else]` Otherwise
        - **5.2.2.2.1.** `[If]` `item?.runtime`
          - **5.2.2.2.1.1.** `[Sequence]` Assign `plannedDelta`
            ```typescript
            plannedDelta = Math.round(item.runtime)
            ```
- **6.** `[Return]` 
  ```json
  {
    "entryMinutes": "<entryMinutes>",
    "plannedDelta": "<plannedDelta>"
  }
  ```

#### `stepOtherAcc(e, acc)` (L2234)

- **1.** `[Sequence]` Define `item`
  ```typescript
  const item = e.other
  ```
- **2.** `[If]` `e.status === 'COMPLETED'`
- **3.** `[Else]` Otherwise
  - **3.1.** `[If]` `e.status === 'IN_PROGRESS'`
  - **3.2.** `[Else]` Otherwise
    - **3.2.1.** `[If]` `e.status === 'PLANNED' || e.status === 'MAYBE'`
    - **3.2.2.** `[Else]` Otherwise
      - **3.2.2.1.** `[If]` `e.status === 'ON_HOLD'`
      - **3.2.2.2.** `[Else]` Otherwise
        - **3.2.2.2.1.** `[If]` `e.status === 'DROPPED'`
- **4.** `[Sequence]` Assign `acc.statusCounts[e.status]`
  ```typescript
  acc.statusCounts[e.status] = (acc.statusCounts[e.status] ?? 0) + 1
  ```
- **5.** `[Sequence]` Define `fields`, `activeField`, `pv`, `rawProgress`, `rewatched`, `maxUnits`, `effectiveUnits`
  ```typescript
  const fields: Array<{ key: string; unit?: string; max?: number }> = Array.isArray(item?.progressFields) ? item.progressFields : []
  const activeField = fields.find((f) => f.key === item?.incrementFieldKey) || fields[0]
  const pv = (e.progressValues && typeof e.progressValues === "object" ? e.progressValues : {}) as Record<string, number>
  const rawProgress = activeField ? Number(pv[activeField.key] ?? 0) || 0 : Number(Object.values(pv)[0] ?? 0) || 0
  const rewatched = Number(e.rewatched ?? 0) || 0
  const maxUnits = activeField?.max ?? rawProgress
  const effectiveUnits = rawProgress + rewatched * maxUnits
  ```
- **6.** `[Sequence]` Assign `acc.totalUnits`
  ```typescript
  acc.totalUnits += effectiveUnits
  ```
- **7.** `[Sequence]` Calls `this.computeOtherEntryMinutes` and stores result as `{ entryMinutes, plannedDelta }`
- **8.** `[Sequence]` Assign `acc.totalTimeMinutes`
  ```typescript
  acc.totalTimeMinutes += entryMinutes
  ```
- **9.** `[Sequence]` Assign `acc.plannedMinutes`
  ```typescript
  acc.plannedMinutes += plannedDelta
  ```
- **10.** `[If]` `typeofe.score === 'number' && e.score > 0`
- **11.** `[Sequence]` Define `fmt`
  ```typescript
  const fmt = item?.format || 'other'
  ```
- **12.** `[Sequence]` Assign `acc.formatCounts[fmt]`
  ```typescript
  acc.formatCounts[fmt] = (acc.formatCounts[fmt] ?? 0) + 1
  ```
- **13.** `[If]` `item?.countryOfOrigin`
  - **13.1.** `[Sequence]` Assign `acc.countryCounts[item.countryOfOrigin]`
    ```typescript
    acc.countryCounts[item.countryOfOrigin] = (acc.countryCounts[item.countryOfOrigin] ?? 0) + 1
    ```
- **14.** `[Sequence]` Calls `resolveEntryDate` and stores result as `entryDate`
- **15.** `[Sequence]` Calls `recordActivityBuckets`
- **16.** `[Sequence]` Calls `Array.from` and stores result as `studioNames`
- **17.** `[Sequence]` Calls `recordGenreAndCreatorMaps`

#### `accumulateOtherStats(filteredEntries)` (L2296)

- **1.** `[Sequence]` Calls `this.initOtherAcc` and stores result as `acc`
- **2.** `[Loop]` Iterate `const e` over `filteredEntries`
  - **2.1.** `[Sequence]` Calls `this.stepOtherAcc`
- **3.** `[Return]`  — `acc`

#### `computeOtherStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L2304)

- **1.** `[Sequence]` Calls `this.fetchOtherStatsEntries` and stores result as `{ isPeriodFiltered, filteredEntries }`
- **2.** `[Sequence]` Calls `this.accumulateOtherStats` and stores result as `{ completedCount, currentCount, planningCount, onHoldCount, droppedCount, totalUnits, ...`
- **3.** `[Sequence]` Calls `calculateMeanAndStdDev` and stores result as `{ mean, stdDev }`
- **4.** `[Sequence]` Calls `buildScoreDistribution` and stores result as `scoreDist`
- **5.** `[Sequence]` Define `totalCount`
  ```typescript
  const totalCount = filteredEntries.length
  ```
- **6.** `[Sequence]` Calls `formatYearGraph` and stores result as `releaseYearGraph`
- **7.** `[Sequence]` Calls `formatYearGraph` and stores result as `activityYearGraph`
- **8.** `[Sequence]` Calls `formatTopGenres` and stores result as `topGenres`
- **9.** `[Sequence]` Calls `formatTopCreators` and stores result as `topCreators`
- **10.** `[Sequence]` Calls `formatMonthlyActivity` and stores result as `monthlyActivity`
- **11.** `[Sequence]` Calls `buildWeeklyAndDailyActivity` and stores result as `{ weeklyActivity, dayOfWeekActivity }`
- **12.** `[Return]` 
  ```json
  {
    "mediaType": "other",
    "isPeriodFiltered": "<isPeriodFiltered>",
    "period": "<period>",
    "overview": {
      "totalCount": "<totalCount>",
      "completedCount": "<completedCount>",
      "currentCount": "<currentCount>",
      "planningCount": "<planningCount>",
      "onHoldCount": "<onHoldCount>",
      "droppedCount": "<droppedCount>",
      "totalUnits": "<totalUnits>",
      "totalTimeMinutes": "<totalTimeMinutes>",
      "daysConsumed": "<Math.round(totalTimeMinutes / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR>",
      "daysPlanned": "<Math.round(plannedMinutes / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR>",
      "meanScore": "<mean>",
      "standardDeviation": "<stdDev>",
      "scoredCount": "<scores.length>"
    },
    "scoreDistribution": "<scoreDist>",
    "lengthDistribution": [],
    "formatDistribution": "<buildDistribution(formatCounts, totalCount)>",
    "statusDistribution": "<buildDistribution(statusCounts, totalCount)>",
    "countryDistribution": "<buildDistribution(countryCounts, totalCount)>",
    "releaseYearGraph": "<releaseYearGraph>",
    "activityYearGraph": "<activityYearGraph>",
    "topGenres": "<topGenres>",
    "topCreators": "<topCreators>",
    "monthlyActivity": "<monthlyActivity>",
    "weeklyActivity": "<weeklyActivity>",
    "dayOfWeekActivity": "<dayOfWeekActivity>"
  }
  ```

#### `getOtherStats(userId, isOwner, period)`: `Promise<MediaStatsResponse>` (L2374)

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, () => this.computeOtherStats(userId, isOwner, period), CACHE_TTL.ONE_DAY_SECONDS)`

#### `fetchAllDomainStatsForCombined(userId, isOwner, period)` (L2383)
Calculates overarching combined stats across all 8 media types.

- **1.** `[Sequence]` Calls `Promise.all` and stores result as `[anime, manga, movie, tv, game, book, music, other]`
- **2.** `[Sequence]` Define `allStats`
  ```typescript
  const allStats = [ { type: "anime", stats: anime }, { type: "manga", stats: manga }, { type: "movie", stats: movie }, { type: "tv", stats: tv }, { type: "game", stats: game }, { type: "book", stats: book }, ...
  ```
- **3.** `[Return]`  — `allStats`

#### `aggregateCombinedGenresAndBuckets(allStats)` (L2409)

- **1.** `[Sequence]` Define `combinedStatusCounts`
  ```typescript
  const combinedStatusCounts: Record<string, number> = {}
  ```
- **2.** `[Loop]` Iterate `const { stats }` over `allStats`
  - **2.1.** `[Loop]` Iterate `const st` over `stats.statusDistribution`
    - **2.1.1.** `[Sequence]` Assign `combinedStatusCounts[st.name]`
      ```typescript
      combinedStatusCounts[st.name] = (combinedStatusCounts[st.name] ?? 0) + st.count
      ```
- **3.** `[Sequence]` Define `combinedGenreMap`
  ```typescript
  const combinedGenreMap: Record<string, { count: number; scores: number[]; hours: number }> = {}
  ```
- **4.** `[Loop]` Iterate `const { stats }` over `allStats`
  - **4.1.** `[Loop]` Iterate `const g` over `stats.topGenres`
    - **4.1.1.** `[Sequence]` Define `gNode`
      ```typescript
      let gNode = combinedGenreMap[g.genre]
      ```
    - **4.1.2.** `[If]` `!gNode`
      - **4.1.2.1.** `[Sequence]` Assign `gNode`
        ```typescript
        gNode = { count: 0, scores: [], hours: 0 }
        ```
      - **4.1.2.2.** `[Sequence]` Assign `combinedGenreMap[g.genre]`
        ```typescript
        combinedGenreMap[g.genre] = gNode
        ```
    - **4.1.3.** `[Sequence]` Assign `gNode.count`
      ```typescript
      gNode.count += g.count
      ```
    - **4.1.4.** `[Sequence]` Assign `gNode.hours`
      ```typescript
      gNode.hours += g.hours
      ```
    - **4.1.5.** `[If]` `g.meanScore > 0`
- **5.** `[Sequence]` Define `topGenres`
  ```typescript
  const topGenres: TopGenreItem[] = Object.entries(combinedGenreMap).map(([genre, data]) => ({ genre, count: data.count, meanScore: data.scores.length > 0 ? Math.round((data.scores.reduce((a, b) => a + b, 0) / data.scores.length) * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR : 0, hours: Math.round(data.hours * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR, })).sort((a, b) => b.count - a.count).slice(0, BOREALIS_USER_STATS.TOP_ITEMS_LIMIT_20)
  ```
- **6.** `[Return]` 
  ```json
  {
    "combinedStatusCounts": "<combinedStatusCounts>",
    "topGenres": "<topGenres>"
  }
  ```

#### `aggregateCombinedOverview(allStats)` (L2443)

- **1.** `[Sequence]` Define `totalTitles`, `completedTitles`, `planningCount`, `daysPlanned`, `totalTimeMinutes`, `totalScoredCount`, `scoreWeightedSum`
  ```typescript
  let totalTitles = 0
  let completedTitles = 0
  let planningCount = 0
  let daysPlanned = 0
  let totalTimeMinutes = 0
  let totalScoredCount = 0
  let scoreWeightedSum = 0
  ```
- **2.** `[Loop]` Iterate `const { stats }` over `allStats`
  - **2.1.** `[Sequence]` Assign `totalTitles`
    ```typescript
    totalTitles += stats.overview.totalCount
    ```
  - **2.2.** `[Sequence]` Assign `completedTitles`
    ```typescript
    completedTitles += stats.overview.completedCount
    ```
  - **2.3.** `[Sequence]` Assign `planningCount`
    ```typescript
    planningCount += stats.overview.planningCount || 0
    ```
  - **2.4.** `[Sequence]` Assign `daysPlanned`
    ```typescript
    daysPlanned += stats.overview.daysPlanned || 0
    ```
  - **2.5.** `[Sequence]` Assign `totalTimeMinutes`
    ```typescript
    totalTimeMinutes += stats.overview.totalTimeMinutes
    ```
  - **2.6.** `[Sequence]` Assign `totalScoredCount`
    ```typescript
    totalScoredCount += stats.overview.scoredCount
    ```
  - **2.7.** `[Sequence]` Assign `scoreWeightedSum`
    ```typescript
    scoreWeightedSum += stats.overview.meanScore * stats.overview.scoredCount
    ```
- **3.** `[Sequence]` Define `overallMean`, `mediaBreakdown`, `combinedScoreBuckets`, `combinedUnrated`
  ```typescript
  const overallMean = totalScoredCount > 0 ? Math.round((scoreWeightedSum / totalScoredCount) * MATH.PERCENT) / MATH.PERCENT : 0
  const mediaBreakdown = allStats.map(({ type, stats }) => ({ mediaType: type, count: stats.overview.totalCount, hours: Math.round((stats.overview.totalTimeMinutes / TIME.MINUTES_PER_HOUR) * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR, percentage: totalTimeMinutes > 0 ? Math.round((stats.overview.totalTimeMinutes / totalTimeMinutes) * TIME.MS_PER_SECOND) / BOREALIS_MATH.ONE_DECIMAL_FACTOR : 0, }))
  const combinedScoreBuckets: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, ...
  let combinedUnrated = 0
  ```
- **4.** `[Loop]` Iterate `const { stats }` over `allStats`
  - **4.1.** `[Sequence]` Assign `combinedUnrated`
    ```typescript
    combinedUnrated += stats.scoreDistribution.unratedCount
    ```
  - **4.2.** `[Loop]` Iterate `const item` over `stats.scoreDistribution.scores`
    - **4.2.1.** `[Sequence]` Assign `combinedScoreBuckets[item.score]`
      ```typescript
      combinedScoreBuckets[item.score] = (combinedScoreBuckets[item.score] ?? 0) + item.count
      ```
- **5.** `[Sequence]` Define `scoreDist`, `varianceSum`
  ```typescript
  const scoreDist = { scores: Object.keys(combinedScoreBuckets) .map(Number) .sort((a, b) => a - b) .map((s) => ({ score: s, count: combinedScoreBuckets[s] ?? 0 })), unratedCount: combinedUnrated, }
  let varianceSum = 0
  ```
- **6.** `[Loop]` Iterate `const s` over `scoreDist.scores`
  - **6.1.** `[Sequence]` Assign `varianceSum`
    ```typescript
    varianceSum += Math.pow(s.score - overallMean, 2) * s.count
    ```
- **7.** `[Sequence]` Define `stdDev`
  ```typescript
  const stdDev = totalScoredCount > 0 ? Math.round(Math.sqrt(varianceSum / totalScoredCount) * MATH.PERCENT) / MATH.PERCENT : 0
  ```
- **8.** `[Sequence]` Calls `this.aggregateCombinedGenresAndBuckets` and stores result as `{ combinedStatusCounts, topGenres }`
- **9.** `[Return]` 
  ```json
  {
    "totalTitles": "<totalTitles>",
    "completedTitles": "<completedTitles>",
    "planningCount": "<planningCount>",
    "daysPlanned": "<daysPlanned>",
    "totalTimeMinutes": "<totalTimeMinutes>",
    "totalScoredCount": "<totalScoredCount>",
    "overallMean": "<overallMean>",
    "stdDev": "<stdDev>",
    "mediaBreakdown": "<mediaBreakdown>",
    "combinedStatusCounts": "<combinedStatusCounts>",
    "scoreDist": "<scoreDist>",
    "topGenres": "<topGenres>"
  }
  ```

#### `aggregateCombinedActivity(allStats)` (L2523)

- **1.** `[Sequence]` Define `combinedMonthlyMap`, `combinedWeeklyMap`, `combinedDayOfWeekMap`, `combinedCreatorMap`
  ```typescript
  const combinedMonthlyMap: Record<string, number> = {}
  const combinedWeeklyMap: Record<string, number> = {}
  const combinedDayOfWeekMap: Record<number, number> = {}
  const combinedCreatorMap: Record<string, { count: number; scores: number[] }> = {}
  ```
- **2.** `[Loop]` Iterate `const { stats }` over `allStats`
  - **2.1.** `[Loop]` Iterate `const m` over `stats.monthlyActivity`
    - **2.1.1.** `[Sequence]` Define `k`
      ```typescript
      const k = `${m.year}-${m.month}`
      ```
    - **2.1.2.** `[Sequence]` Assign `combinedMonthlyMap[k]`
      ```typescript
      combinedMonthlyMap[k] = (combinedMonthlyMap[k] ?? 0) + m.count
      ```
  - **2.2.** `[If]` `stats.weeklyActivity`
    - **2.2.1.** `[Loop]` Iterate `const w` over `stats.weeklyActivity`
      - **2.2.1.1.** `[Sequence]` Define `k`
        ```typescript
        const k = `${w.year}-${w.week}`
        ```
      - **2.2.1.2.** `[Sequence]` Assign `combinedWeeklyMap[k]`
        ```typescript
        combinedWeeklyMap[k] = (combinedWeeklyMap[k] ?? 0) + w.count
        ```
  - **2.3.** `[If]` `stats.dayOfWeekActivity`
    - **2.3.1.** `[Loop]` Iterate `const d` over `stats.dayOfWeekActivity`
      - **2.3.1.1.** `[Sequence]` Assign `combinedDayOfWeekMap[d.day]`
        ```typescript
        combinedDayOfWeekMap[d.day] = (combinedDayOfWeekMap[d.day] ?? 0) + d.count
        ```
  - **2.4.** `[If]` `stats.topCreators`
    - **2.4.1.** `[Loop]` Iterate `const c` over `stats.topCreators`
      - **2.4.1.1.** `[Sequence]` Define `cNode`
        ```typescript
        let cNode = combinedCreatorMap[c.name]
        ```
      - **2.4.1.2.** `[If]` `!cNode`
        - **2.4.1.2.1.** `[Sequence]` Assign `cNode`
          ```typescript
          cNode = { count: 0, scores: [] }
          ```
        - **2.4.1.2.2.** `[Sequence]` Assign `combinedCreatorMap[c.name]`
          ```typescript
          combinedCreatorMap[c.name] = cNode
          ```
      - **2.4.1.3.** `[Sequence]` Assign `cNode.count`
        ```typescript
        cNode.count += c.count
        ```
      - **2.4.1.4.** `[If]` `c.meanScore > 0`
- **3.** `[Sequence]` Calls `formatMonthlyActivity` and stores result as `monthlyActivity`
- **4.** `[Sequence]` Calls `formatTopCreators` and stores result as `topCreators`
- **5.** `[Sequence]` Calls `buildWeeklyAndDailyActivity` and stores result as `{ weeklyActivity, dayOfWeekActivity }`
- **6.** `[Return]` 
  ```json
  {
    "monthlyActivity": "<monthlyActivity>",
    "topCreators": "<topCreators>",
    "weeklyActivity": "<weeklyActivity>",
    "dayOfWeekActivity": "<dayOfWeekActivity>"
  }
  ```

#### `computeCombinedStats(userId, isOwner, period)`: `Promise<CombinedStatsResponse>` (L2567)

- **1.** `[Sequence]` Calls `this.fetchAllDomainStatsForCombined` and stores result as `allStats`
- **2.** `[Sequence]` Calls `this.aggregateCombinedOverview` and stores result as `{ totalTitles, completedTitles, planningCount, daysPlanned, totalTimeMinutes, totalScoredCount, overallMean, stdDev, mediaBreakdown, combinedStatusCounts, scoreDist, topGenres }`
- **3.** `[Sequence]` Calls `this.aggregateCombinedActivity` and stores result as `{ monthlyActivity, topCreators, weeklyActivity, dayOfWeekActivity }`
- **4.** `[Return]` 
  ```json
  {
    "isPeriodFiltered": "<Boolean(period?.year || period?.quarter || period?.month)>",
    "period": "<period>",
    "overview": {
      "totalTitles": "<totalTitles>",
      "completedTitles": "<completedTitles>",
      "planningCount": "<planningCount>",
      "totalTimeMinutes": "<totalTimeMinutes>",
      "daysConsumed": "<Math.round(totalTimeMinutes / BOREALIS_TIME.MINUTES_PER_DAY * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR>",
      "daysPlanned": "<Math.round(daysPlanned * BOREALIS_MATH.ONE_DECIMAL_FACTOR) / BOREALIS_MATH.ONE_DECIMAL_FACTOR>",
      "meanScore": "<overallMean>",
      "standardDeviation": "<stdDev>",
      "scoredCount": "<totalScoredCount>"
    },
    "mediaBreakdown": "<mediaBreakdown>",
    "statusDistribution": "<buildDistribution(combinedStatusCounts, totalTitles)>",
    "scoreDistribution": "<scoreDist>",
    "activityYearGraph": [],
    "topGenres": "<topGenres>",
    "topCreators": "<topCreators>",
    "monthlyActivity": "<monthlyActivity>",
    "weeklyActivity": "<weeklyActivity>",
    "dayOfWeekActivity": "<dayOfWeekActivity>"
  }
  ```

#### `getCombinedStats(userId, isOwner, period)`: `Promise<CombinedStatsResponse>` (L2597)

- **1.** `[Sequence]` Calls `this.buildStatsCacheKey` and stores result as `cacheKey`
- **2.** `[Return]`  — `cache.getOrSet(cacheKey, () => this.computeCombinedStats(userId, isOwner, period), CACHE_TTL.ONE_DAY_SECONDS)`

#### `invalidateUserStats(userId)`: `Promise<void>` (L2606)
Invalidate stats cache for a user.

- **1.** `[Sequence]` Define `verKey`
  ```typescript
  const verKey = `iris:stats:ver:${userId}`
  ```
- **2.** `[Sequence]` Cache `get` -> `current`
- **3.** `[Sequence]` Cache `set`

### `const mediaStatsService` (L2613)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/borealis/lists/_base/base-stats.serv.ts](./_base/base-stats.serv.md) ([[apps/borealis/lists/_base/base-stats.serv]]) — `BaseMediaStatsService`
- [apps/borealis/constants.ts](../constants.md) ([[apps/borealis/constants]]) — `BOREALIS_LIMITS`, `BOREALIS_LIST_STATS`, `BOREALIS_MATH`, `BOREALIS_TIME`, `BOREALIS_USER_STATS`, `DAYS_OF_WEEK_ORDER`
- [constants.ts](../../../constants.md) ([[constants]]) — `CACHE_TTL`, `MATH`, `TIME`
- [core/utils/cache.ts](../../../core/utils/cache.md) ([[core/utils/cache]]) — `cache`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`

### Called By / Imported By
- [apps/borealis/lists/lists.serv.ts](./lists.serv.md) ([[apps/borealis/lists/lists.serv]]) — `mediaStatsService`
