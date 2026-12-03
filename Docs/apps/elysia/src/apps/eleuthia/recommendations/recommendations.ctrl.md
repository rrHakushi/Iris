# recommendations.ctrl.ts

- **Source**: [`apps/eleuthia/recommendations/recommendations.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/recommendations/recommendations.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/eleuthia/recommendations/` | Submit media recommendation strictly by media IDs | Eleuthia Recommendations | body: `EleuthiaRecommendationsModel.submitBody` | `200`: `EleuthiaRecommendationsModel.submitResponse`<br>`400`: `EleuthiaRecommendationsModel.badRequestError`<br>`401`: `EleuthiaRecommendationsModel.unauthorizedError`<br>`422`: `EleuthiaRecommendationsModel.validationError` | `EleuthiaRecommendationsServ.submitRecommendation` |
| `GET` | `/eleuthia/recommendations/:type/:id` | Get recommendations for media strictly by media domain and ID (10 per page default) | Eleuthia Recommendations | params: `EleuthiaRecommendationsModel.mediaParam`<br>query: `EleuthiaRecommendationsModel.listRecommendationsQuery` | `200`: `EleuthiaRecommendationsModel.listRecommendationsResponse`<br>`400`: `EleuthiaRecommendationsModel.badRequestError`<br>`422`: `EleuthiaRecommendationsModel.validationError` | `EleuthiaRecommendationsServ.getMediaRecommendations` |
| `DELETE` | `/eleuthia/recommendations/:id` | Delete recommendation strictly by numerical recommendation ID | Eleuthia Recommendations | params: `EleuthiaRecommendationsModel.recommendationParam` | `200`: `EleuthiaRecommendationsModel.deleteResponse`<br>`401`: `EleuthiaRecommendationsModel.unauthorizedError`<br>`403`: `EleuthiaRecommendationsModel.forbiddenError`<br>`404`: `EleuthiaRecommendationsModel.notFoundError`<br>`422`: `EleuthiaRecommendationsModel.validationError` | `EleuthiaRecommendationsServ.deleteRecommendation` |
| `POST` | `/eleuthia/recommendations/:id/vote` | Vote on recommendation strictly by recommendation ID | Eleuthia Recommendations | params: `EleuthiaRecommendationsModel.recommendationParam`<br>body: `EleuthiaRecommendationsModel.voteBody` | `200`: `EleuthiaRecommendationsModel.voteResponse`<br>`400`: `EleuthiaRecommendationsModel.badRequestError`<br>`401`: `EleuthiaRecommendationsModel.unauthorizedError`<br>`404`: `EleuthiaRecommendationsModel.notFoundError`<br>`422`: `EleuthiaRecommendationsModel.validationError` | `EleuthiaRecommendationsServ.voteRecommendation` |

### `POST /eleuthia/recommendations/` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaRecommendationsModel.submitBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaRecommendationsServ.submitRecommendation(user.id, body)`

### `GET /eleuthia/recommendations/:type/:id` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaRecommendationsModel.mediaParam`, query: `EleuthiaRecommendationsModel.listRecommendationsQuery`
- **2.** `[Sequence]` Calls `userSession.getUser` and stores result as `currentUser`
- **3.** `[Return]`  — `await EleuthiaRecommendationsServ.getMediaRecommendations(params.type, params.id, query, ...)`

### `DELETE /eleuthia/recommendations/:id` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaRecommendationsModel.recommendationParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaRecommendationsServ.deleteRecommendation(user, params.id)`

### `POST /eleuthia/recommendations/:id/vote` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaRecommendationsModel.recommendationParam`, body: `EleuthiaRecommendationsModel.voteBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaRecommendationsServ.voteRecommendation(user.id, params.id, body.voteType)`

## Exported Types, Methods & Algorithms

### `const eleuthiaRecommendations` (L6)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/recommendations/recommendations.model.ts` — `EleuthiaRecommendationsModel`
- [apps/eleuthia/recommendations/recommendations.serv.ts](./recommendations.serv.md) ([[apps/eleuthia/recommendations/recommendations.serv]]) — `EleuthiaRecommendationsServ`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/controllers.generated.ts](../../controllers.generated.md) ([[apps/controllers.generated]]) — `_ctrl_33`
