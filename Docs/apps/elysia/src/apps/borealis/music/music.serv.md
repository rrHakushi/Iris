# music.serv.ts

- **Source**: [`apps/borealis/music/music.serv.ts`](../../../../../../../apps/elysia/src/apps/borealis/music/music.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `BorealisMusicServ extends BaseBorealisMediaService`

## Exported Types, Methods & Algorithms

### `interface MusicCatalogQuery` (L12)

### `class BorealisMusicServ` extends `BaseBorealisMediaService` (L34)

#### `buildCatalogFilterQuery(query, sortOrder)` (L35)

- **1.** `[Sequence]` Define `search`
  ```typescript
  const search = query?.search?.trim()
  ```
- **2.** `[Sequence]` Calls `parseList` and stores result as `genres`
- **3.** `[Sequence]` Calls `parseList` and stores result as `tags`
- **4.** `[Sequence]` Calls `parseList` and stores result as `formats`
- **5.** `[Sequence]` Define `years`
  ```typescript
  const years = parseList(query?.years).map((y) => Number(y)).filter((y) => !isNaN(y))
  ```
- **6.** `[Sequence]` Database `query` on `Music` and stores it as `q`
- **7.** `[If]` `search`
  - **7.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => or(m.titlePrimary.ilike(`%${search}%`), m.titleSecondary.ilike(`%${search}%`), m.titleNative.ilike(`%${search}%`)))
    ```
- **8.** `[If]` `genres.length > 0`
  - **8.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.genres.some((g) => g.genre.some((ge) => ge.name.in(genres))))
    ```
- **9.** `[If]` `tags.length > 0`
  - **9.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.tags.some((t) => t.tag.some((te) => te.name.in(tags))))
    ```
- **10.** `[If]` `formats.length > 0`
  - **10.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.type.in(formats as Parameters<typeof m.type.in>[0]))
    ```
- **11.** `[If]` `years.length > 0`
  - **11.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.releaseDateYear.in(years))
    ```
- **12.** `[If]` `query?.cursor`
  - **12.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => (sortOrder === "asc" ? m.id.gt(query.cursor!) : m.id.lt(query.cursor!)))
    ```
- **13.** `[Return]`  — `q`

#### `formatCatalogItems(rawItems)` (L66)

- **1.** `[Sequence]` Calls `this.formatCatalogItems` and stores result as `items`
- **2.** `[Return]`  — `items`

#### `getCatalog(query)` (L93)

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
- **6.** `[If]` `sortBy === 'title'`
  - **6.1.** `[Sequence]` Assign `itemsQ`
    ```typescript
    itemsQ = itemsQ.orderBy([(x) => (sortOrder === "asc" ? x.titlePrimary.asc() : x.titlePrimary.desc()), (x) => x.id.asc()])
    ```
- **7.** `[Else]` Otherwise
  - **7.1.** `[If]` `sortBy === 'releaseDate'`
    - **7.1.1.** `[Sequence]` Assign `itemsQ`
      ```typescript
      itemsQ = itemsQ.orderBy([(x) => (sortOrder === "asc" ? x.releaseDateYear.asc({ nulls: "last" }) : x.releaseDateYear.desc({ nulls: "last" })), (x) => x.id.asc()])
      ```
  - **7.2.** `[Else]` Otherwise
    - **7.2.1.** `[If]` `sortBy === 'trending' || sortBy === 'favorites'`
      - **7.2.1.1.** `[Sequence]` Assign `itemsQ`
        ```typescript
        itemsQ = itemsQ.orderBy([(x) => (sortOrder === "asc" ? x.favorites.asc() : x.favorites.desc()), (x) => x.id.asc()])
        ```
    - **7.2.2.** `[Else]` Otherwise
      - **7.2.2.1.** `[If]` `sortBy === 'updatedAt'`
        - **7.2.2.1.1.** `[Sequence]` Assign `itemsQ`
          ```typescript
          itemsQ = itemsQ.orderBy([(x) => (sortOrder === "asc" ? x.updatedAt.asc() : x.updatedAt.desc()), (x) => x.id.asc()])
          ```
      - **7.2.2.2.** `[Else]` Otherwise
        - **7.2.2.2.1.** `[Sequence]` Assign `itemsQ`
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

#### `getFilters()` (L146)

