# other.serv.ts

- **Source**: [`apps/borealis/other/other.serv.ts`](../../../../../../../apps/elysia/src/apps/borealis/other/other.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `BorealisOtherServ extends BaseBorealisMediaService`

## Exported Types, Methods & Algorithms

### `class BorealisOtherServ` extends `BaseBorealisMediaService` (L47)

#### `buildCatalogBaseQuery(query, f)` (L51)
Get public catalog of custom items with pagination and filters.

- **1.** `[Sequence]` Define `{ search, genres, tags, formats, statuses, years, season, isAdult, sortOrder }`
  ```typescript
  const { search, genres, tags, formats, statuses, years, season, isAdult, sortOrder } = f
  ```
- **2.** `[Sequence]` Database `query` on `Other` and stores it as `q`
- **3.** `[If]` `search`
  - **3.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => or(m.titlePrimary.ilike(`%${search}%`), m.titleSecondary.ilike(`%${search}%`), m.titleNative.ilike(`%${search}%`)))
    ```
- **4.** `[If]` `genres.length > 0`
  - **4.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.genres.some((g) => g.genre.some((ge) => ge.name.in(genres))))
    ```
- **5.** `[If]` `tags.length > 0`
  - **5.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.tags.some((t) => t.tag.some((te) => te.name.in(tags))))
    ```
- **6.** `[If]` `formats.length > 0`
  - **6.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.format.in(formats))
    ```
- **7.** `[If]` `statuses.length > 0`
  - **7.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.status.in(statuses as Parameters<typeof m.status.in>[0]))
    ```
- **8.** `[If]` `years.length > 0`
  - **8.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.startDateYear.in(years))
    ```
- **9.** `[If]` `season`
  - **9.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ seasonSeason: season as Parameters<typeof prisma.orm.public.Other.create>[0]["seasonSeason"], })
    ```
- **10.** `[If]` `isAdult === 'sfw' || isAdult === 'false'`
  - **10.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ isAdult: false })
    ```
- **11.** `[Else]` Otherwise
  - **11.1.** `[If]` `isAdult === 'nsfw' || isAdult === 'true'`
    - **11.1.1.** `[Sequence]` Assign `q`
      ```typescript
      q = q.where({ isAdult: true })
      ```
