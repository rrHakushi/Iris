# base.wrk.ts

- **Source**: [`core/bullmq/base.wrk.ts`](../../../../../../apps/elysia/src/core/bullmq/base.wrk.ts)
- **Layer / Role**: BullMQ Background Worker
- **Extended By**: [`MediaSyncWorker`](../../apps/borealis/sync/media.wrk.md) ([[apps/borealis/sync/media.wrk]]), [`ConnectionProviderWorker`](../../apps/eleuthia/connections/connection-sync.wrk.md) ([[apps/eleuthia/connections/connection-sync.wrk]]), [`EmailWorker`](../email/email.wrk.md) ([[core/email/email.wrk]])

## Exported Types, Methods & Algorithms

### `interface BaseWorkerConfig` (L6)

### `class BaseBullMQWorker` (L20)

Abstract base class for BullMQ workers. Provides standardized lifecycle management, `active`/`completed`/`failed`/`stalled`/`error` instrumentation, and coordinated graceful shutdown via `BullMQRegistry`.

#### `constructor(config)` (L26)

- **1.** `[Sequence]` Assign `this.queueName`
  ```typescript
  this.queueName = config.queueName
  ```
- **2.** `[Sequence]` Assign `this.config`
  ```typescript
  this.config = config
  ```

#### `start()`: `Worker<TData, TResult>` (L39)
Starts the BullMQ Worker if not already running and registers it for shutdown.

- **1.** `[If]` `this._worker`
  - **1.1.** `[Return]`  — `this._worker`
- **2.** `[Sequence]` Assign `this._worker`
  ```typescript
  this._worker = new Worker<TData, TResult>(this.queueName, async (job) => await this.processJob(job), { connection: getBullMQConnectionOptions(), concurrency: this.config.concurrency ?? 2, ...(this.config.limiter ? { limiter: this.config.limiter } : {}), ...(this.config.lockDuration ? { lockDuration: this.config.lockDuration } : {}), ...(this.config.stalledInterval ? { stalledInterval: this.config.stalledInterval } : {}), ...(this.config.maxStalledCount ? { maxStalledCount: this.config.maxStalledCount } : {}), ...
  ```
- **3.** `[Sequence]` Calls `attachBullMQErrorHandler`
- **4.** `[Sequence]` Calls `this._worker.on`
- **5.** `[Sequence]` Calls `this._worker.on`
- **6.** `[Warning]` Logs warning — 'stalled', (jobId) => { console.warn(`Job ${jobId} stalled and will be reprocessed`) }
- **7.** `[Sequence]` Calls `BullMQRegistry.registerWorker`
- **8.** `[Sequence]` Calls `console.info`
- **9.** `[Return]`  — `this._worker`

#### `isRunning()`: `boolean` (L78)
Returns true if the worker is currently instantiated.

- **1.** `[Return]`  — `this._worker !== null`

#### `shutdown()`: `Promise<void>` (L85)
Gracefully pauses intake and drains in-flight jobs before closing the Redis connection.

- **1.** `[If]` `!this._worker`
  - **1.1.** `[Return]`  — `void`
- **2.** `[Sequence]` Define `worker`
  ```typescript
  const worker = this._worker
  ```
- **3.** `[Sequence]` Assign `this._worker`
  ```typescript
  this._worker = null
  ```
- **4.** `[Try]` Try block
  - **4.1.** `[Warning]` Logs warning — await worker.pause().catch((err) => { console.warn("Background operation failed:", err) })
  - **4.2.** `[Sequence]` Calls `worker.close`
  - **4.3.** `[Sequence]` Calls `console.info`
- **5.** `[Catch]` Catch (`err`)
  - **5.1.** `[Sequence]` Calls `console.error`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [core/bullmq/redis.ts](./redis.md) ([[core/bullmq/redis]]) — `attachBullMQErrorHandler`, `getBullMQConnectionOptions`
- [core/bullmq/registry.ts](./registry.md) ([[core/bullmq/registry]]) — `BullMQRegistry`

### External / Workspace Packages
- `bullmq` — `Worker`
- `bullmq` — `Job`, `WorkerOptions`

### Called By / Imported By
- [apps/borealis/sync/media.wrk.ts](../../apps/borealis/sync/media.wrk.md) ([[apps/borealis/sync/media.wrk]]) — `BaseBullMQWorker`
- [apps/eleuthia/connections/connection-sync.wrk.ts](../../apps/eleuthia/connections/connection-sync.wrk.md) ([[apps/eleuthia/connections/connection-sync.wrk]]) — `BaseBullMQWorker`
- [core/bullmq/registry.ts](./registry.md) ([[core/bullmq/registry]]) — `BaseBullMQWorker`
- [core/email/email.wrk.ts](../email/email.wrk.md) ([[core/email/email.wrk]]) — `BaseBullMQWorker`
