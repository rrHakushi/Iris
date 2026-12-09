# settings.serv.ts

- **Source**: [`apps/kiroshi/settings/settings.serv.ts`](../../../../../../../apps/elysia/src/apps/kiroshi/settings/settings.serv.ts)
- **Layer / Role**: Service (Business Logic)

## Exported Types, Methods & Algorithms

### `class KiroshiSettingsServ` (L7)

Static facade preserving legacy callers.

#### `getSettings(userId)` (L8)
Static facade preserving legacy callers.

- **1.** `[Return]`  — `await kiroshiSettingsServ.getSettings(userId)`

#### `updateSettings(userId, body)` (L12)

- **1.** `[Return]`  — `await kiroshiSettingsServ.updateSettings(userId, body)`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/kiroshi/settings/settings.impl.ts](./settings.impl.md) ([[apps/kiroshi/settings/settings.impl]]) — `kiroshiSettingsServ`

### External / Workspace Packages
- _None_

### Called By / Imported By
- [apps/kiroshi/settings/settings.ctrl.ts](./settings.ctrl.md) ([[apps/kiroshi/settings/settings.ctrl]]) — `KiroshiSettingsServ`
