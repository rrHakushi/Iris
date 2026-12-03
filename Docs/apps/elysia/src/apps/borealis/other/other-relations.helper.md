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

### `function buildOtherScalarData` (L31)

Builds the flat scalar/JSON payload for Other.create / Other.update without duplicating field mapping across both paths.

- **1.** `[Sequence]` Define `data`, `directKeys`
  ```typescript
  const data: Record<string, any> = {}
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
    const val = body as any[key]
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
- **8.** `[Sequence]` Define `arrayKeys`
  ```typescript
  const arrayKeys = [ "synonyms", "broadcastDays", "networks", "authors", "developers", "publishers", ...
  ```
- **9.** `[Loop]` Iterate `const key` over `arrayKeys`
  - **9.1.** `[Sequence]` Define `val`
    ```typescript
    const val = body as any[key]
    ```
  - **9.2.** `[If]` `val !== undefined`
    - **9.2.1.** `[Sequence]` Assign `data[key]`
      ```typescript
      data[key] = Array.isArray(val) ? val.map((s) => String(s).trim()).filter(Boolean) : []
      ```
- **10.** `[Sequence]` Calls `normalizeDateInput` and stores result as `sd`
- **11.** `[If]` `sd !== undefined`
  - **11.1.** `[Sequence]` Assign `data.startDate`
    ```typescript
    data.startDate = sd
    ```
- **12.** `[Sequence]` Calls `normalizeDateInput` and stores result as `ed`
- **13.** `[If]` `ed !== undefined`
  - **13.1.** `[Sequence]` Assign `data.endDate`
    ```typescript
    data.endDate = ed
    ```
- **14.** `[Sequence]` Calls `normalizeDateInput` and stores result as `na`
- **15.** `[If]` `na !== undefined`
  - **15.1.** `[Sequence]` Assign `data.nextAiringAt`
    ```typescript
    data.nextAiringAt = na
    ```
- **16.** `[If]` `sd instanceof Date && data.startDateYear === undefined`
  - **16.1.** `[Sequence]` Assign `data.startDateYear`
    ```typescript
    data.startDateYear = sd.getUTCFullYear()
    ```
  - **16.2.** `[Sequence]` Assign `data.startDateMonth`
    ```typescript
    data.startDateMonth = sd.getUTCMonth() + 1
    ```
  - **16.3.** `[Sequence]` Assign `data.startDateDay`
    ```typescript
    data.startDateDay = sd.getUTCDate()
    ```
- **17.** `[If]` `ed instanceof Date && data.endDateYear === undefined`
  - **17.1.** `[Sequence]` Assign `data.endDateYear`
    ```typescript
    data.endDateYear = ed.getUTCFullYear()
    ```
  - **17.2.** `[Sequence]` Assign `data.endDateMonth`
    ```typescript
    data.endDateMonth = ed.getUTCMonth() + 1
    ```
  - **17.3.** `[Sequence]` Assign `data.endDateDay`
    ```typescript
    data.endDateDay = ed.getUTCDate()
    ```
- **18.** `[If]` `isCreate`
  - **18.1.** `[If]` `data.status === undefined`
    - **18.1.1.** `[Sequence]` Assign `data.status`
      ```typescript
      data.status = "UNKNOWN"
      ```
  - **18.2.** `[If]` `data.isPublished === undefined`
    - **18.2.1.** `[Sequence]` Assign `data.isPublished`
      ```typescript
      data.isPublished = false
      ```
  - **18.3.** `[If]` `data.customFields === undefined`
    - **18.3.1.** `[Sequence]` Assign `data.customFields`
      ```typescript
      data.customFields = []
      ```
- **19.** `[Return]`  — `data`

### `function syncOtherRelations` (L187)

Syncs one-way sub-tables (genres, tags, characters, staff, studios, relations, seasons, episodes, tracks) when explicitly provided in the request payload.

- **1.** `[If]` `body.genres !== undefined`
  - **1.1.** `[Sequence]` Calls `tx.orm.public.OtherGenre.where({ otherId }).delete`
  - **1.2.** `[Sequence]` Define `seen`
    ```typescript
    const seen = new Set<number>()
    ```
  - **1.3.** `[Loop]` Iterate `const rawName` over `body.genres`
    - **1.3.1.** `[Sequence]` Define `name`
      ```typescript
      const name = rawName.trim()
      ```
    - **1.3.2.** `[If]` `!name`
    - **1.3.3.** `[Sequence]` Calls `slugifyTaxonomy` and stores result as `slug`
    - **1.3.4.** `[Sequence]` Calls `tx.orm.public.Genre.where({ slug }).select('id').first` and stores result as `genre`
    - **1.3.5.** `[If]` `!genre`
      - **1.3.5.1.** `[Sequence]` Assign `genre`
        ```typescript
        genre = await tx.orm.public.Genre.where({ name }).select("id").first()
        ```
    - **1.3.6.** `[If]` `!genre`
      - **1.3.6.1.** `[Sequence]` Assign `genre`
        ```typescript
        genre = await tx.orm.public.Genre.create({ name, slug })
        ```
    - **1.3.7.** `[If]` `!seen.has(genre.id)`
      - **1.3.7.1.** `[Sequence]` Calls `seen.add`
      - **1.3.7.2.** `[Sequence]` Calls `tx.orm.public.OtherGenre.create`
- **2.** `[If]` `body.tags !== undefined`
  - **2.1.** `[Sequence]` Calls `tx.orm.public.OtherTag.where({ otherId }).delete`
  - **2.2.** `[Sequence]` Define `seen`
    ```typescript
    const seen = new Set<number>()
    ```
  - **2.3.** `[Loop]` Iterate `const entry` over `body.tags`
    - **2.3.1.** `[Sequence]` Define `name`
      ```typescript
      const name = typeof entry === "string" ? entry : entry.name.trim()
      ```
    - **2.3.2.** `[If]` `!name`
    - **2.3.3.** `[Sequence]` Define `rank`, `isSpoiler`
      ```typescript
      const rank = typeof entry === "string" ? null : (entry.rank ?? null)
      const isSpoiler = typeof entry === "string" ? false : Boolean(entry.isSpoiler)
      ```
    - **2.3.4.** `[Sequence]` Calls `slugifyTaxonomy` and stores result as `slug`
    - **2.3.5.** `[Sequence]` Calls `tx.orm.public.Tag.where({ slug }).select('id').first` and stores result as `tag`
    - **2.3.6.** `[If]` `!tag`
      - **2.3.6.1.** `[Sequence]` Assign `tag`
        ```typescript
        tag = await tx.orm.public.Tag.where({ name }).select("id").first()
        ```
    - **2.3.7.** `[If]` `!tag`
      - **2.3.7.1.** `[Sequence]` Assign `tag`
        ```typescript
        tag = await tx.orm.public.Tag.create({ name, slug })
        ```
    - **2.3.8.** `[If]` `!seen.has(tag.id)`
      - **2.3.8.1.** `[Sequence]` Calls `seen.add`
      - **2.3.8.2.** `[Sequence]` Calls `tx.orm.public.OtherTag.create`
- **3.** `[If]` `body.characters !== undefined`
  - **3.1.** `[Sequence]` Calls `tx.orm.public.OtherCharacter.where({ otherId }).delete`
  - **3.2.** `[Loop]` Iterate `const ch` over `body.characters`
    - **3.2.1.** `[Sequence]` Calls `tx.orm.public.Character.where({ id: ch.characterId }).select('id').first` and stores result as `exists`
    - **3.2.2.** `[If]` `!exists`
      - **3.2.2.1.** `[Error]` Throws `BadRequest` (HTTP 400) — `Character #${ch.characterId} does not exist`
    - **3.2.3.** `[If]` `ch.actorId`
      - **3.2.3.1.** `[Sequence]` Calls `tx.orm.public.Person.where({ id: ch.actorId }).select('id').first` and stores result as `actorExists`
      - **3.2.3.2.** `[If]` `!actorExists`
        - **3.2.3.2.1.** `[Error]` Throws `BadRequest` (HTTP 400) — `Actor person #${ch.actorId} does not exist`
    - **3.2.4.** `[Sequence]` Calls `tx.orm.public.OtherCharacter.create`
- **4.** `[If]` `body.staff !== undefined`
  - **4.1.** `[Sequence]` Calls `tx.orm.public.OtherStaff.where({ otherId }).delete`
  - **4.2.** `[Loop]` Iterate `const st` over `body.staff`
    - **4.2.1.** `[Sequence]` Calls `tx.orm.public.Person.where({ id: st.personId }).select('id').first` and stores result as `exists`
    - **4.2.2.** `[If]` `!exists`
      - **4.2.2.1.** `[Error]` Throws `BadRequest` (HTTP 400) — `Person #${st.personId} does not exist`
    - **4.2.3.** `[Sequence]` Calls `tx.orm.public.OtherStaff.create`
- **5.** `[If]` `body.studios !== undefined`
  - **5.1.** `[Sequence]` Calls `tx.orm.public.OtherStudio.where({ otherId }).delete`
  - **5.2.** `[Sequence]` Define `seen`
    ```typescript
    const seen = new Set<number>()
    ```
  - **5.3.** `[Loop]` Iterate `const st` over `body.studios`
    - **5.3.1.** `[If]` `seen.has(st.studioId)`
    - **5.3.2.** `[Sequence]` Calls `seen.add`
    - **5.3.3.** `[Sequence]` Calls `tx.orm.public.Studio.where({ id: st.studioId }).select('id').first` and stores result as `exists`
    - **5.3.4.** `[If]` `!exists`
      - **5.3.4.1.** `[Error]` Throws `BadRequest` (HTTP 400) — `Studio #${st.studioId} does not exist`
    - **5.3.5.** `[Sequence]` Calls `tx.orm.public.OtherStudio.create`
- **6.** `[If]` `body.relations !== undefined`
  - **6.1.** `[Sequence]` Calls `tx.orm.public.OtherRelation.where({ otherId }).delete`
  - **6.2.** `[Loop]` Iterate `const rel` over `body.relations`
    - **6.2.1.** `[If]` `rel.targetType === 'OTHER' && rel.targetId === otherId`
      - **6.2.1.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'An item cannot relate to itself'
    - **6.2.2.** `[Sequence]` Calls `tx.orm.public.OtherRelation.create`
- **7.** `[Sequence]` Define `seasonIdByNumber`
  ```typescript
  const seasonIdByNumber = new Map<number, number>()
  ```
- **8.** `[If]` `body.seasons !== undefined`
  - **8.1.** `[Sequence]` Calls `tx.orm.public.OtherEpisode.where({ otherId }).delete`
  - **8.2.** `[Sequence]` Calls `tx.orm.public.OtherSeason.where({ otherId }).delete`
  - **8.3.** `[Loop]` Iterate `const s` over `body.seasons`
    - **8.3.1.** `[Sequence]` Calls `tx.orm.public.OtherSeason.create` and stores result as `created`
    - **8.3.2.** `[Sequence]` Calls `seasonIdByNumber.set`
- **9.** `[If]` `body.episodes !== undefined`
  - **9.1.** `[If]` `body.seasons === undefined`
    - **9.1.1.** `[Sequence]` Calls `tx.orm.public.OtherEpisode.where({ otherId }).delete`
    - **9.1.2.** `[Sequence]` Calls `tx.orm.public.OtherSeason.where({ otherId }).select('id', 'seasonNumber').all` and stores result as `existingSeasons`
    - **9.1.3.** `[Loop]` Iterate `const s` over `existingSeasons`
      - **9.1.3.1.** `[Sequence]` Calls `seasonIdByNumber.set`
  - **9.2.** `[Loop]` Iterate `const ep` over `body.episodes`
    - **9.2.1.** `[Sequence]` Define `seasonId`
      ```typescript
      const seasonId = ep.seasonNumber !== null && ep.seasonNumber !== undefined ? (seasonIdByNumber.get(ep.seasonNumber) ?? null) : null
      ```
    - **9.2.2.** `[Sequence]` Calls `tx.orm.public.OtherEpisode.create`
- **10.** `[If]` `body.tracks !== undefined`
  - **10.1.** `[Sequence]` Calls `tx.orm.public.OtherTrack.where({ otherId }).delete`
  - **10.2.** `[Loop]` Iterate `const tr` over `body.tracks`
    - **10.2.1.** `[Sequence]` Calls `tx.orm.public.OtherTrack.create`

### `function resolveOtherRelations` (L399)

Resolves OtherRelation targets across all Borealis media tables (read-only, one-way).

- **1.** `[Sequence]` Database `all` on `OtherRelation` and stores it as `rels`
- **2.** `[If]` `rels.length === 0`
  - **2.1.** `[Return]`  — `[]`
- **3.** `[Sequence]` Database `all` on `Anime` and stores it as `results`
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
