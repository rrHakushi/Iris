# bookmarks.ctrl.ts

- **Source**: [`apps/eleuthia/bookmarks/bookmarks.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/bookmarks/bookmarks.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/eleuthia/bookmarks/` | Get user bookmarks with pagination (10 per page default) | Eleuthia Bookmarks | query: `EleuthiaBookmarksModel.listBookmarksQuery` | — | `EleuthiaBookmarksServ.getBookmarks` |
| `PUT` | `/eleuthia/bookmarks/` | Reorder and batch-update bookmarks for current user | Eleuthia Bookmarks | body: `EleuthiaBookmarksModel.putBookmarksBody` | — | `EleuthiaBookmarksServ.putBookmarks` |
| `POST` | `/eleuthia/bookmarks/` | Create bookmark for current user | Eleuthia Bookmarks | body: `EleuthiaBookmarksModel.createBookmarkBody` | — | `EleuthiaBookmarksServ.createBookmark` |
| `PATCH` | `/eleuthia/bookmarks/:bookmarkId` | Update bookmark strictly by bookmark ID (UUID) | Eleuthia Bookmarks | params: `EleuthiaBookmarksModel.bookmarkParam`<br>body: `EleuthiaBookmarksModel.updateBookmarkBody` | — | `EleuthiaBookmarksServ.updateBookmark` |
| `DELETE` | `/eleuthia/bookmarks/:bookmarkId` | Delete bookmark strictly by bookmark ID (UUID) | Eleuthia Bookmarks | params: `EleuthiaBookmarksModel.bookmarkParam` | — | `EleuthiaBookmarksServ.deleteBookmark` |

### `GET /eleuthia/bookmarks/` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaBookmarksModel.listBookmarksQuery`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaBookmarksServ.getBookmarks(user.id, query)`

### `PUT /eleuthia/bookmarks/` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaBookmarksModel.putBookmarksBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaBookmarksServ.putBookmarks(user.id, body)`

### `POST /eleuthia/bookmarks/` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaBookmarksModel.createBookmarkBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaBookmarksServ.createBookmark(user.id, body)`

### `PATCH /eleuthia/bookmarks/:bookmarkId` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaBookmarksModel.bookmarkParam`, body: `EleuthiaBookmarksModel.updateBookmarkBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaBookmarksServ.updateBookmark(user, params.bookmarkId, body)`

### `DELETE /eleuthia/bookmarks/:bookmarkId` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaBookmarksModel.bookmarkParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaBookmarksServ.deleteBookmark(user, params.bookmarkId)`

## Exported Types, Methods & Algorithms

### `const eleuthiaBookmarks` (L7)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../../constants.md) ([[constants]]) — `HTTP_STATUS`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/bookmarks/bookmarks.model.ts` — `EleuthiaBookmarksModel`
- [apps/eleuthia/bookmarks/bookmarks.serv.ts](./bookmarks.serv.md) ([[apps/eleuthia/bookmarks/bookmarks.serv]]) — `EleuthiaBookmarksServ`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/index.ts](../../index.md) ([[apps/index]]) — `eleuthiaBookmarks`
