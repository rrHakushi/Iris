# anime.serv.ts

- **Source**: [`apps/borealis/anime/anime.serv.ts`](../../../../../../../apps/elysia/src/apps/borealis/anime/anime.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `BorealisAnimeServ extends BaseBorealisMediaService`

## Exported Types, Methods & Algorithms

### `interface AnimeCatalogQuery` (L13)

### `class BorealisAnimeServ` extends `BaseBorealisMediaService` (L37)

#### `buildCatalogFilterQuery(query, sortOrder)` (L38)

- **1.** `[Sequence]` Define `search`
  ```typescript
  const search = query?.search?.trim()
  ```
- **2.** `[Sequence]` Calls `parseList` and stores result as `genres`
- **3.** `[Sequence]` Calls `parseList` and stores result as `tags`
- **4.** `[Sequence]` Calls `parseList` and stores result as `formats`
- **5.** `[Sequence]` Calls `parseList` and stores result as `statuses`
- **6.** `[Sequence]` Define `years`, `season`
  ```typescript
  const years = parseList(query?.years).map((y) => Number(y)).filter((y) => !isNaN(y))
  const season = query?.season?.trim()
  ```
- **7.** `[Sequence]` Database `query` on `Anime` and stores it as `q`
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
- **11.** `[If]` `formats.length > 0`
  - **11.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.format.in(formats as AnimeFormat[]))
    ```
- **12.** `[If]` `statuses.length > 0`
  - **12.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.status.in(statuses as MediaStatus[]))
    ```
- **13.** `[If]` `years.length > 0`
  - **13.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.seasonYear.in(years))
    ```
- **14.** `[If]` `season`
  - **14.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ seasonSeason: season as AnimeSeason })
    ```
