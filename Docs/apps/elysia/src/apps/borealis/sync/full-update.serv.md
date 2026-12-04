# full-update.serv.ts

- **Source**: [`apps/borealis/sync/full-update.serv.ts`](../../../../../../../apps/elysia/src/apps/borealis/sync/full-update.serv.ts)
- **Layer / Role**: Service (Business Logic)

## Exported Types, Methods & Algorithms

### `type FullUpdateStageKey` (L6)

### `type FullUpdateRunStatus` (L8)

### `type FullUpdateStageStatus` (L10)

### `interface FullUpdateStageProgress` (L12)

### `interface FullUpdateCurrentItem` (L26)

### `interface FullUpdateLogEntry` (L35)

### `interface FullUpdateProgressSnapshot` (L41)

### `const BorealisFullUpdateServ` (L437)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/borealis/constants.ts](../constants.md) ([[apps/borealis/constants]]) — `TIME`, `MATH`, `BOREALIS_MATH`
- [apps/borealis/sync/media.queue.ts](./media.queue.md) ([[apps/borealis/sync/media.queue]]) — `executeMediaUpdate`
- [apps/borealis/sync/media.queue.ts](./media.queue.md) ([[apps/borealis/sync/media.queue]]) — `MediaType`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`

### Called By / Imported By
- [apps/borealis/sync/full-update.ctrl.ts](./full-update.ctrl.md) ([[apps/borealis/sync/full-update.ctrl]]) — `BorealisFullUpdateServ`
