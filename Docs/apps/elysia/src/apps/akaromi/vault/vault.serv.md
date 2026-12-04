# vault.serv.ts

- **Source**: [`apps/akaromi/vault/vault.serv.ts`](../../../../../../../apps/elysia/src/apps/akaromi/vault/vault.serv.ts)
- **Layer / Role**: Service (Business Logic)

## Exported Types, Methods & Algorithms

### `class AkaromiVaultServ` (L9)

Static facade preserving legacy callers.

#### `syncVault(userId, since)` (L10)
Static facade preserving legacy callers.

- **1.** `[Return]`  — `await akaromiVaultServ.syncVault(userId, since)`

#### `exportVault(userId)` (L14)

- **1.** `[Return]`  — `await akaromiVaultServ.exportVault(userId)`

#### `importVault(userId, body)` (L18)

- **1.** `[Return]`  — `await akaromiVaultServ.importVault(userId, body)`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/akaromi/vault/vault.impl.ts](./vault.impl.md) ([[apps/akaromi/vault/vault.impl]]) — `akaromiVaultServ`
- [apps/akaromi/vault/vault.impl.ts](./vault.impl.md) ([[apps/akaromi/vault/vault.impl]]) — `ImportVaultBody`

### External / Workspace Packages
- _None_

### Called By / Imported By
- [apps/akaromi/vault/vault.ctrl.ts](./vault.ctrl.md) ([[apps/akaromi/vault/vault.ctrl]]) — `AkaromiVaultServ`
