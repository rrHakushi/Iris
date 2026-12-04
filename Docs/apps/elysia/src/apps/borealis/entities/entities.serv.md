# entities.serv.ts

- **Source**: [`apps/borealis/entities/entities.serv.ts`](../../../../../../../apps/elysia/src/apps/borealis/entities/entities.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `BorealisEntitiesServ extends BaseService`

## Exported Types, Methods & Algorithms

### `interface CharacterCatalogQuery` (L8)

### `interface PersonCatalogQuery` (L17)

### `interface StudioCatalogQuery` (L28)

### `class BorealisEntitiesServ` extends `BaseService` (L37)

#### `getCharacterCatalog(query)` (L42)

- **1.** `[Sequence]` Calls `Math.max` and stores result as `page`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `limit`
- **3.** `[Sequence]` Define `skip`, `search`, `gender`, `sortBy`, `sortOrder`
  ```typescript
  const skip = page - 1 * limit
  const search = query?.search?.trim()
  const gender = query?.gender?.trim()
  const sortBy = query?.sortBy ?? 'popularity'
  const sortOrder = query?.sortOrder ?? sortBy === "name" ? "asc" : "desc"
  ```
- **4.** `[Sequence]` Database `query` on `Character` and stores it as `q`
- **5.** `[If]` `search`
  - **5.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((c) => or(c.namePrimary.ilike(`%${search}%`), c.nameNative.ilike(`%${search}%`)))
    ```
- **6.** `[If]` `gender`
  - **6.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((c) => c.gender.ilike(gender))
    ```
- **7.** `[Sequence]` Define `itemsQ`
  ```typescript
  let itemsQ = q
  ```
- **8.** `[If]` `sortBy === 'name'`
  - **8.1.** `[Sequence]` Assign `itemsQ`
    ```typescript
    itemsQ = itemsQ.orderBy([(c) => (sortOrder === "desc" ? c.namePrimary.desc() : c.namePrimary.asc()), (c) => c.id.asc()])
    ```
- **9.** `[Else]` Otherwise
  - **9.1.** `[Sequence]` Assign `itemsQ`
    ```typescript
    itemsQ = itemsQ.orderBy([(c) => (sortOrder === "asc" ? c.favorites.asc() : c.favorites.desc()), (c) => c.id.asc()])
    ```
- **10.** `[Sequence]` Calls `Promise.all` and stores result as `[total, items]`
- **11.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<items.map((c) => ({ id: c.id, namePrimary: c.namePrimary, nameNative: c.nameNative, image: c.image, gender: c.gender, age: c.age, ...)>",
    "pagination": {
      "page": "<page>",
      "limit": "<limit>",
      "total": "<total>",
      "totalPages": "<Math.ceil(total / limit) || 1>",
      "hasMore": "<skip + items.length < total>"
    }
  }
  ```

#### `getCharacterFilters()` (L97)

- **1.** `[Return]`  — `cache.getOrSet('borealis:filters:characters', async () => { const [genders, total] = await Promise.all([ prisma.orm.public.Character.groupBy("gender").aggregate((a) => ({ count: a.count(), })), countOf(prisma.orm.public.Character), ]) ..., CACHE_TTL.TEN_MINUTES_SECONDS)`

#### `fetchCharacterScreenMedia(characterId)` (L121)

- **1.** `[Return]`  — `await prisma.orm.public.MediaCharacter.where((mc) => and(mc.characterId.eq(characterId), mc.mediaType.in(["ANIME", "MANGA", "MOVIE"]))).include('actor').include('anime', (a) => a .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "format", "status", "seasonYear", "startDateYear", "episodeCount", "averageScore", "popularity", "favorites") .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))).include('manga', (m) => m .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "format", "status", "startDateYear", "chapterCount", "volumeCount", "averageScore", "popularity", "favorites") .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))).include('movie', (m) => m .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "status", "releaseDateYear", "runtime", "averageScore", "popularity", "favorites") .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))).orderBy((m) => m.order.asc()).all()`

#### `fetchCharacterTvAndBookMedia(characterId)` (L143)

- **1.** `[Return]`  — `await prisma.orm.public.MediaCharacter.where((mc) => and(mc.characterId.eq(characterId), mc.mediaType.in(["TV", "BOOK"]))).include('actor').include('tv', (t) => t .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "showType", "status", "firstAiredYear", "episodeCount", "seasonCount", "averageScore", "popularity", "favorites") .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))).include('book', (b) => b .select("id", "titlePrimary", "titleSecondary", "coverImage", "bannerImage", "description", "format", "status", "releaseDateYear", "pageCount", "chapterCount", "volumeCount", "averageScore", "popularity", "favorites") .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))).orderBy((m) => m.order.asc()).all()`

#### `fetchCharacterMedia(characterId)` (L160)

- **1.** `[Sequence]` Calls `Promise.all` and stores result as `[screen, tvBook]`
- **2.** `[Return]`  — `[...screen, ...tvBook].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))`

#### `getCharacterById(id)` (L164)

- **1.** `[Sequence]` Database `all` on `Character` and stores it as `[character, mediaCharacters]`
- **2.** `[If]` `!character`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Character with ID ${id} not found`
- **3.** `[Sequence]` Define `fullCharacter`
  ```typescript
  const fullCharacter = { ...character, mediaCharacters }
  ```