- **12.** `[If]` `query?.cursor`
  - **12.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => (sortOrder === "asc" ? m.id.gt(query.cursor!) : m.id.lt(query.cursor!)))
    ```
- **13.** `[Return]`  — `q`

#### `applyCatalogSort(q, sortBy, sortOrder)` (L102)

- **1.** `[If]` `sortBy === 'score'`
  - **1.1.** `[Return]`  — `q.orderBy([(x) => (sortOrder === "asc" ? x.averageScore.asc({ nulls: "last" }) : x.averageScore.desc({ nulls: "last" })), (x) => x.id.asc()])`
- **2.** `[If]` `sortBy === 'title'`
  - **2.1.** `[Return]`  — `q.orderBy([(x) => (sortOrder === "desc" ? x.titlePrimary.desc() : x.titlePrimary.asc()), (x) => x.id.asc()])`
- **3.** `[If]` `sortBy === 'releaseDate'`
  - **3.1.** `[Return]`  — `q.orderBy([(x) => (sortOrder === "asc" ? x.startDateYear.asc({ nulls: "last" }) : x.startDateYear.desc({ nulls: "last" })), (x) => x.id.asc()])`
- **4.** `[If]` `sortBy === 'favorites'`
  - **4.1.** `[Return]`  — `q.orderBy([(x) => (sortOrder === "asc" ? x.favorites.asc() : x.favorites.desc()), (x) => x.id.asc()])`
- **5.** `[If]` `sortBy === 'updatedAt'`
  - **5.1.** `[Return]`  — `q.orderBy([(x) => (sortOrder === "asc" ? x.updatedAt.asc() : x.updatedAt.desc()), (x) => x.id.asc()])`
- **6.** `[Return]`  — `q.orderBy([(x) => (sortOrder === "asc" ? x.popularity.asc() : x.popularity.desc()), (x) => x.id.asc()])`

#### `formatCatalogItem(m)` (L121)

- **1.** `[Return]` 
  ```json
  {
    "id": "<m.id>",
    "creatorId": "<m.creatorId>",
    "titlePrimary": "<m.titlePrimary>",
    "titleSecondary": "<m.titleSecondary ?? null>",
    "titleNative": "<m.titleNative ?? null>",
    "coverImage": "<m.coverImage ?? null>",
    "bannerImage": "<m.bannerImage ?? null>",
    "description": "<m.description ?? null>",
    "format": "<m.format ?? null>",
    "status": "<m.status ?? 'UNKNOWN'>",
    "isPublished": "<m.isPublished>",
    "isAdult": "<Boolean(m.isAdult)>",
    "startDateYear": "<m.startDateYear ?? null>",
    "startDateMonth": "<m.startDateMonth ?? null>",
    "startDateDay": "<m.startDateDay ?? null>",
    "seasonSeason": "<m.seasonSeason ?? null>",
    "seasonYear": "<m.seasonYear ?? null>",
    "progressFields": "<m.progressFields ?? []>",
    "incrementFieldKey": "<m.incrementFieldKey ?? null>",
    "averageScore": "<m.averageScore ?? null>",
    "popularity": "<m.popularity ?? 0>",
    "favorites": "<m.favorites ?? 0>",
    "genres": "<m.genres || [].filter((g) => Boolean(g.genre)).map((g) => g.genre!.name)>",
    "tags": "<m.tags || [].filter((t) => Boolean(t.tag)).map((t) => t.tag!.name)>"
  }
  ```

#### `getCatalog(query)` (L175)

- **1.** `[Sequence]` Calls `Math.max` and stores result as `page`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `limit`
- **3.** `[Sequence]` Define `skip`, `search`
  ```typescript
  const skip = query?.cursor ? 0 : (page - 1) * limit
  const search = query?.search?.trim()
  ```
- **4.** `[Sequence]` Calls `parseList` and stores result as `genres`
- **5.** `[Sequence]` Calls `parseList` and stores result as `tags`
- **6.** `[Sequence]` Calls `parseList` and stores result as `formats`
- **7.** `[Sequence]` Calls `parseList` and stores result as `statuses`
- **8.** `[Sequence]` Define `years`, `season`, `isAdult`, `sortBy`, `sortOrder`
  ```typescript
  const years = parseList(query?.years).map((y) => Number(y)).filter((y) => Number.isFinite(y))
  const season = query?.season?.trim()
  const isAdult = query?.isAdult?.trim().toLowerCase()
  const sortBy = query?.sortBy ?? 'popularity'
  const sortOrder = query?.sortOrder ?? sortBy === "title" ? "asc" : "desc"
  ```
- **9.** `[Sequence]` Calls `this.buildCatalogBaseQuery` and stores result as `q`
- **10.** `[Sequence]` Calls `this.applyCatalogSort` and stores result as `itemsQ`
- **11.** `[Sequence]` Calls `Promise.all` and stores result as `[total, items]`
- **12.** `[Sequence]` Define `totalPages`, `last`, `nextCursor`
  ```typescript
  const totalPages = Math.ceil(total / limit) || 1
  const last = items[items.length - 1]
  const nextCursor = items.length === limit && last ? last.id : null
  ```
- **13.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<items.map((m) => this.formatCatalogItem(m))>",
    "total": "<total>",
    "page": "<page>",
    "limit": "<limit>",
    "totalPages": "<totalPages>",
    "hasMore": "<query?.cursor ? items.length === limit : page < totalPages>",
    "nextCursor": "<nextCursor>"
  }
  ```

#### `getFilters()` (L234)
Get aggregated filters for published custom items.

- **1.** `[Return]`  — `cache.getOrSet('borealis:filters:other', async () => { const [formats, statuses, years, seasons, allGenres, allTags] = await Promise.all([ prisma.orm.public.Other.where({ isPublished: true }) .groupBy("format") .aggregate((a) => ({ count: a.count() })), prisma.orm.public.Other.where({ isPublished: true }) .groupBy("status") ..., CACHE_TTL.TEN_MINUTES_SECONDS)`

#### `getTaxonomy()` (L281)
Returns shared Genre & Tag lists for modal autocomplete.

- **1.** `[Sequence]` Database `all` on `Genre` and stores it as `[genres, tags]`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "genres": "<genres>",
    "tags": "<tags>"
  }
  ```

#### `getMyItems(userId)` (L300)
Get all custom items created by a user (including private).

- **1.** `[Sequence]` Database `all` on `Other` and stores it as `items`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<items>"
  }
  ```

