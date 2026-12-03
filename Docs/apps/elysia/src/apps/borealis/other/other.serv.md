# other.serv.ts

- **Source**: [`apps/borealis/other/other.serv.ts`](../../../../../../../apps/elysia/src/apps/borealis/other/other.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `BorealisOtherServ extends BaseBorealisMediaService`

## Exported Types, Methods & Algorithms

### `class BorealisOtherServ` extends `BaseBorealisMediaService` (L62)

#### `getCatalog(query)` (L66)
Get public catalog of custom items with pagination and filters.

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
- **9.** `[Sequence]` Database `query` on `Other` and stores it as `q`
- **10.** `[If]` `search`
  - **10.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => or( m.titlePrimary.ilike(`%${search}%`), m.titleSecondary.ilike(`%${search}%`), m.titleNative.ilike(`%${search}%`) ) )
    ```
- **11.** `[If]` `genres.length > 0`
  - **11.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.genres.some((g) => g.genre.some((ge) => ge.name.in(genres))) )
    ```
- **12.** `[If]` `tags.length > 0`
  - **12.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.tags.some((t) => t.tag.some((te) => te.name.in(tags))) )
    ```
- **13.** `[If]` `formats.length > 0`
  - **13.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.format.in(formats))
    ```
- **14.** `[If]` `statuses.length > 0`
  - **14.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.status.in(statuses as any))
    ```
- **15.** `[If]` `years.length > 0`
  - **15.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => m.startDateYear.in(years))
    ```
- **16.** `[If]` `season`
  - **16.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ seasonSeason: season as any })
    ```
- **17.** `[If]` `isAdult === 'sfw' || isAdult === 'false'`
  - **17.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where({ isAdult: false })
    ```
- **18.** `[Else]` Otherwise
  - **18.1.** `[If]` `isAdult === 'nsfw' || isAdult === 'true'`
    - **18.1.1.** `[Sequence]` Assign `q`
      ```typescript
      q = q.where({ isAdult: true })
      ```
- **19.** `[If]` `query?.cursor`
  - **19.1.** `[Sequence]` Assign `q`
    ```typescript
    q = q.where((m) => sortOrder === "asc" ? m.id.gt(query.cursor!) : m.id.lt(query.cursor!) )
    ```
- **20.** `[Sequence]` Define `itemsQ`
  ```typescript
  let itemsQ = q
  ```
- **21.** `[If]` `sortBy === 'score'`
  - **21.1.** `[Sequence]` Assign `itemsQ`
    ```typescript
    itemsQ = itemsQ.orderBy([ (x) => sortOrder === "asc" ? x.averageScore.asc({ nulls: "last" }) : x.averageScore.desc({ nulls: "last" }), (x) => x.id.asc(), ])
    ```
- **22.** `[Else]` Otherwise
  - **22.1.** `[If]` `sortBy === 'title'`
    - **22.1.1.** `[Sequence]` Assign `itemsQ`
      ```typescript
      itemsQ = itemsQ.orderBy([ (x) => sortOrder === "desc" ? x.titlePrimary.desc() : x.titlePrimary.asc(), (x) => x.id.asc(), ])
      ```
  - **22.2.** `[Else]` Otherwise
    - **22.2.1.** `[If]` `sortBy === 'releaseDate'`
      - **22.2.1.1.** `[Sequence]` Assign `itemsQ`
        ```typescript
        itemsQ = itemsQ.orderBy([ (x) => sortOrder === "asc" ? x.startDateYear.asc({ nulls: "last" }) : x.startDateYear.desc({ nulls: "last" }), (x) => x.id.asc(), ])
        ```
    - **22.2.2.** `[Else]` Otherwise
      - **22.2.2.1.** `[If]` `sortBy === 'favorites'`
        - **22.2.2.1.1.** `[Sequence]` Assign `itemsQ`
          ```typescript
          itemsQ = itemsQ.orderBy([ (x) => (sortOrder === "asc" ? x.favorites.asc() : x.favorites.desc()), (x) => x.id.asc(), ])
          ```
      - **22.2.2.2.** `[Else]` Otherwise
        - **22.2.2.2.1.** `[If]` `sortBy === 'updatedAt'`
          - **22.2.2.2.1.1.** `[Sequence]` Assign `itemsQ`
            ```typescript
            itemsQ = itemsQ.orderBy([ (x) => (sortOrder === "asc" ? x.updatedAt.asc() : x.updatedAt.desc()), (x) => x.id.asc(), ])
            ```
        - **22.2.2.2.2.** `[Else]` Otherwise
          - **22.2.2.2.2.1.** `[Sequence]` Assign `itemsQ`
            ```typescript
            itemsQ = itemsQ.orderBy([ (x) => (sortOrder === "asc" ? x.popularity.asc() : x.popularity.desc()), (x) => x.id.asc(), ])
            ```