- **4.** `[Sequence]` Calls `resolveSingleCharacterDescription` and stores result as `resolvedDescription`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "character": "<resolvedDescription !== fullCharacter.description ? { ...fullCharacter, description: resolvedDescription } : fullCharacter>"
  }
  ```

#### `buildPeopleCatalogQuery(query)` (L184)

- **1.** `[Sequence]` Define `search`, `occupation`, `language`, `gender`, `sortBy`, `sortOrder`
  ```typescript
  const search = query?.search?.trim()
  const occupation = query?.occupation?.trim()
  const language = query?.language?.trim()
  const gender = query?.gender?.trim()
  const sortBy = query?.sortBy ?? 'popularity'
  const sortOrder = query?.sortOrder ?? sortBy === "name" ? "asc" : "desc"
  ```
- **2.** `[Sequence]` Database `query` on `Person` and stores it as `q`
- **3.** `[If]` `search`
  - **3.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((p) => or(p.namePrimary.ilike(`%${search}%`), p.nameNative.ilike(`%${search}%`), p.givenName.ilike(`%${search}%`), p.familyName.ilike(`%${search}%`)))
    ```
- **4.** `[If]` `occupation`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((p) => p.primaryOccupations.ilike(`%${occupation}%`))
    ```
- **5.** `[If]` `language`
  - **5.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((p) => p.language.ilike(language))
    ```
- **6.** `[If]` `gender`
  - **6.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((p) => p.gender.ilike(gender))
    ```
- **7.** `[Sequence]` Define `itemsQ`
  ```typescript
  const itemsQ = sortBy === "name" ? q.orderBy([(p) => (sortOrder === "desc" ? p.namePrimary.desc() : p.namePrimary.asc()), (p) => p.id.asc()]) : q.orderBy([(p) => (sortOrder === "asc" ? p.favorites.asc() : p.favorites.desc()), (p) => p.id.asc()])
  ```
- **8.** `[Return]` 
  ```json
  {
    "q": "<q>",
    "itemsQ": "<itemsQ>"
  }
  ```

#### `getPeopleCatalog(query)` (L211)

- **1.** `[Sequence]` Calls `Math.max` and stores result as `page`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `limit`
- **3.** `[Sequence]` Define `skip`
  ```typescript
  const skip = page - 1 * limit
  ```
- **4.** `[Sequence]` Calls `this.buildPeopleCatalogQuery` and stores result as `{ q, itemsQ }`
- **5.** `[Sequence]` Calls `Promise.all` and stores result as `[total, items]`
- **6.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<items.map((p) => ({ id: p.id, namePrimary: p.namePrimary, nameNative: p.nameNative, image: p.image, primaryOccupations: [...p.primaryOccupations], language: p.language, ...)>",
    "pagination": {
      "page": "<page>",
      "limit": "<limit>",
      "total": "<total>",
      "totalPages": "<Math.ceil(total / limit) || 1>",
      "hasMore": "<skip + items.length < total>"
    }
  }
  ```

#### `getPeopleFilters()` (L255)

- **1.** `[Return]`  — `cache.getOrSet('borealis:filters:people', async () => { const [languages, genders, occupationRows, total] = await Promise.all([ prisma.orm.public.Person.groupBy("language").aggregate((a) => ({ count: a.count(), })), prisma.orm.public.Person.groupBy("gender").aggregate((a) => ({ count: a.count(), ..., CACHE_TTL.TEN_MINUTES_SECONDS)`

#### `fetchPersonVoicedAnimeMovie(actorId)` (L299)

