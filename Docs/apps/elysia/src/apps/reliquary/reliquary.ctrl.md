# reliquary.ctrl.ts

- **Source**: [`apps/reliquary/reliquary.ctrl.ts`](../../../../../../apps/elysia/src/apps/reliquary/reliquary.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/reliquary/home` | Get recently visited, bookmarked, and owned/shared Reliquary documents | Reliquary | — | — | `ReliquaryServ.getHome` |
| `GET` | `/reliquary/users/search` | Search IRIS users by username to invite as Reliquary collaborators | Reliquary | query: `ReliquaryModel.userSearchQuery` | — | `ReliquaryServ.searchUsers` |
| `GET` | `/reliquary/docs` | Browse and title-search accessible Reliquary books | Reliquary | query: `ReliquaryModel.browseDocsQuery` | — | `ReliquaryServ.browseDocs` |
| `POST` | `/reliquary/docs` | Create a new Reliquary Main Doc (UUID v7) | Reliquary | body: `ReliquaryModel.createDocBody` | — | `ReliquaryServ.createDoc` |
| `GET` | `/reliquary/docs/:docId` | Get a Reliquary Main Doc landing schema and 5-level sidebar tree | Reliquary | params: `ReliquaryModel.docParam` | — | `ReliquaryServ.getDoc` |
| `PATCH` | `/reliquary/docs/:docId` | Update Main Doc metadata and visibility (Creator or Admin) | Reliquary | params: `ReliquaryModel.docParam`<br>body: `ReliquaryModel.updateDocMetaBody` | — | `ReliquaryServ.updateDocMeta` |
| `PUT` | `/reliquary/docs/:docId/schema` | Save Main Doc landing IrisPage schema | Reliquary | params: `ReliquaryModel.docParam`<br>body: `ReliquaryModel.updateDocSchemaBody` | — | `ReliquaryServ.updateDocSchema` |
| `PUT` | `/reliquary/docs/:docId/sidebar` | Update 5-level sidebarConfig tree and synchronized pageIds | Reliquary | params: `ReliquaryModel.docParam`<br>body: `ReliquaryModel.updateSidebarBody` | — | `ReliquaryServ.updateSidebar` |
| `DELETE` | `/reliquary/docs/:docId` | Delete a Reliquary Main Doc (Creator or Admin) | Reliquary | params: `ReliquaryModel.docParam` | — | `ReliquaryServ.deleteDoc` |
| `POST` | `/reliquary/docs/:docId/pages` | Create a sub-doc page (UUID v7) and insert into sidebarConfig | Reliquary | params: `ReliquaryModel.docParam`<br>body: `ReliquaryModel.createPageBody` | — | `ReliquaryServ.createPage` |
| `GET` | `/reliquary/docs/:docId/pages/:pageId` | Get a sub-doc IrisPage schema and lock state | Reliquary | params: `ReliquaryModel.pageParam` | — | `ReliquaryServ.getPage` |
| `PUT` | `/reliquary/docs/:docId/pages/:pageId` | Update a sub-doc page title, icon, or IrisPage schema | Reliquary | params: `ReliquaryModel.pageParam`<br>body: `ReliquaryModel.updatePageBody` | — | `ReliquaryServ.updatePage` |
| `DELETE` | `/reliquary/docs/:docId/pages/:pageId` | Delete a sub-doc page and promote child sidebar nodes up one level | Reliquary | params: `ReliquaryModel.pageParam` | — | `ReliquaryServ.deletePage` |
| `POST` | `/reliquary/docs/:docId/bookmark` | Bookmark a Reliquary Main Doc | Reliquary | params: `ReliquaryModel.docParam` | — | `ReliquaryServ.setBookmark` |
| `DELETE` | `/reliquary/docs/:docId/bookmark` | Remove bookmark from a Reliquary Main Doc | Reliquary | params: `ReliquaryModel.docParam` | — | `ReliquaryServ.setBookmark` |
| `GET` | `/reliquary/docs/:docId/collaborators` | List Main Doc collaborators (Creator or Admin) | Reliquary | params: `ReliquaryModel.docParam` | — | `ReliquaryServ.listCollaborators` |
| `POST` | `/reliquary/docs/:docId/collaborators` | Add or update a collaborator role on a Main Doc (Creator or Admin) | Reliquary | params: `ReliquaryModel.docParam`<br>body: `ReliquaryModel.collaboratorBody` | — | `ReliquaryServ.upsertCollaborator` |
| `DELETE` | `/reliquary/docs/:docId/collaborators/:userId` | Remove a collaborator from a Main Doc (Creator or Admin) | Reliquary | params: `ReliquaryModel.collaboratorParam` | — | `ReliquaryServ.removeCollaborator` |
| `POST` | `/reliquary/docs/:docId/locks/acquire` | Acquire a 2-minute edit lease on a Main Doc or sub-page | Reliquary | params: `ReliquaryModel.docParam`<br>body: `ReliquaryModel.lockBody` | — | `ReliquaryServ.acquireLock` |
| `POST` | `/reliquary/docs/:docId/locks/heartbeat` | Extend an active edit lease while PageBuilder remains open | Reliquary | params: `ReliquaryModel.docParam`<br>body: `ReliquaryModel.lockBody` | — | `ReliquaryServ.heartbeatLock` |
| `POST` | `/reliquary/docs/:docId/locks/release` | Release an active edit lease held by the caller | Reliquary | params: `ReliquaryModel.docParam`<br>body: `t.Optional(ReliquaryModel.lockBody)` | — | `ReliquaryServ.releaseLock` |
| `POST` | `/reliquary/docs/:docId/locks/force-unlock` | Force release an active edit lease (Creator or Admin) | Reliquary | params: `ReliquaryModel.docParam`<br>body: `ReliquaryModel.lockBody` | — | `ReliquaryServ.forceUnlockLock` |

### `GET /reliquary/home` (L7)

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[Return]`  — `await ReliquaryServ.getHome(user)`

### `GET /reliquary/users/search` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `ReliquaryModel.userSearchQuery`
- **2.** `[Sequence]` Calls `userSession.requireUser`
- **3.** `[Return]`  — `await ReliquaryServ.searchUsers(query.q)`

### `GET /reliquary/docs` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `ReliquaryModel.browseDocsQuery`
- **2.** `[Sequence]` Calls `userSession.getUser` and stores result as `currentUser`
- **3.** `[Return]`  — `await ReliquaryServ.browseDocs(currentUser, query)`

### `POST /reliquary/docs` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `ReliquaryModel.createDocBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ReliquaryServ.createDoc(user, body)`

### `GET /reliquary/docs/:docId` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.docParam`
- **2.** `[Sequence]` Calls `userSession.getUser` and stores result as `currentUser`
- **3.** `[Return]`  — `await ReliquaryServ.getDoc(currentUser, params.docId)`

### `PATCH /reliquary/docs/:docId` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.docParam`, body: `ReliquaryModel.updateDocMetaBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ReliquaryServ.updateDocMeta(user, params.docId, body)`

### `PUT /reliquary/docs/:docId/schema` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.docParam`, body: `ReliquaryModel.updateDocSchemaBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ReliquaryServ.updateDocSchema(user, params.docId, body)`

### `PUT /reliquary/docs/:docId/sidebar` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.docParam`, body: `ReliquaryModel.updateSidebarBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ReliquaryServ.updateSidebar(user, params.docId, body)`

### `DELETE /reliquary/docs/:docId` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.docParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ReliquaryServ.deleteDoc(user, params.docId)`

### `POST /reliquary/docs/:docId/pages` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.docParam`, body: `ReliquaryModel.createPageBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ReliquaryServ.createPage(user, params.docId, body)`

### `GET /reliquary/docs/:docId/pages/:pageId` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.pageParam`
- **2.** `[Sequence]` Calls `userSession.getUser` and stores result as `currentUser`
- **3.** `[Return]`  — `await ReliquaryServ.getPage(currentUser, params.docId, params.pageId)`

### `PUT /reliquary/docs/:docId/pages/:pageId` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.pageParam`, body: `ReliquaryModel.updatePageBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ReliquaryServ.updatePage(user, params.docId, params.pageId, ...)`

### `DELETE /reliquary/docs/:docId/pages/:pageId` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.pageParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ReliquaryServ.deletePage(user, params.docId, params.pageId)`

### `POST /reliquary/docs/:docId/bookmark` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.docParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ReliquaryServ.setBookmark(user, params.docId, true)`

### `DELETE /reliquary/docs/:docId/bookmark` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.docParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ReliquaryServ.setBookmark(user, params.docId, false)`

### `GET /reliquary/docs/:docId/collaborators` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.docParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ReliquaryServ.listCollaborators(user, params.docId)`

### `POST /reliquary/docs/:docId/collaborators` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.docParam`, body: `ReliquaryModel.collaboratorBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ReliquaryServ.upsertCollaborator(user, params.docId, body)`

### `DELETE /reliquary/docs/:docId/collaborators/:userId` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.collaboratorParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ReliquaryServ.removeCollaborator(user, params.docId, params.userId)`

### `POST /reliquary/docs/:docId/locks/acquire` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.docParam`, body: `ReliquaryModel.lockBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ReliquaryServ.acquireLock(user, params.docId, body.pageId)`

### `POST /reliquary/docs/:docId/locks/heartbeat` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.docParam`, body: `ReliquaryModel.lockBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ReliquaryServ.heartbeatLock(user, params.docId, body.pageId)`

### `POST /reliquary/docs/:docId/locks/release` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.docParam`, body: `t.Optional(ReliquaryModel.lockBody)`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ReliquaryServ.releaseLock(user, params.docId, body?.pageId)`

### `POST /reliquary/docs/:docId/locks/force-unlock` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `ReliquaryModel.docParam`, body: `ReliquaryModel.lockBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ReliquaryServ.forceUnlockLock(user, params.docId, body.pageId)`

## Exported Types, Methods & Algorithms

### `const reliquary` (L7)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../constants.md) ([[constants]]) — `HTTP_STATUS`
- [core/plugins/session.ts](../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/reliquary/reliquary.model.ts` — `ReliquaryModel`
- [apps/reliquary/reliquary.serv.ts](./reliquary.serv.md) ([[apps/reliquary/reliquary.serv]]) — `ReliquaryServ`

### External / Workspace Packages
- `elysia` — `Elysia`, `t`

### Called By / Imported By
- [apps/index.ts](../index.md) ([[apps/index]]) — `reliquary`
