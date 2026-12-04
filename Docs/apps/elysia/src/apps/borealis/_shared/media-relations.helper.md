# media-relations.helper.ts

- **Source**: [`apps/borealis/_shared/media-relations.helper.ts`](../../../../../../../apps/elysia/src/apps/borealis/_shared/media-relations.helper.ts)
- **Layer / Role**: Module / Helper

## Exported Types, Methods & Algorithms

### `interface HydratedMediaTarget` (L4)

### `interface HydratedMediaRelationItem` (L19)

### `function fetchMediaRelations` (L46)

- **1.** `[Sequence]` Database `all` on `MediaRelation` and stores it as `rawRelations`
- **2.** `[If]` `!rawRelations || rawRelations.length === 0`
  - **2.1.** `[Return]`  — `[]`
- **3.** `[Sequence]` Define `relationMap`
  ```typescript
  const relationMap = new Map< string, { id: number sourceType: string sourceId: number targetType: string ...
  ```
- **4.** `[Loop]` Iterate `const rel` over `rawRelations`
  - **4.1.** `[If]` `rel.sourceType === sourceType && rel.sourceId === sourceId`
    - **4.1.1.** `[Sequence]` Define `key`
      ```typescript
      const key = `${rel.targetType}:${rel.targetId}:${rel.type}`
      ```
    - **4.1.2.** `[Sequence]` Calls `relationMap.set`
  - **4.2.** `[Else]` Otherwise
    - **4.2.1.** `[If]` `rel.targetType === sourceType && rel.targetId === sourceId`
      - **4.2.1.1.** `[Sequence]` Calls `invertRelationType` and stores result as `invertedType`
      - **4.2.1.2.** `[Sequence]` Define `key`
        ```typescript
        const key = `${rel.sourceType}:${rel.sourceId}:${invertedType}`
        ```
      - **4.2.1.3.** `[If]` `!relationMap.has(key)`
        - **4.2.1.3.1.** `[Sequence]` Calls `relationMap.set`
- **5.** `[Sequence]` Calls `Array.from` and stores result as `relations`
- **6.** `[If]` `relations.length === 0`
  - **6.1.** `[Return]`  — `[]`
- **7.** `[Sequence]` Calls `groupRelationTargetIds` and stores result as `{ animeIds, mangaIds, movieIds, tvIds, gameIds, bookIds, musicIds }`
- **8.** `[Sequence]` Define `targetMap`, `queries`
  ```typescript
  const targetMap = new Map<string, HydratedMediaTarget>()
  const queries: PromiseLike<void>[] = []
  ```
- **9.** `[Sequence]` Calls `appendAnimeAndMangaQueries`
- **10.** `[Sequence]` Calls `appendMovieAndTvQueries`
- **11.** `[Sequence]` Calls `appendGameBookMusicQueries`
- **12.** `[Sequence]` Calls `Promise.all`
- **13.** `[Return]`  — `relations.map((r) => ({ ...r, target: targetMap.get(`${r.targetType}:${r.targetId}`) ?? null, }))`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- _None_

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`, `and`, `or`
- `@NamelessLiberty/db` — `MediaType`

### Called By / Imported By
- [apps/borealis/anime/anime.serv.ts](../anime/anime.serv.md) ([[apps/borealis/anime/anime.serv]]) — `fetchMediaRelations`
- [apps/borealis/books/books.serv.ts](../books/books.serv.md) ([[apps/borealis/books/books.serv]]) — `fetchMediaRelations`
- [apps/borealis/games/games.serv.ts](../games/games.serv.md) ([[apps/borealis/games/games.serv]]) — `fetchMediaRelations`
- [apps/borealis/manga/manga.serv.ts](../manga/manga.serv.md) ([[apps/borealis/manga/manga.serv]]) — `fetchMediaRelations`
- [apps/borealis/movies/movies.serv.ts](../movies/movies.serv.md) ([[apps/borealis/movies/movies.serv]]) — `fetchMediaRelations`
- [apps/borealis/music/music.serv.ts](../music/music.serv.md) ([[apps/borealis/music/music.serv]]) — `fetchMediaRelations`
- [apps/borealis/tv/tv.serv.ts](../tv/tv.serv.md) ([[apps/borealis/tv/tv.serv]]) — `fetchMediaRelations`
