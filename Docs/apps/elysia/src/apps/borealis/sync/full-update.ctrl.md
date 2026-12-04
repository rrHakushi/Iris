# full-update.ctrl.ts

- **Source**: [`apps/borealis/sync/full-update.ctrl.ts`](../../../../../../../apps/elysia/src/apps/borealis/sync/full-update.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/borealis/admin/media-update/status` | Get live full media update progress (Admin only) | Borealis - Admin | — | — | `BorealisFullUpdateServ.getStatus` |
| `POST` | `/borealis/admin/media-update/start` | Start sequential full media update (Admin only) | Borealis - Admin | body: `BorealisFullUpdateModel.startBody` | — | `BorealisFullUpdateServ.start` |
| `POST` | `/borealis/admin/media-update/cancel` | Cancel active full media update (Admin only) | Borealis - Admin | — | — | `BorealisFullUpdateServ.cancel` |

### `GET /borealis/admin/media-update/status` (L9)
Returns the current status, per-media-type progress, current item, and recent logs for the sequential full media update.

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[If]` `!hasPermission(user.permissions, IRISFlags.ADMINISTRATOR)`
  - **2.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'Administrator permission required'
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "progress": "<BorealisFullUpdateServ.getStatus()>"
  }
  ```

### `POST /borealis/admin/media-update/start` (L9)
Starts an in-process sequential metadata update across books, games, tv, movies, manga, and anime.

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `BorealisFullUpdateModel.startBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[If]` `!hasPermission(user.permissions, IRISFlags.ADMINISTRATOR)`
  - **3.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'Administrator permission required'
- **4.** `[Sequence]` Calls `BorealisFullUpdateServ.start` and stores result as `result`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "started": "<result.started>",
    "progress": "<result.status>"
  }
  ```

### `POST /borealis/admin/media-update/cancel` (L9)
Requests a graceful stop of the active full media update after the current item finishes.

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[If]` `!hasPermission(user.permissions, IRISFlags.ADMINISTRATOR)`
  - **2.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'Administrator permission required'
- **3.** `[Sequence]` Calls `BorealisFullUpdateServ.cancel` and stores result as `result`
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "cancelled": "<result.cancelled>",
    "progress": "<result.status>"
  }
  ```

## Exported Types, Methods & Algorithms

### `const borealisFullUpdate` (L9)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../../constants.md) ([[constants]]) — `HTTP_STATUS`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- [core/errors/http-errors.ts](../../../core/errors/http-errors.md) ([[core/errors/http-errors]]) — `Forbidden`
- `apps/borealis/sync/full-update.model.ts` — `BorealisFullUpdateModel`
- [apps/borealis/sync/full-update.serv.ts](./full-update.serv.md) ([[apps/borealis/sync/full-update.serv]]) — `BorealisFullUpdateServ`

### External / Workspace Packages
- `elysia` — `Elysia`
- `@NamelessLiberty/permissions` — `hasPermission`, `IRISFlags`

### Called By / Imported By
- [apps/index.ts](../../index.md) ([[apps/index]]) — `borealisFullUpdate`
