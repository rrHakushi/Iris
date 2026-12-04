# other-relations.helper.ts

- **Source**: [`apps/borealis/other/other-relations.helper.ts`](../../../../../../../apps/elysia/src/apps/borealis/other/other-relations.helper.ts)
- **Layer / Role**: Module / Helper

## Exported Types, Methods & Algorithms

### `function normalizeDateInput` (L18)

- **1.** `[If]` `val === undefined`
  - **1.1.** `[Return]`  — `undefined`
- **2.** `[If]` `val === null || val === ''`
  - **2.1.** `[Return]`  — `null`
- **3.** `[Sequence]` Define `d`
  ```typescript
  const d = new Date(val)
  ```
- **4.** `[Return]`  — `isNaN(d.getTime()) ? null : d`

### `function buildOtherScalarData` (L29)

Builds the flat scalar/JSON payload for Other.create / Other.update without duplicating field mapping across both paths.

- **1.** `[Sequence]` Define `data`, `directKeys`
  ```typescript
  const data: Record<string, unknown> = {}
  const directKeys = [ "titleSecondary", "titleNative", "tagline", "description", "hashtag", "coverImage", ...
  ```
- **2.** `[If]` `body.titlePrimary !== undefined`
  - **2.1.** `[Sequence]` Assign `data.titlePrimary`
    ```typescript
    data.titlePrimary = body.titlePrimary.trim()
    ```
- **3.** `[Loop]` Iterate `const key` over `directKeys`
  - **3.1.** `[Sequence]` Define `val`
    ```typescript
    const val = body as Record<string, unknown>[key]
    ```
  - **3.2.** `[If]` `val !== undefined`
    - **3.2.1.** `[Sequence]` Assign `data[key]`
      ```typescript
      data[key] = typeof val === "string" ? val.trim() || null : val
      ```
- **4.** `[If]` `typeofdata.format === 'string'`
  - **4.1.** `[Sequence]` Assign `data.format`
    ```typescript
    data.format = data.format.toLowerCase()
    ```
- **5.** `[If]` `body.lyrics !== undefined`
  - **5.1.** `[Sequence]` Assign `data.lyrics`
    ```typescript
    data.lyrics = body.lyrics
    ```
- **6.** `[If]` `body.syncedLyrics !== undefined`
  - **6.1.** `[Sequence]` Assign `data.syncedLyrics`
    ```typescript
    data.syncedLyrics = body.syncedLyrics
    ```
- **7.** `[If]` `body.description !== undefined`
  - **7.1.** `[Sequence]` Assign `data.description`
    ```typescript
    data.description = body.description
    ```
- **8.** `[Sequence]` Calls `assignArrayAndDateFields`
- **9.** `[Return]`  — `data`

### `function syncOtherRelations` (L339)

- **1.** `[If]` `body.genres !== undefined`
  - **1.1.** `[Sequence]` Calls `syncOtherGenres`
- **2.** `[If]` `body.tags !== undefined`
  - **2.1.** `[Sequence]` Calls `syncOtherTags`
- **3.** `[Sequence]` Calls `syncOtherPeopleAndStudios`
- **4.** `[If]` `body.relations !== undefined`
  - **4.1.** `[Sequence]` Calls `tx.orm.public.OtherRelation.where({ otherId }).delete`
  - **4.2.** `[Loop]` Iterate `const rel` over `body.relations`
    - **4.2.1.** `[If]` `rel.targetType === 'OTHER' && rel.targetId === otherId`
      - **4.2.1.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'An item cannot relate to itself'
    - **4.2.2.** `[Sequence]` Calls `tx.orm.public.OtherRelation.create`
- **5.** `[Sequence]` Calls `syncOtherSeasonsEpisodesTracks`

### `function resolveOtherRelations` (L406)

- **1.** `[Sequence]` Database `all` on `OtherRelation` and stores it as `rels`
- **2.** `[If]` `rels.length === 0`
  - **2.1.** `[Return]`  — `[]`
- **3.** `[Sequence]` Calls `Promise.all` and stores result as `results`
- **4.** `[Return]`  — `results.filter(Boolean)`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [core/errors/http-errors.ts](../../../core/errors/http-errors.md) ([[core/errors/http-errors]]) — `BadRequest`
- `apps/borealis/other/other.model.ts` — `CreateOtherBody`, `UpdateOtherBody`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`
- `@NamelessLiberty/db` — `CharacterRole`, `MediaType`, `StaffRole`

### Called By / Imported By
- [apps/borealis/other/other.serv.ts](./other.serv.md) ([[apps/borealis/other/other.serv]]) — `buildOtherScalarData`, `resolveOtherRelations`, `syncOtherRelations`
