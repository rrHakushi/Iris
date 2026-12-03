# apikeys.ctrl.ts

- **Source**: [`apps/eleuthia/apikeys/apikeys.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/apikeys/apikeys.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/eleuthia/auth/apikeys` | Get all API keys (10 per page) | Eleuthia API Keys | query: `EleuthiaApiKeysModel.listQuery` | `200`: `EleuthiaApiKeysModel.listResponse`<br>`401`: `EleuthiaApiKeysModel.unauthorizedError`<br>`422`: `EleuthiaApiKeysModel.validationError` | `EleuthiaApiKeysServ.listKeys` |
| `POST` | `/eleuthia/auth/apikeys` | Create API key | Eleuthia API Keys | body: `EleuthiaApiKeysModel.createBody` | `200`: `EleuthiaApiKeysModel.createResponse`<br>`400`: `EleuthiaApiKeysModel.badRequestError`<br>`401`: `EleuthiaApiKeysModel.unauthorizedError`<br>`422`: `EleuthiaApiKeysModel.validationError` | `EleuthiaApiKeysServ.createKey` |
| `PATCH` | `/eleuthia/auth/apikeys/:keyId` | Update API key | Eleuthia API Keys | params: `EleuthiaApiKeysModel.keyParams`<br>body: `EleuthiaApiKeysModel.updateBody` | `200`: `EleuthiaApiKeysModel.updateResponse`<br>`400`: `EleuthiaApiKeysModel.badRequestError`<br>`401`: `EleuthiaApiKeysModel.unauthorizedError`<br>`404`: `EleuthiaApiKeysModel.notFoundError`<br>`422`: `EleuthiaApiKeysModel.validationError` | `EleuthiaApiKeysServ.updateKey` |
| `DELETE` | `/eleuthia/auth/apikeys/:keyId` | Delete API key | Eleuthia API Keys | params: `EleuthiaApiKeysModel.keyParams` | `200`: `EleuthiaApiKeysModel.deleteResponse`<br>`401`: `EleuthiaApiKeysModel.unauthorizedError`<br>`404`: `EleuthiaApiKeysModel.notFoundError`<br>`422`: `EleuthiaApiKeysModel.validationError` | `EleuthiaApiKeysServ.deleteKey` |
| `POST` | `/eleuthia/auth/apikeys/:keyId/regenerate` | Regenerate API key | Eleuthia API Keys | params: `EleuthiaApiKeysModel.keyParams` | `200`: `EleuthiaApiKeysModel.regenerateResponse`<br>`401`: `EleuthiaApiKeysModel.unauthorizedError`<br>`404`: `EleuthiaApiKeysModel.notFoundError`<br>`422`: `EleuthiaApiKeysModel.validationError` | `EleuthiaApiKeysServ.regenerateKey` |

### `GET /eleuthia/auth/apikeys` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaApiKeysModel.listQuery`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaApiKeysServ.listKeys(user.id, query)`

### `POST /eleuthia/auth/apikeys` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaApiKeysModel.createBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaApiKeysServ.createKey(user.id, body)`

### `PATCH /eleuthia/auth/apikeys/:keyId` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaApiKeysModel.keyParams`, body: `EleuthiaApiKeysModel.updateBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaApiKeysServ.updateKey(user.id, keyId, body)`

### `DELETE /eleuthia/auth/apikeys/:keyId` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaApiKeysModel.keyParams`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaApiKeysServ.deleteKey(user.id, keyId)`

### `POST /eleuthia/auth/apikeys/:keyId/regenerate` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaApiKeysModel.keyParams`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaApiKeysServ.regenerateKey(user.id, keyId)`

## Exported Types, Methods & Algorithms

### `const eleuthiaApiKeys` (L6)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/apikeys/apikeys.model.ts` — `EleuthiaApiKeysModel`
- [apps/eleuthia/apikeys/apikeys.serv.ts](./apikeys.serv.md) ([[apps/eleuthia/apikeys/apikeys.serv]]) — `EleuthiaApiKeysServ`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/controllers.generated.ts](../../controllers.generated.md) ([[apps/controllers.generated]]) — `_ctrl_18`