#### `createItem(userId, body, isAdmin)` (L314)
Create a new custom item.

- **1.** `[If]` `!isAdmin`
  - **1.1.** `[Sequence]` Database `query` on `Other` and stores it as `existingCount`
  - **1.2.** `[If]` `existingCount >= BOREALIS_LIMITS.DEFAULT_LIST * BOREALIS_MATH.ONE_DECIMAL_FACTOR`
    - **1.2.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'You have reached the maximum limit of 500 custom items.'
- **2.** `[Sequence]` Calls `validateProgressFields`
- **3.** `[Sequence]` Calls `buildOtherScalarData` and stores result as `scalarData`
- **4.** `[Sequence]` Database `create` on `Other` and stores it as `createdId`
- **5.** `[Return]`  — `await this.getItem(createdId, userId, isAdmin)`

#### `fetchOtherItemById(otherId)` (L340)
Fetch a single custom item with full metadata & one-way sections.

- **1.** `[Return]`  — `await prisma.orm.public.Other.where({ id: otherId }).include('creator', (u) => u.select("id", "username", "customization")).include('genres', (g) => g.include("genre", (ge) => ge.select("id", "name", "slug"))).include('tags', (t) => t.include("tag", (te) => te.select("id", "name", "slug", "category", "description"))).include('studios', (s) => s.include("studio")).include('characters', (c) => c.include("character").include("actor", (a) => a.select("id", "namePrimary", "nameNative", "image"))).include('staff', (s) => s.include("person", (p) => p.select("id", "namePrimary", "nameNative", "image"))).include('seasons').include('episodes').include('tracks').first()`

#### `sortOtherSequences(item)` (L354)

- **1.** `[Sequence]` Calls `[...(item.seasons || [])].sort` and stores result as `seasons`
- **2.** `[Sequence]` Calls `[...(item.episodes || [])].sort` and stores result as `episodes`
- **3.** `[Sequence]` Calls `[...(item.tracks || [])].sort` and stores result as `tracks`
- **4.** `[Return]` 
  ```json
  {
    "seasons": "<seasons>",
    "episodes": "<episodes>",
    "tracks": "<tracks>"
  }
  ```

#### `formatOtherItemDetails(otherId, item)` (L383)

- **1.** `[Sequence]` Calls `resolveOtherRelations` and stores result as `relations`
- **2.** `[Sequence]` Define `creatorProfile`, `genres`, `tags`, `studios`, `characters`, `staff`
  ```typescript
  const creatorProfile = item.creator ? getProfileCustomization(item.creator.customization) : null
  const genres = item.genres || [].filter((g) => Boolean(g.genre)).map((g) => g.genre)
  const tags = item.tags || [].filter((t) => Boolean(t.tag)).map((t) => ({ ...t.tag, rank: t.rank ?? null, isSpoiler: Boolean(t.isSpoiler), }))
  const studios = item.studios || [].filter((s) => Boolean(s.studio)).map((s) => ({ id: s.id, studioId: s.studioId, isMain: Boolean(s.isMain), studio: s.studio, }))
  const characters = item.characters || [].filter((c) => Boolean(c.character)).map((c) => ({ id: c.characterId, role: c.role, order: c.order ?? null, characterData: c.character, voiceActor: c.actor ?? null, }))
  const staff = item.staff || [].filter((s) => Boolean(s.person)).map((s) => ({ id: s.id, personId: s.personId, role: s.role, customRole: s.customRole ?? null, person: s.person, }))
  ```