- **1.** `[Return]`  — `await prisma.orm.public.MediaCharacter.where((v) => and(v.actorId.eq(actorId), v.mediaType.in(["ANIME", "MOVIE"]))).include('character').include('anime', (a) => a .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "format", "status", "seasonYear", "startDateYear", "episodeCount", "averageScore", "popularity", "favorites") .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))).include('movie', (m) => m .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "status", "releaseDateYear", "runtime", "averageScore", "popularity", "favorites") .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))).orderBy((v) => v.order.asc()).all()`

#### `fetchPersonVoicedTvBook(actorId)` (L316)

- **1.** `[Return]`  — `await prisma.orm.public.MediaCharacter.where((v) => and(v.actorId.eq(actorId), v.mediaType.in(["TV", "BOOK"]))).include('character').include('tv', (t) => t .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "showType", "status", "firstAiredYear", "episodeCount", "seasonCount", "averageScore", "popularity", "favorites") .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))).include('book', (b) => b .select("id", "titlePrimary", "titleSecondary", "coverImage", "bannerImage", "description", "format", "status", "releaseDateYear", "pageCount", "chapterCount", "volumeCount", "averageScore", "popularity", "favorites") .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))).orderBy((v) => v.order.asc()).all()`

#### `fetchPersonVoicedCharacters(actorId)` (L333)

- **1.** `[Sequence]` Calls `Promise.all` and stores result as `[am, tb]`
- **2.** `[Return]`  — `[...am, ...tb].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))`

#### `fetchPersonPrintAndAnimeStaff(personId)` (L337)

- **1.** `[Return]`  — `await prisma.orm.public.MediaStaff.where((ms) => and(ms.personId.eq(personId), ms.mediaType.in(["ANIME", "MANGA", "BOOK"]))).include('anime', (a) => a .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "format", "status", "seasonYear", "startDateYear", "episodeCount", "averageScore", "popularity", "favorites") .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))).include('manga', (m) => m .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "format", "status", "startDateYear", "chapterCount", "volumeCount", "averageScore", "popularity", "favorites") .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))).include('book', (b) => b .select("id", "titlePrimary", "titleSecondary", "coverImage", "bannerImage", "description", "format", "status", "releaseDateYear", "pageCount", "chapterCount", "volumeCount", "averageScore", "popularity", "favorites") .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))).all()`

#### `fetchPersonScreenAndMusicStaff(personId)` (L357)

- **1.** `[Return]`  — `await prisma.orm.public.MediaStaff.where((ms) => and(ms.personId.eq(personId), ms.mediaType.in(["MOVIE", "TV", "MUSIC"]))).include('movie', (m) => m .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "status", "releaseDateYear", "runtime", "averageScore", "popularity", "favorites") .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))).include('tv', (t) => t .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "showType", "status", "firstAiredYear", "episodeCount", "seasonCount", "averageScore", "popularity", "favorites") .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))).include('music', (mu) => mu .select( "id", "titlePrimary", "titleSecondary", "titleNative", ...).all()`

#### `fetchPersonMediaStaff(personId)` (L397)

- **1.** `[Sequence]` Calls `Promise.all` and stores result as `[pa, sm]`
- **2.** `[Return]`  — `[...pa, ...sm]`

#### `fetchPersonMusicTracks(artistId, namePrimary)` (L401)

- **1.** `[Sequence]` Database `all` on `Music` and stores it as `linked`
- **2.** `[If]` `linked.length > 0 || !namePrimary`
  - **2.1.** `[Return]`  — `linked`
- **3.** `[Return]`  — `await prisma.orm.public.Music.where((m) => m.artistName.ilike(namePrimary)).select('id', 'titlePrimary', 'titleSecondary', ...).include('album', (al) => al.select("id", "titlePrimary", "coverImage")).include('genres', (g) => g.include("genre", (ge) => ge.select("id", "name"))).orderBy((m) => m.popularity.desc()).limit(BOREALIS_LIMITS.DEFAULT_LIST).all()`

#### `getPersonById(id)` (L459)

- **1.** `[Sequence]` Database `all` on `Person` and stores it as `[person, voicedCharacters, mediaStaff]`
- **2.** `[If]` `!person`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Person with ID ${id} not found`
- **3.** `[Sequence]` Calls `this.fetchPersonMusicTracks` and stores result as `musicTracks`
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "person": {
      "...person": "...",
      "voicedCharacters": "<voicedCharacters>",
      "mediaStaff": "<mediaStaff>",
      "musicTracks": "<musicTracks>"
    }
  }
  ```

