# full-update.serv.ts

- **Source**: [`apps/borealis/sync/full-update.serv.ts`](../../../../../../../apps/elysia/src/apps/borealis/sync/full-update.serv.ts)
- **Layer / Role**: Service (Business Logic)

## Exported Types, Methods & Algorithms

### `type FullUpdateStageKey` (L8)

### `type FullUpdateRunStatus` (L11)

### `type FullUpdateStageStatus` (L14)

### `interface FullUpdateStageProgress` (L17)

### `interface FullUpdateCurrentItem` (L31)

### `interface FullUpdateLogEntry` (L40)

### `interface FullUpdateProgressSnapshot` (L46)

### `const BorealisFullUpdateServ` (L478)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/borealis/sync/media.queue.ts](./media.queue.md) ([[apps/borealis/sync/media.queue]]) — `executeMediaUpdate`
- [apps/borealis/sync/media.queue.ts](./media.queue.md) ([[apps/borealis/sync/media.queue]]) — `MediaType`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`
- `@NamelessLiberty/logger` — `LogFactory`, `c`

### Called By / Imported By
- [apps/borealis/sync/full-update.ctrl.ts](./full-update.ctrl.md) ([[apps/borealis/sync/full-update.ctrl]]) — `BorealisFullUpdateServ`
