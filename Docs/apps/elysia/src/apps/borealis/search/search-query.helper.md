# search-query.helper.ts

- **Source**: [`apps/borealis/search/search-query.helper.ts`](../../../../../../../apps/elysia/src/apps/borealis/search/search-query.helper.ts)
- **Layer / Role**: Module / Helper

## Exported Types, Methods & Algorithms

### `interface PaginatedRawResult` (L3)

### `function searchAnimeRaw` (L242)

- **1.** `[Sequence]` Define `fetchLimit`, `rows`
  ```typescript
  const fetchLimit = limit + 1
  const rows = await runRaw(ANIME_ROW_SPEC)` WITH q AS ( SELECT public.iris_normalize_search(${cleanQuery}) AS nq ) SELECT a."id", a."titlePrimary", ...
  ```
- **2.** `[Return]`  — `paginateRows(rows.map(({ _score, ...rest }) => ({ ...rest, id: Number(rest.id) })), limit)`

### `function searchMangaRaw` (L316)

- **1.** `[Sequence]` Define `fetchLimit`, `rows`
  ```typescript
  const fetchLimit = limit + 1
  const rows = await runRaw(MANGA_ROW_SPEC)` WITH q AS ( SELECT public.iris_normalize_search(${cleanQuery}) AS nq ) SELECT m."id", m."titlePrimary", ...
  ```
- **2.** `[Return]`  — `paginateRows(rows.map(({ _score, ...rest }) => ({ ...rest, id: Number(rest.id) })), limit)`

### `function searchMovieRaw` (L381)

- **1.** `[Sequence]` Define `fetchLimit`, `rows`
  ```typescript
  const fetchLimit = limit + 1
  const rows = await runRaw(MOVIE_ROW_SPEC)` WITH q AS ( SELECT public.iris_normalize_search(${cleanQuery}) AS nq ) SELECT m."id", m."titlePrimary", ...
  ```
- **2.** `[Return]`  — `paginateRows(rows.map(({ _score, ...rest }) => ({ ...rest, id: Number(rest.id) })), limit)`

### `function searchTvRaw` (L453)

- **1.** `[Sequence]` Define `fetchLimit`, `rows`
  ```typescript
  const fetchLimit = limit + 1
  const rows = await runRaw(TV_ROW_SPEC)` WITH q AS ( SELECT public.iris_normalize_search(${cleanQuery}) AS nq ) SELECT t."id", t."titlePrimary", ...
  ```
- **2.** `[Return]`  — `paginateRows(rows.map(({ _score, ...rest }) => ({ ...rest, id: Number(rest.id) })), limit)`

### `function searchGameRaw` (L516)

- **1.** `[Sequence]` Define `fetchLimit`, `rows`
  ```typescript
  const fetchLimit = limit + 1
  const rows = await runRaw(GAME_ROW_SPEC)` WITH q AS ( SELECT public.iris_normalize_search(${cleanQuery}) AS nq ) SELECT g."id", g."titlePrimary", ...
  ```
- **2.** `[Return]`  — `paginateRows(rows.map(({ _score, ...rest }) => ({ ...rest, id: Number(rest.id), platforms: Array.isArray(rest.platforms) ? [...rest.platforms] : [], })), limit)`

### `function searchMusicRaw` (L591)

- **1.** `[Sequence]` Define `fetchLimit`, `rows`
  ```typescript
  const fetchLimit = limit + 1
  const rows = await runRaw(MUSIC_ROW_SPEC)` WITH q AS ( SELECT public.iris_normalize_search(${cleanQuery}) AS nq ) SELECT m."id", m."titlePrimary", ...
  ```
- **2.** `[Return]`  — `paginateRows(rows.map(({ _score, ...rest }) => ({ ...rest, id: Number(rest.id) })), limit)`

### `function searchBookRaw` (L651)

- **1.** `[Sequence]` Define `fetchLimit`, `rows`
  ```typescript
  const fetchLimit = limit + 1
  const rows = await runRaw(BOOK_ROW_SPEC)` WITH q AS ( SELECT public.iris_normalize_search(${cleanQuery}) AS nq ) SELECT b."id", b."titlePrimary", ...
  ```
- **2.** `[Return]`  — `paginateRows(rows.map(({ _score, ...rest }) => ({ ...rest, id: Number(rest.id), authors: Array.isArray(rest.authors) ? [...rest.authors] : [], })), limit)`

### `function searchCharacterRaw` (L713)

- **1.** `[Sequence]` Define `fetchLimit`, `rows`
  ```typescript
  const fetchLimit = limit + 1
  const rows = await runRaw(CHARACTER_ROW_SPEC)` WITH q AS ( SELECT public.iris_normalize_search(${cleanQuery}) AS nq ) SELECT c."id", c."namePrimary", ...
  ```
- **2.** `[Return]`  — `paginateRows(rows.map(({ _score, ...rest }) => ({ ...rest, id: Number(rest.id) })), limit)`

### `function searchPersonRaw` (L758)

- **1.** `[Sequence]` Define `fetchLimit`, `rows`
  ```typescript
  const fetchLimit = limit + 1
  const rows = await runRaw(PERSON_ROW_SPEC)` WITH q AS ( SELECT public.iris_normalize_search(${cleanQuery}) AS nq ) SELECT p."id", p."namePrimary", ...
  ```
- **2.** `[Return]`  — `paginateRows(rows.map(({ _score, ...rest }) => ({ ...rest, id: Number(rest.id), primaryOccupations: Array.isArray(rest.primaryOccupations) ? [...rest.primaryOccupations] : [], })), limit)`

### `function searchStudioRaw` (L809)

- **1.** `[Sequence]` Define `fetchLimit`, `rows`
  ```typescript
  const fetchLimit = limit + 1
  const rows = await runRaw(STUDIO_ROW_SPEC)` WITH q AS ( SELECT public.iris_normalize_search(${cleanQuery}) AS nq ) SELECT s."id", s."name", ...
  ```
- **2.** `[Return]`  — `paginateRows(rows.map(({ _score, ...rest }) => ({ ...rest, id: Number(rest.id) })), limit)`

### `function searchOtherRaw` (L843)

- **1.** `[Sequence]` Define `fetchLimit`, `rows`
  ```typescript
  const fetchLimit = limit + 1
  const rows = await runRaw(OTHER_ROW_SPEC)` WITH q AS ( SELECT public.iris_normalize_search(${cleanQuery}) AS nq ) SELECT o."id", o."titlePrimary", ...
  ```
- **2.** `[Return]`  — `paginateRows(rows.map(({ _score, ...rest }) => ({ ...rest, id: Number(rest.id), mediaType: "other", })), limit)`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- _None_

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`

### Called By / Imported By
- [apps/borealis/search/search.serv.ts](./search.serv.md) ([[apps/borealis/search/search.serv]]) — `searchAnimeRaw`, `searchBookRaw`, `searchCharacterRaw`, `searchGameRaw`, `searchMangaRaw`, `searchMovieRaw`, `searchMusicRaw`, `searchOtherRaw`, `searchPersonRaw`, `searchStudioRaw`, `searchTvRaw`