#### `getStudioCatalog(query)` (L483)

- **1.** `[Sequence]` Calls `Math.max` and stores result as `page`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `limit`
- **3.** `[Sequence]` Define `skip`, `search`, `isAnimationStudio`, `sortBy`, `sortOrder`
  ```typescript
  const skip = page - 1 * limit
  const search = query?.search?.trim()
  const isAnimationStudio = query?.isAnimationStudio
  const sortBy = query?.sortBy ?? 'popularity'
  const sortOrder = query?.sortOrder ?? sortBy === "name" ? "asc" : "desc"
  ```
- **4.** `[Sequence]` Database `query` on `Studio` and stores it as `q`
- **5.** `[If]` `search`
  - **5.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((s) => s.name.ilike(`%${search}%`))
    ```
- **6.** `[If]` `typeofisAnimationStudio === 'boolean'`
  - **6.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ isAnimationStudio })
    ```
- **7.** `[Sequence]` Define `itemsQ`
  ```typescript
  let itemsQ = q
  ```
- **8.** `[If]` `sortBy === 'name'`
  - **8.1.** `[Sequence]` Assign `itemsQ`
    ```typescript
    itemsQ = itemsQ.orderBy([(s) => (sortOrder === "desc" ? s.name.desc() : s.name.asc()), (s) => s.id.asc()])
    ```
- **9.** `[Else]` Otherwise
  - **9.1.** `[Sequence]` Assign `itemsQ`
    ```typescript
    itemsQ = itemsQ.orderBy([(s) => (sortOrder === "asc" ? s.favorites.asc() : s.favorites.desc()), (s) => s.id.asc()])
    ```
- **10.** `[Sequence]` Calls `Promise.all` and stores result as `[total, items]`
- **11.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<items.map((s) => ({ id: s.id, name: s.name, isAnimationStudio: s.isAnimationStudio, siteUrl: s.siteUrl, favorites: s.favorites, }))>",
    "pagination": {
      "page": "<page>",
      "limit": "<limit>",
      "total": "<total>",
      "totalPages": "<Math.ceil(total / limit) || 1>",
      "hasMore": "<skip + items.length < total>"
    }
  }
  ```

#### `getStudioFilters()` (L529)

- **1.** `[Sequence]` Database `all` on `Studio` and stores it as `[animationCount, total]`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `otherCount`
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "types": [
      {
        "value": "Animation Studio",
        "count": "<animationCount>"
      }
    ],
    "total": "<total>"
  }
  ```

#### `fetchStudioMediaRecords(studioId)` (L544)

- **1.** `[Return]`  — `await prisma.orm.public.MediaStudio.where({ studioId }).include('anime', (a) => a.select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "format", "seasonYear", "startDateYear", "averageScore", "popularity", "favorites", "status")).include('movie', (m) => m.select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "releaseDateYear", "averageScore", "popularity", "favorites", "status")).include('tv', (t) => t.select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "firstAiredYear", "averageScore", "popularity", "favorites", "status")).include('game', (g) => g.select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "backgroundImage", "releaseDateYear", "averageScore", "popularity", "favorites", "status")).include('book', (b) => b.select("id", "titlePrimary", "titleSecondary", "coverImage", "bannerImage", "releaseDateYear", "averageScore", "popularity", "favorites", "status")).orderBy((ms) => ms.id.desc()).limit(BOREALIS_LIMITS.DEFAULT_LIST).all()`

#### `formatStudioCreation(record)` (L556)

- **1.** `[If]` `record.anime`
  - **1.1.** `[Return]` 
    ```json
    {
      "id": "<record.id>",
      "mediaType": "anime",
      "mediaId": "<record.anime.id>",
      "titlePrimary": "<record.anime.titlePrimary>",
      "titleSecondary": "<record.anime.titleSecondary>",
      "titleNative": "<record.anime.titleNative>",
      "coverImage": "<record.anime.coverImage>",
      "bannerImage": "<record.anime.bannerImage>",
      "format": "<String(record.anime.format)>",
      "year": "<record.anime.seasonYear ?? record.anime.startDateYear>",
      "averageScore": "<record.anime.averageScore>",
      "popularity": "<record.anime.popularity>",
      "status": "<String(record.anime.status)>"
    }
    ```
