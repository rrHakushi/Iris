# other.ctrl.ts

- **Source**: [`apps/borealis/other/other.ctrl.ts`](../../../../../../../apps/elysia/src/apps/borealis/other/other.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | Get public custom items catalog | Borealis - Other | query: `BorealisOtherModel.catalogQuery` | — | `BorealisOtherServ.getCatalog` |
| `GET` | `/filters` | Get catalog filters for custom items | Borealis - Other | — | — | `BorealisOtherServ.getFilters` |
| `GET` | `/taxonomy` | Get shared genres and tags for autocomplete | Borealis - Other | — | — | `BorealisOtherServ.getTaxonomy` |
| `GET` | `/my-items` | Get items created by current user | Borealis - Other | — | — | `BorealisOtherServ.getMyItems` |
| `POST` | `/upload` | Upload cover, banner, or gallery image for a custom item | Borealis - Other | body: `BorealisOtherModel.uploadBody` | — | `BorealisOtherServ.uploadAsset` |
| `POST` | `/` | Create a new custom item | Borealis - Other | body: `BorealisOtherModel.createBody` | — | `BorealisOtherServ.createItem` |
| `GET` | `/:otherId` | Get custom item by ID | Borealis - Other | params: `BorealisOtherModel.otherParam` | — | `BorealisOtherServ.getItem` |
| `PATCH` | `/:otherId` | Update custom item | Borealis - Other | params: `BorealisOtherModel.otherParam`<br>body: `BorealisOtherModel.updateBody` | — | `BorealisOtherServ.updateItem` |
| `PUT` | `/:otherId` | Update custom item (PUT alias) | Borealis - Other | params: `BorealisOtherModel.otherParam`<br>body: `BorealisOtherModel.updateBody` | — | `BorealisOtherServ.updateItem` |
| `DELETE` | `/:otherId` | Delete custom item | Borealis - Other | params: `BorealisOtherModel.otherParam` | — | `BorealisOtherServ.deleteItem` |
| `POST` | `/:otherId/fork` | Fork a custom item into a personal private copy | Borealis - Other | params: `BorealisOtherModel.otherParam` | — | `BorealisOtherServ.forkItem` |
| `GET` | `/:otherId/similar` | Get similar published custom items | Borealis - Other | params: `BorealisOtherModel.otherParam`<br>query: `BorealisOtherModel.similarQuery` | — | `BorealisOtherServ.getSimilar` |
| `GET` | `/:otherId/relations` | Get one-way media relations | Borealis - Other | params: `BorealisOtherModel.otherParam` | — | `BorealisOtherServ.getRelations` |
| `GET` | `/:otherId/characters` | Get linked characters | Borealis - Other | params: `BorealisOtherModel.otherParam` | — | `BorealisOtherServ.getCharacters` |
| `GET` | `/:otherId/staff` | Get linked staff | Borealis - Other | params: `BorealisOtherModel.otherParam` | — | `BorealisOtherServ.getStaff` |
| `GET` | `/:otherId/episodes` | Get custom item episodes | Borealis - Other | params: `BorealisOtherModel.otherParam` | — | `BorealisOtherServ.getEpisodes` |
| `GET` | `/:otherId/seasons` | Get custom item seasons | Borealis - Other | params: `BorealisOtherModel.otherParam` | — | `BorealisOtherServ.getSeasons` |
| `GET` | `/:otherId/images` | Get custom item images | Borealis - Other | params: `BorealisOtherModel.otherParam` | — | `BorealisOtherServ.getImages` |
| `GET` | `/:otherId/stats` | Get stats for this custom item | Borealis - Other | params: `BorealisOtherModel.otherParam` | — | `BorealisOtherServ.getStats` |
| `GET` | `/:otherId/friends` | Get friends tracking this custom item | Borealis - Other | params: `BorealisOtherModel.otherParam`<br>query: `BorealisOtherModel.friendsQuery` | — | `BorealisOtherServ.getFriends` |
| `GET` | `/:otherId/people` | Get all public users tracking this custom item | Borealis - Other | params: `BorealisOtherModel.otherParam`<br>query: `BorealisOtherModel.peopleQuery` | — | `BorealisOtherServ.getPeople` |
| `GET` | `/:otherId/recommendations` | Get recommendations for this custom item | Borealis - Other | params: `BorealisOtherModel.otherParam` | — | `BorealisOtherServ.getRecommendations` |

### `GET /` (L10)
Returns 50 published custom items per page with cursor/page pagination.

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `BorealisOtherModel.catalogQuery`
- **2.** `[Return]`  — `await BorealisOtherServ.getCatalog(query)`

### `GET /filters` (L10)
Returns available formats, statuses, genres, tags, years, and seasons.

- **1.** `[Return]`  — `await BorealisOtherServ.getFilters()`

### `GET /taxonomy` (L10)
Returns existing Genre and Tag entries for the Other item editor.

- **1.** `[Return]`  — `await BorealisOtherServ.getTaxonomy()`

### `GET /my-items` (L10)
Returns all custom items created by the authenticated user.

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[Return]`  — `await BorealisOtherServ.getMyItems(user.id)`

### `POST /upload` (L10)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `BorealisOtherModel.uploadBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await BorealisOtherServ.uploadAsset(user.id, body.file, body.type)`

### `POST /` (L103)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `BorealisOtherModel.createBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Sequence]` Calls `hasPermission` and stores result as `isAdmin`
- **4.** `[Return]`  — `await BorealisOtherServ.createItem(user.id, body, isAdmin)`

### `GET /:otherId` (L103)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisOtherModel.otherParam`
- **2.** `[Sequence]` Calls `userSession.getUser` and stores result as `user`
- **3.** `[Sequence]` Define `isAdmin`
  ```typescript
  const isAdmin = user ? hasPermission(user.permissions, IRISFlags.ADMINISTRATOR) : false
  ```
