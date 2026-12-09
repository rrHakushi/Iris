# passkeys.ctrl.ts

- **Source**: [`apps/eleuthia/passkeys/passkeys.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/passkeys/passkeys.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/eleuthia/auth/twofactor/passkeys` | Get all passkeys (10 per page) | Eleuthia Passkeys | query: `EleuthiaPasskeysModel.listQuery` | — | `EleuthiaPasskeysServ.listPasskeys` |
| `POST` | `/eleuthia/auth/twofactor/passkeys` | Create new passkey registration challenge | Eleuthia Passkeys | — | — | `EleuthiaPasskeysServ.createRegistrationChallenge` |
| `POST` | `/eleuthia/auth/twofactor/passkeys/login` | Generate passkey authentication/login challenge | Eleuthia Passkeys | body: `EleuthiaPasskeysModel.loginBody` | — | `EleuthiaPasskeysServ.createLoginChallenge` |
| `POST` | `/eleuthia/auth/twofactor/passkeys/login/verify` | Verify passkey authentication assertion for passwordless login | Eleuthia Passkeys | body: `EleuthiaPasskeysModel.verifyLoginBody` | — | `EleuthiaPasskeysServ.verifyLogin` |
| `POST` | `/eleuthia/auth/twofactor/passkeys/verify` | Verify passkey registration | Eleuthia Passkeys | body: `EleuthiaPasskeysModel.verifyBody` | — | `EleuthiaPasskeysServ.verifyRegistration` |
| `DELETE` | `/eleuthia/auth/twofactor/passkeys/:passkeyId` | Delete passkey | Eleuthia Passkeys | params: `EleuthiaPasskeysModel.passkeyParams` | — | `EleuthiaPasskeysServ.deletePasskey` |

### `GET /eleuthia/auth/twofactor/passkeys` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaPasskeysModel.listQuery`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaPasskeysServ.listPasskeys(user.id, query)`

### `POST /eleuthia/auth/twofactor/passkeys` (L8)

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[Return]`  — `await EleuthiaPasskeysServ.createRegistrationChallenge(user.id, request)`

### `POST /eleuthia/auth/twofactor/passkeys/login` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaPasskeysModel.loginBody`
- **2.** `[Return]`  — `await EleuthiaPasskeysServ.createLoginChallenge(body ?? undefined, request)`

### `POST /eleuthia/auth/twofactor/passkeys/login/verify` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaPasskeysModel.verifyLoginBody`
- **2.** `[Sequence]` Calls `EleuthiaPasskeysServ.verifyLogin` and stores result as `res`
- **3.** `[If]` `res.token && sessionCookie`
  - **3.1.** `[Sequence]` Calls `getDomainConfig` and stores result as `{ isSecure, cookieDomain }`
  - **3.2.** `[Sequence]` Calls `sessionCookie.set`
- **4.** `[Return]`  — `res`

### `POST /eleuthia/auth/twofactor/passkeys/verify` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaPasskeysModel.verifyBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaPasskeysServ.verifyRegistration(user.id, body, request)`

### `DELETE /eleuthia/auth/twofactor/passkeys/:passkeyId` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaPasskeysModel.passkeyParams`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaPasskeysServ.deletePasskey(user.id, passkeyId)`

## Exported Types, Methods & Algorithms

### `const eleuthiaPasskeys` (L8)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../../constants.md) ([[constants]]) — `TIME`, `HTTP_STATUS`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/passkeys/passkeys.model.ts` — `EleuthiaPasskeysModel`
- [apps/eleuthia/passkeys/passkeys.serv.ts](./passkeys.serv.md) ([[apps/eleuthia/passkeys/passkeys.serv]]) — `EleuthiaPasskeysServ`
- [core/utils/domain.ts](../../../core/utils/domain.md) ([[core/utils/domain]]) — `getDomainConfig`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/index.ts](../../index.md) ([[apps/index]]) — `eleuthiaPasskeys`
