# qc.ctrl.ts

- **Source**: [`apps/eleuthia/qc/qc.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/qc/qc.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/eleuthia/auth/qc/generate` | Generate quick connect session/code | Eleuthia Quick Connect | body: `EleuthiaQcModel.generateBody` | `200`: `EleuthiaQcModel.generateResponse`<br>`422`: `EleuthiaQcModel.validationError` | `EleuthiaQcServ.generateSession` |
| `POST` | `/eleuthia/auth/qc/approve` | Approve quick connect login | Eleuthia Quick Connect | body: `EleuthiaQcModel.approveBody` | `200`: `EleuthiaQcModel.approveResponse`<br>`400`: `EleuthiaQcModel.badRequestError`<br>`401`: `EleuthiaQcModel.unauthorizedError`<br>`422`: `EleuthiaQcModel.validationError` | `EleuthiaQcServ.approveSession` |
| `GET` | `/eleuthia/auth/qc/status` | Get quick connect session status | Eleuthia Quick Connect | query: `EleuthiaQcModel.statusQuery` | `200`: `EleuthiaQcModel.statusResponse`<br>`422`: `EleuthiaQcModel.validationError` | `EleuthiaQcServ.checkStatus` |

### `POST /eleuthia/auth/qc/generate` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaQcModel.generateBody`
- **2.** `[Return]`  — `await EleuthiaQcServ.generateSession(body)`

### `POST /eleuthia/auth/qc/approve` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaQcModel.approveBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaQcServ.approveSession(user.id, body)`

### `GET /eleuthia/auth/qc/status` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaQcModel.statusQuery`
- **2.** `[Sequence]` Calls `EleuthiaQcServ.checkStatus` and stores result as `res`
- **3.** `[If]` `res.status === 'approved' && res.token && sessionCookie`
  - **3.1.** `[Sequence]` Calls `getDomainConfig` and stores result as `{ isSecure, cookieDomain }`
  - **3.2.** `[Sequence]` Calls `sessionCookie.set`
- **4.** `[Return]`  — `res`

## Exported Types, Methods & Algorithms

### `const eleuthiaQc` (L7)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/qc/qc.model.ts` — `EleuthiaQcModel`
- [apps/eleuthia/qc/qc.serv.ts](./qc.serv.md) ([[apps/eleuthia/qc/qc.serv]]) — `EleuthiaQcServ`
- [core/utils/domain.ts](../../../core/utils/domain.md) ([[core/utils/domain]]) — `getDomainConfig`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/controllers.generated.ts](../../controllers.generated.md) ([[apps/controllers.generated]]) — `_ctrl_32`
