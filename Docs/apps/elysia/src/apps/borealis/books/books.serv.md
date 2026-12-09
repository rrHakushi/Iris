# books.serv.ts

- **Source**: [`apps/borealis/books/books.serv.ts`](../../../../../../../apps/elysia/src/apps/borealis/books/books.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `BorealisBooksServ extends BaseBorealisMediaService`

## Exported Types, Methods & Algorithms

### `interface BookCatalogQuery` (L13)

### `class BorealisBooksServ` extends `BaseBorealisMediaService` (L37)

#### `buildCatalogFilterQuery(query, sortOrder)` (L38)

- **1.** `[Sequence]` Define `search`
  ```typescript
  const search = query?.search?.trim()
  ```
- **2.** `[Sequence]` Calls `parseList` and stores result as `genres`
- **3.** `[Sequence]` Calls `parseList` and stores result as `tags`
- **4.** `[Sequence]` Calls `parseList` and stores result as `statuses`
- **5.** `[Sequence]` Define `years`
  ```typescript
  const years = parseList(query?.years).map((y) => Number(y)).filter((y) => !isNaN(y))
  ```
- **6.** `[Sequence]` Calls `parseList` and stores result as `_authors`
- **7.** `[Sequence]` Calls `parseList` and stores result as `_publishers`
- **8.** `[Sequence]` Database `query` on `Book` and stores it as `q`
- **9.** `[If]` `search`
  - **9.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => or(m.titlePrimary.ilike(`%${search}%`), m.titleSecondary.ilike(`%${search}%`), m.subtitle.ilike(`%${search}%`)))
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

#### `getCatalog(query)` (L71)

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
      - **7.2.2.1.** `[If]` `sortBy === 'favorites'`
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
- **9.** `[Sequence]` Define `items`, `nextCursor`, `hasMore`
  ```typescript
  const items = rawItems.map((m) => ({ id: m.id, titlePrimary: m.titlePrimary, titleSecondary: m.titleSecondary ?? null, titleNative: m.subtitle ?? null, coverImage: m.coverImage ?? null, bannerImage: m.bannerImage ?? null, ...)
  const nextCursor = items.length === limit ? items[items.length - 1]!.id : null
  const hasMore = query?.cursor ? nextCursor !== null : skip + limit < total
  ```
