# backupcodes.ctrl.ts

- **Source**: [`apps/eleuthia/backupcodes/backupcodes.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/backupcodes/backupcodes.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/eleuthia/auth/twofactor/backupcodes/generate` | Generate initial backup codes | Eleuthia Two-Factor Backup Codes | — | — | `EleuthiaBackupCodesServ.generateCodes` |
| `POST` | `/eleuthia/auth/twofactor/backupcodes/regenerate` | Regenerate backup codes | Eleuthia Two-Factor Backup Codes | — | — | `EleuthiaBackupCodesServ.regenerateCodes` |
| `POST` | `/eleuthia/auth/twofactor/backupcodes/verify` | Verify backup code | Eleuthia Two-Factor Backup Codes | body: `EleuthiaBackupCodesModel.verifyBody` | — | `EleuthiaBackupCodesServ.verifyCode` |

### `POST /eleuthia/auth/twofactor/backupcodes/generate` (L8)

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[Return]`  — `await EleuthiaBackupCodesServ.generateCodes(user.id)`

### `POST /eleuthia/auth/twofactor/backupcodes/regenerate` (L8)

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[Return]`  — `await EleuthiaBackupCodesServ.regenerateCodes(user.id)`

### `POST /eleuthia/auth/twofactor/backupcodes/verify` (L8)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaBackupCodesModel.verifyBody`
- **2.** `[Sequence]` Calls `EleuthiaBackupCodesServ.verifyCode` and stores result as `res`
- **3.** `[If]` `res.token && sessionCookie`
  - **3.1.** `[Sequence]` Calls `getDomainConfig` and stores result as `{ isSecure, cookieDomain }`
  - **3.2.** `[Sequence]` Calls `sessionCookie.set`
- **4.** `[Return]`  — `res`

## Exported Types, Methods & Algorithms

### `const eleuthiaBackupCodes` (L8)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../../constants.md) ([[constants]]) — `TIME`, `HTTP_STATUS`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/backupcodes/backupcodes.model.ts` — `EleuthiaBackupCodesModel`
- [apps/eleuthia/backupcodes/backupcodes.serv.ts](./backupcodes.serv.md) ([[apps/eleuthia/backupcodes/backupcodes.serv]]) — `EleuthiaBackupCodesServ`
- [core/utils/domain.ts](../../../core/utils/domain.md) ([[core/utils/domain]]) — `getDomainConfig`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/index.ts](../../index.md) ([[apps/index]]) — `eleuthiaBackupCodes`