- **1.** `[Return]`  — `cache.getOrSet('borealis:filters:music', async () => { const [statuses, formats, years, allGenres] = await Promise.all([ prisma.orm.public.Music.groupBy("status").aggregate((a) => ({ count: a.count(), })), prisma.orm.public.Music.groupBy("type").aggregate((a) => ({ count: a.count(), ..., CACHE_TTL.TEN_MINUTES_SECONDS)`

#### `getById(id)` (L182)

- **1.** `[Sequence]` Database `first` on `Music` and stores it as `music`
- **2.** `[If]` `!music`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Music with ID ${id} not found`
- **3.** `[Sequence]` Calls `MediaQueueManager.queueIfStale`
- **4.** `[Sequence]` Define `artist`
  ```typescript
  const artist = Array.isArray(music.artist) ? music.artist[0] : music.artist
  ```
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "media": {
      "...pick(music, [ \"id\", \"type\", \"titlePrimary\", \"titleSecondary\", \"titleNative\", \"titleVersion\", ...)": "...",
      "bannerImage": null,
      "averageScore": null,
      "format": "<music.type ? String(music.type) : null>",
      "explicitLyrics": "<music.explicitLyrics ?? false>",
      "isAdult": false,
      "startDateYear": "<music.releaseDateYear ?? null>",
      "startDateMonth": "<music.releaseDateMonth ?? null>",
      "startDateDay": "<music.releaseDateDay ?? null>",
      "artist": "<artist ? { id: artist.id, namePrimary: artist.namePrimary, nameNative: artist.nameNative ?? null, image: artist.image ?? null, description: artist.description ?? null, ...>",
      "spotifyId": "<(music.sources as { spotify?: { id?: string } } | null)?.spotify?.id ?? null>",
      "externalLinks": "<music.sources ?? null>",
      "sources": "<music.sources ?? null>",
      "genres": "<flattenGenres(music.genres)>",
      "tags": "<flattenTags(music.tags)>"
    }
  }
  ```

#### `refresh(id)` (L253)

