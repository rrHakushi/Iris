# totp.ctrl.ts

- **Source**: [`apps/eleuthia/totp/totp.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/totp/totp.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/eleuthia/auth/twofactor/totp/setup` | Setup TOTP authenticator app | Eleuthia Two-Factor TOTP | — | `200`: `EleuthiaTotpModel.setupResponse`<br>`401`: `EleuthiaTotpModel.unauthorizedError`<br>`404`: `EleuthiaTotpModel.notFoundError` | `EleuthiaTotpServ.setupTotp` |
| `POST` | `/eleuthia/auth/twofactor/totp/verify` | Verify TOTP token | Eleuthia Two-Factor TOTP | body: `EleuthiaTotpModel.verifyBody` | `200`: `EleuthiaTotpModel.verifyResponse`<br>`400`: `EleuthiaTotpModel.badRequestError`<br>`401`: `EleuthiaTotpModel.unauthorizedError`<br>`404`: `EleuthiaTotpModel.notFoundError`<br>`422`: `EleuthiaTotpModel.validationError` | `EleuthiaTotpServ.verifyTotp` |
| `DELETE` | `/eleuthia/auth/twofactor/totp` | Remove TOTP authenticator | Eleuthia Two-Factor TOTP | body: `EleuthiaTotpModel.deleteBody` | `200`: `EleuthiaTotpModel.deleteResponse`<br>`400`: `EleuthiaTotpModel.badRequestError`<br>`401`: `EleuthiaTotpModel.unauthorizedError`<br>`404`: `EleuthiaTotpModel.notFoundError`<br>`422`: `EleuthiaTotpModel.validationError` | `EleuthiaTotpServ.deleteTotp` |

### `POST /eleuthia/auth/twofactor/totp/setup` (L7)

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[Return]`  — `await EleuthiaTotpServ.setupTotp(user.id)`

### `POST /eleuthia/auth/twofactor/totp/verify` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaTotpModel.verifyBody`
- **2.** `[Sequence]` Calls `EleuthiaTotpServ.verifyTotp` and stores result as `res`
- **3.** `[If]` `res.token && sessionCookie`
  - **3.1.** `[Sequence]` Calls `getDomainConfig` and stores result as `{ isSecure, cookieDomain }`
  - **3.2.** `[Sequence]` Calls `sessionCookie.set`
- **4.** `[Return]`  — `res`

### `DELETE /eleuthia/auth/twofactor/totp` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaTotpModel.deleteBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaTotpServ.deleteTotp(user.id, body)`

## Exported Types, Methods & Algorithms

### `const eleuthiaTotp` (L7)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/totp/totp.model.ts` — `EleuthiaTotpModel`
- [apps/eleuthia/totp/totp.serv.ts](./totp.serv.md) ([[apps/eleuthia/totp/totp.serv]]) — `EleuthiaTotpServ`
- [core/utils/domain.ts](../../../core/utils/domain.md) ([[core/utils/domain]]) — `getDomainConfig`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/controllers.generated.ts](../../controllers.generated.md) ([[apps/controllers.generated]]) — `_ctrl_33`
