# search.serv.ts

- **Source**: [`apps/borealis/search/search.serv.ts`](../../../../../../../apps/elysia/src/apps/borealis/search/search.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `BorealisSearchServ extends BaseService`

## Exported Types, Methods & Algorithms

### `interface SearchQuery` (L19)

### `class BorealisSearchServ` extends `BaseService` (L80)

#### `search(query)` (L84)
Unified catalog search across media formats and entities.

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
- **7.** `[If]` `isExternal && [ "anime", "manga", "movies", "tv", "games", "books", ....includes(category)`
  - **7.1.** `[Sequence]` Assign `externalStubs`
    ```typescript
    externalStubs = await BorealisExternalSearchServ.enqueueSearchFetch( category, cleanQuery, limit )
    ```
- **8.** `[Sequence]` Define `formatPaginated`
  ```typescript
  const formatPaginated = ( results: any[], total: number, hasMore: boolean, cat: string = category ) => ({ success: true, ...
  ```
- **9.** `[Switch]` Branch on `category`
  - **9.1.** `[Case]` Case `'anime'`
  - **9.2.** `[Case]` Case `'manga'`
  - **9.3.** `[Case]` Case `'movie'`
  - **9.4.** `[Case]` Case `'movies'`
  - **9.5.** `[Case]` Case `'tv'`
  - **9.6.** `[Case]` Case `'game'`
  - **9.7.** `[Case]` Case `'games'`
  - **9.8.** `[Case]` Case `'music'`
  - **9.9.** `[Case]` Case `'book'`
  - **9.10.** `[Case]` Case `'books'`
  - **9.11.** `[Case]` Case `'character'`
  - **9.12.** `[Case]` Case `'characters'`
  - **9.13.** `[Case]` Case `'staff'`
  - **9.14.** `[Case]` Case `'people'`
  - **9.15.** `[Case]` Case `'studio'`
  - **9.16.** `[Case]` Case `'studios'`
  - **9.17.** `[Case]` Case `'other'`
  - **9.18.** `[Case]` Case `'media'`
  - **9.19.** `[Case]` Default

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [core/base/base.serv.ts](../../../core/base/base.serv.md) ([[core/base/base.serv]]) — `BaseService`
- [core/errors/http-errors.ts](../../../core/errors/http-errors.md) ([[core/errors/http-errors]]) — `BadRequest`
- [apps/borealis/search/external-search.serv.ts](./external-search.serv.md) ([[apps/borealis/search/external-search.serv]]) — `BorealisExternalSearchServ`
- [apps/borealis/sync/media-preview.syncer.ts](../sync/media-preview.syncer.md) ([[apps/borealis/sync/media-preview.syncer]]) — `PreviewResult`
- [apps/borealis/search/search-query.helper.ts](./search-query.helper.md) ([[apps/borealis/search/search-query.helper]]) — `searchAnimeRaw`, `searchBookRaw`, `searchCharacterRaw`, `searchGameRaw`, `searchMangaRaw`, `searchMovieRaw`, `searchMusicRaw`, `searchOtherRaw`, `searchPersonRaw`, `searchStudioRaw`, `searchTvRaw`

### External / Workspace Packages
- _None_

### Called By / Imported By
- [apps/borealis/search/search.ctrl.ts](./search.ctrl.md) ([[apps/borealis/search/search.ctrl]]) — `BorealisSearchServ`