- **4.** `[Return]`  — `await BorealisOtherServ.getItem(otherId, user?.id, isAdmin)`

### `PATCH /:otherId` (L103)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisOtherModel.otherParam`, body: `BorealisOtherModel.updateBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Sequence]` Calls `hasPermission` and stores result as `isAdmin`
- **4.** `[Return]`  — `await BorealisOtherServ.updateItem(user.id, otherId, body, ...)`

### `PUT /:otherId` (L103)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisOtherModel.otherParam`, body: `BorealisOtherModel.updateBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Sequence]` Calls `hasPermission` and stores result as `isAdmin`
- **4.** `[Return]`  — `await BorealisOtherServ.updateItem(user.id, otherId, body, ...)`

### `DELETE /:otherId` (L103)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisOtherModel.otherParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Sequence]` Calls `hasPermission` and stores result as `isAdmin`
- **4.** `[Return]`  — `await BorealisOtherServ.deleteItem(user.id, otherId, isAdmin)`

### `POST /:otherId/fork` (L103)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisOtherModel.otherParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Sequence]` Calls `hasPermission` and stores result as `isAdmin`
- **4.** `[Return]`  — `await BorealisOtherServ.forkItem(user.id, otherId, isAdmin)`

### `GET /:otherId/similar` (L237)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisOtherModel.otherParam`, query: `BorealisOtherModel.similarQuery`
- **2.** `[Return]`  — `await BorealisOtherServ.getSimilar(otherId, query.limit ?? BOREALIS_LIMITS.SIMILAR_DEFAULT)`

### `GET /:otherId/relations` (L237)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisOtherModel.otherParam`
- **2.** `[Return]`  — `await BorealisOtherServ.getRelations(otherId)`

### `GET /:otherId/characters` (L237)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisOtherModel.otherParam`
- **2.** `[Return]`  — `await BorealisOtherServ.getCharacters(otherId)`

### `GET /:otherId/staff` (L237)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisOtherModel.otherParam`
- **2.** `[Return]`  — `await BorealisOtherServ.getStaff(otherId)`

### `GET /:otherId/episodes` (L237)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisOtherModel.otherParam`
- **2.** `[Return]`  — `await BorealisOtherServ.getEpisodes(otherId)`

### `GET /:otherId/seasons` (L237)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisOtherModel.otherParam`
- **2.** `[Return]`  — `await BorealisOtherServ.getSeasons(otherId)`

### `GET /:otherId/images` (L237)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisOtherModel.otherParam`
- **2.** `[Return]`  — `await BorealisOtherServ.getImages(otherId)`

### `GET /:otherId/stats` (L358)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisOtherModel.otherParam`
- **2.** `[Return]`  — `await BorealisOtherServ.getStats(otherId)`

### `GET /:otherId/friends` (L358)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisOtherModel.otherParam`, query: `BorealisOtherModel.friendsQuery`
- **2.** `[Sequence]` Calls `userSession.getUser` and stores result as `user`
- **3.** `[Return]`  — `await BorealisOtherServ.getFriends(otherId, user?.id, query)`

### `GET /:otherId/people` (L358)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisOtherModel.otherParam`, query: `BorealisOtherModel.peopleQuery`
- **2.** `[Return]`  — `await BorealisOtherServ.getPeople(otherId, query)`

### `GET /:otherId/recommendations` (L358)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisOtherModel.otherParam`
- **2.** `[Return]`  — `await BorealisOtherServ.getRecommendations(otherId)`

## Exported Types, Methods & Algorithms

### `const borealisOther` (L436)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/borealis/constants.ts](../constants.md) ([[apps/borealis/constants]]) — `BOREALIS_LIMITS`
- [constants.ts](../../../constants.md) ([[constants]]) — `HTTP_STATUS`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/borealis/other/other.model.ts` — `BorealisOtherModel`
- [apps/borealis/other/other.serv.ts](./other.serv.md) ([[apps/borealis/other/other.serv]]) — `BorealisOtherServ`

### External / Workspace Packages
- `elysia` — `Elysia`
- `@NamelessLiberty/permissions` — `hasPermission`, `IRISFlags`

### Called By / Imported By
- [apps/index.ts](../../index.md) ([[apps/index]]) — `borealisOther`
