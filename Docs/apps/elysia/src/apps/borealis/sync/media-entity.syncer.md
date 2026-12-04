# media-entity.syncer.ts

- **Source**: [`apps/borealis/sync/media-entity.syncer.ts`](../../../../../../../apps/elysia/src/apps/borealis/sync/media-entity.syncer.ts)
- **Layer / Role**: Media Syncer
- **Inheritance**: `MediaEntitySyncer extends BaseMediaSyncer`

## Exported Types, Methods & Algorithms

### `interface DiscoveredRelation` (L183)

### `interface EntitySyncResult` (L193)

### `function mapRelationType` (L198)

- **1.** `[Sequence]` Define `norm`
  ```typescript
  const norm = rawType.toUpperCase().replace(/\s+/g, '_')
  ```
- **2.** `[Switch]` Branch on `norm`
  - **2.1.** `[Case]` Case `'PREQUEL'`
    - **2.1.1.** `[Return]`  — `'PREQUEL'`
  - **2.2.** `[Case]` Case `'SEQUEL'`
    - **2.2.1.** `[Return]`  — `'SEQUEL'`
  - **2.3.** `[Case]` Case `'ADAPTATION'`
    - **2.3.1.** `[Return]`  — `'ADAPTATION'`
  - **2.4.** `[Case]` Case `'SIDE_STORY'`
    - **2.4.1.** `[Return]`  — `'SIDE_STORY'`
  - **2.5.** `[Case]` Case `'SPIN_OFF'`
    - **2.5.1.** `[Return]`  — `'SPIN_OFF'`
  - **2.6.** `[Case]` Case `'SUMMARY'`
    - **2.6.1.** `[Return]`  — `'SUMMARY'`
  - **2.7.** `[Case]` Case `'ALTERNATIVE'`
    - **2.7.1.** `[Return]`  — `'ALTERNATIVE'`
  - **2.8.** `[Case]` Case `'CHARACTER'`
    - **2.8.1.** `[Return]`  — `'CHARACTER'`
  - **2.9.** `[Case]` Case `'PARENT'`
  - **2.10.** `[Case]` Case `'SOURCE'`
  - **2.11.** `[Case]` Case `'COMPILATION'`
  - **2.12.** `[Case]` Case `'CONTAINS'`
  - **2.13.** `[Case]` Case `'OTHER'`
    - **2.13.1.** `[Return]`  — `'OTHER'`
  - **2.14.** `[Case]` Default
    - **2.14.1.** `[Return]`  — `'UNKNOWN'`

### `class MediaEntitySyncer` extends `BaseMediaSyncer` (L228)

#### `upsertGenres(genreNames)`: `Promise<Array<{ id: number }>>` (L229)

- **1.** `[If]` `!genreNames || genreNames.length === 0`
  - **1.1.** `[Return]`  — `[]`
- **2.** `[Sequence]` Define `results`
  ```typescript
  const results: Array<{ id: number }> = []
  ```
- **3.** `[Loop]` Iterate `const name` over `genreNames`
  - **3.1.** `[Sequence]` Define `clean`
    ```typescript
    const clean = name.trim()
    ```
  - **3.2.** `[If]` `!clean`
  - **3.3.** `[Sequence]` Define `slug`
    ```typescript
    const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'genre'
    ```
  - **3.4.** `[Try]` Try block
    - **3.4.1.** `[Sequence]` Database `first` on `Genre` and stores it as `genre`
    - **3.4.2.** `[If]` `!genre`
      - **3.4.2.1.** `[Sequence]` Assign `genre`
        ```typescript
        genre = await prisma.orm.public.Genre.create({ name: clean, slug })
        ```
  - **3.5.** `[Catch]` Catch (`err`)
- **4.** `[Return]`  — `results`

#### `upsertTags(tags)`: `Promise<Array<{ id: number }>>` (L253)

- **1.** `[If]` `!tags || tags.length === 0`
  - **1.1.** `[Return]`  — `[]`
- **2.** `[Sequence]` Define `results`, `seen`
  ```typescript
  const results: Array<{ id: number }> = []
  const seen = new Set<string>()
  ```
- **3.** `[Loop]` Iterate `const item` over `tags`
  - **3.1.** `[Sequence]` Define `rawName`, `name`
    ```typescript
    const rawName = typeof item === "string" ? item : item.name || item.tag || item.tagName
    const name = rawName?.trim()
    ```
  - **3.2.** `[If]` `!name || !isNaN(Number(name))`
  - **3.3.** `[Sequence]` Define `key`
    ```typescript
    const key = name.toLowerCase()
    ```
  - **3.4.** `[If]` `seen.has(key)`
  - **3.5.** `[Sequence]` Calls `seen.add`
  - **3.6.** `[Sequence]` Define `slug`, `category`, `description`
    ```typescript
    const slug = key.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'tag'
    const category = typeof item === "object" ? item.category?.trim() || item.tagName?.trim() : undefined
    const description = typeof item === "object" ? item.description?.trim() || item.helpText?.trim() : undefined
    ```
  - **3.7.** `[Try]` Try block
    - **3.7.1.** `[Sequence]` Database `first` on `Tag` and stores it as `tag`
    - **3.7.2.** `[If]` `!tag`
      - **3.7.2.1.** `[Sequence]` Assign `tag`
        ```typescript
        tag = await prisma.orm.public.Tag.create({ name, slug, category: category || null, description: description || null, })
        ```
  - **3.8.** `[Catch]` Catch (`err`)
    - **3.8.1.** `[Try]` Try block
      - **3.8.1.1.** `[Sequence]` Database `first` on `Tag` and stores it as `fallback`
      - **3.8.1.2.** `[If]` `fallback`
    - **3.8.2.** `[Catch]` Catch (`err`)
- **4.** `[Return]`  — `results`

#### `upsertStudio(data)`: `Promise<{ id: number }>` (L305)

- **1.** `[Sequence]` Define `cleanName`
  ```typescript
  const cleanName = data.name.trim()
  ```
- **2.** `[Try]` Try block
  - **2.1.** `[If]` `data.tvDBId`
    - **2.1.1.** `[Sequence]` Database `first` on `Studio` and stores it as `existing`
    - **2.1.2.** `[If]` `existing`
      - **2.1.2.1.** `[Return]`  — `existing`
  - **2.2.** `[If]` `data.anilistId`
    - **2.2.1.** `[Sequence]` Database `first` on `Studio` and stores it as `existing`
    - **2.2.2.** `[If]` `existing`
      - **2.2.2.1.** `[Return]`  — `existing`
  - **2.3.** `[Sequence]` Database `first` on `Studio` and stores it as `existingByName`
  - **2.4.** `[If]` `existingByName`
    - **2.4.1.** `[Return]`  — `existingByName`
  - **2.5.** `[Return]`  — `await prisma.orm.public.Studio.create({ name: cleanName, tvDBId: data.tvDBId || null, anilistId: data.anilistId || null, isAnimationStudio: data.isAnimationStudio || false, siteUrl: data.siteUrl || null, })`
- **3.** `[Catch]` Catch (`err`)
  - **3.1.** `[Sequence]` Database `first` on `Studio` and stores it as `fallback`
  - **3.2.** `[If]` `fallback`
    - **3.2.1.** `[Return]`  — `fallback`
  - **3.3.** `[Error]` Throws `Error` — `Failed to upsert studio "${cleanName}"`

#### `linkMediaStudio(mediaType, mediaId, studioId, isMain = false)`: `Promise<void>` (L345)

- **1.** `[Try]` Try block
  - **1.1.** `[Sequence]` Database `first` on `MediaStudio` and stores it as `existing`
  - **1.2.** `[If]` `!existing`
    - **1.2.1.** `[Sequence]` Database `create` on `MediaStudio`
- **2.** `[Catch]` Catch (`err`)

#### `upsertTvdbPerson(c)` (L373)

- **1.** `[If]` `!c.personName && !c.peopleId`
  - **1.1.** `[Return]`  — `null`
- **2.** `[Sequence]` Define `pName`
  ```typescript
  const pName = c.personName || 'Unknown Person'.trim()
  ```
- **3.** `[Sequence]` Calls `sanitizeImageUrl` and stores result as `pImg`
- **4.** `[Sequence]` Database `first` on `Person` and stores it as `personRecord`
- **5.** `[If]` `!personRecord`
  - **5.1.** `[Sequence]` Assign `personRecord`
    ```typescript
    personRecord = await prisma.orm.public.Person.where({ namePrimary: pName, }) .select("id", "image") .first()
    ```
- **6.** `[If]` `!personRecord`
  - **6.1.** `[Return]`  — `await prisma.orm.public.Person.create({ tvDBId: c.peopleId || null, namePrimary: pName, nameAlternative: [], image: pImg, primaryOccupations: [], yearsActive: [], ...).catch(() => null)`
- **7.** `[If]` `!personRecord.image && pImg`
  - **7.1.** `[Warning]` Logs warning — await prisma.orm.public.Person.where({ id: personRecord.id }).update({ image: pImg }).catch((err) => console.warn("Background operation failed:", err))
- **8.** `[Return]`  — `personRecord`

#### `upsertTvdbCharacter(c)` (L403)

- **1.** `[If]` `!c.name`
  - **1.1.** `[Return]`  — `null`
- **2.** `[Sequence]` Define `cName`
  ```typescript
  const cName = c.name.trim()
  ```
- **3.** `[Sequence]` Calls `sanitizeImageUrl` and stores result as `cImg`
- **4.** `[Sequence]` Database `first` on `Character` and stores it as `charRecord`
- **5.** `[If]` `!charRecord`
  - **5.1.** `[Sequence]` Assign `charRecord`
    ```typescript
    charRecord = await prisma.orm.public.Character.where({ namePrimary: cName, }) .select("id", "image") .first()
    ```
- **6.** `[If]` `!charRecord`
  - **6.1.** `[Return]`  — `await prisma.orm.public.Character.create({ tvDBId: c.id || null, namePrimary: cName, nameAlternative: [], nameAlternativeSpoiler: [], image: cImg, favorites: 0, ...).catch(() => null)`
- **7.** `[If]` `!charRecord.image && cImg`
  - **7.1.** `[Warning]` Logs warning — await prisma.orm.public.Character.where({ id: charRecord.id }).update({ image: cImg }).catch((err) => console.warn("Background operation failed:", err))
- **8.** `[Return]`  — `charRecord`

#### `mapTvdbStaffRole(c, isActor)`: `Parameters<typeof prisma.orm.public.MediaStaff.create>[0]["role"]` (L433)

- **1.** `[Sequence]` Define `rawRole`
  ```typescript
  const rawRole = c.typeName || c.peopleType || isActor ? "CAST" : "OTHER".toUpperCase()
  ```
- **2.** `[If]` `rawRole.includes('DIRECTOR')`
  - **2.1.** `[Return]`  — `'DIRECTOR'`
- **3.** `[If]` `rawRole.includes('WRITER') || rawRole.includes('SCRIPT')`
  - **3.1.** `[Return]`  — `'SCRIPT'`
- **4.** `[If]` `rawRole.includes('PRODUCER')`
  - **4.1.** `[Return]`  — `rawRole.includes("EXEC") ? "EXECUTIVE_PRODUCER" : "PRODUCER"`
- **5.** `[If]` `rawRole.includes('MUSIC') || rawRole.includes('COMPOSER')`
  - **5.1.** `[Return]`  — `'COMPOSER'`
- **6.** `[If]` `rawRole.includes('ACTOR') || rawRole.includes('CAST')`
  - **6.1.** `[Return]`  — `'CAST'`
- **7.** `[If]` `rawRole.includes('AUTHOR')`
  - **7.1.** `[Return]`  — `'AUTHOR'`
- **8.** `[If]` `rawRole.includes('ART') || rawRole.includes('ILLUSTRAT')`
  - **8.1.** `[Return]`  — `'ILLUSTRATOR'`
- **9.** `[Return]`  — `'OTHER'`

#### `upsertTvdbMediaCastOrStaff(mediaType, mediaId, c, isActor, personRecord, charRecord)`: `Promise<void>` (L447)