- **3.** `[Sequence]` Calls `this.sortOtherSequences` and stores result as `{ seasons, episodes, tracks }`
- **4.** `[Sequence]` Define `imgObj`, `galleryImages`, `hasImages`, `hasTrailers`
  ```typescript
  const imgObj = !Array.isArray(item.images) && item.images && typeof item.images === "object" ? (item.images as { gallery?: string[] backdrops?: string[] posters?: string[] }) : null
  const galleryImages = Array.isArray(item.images) ? item.images : (imgObj?.gallery ?? imgObj?.backdrops ?? imgObj?.posters ?? [])
  const hasImages = Array.isArray(galleryImages) && galleryImages.length > 0 || Boolean(item.coverImage) || Boolean(item.bannerImage)
  const hasTrailers = Array.isArray(item.trailers) && item.trailers.length > 0
  ```
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "media": {
      "...item": "...",
      "creator": "<item.creator ? { id: item.creator.id, username: item.creator.username, displayName: creatorProfile?.displayName || item.creator.username, avatarUrl: creatorProfile?.avatarUrl || null, } ...>",
      "genres": "<genres>",
      "tags": "<tags>",
      "studios": "<studios>",
      "characters": "<characters>",
      "staff": "<staff>",
      "relations": "<relations>",
      "seasons": "<seasons>",
      "episodes": "<episodes>",
      "tracks": "<tracks>",
      "hasCharacters": "<characters.length > 0>",
      "hasStaff": "<staff.length > 0>",
      "hasRelations": "<relations.length > 0>",
      "hasEpisodes": "<episodes.length > 0 || seasons.length > 0>",
      "hasTracks": "<tracks.length > 0>",
      "hasLyrics": "<Boolean(item.lyrics || item.syncedLyrics)>",
      "hasImages": "<hasImages>",
      "hasTrailers": "<hasTrailers>"
    }
  }
  ```

#### `getItem(otherId, currentUserId, isAdmin = false)` (L467)

- **1.** `[Sequence]` Calls `this.fetchOtherItemById` and stores result as `item`
- **2.** `[If]` `!item`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[If]` `!item.isPublished && item.creatorId !== currentUserId && !isAdmin`
  - **3.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'This custom item is private.'
- **4.** `[Return]`  — `await this.formatOtherItemDetails(otherId, item)`

