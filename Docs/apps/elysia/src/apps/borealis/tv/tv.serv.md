# tv.serv.ts

- **Source**: [`apps/borealis/tv/tv.serv.ts`](../../../../../../../apps/elysia/src/apps/borealis/tv/tv.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `BorealisTvServ extends BaseBorealisMediaService`

## Exported Types, Methods & Algorithms

### `interface TvCatalogQuery` (L13)

### `class BorealisTvServ` extends `BaseBorealisMediaService` (L37)

#### `buildCatalogFilterQuery(query, sortOrder)` (L38)

- **1.** `[Sequence]` Define `search`
  ```typescript
  const search = query?.search?.trim()
  ```
- **2.** `[Sequence]` Calls `parseList` and stores result as `genres`
- **3.** `[Sequence]` Calls `parseList` and stores result as `tags`
- **4.** `[Sequence]` Calls `parseList` and stores result as `formats`
- **5.** `[Sequence]` Calls `parseList` and stores result as `statuses`
- **6.** `[Sequence]` Define `years`
  ```typescript
  const years = parseList(query?.years).map((y) => Number(y)).filter((y) => !isNaN(y))
  ```
- **7.** `[Sequence]` Calls `parseList` and stores result as `networks`
- **8.** `[Sequence]` Database `query` on `Tv` and stores it as `q`
- **9.** `[If]` `search`
  - **9.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => or(m.titlePrimary.ilike(`%${search}%`), m.titleSecondary.ilike(`%${search}%`), m.titleNative.ilike(`%${search}%`)))
    ```
- **10.** `[If]` `genres.length > 0`
  - **10.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.genres.some((g) => g.genre.some((ge) => ge.name.in(genres))))
    ```
- **11.** `[If]` `tags.length > 0`
  - **11.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.tags.some((t) => t.tag.some((te) => te.name.in(tags))))
    ```
- **12.** `[If]` `formats.length > 0`
  - **12.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.showType.in(formats as Parameters<typeof m.showType.in>[0]))
    ```
- **13.** `[If]` `statuses.length > 0`
  - **13.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.status.in(statuses as Parameters<typeof m.status.in>[0]))
    ```
- **14.** `[If]` `years.length > 0`
  - **14.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.firstAiredYear.in(years))
    ```
- **15.** `[If]` `networks.length > 0`
  - **15.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.studios.some((s) => s.studio.some((st) => st.name.in(networks))))
    ```
- **16.** `[If]` `query?.cursor`
  - **16.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => (sortOrder === "asc" ? m.id.gt(query.cursor!) : m.id.lt(query.cursor!)))
    ```
- **17.** `[Return]`  — `q`

#### `formatCatalogItems(rawItems)` (L77)

- **1.** `[Sequence]` Calls `this.formatCatalogItems` and stores result as `items`
- **2.** `[Return]`  — `items`

#### `orderCatalogQuery(q, sortBy, sortOrder)` (L104)

- **1.** `[If]` `sortBy === 'score'`
  - **1.1.** `[Return]`  — `q.orderBy([(x) => (sortOrder === "asc" ? x.averageScore.asc({ nulls: "last" }) : x.averageScore.desc({ nulls: "last" })), (x) => x.id.asc()])`
- **2.** `[If]` `sortBy === 'title'`
  - **2.1.** `[Return]`  — `q.orderBy([(x) => (sortOrder === "asc" ? x.titlePrimary.asc() : x.titlePrimary.desc()), (x) => x.id.asc()])`
- **3.** `[If]` `sortBy === 'releaseDate'`
  - **3.1.** `[Return]`  — `q.orderBy([(x) => (sortOrder === "asc" ? x.firstAiredYear.asc({ nulls: "last" }) : x.firstAiredYear.desc({ nulls: "last" })), (x) => x.id.asc()])`
- **4.** `[If]` `sortBy === 'trending' || sortBy === 'favorites'`
  - **4.1.** `[Return]`  — `q.orderBy([(x) => (sortOrder === "asc" ? x.favorites.asc() : x.favorites.desc()), (x) => x.id.asc()])`
- **5.** `[If]` `sortBy === 'updatedAt'`
  - **5.1.** `[Return]`  — `q.orderBy([(x) => (sortOrder === "asc" ? x.updatedAt.asc() : x.updatedAt.desc()), (x) => x.id.asc()])`
