# connection-sync-provider.queue.ts

- **Source**: [`apps/eleuthia/connections/connection-sync-provider.queue.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/connections/connection-sync-provider.queue.ts)
- **Layer / Role**: BullMQ Queue Manager
- **Inheritance**: `ConnectionSyncProviderQueue extends BaseBullMQQueue`

## Exported Types, Methods & Algorithms

### `class ConnectionSyncProviderQueue` extends `BaseBullMQQueue` (L5)

#### `constructor(provider)` (L6)

- _No executable statements_

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [core/bullmq/base.queue.ts](../../../core/bullmq/base.queue.md) ([[core/bullmq/base.queue]]) — `BaseBullMQQueue`
- [apps/eleuthia/connections/connection-sync.wrk.ts](./connection-sync.wrk.md) ([[apps/eleuthia/connections/connection-sync.wrk]]) — `ConnectionSyncJobData`

### External / Workspace Packages
- `@NamelessLiberty/db` — `ConnectionProvider`

### Called By / Imported By
- [apps/eleuthia/connections/connection-sync.queue.ts](./connection-sync.queue.md) ([[apps/eleuthia/connections/connection-sync.queue]]) — `ConnectionSyncProviderQueue`
