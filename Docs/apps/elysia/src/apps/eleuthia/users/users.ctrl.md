# users.ctrl.ts

- **Source**: [`apps/eleuthia/users/users.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/users/users.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/eleuthia/users/` | Search and list public users (10 per page default) | Eleuthia Users | query: `EleuthiaUsersModel.listUsersQuery` | — | `EleuthiaUsersServ.listUsers` |
| `GET` | `/eleuthia/users/me` | Return full account information for authenticated user | Eleuthia Users | — | — | `EleuthiaUsersServ.getMe` |
| `PATCH` | `/eleuthia/users/me` | Update account info, profile customization, settings, and assets for authenticated user | Eleuthia Users | body: `EleuthiaUsersModel.updateMeBody` | — | `EleuthiaUsersServ.updateMe` |
| `POST` | `/eleuthia/users/me/assets` | Upload user profile asset (avatar, banner, frame, nameplate) to storage | Eleuthia Users | body: `EleuthiaUsersModel.uploadAssetBody` | — | `EleuthiaUsersServ.uploadAsset` |
| `DELETE` | `/eleuthia/users/me/assets` | Delete user profile asset from storage | Eleuthia Users | body: `EleuthiaUsersModel.deleteAssetBody` | — | `EleuthiaUsersServ.deleteAsset` |
| `DELETE` | `/eleuthia/users/activity/:id` | Delete user activity log item by activity ID | Eleuthia Users | params: `EleuthiaUsersModel.activityItemParam` | — | `EleuthiaUsersServ.deleteActivity` |
| `POST` | `/eleuthia/users/:userId/block` | Block a target user strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam` | — | `EleuthiaUsersServ.blockUser` |
| `POST` | `/eleuthia/users/:userId/unblock` | Unblock a target user strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam` | — | `EleuthiaUsersServ.unblockUser` |
| `GET` | `/eleuthia/users/:userId/friendship` | Get friendship & social relationship status with target user by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam` | — | `EleuthiaUsersServ.getFriendshipStatus` |
| `GET` | `/eleuthia/users/:userId/assets` | Get public user assets (avatar, banner, decor) strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam` | — | `EleuthiaUsersServ.getUserAssets` |
| `GET` | `/eleuthia/users/:userId/badges` | Get user unlocked badges mapped with full metadata strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam` | — | `EleuthiaUsersServ.getUserBadges` |
| `POST` | `/eleuthia/users/:userId/badges/evaluate` | Evaluate and award eligible badge achievements for user by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam` | — | `EleuthiaUsersServ.evaluateBadges` |
| `GET` | `/eleuthia/users/:userId/activity/:category` | Get user activity feed filtered by category strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.activityCategoryParam`<br>query: `EleuthiaUsersModel.activityPaginationQuery` | — | `EleuthiaUsersServ.getUserActivityByCategory` |
| `GET` | `/eleuthia/users/:userId/activity` | Get user full activity stream (10 per page default) strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam`<br>query: `EleuthiaUsersModel.activityPaginationQuery` | — | `EleuthiaUsersServ.getUserActivity` |
| `GET` | `/eleuthia/users/:userId/favorites/all` | Get all user favorites in all categories at once strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam`<br>query: `EleuthiaUsersModel.allFavoritesQuery` | — | `EleuthiaUsersServ.getAllUserFavorites` |
| `GET` | `/eleuthia/users/:userId/favorites/:category` | Get user favorites filtered by category strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.favoritesCategoryParam`<br>query: `EleuthiaUsersModel.activityPaginationQuery` | — | `EleuthiaUsersServ.getUserFavoritesByCategory` |
| `GET` | `/eleuthia/users/:userId/favorites` | Get user favorites (10 per page default) strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam`<br>query: `EleuthiaUsersModel.activityPaginationQuery` | — | `EleuthiaUsersServ.getUserFavorites` |
| `GET` | `/eleuthia/users/:userId` | Get public user profile information strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam` | — | `EleuthiaUsersServ.getUserProfile` |
| `GET` | `/eleuthia/users/:userId/friends` | Get public friends list of target user strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam`<br>query: `EleuthiaFriendsModel.listFriendsQuery` | — | `EleuthiaUsersServ.getUserFriends` |

### `GET /eleuthia/users/` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaUsersModel.listUsersQuery`
- **2.** `[Return]`  — `await EleuthiaUsersServ.listUsers(query)`

### `GET /eleuthia/users/me` (L8)

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getMe(user.id)`

### `PATCH /eleuthia/users/me` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaUsersModel.updateMeBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaUsersServ.updateMe(user.id, body)`

### `POST /eleuthia/users/me/assets` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaUsersModel.uploadAssetBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaUsersServ.uploadAsset(user.id, body)`

### `DELETE /eleuthia/users/me/assets` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaUsersModel.deleteAssetBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaUsersServ.deleteAsset(user.id, body.key)`

### `DELETE /eleuthia/users/activity/:id` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.activityItemParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaUsersServ.deleteActivity(user.id, user.permissions, params.id)`

### `POST /eleuthia/users/:userId/block` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaUsersServ.blockUser(user.id, params.userId)`

### `POST /eleuthia/users/:userId/unblock` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaUsersServ.unblockUser(user.id, params.userId)`

### `GET /eleuthia/users/:userId/friendship` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaUsersServ.getFriendshipStatus(user.id, params.userId)`

### `GET /eleuthia/users/:userId/assets` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getUserAssets(params.userId)`

### `GET /eleuthia/users/:userId/badges` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getUserBadges(params.userId)`

### `POST /eleuthia/users/:userId/badges/evaluate` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaUsersServ.evaluateBadges({ id: user.id, permissions: user.permissions }, params.userId)`

### `GET /eleuthia/users/:userId/activity/:category` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.activityCategoryParam`, query: `EleuthiaUsersModel.activityPaginationQuery`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getUserActivityByCategory(params.userId, params.category, query, ...)`

### `GET /eleuthia/users/:userId/activity` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`, query: `EleuthiaUsersModel.activityPaginationQuery`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getUserActivity(params.userId, query, userSession.getUser())`

### `GET /eleuthia/users/:userId/favorites/all` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`, query: `EleuthiaUsersModel.allFavoritesQuery`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getAllUserFavorites(params.userId, query)`

### `GET /eleuthia/users/:userId/favorites/:category` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.favoritesCategoryParam`, query: `EleuthiaUsersModel.activityPaginationQuery`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getUserFavoritesByCategory(params.userId, params.category, query)`

### `GET /eleuthia/users/:userId/favorites` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`, query: `EleuthiaUsersModel.activityPaginationQuery`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getUserFavorites(params.userId, query)`

### `GET /eleuthia/users/:userId` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getUserProfile(params.userId, userSession.user?.id)`

### `GET /eleuthia/users/:userId/friends` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`, query: `EleuthiaFriendsModel.listFriendsQuery`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getUserFriends(params.userId, query, userSession.user?.id)`

## Exported Types, Methods & Algorithms

### `const eleuthiaUsers` (L8)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../../constants.md) ([[constants]]) — `HTTP_STATUS`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/users/users.model.ts` — `EleuthiaUsersModel`
- `apps/eleuthia/friends/friends.model.ts` — `EleuthiaFriendsModel`
- [apps/eleuthia/users/users.serv.ts](./users.serv.md) ([[apps/eleuthia/users/users.serv]]) — `EleuthiaUsersServ`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/index.ts](../../index.md) ([[apps/index]]) — `eleuthiaUsers`