#### `updateItem(userId, otherId, body, isAdmin = false)` (L484)
Update a custom item. Stores preUpdateSnapshot if published and notifies trackers.

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `existing`
- **2.** `[If]` `!existing`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[If]` `existing.creatorId !== userId && !isAdmin`
  - **3.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'You do not have permission to edit this custom item.'
- **4.** `[If]` `body.progressFields !== undefined || body.incrementFieldKey !== undefined`
  - **4.1.** `[Sequence]` Define `nextFields`, `nextInc`
    ```typescript
    const nextFields = (body.progressFields ?? existing.progressFields) as Array<{ key?: string label?: string unit?: string }>
    const nextInc = body.incrementFieldKey !== undefined ? body.incrementFieldKey : existing.incrementFieldKey
    ```
  - **4.2.** `[Sequence]` Calls `validateProgressFields`
- **5.** `[Sequence]` Calls `buildOtherScalarData` and stores result as `scalarData`
- **6.** `[If]` `existing.isPublished`
  - **6.1.** `[Sequence]` Assign `scalarData.preUpdateSnapshot`
    ```typescript
    scalarData.preUpdateSnapshot = { titlePrimary: existing.titlePrimary, titleSecondary: existing.titleSecondary, titleNative: existing.titleNative, description: existing.description, coverImage: existing.coverImage, bannerImage: existing.bannerImage, ...
    ```
- **7.** `[Sequence]` Calls `prisma.transaction`
- **8.** `[If]` `existing.isPublished`
  - **8.1.** `[Sequence]` Database `all` on `OtherList` and stores it as `trackers`
  - **8.2.** `[Sequence]` Define `notifyTargets`
    ```typescript
    const notifyTargets = trackers.map((t) => t.userId).filter((uid) => uid !== userId && uid !== existing.creatorId)
    ```
  - **8.3.** `[If]` `notifyTargets.length > 0`
    - **8.3.1.** `[Sequence]` Calls `Promise.allSettled`
- **9.** `[Return]`  — `await this.getItem(otherId, userId, isAdmin)`

#### `deleteItem(userId, otherId, isAdmin = false)` (L562)
Delete a custom item. Blocked if tracked, favorited, or custom-listed by other users.

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `existing`
- **2.** `[If]` `!existing`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[If]` `existing.creatorId !== userId && !isAdmin`
  - **3.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'You do not have permission to delete this custom item.'
- **4.** `[Sequence]` Database `all` on `OtherList` and stores it as `[otherUsersLists, otherUsersFavorites, otherUsersCustomLists]`
- **5.** `[If]` `otherUsersLists > 0 || otherUsersFavorites > 0 || otherUsersCustomLists > 0`
  - **5.1.** `[Error]` Throws `Conflict` (HTTP 409) — 'Cannot delete this item because other users are tracking, favoriting, or listing it.'
- **6.** `[Sequence]` Calls `prisma.transaction`
- **7.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Custom item deleted successfully."
  }
  ```

#### `buildForkPayload(userId, source, snap)` (L609)
Fork a custom item (from preUpdateSnapshot or current version) into the caller's private copy.

- **1.** `[Return]` 
  ```json
  {
    "creatorId": "<userId>",
    "titlePrimary": "<snap.titlePrimary ?? source.titlePrimary>",
    "titleSecondary": "<snap.titleSecondary ?? source.titleSecondary>",
    "titleNative": "<snap.titleNative ?? source.titleNative>",
    "synonyms": "<source.synonyms ?? []>",
    "tagline": "<source.tagline>",
    "description": "<snap.description ?? source.description>",
    "hashtag": "<source.hashtag>",
    "coverImage": "<snap.coverImage ?? source.coverImage>",
    "bannerImage": "<snap.bannerImage ?? source.bannerImage>",
    "format": "<snap.format ?? source.format>",
    "source": "<source.source>",
    "status": "<(snap.status ?? source.status ?? \"UNKNOWN\") as Parameters<typeof prisma.orm.public.Other.create>[0][\"status\"]>",
    "startDate": "<source.startDate>",
    "endDate": "<source.endDate>",
    "startDateYear": "<source.startDateYear>",
    "startDateMonth": "<source.startDateMonth>",
    "startDateDay": "<source.startDateDay>",
    "endDateYear": "<source.endDateYear>",
    "endDateMonth": "<source.endDateMonth>",
    "endDateDay": "<source.endDateDay>",
    "seasonSeason": "<source.seasonSeason>",
    "seasonYear": "<source.seasonYear>",
    "showType": "<source.showType>",
    "broadcastTime": "<source.broadcastTime>",
    "broadcastDays": "<source.broadcastDays ?? []>",
    "networks": "<source.networks ?? []>",
    "countryOfOrigin": "<source.countryOfOrigin>",
    "originalLanguage": "<source.originalLanguage>",
    "isAdult": "<Boolean(source.isAdult)>",
    "ageRating": "<source.ageRating>",
    "ageRatingGuide": "<source.ageRatingGuide>",
    "esrbRating": "<source.esrbRating>",
    "pegiRating": "<source.pegiRating>",
    "episodeCount": "<source.episodeCount>",
    "episodeDuration": "<source.episodeDuration>",
    "seasonCount": "<source.seasonCount>",
    "chapterCount": "<source.chapterCount>",
    "volumeCount": "<source.volumeCount>",
    "pageCount": "<source.pageCount>",
    "runtime": "<source.runtime>",
    "duration": "<source.duration>",
    "totalTracks": "<source.totalTracks>",
    "authors": "<source.authors ?? []>",
    "developers": "<source.developers ?? []>",
    "publishers": "<source.publishers ?? []>",
    "platforms": "<source.platforms ?? []>",
    "franchise": "<source.franchise>",
    "series": "<source.series>",
    "seriesPosition": "<source.seriesPosition>",
    "subjects": "<source.subjects ?? []>",
    "gameModes": "<source.gameModes ?? []>",
    "playerPerspectives": "<source.playerPerspectives ?? []>",
    "controllerSupport": "<source.controllerSupport>",
    "requirements": "<source.requirements>",
    "languages": "<source.languages ?? []>",
    "budget": "<source.budget>",
    "revenue": "<source.revenue>",
    "awards": "<source.awards ?? []>",
    "isbn10": "<source.isbn10>",
    "isbn13": "<source.isbn13>",
    "retailPrice": "<source.retailPrice>",
    "retailPriceCurrency": "<source.retailPriceCurrency>",
    "albumType": "<source.albumType>",
    "label": "<source.label>",
    "artist": "<source.artist>",
    "artists": "<source.artists ?? []>",
    "artistPersonId": "<source.artistPersonId>",
    "bpm": "<source.bpm>",
    "gain": "<source.gain>",
    "explicitLyrics": "<Boolean(source.explicitLyrics)>",
    "audioPreviewUrl": "<source.audioPreviewUrl>",
    "lyrics": "<source.lyrics>",
    "syncedLyrics": "<source.syncedLyrics>",
    "isrc": "<source.isrc>",
    "siteUrl": "<source.siteUrl>",
    "externalLinks": "<source.externalLinks>",
    "previewLink": "<source.previewLink>",
    "infoLink": "<source.infoLink>",
    "buyLink": "<source.buyLink>",
    "images": "<source.images>",
    "trailers": "<source.trailers>",
    "themeSongs": "<source.themeSongs>",
    "customFields": "<snap.customFields ?? source.customFields ?? []>",
    "progressFields": "<snap.progressFields ?? source.progressFields ?? []>",
    "incrementFieldKey": "<snap.incrementFieldKey ?? source.incrementFieldKey>",
    "isPublished": false
  }
  ```

#### `cloneOtherSeasonsAndEpisodes(tx, forkedId, source)` (L701)

- **1.** `[Sequence]` Define `seasonMap`
  ```typescript
  const seasonMap = new Map<number, number>()
  ```
- **2.** `[Loop]` Iterate `const sn` over `source.seasons || []`
  - **2.1.** `[Sequence]` Calls `tx.orm.public.OtherSeason.create` and stores result as `createdSeason`
  - **2.2.** `[Sequence]` Calls `seasonMap.set`
- **3.** `[Loop]` Iterate `const ep` over `source.episodes || []`
  - **3.1.** `[Sequence]` Calls `tx.orm.public.OtherEpisode.create`

#### `cloneOtherTaxonomies(tx, forkedId, source)` (L756)

- **1.** `[Loop]` Iterate `const g` over `source.genres || []`
  - **1.1.** `[Sequence]` Calls `tx.orm.public.OtherGenre.create`
- **2.** `[Loop]` Iterate `const t` over `source.tags || []`
  - **2.1.** `[Sequence]` Calls `tx.orm.public.OtherTag.create`

#### `cloneOtherTracks(tx, forkedId, tracks)` (L827)

- **1.** `[Loop]` Iterate `const tr` over `tracks`
  - **1.1.** `[Sequence]` Calls `tx.orm.public.OtherTrack.create`

#### `cloneOtherChildren(tx, forkedId, source)` (L856)

- **1.** `[Sequence]` Calls `this.cloneOtherTaxonomies`
- **2.** `[Loop]` Iterate `const c` over `source.characters || []`
  - **2.1.** `[Sequence]` Calls `tx.orm.public.OtherCharacter.create`
- **3.** `[Loop]` Iterate `const s` over `source.staff || []`
  - **3.1.** `[Sequence]` Calls `tx.orm.public.OtherStaff.create`
- **4.** `[Loop]` Iterate `const st` over `source.studios || []`
  - **4.1.** `[Sequence]` Calls `tx.orm.public.OtherStudio.create`
- **5.** `[Loop]` Iterate `const rel` over `source.relations || []`
  - **5.1.** `[Sequence]` Calls `tx.orm.public.OtherRelation.create`
- **6.** `[Sequence]` Calls `this.cloneOtherSeasonsAndEpisodes`
- **7.** `[Sequence]` Calls `this.cloneOtherTracks`

#### `forkItem(userId, otherId, isAdmin = false)` (L948)

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `source`
- **2.** `[If]` `!source`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[If]` `!source.isPublished && source.creatorId !== userId && !isAdmin`
  - **3.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'You cannot fork a private item.'
