# activity.ctrl.ts

- **Source**: [`apps/eleuthia/activity/activity.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/activity/activity.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/eleuthia/activity` | Create a status post on your Eleuthia activity feed | Eleuthia Activity | body: `EleuthiaActivityModel.createStatusPostBody` | — | `ActivityServ.createStatusPost` |
| `POST` | `/eleuthia/activity/:id/like` | Toggle like on an activity entry | Eleuthia Activity | params: `EleuthiaActivityModel.activityParam` | — | `ActivityServ.toggleLike` |
| `GET` | `/eleuthia/activity/:id/replies` | List replies for an activity entry | Eleuthia Activity | params: `EleuthiaActivityModel.activityParam`<br>query: `EleuthiaActivityModel.repliesQuery` | — | `ActivityServ.getReplies` |
| `POST` | `/eleuthia/activity/:id/replies` | Add a reply to an activity entry | Eleuthia Activity | params: `EleuthiaActivityModel.activityParam`<br>body: `EleuthiaActivityModel.createReplyBody` | — | `ActivityServ.createReply` |
| `DELETE` | `/eleuthia/activity/:id/replies/:replyId` | Delete an activity reply | Eleuthia Activity | params: `EleuthiaActivityModel.replyParam` | — | `ActivityServ.deleteReply` |

### `POST /eleuthia/activity` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaActivityModel.createStatusPostBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ActivityServ.createStatusPost(user.id, body)`

### `POST /eleuthia/activity/:id/like` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaActivityModel.activityParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ActivityServ.toggleLike(user.id, user.permissions, params.id)`

### `GET /eleuthia/activity/:id/replies` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaActivityModel.activityParam`, query: `EleuthiaActivityModel.repliesQuery`
- **2.** `[Return]`  — `await ActivityServ.getReplies(params.id, query, userSession.getUser())`

### `POST /eleuthia/activity/:id/replies` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaActivityModel.activityParam`, body: `EleuthiaActivityModel.createReplyBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ActivityServ.createReply(user.id, user.permissions, params.id, ...)`

### `DELETE /eleuthia/activity/:id/replies/:replyId` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaActivityModel.replyParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await ActivityServ.deleteReply(user.id, user.permissions, params.id, ...)`

## Exported Types, Methods & Algorithms

### `const eleuthiaActivity` (L7)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../../constants.md) ([[constants]]) — `HTTP_STATUS`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/activity/activity.model.ts` — `EleuthiaActivityModel`
- [apps/eleuthia/activity/activity.serv.ts](./activity.serv.md) ([[apps/eleuthia/activity/activity.serv]]) — `ActivityServ`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/index.ts](../../index.md) ([[apps/index]]) — `eleuthiaActivity`