- **23.** `[Sequence]` Calls `Promise.all` and stores result as `[total, items]`
- **24.** `[Sequence]` Define `totalPages`, `last`, `nextCursor`
  ```typescript
  const totalPages = Math.ceil(total / limit) || 1
  const last = items[items.length - 1]
  const nextCursor = items.length === limit && last ? last.id : null
  ```
- **25.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<items.map((m: any) => ({ id: m.id, creatorId: m.creatorId, titlePrimary: m.titlePrimary, titleSecondary: m.titleSecondary ?? null, titleNative: m.titleNative ?? null, coverImage: m.coverImage ?? null, ...)>",
    "total": "<total>",
    "page": "<page>",
    "limit": "<limit>",
    "totalPages": "<totalPages>",
    "hasMore": "<query?.cursor ? items.length === limit : page < totalPages>",
    "nextCursor": "<nextCursor>"
  }
  ```

#### `getFilters()` (L229)
Get aggregated filters for published custom items.

- **1.** `[Return]`  — `cache.getOrSet('borealis:filters:other', async () => { const [formats, statuses, years, seasons, allGenres, allTags] = await Promise.all([ prisma.orm.public.Other.where({ isPublished: true }) .groupBy("format") .aggregate((a) => ({ count: a.count() })), prisma.orm.public.Other.where({ isPublished: true }) ..., 600)`

#### `getTaxonomy()` (L295)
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

#### `getMyItems(userId)` (L314)
Get all custom items created by a user (including private).

- **1.** `[Sequence]` Database `all` on `Other` and stores it as `items`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<items>"
  }
  ```

#### `createItem(userId, body, isAdmin)` (L328)
Create a new custom item.

- **1.** `[If]` `!isAdmin`
  - **1.1.** `[Sequence]` Database `query` on `Other` and stores it as `existingCount`
  - **1.2.** `[If]` `existingCount >= 500`
    - **1.2.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'You have reached the maximum limit of 500 custom items.'
- **2.** `[Sequence]` Calls `validateProgressFields`
- **3.** `[Sequence]` Calls `buildOtherScalarData` and stores result as `scalarData`
- **4.** `[Sequence]` Calls `prisma.transaction` and stores result as `createdId`
- **5.** `[Return]`  — `await this.getItem(createdId, userId, isAdmin)`

#### `getItem(otherId, currentUserId, isAdmin = false)` (L362)
Fetch a single custom item with full metadata & one-way sections.

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `item`
- **2.** `[If]` `!item`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[If]` `!item.isPublished && item.creatorId !== currentUserId && !isAdmin`
  - **3.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'This custom item is private.'
- **4.** `[Sequence]` Calls `resolveOtherRelations` and stores result as `relations`
- **5.** `[Sequence]` Define `creatorProfile`, `genres`, `tags`, `studios`, `characters`, `staff`
  ```typescript
  const creatorProfile = item.creator ? getProfileCustomization(item.creator.customization) : null
  const genres = item.genres || [].filter((g: any) => Boolean(g.genre)).map((g: any) => g.genre)
  const tags = item.tags || [].filter((t: any) => Boolean(t.tag)).map((t: any) => ({ ...t.tag, rank: t.rank ?? null, isSpoiler: Boolean(t.isSpoiler), }))
  const studios = item.studios || [].filter((s: any) => Boolean(s.studio)).map((s: any) => ({ id: s.id, studioId: s.studioId, isMain: Boolean(s.isMain), studio: s.studio, }))
  const characters = item.characters || [].filter((c: any) => Boolean(c.character)).map((c: any) => ({ id: c.characterId, role: c.role, order: c.order ?? null, characterData: c.character, voiceActor: c.actor ?? null, }))
  const staff = item.staff || [].filter((s: any) => Boolean(s.person)).map((s: any) => ({ id: s.id, personId: s.personId, role: s.role, customRole: s.customRole ?? null, person: s.person, }))
  ```
- **6.** `[Sequence]` Calls `[...(item.seasons || [])].sort` and stores result as `seasons`
- **7.** `[Sequence]` Calls `[...(item.episodes || [])].sort` and stores result as `episodes`
- **8.** `[Sequence]` Calls `[...(item.tracks || [])].sort` and stores result as `tracks`
- **9.** `[Sequence]` Define `galleryImages`, `hasImages`, `hasTrailers`
  ```typescript
  const galleryImages = Array.isArray(item.images) ? item.images : (item.images?.gallery ?? item.images?.backdrops ?? item.images?.posters ?? [])
  const hasImages = Array.isArray(galleryImages) && galleryImages.length > 0 || Boolean(item.coverImage) || Boolean(item.bannerImage)
  const hasTrailers = Array.isArray(item.trailers) && item.trailers.length > 0
  ```
- **10.** `[Return]` 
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

#### `updateItem(userId, otherId, body, isAdmin = false)` (L508)
Update a custom item. Stores preUpdateSnapshot if published and notifies trackers.

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `existing`
- **2.** `[If]` `!existing`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[If]` `existing.creatorId !== userId && !isAdmin`
  - **3.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'You do not have permission to edit this custom item.'
- **4.** `[If]` `body.progressFields !== undefined || body.incrementFieldKey !== undefined`
  - **4.1.** `[Sequence]` Define `nextFields`, `nextInc`
    ```typescript
    const nextFields = (body.progressFields ?? existing.progressFields) as any[]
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

#### `deleteItem(userId, otherId, isAdmin = false)` (L600)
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

#### `forkItem(userId, otherId, isAdmin = false)` (L672)
Fork a custom item (from preUpdateSnapshot or current version) into the caller's private copy.

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `source`
- **2.** `[If]` `!source`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[If]` `!source.isPublished && source.creatorId !== userId && !isAdmin`
  - **3.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'You cannot fork a private item.'
- **4.** `[Sequence]` Define `snap`
  ```typescript
  const snap: any = source.preUpdateSnapshot || {}
  ```
- **5.** `[Sequence]` Calls `prisma.transaction` and stores result as `forkedId`
- **6.** `[Sequence]` Database `first` on `OtherList` and stores it as `existingListEntry`
- **7.** `[If]` `existingListEntry`
  - **7.1.** `[Sequence]` Database `delete` on `OtherList`
  - **7.2.** `[Sequence]` Database `create` on `OtherList`
- **8.** `[Return]`  — `await this.getItem(forkedId, userId, isAdmin)`

#### `uploadAsset(userId, file, type)` (L909)
Upload a cover, banner, or gallery WebP asset to S3.

- **1.** `[Sequence]` Calls `Buffer.from` and stores result as `buffer`
- **2.** `[If]` `buffer.byteLength > 10 * 1024 * 1024`
  - **2.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'File must be smaller than 10MB'
- **3.** `[Sequence]` Define `ext`, `key`
  ```typescript
  const ext = file.type === "image/webp" ? "webp" : file.name.split(".").pop() || "webp"
  const key = `borealis/other/${userId}/${type}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  ```
- **4.** `[Sequence]` Calls `uploadPublicAsset` and stores result as `{ publicUrl }`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "url": "<publicUrl>"
  }
  ```

#### `getSimilar(otherId, limit = 24)` (L935)
Similar published Other items ranked by shared genres, tags, and format.

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `source`
- **2.** `[If]` `!source`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[Sequence]` Define `sourceGenreIds`, `sourceTagIds`
  ```typescript
  const sourceGenreIds = new Set<number>( (source.genres || []).map((g: any) => g.genreId).filter(Boolean) )
  const sourceTagIds = new Set<number>( (source.tags || []).map((t: any) => t.tagId).filter(Boolean) )
  ```
- **4.** `[Sequence]` Database `all` on `Other` and stores it as `candidates`
- **5.** `[Sequence]` Define `scored`
  ```typescript
  const scored = candidates.map((c) => { let overlap = 0 for (const g of c.genres || []) { if (sourceGenreIds.has(g.genreId)) overlap += 3 } for (const t of c.tags || []) { if (sourceTagIds.has(t.tagId)) overlap += 2 ...).filter((x) => x.score > 0).sort((a, b) => { if (b.score !== a.score) return b.score - a.score return (b.item.popularity ?? 0) - (a.item.popularity ?? 0) }).slice(0, limit)
  ```
- **6.** `[Return]` 
  ```json
  {
    "success": true,
    "items": "<scored.map(({ item: m }) => ({ id: m.id, type: \"other\", format: m.format ?? null, coverImage: m.coverImage ?? null, bannerImage: m.bannerImage ?? null, description: m.description ?? null, ...)>"
  }
  ```

#### `getRelations(otherId)` (L1006)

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

#### `getCharacters(otherId)` (L1015)

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `item`
- **2.** `[If]` `!item`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[Sequence]` Define `characters`
  ```typescript
  const characters = item as any.characters || [].filter((c: any) => Boolean(c.character)).map((c: any) => ({ id: c.characterId, role: c.role, order: c.order ?? null, characterData: c.character, voiceActor: c.actor ?? null, }))
  ```
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "characters": "<characters>"
  }
  ```

#### `getStaff(otherId)` (L1039)

- **1.** `[Sequence]` Database `first` on `Other` and stores it as `item`
- **2.** `[If]` `!item`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `Other item #${otherId} not found`
- **3.** `[Sequence]` Define `staff`
  ```typescript
  const staff = item as any.staff || [].filter((s: any) => Boolean(s.person)).map((s: any) => ({ id: s.id, personId: s.personId, role: s.role, customRole: s.customRole ?? null, person: s.person, }))
  ```
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "staff": "<staff>"
  }
  ```

#### `getEpisodes(otherId)` (L1061)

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

#### `getSeasons(otherId)` (L1078)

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

#### `getImages(otherId)` (L1089)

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

#### `getStats(otherId)` (L1108)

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

#### `getFriends(otherId, currentUserId, _query)` (L1132)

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
  const friendIds = friendships.map((f) => f.userId === currentUserId ? f.friendId : f.userId)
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
    "friends": "<entries.map((e: any) => { const profile = getProfileCustomization(e.user?.customization) return { id: e.id, userId: e.userId, status: e.status, score: e.score ?? null, ...)>"
  }
  ```

#### `getPeople(otherId, query)` (L1177)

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
    "people": "<entries.map((e: any) => { const profile = getProfileCustomization(e.user?.customization) return { id: e.id, userId: e.userId, status: e.status, score: e.score ?? null, ...)>"
  }
  ```

#### `getRecommendations(otherId)` (L1226)
Community recommendations scoped strictly to sourceType = 'OTHER'.

- **1.** `[Sequence]` Database `all` on `MediaRecommendation` and stores it as `recs`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "recommendations": "<recs.map((r: any) => { const profile = getProfileCustomization(r.user?.customization) return { id: r.id, sourceType: r.sourceType, sourceId: r.sourceId, targetType: r.targetType, ...)>"
  }
  ```

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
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
