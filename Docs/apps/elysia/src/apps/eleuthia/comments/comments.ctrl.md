# comments.ctrl.ts

- **Source**: [`apps/eleuthia/comments/comments.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/comments/comments.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/eleuthia/comments/user/:userId` | Get comments on user profile strictly by user ID (10 per page default) | Eleuthia Comments | params: `EleuthiaCommentsModel.userParam`<br>query: `EleuthiaCommentsModel.listCommentsQuery` | `200`: `EleuthiaCommentsModel.listCommentsResponse`<br>`404`: `EleuthiaCommentsModel.notFoundError`<br>`422`: `EleuthiaCommentsModel.validationError` | `EleuthiaCommentsServ.getProfileComments` |
| `POST` | `/eleuthia/comments/user/:userId` | Post comment on user profile strictly by target user ID | Eleuthia Comments | params: `EleuthiaCommentsModel.userParam`<br>body: `EleuthiaCommentsModel.createCommentBody` | `200`: `EleuthiaCommentsModel.createCommentResponse`<br>`400`: `EleuthiaCommentsModel.badRequestError`<br>`401`: `EleuthiaCommentsModel.unauthorizedError`<br>`404`: `EleuthiaCommentsModel.notFoundError`<br>`422`: `EleuthiaCommentsModel.validationError` | `EleuthiaCommentsServ.createProfileComment` |
| `GET` | `/eleuthia/comments/lists/:userId/:mediaType` | Get comments on user media list strictly by user ID and media domain (10 per page default) | Eleuthia Comments | params: `EleuthiaCommentsModel.listUserParam`<br>query: `EleuthiaCommentsModel.listCommentsQuery` | `200`: `EleuthiaCommentsModel.listCommentsResponse`<br>`400`: `EleuthiaCommentsModel.badRequestError`<br>`404`: `EleuthiaCommentsModel.notFoundError`<br>`422`: `EleuthiaCommentsModel.validationError` | `EleuthiaCommentsServ.getListComments` |
| `POST` | `/eleuthia/comments/lists/:userId/:mediaType` | Post comment on user media list strictly by target user ID and media domain | Eleuthia Comments | params: `EleuthiaCommentsModel.listUserParam`<br>body: `EleuthiaCommentsModel.createCommentBody` | `200`: `EleuthiaCommentsModel.createCommentResponse`<br>`400`: `EleuthiaCommentsModel.badRequestError`<br>`401`: `EleuthiaCommentsModel.unauthorizedError`<br>`404`: `EleuthiaCommentsModel.notFoundError`<br>`422`: `EleuthiaCommentsModel.validationError` | `EleuthiaCommentsServ.createListComment` |
| `DELETE` | `/eleuthia/comments/:commentId/reply/:replyId` | Delete reply to comment strictly by reply ID | Eleuthia Comments | params: `EleuthiaCommentsModel.replyParam` | `200`: `EleuthiaCommentsModel.deleteReplyResponse`<br>`401`: `EleuthiaCommentsModel.unauthorizedError`<br>`403`: `EleuthiaCommentsModel.forbiddenError`<br>`404`: `EleuthiaCommentsModel.notFoundError`<br>`422`: `EleuthiaCommentsModel.validationError` | `EleuthiaCommentsServ.deleteReply` |
| `PATCH` | `/eleuthia/comments/:commentId/reply/:replyId` | Update reply to comment strictly by reply ID | Eleuthia Comments | params: `EleuthiaCommentsModel.replyParam`<br>body: `EleuthiaCommentsModel.createReplyBody` | `200`: `EleuthiaCommentsModel.createReplyResponse`<br>`400`: `EleuthiaCommentsModel.badRequestError`<br>`401`: `EleuthiaCommentsModel.unauthorizedError`<br>`403`: `EleuthiaCommentsModel.forbiddenError`<br>`404`: `EleuthiaCommentsModel.notFoundError`<br>`422`: `EleuthiaCommentsModel.validationError` | `EleuthiaCommentsServ.updateReply` |
| `POST` | `/eleuthia/comments/:commentId/reply` | Post owner reply to comment strictly by comment ID | Eleuthia Comments | params: `EleuthiaCommentsModel.commentParam`<br>body: `EleuthiaCommentsModel.createReplyBody` | `200`: `EleuthiaCommentsModel.createReplyResponse`<br>`400`: `EleuthiaCommentsModel.badRequestError`<br>`401`: `EleuthiaCommentsModel.unauthorizedError`<br>`403`: `EleuthiaCommentsModel.forbiddenError`<br>`404`: `EleuthiaCommentsModel.notFoundError`<br>`422`: `EleuthiaCommentsModel.validationError` | `EleuthiaCommentsServ.createReply` |
| `DELETE` | `/eleuthia/comments/:commentId` | Delete comment strictly by comment ID (UUID) | Eleuthia Comments | params: `EleuthiaCommentsModel.commentParam` | `200`: `EleuthiaCommentsModel.deleteCommentResponse`<br>`401`: `EleuthiaCommentsModel.unauthorizedError`<br>`403`: `EleuthiaCommentsModel.forbiddenError`<br>`404`: `EleuthiaCommentsModel.notFoundError`<br>`422`: `EleuthiaCommentsModel.validationError` | `EleuthiaCommentsServ.deleteComment` |

### `GET /eleuthia/comments/user/:userId` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaCommentsModel.userParam`, query: `EleuthiaCommentsModel.listCommentsQuery`
- **2.** `[Return]`  — `await EleuthiaCommentsServ.getProfileComments(params.userId, query)`

### `POST /eleuthia/comments/user/:userId` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaCommentsModel.userParam`, body: `EleuthiaCommentsModel.createCommentBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaCommentsServ.createProfileComment(user.id, params.userId, body)`

### `GET /eleuthia/comments/lists/:userId/:mediaType` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaCommentsModel.listUserParam`, query: `EleuthiaCommentsModel.listCommentsQuery`
- **2.** `[Return]`  — `await EleuthiaCommentsServ.getListComments(params.userId, params.mediaType, query)`

### `POST /eleuthia/comments/lists/:userId/:mediaType` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaCommentsModel.listUserParam`, body: `EleuthiaCommentsModel.createCommentBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaCommentsServ.createListComment(user.id, params.userId, params.mediaType, ...)`

### `DELETE /eleuthia/comments/:commentId/reply/:replyId` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaCommentsModel.replyParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaCommentsServ.deleteReply(user, params.commentId, params.replyId)`

### `PATCH /eleuthia/comments/:commentId/reply/:replyId` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaCommentsModel.replyParam`, body: `EleuthiaCommentsModel.createReplyBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaCommentsServ.updateReply(user, params.commentId, params.replyId, ...)`

### `POST /eleuthia/comments/:commentId/reply` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaCommentsModel.commentParam`, body: `EleuthiaCommentsModel.createReplyBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaCommentsServ.createReply(user.id, params.commentId, body)`

### `DELETE /eleuthia/comments/:commentId` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaCommentsModel.commentParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaCommentsServ.deleteComment(user, params.commentId)`

## Exported Types, Methods & Algorithms

### `const eleuthiaComments` (L6)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/comments/comments.model.ts` — `EleuthiaCommentsModel`
- [apps/eleuthia/comments/comments.serv.ts](./comments.serv.md) ([[apps/eleuthia/comments/comments.serv]]) — `EleuthiaCommentsServ`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/controllers.generated.ts](../../controllers.generated.md) ([[apps/controllers.generated]]) — `_ctrl_21`