- **1.** `[Sequence]` Database `first` on `Music` and stores it as `music`
- **2.** `[If]` `!music`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Music with ID ${id} not found`
- **3.** `[Sequence]` Database `update` on `Music`
- **4.** `[Warning]` Logs warning — await MediaQueueManager.enqueueMediaUpdate('MUSIC', id, { externalId: music.deezerId, priority: 1, depth: 0, maxDepth: 0, triggeredBy: "manual", forceRefresh: true, ...).catch((err) => { console.warn("Background operation failed:", err) })
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "<`Metadata refresh requested for \"${music.titlePrimary}\"`>",
    "timestamp": "<new Date().toISOString()>"
  }
  ```

#### `normalizeSimilarCandidates(rawCandidates)` (L281)

- **1.** `[Return]`  — `rawCandidates.map((candidate) => { const { genres, tags, ...rest } = candidate return { ...rest, genres: (genres || []).filter((g) => Boolean(g.genre)).map((g) => g.genre!), tags: (tags || []).filter((t) => Boolean(t.tag)).map((t) => t.tag!), } ...)`

#### `scoreSimilarCandidates(candidates, sourceGenreIds, sourceTagIds, sourceFormat)` (L297)

- **1.** `[Return]`  — `candidates.map((candidate) => { let similarityScore = 0 const candGenreIds = new Set(candidate.genres.map((g) => g.id)) const genreIntersection = Array.from(sourceGenreIds).filter((gid) => candGenreIds.has(gid)) const genreUnion = new Set([...sourceGenreIds, ...candGenreIds]) if (genreUnion.size > 0 && genreIntersection.length > 0) { similarityScore += Math.round((genreIntersection.length / genreUnion.size) * BOREALIS_SIMILARITY.GENRE_WEIGHT) ...)`

#### `getSimilar(id, limit = BOREALIS_LIMITS.SIMILAR_DEFAULT)` (L341)

- **1.** `[Sequence]` Database `first` on `Music` and stores it as `source`
- **2.** `[If]` `!source`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Music with ID ${id} not found`
- **3.** `[Sequence]` Define `sourceGenres`, `sourceTags`, `sourceGenreIds`, `sourceTagIds`
  ```typescript
  const sourceGenres = source.genres || [].filter((g) => Boolean(g.genre)).map((g) => g.genre!)
  const sourceTags = source.tags || [].filter((t) => Boolean(t.tag)).map((t) => t.tag!)
  const sourceGenreIds = new Set(sourceGenres.map((g) => g.id))
  const sourceTagIds = new Set(sourceTags.map((t) => t.id))
  ```
- **4.** `[Sequence]` Database `query` on `Music` and stores it as `candidatesQ`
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

#### `getRelations(id)` (L424)

- **1.** `[Sequence]` Calls `fetchMediaRelations` and stores result as `hydrated`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "relations": "<hydrated.map((r) => ({ id: r.id, sourceType: r.sourceType, sourceId: r.sourceId, targetType: r.targetType, targetId: r.targetId, type: r.type, ...)>"
  }
  ```

#### `getTracks(musicId)` (L441)

- **1.** `[Sequence]` Database `all` on `Music` and stores it as `tracks`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "tracks": "<tracks.map((t) => ({ ...pick(t, [\"id\", \"trackPosition\", \"diskNumber\", \"titlePrimary\", \"titleSecondary\", \"duration\", \"audioPreviewUrl\", \"artistName\"]), explicitLyrics: t.explicitLyrics ?? false, }))>"
  }
  ```

#### `getLyrics(musicId)` (L453)

- **1.** `[Sequence]` Database `first` on `Music` and stores it as `music`
- **2.** `[If]` `!music`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Music with ID ${musicId} not found`
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "id": "<music.id>",
    "lyrics": "<music.lyrics ?? null>",
    "syncedLyrics": "<music.syncedLyrics ?? null>",
    "lyricsSource": "<music.lyricsSource ?? null>"
  }
  ```

#### `getStaff(id)` (L467)

- **1.** `[Sequence]` Database `all` on `MediaStaff` and stores it as `raw`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "staff": "<raw.map((s) => ({ id: s.id, mediaId: s.mediaId, mediaType: s.mediaType, personId: s.personId, role: s.role, customRole: s.customRole ?? null, ...)>"
  }
  ```

#### `getImages(id)` (L495)

- **1.** `[Sequence]` Database `first` on `Music` and stores it as `music`
- **2.** `[If]` `!music`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Music with ID ${id} not found`
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "images": {
      "deezer": "<imageSource(music.images, 'deezer')>",
      "spotify": "<imageSource(music.images, 'spotify')>"
    }
  }
  ```

#### `getStats(id)` (L507)

- **1.** `[Sequence]` Database `first` on `Music` and stores it as `music`
- **2.** `[If]` `!music`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Music with ID ${id} not found`
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "stats": {
      "averageScore": null,
      "favorites": "<music.favorites ?? 0>",
      "popularity": "<music.popularity ?? 0>",
      "scoreDistribution": {},
      "statusDistribution": {},
      "playCount": "<music.playCount ?? 0>",
      "listeners": "<music.listeners ?? 0>"
    }
  }
  ```

#### `getFriends(id, currentUserId)` (L523)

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
- **5.** `[Sequence]` Database `all` on `MusicList` and stores it as `rawEntries`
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

#### `getPeople(id, query)` (L566)

- **1.** `[Sequence]` Calls `Math.max` and stores result as `page`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `limit`
- **3.** `[Sequence]` Define `skip`, `filterStatus`
  ```typescript
  const skip = page - 1 * limit
  const filterStatus = query?.status?.toUpperCase()?.trim()
  ```
- **4.** `[Sequence]` Database `query` on `MusicList` and stores it as `q`
- **5.** `[If]` `filterStatus`
  - **5.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ status: filterStatus as Parameters<typeof prisma.orm.public.MusicList.create>[0]["status"], })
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
    "mediaType": "music",
    "mediaId": "<id>",
    "total": "<total>",
    "page": "<page>",
    "limit": "<limit>",
    "totalPages": "<Math.ceil(total / limit) || 1>",
    "hasMore": "<page * limit < total>",
    "people": "<people>"
  }
  ```

#### `getRecommendations(id)` (L626)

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
- [apps/borealis/_shared/media-overview.helper.ts](../_shared/media-overview.helper.md) ([[apps/borealis/_shared/media-overview.helper]]) — `pick`, `flattenGenres`, `flattenTags`, `imageSource`
- [core/utils/cache.ts](../../../core/utils/cache.md) ([[core/utils/cache]]) — `cache`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`, `countOf`, `or`, `and`, `toDate`
- `@NamelessLiberty/db` — `MediaType`
- `@NamelessLiberty/shared` — `getProfileCustomization`

### Called By / Imported By
- [apps/borealis/music/music.ctrl.ts](./music.ctrl.md) ([[apps/borealis/music/music.ctrl]]) — `BorealisMusicServ`
