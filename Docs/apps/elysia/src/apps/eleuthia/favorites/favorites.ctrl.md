# favorites.ctrl.ts

- **Source**: [`apps/eleuthia/favorites/favorites.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/favorites/favorites.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/eleuthia/favorites/all` | Get all user favorites in all categories at once | Eleuthia Favorites | query: `EleuthiaUsersModel.allFavoritesQuery` | — | `EleuthiaUsersServ.getAllUserFavorites` |
| `POST` | `/eleuthia/favorites/` | Add media or entity to user favorites strictly by IDs | Eleuthia Favorites | body: `EleuthiaFavoritesModel.addFavoriteBody` | — | `EleuthiaFavoritesServ.addFavorite` |
| `GET` | `/eleuthia/favorites/:category/:targetId` | Check if target is in user favorites strictly by category and target ID | Eleuthia Favorites | params: `EleuthiaFavoritesModel.favoriteParam` | — | `EleuthiaFavoritesServ.checkFavorite` |
| `DELETE` | `/eleuthia/favorites/:category/:targetId` | Remove target from user favorites strictly by category and target ID | Eleuthia Favorites | params: `EleuthiaFavoritesModel.favoriteParam` | — | `EleuthiaFavoritesServ.removeFavorite` |

### `GET /eleuthia/favorites/all` (L9)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaUsersModel.allFavoritesQuery`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaUsersServ.getAllUserFavorites(user.id, query)`

### `POST /eleuthia/favorites/` (L9)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaFavoritesModel.addFavoriteBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFavoritesServ.addFavorite(user.id, body)`

### `GET /eleuthia/favorites/:category/:targetId` (L9)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFavoritesModel.favoriteParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFavoritesServ.checkFavorite(user.id, params.category, params.targetId)`

### `DELETE /eleuthia/favorites/:category/:targetId` (L9)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaFavoritesModel.favoriteParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaFavoritesServ.removeFavorite(user.id, params.category, params.targetId)`

## Exported Types, Methods & Algorithms

### `const eleuthiaFavorites` (L9)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../../constants.md) ([[constants]]) — `HTTP_STATUS`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/favorites/favorites.model.ts` — `EleuthiaFavoritesModel`
- `apps/eleuthia/users/users.model.ts` — `EleuthiaUsersModel`
- [apps/eleuthia/favorites/favorites.serv.ts](./favorites.serv.md) ([[apps/eleuthia/favorites/favorites.serv]]) — `EleuthiaFavoritesServ`
- [apps/eleuthia/users/users.serv.ts](../users/users.serv.md) ([[apps/eleuthia/users/users.serv]]) — `EleuthiaUsersServ`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/index.ts](../../index.md) ([[apps/index]]) — `eleuthiaFavorites`
