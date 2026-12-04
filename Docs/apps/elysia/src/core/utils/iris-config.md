# iris-config.ts

- **Source**: [`core/utils/iris-config.ts`](../../../../../../apps/elysia/src/core/utils/iris-config.ts)
- **Layer / Role**: Core Infrastructure

## Exported Types, Methods & Algorithms

### `function isAccountCreationAllowed` (L35)

- **1.** `[Sequence]` Calls `loadIrisAppConfig` and stores result as `config`
- **2.** `[Return]`  — `config?.eleuthia?.auth?.register?.allowAccountCreation !== false`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- _None_

### External / Workspace Packages
- `node:fs` — `fs`
- `node:path` — `path`

### Called By / Imported By
- [apps/eleuthia/auth/auth.ctrl.ts](../../apps/eleuthia/auth/auth.ctrl.md) ([[apps/eleuthia/auth/auth.ctrl]]) — `isAccountCreationAllowed`