- **4.** `[Sequence]` Define `snap`
  ```typescript
  const snap = (source.preUpdateSnapshot || {}) as Record<string, unknown>
  ```
- **5.** `[Sequence]` Calls `prisma.transaction` and stores result as `forkedId`
- **6.** `[Sequence]` Database `first` on `OtherList` and stores it as `existingListEntry`
- **7.** `[If]` `existingListEntry`
  - **7.1.** `[Sequence]` Database `delete` on `OtherList`
  - **7.2.** `[Sequence]` Database `create` on `OtherList`
- **8.** `[Return]`  — `await this.getItem(forkedId, userId, isAdmin)`

#### `uploadAsset(userId, file, type)` (L1006)
Upload a cover, banner, or gallery WebP asset to S3.

- **1.** `[Sequence]` Calls `Buffer.from` and stores result as `buffer`
- **2.** `[If]` `buffer.byteLength > BOREALIS_MATH.ONE_DECIMAL_FACTOR * BYTE_SIZE.MB`
  - **2.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'File must be smaller than 10MB'
- **3.** `[Sequence]` Define `ext`, `key`
  ```typescript
  const ext = file.type === "image/webp" ? "webp" : file.name.split(".").pop() || "webp"
  const key = `borealis/other/${userId}/${type}-${Date.now()}-${crypto.randomUUID().slice(0, BOREALIS_LIMITS.ISO_YEAR_LENGTH * 2)}.${ext}`
  ```
