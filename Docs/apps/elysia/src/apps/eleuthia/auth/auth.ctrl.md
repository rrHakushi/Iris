# auth.ctrl.ts

- **Source**: [`apps/eleuthia/auth/auth.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/auth/auth.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/eleuthia/auth/login` | User login (JWT / session) | Eleuthia Auth | body: `EleuthiaAuthModel.loginBody` | — | `EleuthiaAuthServ.login` |
| `POST` | `/eleuthia/auth/logout` | User logout (clears session cookie) | Eleuthia Auth | — | — | — |
| `POST` | `/eleuthia/auth/register` | User registration | Eleuthia Auth | body: `EleuthiaAuthModel.registerBody` | — | `EleuthiaAuthServ.register` |
| `POST` | `/eleuthia/auth/password/change` | Change user password | Eleuthia Auth | body: `EleuthiaAuthModel.changePasswordBody` | — | `EleuthiaAuthServ.changePassword` |
| `POST` | `/eleuthia/auth/password/forgot` | Request password reset email | Eleuthia Auth | body: `EleuthiaAuthModel.forgotPasswordBody` | — | `EleuthiaAuthServ.forgotPassword` |
| `POST` | `/eleuthia/auth/password/reset` | Reset password with token | Eleuthia Auth | body: `EleuthiaAuthModel.resetPasswordBody` | — | `EleuthiaAuthServ.resetPassword` |

### `POST /eleuthia/auth/login` (L10)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaAuthModel.loginBody`
- **2.** `[Sequence]` Calls `EleuthiaAuthServ.login` and stores result as `response`
- **3.** `[If]` `response.token && sessionCookie`
  - **3.1.** `[Sequence]` Calls `getDomainConfig` and stores result as `{ isSecure, cookieDomain }`
  - **3.2.** `[Sequence]` Calls `sessionCookie.set`
- **4.** `[Return]`  — `response`

### `POST /eleuthia/auth/logout` (L10)

- **1.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Logged out successfully"
  }
  ```

### `POST /eleuthia/auth/register` (L10)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaAuthModel.registerBody`
- **2.** `[If]` `!isAccountCreationAllowed()`
  - **2.1.** `[Error]` Throws `Forbidden` (HTTP 403) — 'Account creation is disabled'
- **3.** `[Return]`  — `await EleuthiaAuthServ.register(body)`

### `POST /eleuthia/auth/password/change` (L10)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaAuthModel.changePasswordBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaAuthServ.changePassword(user.id, body)`

### `POST /eleuthia/auth/password/forgot` (L10)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaAuthModel.forgotPasswordBody`
- **2.** `[Return]`  — `await EleuthiaAuthServ.forgotPassword(body)`

### `POST /eleuthia/auth/password/reset` (L10)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaAuthModel.resetPasswordBody`
- **2.** `[Return]`  — `await EleuthiaAuthServ.resetPassword(body)`

## Exported Types, Methods & Algorithms

### `const eleuthiaAuth` (L10)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../../constants.md) ([[constants]]) — `TIME`, `HTTP_STATUS`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- [core/utils/iris-config.ts](../../../core/utils/iris-config.md) ([[core/utils/iris-config]]) — `isAccountCreationAllowed`
- [core/errors/http-errors.ts](../../../core/errors/http-errors.md) ([[core/errors/http-errors]]) — `Forbidden`
- `apps/eleuthia/auth/auth.model.ts` — `EleuthiaAuthModel`
- [apps/eleuthia/auth/auth.serv.ts](./auth.serv.md) ([[apps/eleuthia/auth/auth.serv]]) — `EleuthiaAuthServ`
- [core/utils/domain.ts](../../../core/utils/domain.md) ([[core/utils/domain]]) — `getDomainConfig`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/index.ts](../../index.md) ([[apps/index]]) — `eleuthiaAuth`