- **2.** `[If]` `record.movie`
  - **2.1.** `[Return]` 
    ```json
    {
      "id": "<record.id>",
      "mediaType": "movie",
      "mediaId": "<record.movie.id>",
      "titlePrimary": "<record.movie.titlePrimary>",
      "titleSecondary": "<record.movie.titleSecondary>",
      "titleNative": "<record.movie.titleNative>",
      "coverImage": "<record.movie.coverImage>",
      "bannerImage": "<record.movie.bannerImage>",
      "format": "MOVIE",
      "year": "<record.movie.releaseDateYear>",
      "averageScore": "<record.movie.averageScore>",
      "popularity": "<record.movie.popularity>",
      "status": "<String(record.movie.status)>"
    }
    ```
- **3.** `[If]` `record.tv`
  - **3.1.** `[Return]` 
    ```json
    {
      "id": "<record.id>",
      "mediaType": "tv",
      "mediaId": "<record.tv.id>",
      "titlePrimary": "<record.tv.titlePrimary>",
      "titleSecondary": "<record.tv.titleSecondary>",
      "titleNative": "<record.tv.titleNative>",
      "coverImage": "<record.tv.coverImage>",
      "bannerImage": "<record.tv.bannerImage>",
      "format": "TV",
      "year": "<record.tv.firstAiredYear>",
      "averageScore": "<record.tv.averageScore>",
      "popularity": "<record.tv.popularity>",
      "status": "<String(record.tv.status)>"
    }
    ```
- **4.** `[If]` `record.game`
  - **4.1.** `[Return]` 
    ```json
    {
      "id": "<record.id>",
      "mediaType": "game",
      "mediaId": "<record.game.id>",
      "titlePrimary": "<record.game.titlePrimary>",
      "titleSecondary": "<record.game.titleSecondary>",
      "titleNative": "<record.game.titleNative>",
      "coverImage": "<record.game.coverImage>",
      "bannerImage": "<record.game.bannerImage || record.game.backgroundImage>",
      "format": "GAME",
      "year": "<record.game.releaseDateYear>",
      "averageScore": "<record.game.averageScore>",
      "popularity": "<record.game.popularity>",
      "status": "<String(record.game.status)>"
    }
    ```
- **5.** `[If]` `record.book`
  - **5.1.** `[Return]` 
    ```json
    {
      "id": "<record.id>",
      "mediaType": "book",
      "mediaId": "<record.book.id>",
      "titlePrimary": "<record.book.titlePrimary>",
      "titleSecondary": "<record.book.titleSecondary>",
      "titleNative": null,
      "coverImage": "<record.book.coverImage>",
      "bannerImage": "<record.book.bannerImage>",
      "format": "BOOK",
      "year": "<record.book.releaseDateYear>",
      "averageScore": "<record.book.averageScore>",
      "popularity": "<record.book.popularity>",
      "status": "<String(record.book.status)>"
    }
    ```
- **6.** `[Return]`  — `null`

#### `getStudioById(id)` (L645)

- **1.** `[Sequence]` Database `first` on `Studio` and stores it as `studio`
- **2.** `[If]` `!studio`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Studio with ID ${id} not found`
- **3.** `[Sequence]` Database `all` on `MediaStudio` and stores it as `[mediaStudioRecords, totalCreations]`
- **4.** `[Sequence]` Define `creations`
  ```typescript
  const creations = mediaStudioRecords.map((record) => this.formatStudioCreation(record)).filter(Boolean)
  ```
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "studio": {
      "...studio": "...",
      "creationsCount": "<totalCreations>",
      "creations": "<creations>"
    }
  }
  ```

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/borealis/constants.ts](../constants.md) ([[apps/borealis/constants]]) — `PAGINATION`, `BOREALIS_LIMITS`, `CACHE_TTL`
- [core/base/base.serv.ts](../../../core/base/base.serv.md) ([[core/base/base.serv]]) — `BaseService`
- [core/errors/http-errors.ts](../../../core/errors/http-errors.md) ([[core/errors/http-errors]]) — `NotFound`
- [apps/borealis/_shared/character-description.helper.ts](../_shared/character-description.helper.md) ([[apps/borealis/_shared/character-description.helper]]) — `resolveSingleCharacterDescription`
- [core/utils/cache.ts](../../../core/utils/cache.md) ([[core/utils/cache]]) — `cache`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`, `or`, `and`, `countOf`

### Called By / Imported By
- [apps/borealis/entities/entities.ctrl.ts](./entities.ctrl.md) ([[apps/borealis/entities/entities.ctrl]]) — `BorealisEntitiesServ`