- **4.** `[Sequence]` Calls `uploadPublicAsset` and stores result as `{ publicUrl }`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "url": "<publicUrl>"
  }
  ```

#### `getSimilar(otherId, limit = BOREALIS_LIMITS.SIMILAR_DEFAULT)` (L1027)
Similar published Other items ranked by shared genres, tags, and format.

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `source`
- **2.** `[If]` `!source`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[Sequence]` Define `sourceGenreIds`, `sourceTagIds`
  ```typescript
  const sourceGenreIds = new Set<number>((source.genres || []).map((g) => g.genreId).filter(Boolean))
  const sourceTagIds = new Set<number>((source.tags || []).map((t) => t.tagId).filter(Boolean))
  ```
- **4.** `[Sequence]` Database `all` on `Other` and stores it as `candidates`
- **5.** `[Sequence]` Define `scored`
  ```typescript
  const scored = candidates.map((c) => { let overlap = 0 for (const g of c.genres || []) { if (sourceGenreIds.has(g.genreId)) overlap += BOREALIS_TIME.MONTHS_PER_QUARTER } for (const t of c.tags || []) { if (sourceTagIds.has(t.tagId)) overlap += 2 ...).filter((x) => x.score > 0).sort((a, b) => { if (b.score !== a.score) return b.score - a.score return (b.item.popularity ?? 0) - (a.item.popularity ?? 0) }).slice(0, limit)
  ```
- **6.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<scored.map(({ item: m }) => ({ id: m.id, type: \"other\", format: m.format ?? null, coverImage: m.coverImage ?? null, bannerImage: m.bannerImage ?? null, description: m.description ?? null, ...)>"
  }
  ```

#### `getRelations(otherId)` (L1086)

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `exists`
- **2.** `[If]` `!exists`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[Sequence]` Calls `resolveOtherRelations` and stores result as `relations`
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "relations": "<relations>"
  }
  ```

#### `getCharacters(otherId)` (L1093)

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `item`
- **2.** `[If]` `!item`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[Sequence]` Define `characters`
  ```typescript
  const characters = item.characters || [].filter((c) => Boolean(c.character)).map((c) => ({ id: c.characterId, role: c.role, order: c.order ?? null, characterData: c.character, voiceActor: c.actor ?? null, }))
  ```
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "characters": "<characters>"
  }
  ```

#### `getStaff(otherId)` (L1111)

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `item`
- **2.** `[If]` `!item`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[Sequence]` Define `staff`
  ```typescript
  const staff = item.staff || [].filter((s) => Boolean(s.person)).map((s) => ({ id: s.id, personId: s.personId, role: s.role, customRole: s.customRole ?? null, person: s.person, }))
  ```
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "staff": "<staff>"
  }
  ```

#### `getEpisodes(otherId)` (L1129)

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `exists`
- **2.** `[If]` `!exists`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[Sequence]` Database `all` on `OtherEpisode` and stores it as `episodes`
- **4.** `[Sequence]` Calls `episodes.sort`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "episodes": "<episodes>"
  }
  ```

#### `getSeasons(otherId)` (L1144)

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `exists`
- **2.** `[If]` `!exists`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[Sequence]` Database `all` on `OtherSeason` and stores it as `seasons`
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "seasons": "<seasons>"
  }
  ```

#### `getImages(otherId)` (L1153)

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `item`
- **2.** `[If]` `!item`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "images": {
      "coverImage": "<item.coverImage ?? null>",
      "bannerImage": "<item.bannerImage ?? null>",
      "...typeof item.images === \"object\" && item.images && !Array.isArray(item.images) ? item.images : { gallery: Array.isArray(item.images) ? item.images : [] }": "..."
    }
  }
  ```

