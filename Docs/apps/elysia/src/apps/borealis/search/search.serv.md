# search.serv.ts

- **Source**: [`apps/borealis/search/search.serv.ts`](../../../../../../../apps/elysia/src/apps/borealis/search/search.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `BorealisSearchServ extends BaseService`

## Exported Types, Methods & Algorithms

### `interface SearchQuery` (L8)

### `class BorealisSearchServ` extends `BaseService` (L42)

#### `searchCombinedMedia(cleanQuery, limit, skip)` (L72)

- **1.** `[Sequence]` Calls `Promise.all` and stores result as `[anime, manga, tv, movie, game, book, music, other]`
- **2.** `[Sequence]` Define `combined`, `total`, `results`
  ```typescript
  const combined = [ ...anime.items.map((x) => ({ ...x, mediaType: "anime" })), ...manga.items.map((x) => ({ ...x, mediaType: "manga" })), ...tv.items.map((x) => ({ ...x, mediaType: "tv" })), ...movie.items.map((x) => ({ ...x, mediaType: "movie" })), ...game.items.map((x) => ({ ...x, mediaType: "game" })), ...book.items.map((x) => ({ ...x, mediaType: "book" })), ...
  const total = combined.length
  const results = combined.slice(skip, skip + limit)
  ```
- **3.** `[Return]` 
  ```json
  {
    "results": "<results>",
    "total": "<total>",
    "hasMore": "<skip + results.length < total>"
  }
  ```

#### `search(query)` (L104)

- **1.** `[Sequence]` Define `rawQuery`
  ```typescript
  const rawQuery = query.q
  ```
- **2.** `[If]` `!rawQuery || rawQuery.trim().length === 0`
  - **2.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Query parameter "q" cannot be empty.'
- **3.** `[Sequence]` Define `cleanQuery`, `category`
  ```typescript
  const cleanQuery = rawQuery.trim()
  const category = query.category || 'media'
  ```
- **4.** `[Sequence]` Calls `Math.max` and stores result as `page`
- **5.** `[Sequence]` Calls `Math.min` and stores result as `limit`
- **6.** `[Sequence]` Define `skip`, `isExternal`, `externalStubs`
  ```typescript
  const skip = page - 1 * limit
  const isExternal = query.external === true || query.external === 'true' || query.external === '1'
  let externalStubs: PreviewResult[] = []
  ```
- **7.** `[If]` `isExternal && ["anime", "manga", "movies", "tv", "games", "books", "music", "characters", "people", "staff"].includes(category)`
  - **7.1.** `[Sequence]` Assign `externalStubs`
    ```typescript
    externalStubs = await BorealisExternalSearchServ.enqueueSearchFetch(category, cleanQuery, limit)
    ```
- **8.** `[Sequence]` Define `formatPaginated`, `searcher`
  ```typescript
  const formatPaginated = (results: object[], total: number, hasMore: boolean, cat: string = category) => ({ success: true, category: cat, query: cleanQuery, results, pagination: { page, ...
  const searcher = this.CATEGORY_SEARCHERS[category]
  ```
- **9.** `[If]` `searcher`
  - **9.1.** `[Sequence]` Calls `searcher.fn` and stores result as `{ items, hasMore }`
  - **9.2.** `[If]` `searcher.mergeType`
    - **9.2.1.** `[Sequence]` Calls `mergeWithExternal` and stores result as `merged`
    - **9.2.2.** `[Return]`  — `formatPaginated(merged.results, merged.total, merged.hasMore)`
  - **9.3.** `[Sequence]` Define `total`
    ```typescript
    const total = skip + items.length + hasMore ? 1 : 0
    ```
  - **9.4.** `[Return]`  — `formatPaginated(items, total, hasMore)`
- **10.** `[Sequence]` Calls `this.searchCombinedMedia` and stores result as `combined`
- **11.** `[Return]`  — `formatPaginated(combined.results, combined.total, combined.hasMore, ...)`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/borealis/constants.ts](../constants.md) ([[apps/borealis/constants]]) — `PAGINATION`, `BOREALIS_LIMITS`
- [core/base/base.serv.ts](../../../core/base/base.serv.md) ([[core/base/base.serv]]) — `BaseService`
- [core/errors/http-errors.ts](../../../core/errors/http-errors.md) ([[core/errors/http-errors]]) — `BadRequest`
- [apps/borealis/search/external-search.serv.ts](./external-search.serv.md) ([[apps/borealis/search/external-search.serv]]) — `BorealisExternalSearchServ`
- [apps/borealis/sync/media-preview.syncer.ts](../sync/media-preview.syncer.md) ([[apps/borealis/sync/media-preview.syncer]]) — `PreviewResult`
- [apps/borealis/search/search-query.helper.ts](./search-query.helper.md) ([[apps/borealis/search/search-query.helper]]) — `searchAnimeRaw`, `searchBookRaw`, `searchCharacterRaw`, `searchGameRaw`, `searchMangaRaw`, `searchMovieRaw`, `searchMusicRaw`, `searchOtherRaw`, `searchPersonRaw`, `searchStudioRaw`, `searchTvRaw`

### External / Workspace Packages
- _None_

### Called By / Imported By
- [apps/borealis/search/search.ctrl.ts](./search.ctrl.md) ([[apps/borealis/search/search.ctrl]]) — `BorealisSearchServ`
