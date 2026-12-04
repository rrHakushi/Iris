# vault.ctrl.ts

- **Source**: [`apps/akaromi/vault/vault.ctrl.ts`](../../../../../../../apps/elysia/src/apps/akaromi/vault/vault.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/akaromi/sync` | Full or incremental vault synchronization state | Akaromi Vault | query: `AkaromiVaultModel.syncQuery` | — | `AkaromiVaultServ.syncVault` |
| `GET` | `/akaromi/export` | Export complete non-deleted vault data for backup | Akaromi Vault | — | — | `AkaromiVaultServ.exportVault` |
| `POST` | `/akaromi/import` | Import vault folders and ciphers with tempId remapping | Akaromi Vault | body: `AkaromiVaultModel.importBody` | — | `AkaromiVaultServ.importVault` |

### `GET /akaromi/sync` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `AkaromiVaultModel.syncQuery`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await AkaromiVaultServ.syncVault(user.id, query?.since)`

### `GET /akaromi/export` (L7)

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[Return]`  — `await AkaromiVaultServ.exportVault(user.id)`

### `POST /akaromi/import` (L7)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `AkaromiVaultModel.importBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await AkaromiVaultServ.importVault(user.id, body)`

## Exported Types, Methods & Algorithms

### `const akaromiVault` (L7)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../../constants.md) ([[constants]]) — `HTTP_STATUS`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/akaromi/vault/vault.model.ts` — `AkaromiVaultModel`
- [apps/akaromi/vault/vault.serv.ts](./vault.serv.md) ([[apps/akaromi/vault/vault.serv]]) — `AkaromiVaultServ`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/index.ts](../../index.md) ([[apps/index]]) — `akaromiVault`
