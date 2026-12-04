# movies.serv.ts

- **Source**: [`apps/borealis/movies/movies.serv.ts`](../../../../../../../apps/elysia/src/apps/borealis/movies/movies.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `BorealisMoviesServ extends BaseBorealisMediaService`

## Exported Types, Methods & Algorithms

### `interface MovieCatalogQuery` (L13)

### `class BorealisMoviesServ` extends `BaseBorealisMediaService` (L36)

#### `buildCatalogFilterQuery(query, sortOrder)` (L37)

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
- **7.** `[Sequence]` Database `query` on `Movie` and stores it as `q`
- **8.** `[If]` `search`
  - **8.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => or(m.titlePrimary.ilike(`%${search}%`), m.titleSecondary.ilike(`%${search}%`), m.titleNative.ilike(`%${search}%`)))
    ```
- **9.** `[If]` `genres.length > 0`
  - **9.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.genres.some((g) => g.genre.some((ge) => ge.name.in(genres))))
    ```
- **10.** `[If]` `tags.length > 0`
  - **10.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.tags.some((t) => t.tag.some((te) => te.name.in(tags))))
    ```
- **11.** `[If]` `formats.length > 0 && !formats.includes('MOVIE')`
  - **11.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.id.lt(0))
    ```
- **12.** `[If]` `statuses.length > 0`
  - **12.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.status.in(statuses as Parameters<typeof m.status.in>[0]))
    ```
- **13.** `[If]` `years.length > 0`
  - **13.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.releaseDateYear.in(years))
    ```
