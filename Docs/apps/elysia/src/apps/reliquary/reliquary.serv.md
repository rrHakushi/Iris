# reliquary.serv.ts

- **Source**: [`apps/reliquary/reliquary.serv.ts`](../../../../../../apps/elysia/src/apps/reliquary/reliquary.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `ReliquaryServ extends BaseService`

## Exported Types, Methods & Algorithms

### `interface ReliquarySessionUser` (L11)

### `class ReliquaryServ` extends `BaseService` (L174)

#### `constructor()` (L177)

- _No executable statements_

#### `docChannel(docId)`: `string` (L181)

- **1.** `[Return]`  — ``reliquary-doc-${docId}``

#### `loadDocWithAccess(docId, user)` (L185)

- **1.** `[Sequence]` Database `first` on `ReliquaryDoc` and stores it as `doc`
- **2.** `[If]` `!doc`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'Reliquary document not found'
- **3.** `[Sequence]` Define `admin`
  ```typescript
  const admin = user ? this._instance.isAdmin(user.permissions) : false
  ```
- **4.** `[Sequence]` Database `first` on `ReliquaryCollaborator` and stores it as `collab`
- **5.** `[Sequence]` Define `canView`
  ```typescript
  const canView = doc.visibility === 'PUBLIC' || doc.visibility === 'UNLISTED' || Boolean(user) && doc.creatorId === user!.id || admin || Boolean(collab)
  ```
- **6.** `[If]` `!canView`
  - **6.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'You do not have permission to view this document'
- **7.** `[Sequence]` Calls `Boolean` and stores result as `canManage`
- **8.** `[Sequence]` Calls `Boolean` and stores result as `canEdit`
- **9.** `[Return]` 
  ```json
  {
    "doc": "<doc>",
    "collab": "<collab>",
    "admin": "<admin>",
    "canManage": "<canManage>",
    "canEdit": "<canEdit>"
  }
  ```

#### `formatDocSummary(doc, opts)` (L212)

- **1.** `[Sequence]` Define `userRole`
  ```typescript
  const userRole = opts.currentUserId && doc.creatorId === opts.currentUserId ? "CREATOR" : (opts.collabRoles.get(doc.id) ?? null)
  ```
- **2.** `[Return]` 
  ```json
  {
    "id": "<doc.id>",
    "title": "<doc.title>",
    "description": "<doc.description ?? null>",
    "icon": "<doc.icon ?? null>",
    "category": "<doc.category>",
    "tags": [
      "<...doc.tags>"
    ],
    "visibility": "<doc.visibility>",
    "creatorId": "<doc.creatorId>",
    "creator": "<formatUserPreview(doc.creator)>",
    "pageCount": "<doc.pageIds.length>",
    "isBookmarked": "<opts.bookmarkedIds.has(doc.id)>",
    "userRole": "<userRole>",
    "...opts.matchedPages ? { matchedPages: opts.matchedPages } : {}": "...",
    "createdAt": "<toDate(doc.createdAt).toISOString()>",
    "updatedAt": "<toDate(doc.updatedAt).toISOString()>"
  }
  ```

#### `loadUserDocMaps(userId)` (L255)

- **1.** `[If]` `!userId`
  - **1.1.** `[Return]` 
    ```json
    {
      "bookmarkedIds": "<new Set<string>()>",
      "collabRoles": "<new Map<string, CollaboratorRole>()>"
    }
    ```
- **2.** `[Sequence]` Database `all` on `ReliquaryBookmark` and stores it as `[bookmarks, collabs]`
- **3.** `[Return]` 
  ```json
  {
    "bookmarkedIds": "<new Set(bookmarks.map((b) => b.docId))>",
    "collabRoles": "<new Map(collabs.map((c) => [c.docId, c.role]))>"
  }
  ```

#### `recordRecentVisit(userId, docId, pageId)`: `Promise<void>` (L271)

- **1.** `[Sequence]` Database `first` on `ReliquaryRecentVisit` and stores it as `existing`
- **2.** `[If]` `existing`
  - **2.1.** `[Sequence]` Database `update` on `ReliquaryRecentVisit`
  - **2.2.** `[Return]`  — `void`
- **3.** `[Sequence]` Database `create` on `ReliquaryRecentVisit`

#### `formatPageDetail(page, access, currentUserId)` (L296)

- **1.** `[Return]` 
  ```json
  {
    "id": "<page.id>",
    "docId": "<page.docId>",
    "title": "<page.title>",
    "icon": "<page.icon ?? null>",
    "schema": "<page.schema>",
    "creatorId": "<page.creatorId>",
    "lastEditedBy": "<page.lastEditedBy ? formatUserPreview(page.lastEditedBy) : null>",
    "lock": "<buildLockStatus(page, currentUserId)>",
    "canEdit": "<access.canEdit>",
    "canManage": "<access.canManage>",
    "createdAt": "<toDate(page.createdAt).toISOString()>",
    "updatedAt": "<toDate(page.updatedAt).toISOString()>"
  }
  ```

#### `getHome(user)` (L342)
Home summary: recently visited docs/pages, bookmarks, and created/collaborated docs.

- **1.** `[Sequence]` Calls `this._instance.isAdmin` and stores result as `admin`
- **2.** `[Sequence]` Calls `this.loadUserDocMaps` and stores result as `{ bookmarkedIds, collabRoles }`
- **3.** `[Sequence]` Calls `Array.from` and stores result as `collabDocIds`
- **4.** `[Sequence]` Database `all` on `ReliquaryRecentVisit` and stores it as `[recentRaw, bookmarkRaw, myDocsRaw]`
- **5.** `[Sequence]` Define `canStillView`, `summaryOpts`, `recentVisits`, `bookmarks`, `myDocs`
  ```typescript
  const canStillView = (doc: { visibility: ReliquaryVisibility; creatorId: string; id: string }) => doc.visibility !== "PRIVATE" || admin || doc.creatorId === user.id || collabRoles.has(doc.id)
  const summaryOpts = { bookmarkedIds, collabRoles, currentUserId: user.id }
  const recentVisits = recentRaw.filter((v) => v.doc !== null && canStillView(v.doc)).slice(0, RELIQUARY_LIMITS.RECENT_VISITS_LIMIT).map((v) => ({ id: v.id, docId: v.docId, pageId: v.pageId ?? null, pageTitle: v.page?.title ?? null, visitedAt: toDate(v.visitedAt).toISOString(), doc: this.formatDocSummary(v.doc!, summaryOpts), ...)
  const bookmarks = bookmarkRaw.filter((b) => b.doc !== null && canStillView(b.doc)).map((b) => this.formatDocSummary(b.doc!, summaryOpts))
  const myDocs = myDocsRaw.map((d) => this.formatDocSummary(d, summaryOpts))
  ```
- **6.** `[Return]` 
  ```json
  {
    "recentVisits": "<recentVisits>",
    "bookmarks": "<bookmarks>",
    "myDocs": "<myDocs>"
  }
  ```

#### `findMatchingPagesByDoc(search, accessibleDocIds)`: `Promise<Map<string, Array<{ id: string; title: string; icon: string | null }>>>` (L392)
Browse PUBLIC + authorized PRIVATE docs (UNLISTED excluded), with title-only search.

- **1.** `[Sequence]` Define `matchedPagesByDoc`
  ```typescript
  const matchedPagesByDoc = new Map<string, Array<{ id: string; title: string; icon: string | null }>>()
  ```
- **2.** `[Sequence]` Calls `escapeLikePattern` and stores result as `escaped`
- **3.** `[Sequence]` Database `all` on `ReliquaryPage` and stores it as `matchingPages`
- **4.** `[Loop]` Iterate `const p` over `matchingPages`
  - **4.1.** `[Sequence]` Define `list`
    ```typescript
    const list = matchedPagesByDoc.get(p.docId) ?? []
    ```
  - **4.2.** `[If]` `list.length < RELIQUARY_LIMITS.MATCHED_PAGES_PREVIEW_LIMIT`
  - **4.3.** `[Sequence]` Calls `matchedPagesByDoc.set`
- **5.** `[Return]`  — `matchedPagesByDoc`

#### `browseDocs(user, query)` (L410)

- **1.** `[Sequence]` Calls `this._instance.clampPagination` and stores result as `{ page, limit, skip }`
- **2.** `[Sequence]` Define `search`, `tagFilter`, `admin`
  ```typescript
  const search = query.q?.trim() ?? ''
  const tagFilter = query.tag?.trim().toLowerCase() ?? ''
  const admin = user ? this._instance.isAdmin(user.permissions) : false
  ```
- **3.** `[Sequence]` Calls `this.loadUserDocMaps` and stores result as `{ bookmarkedIds, collabRoles }`
- **4.** `[Sequence]` Calls `Array.from` and stores result as `collabDocIds`
- **5.** `[Sequence]` Database `query` on `ReliquaryDoc` and stores it as `accessibleQuery`
- **6.** `[Sequence]` Calls `accessibleQuery.include('creator', (u) => u.select("id", "username", "customization")).orderBy((d) => d.updatedAt.desc()).all` and stores result as `allAccessibleDocs`
- **7.** `[Sequence]` Define `tagSet`
  ```typescript
  const tagSet = new Set<string>()
  ```
- **8.** `[Loop]` Iterate `const d` over `allAccessibleDocs`
  - **8.1.** `[Loop]` Iterate `const t` over `d.tags`
    - **8.1.1.** `[Sequence]` Calls `tagSet.add`
- **9.** `[Sequence]` Define `matchedPagesByDoc`, `searchLower`, `filteredDocs`, `total`
  ```typescript
  const matchedPagesByDoc = search && allAccessibleDocs.length > 0 ? await this.findMatchingPagesByDoc( search, allAccessibleDocs.map((d) => d.id) ) : new Map<string, Array<{ id: string; title: string; icon: string | null }>>()
  const searchLower = search.toLowerCase()
  const filteredDocs = allAccessibleDocs.filter((doc) => { if (tagFilter && !doc.tags.some((t) => t.toLowerCase() === tagFilter)) { return false } if (!searchLower) return true const docTitleMatches = doc.title.toLowerCase().includes(searchLower) const hasMatchingSubPage = matchedPagesByDoc.has(doc.id) ...)
  const total = filteredDocs.length
  ```
- **10.** `[Sequence]` Calls `Math.max` and stores result as `totalPages`
- **11.** `[Sequence]` Define `pagedDocs`
  ```typescript
  const pagedDocs = filteredDocs.slice(skip, skip + limit)
  ```
- **12.** `[Return]` 
  ```json
  {
    "docs": "<pagedDocs.map((d) => this.formatDocSummary(d, { bookmarkedIds, collabRoles, currentUserId: user?.id, matchedPages: search ? (matchedPagesByDoc.get(d.id) ?? []) : undefined, }))>",
    "availableTags": "<Array.from(tagSet).sort((a, b) => a.localeCompare(b))>",
    "pagination": {
      "page": "<page>",
      "limit": "<limit>",
      "total": "<total>",
      "totalPages": "<totalPages>",
      "hasMore": "<page < totalPages>"
    }
  }
  ```

#### `createDoc(user, body)` (L489)
Create a new Main Doc (UUID v7).

- **1.** `[Sequence]` Define `title`
  ```typescript
  const title = body.title.trim()
  ```
- **2.** `[If]` `!title`
  - **2.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Document title is required'
- **3.** `[Sequence]` Calls `Bun.randomUUIDv7` and stores result as `id`
- **4.** `[Sequence]` Define `description`, `icon`, `category`, `visibility`
  ```typescript
  const description = body.description?.trim() || null
  const icon = body.icon?.trim() || null
  const category = body.category ?? 'GUIDES'
  const visibility = body.visibility ?? 'PUBLIC'
  ```
- **5.** `[Sequence]` Calls `normalizeTags` and stores result as `tags`
- **6.** `[Sequence]` Database `create` on `ReliquaryDoc`
- **7.** `[Return]`  — `await this.getDoc(user, id, { skipVisitTracking: true })`

#### `getDoc(user, docId, opts)` (L520)
Get Main Doc details, sidebarConfig, permissions, and lock status.

- **1.** `[Sequence]` Calls `this.loadDocWithAccess` and stores result as `{ doc, canEdit, canManage }`
- **2.** `[If]` `user && !opts?.skipVisitTracking`
  - **2.1.** `[Warning]` Logs warning — (err) => { console.warn(`Failed to record visit for doc ${doc.id}: ${err}`) }
- **3.** `[Sequence]` Database `all` on `ReliquaryBookmark` and stores it as `[bookmark, collaboratorsRaw]`
- **4.** `[Return]` 
  ```json
  {
    "doc": {
      "id": "<doc.id>",
      "title": "<doc.title>",
      "description": "<doc.description ?? null>",
      "icon": "<doc.icon ?? null>",
      "category": "<doc.category>",
      "tags": [
        "<...doc.tags>"
      ],
      "visibility": "<doc.visibility>",
      "creatorId": "<doc.creatorId>",
      "creator": "<formatUserPreview(doc.creator)>",
      "sidebarConfig": "<parseSidebarConfig(doc.sidebarConfig)>",
      "pageIds": [
        "<...doc.pageIds>"
      ],
      "schema": "<doc.schema>",
      "lock": "<buildLockStatus(doc, user?.id)>",
      "isBookmarked": "<Boolean(bookmark)>",
      "canEdit": "<canEdit>",
      "canManage": "<canManage>",
      "...collaboratorsRaw ? { collaborators: collaboratorsRaw.map((c) => ({ id: c.id, userId: c.userId, role: c.role, createdAt: toDate(c.createdAt).toISOString(), ...": "...",
      "createdAt": "<toDate(doc.createdAt).toISOString()>",
      "updatedAt": "<toDate(doc.updatedAt).toISOString()>"
    }
  }
  ```

#### `updateDocMeta(user, docId, body)` (L582)
Update Main Doc metadata/visibility (Creator or ADMINISTRATOR only).

- **1.** `[Sequence]` Calls `this.loadDocWithAccess` and stores result as `{ doc, canManage }`
- **2.** `[If]` `!canManage`
  - **2.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'Only the document creator or an administrator can update document settings'
- **3.** `[Sequence]` Define `nextTitle`
  ```typescript
  const nextTitle = body.title !== undefined ? body.title.trim() : doc.title
  ```
- **4.** `[If]` `!nextTitle`
  - **4.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Document title cannot be empty'
- **5.** `[Sequence]` Database `update` on `ReliquaryDoc`
- **6.** `[Return]`  — `await this.getDoc(user, doc.id, { skipVisitTracking: true })`

#### `updateDocSchema(user, docId, body)` (L606)
Update Main Doc landing IrisPage schema (enforces lock and optionally releases lock).

- **1.** `[Sequence]` Calls `this.loadDocWithAccess` and stores result as `{ doc, canEdit }`
- **2.** `[If]` `!canEdit`
  - **2.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'You do not have permission to edit this document'
- **3.** `[Sequence]` Calls `assertNotLockedByOther`
- **4.** `[Sequence]` Define `shouldRelease`
  ```typescript
  const shouldRelease = body.releaseLock !== false
  ```
- **5.** `[Sequence]` Database `update` on `ReliquaryDoc`
- **6.** `[If]` `shouldRelease && doc.lockedById === user.id`
  - **6.1.** `[Sequence]` Calls `this.broadcastLockChange`
- **7.** `[Return]`  — `await this.getDoc(user, doc.id, { skipVisitTracking: true })`

#### `updateSidebar(user, docId, body)` (L636)
Update 5-level sidebarConfig tree and synchronize ordered pageIds.

- **1.** `[Sequence]` Calls `this.loadDocWithAccess` and stores result as `{ doc, canEdit }`
- **2.** `[If]` `!canEdit`
  - **2.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'You do not have permission to edit document structure'
- **3.** `[Sequence]` Calls `assertNotLockedByOther`
- **4.** `[Sequence]` Calls `validateSidebarTreeDepth` and stores result as `validation`
- **5.** `[If]` `!validation.valid`
  - **5.1.** `[Error]` Throws `BadRequest` (HTTP 400) — validation.reason ?? 'Invalid sidebar structure'
- **6.** `[Sequence]` Calls `extractPageIdsFromSidebarTree` and stores result as `nextPageIds`
- **7.** `[If]` `nextPageIds.length > 0`
  - **7.1.** `[Sequence]` Database `all` on `ReliquaryPage` and stores it as `existingPages`
  - **7.2.** `[Sequence]` Define `validIds`
    ```typescript
    const validIds = new Set(existingPages.map((p) => p.id))
    ```
  - **7.3.** `[Loop]` Iterate `const pid` over `nextPageIds`
    - **7.3.1.** `[If]` `!validIds.has(pid)`
      - **7.3.1.1.** `[Error]` Throws `BadRequest` (HTTP 400) — `Page "${pid}" does not belong to this document`
- **8.** `[Sequence]` Database `update` on `ReliquaryDoc`
- **9.** `[Return]`  — `await this.getDoc(user, doc.id, { skipVisitTracking: true })`

#### `deleteDoc(user, docId)` (L673)
Delete a Main Doc permanently (Creator or ADMINISTRATOR only).

- **1.** `[Sequence]` Calls `this.loadDocWithAccess` and stores result as `{ doc, canManage }`
- **2.** `[If]` `!canManage`
  - **2.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'Only the document creator or an administrator can delete this document'
- **3.** `[Sequence]` Database `delete` on `ReliquaryDoc`
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "deletedId": "<doc.id>"
  }
  ```

#### `createPage(user, docId, body)` (L686)
Create a sub-doc page (UUID v7) and insert it into sidebarConfig and pageIds.

- **1.** `[Sequence]` Calls `this.loadDocWithAccess` and stores result as `{ doc, canEdit, canManage }`
- **2.** `[If]` `!canEdit`
  - **2.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'You do not have permission to create pages in this document'
- **3.** `[Sequence]` Calls `assertNotLockedByOther`
- **4.** `[Sequence]` Define `title`
  ```typescript
  const title = body.title.trim()
  ```
- **5.** `[If]` `!title`
  - **5.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Page title is required'
- **6.** `[Sequence]` Calls `Bun.randomUUIDv7` and stores result as `pageId`
- **7.** `[Sequence]` Calls `Bun.randomUUIDv7` and stores result as `nodeId`
- **8.** `[Sequence]` Define `icon`
  ```typescript
  const icon = body.icon?.trim() || null
  ```
- **9.** `[Sequence]` Calls `parseSidebarConfig` and stores result as `currentSidebar`
- **10.** `[Sequence]` Calls `appendPageToSidebarTree` and stores result as `insertResult`
- **11.** `[If]` `!insertResult.added`
  - **11.1.** `[Error]` Throws `BadRequest` (HTTP 400) — insertResult.reason ?? 'Could not insert page into sidebar'
- **12.** `[Sequence]` Calls `extractPageIdsFromSidebarTree` and stores result as `nextPageIds`
- **13.** `[Sequence]` Database `create` on `ReliquaryPage` and stores it as `createdPage`
- **14.** `[Return]` 
  ```json
  {
    "page": "<this.formatPageDetail(createdPage, { canEdit, canManage }, user.id)>",
    "sidebarConfig": "<insertResult.nodes>",
    "pageIds": "<nextPageIds>"
  }
  ```

#### `getPage(user, docId, pageId)` (L738)
Get sub-doc page content + parent doc navigation tree.

- **1.** `[Sequence]` Calls `this.loadDocWithAccess` and stores result as `{ doc, canEdit, canManage }`
- **2.** `[Sequence]` Database `first` on `ReliquaryPage` and stores it as `page`
- **3.** `[If]` `!page`
  - **3.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'Reliquary page not found'
- **4.** `[If]` `user`
  - **4.1.** `[Warning]` Logs warning — (err) => { console.warn(`Failed to record visit for page ${page.id}: ${err}`) }
- **5.** `[Return]` 
  ```json
  {
    "page": "<this.formatPageDetail(page, { canEdit, canManage }, user?.id)>",
    "doc": {
      "id": "<doc.id>",
      "title": "<doc.title>",
      "sidebarConfig": "<parseSidebarConfig(doc.sidebarConfig)>"
    }
  }
  ```

#### `updatePage(user, docId, pageId, body)` (L772)
Update sub-doc page title, icon, and/or IrisPage schema (syncs sidebar node title/icon too).

- **1.** `[Sequence]` Calls `this.loadDocWithAccess` and stores result as `{ doc, canEdit }`
- **2.** `[If]` `!canEdit`
  - **2.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'You do not have permission to edit pages in this document'
- **3.** `[Sequence]` Database `first` on `ReliquaryPage` and stores it as `page`
- **4.** `[If]` `!page`
  - **4.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'Reliquary page not found'
- **5.** `[Sequence]` Calls `assertNotLockedByOther`
- **6.** `[Sequence]` Define `nextTitle`
  ```typescript
  const nextTitle = body.title !== undefined ? body.title.trim() : page.title
  ```
- **7.** `[If]` `!nextTitle`
  - **7.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Page title cannot be empty'
- **8.** `[Sequence]` Define `nextIcon`, `shouldRelease`, `releasingOwnLock`
  ```typescript
  const nextIcon = body.icon !== undefined ? body.icon?.trim() || null : page.icon
  const shouldRelease = body.releaseLock !== false
  const releasingOwnLock = shouldRelease && page.lockedById === user.id
  ```
- **9.** `[Sequence]` Database `update` on `ReliquaryPage`
- **10.** `[If]` `body.title !== undefined || body.icon !== undefined`
  - **10.1.** `[Sequence]` Calls `updateNodeInSidebarTree` and stores result as `updatedTree`
  - **10.2.** `[If]` `updatedTree.updated`
    - **10.2.1.** `[Sequence]` Database `update` on `ReliquaryDoc`
- **11.** `[If]` `releasingOwnLock`
  - **11.1.** `[Sequence]` Calls `this.broadcastLockChange`
- **12.** `[Return]`  — `await this.getPage(user, doc.id, page.id)`

#### `deletePage(user, docId, pageId)` (L838)
Delete a sub-doc page and promote its child nodes in sidebarConfig up one level.

- **1.** `[Sequence]` Calls `this.loadDocWithAccess` and stores result as `{ doc, canEdit }`
- **2.** `[If]` `!canEdit`
  - **2.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'You do not have permission to delete pages in this document'
- **3.** `[Sequence]` Calls `assertNotLockedByOther`
- **4.** `[Sequence]` Database `first` on `ReliquaryPage` and stores it as `page`
- **5.** `[If]` `!page`
  - **5.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'Reliquary page not found'
- **6.** `[Sequence]` Calls `assertNotLockedByOther`
- **7.** `[Sequence]` Calls `parseSidebarConfig` and stores result as `currentSidebar`
- **8.** `[Sequence]` Calls `removePageFromSidebarTree` and stores result as `promoted`
- **9.** `[Sequence]` Calls `extractPageIdsFromSidebarTree` and stores result as `nextPageIds`
- **10.** `[Sequence]` Database `delete` on `ReliquaryDoc`
- **11.** `[Return]` 
  ```json
  {
    "success": true,
    "deletedPageId": "<page.id>",
    "sidebarConfig": "<promoted.nodes>",
    "pageIds": "<nextPageIds>"
  }
  ```

#### `setBookmark(user, docId, bookmarked)` (L881)
Toggle bookmark state on a Main Doc.

- **1.** `[Sequence]` Calls `this.loadDocWithAccess`
- **2.** `[Sequence]` Database `first` on `ReliquaryBookmark` and stores it as `existing`
- **3.** `[If]` `bookmarked && !existing`
  - **3.1.** `[Sequence]` Database `create` on `ReliquaryBookmark`
- **4.** `[Else]` Otherwise
  - **4.1.** `[If]` `!bookmarked && existing`
    - **4.1.1.** `[Sequence]` Database `delete` on `ReliquaryBookmark`
- **5.** `[Return]` 
  ```json
  {
    "docId": "<docId>",
    "bookmarked": "<bookmarked>"
  }
  ```

#### `listCollaborators(user, docId)` (L907)
List collaborators (Creator or ADMINISTRATOR only).

- **1.** `[Sequence]` Calls `this.loadDocWithAccess` and stores result as `{ canManage }`
- **2.** `[If]` `!canManage`
  - **2.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'Only the document creator or an administrator can view collaborators'
- **3.** `[Sequence]` Database `all` on `ReliquaryCollaborator` and stores it as `rows`
- **4.** `[Return]` 
  ```json
  {
    "collaborators": "<rows.map((c) => ({ id: c.id, userId: c.userId, role: c.role, createdAt: toDate(c.createdAt).toISOString(), user: formatUserPreview(c.user), }))>"
  }
  ```

#### `upsertCollaborator(user, docId, body)` (L932)
Add or update a collaborator role on a Main Doc (Creator or ADMINISTRATOR only).

- **1.** `[Sequence]` Calls `this.loadDocWithAccess` and stores result as `{ doc, canManage }`
- **2.** `[If]` `!canManage`
  - **2.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'Only the document creator or an administrator can manage collaborators'
- **3.** `[If]` `body.userId === doc.creatorId`
  - **3.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'The document creator already owns full permissions'
- **4.** `[Sequence]` Database `first` on `User` and stores it as `targetUser`
- **5.** `[If]` `!targetUser`
  - **5.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'Target user not found'
- **6.** `[Sequence]` Database `first` on `ReliquaryCollaborator` and stores it as `existing`
- **7.** `[Sequence]` Define `record`
  ```typescript
  let record
  ```
- **8.** `[If]` `existing`
  - **8.1.** `[Sequence]` Database `update` on `ReliquaryCollaborator`
  - **8.2.** `[Sequence]` Assign `record`
    ```typescript
    record = { ...existing, role: body.role }
    ```
- **9.** `[Else]` Otherwise
  - **9.1.** `[Sequence]` Assign `record`
    ```typescript
    record = await prisma.orm.public.ReliquaryCollaborator.create({ id: Bun.randomUUIDv7(), docId, userId: targetUser.id, role: body.role, })
    ```
- **10.** `[Return]` 
  ```json
  {
    "collaborator": {
      "id": "<record.id>",
      "userId": "<record.userId>",
      "role": "<record.role>",
      "createdAt": "<toDate(record.createdAt).toISOString()>",
      "user": "<formatUserPreview(targetUser)>"
    }
  }
  ```

#### `removeCollaborator(user, docId, targetUserId)` (L985)
Remove a collaborator from a Main Doc (Creator or ADMINISTRATOR only).

- **1.** `[Sequence]` Calls `this.loadDocWithAccess` and stores result as `{ canManage }`
- **2.** `[If]` `!canManage`
  - **2.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'Only the document creator or an administrator can remove collaborators'
- **3.** `[Sequence]` Database `first` on `ReliquaryCollaborator` and stores it as `existing`
- **4.** `[If]` `!existing`
  - **4.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'Collaborator not found'
- **5.** `[Sequence]` Database `delete` on `ReliquaryCollaborator`
- **6.** `[Return]` 
  ```json
  {
    "success": true,
    "deletedId": "<targetUserId>"
  }
  ```

#### `searchUsers(q)` (L1009)
Search IRIS users by username to invite as Reliquary collaborators.

- **1.** `[Sequence]` Define `trimmed`
  ```typescript
  const trimmed = q.trim()
  ```
- **2.** `[If]` `!trimmed`
  - **2.1.** `[Return]` 
    ```json
    {
      "users": []
    }
    ```
- **3.** `[Sequence]` Calls `escapeLikePattern` and stores result as `escaped`
- **4.** `[Sequence]` Database `all` on `User` and stores it as `users`
- **5.** `[Return]` 
  ```json
  {
    "users": "<users.map((u) => formatUserPreview(u))>"
  }
  ```

#### `broadcastLockChange(docId, pageId, lock)` (L1025)

- **1.** `[Sequence]` Calls `wsHub.broadcastChannel`

#### `resolveLockTarget(user, docId, pageId)`: `Promise<{ target: LockableRecord canEdit: boolean canManage: boolean writeLock: (fields: { lockedById: string | null; lockedAt: Date | null; lockExpiresAt: Date | null }) => Promise<void> }>` (L1033)

- **1.** `[Sequence]` Calls `this.loadDocWithAccess` and stores result as `{ doc, canEdit, canManage }`
- **2.** `[If]` `!pageId`
  - **2.1.** `[Return]` 
    ```json
    {
      "target": "<doc>",
      "canEdit": "<canEdit>",
      "canManage": "<canManage>",
      "writeLock": "<async (fields) => { await prisma.orm.public.ReliquaryDoc.where({ id: doc.id }).update(fields) }>"
    }
    ```
- **3.** `[Sequence]` Database `first` on `ReliquaryPage` and stores it as `page`
- **4.** `[If]` `!page`
  - **4.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'Reliquary page not found'
- **5.** `[Return]` 
  ```json
  {
    "target": "<page>",
    "canEdit": "<canEdit>",
    "canManage": "<canManage>",
    "writeLock": "<async (fields) => { await prisma.orm.public.ReliquaryPage.where({ id: page.id }).update(fields) }>"
  }
  ```

#### `acquireLock(user, docId, pageId)` (L1079)
Acquires or extends the 2-minute edit lease on a Main Doc or Sub-Page.

- **1.** `[Sequence]` Calls `this.resolveLockTarget` and stores result as `{ target, canEdit, writeLock }`
- **2.** `[If]` `!canEdit`
  - **2.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'You do not have permission to edit this document'
- **3.** `[Sequence]` Calls `assertNotLockedByOther`
- **4.** `[Sequence]` Define `now`, `expires`, `lockedAt`
  ```typescript
  const now = new Date()
  const expires = new Date(now.getTime() + RELIQUARY_LOCK_TTL_MS)
  const lockedAt = isLockActive(target, now.getTime()) && target.lockedById === user.id && target.lockedAt ? toDate(target.lockedAt) : now
  ```
- **5.** `[Sequence]` Calls `writeLock`
- **6.** `[Sequence]` Database `first` on `User` and stores it as `locker`
- **7.** `[Sequence]` Define `lockStatus`
  ```typescript
  const lockStatus = { locked: true, lockedBy: locker ? formatUserPreview(locker) : { id: user.id, username: user.username ?? "editor", ...
  ```
- **8.** `[Sequence]` Calls `this.broadcastLockChange`
- **9.** `[Return]` 
  ```json
  {
    "docId": "<docId>",
    "pageId": "<pageId ?? null>",
    "lock": "<lockStatus>"
  }
  ```

#### `heartbeatLock(user, docId, pageId)` (L1128)
Refreshes an active edit lease while the user keeps PageBuilder open.

- **1.** `[Return]`  — `await this.acquireLock(user, docId, pageId)`

#### `releaseLock(user, docId, pageId)` (L1135)
Releases an edit lock held by the current user (idempotent if already expired/unlocked).

- **1.** `[Sequence]` Calls `this.resolveLockTarget` and stores result as `{ target, writeLock }`
- **2.** `[If]` `target.lockedById === user.id`
  - **2.1.** `[Sequence]` Calls `writeLock`
  - **2.2.** `[Sequence]` Define `cleared`
    ```typescript
    const cleared = { locked: false, lockedBy: null, lockedAt: null, lockExpiresAt: null, isOwnedByCurrentUser: false, }
    ```
  - **2.3.** `[Sequence]` Calls `this.broadcastLockChange`
  - **2.4.** `[Return]` 
    ```json
    {
      "docId": "<docId>",
      "pageId": "<pageId ?? null>",
      "lock": "<cleared>"
    }
    ```
- **3.** `[Return]` 
  ```json
  {
    "docId": "<docId>",
    "pageId": "<pageId ?? null>",
    "lock": "<buildLockStatus(target, user.id)>"
  }
  ```

#### `forceUnlockLock(user, docId, pageId)` (L1161)
Forces an edit lock release (Main Doc creator or ADMINISTRATOR only).

- **1.** `[Sequence]` Calls `this.resolveLockTarget` and stores result as `{ canManage, writeLock }`
- **2.** `[If]` `!canManage`
  - **2.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'Only the document creator or an administrator can force unlock'
- **3.** `[Sequence]` Calls `writeLock`
- **4.** `[Sequence]` Define `cleared`
  ```typescript
  const cleared = { locked: false, lockedBy: null, lockedAt: null, lockExpiresAt: null, isOwnedByCurrentUser: false, }
  ```
- **5.** `[Sequence]` Calls `this.broadcastLockChange`
- **6.** `[Return]` 
  ```json
  {
    "docId": "<docId>",
    "pageId": "<pageId ?? null>",
    "lock": "<cleared>"
  }
  ```

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/reliquary/constants.ts](./constants.md) ([[apps/reliquary/constants]]) — `PAGINATION`, `RELIQUARY_LIMITS`
- [core/base/base.serv.ts](../../core/base/base.serv.md) ([[core/base/base.serv]]) — `BaseService`
- [core/errors/http-errors.ts](../../core/errors/http-errors.md) ([[core/errors/http-errors]]) — `BadRequest`, `Conflict`, `Forbidden`, `NotFound`
- [core/ws/ws.serv.ts](../../core/ws/ws.serv.md) ([[core/ws/ws.serv]]) — `wsHub`
- `apps/reliquary/reliquary.model.ts` — `ReliquaryModel`

### External / Workspace Packages
- `@NamelessLiberty/db` — `and`, `or`, `prisma`, `toDate`
- `@NamelessLiberty/db` — `CollaboratorRole`, `ReliquaryCategory`, `ReliquaryVisibility`
- `@NamelessLiberty/shared` — `appendPageToSidebarTree`, `extractPageIdsFromSidebarTree`, `getProfileCustomization`, `RELIQUARY_LOCK_TTL_MS`, `removePageFromSidebarTree`, `updateNodeInSidebarTree`, `validateSidebarTreeDepth`
- `@NamelessLiberty/shared` — `ReliquarySidebarNode`

### Called By / Imported By
- [apps/reliquary/reliquary.ctrl.ts](./reliquary.ctrl.md) ([[apps/reliquary/reliquary.ctrl]]) — `ReliquaryServ`
