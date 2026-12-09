# character-description.helper.ts

- **Source**: [`apps/borealis/_shared/character-description.helper.ts`](../../../../../../../apps/elysia/src/apps/borealis/_shared/character-description.helper.ts)
- **Layer / Role**: Module / Helper

## Exported Types, Methods & Algorithms

### `function extractAniListCharacterIds` (L9)

Extracts unique AniList character IDs referenced in a description string.

- **1.** `[If]` `!description || !ANILIST_CHAR_HINT_REGEX.test(description)`
  - **1.1.** `[Return]`  — `[]`
- **2.** `[Sequence]` Define `ids`
  ```typescript
  const ids = new Set<number>()
  ```
- **3.** `[Loop]` Iterate `const match` over `description.matchAll(ANILIST_CHAR_URL_REGEX)`
  - **3.1.** `[Sequence]` Calls `Number.parseInt` and stores result as `parsed`
  - **3.2.** `[If]` `Number.isInteger(parsed) && parsed > 0`
    - **3.2.1.** `[Sequence]` Calls `ids.add`
- **4.** `[Return]`  — `Array.from(ids)`

### `function rewriteAniListCharacterUrls` (L27)

Replaces AniList character URLs in a description with local `/borealis/characters/:id` paths for every referenced character present in `anilistToLocalId`. Characters not present in the map retain their original AniList URL.

- **1.** `[If]` `!description || anilistToLocalId.size === 0 || !ANILIST_CHAR_HINT_REGEX.test(description)`
  - **1.1.** `[Return]`  — `description`
- **2.** `[Return]`  — `description.replace(ANILIST_CHAR_URL_REGEX, (fullUrl: string, idStr: string, offset: number, source: string) => { const targetAnilistId = Number.parseInt(idStr, 10) if (!Number.isInteger(targetAnilistId) || targetAnilistId <= 0) return fullUrl const localId = anilistToLocalId.get(targetAnilistId) if (!localId) return fullUrl ...)`

### `function resolveCharacterDescriptionLinks` (L56)

Resolves AniList character URLs inside character descriptions for the given local character IDs using strictly the local database (no external AniList API calls).

- **1.** `[Sequence]` Define `updatedDescriptions`, `uniqueCharIds`
  ```typescript
  const updatedDescriptions = new Map<number, string>()
  const uniqueCharIds = Array.from(new Set(characterIds)).filter((id) => Number.isInteger(id) && id > 0)
  ```
- **2.** `[If]` `uniqueCharIds.length === 0`
  - **2.1.** `[Return]`  — `updatedDescriptions`
- **3.** `[Sequence]` Database `all` on `Character` and stores it as `chars`
- **4.** `[Sequence]` Define `anilistToLocal`, `candidates`, `missingAnilistIds`
  ```typescript
  const anilistToLocal = new Map<number, number>(knownAnilistToLocal)
  const candidates: Array<{ id: number; description: string }> = []
  const missingAnilistIds = new Set<number>()
  ```
- **5.** `[Loop]` Iterate `const char` over `chars`
  - **5.1.** `[If]` `char.anilistId`
    - **5.1.1.** `[Sequence]` Calls `anilistToLocal.set`
  - **5.2.** `[If]` `!char.description || !ANILIST_CHAR_HINT_REGEX.test(char.description)`
  - **5.3.** `[Loop]` Iterate `const targetAnilistId` over `extractAniListCharacterIds(char.description)`
    - **5.3.1.** `[If]` `!anilistToLocal.has(targetAnilistId)`
      - **5.3.1.1.** `[Sequence]` Calls `missingAnilistIds.add`
- **6.** `[If]` `candidates.length === 0`
  - **6.1.** `[Return]`  — `updatedDescriptions`
- **7.** `[If]` `missingAnilistIds.size > 0`
  - **7.1.** `[Sequence]` Database `all` on `Character` and stores it as `targets`
  - **7.2.** `[Loop]` Iterate `const target` over `targets`
    - **7.2.1.** `[If]` `target.anilistId`
      - **7.2.1.1.** `[Sequence]` Calls `anilistToLocal.set`
- **8.** `[Loop]` Iterate `const candidate` over `candidates`
  - **8.1.** `[Sequence]` Calls `rewriteAniListCharacterUrls` and stores result as `updatedDesc`
  - **8.2.** `[If]` `updatedDesc !== candidate.description`
    - **8.2.1.** `[Warning]` Logs warning — await prisma.orm.public.Character.where({ id: candidate.id }).update({ description: updatedDesc }).catch((err) => { console.warn("Background operation failed:", err) })
    - **8.2.2.** `[Sequence]` Calls `updatedDescriptions.set`
- **9.** `[Return]`  — `updatedDescriptions`

### `function resolveSingleCharacterDescription` (L116)

Lazily resolves any remaining AniList character URLs in a single character's description on read, persisting the rewritten description if any target character now exists in the DB.

- **1.** `[Sequence]` Define `description`
  ```typescript
  const description = character.description ?? null
  ```
- **2.** `[If]` `!description || !ANILIST_CHAR_HINT_REGEX.test(description)`
  - **2.1.** `[Return]`  — `description`
- **3.** `[Sequence]` Calls `extractAniListCharacterIds` and stores result as `targetAnilistIds`
- **4.** `[If]` `targetAnilistIds.length === 0`
  - **4.1.** `[Return]`  — `description`
- **5.** `[Sequence]` Database `all` on `Character` and stores it as `targets`
- **6.** `[If]` `targets.length === 0`
  - **6.1.** `[Return]`  — `description`
- **7.** `[Sequence]` Define `anilistToLocal`
  ```typescript
  const anilistToLocal = new Map<number, number>()
  ```
- **8.** `[Loop]` Iterate `const target` over `targets`
  - **8.1.** `[If]` `target.anilistId`
    - **8.1.1.** `[Sequence]` Calls `anilistToLocal.set`
- **9.** `[Sequence]` Calls `rewriteAniListCharacterUrls` and stores result as `updatedDesc`
- **10.** `[If]` `updatedDesc !== description`
  - **10.1.** `[Warning]` Logs warning — await prisma.orm.public.Character.where({ id: character.id }).update({ description: updatedDesc }).catch((err) => { console.warn("Background operation failed:", err) })
- **11.** `[Return]`  — `updatedDesc`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- _None_

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`

### Called By / Imported By
- [apps/borealis/entities/entities.serv.ts](../entities/entities.serv.md) ([[apps/borealis/entities/entities.serv]]) — `resolveSingleCharacterDescription`
- [apps/borealis/search/external-search.serv.ts](../search/external-search.serv.md) ([[apps/borealis/search/external-search.serv]]) — `resolveCharacterDescriptionLinks`
- [apps/borealis/sync/media-entity.syncer.ts](../sync/media-entity.syncer.md) ([[apps/borealis/sync/media-entity.syncer]]) — `resolveCharacterDescriptionLinks`
