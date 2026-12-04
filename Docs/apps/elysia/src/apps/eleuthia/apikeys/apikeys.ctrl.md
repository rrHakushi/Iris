# apikeys.ctrl.ts

- **Source**: [`apps/eleuthia/apikeys/apikeys.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/apikeys/apikeys.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/eleuthia/auth/apikeys` | Get all API keys (10 per page) | Eleuthia API Keys | query: `EleuthiaApiKeysModel.listQuery` | — | `EleuthiaApiKeysServ.listKeys` |
| `POST` | `/eleuthia/auth/apikeys` | Create API key | Eleuthia API Keys | body: `EleuthiaApiKeysModel.createBody` | — | `EleuthiaApiKeysServ.createKey` |
| `PATCH` | `/eleuthia/auth/apikeys/:keyId` | Update API key | Eleuthia API Keys | params: `EleuthiaApiKeysModel.keyParams`<br>body: `EleuthiaApiKeysModel.updateBody` | — | `EleuthiaApiKeysServ.updateKey` |
| `DELETE` | `/eleuthia/auth/apikeys/:keyId` | Delete API key | Eleuthia API Keys | params: `EleuthiaApiKeysModel.keyParams` | — | `EleuthiaApiKeysServ.deleteKey` |
| `POST` | `/eleuthia/auth/apikeys/:keyId/regenerate` | Regenerate API key | Eleuthia API Keys | params: `EleuthiaApiKeysModel.keyParams` | — | `EleuthiaApiKeysServ.regenerateKey` |

### `GET /eleuthia/auth/apikeys` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaApiKeysModel.listQuery`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaApiKeysServ.listKeys(user.id, query)`

### `POST /eleuthia/auth/apikeys` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaApiKeysModel.createBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaApiKeysServ.createKey(user.id, body)`

### `PATCH /eleuthia/auth/apikeys/:keyId` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaApiKeysModel.keyParams`, body: `EleuthiaApiKeysModel.updateBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaApiKeysServ.updateKey(user.id, keyId, body)`

### `DELETE /eleuthia/auth/apikeys/:keyId` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaApiKeysModel.keyParams`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaApiKeysServ.deleteKey(user.id, keyId)`

### `POST /eleuthia/auth/apikeys/:keyId/regenerate` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaApiKeysModel.keyParams`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaApiKeysServ.regenerateKey(user.id, keyId)`

## Exported Types, Methods & Algorithms

### `const eleuthiaApiKeys` (L7)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../../constants.md) ([[constants]]) — `HTTP_STATUS`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/apikeys/apikeys.model.ts` — `EleuthiaApiKeysModel`
- [apps/eleuthia/apikeys/apikeys.serv.ts](./apikeys.serv.md) ([[apps/eleuthia/apikeys/apikeys.serv]]) — `EleuthiaApiKeysServ`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/index.ts](../../index.md) ([[apps/index]]) — `eleuthiaApiKeys`
