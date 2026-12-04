# books.ctrl.ts

- **Source**: [`apps/borealis/books/books.ctrl.ts`](../../../../../../../apps/elysia/src/apps/borealis/books/books.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | Get books catalog | Borealis - Books | query: `BorealisBooksModel.catalogQuery` | — | `BorealisBooksServ.getCatalog` |
| `GET` | `/filters` | Get available book catalog filters | Borealis - Books | — | — | `BorealisBooksServ.getFilters` |
| `GET` | `/:bookId` | Get book overview by ID | Borealis - Books | params: `BorealisBooksModel.param` | — | `BorealisBooksServ.getById` |
| `POST` | `/:bookId/refresh` | Refresh book from external providers | Borealis - Books | params: `BorealisBooksModel.param` | — | `BorealisBooksServ.refresh` |
| `GET` | `/:bookId/similar` | Get similar books | Borealis - Books | params: `BorealisBooksModel.param` | — | `BorealisBooksServ.getSimilar` |
| `GET` | `/:bookId/characters` | Get characters for book | Borealis - Books | params: `BorealisBooksModel.param` | — | `BorealisBooksServ.getCharacters` |
| `GET` | `/:bookId/staff` | Get staff for book | Borealis - Books | params: `BorealisBooksModel.param` | — | `BorealisBooksServ.getStaff` |
| `GET` | `/:bookId/images` | Get images for book | Borealis - Books | params: `BorealisBooksModel.param` | — | `BorealisBooksServ.getImages` |
| `GET` | `/:bookId/stats` | Get book statistics | Borealis - Books | params: `BorealisBooksModel.param` | — | `BorealisBooksServ.getStats` |
| `GET` | `/:bookId/friends` | Get friends tracking this book | Borealis - Books | params: `BorealisBooksModel.param` | — | `BorealisBooksServ.getFriends` |
| `GET` | `/:bookId/people` | Get all public users tracking this book | Borealis - Books | params: `BorealisBooksModel.param`<br>query: `BorealisBooksModel.peopleQuery` | — | `BorealisBooksServ.getPeople` |
| `GET` | `/:bookId/recommendations` | Get recommendations for this book | Borealis - Books | params: `BorealisBooksModel.param` | — | `BorealisBooksServ.getRecommendations` |

### `GET /` (L8)
Returns 50 books per page with cursor or page pagination and filtering.

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `BorealisBooksModel.catalogQuery`
- **2.** `[Return]`  — `await BorealisBooksServ.getCatalog(query)`

### `GET /filters` (L8)
Returns all available filters with counts for books.

- **1.** `[Return]`  — `await BorealisBooksServ.getFilters()`

### `GET /:bookId` (L8)
Retrieves overview metadata and characters for a book.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisBooksModel.param`
- **2.** `[Return]`  — `await BorealisBooksServ.getById(bookId)`

### `POST /:bookId/refresh` (L8)
Syncs or enqueues a background refresh for this book.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisBooksModel.param`
- **2.** `[Return]`  — `await BorealisBooksServ.refresh(bookId)`

### `GET /:bookId/similar` (L92)
Returns up to 24 similar books based on shared genres.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisBooksModel.param`
- **2.** `[Return]`  — `await BorealisBooksServ.getSimilar(bookId)`

### `GET /:bookId/characters` (L92)
Returns all characters associated with this book.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisBooksModel.param`
- **2.** `[Return]`  — `await BorealisBooksServ.getCharacters(bookId)`

### `GET /:bookId/staff` (L92)
Returns all staff members associated with this book.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisBooksModel.param`
- **2.** `[Return]`  — `await BorealisBooksServ.getStaff(bookId)`

### `GET /:bookId/images` (L159)
Returns cover, banner, and extra images for this book.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisBooksModel.param`
- **2.** `[Return]`  — `await BorealisBooksServ.getImages(bookId)`

### `GET /:bookId/stats` (L159)
Returns score and status distributions, favorites, and popularity.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisBooksModel.param`
- **2.** `[Return]`  — `await BorealisBooksServ.getStats(bookId)`

### `GET /:bookId/friends` (L159)
Returns public list entries for accepted friends tracking this book.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisBooksModel.param`
- **2.** `[Sequence]` Calls `userSession.getUser` and stores result as `user`
- **3.** `[Return]`  — `await BorealisBooksServ.getFriends(bookId, user?.id)`

### `GET /:bookId/people` (L159)
Paginated list of users tracking this book with primary and secondary progress.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisBooksModel.param`, query: `BorealisBooksModel.peopleQuery`
- **2.** `[Return]`  — `await BorealisBooksServ.getPeople(bookId, query)`

### `GET /:bookId/recommendations` (L249)
Returns community recommendations for this book.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `BorealisBooksModel.param`
- **2.** `[Return]`  — `await BorealisBooksServ.getRecommendations(bookId)`

## Exported Types, Methods & Algorithms

### `const borealisBooks` (L272)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../../constants.md) ([[constants]]) — `HTTP_STATUS`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/borealis/books/books.model.ts` — `BorealisBooksModel`
- [apps/borealis/books/books.serv.ts](./books.serv.md) ([[apps/borealis/books/books.serv]]) — `BorealisBooksServ`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/index.ts](../../index.md) ([[apps/index]]) — `borealisBooks`