- **15.** `[If]` `query?.cursor`
  - **15.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => (sortOrder === "asc" ? m.id.gt(query.cursor!) : m.id.lt(query.cursor!)))
    ```
- **16.** `[Return]`  — `q`

#### `formatCatalogItems(rawItems)` (L77)

- **1.** `[Sequence]` Calls `this.formatCatalogItems` and stores result as `items`
- **2.** `[Return]`  — `items`

#### `orderCatalogQuery(q, sortBy, sortOrder)` (L104)

- **1.** `[If]` `sortBy === 'score'`
  - **1.1.** `[Return]`  — `q.orderBy([(x) => (sortOrder === "asc" ? x.averageScore.asc({ nulls: "last" }) : x.averageScore.desc({ nulls: "last" })), (x) => x.id.asc()])`
- **2.** `[If]` `sortBy === 'title'`
  - **2.1.** `[Return]`  — `q.orderBy([(x) => (sortOrder === "asc" ? x.titlePrimary.asc() : x.titlePrimary.desc()), (x) => x.id.asc()])`
- **3.** `[If]` `sortBy === 'releaseDate'`
  - **3.1.** `[Return]`  — `q.orderBy([(x) => (sortOrder === "asc" ? x.seasonYear.asc({ nulls: "last" }) : x.seasonYear.desc({ nulls: "last" })), (x) => x.id.asc()])`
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

#### `getFilters()` (L183)

- **1.** `[Return]`  — `cache.getOrSet('borealis:filters:anime', async () => { const [statuses, formats, years, seasons, allGenres] = await Promise.all([ prisma.orm.public.Anime.groupBy("status").aggregate((a) => ({ count: a.count(), })), prisma.orm.public.Anime.groupBy("format").aggregate((a) => ({ count: a.count(), ..., CACHE_TTL.TEN_MINUTES_SECONDS)`

#### `getById(id)` (L223)

- **1.** `[Sequence]` Database `first` on `Anime` and stores it as `load`
- **2.** `[Sequence]` Calls `load` and stores result as `anime`
- **3.** `[If]` `!anime`
  - **3.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Anime with ID ${id} not found`
- **4.** `[If]` `!anime.alUpdatedAt && anime.anilistId`
  - **4.1.** `[Warning]` Logs warning — await MediaEntitySyncer.syncAnime(id, anime.anilistId).catch((err) => { console.warn("Background operation failed:", err) })
  - **4.2.** `[Sequence]` Assign `anime`
    ```typescript
    anime = (await load()) ?? anime
    ```
- **5.** `[Sequence]` Calls `MediaQueueManager.queueIfStale`
- **6.** `[Sequence]` Calls `fetchTopCharacters` and stores result as `characters`
- **7.** `[Sequence]` Define `a`
  ```typescript
  const a = anime
  ```
- **8.** `[Return]` 
  ```json
  {
    "success": true,
    "media": {
      "id": "<a.id>",
      "anilistId": "<a.anilistId ?? null>",
      "malId": "<a.malId ?? null>",
      "aniDBId": "<a.aniDBId ?? null>",
      "tvDBId": "<a.tvDBId ?? null>",
      "bangumiId": "<a.bangumiId ?? null>",
      "kitsuId": "<a.kitsuId ?? null>",
      "titlePrimary": "<a.titlePrimary>",
      "titleSecondary": "<a.titleSecondary ?? null>",
      "titleNative": "<a.titleNative ?? null>",
      "coverImage": "<a.coverImage ?? null>",
      "bannerImage": "<a.bannerImage ?? null>",
      "description": "<a.description ?? null>",
      "hashtag": "<a.hashtag ?? null>",
      "countryOfOrigin": "<a.countryOfOrigin ?? null>",
      "episodeCount": "<a.episodeCount ?? null>",
      "episodeDuration": "<a.episodeDuration ?? null>",
      "startDateYear": "<a.startDateYear ?? null>",
      "startDateMonth": "<a.startDateMonth ?? null>",
      "startDateDay": "<a.startDateDay ?? null>",
      "endDateYear": "<a.endDateYear ?? null>",
      "endDateMonth": "<a.endDateMonth ?? null>",
      "endDateDay": "<a.endDateDay ?? null>",
      "genres": "<a.genres || [].filter((g) => Boolean(g.genre)).map((g) => g.genre!)>",
      "tags": "<a.tags || [].filter((t) => Boolean(t.tag)).map((t) => t.tag!)>",
      "source": "<a.source>",
      "format": "<a.format>",
      "status": "<a.status>",
      "seasonSeason": "<a.seasonSeason>",
      "seasonYear": "<a.seasonYear ?? null>",
      "averageScore": "<a.averageScore ?? null>",
      "favorites": "<a.favorites>",
      "popularity": "<a.popularity>",
      "isAdult": "<a.isAdult>",
      "synonyms": "<a.synonyms ?? []>",
      "themeSongs": "<a.themeSongs ?? null>",
      "ageRating": "<a.ageRating ?? null>",
      "ageRatingGuide": "<a.ageRatingGuide ?? null>",
      "nextAiringEpisodeNumber": "<a.nextAiringEpisodeNumber ?? null>",
      "nextAiringAt": "<a.nextAiringAt ?? null>",
      "updatedAt": "<a.updatedAt>",
      "studios": "<a.studios || [].filter((s) => Boolean(s.studio)).map((s) => ({ id: s.id ?? s.studio!.id, isMain: Boolean(s.isMain), studio: s.studio!, }))>",
      "trailers": "<a.trailers ?? null>",
      "externalLinks": "<a.externalLinks ?? null>",
      "sources": "<a.sources ?? null>",
      "characters": "<characters>"
    }
  }
  ```

#### `refresh(id)` (L307)

- **1.** `[Sequence]` Database `first` on `Anime` and stores it as `anime`
- **2.** `[If]` `!anime`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Anime with ID ${id} not found`
- **3.** `[Sequence]` Database `update` on `Anime`
- **4.** `[Warning]` Logs warning — await MediaQueueManager.enqueueMediaUpdate('ANIME', id, { externalId: anime.anilistId, priority: 1, depth: 0, maxDepth: 0, triggeredBy: "manual", forceRefresh: true, ...).catch((err) => { console.warn("Background operation failed:", err) })
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "<`Metadata refresh requested for \"${anime.titlePrimary}\"`>",
    "timestamp": "<new Date().toISOString()>"
  }
  ```

#### `normalizeSimilarCandidates(rawCandidates)` (L335)

- **1.** `[Return]`  — `rawCandidates.map((candidate) => ({ ...candidate, genres: (candidate.genres || []).filter((g) => Boolean(g.genre)).map((g) => g.genre!), tags: (candidate.tags || []).filter((t) => Boolean(t.tag)).map((t) => t.tag!), }))`

#### `scoreSimilarCandidates(candidates, sourceGenreIds, sourceTagIds, sourceFormat)` (L348)

- **1.** `[Return]`  — `candidates.map((candidate) => { let similarityScore = 0 const candGenreIds = new Set(candidate.genres.map((g) => g.id)) const genreIntersection = Array.from(sourceGenreIds).filter((gid) => candGenreIds.has(gid)) const genreUnion = new Set([...sourceGenreIds, ...candGenreIds]) if (genreUnion.size > 0 && genreIntersection.length > 0) { similarityScore += Math.round((genreIntersection.length / genreUnion.size) * BOREALIS_SIMILARITY.GENRE_WEIGHT) ...)`

#### `formatSimilarAnimeItem(s)` (L402)

- **1.** `[Return]` 
  ```json
  {
    "id": "<s.id>",
    "titlePrimary": "<s.titlePrimary>",
    "titleSecondary": "<s.titleSecondary ?? null>",
    "titleNative": "<s.titleNative ?? null>",
    "coverImage": "<s.coverImage ?? null>",
    "bannerImage": "<s.bannerImage ?? null>",
    "averageScore": "<s.averageScore ?? null>",
    "format": "<s.format ? String(s.format) : null>",
    "status": "<s.status ? String(s.status) : null>",
    "startDateYear": "<s.startDateYear ?? null>",
    "description": "<s.description ?? null>",
    "genres": "<s.genres>",
    "tags": "<s.tags>"
  }
  ```

#### `getSimilar(id, limit = BOREALIS_LIMITS.SIMILAR_DEFAULT)` (L434)

- **1.** `[Sequence]` Database `first` on `Anime` and stores it as `source`
- **2.** `[If]` `!source`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Anime with ID ${id} not found`
- **3.** `[Sequence]` Define `sourceGenres`, `sourceTags`, `sourceGenreIds`, `sourceTagIds`, `sourceStudioIds`
  ```typescript
  const sourceGenres = source.genres || [].filter((g) => Boolean(g.genre)).map((g) => g.genre!)
  const sourceTags = source.tags || [].filter((t) => Boolean(t.tag)).map((t) => t.tag!)
  const sourceGenreIds = new Set(sourceGenres.map((g) => g.id))
  const sourceTagIds = new Set(sourceTags.map((t) => t.id))
  const sourceStudioIds = new Set(source.studios.map((s) => s.studioId))
  ```
- **4.** `[Sequence]` Database `query` on `Anime` and stores it as `candidatesQ`
- **5.** `[If]` `sourceGenreIds.size > 0 || sourceTagIds.size > 0 || sourceStudioIds.size > 0 || source.format`
  - **5.1.** `[Sequence]` Assign `candidatesQ`
    ```typescript
    candidatesQ = candidatesQ.where((a) => { const conds: ReturnType<typeof a.format.eq>[] = [] if (sourceGenreIds.size > 0) { conds.push(a.genres.some((g) => g.genreId.in(Array.from(sourceGenreIds)))) } if (sourceTagIds.size > 0) { conds.push(a.tags.some((t) => t.tagId.in(Array.from(sourceTagIds)))) ...
    ```
- **6.** `[Sequence]` Calls `candidatesQ.limit(BOREALIS_LIMITS.SIMILAR_CANDIDATES).include('genres', (g) => g.include("genre", (ge) => ge.select("id", "name"))).include('tags', (t) => t.include("tag", (te) => te.select("id", "name"))).include('studios', (st) => st.include("studio", (s) => s.select("id", "name"))).all` and stores result as `rawCandidates`
- **7.** `[Sequence]` Calls `this.normalizeSimilarCandidates` and stores result as `candidates`
- **8.** `[Sequence]` Calls `this.scoreSimilarCandidates` and stores result as `scored`
- **9.** `[Sequence]` Define `items`
  ```typescript
  const items = scored.filter((s) => s.similarityScore > 0).sort((a, b) => b.similarityScore - a.similarityScore).slice(0, limit).map((s) => this.formatSimilarAnimeItem(s))
  ```
- **10.** `[Return]` 
  ```json
  {
    "success": true,
    "sourceId": "<id>",
    "items": "<items>"
  }
  ```

#### `getRelations(id)` (L512)

- **1.** `[Sequence]` Calls `fetchMediaRelations` and stores result as `hydrated`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "relations": "<hydrated.map((r) => ({ id: r.id, sourceType: r.sourceType, sourceId: r.sourceId, targetType: r.targetType, targetId: r.targetId, type: r.type, ...)>"
  }
  ```

#### `getCharacters(id)` (L529)

- **1.** `[Sequence]` Database `all` on `MediaCharacter` and stores it as `raw`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "characters": "<raw.map((c) => ({ id: c.id, mediaId: c.mediaId, mediaType: c.mediaType, characterId: c.characterId, actorId: c.actorId ?? null, role: c.role, ...)>"
  }
  ```

#### `getStaff(id)` (L570)

- **1.** `[Sequence]` Database `all` on `MediaStaff` and stores it as `raw`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "staff": "<raw.map((s) => ({ id: s.id, mediaId: s.mediaId, mediaType: s.mediaType, personId: s.personId, role: s.role, customRole: s.customRole ?? null, ...)>"
  }
  ```

#### `getEpisodes(id)` (L598)

- **1.** `[Sequence]` Database `all` on `AnimeEpisode` and stores it as `episodes`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "episodes": "<episodes>"
  }
  ```

#### `getImages(id)` (L605)

- **1.** `[Sequence]` Database `first` on `Anime` and stores it as `anime`
- **2.** `[If]` `!anime`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Anime with ID ${id} not found`
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "images": {
      "mal": "<imageSource(anime.images, 'mal')>",
      "anilist": "<imageSource(anime.images, 'anilist')>",
      "thetvdb": "<imageSource(anime.images, 'thetvdb')>"
    }
  }
  ```

#### `getStats(id)` (L618)

- **1.** `[Sequence]` Database `first` on `Anime` and stores it as `anime`
- **2.** `[If]` `!anime`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Anime with ID ${id} not found`
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "stats": {
      "averageScore": "<anime.averageScore ?? null>",
      "alAverageScore": "<anime.alAverageScore ?? null>",
      "alPopularity": "<anime.alPopularity ?? null>",
      "alFavorites": "<anime.alFavorites ?? null>",
      "malPopularity": "<anime.malPopularity ?? null>",
      "malFavorites": "<anime.malFavorites ?? null>",
      "malAverageScore": "<anime.malAverageScore ?? null>",
      "scoreDistribution": "<anime.scoreDistribution ?? {}>",
      "statusDistribution": "<anime.statusDistribution ?? {}>",
      "favorites": "<anime.favorites ?? 0>"
    }
  }
  ```

#### `getFriends(id, currentUserId)` (L639)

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
- **5.** `[Sequence]` Database `all` on `AnimeList` and stores it as `rawEntries`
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

#### `getPeople(id, query)` (L682)

- **1.** `[Sequence]` Calls `Math.max` and stores result as `page`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `limit`
- **3.** `[Sequence]` Define `skip`, `filterStatus`
  ```typescript
  const skip = page - 1 * limit
  const filterStatus = query?.status?.toUpperCase()?.trim()
  ```
- **4.** `[Sequence]` Database `query` on `AnimeList` and stores it as `q`
- **5.** `[If]` `filterStatus`
  - **5.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ status: filterStatus as ListStatus })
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
    "mediaType": "anime",
    "mediaId": "<id>",
    "total": "<total>",
    "page": "<page>",
    "limit": "<limit>",
    "totalPages": "<Math.ceil(total / limit) || 1>",
    "hasMore": "<page * limit < total>",
    "people": "<people>"
  }
  ```

#### `getRecommendations(id)` (L738)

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
- [apps/borealis/_shared/media-overview.helper.ts](../_shared/media-overview.helper.md) ([[apps/borealis/_shared/media-overview.helper]]) — `imageSource`, `fetchTopCharacters`
- [core/utils/cache.ts](../../../core/utils/cache.md) ([[core/utils/cache]]) — `cache`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`, `countOf`, `or`, `and`, `toDate`
- `@NamelessLiberty/db` — `AnimeFormat`, `AnimeSeason`, `ListStatus`, `MediaStatus`, `MediaType`
- `@NamelessLiberty/shared` — `getProfileCustomization`

### Called By / Imported By
- [apps/borealis/anime/anime.ctrl.ts](./anime.ctrl.md) ([[apps/borealis/anime/anime.ctrl]]) — `BorealisAnimeServ`
