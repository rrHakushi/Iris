# email-2fa.ctrl.ts

- **Source**: [`apps/eleuthia/email-2fa/email-2fa.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/email-2fa/email-2fa.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/eleuthia/auth/twofactor/email/setup` | Setup 2FA email | Eleuthia Two-Factor Email | — | `200`: `EleuthiaEmail2faModel.setupResponse`<br>`400`: `EleuthiaEmail2faModel.badRequestError`<br>`401`: `EleuthiaEmail2faModel.unauthorizedError`<br>`404`: `EleuthiaEmail2faModel.notFoundError`<br>`429`: `EleuthiaEmail2faModel.tooManyRequestsError` | `EleuthiaEmail2faServ.setupEmail2fa` |
| `POST` | `/eleuthia/auth/twofactor/email/send` | Send 2FA verification email | Eleuthia Two-Factor Email | body: `EleuthiaEmail2faModel.sendBody` | `200`: `EleuthiaEmail2faModel.sendResponse`<br>`400`: `EleuthiaEmail2faModel.badRequestError`<br>`401`: `EleuthiaEmail2faModel.unauthorizedError`<br>`404`: `EleuthiaEmail2faModel.notFoundError`<br>`422`: `EleuthiaEmail2faModel.validationError`<br>`429`: `EleuthiaEmail2faModel.tooManyRequestsError` | `EleuthiaEmail2faServ.sendEmail2fa` |
| `POST` | `/eleuthia/auth/twofactor/email/verify` | Verify 2FA email code | Eleuthia Two-Factor Email | body: `EleuthiaEmail2faModel.verifyBody` | `200`: `EleuthiaEmail2faModel.verifyResponse`<br>`400`: `EleuthiaEmail2faModel.badRequestError`<br>`401`: `EleuthiaEmail2faModel.unauthorizedError`<br>`404`: `EleuthiaEmail2faModel.notFoundError`<br>`422`: `EleuthiaEmail2faModel.validationError` | `EleuthiaEmail2faServ.verifyEmail2fa` |
| `DELETE` | `/eleuthia/auth/twofactor/email` | Remove 2FA email | Eleuthia Two-Factor Email | body: `EleuthiaEmail2faModel.deleteBody` | `200`: `EleuthiaEmail2faModel.deleteResponse`<br>`400`: `EleuthiaEmail2faModel.badRequestError`<br>`401`: `EleuthiaEmail2faModel.unauthorizedError`<br>`404`: `EleuthiaEmail2faModel.notFoundError`<br>`422`: `EleuthiaEmail2faModel.validationError` | `EleuthiaEmail2faServ.deleteEmail2fa` |

### `POST /eleuthia/auth/twofactor/email/setup` (L7)
Initiates two-factor email verification by sending a 6-digit confirmation code to the user registered email address.

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[Return]`  — `await EleuthiaEmail2faServ.setupEmail2fa(user.id)`

### `POST /eleuthia/auth/twofactor/email/send` (L7)
Dispatches a 2FA verification email for either an active login challenge (via mfaTicket) or an authenticated setup resend.

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaEmail2faModel.sendBody`
- **2.** `[Sequence]` Calls `userSession.getUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaEmail2faServ.sendEmail2fa(user?.id, body)`

### `POST /eleuthia/auth/twofactor/email/verify` (L7)
Verifies a 6-digit email verification code to either complete Email 2FA setup or authenticate a login session.

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaEmail2faModel.verifyBody`
- **2.** `[Sequence]` Calls `userSession.getUser` and stores result as `user`
- **3.** `[Sequence]` Calls `EleuthiaEmail2faServ.verifyEmail2fa` and stores result as `res`
- **4.** `[If]` `res.token && sessionCookie`
  - **4.1.** `[Sequence]` Calls `getDomainConfig` and stores result as `{ isSecure, cookieDomain }`
  - **4.2.** `[Sequence]` Calls `sessionCookie.set`
- **5.** `[Return]`  — `res`

### `DELETE /eleuthia/auth/twofactor/email` (L7)
Disables Email two-factor authentication on the authenticated account.

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaEmail2faModel.deleteBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaEmail2faServ.deleteEmail2fa(user.id, body)`

## Exported Types, Methods & Algorithms

### `const eleuthiaEmail2fa` (L7)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/email-2fa/email-2fa.model.ts` — `EleuthiaEmail2faModel`
- [apps/eleuthia/email-2fa/email-2fa.serv.ts](./email-2fa.serv.md) ([[apps/eleuthia/email-2fa/email-2fa.serv]]) — `EleuthiaEmail2faServ`
- [core/utils/domain.ts](../../../core/utils/domain.md) ([[core/utils/domain]]) — `getDomainConfig`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/controllers.generated.ts](../../controllers.generated.md) ([[apps/controllers.generated]]) — `_ctrl_23`
