# index.ts

- **Source**: [`index.ts`](../../../../apps/elysia/src/index.ts)
- **Layer / Role**: Application Entrypoint

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [core/bullmq/registry.ts](./core/bullmq/registry.md) ([[core/bullmq/registry]]) — `BullMQRegistry`
- [core/email/email.wrk.ts](./core/email/email.wrk.md) ([[core/email/email.wrk]]) — `emailWorker`
- [apps/borealis/sync/media.queue.ts](./apps/borealis/sync/media.queue.md) ([[apps/borealis/sync/media.queue]]) — `MediaQueueManager`
- [apps/eleuthia/connections/connection-sync.queue.ts](./apps/eleuthia/connections/connection-sync.queue.md) ([[apps/eleuthia/connections/connection-sync.queue]]) — `ConnectionSyncQueueManager`
- [server.ts](./server.md) ([[server]]) — `app`, `startServer`
- [server.ts](./server.md) ([[server]]) — `App`
- [core/plugins/controllers.ts](./core/plugins/controllers.md) ([[core/plugins/controllers]]) — `isElysiaAppEnabled`
- [apps/tesseract/signaling/tesseract.serv.ts](./apps/tesseract/signaling/tesseract.serv.md) ([[apps/tesseract/signaling/tesseract.serv]]) — `tesseractServ`

### External / Workspace Packages
- `node:process` — `process`
- `@NamelessLiberty/logger` — `LogFactory`

### Called By / Imported By
- _None_
