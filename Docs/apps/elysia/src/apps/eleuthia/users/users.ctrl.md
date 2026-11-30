# users.ctrl.ts

- **Source**: [`apps/eleuthia/users/users.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/users/users.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/eleuthia/users/` | Search and list public users (10 per page default) | Eleuthia Users | query: `EleuthiaUsersModel.listUsersQuery` | `200`: `EleuthiaUsersModel.listUsersResponse`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.listUsers` |
| `GET` | `/eleuthia/users/me` | Return full account information for authenticated user | Eleuthia Users | — | `200`: `EleuthiaUsersModel.currentUserResponse`<br>`401`: `EleuthiaUsersModel.unauthorizedError`<br>`404`: `EleuthiaUsersModel.notFoundError` | `EleuthiaUsersServ.getMe` |
| `PATCH` | `/eleuthia/users/me` | Update account info, profile customization, settings, and assets for authenticated user | Eleuthia Users | body: `EleuthiaUsersModel.updateMeBody` | `200`: `EleuthiaUsersModel.updateMeResponse`<br>`400`: `EleuthiaUsersModel.badRequestError`<br>`401`: `EleuthiaUsersModel.unauthorizedError`<br>`404`: `EleuthiaUsersModel.notFoundError`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.updateMe` |
| `POST` | `/eleuthia/users/me/assets` | Upload user profile asset (avatar, banner, frame, nameplate) to storage | Eleuthia Users | body: `EleuthiaUsersModel.uploadAssetBody` | `200`: `EleuthiaUsersModel.uploadAssetResponse`<br>`400`: `EleuthiaUsersModel.badRequestError`<br>`401`: `EleuthiaUsersModel.unauthorizedError`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.uploadAsset` |
| `DELETE` | `/eleuthia/users/me/assets` | Delete user profile asset from storage | Eleuthia Users | body: `EleuthiaUsersModel.deleteAssetBody` | `200`: `EleuthiaUsersModel.deleteAssetResponse`<br>`401`: `EleuthiaUsersModel.unauthorizedError`<br>`403`: `EleuthiaUsersModel.forbiddenError`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.deleteAsset` |
| `DELETE` | `/eleuthia/users/activity/:id` | Delete user activity log item by activity ID | Eleuthia Users | params: `EleuthiaUsersModel.activityItemParam` | `200`: `EleuthiaUsersModel.deleteActivityResponse`<br>`401`: `EleuthiaUsersModel.unauthorizedError`<br>`403`: `EleuthiaUsersModel.forbiddenError`<br>`404`: `EleuthiaUsersModel.notFoundError`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.deleteActivity` |
| `POST` | `/eleuthia/users/:userId/block` | Block a target user strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam` | `200`: `EleuthiaUsersModel.blockUserResponse`<br>`400`: `EleuthiaUsersModel.badRequestError`<br>`401`: `EleuthiaUsersModel.unauthorizedError`<br>`404`: `EleuthiaUsersModel.notFoundError`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.blockUser` |
| `POST` | `/eleuthia/users/:userId/unblock` | Unblock a target user strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam` | `200`: `EleuthiaUsersModel.unblockUserResponse`<br>`401`: `EleuthiaUsersModel.unauthorizedError`<br>`404`: `EleuthiaUsersModel.notFoundError`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.unblockUser` |
| `GET` | `/eleuthia/users/:userId/friendship` | Get friendship & social relationship status with target user by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam` | `200`: `EleuthiaUsersModel.friendshipResponse`<br>`401`: `EleuthiaUsersModel.unauthorizedError`<br>`404`: `EleuthiaUsersModel.notFoundError`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.getFriendshipStatus` |
| `GET` | `/eleuthia/users/:userId/assets` | Get public user assets (avatar, banner, decor) strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam` | `200`: `EleuthiaUsersModel.userAssetsResponse`<br>`404`: `EleuthiaUsersModel.notFoundError`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.getUserAssets` |
| `GET` | `/eleuthia/users/:userId/badges` | Get user unlocked badges mapped with full metadata strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam` | `200`: `EleuthiaUsersModel.userBadgesResponse`<br>`404`: `EleuthiaUsersModel.notFoundError`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.getUserBadges` |
| `POST` | `/eleuthia/users/:userId/badges/evaluate` | Evaluate and award eligible badge achievements for user by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam` | `200`: `EleuthiaUsersModel.evaluateBadgesResponse`<br>`401`: `EleuthiaUsersModel.unauthorizedError`<br>`403`: `EleuthiaUsersModel.forbiddenError`<br>`404`: `EleuthiaUsersModel.notFoundError`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.evaluateBadges` |
| `GET` | `/eleuthia/users/:userId/activity/:category` | Get user activity feed filtered by category strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.activityCategoryParam`<br>query: `EleuthiaUsersModel.activityPaginationQuery` | `200`: `EleuthiaUsersModel.activityResponse`<br>`400`: `EleuthiaUsersModel.badRequestError`<br>`404`: `EleuthiaUsersModel.notFoundError`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.getUserActivityByCategory` |
| `GET` | `/eleuthia/users/:userId/activity` | Get user full activity stream (10 per page default) strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam`<br>query: `EleuthiaUsersModel.activityPaginationQuery` | `200`: `EleuthiaUsersModel.activityResponse`<br>`404`: `EleuthiaUsersModel.notFoundError`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.getUserActivity` |
| `GET` | `/eleuthia/users/:userId/favorites/all` | Get all user favorites in all categories at once strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam`<br>query: `EleuthiaUsersModel.allFavoritesQuery` | `200`: `EleuthiaUsersModel.allFavoritesResponse`<br>`400`: `EleuthiaUsersModel.badRequestError`<br>`404`: `EleuthiaUsersModel.notFoundError`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.getAllUserFavorites` |
| `GET` | `/eleuthia/users/:userId/favorites/:category` | Get user favorites filtered by category strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.favoritesCategoryParam`<br>query: `EleuthiaUsersModel.activityPaginationQuery` | `200`: `EleuthiaUsersModel.favoritesResponse`<br>`400`: `EleuthiaUsersModel.badRequestError`<br>`404`: `EleuthiaUsersModel.notFoundError`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.getUserFavoritesByCategory` |
| `GET` | `/eleuthia/users/:userId/favorites` | Get user favorites (10 per page default) strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam`<br>query: `EleuthiaUsersModel.activityPaginationQuery` | `200`: `EleuthiaUsersModel.favoritesResponse`<br>`404`: `EleuthiaUsersModel.notFoundError`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.getUserFavorites` |
| `GET` | `/eleuthia/users/:userId` | Get public user profile information strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam` | `200`: `EleuthiaUsersModel.userProfileResponse`<br>`404`: `EleuthiaUsersModel.notFoundError`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.getUserProfile` |
| `GET` | `/eleuthia/users/:userId/friends` | Get public friends list of target user strictly by user ID | Eleuthia Users | params: `EleuthiaUsersModel.userParam`<br>query: `EleuthiaFriendsModel.listFriendsQuery` | `200`: `EleuthiaFriendsModel.listFriendsResponse`<br>`404`: `EleuthiaUsersModel.notFoundError`<br>`422`: `EleuthiaUsersModel.validationError` | `EleuthiaUsersServ.getUserFriends` |

### `GET /eleuthia/users/` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaUsersModel.listUsersQuery`
- **2.** `[Return]`  — `await EleuthiaUsersServ.listUsers(query)`

### `GET /eleuthia/users/me` (L7)

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getMe(user.id)`

### `PATCH /eleuthia/users/me` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaUsersModel.updateMeBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaUsersServ.updateMe(user.id, body)`

### `POST /eleuthia/users/me/assets` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaUsersModel.uploadAssetBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaUsersServ.uploadAsset(user.id, body)`

### `DELETE /eleuthia/users/me/assets` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaUsersModel.deleteAssetBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaUsersServ.deleteAsset(user.id, body.key)`

### `DELETE /eleuthia/users/activity/:id` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.activityItemParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaUsersServ.deleteActivity(user.id, user.permissions, params.id)`

### `POST /eleuthia/users/:userId/block` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaUsersServ.blockUser(user.id, params.userId)`

### `POST /eleuthia/users/:userId/unblock` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaUsersServ.unblockUser(user.id, params.userId)`

### `GET /eleuthia/users/:userId/friendship` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaUsersServ.getFriendshipStatus(user.id, params.userId)`

### `GET /eleuthia/users/:userId/assets` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getUserAssets(params.userId)`

### `GET /eleuthia/users/:userId/badges` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getUserBadges(params.userId)`

### `POST /eleuthia/users/:userId/badges/evaluate` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaUsersServ.evaluateBadges({ id: user.id, permissions: user.permissions }, params.userId)`

### `GET /eleuthia/users/:userId/activity/:category` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.activityCategoryParam`, query: `EleuthiaUsersModel.activityPaginationQuery`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getUserActivityByCategory(params.userId, params.category, query, ...)`

### `GET /eleuthia/users/:userId/activity` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`, query: `EleuthiaUsersModel.activityPaginationQuery`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getUserActivity(params.userId, query, userSession.getUser())`

### `GET /eleuthia/users/:userId/favorites/all` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`, query: `EleuthiaUsersModel.allFavoritesQuery`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getAllUserFavorites(params.userId, query)`

### `GET /eleuthia/users/:userId/favorites/:category` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.favoritesCategoryParam`, query: `EleuthiaUsersModel.activityPaginationQuery`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getUserFavoritesByCategory(params.userId, params.category, query)`

### `GET /eleuthia/users/:userId/favorites` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`, query: `EleuthiaUsersModel.activityPaginationQuery`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getUserFavorites(params.userId, query)`

### `GET /eleuthia/users/:userId` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getUserProfile(params.userId, userSession.user?.id)`

### `GET /eleuthia/users/:userId/friends` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaUsersModel.userParam`, query: `EleuthiaFriendsModel.listFriendsQuery`
- **2.** `[Return]`  — `await EleuthiaUsersServ.getUserFriends(params.userId, query, userSession.user?.id)`

## Exported Types, Methods & Algorithms

### `const eleuthiaUsers` (L7)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/users/users.model.ts` — `EleuthiaUsersModel`
- `apps/eleuthia/friends/friends.model.ts` — `EleuthiaFriendsModel`
- [apps/eleuthia/users/users.serv.ts](./users.serv.md) ([[apps/eleuthia/users/users.serv]]) — `EleuthiaUsersServ`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/controllers.generated.ts](../../controllers.generated.md) ([[apps/controllers.generated]]) — `_ctrl_34`