- **14.** `[If]` `query?.cursor`
  - **14.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => (sortOrder === "asc" ? m.id.gt(query.cursor!) : m.id.lt(query.cursor!)))
    ```
- **15.** `[Return]`  — `q`

#### `formatCatalogItems(rawItems)` (L72)

- **1.** `[Sequence]` Calls `this.formatCatalogItems` and stores result as `items`
- **2.** `[Return]`  — `items`

#### `getCatalog(query)` (L99)

- **1.** `[Sequence]` Calls `Math.max` and stores result as `page`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `limit`
- **3.** `[Sequence]` Define `skip`, `sortBy`, `sortOrder`
  ```typescript
  const skip = query?.cursor ? 0 : (page - 1) * limit
  const sortBy = query?.sortBy ?? 'popularity'
  const sortOrder = query?.sortOrder ?? sortBy === "title" ? "asc" : "desc"
  ```
- **4.** `[Sequence]` Calls `this.buildCatalogFilterQuery` and stores result as `q`
- **5.** `[Sequence]` Define `itemsQ`
  ```typescript
  let itemsQ = q
  ```
- **6.** `[If]` `sortBy === 'score'`
  - **6.1.** `[Sequence]` Assign `itemsQ`
    ```typescript
    itemsQ = itemsQ.orderBy([(x) => (sortOrder === "asc" ? x.averageScore.asc({ nulls: "last" }) : x.averageScore.desc({ nulls: "last" })), (x) => x.id.asc()])
    ```
- **7.** `[Else]` Otherwise
  - **7.1.** `[If]` `sortBy === 'title'`
    - **7.1.1.** `[Sequence]` Assign `itemsQ`
      ```typescript
      itemsQ = itemsQ.orderBy([(x) => (sortOrder === "asc" ? x.titlePrimary.asc() : x.titlePrimary.desc()), (x) => x.id.asc()])
      ```
  - **7.2.** `[Else]` Otherwise
    - **7.2.1.** `[If]` `sortBy === 'releaseDate'`
      - **7.2.1.1.** `[Sequence]` Assign `itemsQ`
        ```typescript
        itemsQ = itemsQ.orderBy([(x) => (sortOrder === "asc" ? x.releaseDateYear.asc({ nulls: "last" }) : x.releaseDateYear.desc({ nulls: "last" })), (x) => x.id.asc()])
        ```
    - **7.2.2.** `[Else]` Otherwise
      - **7.2.2.1.** `[If]` `sortBy === 'trending' || sortBy === 'favorites'`
        - **7.2.2.1.1.** `[Sequence]` Assign `itemsQ`
          ```typescript
          itemsQ = itemsQ.orderBy([(x) => (sortOrder === "asc" ? x.favorites.asc() : x.favorites.desc()), (x) => x.id.asc()])
          ```
      - **7.2.2.2.** `[Else]` Otherwise
        - **7.2.2.2.1.** `[If]` `sortBy === 'updatedAt'`
          - **7.2.2.2.1.1.** `[Sequence]` Assign `itemsQ`
            ```typescript
            itemsQ = itemsQ.orderBy([(x) => (sortOrder === "asc" ? x.updatedAt.asc() : x.updatedAt.desc()), (x) => x.id.asc()])
            ```
        - **7.2.2.2.2.** `[Else]` Otherwise
          - **7.2.2.2.2.1.** `[Sequence]` Assign `itemsQ`
            ```typescript
            itemsQ = itemsQ.orderBy([(x) => (sortOrder === "asc" ? x.popularity.asc() : x.popularity.desc()), (x) => x.id.asc()])
            ```
- **8.** `[Sequence]` Calls `Promise.all` and stores result as `[total, rawItems]`
- **9.** `[Sequence]` Calls `this.formatCatalogItems` and stores result as `items`
- **10.** `[Sequence]` Define `hasMore`
  ```typescript
  const hasMore = skip + items.length < total
  ```
- **11.** `[Return]` 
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

#### `getFilters()` (L154)

- **1.** `[Return]`  — `cache.getOrSet('borealis:filters:movies', async () => { const [statuses, years, totalMovies, allGenres] = await Promise.all([ prisma.orm.public.Movie.groupBy("status").aggregate((a) => ({ count: a.count(), })), prisma.orm.public.Movie.groupBy("releaseDateYear").aggregate((a) => ({ count: a.count(), ..., CACHE_TTL.TEN_MINUTES_SECONDS)`

#### `getById(id)` (L188)

- **1.** `[Sequence]` Database `first` on `Movie` and stores it as `load`
- **2.** `[Sequence]` Calls `load` and stores result as `movie`
- **3.** `[If]` `!movie`
  - **3.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Movie with ID ${id} not found`
- **4.** `[If]` `!movie.tvdbUpdatedAt && movie.tvDBId`
  - **4.1.** `[Warning]` Logs warning — await MediaEntitySyncer.syncMovie(id, movie.tvDBId).catch((err) => { console.warn("Background operation failed:", err) })
  - **4.2.** `[Sequence]` Assign `movie`
    ```typescript
    movie = (await load()) ?? movie
    ```
- **5.** `[Sequence]` Calls `MediaQueueManager.queueIfStale`
- **6.** `[Sequence]` Calls `fetchTopCharacters` and stores result as `characters`
- **7.** `[Sequence]` Define `m`
  ```typescript
  const m = movie
  ```
- **8.** `[Return]` 
  ```json
  {
    "success": true,
    "media": {
      "...pick(m, [ \"id\", \"titlePrimary\", \"titleSecondary\", \"titleNative\", \"coverImage\", \"bannerImage\", ...)": "...",
      "duration": "<m.runtime ?? null>",
      "budget": "<m.budget !== null && m.budget !== undefined ? Number(m.budget) : null>",
      "revenue": "<m.revenue !== null && m.revenue !== undefined ? Number(m.revenue) : null>",
      "startDateYear": "<m.releaseDateYear ?? null>",
      "startDateMonth": "<m.releaseDateMonth ?? null>",
      "startDateDay": "<m.releaseDateDay ?? null>",
      "format": "MOVIE",
      "synonyms": "<m.synonyms ?? []>",
      "externalLinks": "<m.sources ?? null>",
      "sources": "<m.sources ?? null>",
      "genres": "<flattenGenres(m.genres)>",
      "tags": "<flattenTags(m.tags)>",
      "studios": "<m.studios || [].filter((s) => Boolean(s.studio)).map((s) => s.studio!)>",
      "characters": "<characters>"
    }
  }
  ```

#### `refresh(id)` (L256)

- **1.** `[Sequence]` Database `first` on `Movie` and stores it as `movie`
- **2.** `[If]` `!movie`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Movie with ID ${id} not found`
- **3.** `[Sequence]` Database `update` on `Movie`
- **4.** `[Warning]` Logs warning — await MediaQueueManager.enqueueMediaUpdate('MOVIE', id, { externalId: movie.tvDBId, priority: 1, depth: 0, maxDepth: 0, triggeredBy: "manual", forceRefresh: true, ...).catch((err) => { console.warn("Background operation failed:", err) })
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "<`Metadata refresh requested for \"${movie.titlePrimary}\"`>",
    "timestamp": "<new Date().toISOString()>"
  }
  ```

#### `normalizeSimilarCandidates(rawCandidates)` (L284)

- **1.** `[Return]`  — `rawCandidates.map((candidate) => { const { genres, tags, ...rest } = candidate return { ...rest, genres: (genres || []).filter((g) => Boolean(g.genre)).map((g) => g.genre!), tags: (tags || []).filter((t) => Boolean(t.tag)).map((t) => t.tag!), } ...)`

#### `scoreSimilarCandidates(candidates, sourceGenreIds, sourceTagIds, sourceFormat)` (L300)

- **1.** `[Return]`  — `candidates.map((candidate) => { let similarityScore = 0 const candGenreIds = new Set(candidate.genres.map((g) => g.id)) const genreIntersection = Array.from(sourceGenreIds).filter((gid) => candGenreIds.has(gid)) const genreUnion = new Set([...sourceGenreIds, ...candGenreIds]) if (genreUnion.size > 0 && genreIntersection.length > 0) { similarityScore += Math.round((genreIntersection.length / genreUnion.size) * BOREALIS_SIMILARITY.GENRE_WEIGHT) ...)`

#### `getSimilar(id, limit = BOREALIS_LIMITS.SIMILAR_DEFAULT)` (L344)

- **1.** `[Sequence]` Database `first` on `Movie` and stores it as `source`
- **2.** `[If]` `!source`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Movie with ID ${id} not found`
- **3.** `[Sequence]` Define `sourceGenres`, `sourceTags`, `sourceGenreIds`, `sourceTagIds`
  ```typescript
  const sourceGenres = source.genres || [].filter((g) => Boolean(g.genre)).map((g) => g.genre!)
  const sourceTags = source.tags || [].filter((t) => Boolean(t.tag)).map((t) => t.tag!)
  const sourceGenreIds = new Set(sourceGenres.map((g) => g.id))
  const sourceTagIds = new Set(sourceTags.map((t) => t.id))
  ```
- **4.** `[Sequence]` Database `query` on `Movie` and stores it as `candidatesQ`
- **5.** `[If]` `sourceGenreIds.size > 0 || sourceTagIds.size > 0`
  - **5.1.** `[Sequence]` Assign `candidatesQ`
    ```typescript
    candidatesQ = candidatesQ.where((m) => { const conds: ReturnType<typeof m.id.neq>[] = [] if (sourceGenreIds.size > 0) { conds.push(m.genres.some((g) => g.genreId.in(Array.from(sourceGenreIds)))) } if (sourceTagIds.size > 0) { conds.push(m.tags.some((t) => t.tagId.in(Array.from(sourceTagIds)))) ...
    ```
- **6.** `[Sequence]` Calls `candidatesQ.limit(BOREALIS_LIMITS.SIMILAR_CANDIDATES).include('genres', (g) => g.include("genre", (ge) => ge.select("id", "name"))).include('tags', (t) => t.include("tag", (te) => te.select("id", "name"))).all` and stores result as `rawCandidates`
- **7.** `[Sequence]` Calls `this.normalizeSimilarCandidates` and stores result as `candidates`
- **8.** `[Sequence]` Define `scored`, `items`
  ```typescript
  const scored = candidates.map((candidate) => { let similarityScore = 0 const candGenreIds = new Set(candidate.genres.map((g) => g.id)) const genreIntersection = Array.from(sourceGenreIds).filter((gid) => candGenreIds.has(gid)) const genreUnion = new Set([...sourceGenreIds, ...candGenreIds]) if (genreUnion.size > 0 && genreIntersection.length > 0) { similarityScore += Math.round((genreIntersection.length / genreUnion.size) * BOREALIS_SIMILARITY.GENRE_WEIGHT) ...)
  const items = scored.filter((s) => s.similarityScore > 0).sort((a, b) => b.similarityScore - a.similarityScore).slice(0, limit).map(({ similarityScore, ...rest }) => rest)
  ```
- **9.** `[Return]` 
  ```json
  {
    "success": true,
    "sourceId": "<id>",
    "items": "<items>"
  }
  ```

#### `getRelations(id)` (L427)

- **1.** `[Sequence]` Calls `fetchMediaRelations` and stores result as `hydrated`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "relations": "<hydrated.map((r) => ({ id: r.id, sourceType: r.sourceType, sourceId: r.sourceId, targetType: r.targetType, targetId: r.targetId, type: r.type, ...)>"
  }
  ```

#### `getCharacters(id)` (L444)

- **1.** `[Sequence]` Database `all` on `MediaCharacter` and stores it as `raw`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "characters": "<raw.map((c) => ({ id: c.id, mediaId: c.mediaId, mediaType: c.mediaType, characterId: c.characterId, actorId: c.actorId ?? null, role: c.role, ...)>"
  }
  ```

#### `getStaff(id)` (L485)

- **1.** `[Sequence]` Database `all` on `MediaStaff` and stores it as `raw`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "staff": "<raw.map((s) => ({ id: s.id, mediaId: s.mediaId, mediaType: s.mediaType, personId: s.personId, role: s.role, customRole: s.customRole ?? null, ...)>"
  }
  ```

#### `getImages(id)` (L513)

- **1.** `[Sequence]` Database `first` on `Movie` and stores it as `movie`
- **2.** `[If]` `!movie`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Movie with ID ${id} not found`
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "images": {
      "tmdb": "<imageSource(movie.images, 'tmdb')>",
      "imdb": "<imageSource(movie.images, 'imdb')>",
      "thetvdb": "<imageSource(movie.images, 'thetvdb')>"
    }
  }
  ```

#### `getStats(id)` (L526)

- **1.** `[Sequence]` Database `first` on `Movie` and stores it as `movie`
- **2.** `[If]` `!movie`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Movie with ID ${id} not found`
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "stats": {
      "averageScore": "<movie.averageScore ?? null>",
      "favorites": "<movie.favorites ?? 0>",
      "popularity": "<movie.popularity ?? 0>",
      "scoreDistribution": "<movie.scoreDistribution ?? {}>",
      "statusDistribution": "<movie.statusDistribution ?? {}>",
      "imdbRating": "<movie.imdbRating ?? null>",
      "imdbVotes": "<movie.imdbVotes ?? null>"
    }
  }
  ```

#### `getFriends(id, currentUserId)` (L542)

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
- **5.** `[Sequence]` Database `all` on `MovieList` and stores it as `rawEntries`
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

#### `getPeople(id, query)` (L585)

- **1.** `[Sequence]` Calls `Math.max` and stores result as `page`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `limit`
- **3.** `[Sequence]` Define `skip`, `filterStatus`
  ```typescript
  const skip = page - 1 * limit
  const filterStatus = query?.status?.toUpperCase()?.trim()
  ```
- **4.** `[Sequence]` Database `query` on `MovieList` and stores it as `q`
- **5.** `[If]` `filterStatus`
  - **5.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ status: filterStatus as Parameters<typeof prisma.orm.public.MovieList.create>[0]["status"], })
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
    "mediaId": "<id>",
    "total": "<total>",
    "page": "<page>",
    "limit": "<limit>",
    "totalPages": "<Math.ceil(total / limit) || 1>",
    "hasMore": "<page * limit < total>",
    "people": "<people>"
  }
  ```

#### `getRecommendations(id)` (L644)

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
- [apps/borealis/movies/movies.ctrl.ts](./movies.ctrl.md) ([[apps/borealis/movies/movies.ctrl]]) — `BorealisMoviesServ`
