# base.queue.ts

- **Source**: [`core/bullmq/base.queue.ts`](../../../../../../apps/elysia/src/core/bullmq/base.queue.ts)
- **Layer / Role**: BullMQ Queue Manager
- **Extended By**: [`EmailQueue`](../email/email.queue.md) ([[core/email/email.queue]])

## Exported Types, Methods & Algorithms

### `interface BaseQueueConfig` (L7)

### `class BaseBullMQQueue` (L17)

Abstract base class for BullMQ queues. Centralizes lazy Queue/QueueEvents initialization, exponential backoff defaults, bounded job retention, and repeatable schedule registration.

#### `constructor(config)` (L25)

- **1.** `[Sequence]` Assign `this.queueName`
  ```typescript
  this.queueName = config.queueName
  ```
- **2.** `[Sequence]` Assign `this.logger`
  ```typescript
  this.logger = new LogFactory(`BullMQ:Queue:${config.queueName}`)
  ```
- **3.** `[Sequence]` Assign `this.defaultJobOptions`
  ```typescript
  this.defaultJobOptions = { attempts: BULLMQ_DEFAULTS.ATTEMPTS, backoff: { type: "exponential", delay: BULLMQ_DEFAULTS.BACKOFF_DELAY_MS, }, removeOnComplete: { ...
  ```

#### `getQueue()`: `Queue<TData, TResult>` (L49)
Returns (and lazily initializes) the underlying BullMQ `Queue` instance.

- **1.** `[If]` `this._queue`
  - **1.1.** `[Return]`  — `this._queue`
- **2.** `[Sequence]` Assign `this._queue`
  ```typescript
  this._queue = new Queue<TData, TResult>(this.queueName, { connection: getBullMQConnectionOptions(), defaultJobOptions: this.defaultJobOptions, })
  ```
- **3.** `[Sequence]` Calls `attachBullMQErrorHandler`
- **4.** `[Return]`  — `this._queue`

#### `getQueueEvents()`: `QueueEvents` (L65)
Returns (and lazily initializes) a `QueueEvents` listener for job telemetry.

- **1.** `[If]` `this._events`
  - **1.1.** `[Return]`  — `this._events`
- **2.** `[Sequence]` Assign `this._events`
  ```typescript
  this._events = new QueueEvents(this.queueName, { connection: getBullMQConnectionOptions(), })
  ```
- **3.** `[Sequence]` Calls `attachBullMQErrorHandler`
- **4.** `[Return]`  — `this._events`

#### `enqueue(name, data, opts)` (L80)
Enqueues a single job with merged default options.

- **1.** `[Return]`  — `await this.getQueue().add(name as any, data as any, { ...this.defaultJobOptions, ...opts, })`

#### `upsertRepeatable(jobId, name, data, repeat, opts)` (L91)
Registers or updates an idempotent repeatable/cron job with explicit timezone support.

- **1.** `[Sequence]` Define `normalizedRepeat`
  ```typescript
  const normalizedRepeat: RepeatOptions = { tz: "UTC", ...repeat, }
  ```
- **2.** `[Return]`  — `await this.getQueue().add(name as any, data as any, { ...this.defaultJobOptions, ...opts, jobId, repeat: normalizedRepeat, } as any)`

#### `close()`: `Promise<void>` (L120)
Gracefully closes the Queue and QueueEvents connections.

- **1.** `[If]` `this._events`
  - **1.1.** `[Sequence]` Calls `this._events.close().catch`
  - **1.2.** `[Sequence]` Assign `this._events`
    ```typescript
    this._events = null
    ```
- **2.** `[If]` `this._queue`
  - **2.1.** `[Sequence]` Calls `this._queue.close().catch`
  - **2.2.** `[Sequence]` Assign `this._queue`
    ```typescript
    this._queue = null
    ```

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../constants.md) ([[constants]]) — `BULLMQ_DEFAULTS`, `TIME`
- [core/bullmq/redis.ts](./redis.md) ([[core/bullmq/redis]]) — `attachBullMQErrorHandler`, `getBullMQConnectionOptions`

### External / Workspace Packages
- `bullmq` — `Queue`, `QueueEvents`
- `bullmq` — `JobsOptions`, `RepeatOptions`
- `@NamelessLiberty/logger` — `LogFactory`

### Called By / Imported By
- [apps/borealis/sync/media.queue.ts](../../apps/borealis/sync/media.queue.md) ([[apps/borealis/sync/media.queue]]) — `BaseBullMQQueue`
- [apps/eleuthia/connections/connection-sync.queue.ts](../../apps/eleuthia/connections/connection-sync.queue.md) ([[apps/eleuthia/connections/connection-sync.queue]]) — `BaseBullMQQueue`
- [core/bullmq/registry.ts](./registry.md) ([[core/bullmq/registry]]) — `BaseBullMQQueue`
- [core/email/email.queue.ts](../email/email.queue.md) ([[core/email/email.queue]]) — `BaseBullMQQueue`