- **10.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<items>",
    "nextCursor": "<nextCursor>",
    "hasMore": "<hasMore>",
    "total": "<total>",
    "pagination": {
      "page": "<page>",
      "limit": "<limit>",
      "total": "<total>",
      "totalPages": "<Math.ceil(total / limit)>",
      "hasMore": "<hasMore>"
    }
  }
  ```

#### `getFilters()` (L140)

- **1.** `[Return]`  — `cache.getOrSet('borealis:filters:books', async () => { const [statuses, formats, years, allGenres] = await Promise.all([ prisma.orm.public.Book.groupBy("status").aggregate((a) => ({ count: a.count(), })), prisma.orm.public.Book.groupBy("format").aggregate((a) => ({ count: a.count(), ..., CACHE_TTL.TEN_MINUTES_SECONDS)`

#### `getById(id)` (L176)

- **1.** `[Sequence]` Database `first` on `Book` and stores it as `raw`
- **2.** `[If]` `!raw`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Book with ID ${id} not found`
- **3.** `[Sequence]` Calls `MediaQueueManager.queueIfStale`
- **4.** `[Sequence]` Calls `fetchTopCharacters` and stores result as `characters`
- **5.** `[Sequence]` Define `media`
  ```typescript
  const media = { id: raw.id, characters, titlePrimary: raw.titlePrimary, titleSecondary: raw.titleSecondary ?? null, titleNative: raw.subtitle ?? null, subtitle: raw.subtitle ?? null, ...
  ```
- **6.** `[Return]` 
  ```json
  {
    "success": true,
    "media": "<media>"
  }
  ```

#### `refresh(id)` (L244)

- **1.** `[Sequence]` Database `first` on `Book` and stores it as `book`
- **2.** `[If]` `!book`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Book with ID ${id} not found`
- **3.** `[Try]` Try block
  - **3.1.** `[Sequence]` Calls `MediaEntitySyncer.syncBook` and stores result as `synced`
  - **3.2.** `[If]` `synced`
    - **3.2.1.** `[Return]` 
      ```json
      {
        "success": true,
        "message": "Book refreshed successfully"
      }
      ```
- **4.** `[Catch]` Catch (`err`)
- **5.** `[Sequence]` Calls `MediaQueueManager.enqueueMediaUpdate`
- **6.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Book refresh enqueued"
  }
  ```

#### `getSimilar(id)` (L266)

- **1.** `[Sequence]` Database `first` on `Book` and stores it as `book`
- **2.** `[If]` `!book`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Book with ID ${id} not found`
- **3.** `[Sequence]` Define `genreIds`
  ```typescript
  const genreIds = book.genres || [].map((g) => g.genreId ?? g.genre?.id).filter(Boolean)
  ```
- **4.** `[Sequence]` Database `query` on `Book` and stores it as `q`
- **5.** `[If]` `genreIds.length > 0`
  - **5.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((b) => b.genres.some((bg) => bg.genreId.in(genreIds)))
    ```
- **6.** `[Sequence]` Calls `q.orderBy((b) => b.popularity.desc()).limit(BOREALIS_LIMITS.SIMILAR_DEFAULT).include('genres', (g) => g.include("genre")).include('tags', (t) => t.include("tag")).all` and stores result as `raw`
- **7.** `[Sequence]` Define `similar`
  ```typescript
  const similar = raw.map((m) => ({ id: m.id, titlePrimary: m.titlePrimary, titleSecondary: m.titleSecondary ?? null, titleNative: m.subtitle ?? null, coverImage: m.coverImage ?? null, bannerImage: m.bannerImage ?? null, ...)
  ```
- **8.** `[Return]` 
  ```json
  {
    "success": true,
    "similar": "<similar>"
  }
  ```

#### `getRelations(id)` (L305)

- **1.** `[Sequence]` Calls `fetchMediaRelations` and stores result as `raw`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "relations": "<raw.map((r) => ({ id: r.id, sourceType: r.sourceType, sourceId: r.sourceId, targetType: r.targetType, targetId: r.targetId, type: r.type, ...)>"
  }
  ```

#### `getCharacters(id)` (L337)

- **1.** `[Sequence]` Database `all` on `MediaCharacter` and stores it as `raw`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "characters": "<raw.map((c) => ({ id: c.id, mediaId: c.mediaId, mediaType: c.mediaType, characterId: c.characterId, actorId: c.actorId ?? null, role: c.role, ...)>"
  }
  ```

#### `getStaff(id)` (L367)

- **1.** `[Sequence]` Database `all` on `MediaStaff` and stores it as `raw`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "staff": "<raw.map((s) => ({ id: s.id, mediaId: s.mediaId, mediaType: s.mediaType, personId: s.personId, role: s.role, customRole: s.customRole ?? null, ...)>"
  }
  ```

#### `getImages(id)` (L395)

- **1.** `[Sequence]` Database `first` on `Book` and stores it as `book`
- **2.** `[If]` `!book`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Book with ID ${id} not found`
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "images": {
      "googlebooks": "<imageSource(book.images, 'googlebooks')>",
      "openlibrary": "<imageSource(book.images, 'openlibrary')>"
    }
  }
  ```

#### `getStats(id)` (L406)

- **1.** `[Sequence]` Database `first` on `Book` and stores it as `book`
- **2.** `[If]` `!book`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Book with ID ${id} not found`
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "stats": {
      "averageScore": "<book.averageScore ?? null>",
      "favorites": "<book.favorites ?? 0>",
      "popularity": "<book.popularity ?? 0>",
      "scoreDistribution": "<book.scoreDistribution ?? {}>",
      "statusDistribution": "<book.statusDistribution ?? {}>",
      "googleBooksRating": "<book.googleBooksRating ?? null>",
      "googleBooksRatingsCount": "<book.googleBooksRatingsCount ?? null>"
    }
  }
  ```

#### `getFriends(id, currentUserId)` (L424)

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
- **5.** `[Sequence]` Database `all` on `BookList` and stores it as `rawEntries`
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

#### `getPeople(id, query)` (L467)

- **1.** `[Sequence]` Calls `Math.max` and stores result as `page`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `limit`
- **3.** `[Sequence]` Define `skip`, `filterStatus`
  ```typescript
  const skip = page - 1 * limit
  const filterStatus = query?.status?.toUpperCase()?.trim()
  ```
- **4.** `[Sequence]` Database `query` on `BookList` and stores it as `q`
- **5.** `[If]` `filterStatus`
  - **5.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ status: filterStatus as Parameters<typeof prisma.orm.public.BookList.create>[0]["status"], })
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
    "mediaType": "book",
    "mediaId": "<id>",
    "total": "<total>",
    "page": "<page>",
    "limit": "<limit>",
    "totalPages": "<Math.ceil(total / limit)>",
    "people": "<people>"
  }
  ```

#### `getRecommendations(_id)` (L526)

- **1.** `[Return]` 
  ```json
  {
    "success": true,
    "recommendations": []
  }
  ```

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/borealis/constants.ts](../constants.md) ([[apps/borealis/constants]]) — `PAGINATION`, `BOREALIS_LIMITS`, `CACHE_TTL`
- [apps/borealis/_shared/base-media.serv.ts](../_shared/base-media.serv.md) ([[apps/borealis/_shared/base-media.serv]]) — `BaseBorealisMediaService`
- [core/errors/http-errors.ts](../../../core/errors/http-errors.md) ([[core/errors/http-errors]]) — `NotFound`
- [apps/borealis/sync/media.queue.ts](../sync/media.queue.md) ([[apps/borealis/sync/media.queue]]) — `MediaQueueManager`
- [apps/borealis/_shared/media-relations.helper.ts](../_shared/media-relations.helper.md) ([[apps/borealis/_shared/media-relations.helper]]) — `fetchMediaRelations`
- [apps/borealis/sync/media-entity.syncer.ts](../sync/media-entity.syncer.md) ([[apps/borealis/sync/media-entity.syncer]]) — `MediaEntitySyncer`
- [apps/borealis/_shared/media-overview.helper.ts](../_shared/media-overview.helper.md) ([[apps/borealis/_shared/media-overview.helper]]) — `fetchTopCharacters`, `flattenGenres`, `flattenTags`, `imageSource`
- [core/utils/cache.ts](../../../core/utils/cache.md) ([[core/utils/cache]]) — `cache`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`, `countOf`, `or`, `and`, `toDate`
- `@NamelessLiberty/db` — `MediaType`
- `@NamelessLiberty/shared` — `getProfileCustomization`

### Called By / Imported By
- [apps/borealis/books/books.ctrl.ts](./books.ctrl.md) ([[apps/borealis/books/books.ctrl]]) — `BorealisBooksServ`