- **1.** `[If]` `isActor && charRecord`
  - **1.1.** `[Sequence]` Define `role`
    ```typescript
    const role = c.isFeatured ? "MAIN" : "SUPPORTING"
    ```
  - **1.2.** `[Sequence]` Database `first` on `MediaCharacter` and stores it as `existingMC`
  - **1.3.** `[If]` `existingMC`
    - **1.3.1.** `[If]` `personRecord && existingMC.actorId !== personRecord.id`
      - **1.3.1.1.** `[Warning]` Logs warning — await prisma.orm.public.MediaCharacter.where({ id: existingMC.id }).update({ actorId: personRecord.id, role, movieId: mediaType === "MOVIE" ? mediaId : null, tvId: mediaType === "TV" ? mediaId : null, }).catch((err) => console.warn("Background operation failed:", err))
  - **1.4.** `[Else]` Otherwise
    - **1.4.1.** `[Warning]` Logs warning — await prisma.orm.public.MediaCharacter.create({ mediaType, mediaId, characterId: charRecord.id, actorId: personRecord?.id || null, role, movieId: mediaType === "MOVIE" ? mediaId : null, ...).catch((err) => console.warn("Background operation failed:", err))
  - **1.5.** `[Return]`  — `void`
- **2.** `[If]` `!personRecord`
  - **2.1.** `[Return]`  — `void`
- **3.** `[Sequence]` Calls `this.mapTvdbStaffRole` and stores result as `staffRole`
- **4.** `[Sequence]` Database `first` on `MediaStaff` and stores it as `existingMS`
- **5.** `[If]` `!existingMS`
  - **5.1.** `[Warning]` Logs warning — await prisma.orm.public.MediaStaff.create({ mediaType, mediaId, personId: personRecord.id, role: staffRole, customRole: c.typeName || c.peopleType || null, movieId: mediaType === "MOVIE" ? mediaId : null, ...).catch((err) => console.warn("Background operation failed:", err))

#### `syncTvdbCharactersAndStaff(mediaType, mediaId, characters)`: `Promise<void>` (L507)

- **1.** `[If]` `!characters || !Array.isArray(characters) || characters.length === 0`
  - **1.1.** `[Return]`  — `void`
- **2.** `[Sequence]` Define `seenCast`
  ```typescript
  const seenCast = new Set<string>()
  ```
- **3.** `[Loop]` Iterate `const c` over `characters`
  - **3.1.** `[Sequence]` Define `key`
    ```typescript
    const key = `${c.id}_${c.peopleId}_${c.name}_${c.personName}`
    ```
  - **3.2.** `[If]` `seenCast.has(key)`
  - **3.3.** `[Sequence]` Calls `seenCast.add`
  - **3.4.** `[Sequence]` Define `isActor`
    ```typescript
    const isActor = !c.peopleType || c.peopleType.toLowerCase() === 'actor' || c.type === TVDB_TYPE.ARTWORK_BACKGROUND || Boolean(c.typeName) && c.typeName!.toLowerCase() === 'actor'
    ```
  - **3.5.** `[Sequence]` Calls `Promise.all` and stores result as `[personRecord, charRecord]`
  - **3.6.** `[Sequence]` Calls `this.upsertTvdbMediaCastOrStaff`

#### `handleMusicRelation(sourceType, sourceId, edge)`: `Promise<void>` (L524)

- **1.** `[Sequence]` Define `rawTitle`, `musicTitle`
  ```typescript
  const rawTitle = edge.node?.title?.userPreferred || edge.node?.title?.english || edge.node?.title?.romaji || ''
  const musicTitle = rawTitle.trim()
  ```
- **2.** `[If]` `!musicTitle`
  - **2.1.** `[Return]`  — `void`
- **3.** `[Try]` Try block
  - **3.1.** `[Sequence]` Calls `console.info`
  - **3.2.** `[Sequence]` Calls `deezerProvider.searchTracks(musicTitle, BOREALIS_SYNC.DEEZER_CASCADE_LIMIT).catch` and stores result as `tracks`
  - **3.3.** `[Sequence]` Define `musicStub`
    ```typescript
    let musicStub: PreviewResult | null = null
    ```
  - **3.4.** `[If]` `tracks && tracks.length > 0 && tracks[0]`
    - **3.4.1.** `[Sequence]` Assign `musicStub`
      ```typescript
      musicStub = await MediaPreviewSyncer.upsertMusicTrackSearchPreview(tracks[0])
      ```
  - **3.5.** `[Else]` Otherwise
    - **3.5.1.** `[Sequence]` Calls `deezerProvider.searchAlbums(musicTitle, BOREALIS_SYNC.DEEZER_CASCADE_LIMIT).catch` and stores result as `albums`
    - **3.5.2.** `[If]` `albums && albums.length > 0 && albums[0]`
      - **3.5.2.1.** `[Sequence]` Assign `musicStub`
        ```typescript
        musicStub = await MediaPreviewSyncer.upsertMusicAlbumSearchPreview(albums[0])
        ```
  - **3.6.** `[If]` `musicStub`
    - **3.6.1.** `[Sequence]` Database `first` on `MediaRelation` and stores it as `existingRel`
    - **3.6.2.** `[If]` `!existingRel`
      - **3.6.2.1.** `[Warning]` Logs warning — await prisma.orm.public.MediaRelation.create({ sourceType, sourceId, targetType: "MUSIC" as MediaType, targetId: musicStub.id, type: "OTHER" as RelationType, }).catch((err) => { console.warn("Background operation failed:", err) })
    - **3.6.3.** `[Warning]` Logs warning — await MediaQueueManager.enqueueMediaUpdate('MUSIC', musicStub.id, { externalId: musicStub.externalId, priority: 3, depth: 0, maxDepth: 0, jobId: `media-update-MUSIC-${musicStub.id}`, }).catch((err) => { console.warn("Background operation failed:", err) })
    - **3.6.4.** `[Sequence]` Calls `console.info`
  - **3.7.** `[Else]` Otherwise
    - **3.7.1.** `[Sequence]` Calls `console.info`
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Warning]` Logs warning — `${"⚠️ [Music Relation Error]"}: Failed to resolve music relation "${musicTitle}": ${err instanceof Error ? err.message : err}`

#### `upsertAniListCharacter(node)` (L598)

- **1.** `[Sequence]` Define `anilistCharId`
  ```typescript
  const anilistCharId = node.id
  ```
- **2.** `[Sequence]` Calls `sanitizeImageUrl` and stores result as `charImage`
- **3.** `[Sequence]` Calls `normalizeAniListHeight` and stores result as `charHeight`
- **4.** `[Sequence]` Database `first` on `Character` and stores it as `char`
- **5.** `[If]` `!char`
  - **5.1.** `[Return]`  — `await prisma.orm.public.Character.create({ anilistId: anilistCharId, namePrimary: node.name.full, nameNative: node.name.native || null, nameAlternative: node.name.alternative || [], nameAlternativeSpoiler: node.name.alternativeSpoiler || [], image: charImage, ...)`
- **6.** `[Warning]` Logs warning — await prisma.orm.public.Character.where({ id: char.id }).update({ ...(!char.image && charImage ? { image: charImage } : {}), ...(node.description ? { description: node.description } : {}), ...(node.gender ? { gender: node.gender } : {}), ...(node.age ? { age: node.age } : {}), ...(charHeight ? { ...).catch((err) => console.warn("Background operation failed:", err))
- **7.** `[Return]`  — `char`

#### `upsertAniListVoiceActor(va)` (L641)

- **1.** `[If]` `!va?.name?.full`
  - **1.1.** `[Return]`  — `null`
- **2.** `[Sequence]` Calls `sanitizeImageUrl` and stores result as `vaImage`
- **3.** `[Sequence]` Calls `normalizeAniListHeight` and stores result as `vaHeight`
- **4.** `[Sequence]` Database `first` on `Person` and stores it as `person`
- **5.** `[If]` `!person`
  - **5.1.** `[Return]`  — `await prisma.orm.public.Person.create({ anilistId: va.id, namePrimary: va.name.full, nameNative: va.name.native || null, nameAlternative: [], image: vaImage, height: vaHeight as Parameters<typeof prisma.orm.public.Person.create>[0]["height"], ...)`
- **6.** `[If]` `!person.image && vaImage || vaHeight`
  - **6.1.** `[Warning]` Logs warning — await prisma.orm.public.Person.where({ id: person.id }).update({ ...(!person.image && vaImage ? { image: vaImage } : {}), ...(vaHeight ? { height: vaHeight as Parameters<typeof prisma.orm.public.Person.create>[0]["height"], } : {}), ...).catch((err) => console.warn("Background operation failed:", err))
- **7.** `[Return]`  — `person`

#### `linkAniListMediaCharacter(mediaType, mediaId, characterId, actorId, role)`: `Promise<void>` (L683)

- **1.** `[Sequence]` Database `first` on `MediaCharacter` and stores it as `existingMC`
- **2.** `[If]` `existingMC`
  - **2.1.** `[Warning]` Logs warning — await prisma.orm.public.MediaCharacter.where({ id: existingMC.id }).update({ role, animeId: mediaType === "ANIME" ? mediaId : null, mangaId: mediaType === "MANGA" ? mediaId : null, }).catch((err) => console.warn("Background operation failed:", err))
- **3.** `[Else]` Otherwise
  - **3.1.** `[Warning]` Logs warning — await prisma.orm.public.MediaCharacter.create({ mediaType, mediaId, characterId, actorId, role, animeId: mediaType === "ANIME" ? mediaId : null, ...).catch((err) => console.warn("Background operation failed:", err))

#### `syncMediaCharacters(mediaType, mediaId, characters)`: `Promise<void>` (L712)

- **1.** `[If]` `!characters?.edges || !Array.isArray(characters.edges)`
  - **1.1.** `[Return]`  — `void`
- **2.** `[Sequence]` Define `syncedCharacterIds`, `knownAnilistToLocal`
  ```typescript
  const syncedCharacterIds: number[] = []
  const knownAnilistToLocal = new Map<number, number>()
  ```
- **3.** `[Loop]` Iterate `const edge` over `characters.edges`
  - **3.1.** `[If]` `!edge?.node?.name?.full`
  - **3.2.** `[Sequence]` Define `anilistCharId`
    ```typescript
    const anilistCharId = edge.node.id
    ```
  - **3.3.** `[Try]` Try block
    - **3.3.1.** `[Sequence]` Calls `this.upsertAniListCharacter` and stores result as `char`
    - **3.3.2.** `[If]` `anilistCharId`
      - **3.3.2.1.** `[Sequence]` Calls `knownAnilistToLocal.set`
    - **3.3.3.** `[Sequence]` Define `role`, `voiceActors`
      ```typescript
      const role = edge.role === "MAIN" ? "MAIN" : edge.role === "SUPPORTING" ? "SUPPORTING" : "BACKGROUND"
      const voiceActors = edge as { voiceActors?: Array<Parameters<typeof MediaEntitySyncer.upsertAniListVoiceActor>[0]> }.voiceActors
      ```
    - **3.3.4.** `[If]` `voiceActors && Array.isArray(voiceActors) && voiceActors.length > 0`
      - **3.3.4.1.** `[Loop]` Iterate `const va` over `voiceActors`
        - **3.3.4.1.1.** `[Sequence]` Calls `this.upsertAniListVoiceActor` and stores result as `person`
        - **3.3.4.1.2.** `[If]` `!person`
        - **3.3.4.1.3.** `[Sequence]` Calls `this.linkAniListMediaCharacter`
    - **3.3.5.** `[Else]` Otherwise
      - **3.3.5.1.** `[Sequence]` Calls `this.linkAniListMediaCharacter`
  - **3.4.** `[Catch]` Catch (`err`)
    - **3.4.1.** `[Warning]` Logs warning — `Failed to sync character for ${mediaType} #${mediaId}: ${err instanceof Error ? err.message : err}`
- **4.** `[If]` `syncedCharacterIds.length > 0`
  - **4.1.** `[Warning]` Logs warning — await resolveCharacterDescriptionLinks(syncedCharacterIds, knownAnilistToLocal).catch((err) => { console.warn(`Failed to resolve character description links for ${mediaType} #${mediaId}: ${err instanceof Error ? err.message : err}`) })

#### `syncMediaStaff(mediaType, mediaId, staff)`: `Promise<void>` (L755)

- **1.** `[If]` `!staff?.edges || !Array.isArray(staff.edges)`
  - **1.1.** `[Return]`  — `void`
- **2.** `[Loop]` Iterate `const edge` over `staff.edges`
  - **2.1.** `[If]` `!edge?.node?.name?.full`
  - **2.2.** `[Sequence]` Define `anilistPersonId`
    ```typescript
    const anilistPersonId = edge.node.id
    ```
  - **2.3.** `[Sequence]` Calls `sanitizeImageUrl` and stores result as `staffImage`
  - **2.4.** `[Try]` Try block
    - **2.4.1.** `[Sequence]` Database `first` on `Person` and stores it as `person`
    - **2.4.2.** `[Sequence]` Calls `normalizeAniListHeight` and stores result as `staffHeight`
    - **2.4.3.** `[If]` `!person`
      - **2.4.3.1.** `[Sequence]` Assign `person`
        ```typescript
        person = await prisma.orm.public.Person.create({ anilistId: anilistPersonId, namePrimary: edge.node.name.full, nameNative: edge.node.name.native || null, nameAlternative: edge.node.name.alternative || [], image: staffImage, description: edge.node.description || null, ...
        ```
    - **2.4.4.** `[Else]` Otherwise
      - **2.4.4.1.** `[Warning]` Logs warning — await prisma.orm.public.Person.where({ id: person.id }).update({ ...(!person.image && staffImage ? { image: staffImage } : {}), ...(edge.node.description ? { description: edge.node.description } : {}), ...(staffHeight ? { height: staffHeight as Parameters<typeof prisma.orm.public.Person.create>[0]["height"], } ...).catch((err) => { console.warn("Background operation failed:", err) })
    - **2.4.5.** `[Sequence]` Database `first` on `MediaStaff` and stores it as `existingStaff`
    - **2.4.6.** `[If]` `existingStaff`
      - **2.4.6.1.** `[Warning]` Logs warning — await prisma.orm.public.MediaStaff.where({ id: existingStaff.id }).update({ customRole: edge.role, animeId: mediaType === "ANIME" ? mediaId : null, mangaId: mediaType === "MANGA" ? mediaId : null, }).catch((err) => { console.warn("Background operation failed:", err) })
    - **2.4.7.** `[Else]` Otherwise
      - **2.4.7.1.** `[Warning]` Logs warning — await prisma.orm.public.MediaStaff.create({ mediaType, mediaId, personId: person.id, role: "OTHER", customRole: edge.role, animeId: mediaType === "ANIME" ? mediaId : null, ...).catch((err) => { console.warn("Background operation failed:", err) })
  - **2.5.** `[Catch]` Catch (`err`)
    - **2.5.1.** `[Warning]` Logs warning — `Failed to sync staff member for ${mediaType} #${mediaId}: ${err instanceof Error ? err.message : err}`

#### `buildAnimeSources(alData, mappedIds)`: `Record<string, unknown>` (L840)
Fully synchronizes an Anime entity from AniList, discovers connected relations, creates local preview stubs, and establishes MediaRelation edges.

- **1.** `[Sequence]` Define `sources`
  ```typescript
  const sources: Record<string, unknown> = { anilist: { id: alData.id, url: alData.siteUrl || `https://anilist.co/anime/${alData.id}`, }, }
  ```
- **2.** `[If]` `alData.idMal`
  - **2.1.** `[Sequence]` Assign `sources.myanimelist`
    ```typescript
    sources.myanimelist = { id: alData.idMal, url: `https://myanimelist.net/anime/${alData.idMal}`, }
    ```
- **3.** `[If]` `mappedIds?.anidbId`
  - **3.1.** `[Sequence]` Assign `sources.anidb`
    ```typescript
    sources.anidb = { id: mappedIds.anidbId, url: `https://anidb.net/anime/${mappedIds.anidbId}`, }
    ```
- **4.** `[If]` `mappedIds?.tvdbId`
  - **4.1.** `[Sequence]` Assign `sources.thetvdb`
    ```typescript
    sources.thetvdb = { id: mappedIds.tvdbId, url: `https://thetvdb.com/dereferrer/series/${mappedIds.tvdbId}`, }
    ```
- **5.** `[If]` `mappedIds?.bangumiId`
  - **5.1.** `[Sequence]` Assign `sources.bangumi`
    ```typescript
    sources.bangumi = { id: mappedIds.bangumiId, url: `https://bgm.tv/subject/${mappedIds.bangumiId}`, }
    ```
- **6.** `[If]` `mappedIds?.kitsuId`
  - **6.1.** `[Sequence]` Assign `sources.kitsu`
    ```typescript
    sources.kitsu = { id: mappedIds.kitsuId, url: `https://kitsu.app/anime/${mappedIds.kitsuId}`, }
    ```
- **7.** `[If]` `mappedIds?.imdbId`
  - **7.1.** `[Sequence]` Assign `sources.imdb`
    ```typescript
    sources.imdb = { id: mappedIds.imdbId, url: `https://www.imdb.com/title/${mappedIds.imdbId}`, }
    ```
- **8.** `[If]` `mappedIds?.tmdbId`
  - **8.1.** `[Sequence]` Assign `sources.tmdb`
    ```typescript
    sources.tmdb = { id: mappedIds.tmdbId, url: `https://www.themoviedb.org/tv/${mappedIds.tmdbId}`, }
    ```
- **9.** `[Return]`  — `sources`

#### `buildAnimeImages(alData, tvdbImages, malPictures)` (L892)

- **1.** `[Sequence]` Calls `sanitizeImageUrl` and stores result as `animeCover`
- **2.** `[Sequence]` Calls `sanitizeImageUrl` and stores result as `animeBanner`
- **3.** `[Sequence]` Define `animeCharImages`, `animePeopleImages`
  ```typescript
  const animeCharImages: string[] = []
  const animePeopleImages: string[] = []
  ```
- **4.** `[Loop]` Iterate `const edge` over `alData.characters?.edges ?? []`
  - **4.1.** `[Sequence]` Define `cImg`
    ```typescript
    const cImg = edge?.node?.image?.large || edge?.node?.image?.medium
    ```
  - **4.2.** `[If]` `cImg`
  - **4.3.** `[Loop]` Iterate `const va` over `( edge as { voiceActors?: Array<{ image?: { large?: string | null; medium?: string | null } | null }> } )?.voiceActors ?? []`
    - **4.3.1.** `[Sequence]` Define `vImg`
      ```typescript
      const vImg = va?.image?.large || va?.image?.medium
      ```
    - **4.3.2.** `[If]` `vImg`
- **5.** `[Loop]` Iterate `const edge` over `alData.staff?.edges ?? []`
  - **5.1.** `[Sequence]` Define `sImg`
    ```typescript
    const sImg = edge?.node?.image?.large || edge?.node?.image?.medium
    ```
  - **5.2.** `[If]` `sImg`
- **6.** `[Return]` 
  ```json
  {
    "animeCover": "<animeCover>",
    "animeBanner": "<animeBanner>",
    "animeImages": "<buildCategorizedImages({ posters: [animeCover], banners: [animeBanner], screencaps: [(alData.trailer as { thumbnail?: string } | null)?.thumbnail], thetvdb: tvdbImages, mal: malPictures, characters: animeCharImages, ...)>"
  }
  ```

#### `ensureAniListRelationTarget(targetType, targetExternalId, node)`: `Promise<number>` (L930)

- **1.** `[Sequence]` Define `targetTitle`, `cover`
  ```typescript
  const targetTitle = node.title?.english || node.title?.userPreferred || node.title?.romaji || `${targetType === "ANIME" ? "Anime" : "Manga"} #${targetExternalId}`
  const cover = node.coverImage?.extraLarge || node.coverImage?.large || node.coverImage?.medium || null
  ```
- **2.** `[If]` `targetType === 'ANIME'`
  - **2.1.** `[Sequence]` Database `first` on `Anime` and stores it as `targetAnime`
  - **2.2.** `[If]` `!targetAnime`
    - **2.2.1.** `[Sequence]` Assign `targetAnime`
      ```typescript
      targetAnime = await prisma.orm.public.Anime.create({ anilistId: targetExternalId, titlePrimary: targetTitle, titleSecondary: node.title?.romaji || node.title?.english || null, titleNative: node.title?.native || null, coverImage: cover, format: mapAnimeFormat(node.format), ...
      ```
  - **2.3.** `[Return]`  — `targetAnime.id`
- **3.** `[Sequence]` Database `first` on `Manga` and stores it as `targetManga`
- **4.** `[If]` `!targetManga`
  - **4.1.** `[Sequence]` Assign `targetManga`
    ```typescript
    targetManga = await prisma.orm.public.Manga.create({ anilistId: targetExternalId, titlePrimary: targetTitle, titleSecondary: node.title?.romaji || node.title?.english || null, titleNative: node.title?.native || null, coverImage: cover, format: mapMangaFormat(node.format), ...
    ```
- **5.** `[Return]`  — `targetManga.id`

#### `syncAniListRelations(sourceType, sourceId, sourceExternalId, edges)`: `Promise<DiscoveredRelation[]>` (L973)

- **1.** `[Sequence]` Define `discoveredRelations`
  ```typescript
  const discoveredRelations: DiscoveredRelation[] = []
  ```
- **2.** `[If]` `!edges || !Array.isArray(edges)`
  - **2.1.** `[Return]`  — `discoveredRelations`
- **3.** `[Loop]` Iterate `const edge` over `edges`
  - **3.1.** `[If]` `!edge?.node`
  - **3.2.** `[Sequence]` Define `isMusic`
    ```typescript
    const isMusic = edge.node.format === 'MUSIC' || edge.node.type as string === 'MUSIC'
    ```
  - **3.3.** `[If]` `isMusic`
    - **3.3.1.** `[Sequence]` Calls `this.handleMusicRelation`
  - **3.4.** `[Sequence]` Define `rawRelType`
    ```typescript
    const rawRelType = edge.relationType
    ```
  - **3.5.** `[If]` `!rawRelType`
  - **3.6.** `[Sequence]` Calls `mapRelationType` and stores result as `relType`
  - **3.7.** `[If]` `relType === 'UNKNOWN'`
  - **3.8.** `[Sequence]` Define `targetType`, `targetExternalId`
    ```typescript
    const targetType: MediaType = edge.node.type === "MANGA" ? "MANGA" : "ANIME"
    const targetExternalId = edge.node.id
    ```
  - **3.9.** `[If]` `!targetExternalId`
  - **3.10.** `[Sequence]` Calls `this.ensureAniListRelationTarget` and stores result as `localTargetId`
  - **3.11.** `[Sequence]` Database `first` on `MediaRelation` and stores it as `existingRel`
  - **3.12.** `[If]` `!existingRel`
    - **3.12.1.** `[Warning]` Logs warning — await prisma.orm.public.MediaRelation.create({ sourceType, sourceId, targetType, targetId: localTargetId, type: relType, }).catch((err) => console.warn("Background operation failed:", err))
- **4.** `[Return]`  — `discoveredRelations`

#### `syncAnimeTaxonomiesAndStudios(animeId, alData, genreRecords)`: `Promise<void>` (L1027)

- **1.** `[If]` `genreRecords.length > 0`
  - **1.1.** `[Try]` Try block
    - **1.1.1.** `[Sequence]` Database `deleteAll` on `AnimeGenre`
  - **1.2.** `[Catch]` Catch (`err`)
  - **1.3.** `[Loop]` Iterate `const g` over `genreRecords`
    - **1.3.1.** `[Warning]` Logs warning — await prisma.orm.public.AnimeGenre.create({ animeId, genreId: g.id, }).catch((err) => console.warn("Background operation failed:", err))
- **2.** `[Sequence]` Define `alTags`
  ```typescript
  const alTags = alData as { tags?: Array<{ name: string description?: string category?: string isAdult?: boolean }> ....tags
  ```
- **3.** `[If]` `alTags && Array.isArray(alTags)`
  - **3.1.** `[Sequence]` Calls `this.upsertTags` and stores result as `tagRecords`
  - **3.2.** `[If]` `tagRecords.length > 0`
    - **3.2.1.** `[Try]` Try block
      - **3.2.1.1.** `[Sequence]` Database `deleteAll` on `AnimeTag`
    - **3.2.2.** `[Catch]` Catch (`err`)
    - **3.2.3.** `[Loop]` Iterate `const t` over `tagRecords`
      - **3.2.3.1.** `[Warning]` Logs warning — await prisma.orm.public.AnimeTag.create({ animeId, tagId: t.id, }).catch((err) => console.warn("Background operation failed:", err))
- **4.** `[If]` `alData.studios?.edges && Array.isArray(alData.studios.edges)`
  - **4.1.** `[Loop]` Iterate `const edge` over `alData.studios.edges`
    - **4.1.1.** `[If]` `!edge?.node?.name`
    - **4.1.2.** `[Try]` Try block
      - **4.1.2.1.** `[Sequence]` Calls `this.upsertStudio` and stores result as `studio`
      - **4.1.2.2.** `[Sequence]` Calls `this.linkMediaStudio`
    - **4.1.3.** `[Catch]` Catch (`err`)
      - **4.1.3.1.** `[Warning]` Logs warning — 'Failed to link anime studio:', err

#### `persistAnimeRecord(animeId, alData, mappedIds, sources, animeCover, animeBanner, animeImages, now, nowUnix)` (L1087)

- **1.** `[Sequence]` Database `update` on `Anime`

#### `syncAnime(animeId, externalId)`: `Promise<EntitySyncResult>` (L1134)

- **1.** `[Try]` Try block
  - **1.1.** `[Sequence]` Define `anilistId`
    ```typescript
    let anilistId: number | null = externalId ? Number(externalId) : null
    ```
  - **1.2.** `[If]` `!anilistId`
    - **1.2.1.** `[Sequence]` Database `first` on `Anime` and stores it as `record`
    - **1.2.2.** `[Sequence]` Assign `anilistId`
      ```typescript
      anilistId = record?.anilistId ?? null
      ```
  - **1.3.** `[If]` `!anilistId`
    - **1.3.1.** `[Warning]` Logs warning — `${"⚠️ [Missing ID]"}: Cannot sync Anime #${animeId}: missing AniList ID`
    - **1.3.2.** `[Return]` 
      ```json
      {
        "synced": false,
        "discoveredRelations": []
      }
      ```
  - **1.4.** `[Sequence]` Calls `console.info`
  - **1.5.** `[Sequence]` Calls `anilistProvider.fetchAnime` and stores result as `alData`
  - **1.6.** `[If]` `!alData`
    - **1.6.1.** `[Warning]` Logs warning — `${"⚠️ [AniList Empty]"}: No anime data returned for AniList #${anilistId}`
    - **1.6.2.** `[Return]` 
      ```json
      {
        "synced": false,
        "discoveredRelations": []
      }
      ```
  - **1.7.** `[Sequence]` Define `displayTitle`
    ```typescript
    const displayTitle = alData.title.userPreferred || alData.title.english || alData.title.romaji || 'Unknown'
    ```
  - **1.8.** `[Sequence]` Calls `this.upsertGenres` and stores result as `genreRecords`
  - **1.9.** `[Sequence]` Calls `console.info`
  - **1.10.** `[Sequence]` Calls `animeMappingProvider.lookup({ anilistId, malId: alData.idMal || undefined }).catch` and stores result as `mappedIds`
  - **1.11.** `[Sequence]` Calls `this.buildAnimeSources` and stores result as `sources`
  - **1.12.** `[Sequence]` Define `tvdbImages`
    ```typescript
    let tvdbImages: string[] = []
    ```
  - **1.13.** `[If]` `mappedIds?.tvdbId`
    - **1.13.1.** `[Sequence]` Assign `tvdbImages`
      ```typescript
      tvdbImages = await tvdbProvider.fetchTvSeriesArtworks(mappedIds.tvdbId).catch(() => [])
      ```
  - **1.14.** `[Sequence]` Calls `fetchJikanPictures` and stores result as `malPictures`
  - **1.15.** `[Sequence]` Calls `this.buildAnimeImages` and stores result as `{ animeCover, animeBanner, animeImages }`
  - **1.16.** `[Sequence]` Define `now`
    ```typescript
    const now = new Date()
    ```
  - **1.17.** `[Sequence]` Calls `Math.floor` and stores result as `nowUnix`
  - **1.18.** `[Sequence]` Calls `console.info`
  - **1.19.** `[Sequence]` Calls `this.persistAnimeRecord`
  - **1.20.** `[Sequence]` Calls `this.syncAnimeTaxonomiesAndStudios`
  - **1.21.** `[Sequence]` Calls `this.syncMediaCharacters`
  - **1.22.** `[Sequence]` Calls `this.syncMediaStaff`
  - **1.23.** `[Sequence]` Calls `this.syncAniListRelations` and stores result as `discoveredRelations`
  - **1.24.** `[Sequence]` Calls `console.info`
  - **1.25.** `[Return]` 
    ```json
    {
      "synced": true,
      "discoveredRelations": "<discoveredRelations>"
    }
    ```
- **2.** `[Catch]` Catch (`err`)
  - **2.1.** `[Sequence]` Calls `console.error`
  - **2.2.** `[Return]` 
    ```json
    {
      "synced": false,
      "discoveredRelations": []
    }
    ```

#### `buildMangaImages(alData, malPictures)` (L1188)

- **1.** `[Sequence]` Calls `sanitizeImageUrl` and stores result as `mangaCover`
- **2.** `[Sequence]` Calls `sanitizeImageUrl` and stores result as `mangaBanner`
- **3.** `[Sequence]` Define `mangaCharImages`, `mangaPeopleImages`
  ```typescript
  const mangaCharImages: string[] = []
  const mangaPeopleImages: string[] = []
  ```
- **4.** `[Loop]` Iterate `const edge` over `alData.characters?.edges ?? []`
  - **4.1.** `[Sequence]` Define `cImg`
    ```typescript
    const cImg = edge?.node?.image?.large || edge?.node?.image?.medium
    ```
  - **4.2.** `[If]` `cImg`
- **5.** `[Loop]` Iterate `const edge` over `alData.staff?.edges ?? []`
  - **5.1.** `[Sequence]` Define `sImg`
    ```typescript
    const sImg = edge?.node?.image?.large || edge?.node?.image?.medium
    ```
  - **5.2.** `[If]` `sImg`
- **6.** `[Return]` 
  ```json
  {
    "mangaCover": "<mangaCover>",
    "mangaBanner": "<mangaBanner>",
    "mangaImages": "<buildCategorizedImages({ posters: [mangaCover], banners: [mangaBanner], mal: malPictures, characters: mangaCharImages, people: mangaPeopleImages, })>"
  }
  ```

#### `syncMangaTaxonomies(mangaId, alData, genreRecords)`: `Promise<void>` (L1214)

- **1.** `[If]` `genreRecords.length > 0`
  - **1.1.** `[Try]` Try block
    - **1.1.1.** `[Sequence]` Database `deleteAll` on `MangaGenre`
  - **1.2.** `[Catch]` Catch (`err`)
  - **1.3.** `[Loop]` Iterate `const g` over `genreRecords`
    - **1.3.1.** `[Warning]` Logs warning — await prisma.orm.public.MangaGenre.create({ mangaId, genreId: g.id, }).catch((err) => console.warn("Background operation failed:", err))
- **2.** `[Sequence]` Define `alTags`
  ```typescript
  const alTags = alData as { tags?: Array<{ name: string description?: string category?: string isAdult?: boolean }> ....tags
  ```
- **3.** `[If]` `alTags && Array.isArray(alTags)`
  - **3.1.** `[Sequence]` Calls `this.upsertTags` and stores result as `tagRecords`
  - **3.2.** `[If]` `tagRecords.length > 0`
    - **3.2.1.** `[Try]` Try block
      - **3.2.1.1.** `[Sequence]` Database `deleteAll` on `MangaTag`
    - **3.2.2.** `[Catch]` Catch (`err`)
    - **3.2.3.** `[Loop]` Iterate `const t` over `tagRecords`
      - **3.2.3.1.** `[Warning]` Logs warning — await prisma.orm.public.MangaTag.create({ mangaId, tagId: t.id, }).catch((err) => console.warn("Background operation failed:", err))

#### `persistMangaRecord(mangaId, alData, mappedIds, mangaCover, mangaBanner, mangaImages, now, nowUnix)` (L1257)

- **1.** `[Sequence]` Database `update` on `Manga`

#### `syncManga(mangaId, externalId)`: `Promise<EntitySyncResult>` (L1299)

- **1.** `[Try]` Try block
  - **1.1.** `[Sequence]` Define `anilistId`
    ```typescript
    let anilistId: number | null = externalId ? Number(externalId) : null
    ```
  - **1.2.** `[If]` `!anilistId`
    - **1.2.1.** `[Sequence]` Database `first` on `Manga` and stores it as `record`
    - **1.2.2.** `[Sequence]` Assign `anilistId`
      ```typescript
      anilistId = record?.anilistId ?? null
      ```
  - **1.3.** `[If]` `!anilistId`
    - **1.3.1.** `[Warning]` Logs warning — `${"⚠️ [Missing ID]"}: Cannot sync Manga #${mangaId}: missing AniList ID`
    - **1.3.2.** `[Return]` 
      ```json
      {
        "synced": false,
        "discoveredRelations": []
      }
      ```
  - **1.4.** `[Sequence]` Calls `console.info`
  - **1.5.** `[Sequence]` Calls `anilistProvider.fetchManga` and stores result as `alData`
  - **1.6.** `[If]` `!alData`
    - **1.6.1.** `[Warning]` Logs warning — `${"⚠️ [AniList Empty]"}: No manga data returned for AniList #${anilistId}`
    - **1.6.2.** `[Return]` 
      ```json
      {
        "synced": false,
        "discoveredRelations": []
      }
      ```
  - **1.7.** `[Sequence]` Define `displayTitle`
    ```typescript
    const displayTitle = alData.title.userPreferred || alData.title.english || alData.title.romaji || 'Unknown'
    ```
  - **1.8.** `[Sequence]` Calls `this.upsertGenres` and stores result as `genreRecords`
  - **1.9.** `[Sequence]` Calls `console.info`
  - **1.10.** `[Sequence]` Calls `animeMappingProvider.lookupManga({ anilistId, malId: alData.idMal || undefined, title: alData.title.english || alData.title.userPreferred || alData.title.romaji || "", titleNative: alData.title.native || undefined, }).catch` and stores result as `mappedIds`
  - **1.11.** `[Sequence]` Calls `fetchJikanPictures` and stores result as `malPictures`
  - **1.12.** `[Sequence]` Calls `this.buildMangaImages` and stores result as `{ mangaCover, mangaBanner, mangaImages }`
  - **1.13.** `[Sequence]` Define `now`
    ```typescript
    const now = new Date()
    ```
  - **1.14.** `[Sequence]` Calls `Math.floor` and stores result as `nowUnix`
  - **1.15.** `[Sequence]` Calls `console.info`
  - **1.16.** `[Sequence]` Calls `this.persistMangaRecord`
  - **1.17.** `[Sequence]` Calls `this.syncMangaTaxonomies`
  - **1.18.** `[Sequence]` Calls `this.syncMediaCharacters`
  - **1.19.** `[Sequence]` Calls `this.syncMediaStaff`
  - **1.20.** `[Sequence]` Calls `this.syncAniListRelations` and stores result as `discoveredRelations`
  - **1.21.** `[Sequence]` Calls `console.info`
  - **1.22.** `[Return]` 
    ```json
    {
      "synced": true,
      "discoveredRelations": "<discoveredRelations>"
    }
    ```
- **2.** `[Catch]` Catch (`err`)
  - **2.1.** `[Sequence]` Calls `console.error`
  - **2.2.** `[Return]` 
    ```json
    {
      "synced": false,
      "discoveredRelations": []
    }
    ```

#### `parseYmdDate(raw)`: `{ year?: number month?: number day?: number }` (L1358)
Fully synchronizes a TV entity from TheTVDB.

- **1.** `[If]` `!raw`
  - **1.1.** `[Return]` 
    ```json
    {}
    ```
- **2.** `[Sequence]` Define `parts`
  ```typescript
  const parts = raw .split("T")[0] ?.split("-") .map((s) => parseInt(s, 10)) || []
  ```
- **3.** `[Return]` 
  ```json
  {
    "year": "<parts[0] && !isNaN(parts[0]) ? parts[0] : undefined>",
    "month": "<parts[1] && !isNaN(parts[1]) ? parts[1] : undefined>",
    "day": "<parts[2] && !isNaN(parts[2]) ? parts[2] : undefined>"
  }
  ```

#### `parseTvdbRemoteIds(remoteIds)`: `{ imdbId?: string; tmdbId?: number }` (L1376)

- **1.** `[Sequence]` Define `imdbId`, `tmdbId`
  ```typescript
  let imdbId: string | undefined
  let tmdbId: number | undefined
  ```
- **2.** `[If]` `!remoteIds || !Array.isArray(remoteIds)`
  - **2.1.** `[Return]` 
    ```json
    {}
    ```
- **3.** `[Loop]` Iterate `const r` over `remoteIds`
  - **3.1.** `[If]` `r.sourceName?.toUpperCase() === 'IMDB' || r.type === 2`
    - **3.1.1.** `[Sequence]` Assign `imdbId`
      ```typescript
      imdbId = r.id
      ```
  - **3.2.** `[Else]` Otherwise
    - **3.2.1.** `[If]` `r.sourceName?.toLowerCase().includes("themoviedb") || r.type === TVDB_TYPE.REMOTE_TMDB || r.type === TVDB_TYPE.REMOTE_IMDB`
      - **3.2.1.1.** `[Sequence]` Calls `parseInt` and stores result as `p`
      - **3.2.1.2.** `[If]` `!isNaN(p)`
        - **3.2.1.2.1.** `[Sequence]` Assign `tmdbId`
          ```typescript
          tmdbId = p
          ```
- **4.** `[Return]` 
  ```json
  {
    "imdbId": "<imdbId>",
    "tmdbId": "<tmdbId>"
  }
  ```

#### `parseTvdbAgeRating(contentRatings)`: `{ ageRating?: string; ageRatingGuide?: string }` (L1391)

- **1.** `[If]` `!contentRatings || !Array.isArray(contentRatings) || contentRatings.length === 0`
  - **1.1.** `[Return]` 
    ```json
    {}
    ```
- **2.** `[Sequence]` Define `usaRating`
  ```typescript
  const usaRating = contentRatings.find((r) => r.country?.toLowerCase() === "usa") || contentRatings[0]
  ```
- **3.** `[If]` `!usaRating`
  - **3.1.** `[Return]` 
    ```json
    {}
    ```
- **4.** `[Return]` 
  ```json
  {
    "ageRating": "<usaRating.name || usaRating.fullname || undefined>",
    "ageRatingGuide": "<usaRating.description || undefined>"
  }
  ```

#### `buildTvdbTitlesAndSynonyms(item, fallbackTitle)` (L1410)

- **1.** `[Sequence]` Define `resolvedEng`, `titlePrimary`, `titleSecondary`, `titleNative`, `description`, `synonymsSet`
  ```typescript
  const resolvedEng = item.engTranslation
  const titlePrimary = resolvedEng?.name?.trim() || item.name || fallbackTitle
  const titleSecondary = resolvedEng?.name && resolvedEng.name !== item.name ? (item.name ?? undefined) : undefined
  const titleNative = item.originalLanguage && ["kor", "jpn", "zho", "zhtw", "ko", "ja", "zh"].includes(item.originalLanguage.toLowerCase()) ? (item.name ?? undefined) : undefined
  const description = resolvedEng?.overview?.trim() || item.overview || undefined
  const synonymsSet = new Set<string>()
  ```
- **2.** `[If]` `Array.isArray(item.aliases)`
  - **2.1.** `[Loop]` Iterate `const a` over `item.aliases as Array<{ name?: string } | string>`
    - **2.1.1.** `[If]` `typeofa === 'string'`
      - **2.1.1.1.** `[If]` `a.trim()`
        - **2.1.1.1.1.** `[Sequence]` Calls `synonymsSet.add`
    - **2.1.2.** `[Else]` Otherwise
      - **2.1.2.1.** `[If]` `a && typeofa.name === 'string' && a.name.trim()`
        - **2.1.2.1.1.** `[Sequence]` Calls `synonymsSet.add`
- **3.** `[If]` `titleSecondary && titleSecondary !== titlePrimary`
  - **3.1.** `[Sequence]` Calls `synonymsSet.add`
- **4.** `[If]` `titleNative && titleNative !== titlePrimary`
  - **4.1.** `[Sequence]` Calls `synonymsSet.add`
- **5.** `[Sequence]` Calls `synonymsSet.delete`
- **6.** `[Return]` 
  ```json
  {
    "titlePrimary": "<titlePrimary>",
    "titleSecondary": "<titleSecondary>",
    "titleNative": "<titleNative>",
    "description": "<description>",
    "synonyms": "<Array.from(synonymsSet)>"
  }
  ```

#### `extractTvdbArtworks(image, artworks)` (L1449)

- **1.** `[Sequence]` Define `allImages`
  ```typescript
  const allImages: string[] = []
  ```
- **2.** `[If]` `image`
  - **2.1.** `[Sequence]` Calls `sanitizeImageUrl` and stores result as `norm`
  - **2.2.** `[If]` `norm`
- **3.** `[If]` `artworks && Array.isArray(artworks)`
  - **3.1.** `[Loop]` Iterate `const art` over `artworks`
    - **3.1.1.** `[Sequence]` Calls `sanitizeImageUrl` and stores result as `norm`
    - **3.1.2.** `[If]` `norm && !allImages.includes(norm)`
- **4.** `[Sequence]` Define `bannerImage`, `backgroundArtworks`
  ```typescript
  let bannerImage: string | undefined
  const backgroundArtworks = artworks || [].filter((a) => a.type === TVDB_TYPE.ARTWORK_BACKGROUND || (a.image && a.image.includes("/backgrounds/")))
  ```
- **5.** `[If]` `backgroundArtworks.length > 0`
  - **5.1.** `[Sequence]` Assign `bannerImage`
    ```typescript
    bannerImage = sanitizeImageUrl(normalizeTvdbImageUrl(backgroundArtworks[0]?.image)) || undefined
    ```
- **6.** `[Else]` Otherwise
  - **6.1.** `[If]` `allImages.length > 1`
    - **6.1.1.** `[Sequence]` Assign `bannerImage`
      ```typescript
      bannerImage = allImages[1]
      ```
- **7.** `[Return]` 
  ```json
  {
    "allImages": "<allImages>",
    "bannerImage": "<bannerImage>"
  }
  ```

#### `syncTvEpisodes(tvId, validEpisodes, seasonMap)`: `Promise<void>` (L1471)

- **1.** `[Loop]` Iterate `const ep` over `validEpisodes`
  - **1.1.** `[Sequence]` Define `localSeasonId`, `epAirDate`
    ```typescript
    const localSeasonId = seasonMap.get(ep.seasonNumber) || null
    let epAirDate: Date | undefined
    ```
  - **1.2.** `[If]` `ep.aired`
    - **1.2.1.** `[Sequence]` Define `parsed`
      ```typescript
      const parsed = new Date(ep.aired)
      ```
    - **1.2.2.** `[If]` `!isNaN(parsed.getTime())`
      - **1.2.2.1.** `[Sequence]` Assign `epAirDate`
        ```typescript
        epAirDate = parsed
        ```
  - **1.3.** `[Sequence]` Database `first` on `TvEpisode` and stores it as `existingEp`
  - **1.4.** `[Sequence]` Define `epTitle`, `epThumb`
    ```typescript
    const epTitle = ep.name || `Episode ${ep.number}`
    const epThumb = ep.image ? (sanitizeImageUrl(normalizeTvdbImageUrl(ep.image)) ?? undefined) : undefined
    ```
  - **1.5.** `[If]` `existingEp`
    - **1.5.1.** `[Warning]` Logs warning — await prisma.orm.public.TvEpisode.where({ id: existingEp.id }).update({ seasonId: localSeasonId, titlePrimary: epTitle, description: ep.overview || undefined, duration: ep.runtime || undefined, thumbnail: epThumb || undefined, airDate: epAirDate || undefined, ...).catch((err) => console.warn("Background operation failed:", err))
  - **1.6.** `[Else]` Otherwise
    - **1.6.1.** `[Warning]` Logs warning — await prisma.orm.public.TvEpisode.create({ tvId, seasonId: localSeasonId, seasonNumber: ep.seasonNumber, episodeNumber: ep.number, titlePrimary: epTitle, description: ep.overview || null, ...).catch((err) => console.warn("Background operation failed:", err))

#### `syncTvSeasonsAndEpisodes(tvId, series, validEpisodes, seasonNumbers)`: `Promise<void>` (L1516)

- **1.** `[Sequence]` Define `seasonMap`
  ```typescript
  const seasonMap = new Map<number, number>()
  ```
- **2.** `[Loop]` Iterate `const sNum` over `seasonNumbers`
  - **2.1.** `[Sequence]` Define `seasonMeta`, `seasonEpisodes`, `firstEp`, `parsedDate`, `seasonPoster`
    ```typescript
    const seasonMeta = series.seasons?.find((s) => s.number === sNum)
    const seasonEpisodes = validEpisodes.filter((e) => e.seasonNumber === sNum)
    const firstEp = seasonEpisodes[0]
    const parsedDate = firstEp?.aired ? this.parseYmdDate(firstEp.aired) : { year: seasonMeta?.year ? parseInt(seasonMeta.year, 10) || undefined : undefined, }
    const seasonPoster = seasonMeta?.image ? (sanitizeImageUrl(normalizeTvdbImageUrl(seasonMeta.image)) ?? undefined) : undefined
    ```
  - **2.2.** `[Sequence]` Database `first` on `TvSeason` and stores it as `localSeason`
  - **2.3.** `[If]` `localSeason`
    - **2.3.1.** `[Warning]` Logs warning — await prisma.orm.public.TvSeason.where({ id: localSeason.id }).update({ tvdbSeasonId: seasonMeta?.id || undefined, titlePrimary: seasonMeta?.name || `Season ${sNum}`, posterImage: seasonPoster || undefined, airDateYear: parsedDate.year || undefined, airDateMonth: parsedDate.month || undefined, airDateDay: parsedDate.day || undefined, ...).catch((err) => console.warn("Background operation failed:", err))
  - **2.4.** `[Else]` Otherwise
    - **2.4.1.** `[Sequence]` Assign `localSeason`
      ```typescript
      localSeason = await prisma.orm.public.TvSeason.create({ tvId, seasonNumber: sNum, tvdbSeasonId: seasonMeta?.id || null, titlePrimary: seasonMeta?.name || `Season ${sNum}`, posterImage: seasonPoster || null, airDateYear: parsedDate.year || null, ...
      ```
  - **2.5.** `[If]` `localSeason`
    - **2.5.1.** `[Sequence]` Calls `seasonMap.set`
- **3.** `[Sequence]` Calls `this.syncTvEpisodes`

#### `syncTvTaxonomiesAndCompanies(tvId, series, genreRecords, tagRecords, tvCastAll)`: `Promise<void>` (L1571)

- **1.** `[If]` `genreRecords.length > 0`
  - **1.1.** `[Try]` Try block
    - **1.1.1.** `[Sequence]` Database `deleteAll` on `TvGenre`
  - **1.2.** `[Catch]` Catch (`err`)
  - **1.3.** `[Loop]` Iterate `const g` over `genreRecords`
    - **1.3.1.** `[Warning]` Logs warning — await prisma.orm.public.TvGenre.create({ tvId, genreId: g.id }).catch((err) => console.warn("Background operation failed:", err))
- **2.** `[If]` `tagRecords.length > 0`
  - **2.1.** `[Try]` Try block
    - **2.1.1.** `[Sequence]` Database `deleteAll` on `TvTag`
  - **2.2.** `[Catch]` Catch (`err`)
  - **2.3.** `[Loop]` Iterate `const t` over `tagRecords`
    - **2.3.1.** `[Warning]` Logs warning — await prisma.orm.public.TvTag.create({ tvId, tagId: t.id }).catch((err) => console.warn("Background operation failed:", err))
- **3.** `[If]` `series.companies && Array.isArray(series.companies)`
  - **3.1.** `[Loop]` Iterate `const co` over `series.companies`
    - **3.1.1.** `[If]` `!co.name?.trim()`
    - **3.1.2.** `[Try]` Try block
      - **3.1.2.1.** `[Sequence]` Calls `this.upsertStudio` and stores result as `studio`
      - **3.1.2.2.** `[Sequence]` Calls `this.linkMediaStudio`
    - **3.1.3.** `[Catch]` Catch (`err`)
      - **3.1.3.1.** `[Warning]` Logs warning — 'Failed to link TV studio:', err
- **4.** `[Sequence]` Calls `this.syncTvdbCharactersAndStaff`

#### `persistTvRecord(p)` (L1615)

- **1.** `[Sequence]` Database `update` on `Tv`

#### `buildTvPayloadMeta(series, episodes, tvCharacters, seriesImages, bannerImage, imdbId, tmdbId)` (L1674)

- **1.** `[Sequence]` Define `sources`
  ```typescript
  const sources: Record<string, unknown> = { thetvdb: { id: series.id, slug: series.slug, url: series.slug ? `https://thetvdb.com/series/${series.slug}` : `https://thetvdb.com/dereferrer/series/${series.id}`, }, }
  ```
- **2.** `[If]` `imdbId`
  - **2.1.** `[Sequence]` Assign `sources.imdb`
    ```typescript
    sources.imdb = { id: imdbId, url: `https://www.imdb.com/title/${imdbId}`, }
    ```
- **3.** `[If]` `tmdbId`
  - **3.1.** `[Sequence]` Assign `sources.tmdb`
    ```typescript
    sources.tmdb = { id: tmdbId, url: `https://www.themoviedb.org/tv/${tmdbId}`, }
    ```
- **4.** `[Sequence]` Define `broadcastDays`, `validEpisodes`, `seasonNumbers`, `tvCover`, `tvCastAll`
  ```typescript
  const broadcastDays = series.airsDays ? Object.entries(series.airsDays) .filter(([, active]) => Boolean(active)) .map(([day]) => day.charAt(0).toUpperCase() + day.slice(1)) : []
  const validEpisodes = episodes.filter((e) => e.seasonNumber > 0)
  const seasonNumbers = new Set<number>([...(series.seasons || []).filter((s) => s.number > 0).map((s) => s.number), ...validEpisodes.map((ep) => ep.seasonNumber)])
  const tvCover = series.image ? sanitizeImageUrl(normalizeTvdbImageUrl(series.image)) || undefined : undefined
  const tvCastAll = [...(tvCharacters || []), ...(series.characters || [])]
  ```
- **5.** `[Sequence]` Calls `buildCategorizedImages` and stores result as `tvAllImages`
- **6.** `[Return]` 
  ```json
  {
    "sources": "<sources>",
    "broadcastDays": "<broadcastDays>",
    "validEpisodes": "<validEpisodes>",
    "validEpisodesCount": "<validEpisodes.length>",
    "seasonNumbers": "<seasonNumbers>",
    "seasonCount": "<seasonNumbers.size>",
    "tvCover": "<tvCover>",
    "tvCastAll": "<tvCastAll>",
    "tvAllImages": "<tvAllImages>"
  }
  ```

#### `buildTvSyncMeta(series, episodes, tvCharacters)` (L1735)

- **1.** `[Sequence]` Define `now`
  ```typescript
  const now = new Date()
  ```
- **2.** `[Sequence]` Calls `Math.floor` and stores result as `nowUnix`
- **3.** `[Sequence]` Calls `this.parseYmdDate` and stores result as `firstAired`
- **4.** `[Sequence]` Calls `this.parseYmdDate` and stores result as `lastAired`
- **5.** `[Sequence]` Calls `this.parseTvdbRemoteIds` and stores result as `{ imdbId, tmdbId }`
- **6.** `[Sequence]` Calls `this.parseTvdbAgeRating` and stores result as `{ ageRating, ageRatingGuide }`
- **7.** `[Sequence]` Calls `this.extractTvdbArtworks` and stores result as `{ allImages: seriesImages, bannerImage }`
- **8.** `[Sequence]` Calls `this.buildTvPayloadMeta` and stores result as `{ sources, broadcastDays, validEpisodes, seasonNumbers, tvCover, tvCastAll, tvAllImages }`
- **9.** `[Return]` 
  ```json
  {
    "now": "<now>",
    "nowUnix": "<nowUnix>",
    "firstAired": "<firstAired>",
    "lastAired": "<lastAired>",
    "imdbId": "<imdbId>",
    "tmdbId": "<tmdbId>",
    "ageRating": "<ageRating>",
    "ageRatingGuide": "<ageRatingGuide>",
    "bannerImage": "<bannerImage>",
    "sources": "<sources>",
    "broadcastDays": "<broadcastDays>",
    "validEpisodes": "<validEpisodes>",
    "validEpisodesCount": "<validEpisodes.length>",
    "seasonNumbers": "<seasonNumbers>",
    "seasonCount": "<seasonNumbers.size>",
    "tvCover": "<tvCover>",
    "tvCastAll": "<tvCastAll>",
    "tvAllImages": "<tvAllImages>"
  }
  ```

#### `syncTv(tvId, externalId)`: `Promise<boolean>` (L1768)

- **1.** `[Try]` Try block
  - **1.1.** `[Sequence]` Define `tvdbId`
    ```typescript
    let tvdbId: number | null = externalId ? Number(externalId) : null
    ```
  - **1.2.** `[If]` `!tvdbId`
    - **1.2.1.** `[Sequence]` Database `first` on `Tv` and stores it as `record`
    - **1.2.2.** `[Sequence]` Assign `tvdbId`
      ```typescript
      tvdbId = record?.tvDBId ?? null
      ```
  - **1.3.** `[If]` `!tvdbId`
    - **1.3.1.** `[Warning]` Logs warning — `${"⚠️ [Missing ID]"}: Cannot sync TV #${tvId}: missing TVDB ID`
    - **1.3.2.** `[Return]`  — `false`
  - **1.4.** `[Sequence]` Calls `console.info`
  - **1.5.** `[Sequence]` Calls `tvdbProvider.fetchTvSeries` and stores result as `series`
  - **1.6.** `[If]` `!series`
    - **1.6.1.** `[Warning]` Logs warning — `${"⚠️ [TVDB Empty]"}: No series data returned for TVDB #${tvdbId}`
    - **1.6.2.** `[Return]`  — `false`
  - **1.7.** `[Sequence]` Calls `this.buildTvdbTitlesAndSynonyms` and stores result as `{ titlePrimary, titleSecondary, titleNative, description, synonyms }`
  - **1.8.** `[Sequence]` Calls `this.upsertGenres` and stores result as `genreRecords`
  - **1.9.** `[Sequence]` Calls `this.upsertTags` and stores result as `tagRecords`
  - **1.10.** `[Sequence]` Calls `console.info`
  - **1.11.** `[Sequence]` Calls `Promise.all` and stores result as `[episodes, tvCharacters]`
  - **1.12.** `[Sequence]` Calls `this.buildTvSyncMeta` and stores result as `meta`
  - **1.13.** `[Sequence]` Calls `console.info`
  - **1.14.** `[Sequence]` Calls `this.persistTvRecord`
  - **1.15.** `[Sequence]` Calls `this.syncTvTaxonomiesAndCompanies`
  - **1.16.** `[Sequence]` Calls `this.syncTvSeasonsAndEpisodes`
  - **1.17.** `[Sequence]` Calls `console.info`
  - **1.18.** `[Return]`  — `true`
- **2.** `[Catch]` Catch (`err`)
  - **2.1.** `[Sequence]` Calls `console.error`
  - **2.2.** `[Return]`  — `false`

#### `syncMovieTaxonomiesAndCompanies(movieId, movie, genreRecords, tagRecords)`: `Promise<void>` (L1818)

- **1.** `[If]` `genreRecords.length > 0`
  - **1.1.** `[Try]` Try block
    - **1.1.1.** `[Sequence]` Database `deleteAll` on `MovieGenre`
  - **1.2.** `[Catch]` Catch (`err`)
  - **1.3.** `[Loop]` Iterate `const g` over `genreRecords`
    - **1.3.1.** `[Warning]` Logs warning — await prisma.orm.public.MovieGenre.create({ movieId, genreId: g.id, }).catch((err) => console.warn("Background operation failed:", err))
- **2.** `[If]` `tagRecords.length > 0`
  - **2.1.** `[Try]` Try block
    - **2.1.1.** `[Sequence]` Database `deleteAll` on `MovieTag`
  - **2.2.** `[Catch]` Catch (`err`)
  - **2.3.** `[Loop]` Iterate `const t` over `tagRecords`
    - **2.3.1.** `[Warning]` Logs warning — await prisma.orm.public.MovieTag.create({ movieId, tagId: t.id }).catch((err) => console.warn("Background operation failed:", err))
- **3.** `[If]` `movie.companies && Array.isArray(movie.companies)`
  - **3.1.** `[Loop]` Iterate `const co` over `movie.companies`
    - **3.1.1.** `[If]` `!co.name?.trim()`
    - **3.1.2.** `[Try]` Try block
      - **3.1.2.1.** `[Sequence]` Calls `this.upsertStudio` and stores result as `studio`
      - **3.1.2.2.** `[Sequence]` Calls `this.linkMediaStudio`
    - **3.1.3.** `[Catch]` Catch (`err`)
      - **3.1.3.1.** `[Warning]` Logs warning — 'Failed to link movie studio:', err
- **4.** `[Sequence]` Calls `this.syncTvdbCharactersAndStaff`

#### `parseBigIntAmount(val)`: `bigint | undefined` (L1862)
Fully synchronizes a Movie entity from TheTVDB.

- **1.** `[If]` `!val`
  - **1.1.** `[Return]`  — `undefined`
- **2.** `[Sequence]` Calls `BigInt` and stores result as `num`
- **3.** `[Return]`  — `num > BigInt(0) ? num : undefined`

#### `persistMovieRecord(p)` (L1868)

- **1.** `[Sequence]` Database `update` on `Movie`

#### `buildMoviePayloadMeta(movie, movieImages, bannerImage, imdbId, tmdbId)` (L1919)

- **1.** `[Sequence]` Define `sources`
  ```typescript
  const sources: Record<string, unknown> = { thetvdb: { id: movie.id, slug: movie.slug, url: movie.slug ? `https://thetvdb.com/movies/${movie.slug}` : `https://thetvdb.com/dereferrer/movie/${movie.id}`, }, }
  ```
- **2.** `[If]` `imdbId`
  - **2.1.** `[Sequence]` Assign `sources.imdb`
    ```typescript
    sources.imdb = { id: imdbId, url: `https://www.imdb.com/title/${imdbId}`, }
    ```
- **3.** `[If]` `tmdbId`
  - **3.1.** `[Sequence]` Assign `sources.tmdb`
    ```typescript
    sources.tmdb = { id: tmdbId, url: `https://www.themoviedb.org/movie/${tmdbId}`, }
    ```
- **4.** `[Sequence]` Define `movieCover`, `movieCastAll`
  ```typescript
  const movieCover = movie.image ? sanitizeImageUrl(normalizeTvdbImageUrl(movie.image)) || undefined : undefined
  const movieCastAll = movie.characters || []
  ```
- **5.** `[Sequence]` Calls `buildCategorizedImages` and stores result as `movieAllImages`
- **6.** `[Return]` 
  ```json
  {
    "sources": "<sources>",
    "movieCover": "<movieCover>",
    "movieAllImages": "<movieAllImages>"
  }
  ```

#### `buildMovieSyncMeta(movie)` (L1951)

- **1.** `[Sequence]` Define `now`
  ```typescript
  const now = new Date()
  ```
- **2.** `[Sequence]` Calls `Math.floor` and stores result as `nowUnix`
- **3.** `[Sequence]` Calls `this.parseTvdbRemoteIds` and stores result as `{ imdbId, tmdbId }`
- **4.** `[Sequence]` Define `rawReleaseDate`
  ```typescript
  const rawReleaseDate = movie.first_release_date || movie.first_release?.date || movie.releases && movie.releases.length > 0 ? movie.releases[0]?.date : undefined
  ```
- **5.** `[Sequence]` Calls `this.parseYmdDate` and stores result as `releaseDate`
- **6.** `[Sequence]` Calls `this.parseTvdbAgeRating` and stores result as `{ ageRating, ageRatingGuide }`
- **7.** `[Sequence]` Calls `this.extractTvdbArtworks` and stores result as `{ allImages: movieImages, bannerImage }`
- **8.** `[Sequence]` Calls `this.buildMoviePayloadMeta` and stores result as `{ sources, movieCover, movieAllImages }`
- **9.** `[Return]` 
  ```json
  {
    "now": "<now>",
    "nowUnix": "<nowUnix>",
    "imdbId": "<imdbId>",
    "tmdbId": "<tmdbId>",
    "releaseDate": "<releaseDate>",
    "ageRating": "<ageRating>",
    "ageRatingGuide": "<ageRatingGuide>",
    "bannerImage": "<bannerImage>",
    "sources": "<sources>",
    "movieCover": "<movieCover>",
    "movieAllImages": "<movieAllImages>",
    "budget": "<this.parseBigIntAmount(movie.budget)>",
    "revenue": "<this.parseBigIntAmount(movie.boxOffice)>"
  }
  ```

#### `syncMovie(movieId, externalId)`: `Promise<boolean>` (L1980)

- **1.** `[Try]` Try block
  - **1.1.** `[Sequence]` Define `tvdbId`
    ```typescript
    let tvdbId: number | null = externalId ? Number(externalId) : null
    ```
  - **1.2.** `[If]` `!tvdbId`
    - **1.2.1.** `[Sequence]` Database `first` on `Movie` and stores it as `record`
    - **1.2.2.** `[Sequence]` Assign `tvdbId`
      ```typescript
      tvdbId = record?.tvDBId ?? null
      ```
  - **1.3.** `[If]` `!tvdbId`
    - **1.3.1.** `[Warning]` Logs warning — `${"⚠️ [Missing ID]"}: Cannot sync Movie #${movieId}: missing TVDB ID`
    - **1.3.2.** `[Return]`  — `false`
  - **1.4.** `[Sequence]` Calls `console.info`
  - **1.5.** `[Sequence]` Calls `tvdbProvider.fetchMovie` and stores result as `movie`
  - **1.6.** `[If]` `!movie`
    - **1.6.1.** `[Warning]` Logs warning — `${"⚠️ [TVDB Empty]"}: No movie data returned for TVDB #${tvdbId}`
    - **1.6.2.** `[Return]`  — `false`
  - **1.7.** `[Sequence]` Calls `this.buildTvdbTitlesAndSynonyms` and stores result as `{ titlePrimary, titleSecondary, titleNative, description, synonyms }`
  - **1.8.** `[Sequence]` Calls `this.upsertGenres` and stores result as `genreRecords`
  - **1.9.** `[Sequence]` Calls `this.upsertTags` and stores result as `tagRecords`
  - **1.10.** `[Sequence]` Calls `console.info`
  - **1.11.** `[Sequence]` Calls `this.buildMovieSyncMeta` and stores result as `meta`
  - **1.12.** `[Sequence]` Calls `console.info`
  - **1.13.** `[Sequence]` Calls `this.persistMovieRecord`
  - **1.14.** `[Sequence]` Calls `this.syncMovieTaxonomiesAndCompanies`
  - **1.15.** `[Sequence]` Calls `console.info`
  - **1.16.** `[Return]`  — `true`
- **2.** `[Catch]` Catch (`err`)
  - **2.1.** `[Sequence]` Calls `console.error`
  - **2.2.** `[Return]`  — `false`

#### `buildIgdbSourcesAndImages(game)` (L2030)
Fully synchronizes a Game entity from IGDB.

- **1.** `[Sequence]` Define `gameImages`
  ```typescript
  const gameImages: string[] = []
  ```
- **2.** `[Loop]` Iterate `const sc` over `game.screenshots ?? []`
  - **2.1.** `[If]` `sc.image_id`
- **3.** `[Loop]` Iterate `const art` over `game.artworks ?? []`
  - **3.1.** `[If]` `art.image_id`
- **4.** `[Sequence]` Define `sources`
  ```typescript
  const sources: Record<string, unknown> = { igdb: { id: game.id, url: game.slug ? `https://www.igdb.com/games/${game.slug}` : `https://www.igdb.com/games/${game.id}`, }, }
  ```
- **5.** `[Loop]` Iterate `const ws` over `game.websites ?? []`
  - **5.1.** `[If]` `!ws.url`
  - **5.2.** `[Sequence]` Calls `resolveIgdbWebsiteInfo` and stores result as `info`
  - **5.3.** `[Sequence]` Define `sourceKey`
    ```typescript
    let sourceKey = info.key
    ```
  - **5.4.** `[If]` `sources[sourceKey]`
    - **5.4.1.** `[Sequence]` Define `idx`
      ```typescript
      let idx = 2
      ```
    - **5.4.2.** `[Loop]` While `sources[`${sourceKey}_${idx}`]`
    - **5.4.3.** `[Sequence]` Assign `sourceKey`
      ```typescript
      sourceKey = `${sourceKey}_${idx}`
      ```
  - **5.5.** `[Sequence]` Assign `sources[sourceKey]`
    ```typescript
    sources[sourceKey] = { url: ws.url, site: info.site }
    ```
- **6.** `[Sequence]` Define `gameCover`
  ```typescript
  const gameCover = game.cover?.image_id ? `${API_URLS.igdbImages}/t_cover_big/${game.cover.image_id}.jpg` : undefined
  ```
- **7.** `[Return]` 
  ```json
  {
    "sources": "<sources>",
    "gameCover": "<gameCover>",
    "bannerImage": "<gameImages[0] || undefined>",
    "gameAllImages": "<buildCategorizedImages({ posters: [gameCover], igdb: gameImages, })>"
  }
  ```

#### `syncGameTaxonomiesAndCompanies(gameId, game, genreRecords, tagRecords)`: `Promise<void>` (L2071)

- **1.** `[If]` `genreRecords.length > 0`
  - **1.1.** `[Try]` Try block
    - **1.1.1.** `[Sequence]` Database `deleteAll` on `GameGenre`
  - **1.2.** `[Catch]` Catch (`err`)
  - **1.3.** `[Loop]` Iterate `const g` over `genreRecords`
    - **1.3.1.** `[Warning]` Logs warning — await prisma.orm.public.GameGenre.create({ gameId, genreId: g.id, }).catch((err) => console.warn("Background operation failed:", err))
- **2.** `[If]` `tagRecords.length > 0`
  - **2.1.** `[Try]` Try block
    - **2.1.1.** `[Sequence]` Database `deleteAll` on `GameTag`
  - **2.2.** `[Catch]` Catch (`err`)
  - **2.3.** `[Loop]` Iterate `const t` over `tagRecords`
    - **2.3.1.** `[Warning]` Logs warning — await prisma.orm.public.GameTag.create({ gameId, tagId: t.id }).catch((err) => console.warn("Background operation failed:", err))
- **3.** `[Loop]` Iterate `const ic` over `game.involved_companies ?? []`
  - **3.1.** `[If]` `!ic.company?.name?.trim()`
  - **3.2.** `[Try]` Try block
    - **3.2.1.** `[Sequence]` Calls `this.upsertStudio` and stores result as `studio`
    - **3.2.2.** `[Sequence]` Calls `this.linkMediaStudio`
  - **3.3.** `[Catch]` Catch (`err`)
    - **3.3.1.** `[Warning]` Logs warning — 'Failed to link game studio:', err

#### `persistGameRecord(gameId, game, gameCover, bannerImage, gameAllImages, releaseDateObj, platforms, synonyms, sources, now, nowUnix)` (L2106)

- **1.** `[Sequence]` Database `update` on `Game`

#### `syncGame(gameId, externalId)`: `Promise<boolean>` (L2139)

- **1.** `[Try]` Try block
  - **1.1.** `[Sequence]` Define `igdbId`
    ```typescript
    let igdbId: number | null = externalId ? Number(externalId) : null
    ```
  - **1.2.** `[If]` `!igdbId`
    - **1.2.1.** `[Sequence]` Database `first` on `Game` and stores it as `record`
    - **1.2.2.** `[Sequence]` Assign `igdbId`
      ```typescript
      igdbId = record?.igdbId ?? null
      ```
  - **1.3.** `[If]` `!igdbId`
    - **1.3.1.** `[Warning]` Logs warning — `${"⚠️ [Missing ID]"}: Cannot sync Game #${gameId}: missing IGDB ID`
    - **1.3.2.** `[Return]`  — `false`
  - **1.4.** `[Sequence]` Calls `console.info`
  - **1.5.** `[Sequence]` Calls `igdbProvider.fetchGame` and stores result as `game`
  - **1.6.** `[If]` `!game`
    - **1.6.1.** `[Warning]` Logs warning — `${"⚠️ [IGDB Empty]"}: No game data returned for IGDB #${igdbId}`
    - **1.6.2.** `[Return]`  — `false`
  - **1.7.** `[Sequence]` Define `displayTitle`
    ```typescript
    const displayTitle = game.name || 'Unknown Game'
    ```
  - **1.8.** `[Sequence]` Calls `this.upsertGenres` and stores result as `genreRecords`
  - **1.9.** `[Sequence]` Define `rawTags`
    ```typescript
    const rawTags: Array<{ name: string; category?: string }> = [ ...(game.themes ?? []).filter((th) => th.name).map((th) => ({ name: th.name!, category: "Theme" })), ...(game.game_modes ?? []).filter((gm) => gm.name).map((gm) => ({ name: gm.name!, category: "Game Mode" })), ]
    ```
  - **1.10.** `[Sequence]` Calls `this.upsertTags` and stores result as `tagRecords`
  - **1.11.** `[Sequence]` Define `platforms`
    ```typescript
    const platforms = game.platforms?.map((p) => p.name).filter(Boolean) || []
    ```
  - **1.12.** `[Sequence]` Calls `console.info`
  - **1.13.** `[Sequence]` Define `now`
    ```typescript
    const now = new Date()
    ```
  - **1.14.** `[Sequence]` Calls `Math.floor` and stores result as `nowUnix`
  - **1.15.** `[Sequence]` Define `releaseDateObj`
    ```typescript
    const releaseDateObj = game.first_release_date ? new Date(game.first_release_date * TIME.MS_PER_SECOND) : null
    ```
  - **1.16.** `[Sequence]` Calls `this.buildIgdbSourcesAndImages` and stores result as `{ sources, gameCover, bannerImage, gameAllImages }`
  - **1.17.** `[Sequence]` Define `synonyms`
    ```typescript
    const synonyms = game.alternative_names || [].map((a) => a.name).filter(Boolean)
    ```
  - **1.18.** `[Sequence]` Calls `console.info`
  - **1.19.** `[Sequence]` Calls `this.persistGameRecord`
  - **1.20.** `[Sequence]` Calls `this.syncGameTaxonomiesAndCompanies`
  - **1.21.** `[Sequence]` Calls `console.info`
  - **1.22.** `[Return]`  — `true`
- **2.** `[Catch]` Catch (`err`)
  - **2.1.** `[Sequence]` Calls `console.error`
  - **2.2.** `[Return]`  — `false`

#### `buildGoogleBookDetails(volumeId, info)` (L2186)

- **1.** `[Sequence]` Calls `this.parseYmdDate` and stores result as `releaseDate`
- **2.** `[Sequence]` Define `cleanDescription`, `imageLinks`, `coverImage`
  ```typescript
  const cleanDescription = info.description ? info.description.replace(/<[^>]*>/g, "").trim() : undefined
  const imageLinks = info.imageLinks
  const coverImage = sanitizeImageUrl(imageLinks?.extraLarge || imageLinks?.large || imageLinks?.medium || imageLinks?.thumbnail || imageLinks?.smallThumbnail) || undefined
  ```
- **3.** `[Sequence]` Calls `buildCategorizedImages` and stores result as `bookImages`
- **4.** `[Sequence]` Define `sources`
  ```typescript
  const sources: Record<string, unknown> = { googleBooks: { id: volumeId, url: `https://books.google.com/books?id=${volumeId}`, }, }
  ```
- **5.** `[Loop]` Iterate `const idObj` over `info.industryIdentifiers ?? []`
  - **5.1.** `[If]` `idObj?.identifier`
    - **5.1.1.** `[Sequence]` Assign `sources[idObj.type || 'identifier']`
      ```typescript
      sources[idObj.type || "identifier"] = idObj.identifier
      ```
- **6.** `[Return]` 
  ```json
  {
    "releaseDate": "<releaseDate>",
    "cleanDescription": "<cleanDescription>",
    "coverImage": "<coverImage>",
    "bookImages": "<bookImages>",
    "sources": "<sources>"
  }
  ```

#### `persistBookRecord(bookId, info, cleanDescription, coverImage, bookImages, releaseDate, sources, now, nowUnix)` (L2224)
Fully synchronizes a Book entity from Google Books.

- **1.** `[Sequence]` Database `update` on `Book`

#### `syncBook(bookId, externalId)`: `Promise<boolean>` (L2255)

- **1.** `[Try]` Try block
  - **1.1.** `[Sequence]` Define `volumeId`
    ```typescript
    let volumeId: string | null = externalId ? String(externalId) : null
    ```
  - **1.2.** `[If]` `!volumeId`
    - **1.2.1.** `[Sequence]` Database `first` on `Book` and stores it as `record`
    - **1.2.2.** `[Sequence]` Assign `volumeId`
      ```typescript
      volumeId = record?.googleBookId ?? null
      ```
  - **1.3.** `[If]` `!volumeId`
    - **1.3.1.** `[Warning]` Logs warning — `${"⚠️ [Missing ID]"}: Cannot sync Book #${bookId}: missing Google Books ID`
    - **1.3.2.** `[Return]`  — `false`
  - **1.4.** `[Sequence]` Calls `console.info`
  - **1.5.** `[Sequence]` Calls `googleBooksProvider.fetchBook` and stores result as `book`
  - **1.6.** `[If]` `!book`
    - **1.6.1.** `[Warning]` Logs warning — `${"⚠️ [Google Books Empty]"}: No book data returned for Google Books ID "${volumeId}"`
    - **1.6.2.** `[Return]`  — `false`
  - **1.7.** `[Sequence]` Define `info`, `displayTitle`, `genreNames`
    ```typescript
    const info = (book.volumeInfo || {}) as Parameters<typeof MediaEntitySyncer.buildGoogleBookDetails>[1]
    const displayTitle = info.title || 'Unknown Book'
    const genreNames = info.categories?.filter(Boolean)
    ```
  - **1.8.** `[Sequence]` Calls `this.upsertGenres` and stores result as `genreRecords`
  - **1.9.** `[Sequence]` Calls `this.upsertTags` and stores result as `tagRecords`
  - **1.10.** `[Sequence]` Calls `console.info`
  - **1.11.** `[Sequence]` Define `now`
    ```typescript
    const now = new Date()
    ```
  - **1.12.** `[Sequence]` Calls `Math.floor` and stores result as `nowUnix`
  - **1.13.** `[Sequence]` Calls `this.buildGoogleBookDetails` and stores result as `{ releaseDate, cleanDescription, coverImage, bookImages, sources }`
  - **1.14.** `[Sequence]` Calls `console.info`
  - **1.15.** `[Sequence]` Calls `this.persistBookRecord`
  - **1.16.** `[If]` `genreRecords.length > 0`
    - **1.16.1.** `[Try]` Try block
      - **1.16.1.1.** `[Sequence]` Database `deleteAll` on `BookGenre`
    - **1.16.2.** `[Catch]` Catch (`err`)
    - **1.16.3.** `[Loop]` Iterate `const g` over `genreRecords`
      - **1.16.3.1.** `[Warning]` Logs warning — await prisma.orm.public.BookGenre.create({ bookId, genreId: g.id, }).catch((err) => console.warn("Background operation failed:", err))
  - **1.17.** `[If]` `tagRecords.length > 0`
    - **1.17.1.** `[Try]` Try block
      - **1.17.1.1.** `[Sequence]` Database `deleteAll` on `BookTag`
    - **1.17.2.** `[Catch]` Catch (`err`)
    - **1.17.3.** `[Loop]` Iterate `const t` over `tagRecords`
      - **1.17.3.1.** `[Warning]` Logs warning — await prisma.orm.public.BookTag.create({ bookId, tagId: t.id }).catch((err) => console.warn("Background operation failed:", err))
  - **1.18.** `[Sequence]` Calls `console.info`
  - **1.19.** `[Return]`  — `true`
- **2.** `[Catch]` Catch (`err`)
  - **2.1.** `[Sequence]` Calls `console.error`
  - **2.2.** `[Return]`  — `false`

#### `syncDeezerTrack(musicId, track, now, nowUnix)`: `Promise<boolean>` (L2320)

- **1.** `[Sequence]` Calls `console.info`
- **2.** `[Sequence]` Define `albumExtra`, `artistExtra`, `trackCover`
  ```typescript
  const albumExtra = track.album as { cover_xl?: string } | undefined
  const artistExtra = track.artist as { picture_xl?: string; picture_big?: string } | undefined
  const trackCover = sanitizeImageUrl(albumExtra?.cover_xl || track.album?.cover_big || track.album?.cover_medium || track.album?.cover) || undefined
  ```
- **3.** `[Sequence]` Calls `buildCategorizedImages` and stores result as `trackImages`
- **4.** `[Sequence]` Calls `console.info`
- **5.** `[Sequence]` Database `update` on `Music`
- **6.** `[Sequence]` Calls `console.info`
- **7.** `[Return]`  — `true`

#### `syncDeezerAlbum(musicId, album, now, nowUnix)`: `Promise<boolean>` (L2344)

- **1.** `[Sequence]` Calls `console.info`
- **2.** `[Sequence]` Define `albumExtra`, `artistExtra`, `albumCover`
  ```typescript
  const albumExtra = album as { cover_xl?: string } | undefined
  const artistExtra = album.artist as | { picture_xl?: string picture_big?: string picture_medium?: string } | undefined
  const albumCover = sanitizeImageUrl(albumExtra?.cover_xl || album.cover_big || album.cover_medium || album.cover) || undefined
  ```
- **3.** `[Sequence]` Calls `buildCategorizedImages` and stores result as `albumImages`
- **4.** `[Sequence]` Calls `console.info`
- **5.** `[Sequence]` Database `update` on `Music`
- **6.** `[Sequence]` Calls `console.info`
- **7.** `[Return]`  — `true`

#### `syncMusic(musicId, externalId)`: `Promise<boolean>` (L2376)
Fully synchronizes a Music entity from Deezer.

- **1.** `[Try]` Try block
  - **1.1.** `[Sequence]` Define `deezerId`
    ```typescript
    let deezerId: string | null = externalId ? String(externalId) : null
    ```
  - **1.2.** `[If]` `!deezerId`
    - **1.2.1.** `[Sequence]` Database `first` on `Music` and stores it as `record`
    - **1.2.2.** `[Sequence]` Assign `deezerId`
      ```typescript
      deezerId = record?.deezerId ?? null
      ```
  - **1.3.** `[If]` `!deezerId`
    - **1.3.1.** `[Warning]` Logs warning — `${"⚠️ [Missing ID]"}: Cannot sync Music #${musicId}: missing Deezer ID`
    - **1.3.2.** `[Return]`  — `false`
  - **1.4.** `[Sequence]` Calls `console.info`
  - **1.5.** `[Sequence]` Define `now`
    ```typescript
    const now = new Date()
    ```
  - **1.6.** `[Sequence]` Calls `Math.floor` and stores result as `nowUnix`
  - **1.7.** `[Sequence]` Calls `deezerProvider.getTrack` and stores result as `track`
  - **1.8.** `[If]` `track`
    - **1.8.1.** `[Return]`  — `await this.syncDeezerTrack(musicId, track, now, ...)`
  - **1.9.** `[Sequence]` Calls `deezerProvider.getAlbum` and stores result as `album`
  - **1.10.** `[If]` `album`
    - **1.10.1.** `[Return]`  — `await this.syncDeezerAlbum(musicId, album, now, ...)`
  - **1.11.** `[Warning]` Logs warning — `${"⚠️ [Deezer Empty]"}: No track or album data returned for Deezer ID "${deezerId}"`
  - **1.12.** `[Return]`  — `false`
- **2.** `[Catch]` Catch (`err`)
  - **2.1.** `[Sequence]` Calls `console.error`
  - **2.2.** `[Return]`  — `false`

#### `syncEntity(mediaType, mediaId, externalId)`: `Promise<EntitySyncResult>` (L2408)
Routes entity sync based on media type and returns EntitySyncResult.

- **1.** `[Sequence]` Define `norm`
  ```typescript
  const norm = mediaType.toUpperCase()
  ```
- **2.** `[Switch]` Branch on `norm`
  - **2.1.** `[Case]` Case `'ANIME'`
    - **2.1.1.** `[Return]`  — `await this.syncAnime(mediaId, externalId)`
  - **2.2.** `[Case]` Case `'MANGA'`
    - **2.2.1.** `[Return]`  — `await this.syncManga(mediaId, externalId)`
  - **2.3.** `[Case]` Case `'TV'`
  - **2.4.** `[Case]` Case `'MOVIE'`
  - **2.5.** `[Case]` Case `'GAME'`
  - **2.6.** `[Case]` Case `'BOOK'`
  - **2.7.** `[Case]` Case `'MUSIC'`
  - **2.8.** `[Case]` Default
    - **2.8.1.** `[Warning]` Logs warning — `${"⚠️ [Unknown Type]"}: Unsupported media type for sync: ${mediaType}`
    - **2.8.2.** `[Return]` 
      ```json
      {
        "synced": false,
        "discoveredRelations": []
      }
      ```

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/borealis/constants.ts](../constants.md) ([[apps/borealis/constants]]) — `IGDB_STATUS`, `TVDB_TYPE`, `BOREALIS_SYNC`, `TIME`, `BOREALIS_MATH`
- [constants.ts](../../../constants.md) ([[constants]]) — `API_URLS`
- [apps/borealis/providers/index.ts](../providers/index.md) ([[apps/borealis/providers/index]]) — `anilistProvider`, `tvdbProvider`, `normalizeTvdbImageUrl`, `igdbProvider`, `googleBooksProvider`, `deezerProvider`, `animeMappingProvider`
- [apps/borealis/providers/index.ts](../providers/index.md) ([[apps/borealis/providers/index]]) — `AniListAnimePayload`, `AniListMangaPayload`, `AniListHeight`, `TvdbCharacter`
- [apps/borealis/_shared/base-syncer.ts](../_shared/base-syncer.md) ([[apps/borealis/_shared/base-syncer]]) — `BaseMediaSyncer`
- [apps/borealis/_shared/character-description.helper.ts](../_shared/character-description.helper.md) ([[apps/borealis/_shared/character-description.helper]]) — `resolveCharacterDescriptionLinks`
- [apps/borealis/sync/media-preview.syncer.ts](./media-preview.syncer.md) ([[apps/borealis/sync/media-preview.syncer]]) — `MediaPreviewSyncer`, `mapAnimeFormat`, `mapMangaFormat`, `mapMovieStatus`, `mapTvStatus`
- [apps/borealis/sync/media-preview.syncer.ts](./media-preview.syncer.md) ([[apps/borealis/sync/media-preview.syncer]]) — `PreviewResult`
- [apps/borealis/sync/media.queue.ts](./media.queue.md) ([[apps/borealis/sync/media.queue]]) — `MediaQueueManager`
- [apps/borealis/sync/media.queue.ts](./media.queue.md) ([[apps/borealis/sync/media.queue]]) — `MediaType`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`, `normalizeMediaStatus`
- `@NamelessLiberty/db` — `RelationType`

### Called By / Imported By
- [apps/borealis/anime/anime.serv.ts](../anime/anime.serv.md) ([[apps/borealis/anime/anime.serv]]) — `MediaEntitySyncer`
- [apps/borealis/books/books.serv.ts](../books/books.serv.md) ([[apps/borealis/books/books.serv]]) — `MediaEntitySyncer`
- [apps/borealis/games/games.serv.ts](../games/games.serv.md) ([[apps/borealis/games/games.serv]]) — `MediaEntitySyncer`
- [apps/borealis/manga/manga.serv.ts](../manga/manga.serv.md) ([[apps/borealis/manga/manga.serv]]) — `MediaEntitySyncer`
- [apps/borealis/movies/movies.serv.ts](../movies/movies.serv.md) ([[apps/borealis/movies/movies.serv]]) — `MediaEntitySyncer`
- [apps/borealis/sync/media.wrk.ts](./media.wrk.md) ([[apps/borealis/sync/media.wrk]]) — `MediaEntitySyncer`
- [apps/borealis/tv/tv.serv.ts](../tv/tv.serv.md) ([[apps/borealis/tv/tv.serv]]) — `MediaEntitySyncer`
