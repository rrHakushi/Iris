# friends.ctrl.ts

- **Source**: [`apps/eleuthia/friends/friends.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/friends/friends.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/eleuthia/friends/` | Get paginated friends list for authenticated user (10 per page default) | Eleuthia Friends | query: `EleuthiaFriendsModel.listFriendsQuery` | `200`: `EleuthiaFriendsModel.listFriendsResponse`<br>`401`: `EleuthiaFriendsModel.unauthorizedError`<br>`422`: `EleuthiaFriendsModel.validationError` | `EleuthiaFriendsServ.listFriends` |
| `GET` | `/eleuthia/friends/requests` | Get pending incoming or outgoing friend requests (10 per page default) | Eleuthia Friends | query: `EleuthiaFriendsModel.listRequestsQuery` | `200`: `EleuthiaFriendsModel.listRequestsResponse`<br>`401`: `EleuthiaFriendsModel.unauthorizedError`<br>`422`: `EleuthiaFriendsModel.validationError` | `EleuthiaFriendsServ.listFriendRequests` |
| `POST` | `/eleuthia/friends/requests` | Send friend request strictly by target user ID (UUID) | Eleuthia Friends | body: `EleuthiaFriendsModel.sendRequestBody` | `200`: `EleuthiaFriendsModel.sendRequestResponse`<br>`400`: `EleuthiaFriendsModel.badRequestError`<br>`401`: `EleuthiaFriendsModel.unauthorizedError`<br>`404`: `EleuthiaFriendsModel.notFoundError`<br>`422`: `EleuthiaFriendsModel.validationError` | `EleuthiaFriendsServ.sendFriendRequest` |
| `POST` | `/eleuthia/friends/requests/:requestId/accept` | Accept incoming friend request by request ID | Eleuthia Friends | params: `EleuthiaFriendsModel.requestParam` | `200`: `EleuthiaFriendsModel.acceptRequestResponse`<br>`400`: `EleuthiaFriendsModel.badRequestError`<br>`401`: `EleuthiaFriendsModel.unauthorizedError`<br>`404`: `EleuthiaFriendsModel.notFoundError`<br>`422`: `EleuthiaFriendsModel.validationError` | `EleuthiaFriendsServ.acceptFriendRequest` |
| `POST` | `/eleuthia/friends/requests/:requestId/decline` | Decline incoming friend request by request ID | Eleuthia Friends | params: `EleuthiaFriendsModel.requestParam` | `200`: `EleuthiaFriendsModel.declineRequestResponse`<br>`401`: `EleuthiaFriendsModel.unauthorizedError`<br>`404`: `EleuthiaFriendsModel.notFoundError`<br>`422`: `EleuthiaFriendsModel.validationError` | `EleuthiaFriendsServ.declineFriendRequest` |
| `GET` | `/eleuthia/friends/media/:mediaType/:id` | Get friends tracking status and score for a specific media item | Eleuthia Friends | params: `EleuthiaFriendsModel.mediaTrackingParam` | `200`: `EleuthiaFriendsModel.mediaTrackingResponse`<br>`400`: `EleuthiaFriendsModel.badRequestError`<br>`401`: `EleuthiaFriendsModel.unauthorizedError`<br>`422`: `EleuthiaFriendsModel.validationError` | `EleuthiaFriendsServ.getFriendsMediaTracking` |
| `POST` | `/eleuthia/friends/recommend` | Recommend a media title directly to selected friends strictly by user IDs | Eleuthia Friends | body: `EleuthiaFriendsModel.recommendBody` | `200`: `EleuthiaFriendsModel.recommendResponse`<br>`400`: `EleuthiaFriendsModel.badRequestError`<br>`401`: `EleuthiaFriendsModel.unauthorizedError`<br>`422`: `EleuthiaFriendsModel.validationError` | `EleuthiaFriendsServ.recommendToFriends` |
| `DELETE` | `/eleuthia/friends/:friendId` | Remove bilateral friendship strictly by friend user ID (UUID) | Eleuthia Friends | params: `EleuthiaFriendsModel.friendParam` | `200`: `EleuthiaFriendsModel.deleteFriendResponse`<br>`401`: `EleuthiaFriendsModel.unauthorizedError`<br>`404`: `EleuthiaFriendsModel.notFoundError`<br>`422`: `EleuthiaFriendsModel.validationError` | `EleuthiaFriendsServ.removeFriend` |
| `PATCH` | `/eleuthia/friends/:friendId` | Update friendship settings (privacy, nickname) | Eleuthia Friends | params: `EleuthiaFriendsModel.friendParam`<br>body: `EleuthiaFriendsModel.updateFriendBody` | `200`: `EleuthiaFriendsModel.updateFriendResponse`<br>`401`: `EleuthiaFriendsModel.unauthorizedError`<br>`404`: `EleuthiaFriendsModel.notFoundError`<br>`422`: `EleuthiaFriendsModel.validationError` | `EleuthiaFriendsServ.updateFriend` |
| `POST` | `/eleuthia/friends/requests/:requestId/respond` | Respond to friend request (ACCEPT, DECLINE, or BLOCK) | Eleuthia Friends | params: `EleuthiaFriendsModel.requestParam`<br>body: `EleuthiaFriendsModel.respondRequestBody` | `200`: `EleuthiaFriendsModel.respondRequestResponse`<br>`400`: `EleuthiaFriendsModel.badRequestError`<br>`401`: `EleuthiaFriendsModel.unauthorizedError`<br>`404`: `EleuthiaFriendsModel.notFoundError`<br>`422`: `EleuthiaFriendsModel.validationError` | `EleuthiaFriendsServ.respondFriendRequest` |
| `DELETE` | `/eleuthia/friends/requests/:requestId` | Cancel outgoing pending friend request | Eleuthia Friends | params: `EleuthiaFriendsModel.requestParam` | `200`: `EleuthiaFriendsModel.cancelRequestResponse`<br>`401`: `EleuthiaFriendsModel.unauthorizedError`<br>`404`: `EleuthiaFriendsModel.notFoundError`<br>`422`: `EleuthiaFriendsModel.validationError` | `EleuthiaFriendsServ.cancelFriendRequest` |
| `POST` | `/eleuthia/friends/block` | Block a user by target user ID or username | Eleuthia Friends | body: `EleuthiaFriendsModel.blockUserBody` | `200`: `EleuthiaFriendsModel.blockUserResponse`<br>`400`: `EleuthiaFriendsModel.badRequestError`<br>`401`: `EleuthiaFriendsModel.unauthorizedError`<br>`404`: `EleuthiaFriendsModel.notFoundError`<br>`422`: `EleuthiaFriendsModel.validationError` | `EleuthiaFriendsServ.blockUser` |
| `DELETE` | `/eleuthia/friends/block/:blockId` | Unblock user by block ID or blocked user ID | Eleuthia Friends | params: `EleuthiaFriendsModel.blockParam` | `200`: `EleuthiaFriendsModel.unblockUserResponse`<br>`401`: `EleuthiaFriendsModel.unauthorizedError`<br>`404`: `EleuthiaFriendsModel.notFoundError`<br>`422`: `EleuthiaFriendsModel.validationError` | `EleuthiaFriendsServ.unblockUser` |

### `GET /eleuthia/friends/` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaFriendsModel.listFriendsQuery`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.listFriends(user.id, query)`

### `GET /eleuthia/friends/requests` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaFriendsModel.listRequestsQuery`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.listFriendRequests(user.id, query)`

### `POST /eleuthia/friends/requests` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaFriendsModel.sendRequestBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.sendFriendRequest(user.id, body)`

### `POST /eleuthia/friends/requests/:requestId/accept` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFriendsModel.requestParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.acceptFriendRequest(user.id, params.requestId)`

### `POST /eleuthia/friends/requests/:requestId/decline` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFriendsModel.requestParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.declineFriendRequest(user.id, params.requestId)`

### `GET /eleuthia/friends/media/:mediaType/:id` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFriendsModel.mediaTrackingParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.getFriendsMediaTracking(user.id, params.mediaType, Number(params.id))`

### `POST /eleuthia/friends/recommend` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaFriendsModel.recommendBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.recommendToFriends(user.id, body)`

### `DELETE /eleuthia/friends/:friendId` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFriendsModel.friendParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.removeFriend(user.id, params.friendId)`

### `PATCH /eleuthia/friends/:friendId` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFriendsModel.friendParam`, body: `EleuthiaFriendsModel.updateFriendBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.updateFriend(user.id, params.friendId, body)`

### `POST /eleuthia/friends/requests/:requestId/respond` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFriendsModel.requestParam`, body: `EleuthiaFriendsModel.respondRequestBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.respondFriendRequest(user.id, params.requestId, body.action)`

### `DELETE /eleuthia/friends/requests/:requestId` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFriendsModel.requestParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.cancelFriendRequest(user.id, params.requestId)`

### `POST /eleuthia/friends/block` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaFriendsModel.blockUserBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.blockUser(user.id, body)`

### `DELETE /eleuthia/friends/block/:blockId` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFriendsModel.blockParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.unblockUser(user.id, params.blockId)`

## Exported Types, Methods & Algorithms

### `const eleuthiaFriends` (L6)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/friends/friends.model.ts` — `EleuthiaFriendsModel`
- [apps/eleuthia/friends/friends.serv.ts](./friends.serv.md) ([[apps/eleuthia/friends/friends.serv]]) — `EleuthiaFriendsServ`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/controllers.generated.ts](../../controllers.generated.md) ([[apps/controllers.generated]]) — `_ctrl_26`
