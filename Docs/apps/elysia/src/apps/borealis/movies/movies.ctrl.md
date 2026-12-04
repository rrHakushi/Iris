# movies.ctrl.ts

- **Source**: [`apps/borealis/movies/movies.ctrl.ts`](../../../../../../../apps/elysia/src/apps/borealis/movies/movies.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | Get movie catalog | Borealis - Movies | query: `BorealisMoviesModel.catalogQuery` | — | `BorealisMoviesServ.getCatalog` |
| `GET` | `/filters` | Get movie catalog filters | Borealis - Movies | — | — | `BorealisMoviesServ.getFilters` |
| `GET` | `/:movieId` | Get movie overview | Borealis - Movies | params: `BorealisMoviesModel.param` | — | `BorealisMoviesServ.getById` |
| `POST` | `/:movieId/refresh` | Refresh movie metadata | Borealis - Movies | params: `BorealisMoviesModel.param` | — | `BorealisMoviesServ.refresh` |
| `GET` | `/:movieId/similar` | Get similar movies | Borealis - Movies | params: `BorealisMoviesModel.param`<br>query: `BorealisMoviesModel.similarQuery` | — | `BorealisMoviesServ.getSimilar` |
| `GET` | `/:movieId/characters` | Get movie characters | Borealis - Movies | params: `BorealisMoviesModel.param` | — | `BorealisMoviesServ.getCharacters` |
| `GET` | `/:movieId/staff` | Get movie staff | Borealis - Movies | params: `BorealisMoviesModel.param` | — | `BorealisMoviesServ.getStaff` |
| `GET` | `/:movieId/images` | Get movie images | Borealis - Movies | params: `BorealisMoviesModel.param` | — | `BorealisMoviesServ.getImages` |
| `GET` | `/:movieId/stats` | Get movie statistics | Borealis - Movies | params: `BorealisMoviesModel.param` | — | `BorealisMoviesServ.getStats` |
| `GET` | `/:movieId/friends` | Get friends tracking movie | Borealis - Movies | params: `BorealisMoviesModel.param` | — | `BorealisMoviesServ.getFriends` |
| `GET` | `/:movieId/people` | Get public people tracking movie | Borealis - Movies | params: `BorealisMoviesModel.param`<br>query: `BorealisMoviesModel.peopleQuery` | — | `BorealisMoviesServ.getPeople` |
| `GET` | `/:movieId/recommendations` | Get movie recommendations | Borealis - Movies | params: `BorealisMoviesModel.param` | — | `BorealisMoviesServ.getRecommendations` |

### `GET /` (L8)
Retrieves paginated movie catalog with cursor or page, supporting comprehensive multi-field filtering.

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `BorealisMoviesModel.catalogQuery`
- **2.** `[Return]`  — `await BorealisMoviesServ.getCatalog(query)`

### `GET /filters` (L8)
Returns available filter facets and value counts for movie catalog.

- **1.** `[Return]`  — `await BorealisMoviesServ.getFilters()`

### `GET /:movieId` (L8)
Retrieves complete metadata overview for a movie by ID.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisMoviesModel.param`
- **2.** `[Return]`  — `await BorealisMoviesServ.getById(movieId)`

### `POST /:movieId/refresh` (L8)
Enqueues background metadata refresh from external sources.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisMoviesModel.param`
- **2.** `[Sequence]` Calls `userSession.requireUser`
- **3.** `[Return]`  — `await BorealisMoviesServ.refresh(movieId)`

### `GET /:movieId/similar` (L89)
Retrieves algorithmic similarity recommendations (default 24 items).

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisMoviesModel.param`, query: `BorealisMoviesModel.similarQuery`
- **2.** `[Return]`  — `await BorealisMoviesServ.getSimilar(movieId, query?.limit)`

### `GET /:movieId/characters` (L89)
Retrieves character cast members and actors.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisMoviesModel.param`
- **2.** `[Return]`  — `await BorealisMoviesServ.getCharacters(movieId)`

### `GET /:movieId/staff` (L89)
Retrieves directors, writers, and production credits.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisMoviesModel.param`
- **2.** `[Return]`  — `await BorealisMoviesServ.getStaff(movieId)`

### `GET /:movieId/images` (L153)
Retrieves poster, backdrop, and image gallery.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisMoviesModel.param`
- **2.** `[Return]`  — `await BorealisMoviesServ.getImages(movieId)`

### `GET /:movieId/stats` (L153)
Retrieves score distribution, status counts, and aggregate metrics.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisMoviesModel.param`
- **2.** `[Return]`  — `await BorealisMoviesServ.getStats(movieId)`

### `GET /:movieId/friends` (L153)
Retrieves friends tracking status (primary/secondary progress are null for movies).

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisMoviesModel.param`
- **2.** `[Sequence]` Calls `userSession.getUser` and stores result as `user`
- **3.** `[Return]`  — `await BorealisMoviesServ.getFriends(movieId, user?.id)`

### `GET /:movieId/people` (L153)
Retrieves paginated public user list entries for this movie.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisMoviesModel.param`, query: `BorealisMoviesModel.peopleQuery`
- **2.** `[Return]`  — `await BorealisMoviesServ.getPeople(movieId, query)`

### `GET /:movieId/recommendations` (L238)
Retrieves user community recommendations.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisMoviesModel.param`
- **2.** `[Return]`  — `await BorealisMoviesServ.getRecommendations(movieId)`

## Exported Types, Methods & Algorithms

### `const borealisMovies` (L261)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../../constants.md) ([[constants]]) — `HTTP_STATUS`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/borealis/movies/movies.model.ts` — `BorealisMoviesModel`
- [apps/borealis/movies/movies.serv.ts](./movies.serv.md) ([[apps/borealis/movies/movies.serv]]) — `BorealisMoviesServ`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/index.ts](../../index.md) ([[apps/index]]) — `borealisMovies`