- **6.** `[Return]`  — `q.orderBy([(x) => (sortOrder === "asc" ? x.popularity.asc() : x.popularity.desc()), (x) => x.id.asc()])`

#### `getCatalog(query)` (L123)

- **1.** `[Sequence]` Calls `Math.max` and stores result as `page`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `limit`
- **3.** `[Sequence]` Define `skip`, `sortBy`, `sortOrder`
  ```typescript
  const skip = query?.cursor ? 0 : (page - 1) * limit
  const sortBy = query?.sortBy ?? 'popularity'
  const sortOrder = query?.sortOrder ?? sortBy === "title" ? "asc" : "desc"
  ```
- **4.** `[Sequence]` Calls `this.buildCatalogFilterQuery` and stores result as `q`
- **5.** `[Sequence]` Calls `this.orderCatalogQuery` and stores result as `itemsQ`
- **6.** `[Sequence]` Calls `Promise.all` and stores result as `[total, rawItems]`
- **7.** `[Sequence]` Calls `this.formatCatalogItems` and stores result as `items`
- **8.** `[Sequence]` Define `hasMore`
  ```typescript
  const hasMore = skip + items.length < total
  ```
- **9.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<items>",
    "nextCursor": "<hasMore ? (items[items.length - 1]?.id ?? null) : null>",
    "hasMore": "<hasMore>",
    "total": "<total>",
    "pagination": {
      "page": "<page>",
      "limit": "<limit>",
      "total": "<total>",
      "totalPages": "<Math.ceil(total / limit) || 1>",
      "hasMore": "<hasMore>"
    }
  }
  ```

#### `getFilters()` (L165)

- **1.** `[Return]`  — `cache.getOrSet('borealis:filters:tv', async () => { const [statuses, formats, years, allGenres] = await Promise.all([ prisma.orm.public.Tv.groupBy("status").aggregate((a) => ({ count: a.count(), })), prisma.orm.public.Tv.groupBy("showType").aggregate((a) => ({ count: a.count(), ..., CACHE_TTL.TEN_MINUTES_SECONDS)`

#### `getById(id)` (L201)

- **1.** `[Sequence]` Database `first` on `Tv` and stores it as `load`
- **2.** `[Sequence]` Calls `load` and stores result as `tv`
- **3.** `[If]` `!tv`
  - **3.1.** `[Error]` Throws `NotFound` (HTTP 404) — `TV show with ID ${id} not found`
- **4.** `[If]` `!tv.tvdbUpdatedAt && tv.tvDBId`
  - **4.1.** `[Warning]` Logs warning — await MediaEntitySyncer.syncTv(id, tv.tvDBId).catch((err) => { console.warn("Background operation failed:", err) })
  - **4.2.** `[Sequence]` Assign `tv`
    ```typescript
    tv = (await load()) ?? tv
    ```
- **5.** `[Sequence]` Calls `MediaQueueManager.queueIfStale`
- **6.** `[Sequence]` Calls `fetchTopCharacters` and stores result as `characters`
- **7.** `[Sequence]` Define `t`
  ```typescript
  const t = tv
  ```
- **8.** `[Return]` 
  ```json
  {
    "success": true,
    "media": {
      "...pick(t, [ \"id\", \"titlePrimary\", \"titleSecondary\", \"titleNative\", \"coverImage\", \"bannerImage\", ...)": "...",
      "episodeDuration": "<t.averageRuntime ?? null>",
      "startDateYear": "<t.firstAiredYear ?? null>",
      "startDateMonth": "<t.firstAiredMonth ?? null>",
      "startDateDay": "<t.firstAiredDay ?? null>",
      "endDateYear": "<t.lastAiredYear ?? null>",
      "endDateMonth": "<t.lastAiredMonth ?? null>",
      "endDateDay": "<t.lastAiredDay ?? null>",
      "broadcastDays": "<t.broadcastDays ?? []>",
      "format": "<t.showType ?? null>",
      "networks": "<t.networks ?? []>",
      "synonyms": "<t.synonyms ?? []>",
      "nextAiringEpisodeNumber": null,
      "nextAiringAt": null,
      "externalLinks": "<t.sources ?? null>",
      "sources": "<t.sources ?? null>",
      "genres": "<flattenGenres(t.genres)>",
      "tags": "<flattenTags(t.tags)>",
      "studios": "<t.studios || [].filter((s) => Boolean(s.studio)).map((s) => s.studio!)>",
      "characters": "<characters>"
    }
  }
  ```

#### `refresh(id)` (L278)

- **1.** `[Sequence]` Database `first` on `Tv` and stores it as `tv`
- **2.** `[If]` `!tv`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `TV show with ID ${id} not found`
- **3.** `[Sequence]` Database `update` on `Tv`
- **4.** `[Warning]` Logs warning — await MediaQueueManager.enqueueMediaUpdate('TV', id, { externalId: tv.tvDBId, priority: 1, depth: 0, maxDepth: 0, triggeredBy: "manual", forceRefresh: true, ...).catch((err) => { console.warn("Background operation failed:", err) })
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "<`Metadata refresh requested for \"${tv.titlePrimary}\"`>",
    "timestamp": "<new Date().toISOString()>"
  }
  ```

#### `normalizeSimilarCandidates(rawCandidates)` (L304)

- **1.** `[Return]`  — `rawCandidates.map((candidate) => { const { genres, tags, ...rest } = candidate return { ...rest, genres: (genres || []).filter((g) => Boolean(g.genre)).map((g) => g.genre!), tags: (tags || []).filter((t) => Boolean(t.tag)).map((t) => t.tag!), } ...)`

#### `scoreSimilarCandidates(candidates, sourceGenreIds, sourceTagIds, sourceFormat)` (L320)

- **1.** `[Return]`  — `candidates.map((candidate) => { let similarityScore = 0 const candGenreIds = new Set(candidate.genres.map((g) => g.id)) const genreIntersection = Array.from(sourceGenreIds).filter((gid) => candGenreIds.has(gid)) const genreUnion = new Set([...sourceGenreIds, ...candGenreIds]) if (genreUnion.size > 0 && genreIntersection.length > 0) { similarityScore += Math.round((genreIntersection.length / genreUnion.size) * BOREALIS_SIMILARITY.GENRE_WEIGHT) ...)`

#### `formatSimilarItems(scored, limit)` (L364)

- **1.** `[Sequence]` Define `items`
  ```typescript
  const items = scored.filter((s) => s.similarityScore > 0).sort((a, b) => b.similarityScore - a.similarityScore).slice(0, limit).map(({ similarityScore, ...rest }) => rest)
  ```
- **2.** `[Return]`  — `items`

#### `getSimilar(id, limit = BOREALIS_LIMITS.SIMILAR_DEFAULT)` (L392)

- **1.** `[Sequence]` Database `first` on `Tv` and stores it as `source`
- **2.** `[If]` `!source`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `TV show with ID ${id} not found`
- **3.** `[Sequence]` Define `sourceGenres`, `sourceTags`, `sourceGenreIds`, `sourceTagIds`
  ```typescript
  const sourceGenres = source.genres || [].filter((g) => Boolean(g.genre)).map((g) => g.genre!)
  const sourceTags = source.tags || [].filter((t) => Boolean(t.tag)).map((t) => t.tag!)
  const sourceGenreIds = new Set(sourceGenres.map((g) => g.id))
  const sourceTagIds = new Set(sourceTags.map((t) => t.id))
  ```
- **4.** `[Sequence]` Database `query` on `Tv` and stores it as `candidatesQ`
- **5.** `[If]` `sourceGenreIds.size > 0 || sourceTagIds.size > 0 || source.showType`
  - **5.1.** `[Sequence]` Assign `candidatesQ`
    ```typescript
    candidatesQ = candidatesQ.where((m) => { const conds: ReturnType<typeof m.id.neq>[] = [] if (sourceGenreIds.size > 0) { conds.push(m.genres.some((g) => g.genreId.in(Array.from(sourceGenreIds)))) } if (sourceTagIds.size > 0) { conds.push(m.tags.some((t) => t.tagId.in(Array.from(sourceTagIds)))) ...
    ```
- **6.** `[Sequence]` Calls `candidatesQ.limit(BOREALIS_LIMITS.SIMILAR_CANDIDATES).include('genres', (g) => g.include("genre", (ge) => ge.select("id", "name"))).include('tags', (t) => t.include("tag", (te) => te.select("id", "name"))).all` and stores result as `rawCandidates`
- **7.** `[Sequence]` Calls `this.normalizeSimilarCandidates` and stores result as `candidates`
- **8.** `[Sequence]` Define `scored`
  ```typescript
  const scored = candidates.map((candidate) => { let similarityScore = 0 const candGenreIds = new Set(candidate.genres.map((g) => g.id)) const genreIntersection = Array.from(sourceGenreIds).filter((gid) => candGenreIds.has(gid)) const genreUnion = new Set([...sourceGenreIds, ...candGenreIds]) if (genreUnion.size > 0 && genreIntersection.length > 0) { similarityScore += Math.round((genreIntersection.length / genreUnion.size) * BOREALIS_SIMILARITY.GENRE_WEIGHT) ...)
  ```
- **9.** `[Sequence]` Calls `this.formatSimilarItems` and stores result as `items`
- **10.** `[Return]` 
  ```json
  {
    "success": true,
    "sourceId": "<id>",
    "items": "<items>"
  }
  ```

#### `getRelations(id)` (L474)

- **1.** `[Sequence]` Calls `fetchMediaRelations` and stores result as `hydrated`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "relations": "<hydrated.map((r) => ({ id: r.id, sourceType: r.sourceType, sourceId: r.sourceId, targetType: r.targetType, targetId: r.targetId, type: r.type, ...)>"
  }
  ```

#### `getCharacters(id)` (L491)

- **1.** `[Sequence]` Database `all` on `MediaCharacter` and stores it as `raw`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "characters": "<raw.map((c) => ({ id: c.id, mediaId: c.mediaId, mediaType: c.mediaType, characterId: c.characterId, actorId: c.actorId ?? null, role: c.role, ...)>"
  }
  ```

#### `getStaff(id)` (L532)

- **1.** `[Sequence]` Database `all` on `MediaStaff` and stores it as `raw`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "staff": "<raw.map((s) => ({ id: s.id, mediaId: s.mediaId, mediaType: s.mediaType, personId: s.personId, role: s.role, customRole: s.customRole ?? null, ...)>"
  }
  ```

#### `getSeasons(tvId)` (L560)

- **1.** `[Sequence]` Database `all` on `TvSeason` and stores it as `seasons`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "seasons": "<seasons.map((s) => pick(s, [\"id\", \"tvId\", \"seasonNumber\", \"titlePrimary\", \"titleSecondary\", \"description\", \"posterImage\", \"airDateYear\", \"airDateMonth\", \"airDateDay\", \"episodeCount\", \"trailers\"]))>"
  }
  ```

#### `getEpisodes(tvId)` (L570)

- **1.** `[Sequence]` Database `all` on `TvEpisode` and stores it as `episodes`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "episodes": "<[...episodes].sort((a, b) => a.seasonNumber - b.seasonNumber || a.episodeNumber - b.episodeNumber).map((e) => ({ ...pick(e, [ \"id\", \"tvId\", \"seasonId\", \"seasonNumber\", \"episodeNumber\", ...)>"
  }
  ```

#### `getImages(id)` (L609)

- **1.** `[Sequence]` Database `first` on `Tv` and stores it as `tv`
- **2.** `[If]` `!tv`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `TV show with ID ${id} not found`
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "images": {
      "thetvdb": "<imageSource(tv.images, 'thetvdb')>",
      "tmdb": "<imageSource(tv.images, 'tmdb')>",
      "imdb": "<imageSource(tv.images, 'imdb')>"
    }
  }
  ```

#### `getStats(id)` (L622)

- **1.** `[Sequence]` Database `first` on `Tv` and stores it as `tv`
- **2.** `[If]` `!tv`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `TV show with ID ${id} not found`
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "stats": {
      "averageScore": "<tv.averageScore ?? null>",
      "favorites": "<tv.favorites ?? 0>",
      "popularity": "<tv.popularity ?? 0>",
      "scoreDistribution": "<tv.scoreDistribution ?? {}>",
      "statusDistribution": "<tv.statusDistribution ?? {}>",
      "...pick(tv, [\"imdbRating\", \"imdbVotes\", \"tvmazeRating\", \"rottenTomatoesScore\"])": "..."
    }
  }
  ```

#### `getFriends(id, currentUserId)` (L637)

- **1.** `[If]` `!currentUserId`
  - **1.1.** `[Return]` 
    ```json
    {
      "success": true,
      "friends": []
    }
    ```
- **2.** `[Sequence]` Database `all` on `Friend` and stores it as `userFriends`
- **3.** `[Sequence]` Define `friendIds`
  ```typescript
  const friendIds = userFriends.map((f) => f.friendId)
  ```
- **4.** `[If]` `friendIds.length === 0`
  - **4.1.** `[Return]` 
    ```json
    {
      "success": true,
      "friends": []
    }
    ```
- **5.** `[Sequence]` Database `all` on `TvList` and stores it as `rawEntries`
- **6.** `[Sequence]` Define `friends`
  ```typescript
  const friends = rawEntries.map((raw) => { const profile = getProfileCustomization(raw.user?.customization) return { id: raw.id, userId: raw.userId, status: raw.status, score: raw.score, ...)
  ```
- **7.** `[Return]` 
  ```json
  {
    "success": true,
    "friends": "<friends>"
  }
  ```

#### `getPeople(id, query)` (L680)

- **1.** `[Sequence]` Calls `Math.max` and stores result as `page`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `limit`
- **3.** `[Sequence]` Define `skip`, `filterStatus`
  ```typescript
  const skip = page - 1 * limit
  const filterStatus = query?.status?.toUpperCase()?.trim()
  ```
- **4.** `[Sequence]` Database `query` on `TvList` and stores it as `q`
- **5.** `[If]` `filterStatus`
  - **5.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ status: filterStatus as Parameters<typeof prisma.orm.public.TvList.create>[0]["status"], })
    ```
- **6.** `[Sequence]` Calls `Promise.all` and stores result as `[total, rawEntries]`
- **7.** `[Sequence]` Define `people`
  ```typescript
  const people = rawEntries.map((raw) => { const profile = getProfileCustomization(raw.user?.customization) return { id: raw.id, userId: raw.userId, status: raw.status, score: raw.score, ...)
  ```
- **8.** `[Return]` 
  ```json
  {
    "success": true,
    "mediaType": "tv",
    "mediaId": "<id>",
    "total": "<total>",
    "page": "<page>",
    "limit": "<limit>",
    "totalPages": "<Math.ceil(total / limit) || 1>",
    "hasMore": "<page * limit < total>",
    "people": "<people>"
  }
  ```

#### `getRecommendations(id)` (L740)

- **1.** `[Sequence]` Database `all` on `MediaRecommendation` and stores it as `recs`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "recommendations": "<recs.map((r) => { const profile = getProfileCustomization(r.user?.customization) return { id: r.id, sourceType: r.sourceType, sourceId: r.sourceId, targetType: r.targetType, ...)>"
  }
  ```

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/borealis/constants.ts](../constants.md) ([[apps/borealis/constants]]) — `PAGINATION`, `BOREALIS_LIMITS`, `BOREALIS_SIMILARITY`, `CACHE_TTL`
- [apps/borealis/_shared/base-media.serv.ts](../_shared/base-media.serv.md) ([[apps/borealis/_shared/base-media.serv]]) — `BaseBorealisMediaService`
- [core/errors/http-errors.ts](../../../core/errors/http-errors.md) ([[core/errors/http-errors]]) — `NotFound`
- [apps/borealis/sync/media.queue.ts](../sync/media.queue.md) ([[apps/borealis/sync/media.queue]]) — `MediaQueueManager`
- [apps/borealis/_shared/media-relations.helper.ts](../_shared/media-relations.helper.md) ([[apps/borealis/_shared/media-relations.helper]]) — `fetchMediaRelations`
- [apps/borealis/sync/media-entity.syncer.ts](../sync/media-entity.syncer.md) ([[apps/borealis/sync/media-entity.syncer]]) — `MediaEntitySyncer`
- [apps/borealis/_shared/media-overview.helper.ts](../_shared/media-overview.helper.md) ([[apps/borealis/_shared/media-overview.helper]]) — `fetchTopCharacters`, `pick`, `flattenGenres`, `flattenTags`, `imageSource`
- [core/utils/cache.ts](../../../core/utils/cache.md) ([[core/utils/cache]]) — `cache`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`, `countOf`, `or`, `and`, `toDate`
- `@NamelessLiberty/db` — `MediaType`
- `@NamelessLiberty/shared` — `getProfileCustomization`

### Called By / Imported By
- [apps/borealis/tv/tv.ctrl.ts](./tv.ctrl.md) ([[apps/borealis/tv/tv.ctrl]]) — `BorealisTvServ`