#### `getStats(otherId)` (L1166)

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `item`
- **2.** `[If]` `!item`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "stats": {
      "averageScore": "<item.averageScore ?? null>",
      "popularity": "<item.popularity ?? 0>",
      "favorites": "<item.favorites ?? 0>",
      "statusDistribution": "<item.statusDistribution ?? {}>",
      "scoreDistribution": "<item.scoreDistribution ?? {}>"
    }
  }
  ```

#### `getFriends(otherId, currentUserId, _query)` (L1181)

- **1.** `[If]` `!currentUserId`
  - **1.1.** `[Return]` 
    ```json
    {
      "success": true,
      "friends": []
    }
    ```
- **2.** `[Sequence]` Database `all` on `Friend` and stores it as `friendships`
- **3.** `[Sequence]` Define `friendIds`
  ```typescript
  const friendIds = friendships.map((f) => (f.userId === currentUserId ? f.friendId : f.userId))
  ```
- **4.** `[If]` `friendIds.length === 0`
  - **4.1.** `[Return]` 
    ```json
    {
      "success": true,
      "friends": []
    }
    ```
- **5.** `[Sequence]` Database `all` on `OtherList` and stores it as `entries`
- **6.** `[Return]` 
  ```json
  {
    "success": true,
    "friends": "<entries.map((e) => { const profile = getProfileCustomization(e.user?.customization) return { id: e.id, userId: e.userId, status: e.status, score: e.score ?? null, ...)>"
  }
  ```

#### `getPeople(otherId, query)` (L1216)

- **1.** `[Sequence]` Calls `Math.max` and stores result as `page`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `limit`
- **3.** `[Sequence]` Define `skip`
  ```typescript
  const skip = page - 1 * limit
  ```
- **4.** `[Sequence]` Database `query` on `OtherList` and stores it as `q`
- **5.** `[Sequence]` Calls `Promise.all` and stores result as `[total, entries]`
- **6.** `[Sequence]` Define `totalPages`
  ```typescript
  const totalPages = Math.ceil(total / limit) || 1
  ```
- **7.** `[Return]` 
  ```json
  {
    "success": true,
    "page": "<page>",
    "limit": "<limit>",
    "total": "<total>",
    "totalPages": "<totalPages>",
    "hasMore": "<page < totalPages>",
    "people": "<entries.map((e) => { const profile = getProfileCustomization(e.user?.customization) return { id: e.id, userId: e.userId, status: e.status, score: e.score ?? null, ...)>"
  }
  ```

#### `getRecommendations(otherId)` (L1263)
Community recommendations scoped strictly to sourceType = 'OTHER'.

- **1.** `[Sequence]` Database `all` on `MediaRecommendation` and stores it as `recs`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "recommendations": "<recs.map((r) => { const profile = getProfileCustomization(r.user?.customization) return { id: r.id, sourceType: r.sourceType, sourceId: r.sourceId, targetType: r.targetType, ...)>"
  }
  ```

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../../constants.md) ([[constants]]) — `BYTE_SIZE`
- [apps/borealis/constants.ts](../constants.md) ([[apps/borealis/constants]]) — `PAGINATION`, `BOREALIS_LIMITS`, `CACHE_TTL`, `BOREALIS_MATH`, `BOREALIS_TIME`
- [apps/borealis/_shared/base-media.serv.ts](../_shared/base-media.serv.md) ([[apps/borealis/_shared/base-media.serv]]) — `BaseBorealisMediaService`
- [core/errors/http-errors.ts](../../../core/errors/http-errors.md) ([[core/errors/http-errors]]) — `BadRequest`, `Forbidden`, `NotFound`, `Conflict`
- [core/utils/s3.ts](../../../core/utils/s3.md) ([[core/utils/s3]]) — `uploadPublicAsset`
- [apps/eleuthia/notifications/notifications.serv.ts](../../eleuthia/notifications/notifications.serv.md) ([[apps/eleuthia/notifications/notifications.serv]]) — `EleuthiaNotificationsServ`
- [core/utils/cache.ts](../../../core/utils/cache.md) ([[core/utils/cache]]) — `cache`
- [apps/borealis/other/other-relations.helper.ts](./other-relations.helper.md) ([[apps/borealis/other/other-relations.helper]]) — `buildOtherScalarData`, `resolveOtherRelations`, `syncOtherRelations`
- `apps/borealis/other/other.model.ts` — `CreateOtherBody`, `UpdateOtherBody`, `OtherCatalogQuery`, `OtherFriendsQuery`, `OtherPeopleQuery`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`, `and`, `or`, `not`, `countOf`, `toDate`
- `@NamelessLiberty/db` — `MediaType`
- `@NamelessLiberty/shared` — `getProfileCustomization`

### Called By / Imported By
- [apps/borealis/other/other.ctrl.ts](./other.ctrl.md) ([[apps/borealis/other/other.ctrl]]) — `BorealisOtherServ`
