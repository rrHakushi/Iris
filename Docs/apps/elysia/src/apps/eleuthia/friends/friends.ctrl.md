# friends.ctrl.ts

- **Source**: [`apps/eleuthia/friends/friends.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/friends/friends.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/eleuthia/friends/` | Get paginated friends list for authenticated user (10 per page default) | Eleuthia Friends | query: `EleuthiaFriendsModel.listFriendsQuery` | — | `EleuthiaFriendsServ.listFriends` |
| `GET` | `/eleuthia/friends/requests` | Get pending incoming or outgoing friend requests (10 per page default) | Eleuthia Friends | query: `EleuthiaFriendsModel.listRequestsQuery` | — | `EleuthiaFriendsServ.listFriendRequests` |
| `POST` | `/eleuthia/friends/requests` | Send friend request strictly by target user ID (UUID) | Eleuthia Friends | body: `EleuthiaFriendsModel.sendRequestBody` | — | `EleuthiaFriendsServ.sendFriendRequest` |
| `POST` | `/eleuthia/friends/requests/:requestId/accept` | Accept incoming friend request by request ID | Eleuthia Friends | params: `EleuthiaFriendsModel.requestParam` | — | `EleuthiaFriendsServ.acceptFriendRequest` |
| `POST` | `/eleuthia/friends/requests/:requestId/decline` | Decline incoming friend request by request ID | Eleuthia Friends | params: `EleuthiaFriendsModel.requestParam` | — | `EleuthiaFriendsServ.declineFriendRequest` |
| `GET` | `/eleuthia/friends/media/:mediaType/:id` | Get friends tracking status and score for a specific media item | Eleuthia Friends | params: `EleuthiaFriendsModel.mediaTrackingParam` | — | `EleuthiaFriendsServ.getFriendsMediaTracking` |
| `POST` | `/eleuthia/friends/recommend` | Recommend a media title directly to selected friends strictly by user IDs | Eleuthia Friends | body: `EleuthiaFriendsModel.recommendBody` | — | `EleuthiaFriendsServ.recommendToFriends` |
| `DELETE` | `/eleuthia/friends/:friendId` | Remove bilateral friendship strictly by friend user ID (UUID) | Eleuthia Friends | params: `EleuthiaFriendsModel.friendParam` | — | `EleuthiaFriendsServ.removeFriend` |
| `PATCH` | `/eleuthia/friends/:friendId` | Update friendship settings (privacy, nickname) | Eleuthia Friends | params: `EleuthiaFriendsModel.friendParam`<br>body: `EleuthiaFriendsModel.updateFriendBody` | — | `EleuthiaFriendsServ.updateFriend` |
| `POST` | `/eleuthia/friends/requests/:requestId/respond` | Respond to friend request (ACCEPT, DECLINE, or BLOCK) | Eleuthia Friends | params: `EleuthiaFriendsModel.requestParam`<br>body: `EleuthiaFriendsModel.respondRequestBody` | — | `EleuthiaFriendsServ.respondFriendRequest` |
| `DELETE` | `/eleuthia/friends/requests/:requestId` | Cancel outgoing pending friend request | Eleuthia Friends | params: `EleuthiaFriendsModel.requestParam` | — | `EleuthiaFriendsServ.cancelFriendRequest` |
| `POST` | `/eleuthia/friends/block` | Block a user by target user ID or username | Eleuthia Friends | body: `EleuthiaFriendsModel.blockUserBody` | — | `EleuthiaFriendsServ.blockUser` |
| `DELETE` | `/eleuthia/friends/block/:blockId` | Unblock user by block ID or blocked user ID | Eleuthia Friends | params: `EleuthiaFriendsModel.blockParam` | — | `EleuthiaFriendsServ.unblockUser` |

### `GET /eleuthia/friends/` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaFriendsModel.listFriendsQuery`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.listFriends(user.id, query)`

### `GET /eleuthia/friends/requests` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaFriendsModel.listRequestsQuery`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.listFriendRequests(user.id, query)`

### `POST /eleuthia/friends/requests` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaFriendsModel.sendRequestBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.sendFriendRequest(user.id, body)`

### `POST /eleuthia/friends/requests/:requestId/accept` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFriendsModel.requestParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.acceptFriendRequest(user.id, params.requestId)`

### `POST /eleuthia/friends/requests/:requestId/decline` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFriendsModel.requestParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.declineFriendRequest(user.id, params.requestId)`

### `GET /eleuthia/friends/media/:mediaType/:id` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFriendsModel.mediaTrackingParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.getFriendsMediaTracking(user.id, params.mediaType, Number(params.id))`

### `POST /eleuthia/friends/recommend` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaFriendsModel.recommendBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.recommendToFriends(user.id, body)`

### `DELETE /eleuthia/friends/:friendId` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFriendsModel.friendParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.removeFriend(user.id, params.friendId)`

### `PATCH /eleuthia/friends/:friendId` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFriendsModel.friendParam`, body: `EleuthiaFriendsModel.updateFriendBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.updateFriend(user.id, params.friendId, body)`

### `POST /eleuthia/friends/requests/:requestId/respond` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFriendsModel.requestParam`, body: `EleuthiaFriendsModel.respondRequestBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.respondFriendRequest(user.id, params.requestId, body.action)`

### `DELETE /eleuthia/friends/requests/:requestId` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFriendsModel.requestParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.cancelFriendRequest(user.id, params.requestId)`

### `POST /eleuthia/friends/block` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaFriendsModel.blockUserBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.blockUser(user.id, body)`

### `DELETE /eleuthia/friends/block/:blockId` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFriendsModel.blockParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFriendsServ.unblockUser(user.id, params.blockId)`

## Exported Types, Methods & Algorithms

### `const eleuthiaFriends` (L7)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../../constants.md) ([[constants]]) — `HTTP_STATUS`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/friends/friends.model.ts` — `EleuthiaFriendsModel`
- [apps/eleuthia/friends/friends.serv.ts](./friends.serv.md) ([[apps/eleuthia/friends/friends.serv]]) — `EleuthiaFriendsServ`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/index.ts](../../index.md) ([[apps/index]]) — `eleuthiaFriends`
