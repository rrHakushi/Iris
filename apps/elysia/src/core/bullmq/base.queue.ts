import { Queue, QueueEvents } from "bullmq"
import type { JobsOptions, RepeatOptions } from "bullmq"
import { BULLMQ_DEFAULTS, TIME } from "../../constants"
import { LogFactory } from "@NamelessLiberty/logger"
import { attachBullMQErrorHandler, getBullMQConnectionOptions } from "./redis"

export interface BaseQueueConfig {
  queueName: string
  defaultJobOptions?: JobsOptions
}

/**
 * Abstract base class for BullMQ queues.
 * Centralizes lazy Queue/QueueEvents initialization, exponential backoff defaults,
 * bounded job retention, and repeatable schedule registration.
 */
export abstract class BaseBullMQQueue<TData = unknown, TResult = unknown> {
  protected readonly logger: LogFactory
  public readonly queueName: string
  protected readonly defaultJobOptions: JobsOptions

  private _queue: Queue<TData, TResult> | null = null
  private _events: QueueEvents | null = null

  protected constructor(config: BaseQueueConfig) {
    this.queueName = config.queueName
    this.logger = new LogFactory(`BullMQ:Queue:${config.queueName}`)
    this.defaultJobOptions = {
      attempts: BULLMQ_DEFAULTS.ATTEMPTS,
      backoff: {
        type: "exponential",
        delay: BULLMQ_DEFAULTS.BACKOFF_DELAY_MS,
      },
      removeOnComplete: {
        count: BULLMQ_DEFAULTS.REMOVE_ON_COMPLETE_COUNT,
        age: TIME.SECONDS_PER_DAY,
      },
      removeOnFail: {
        count: BULLMQ_DEFAULTS.REMOVE_ON_FAIL_COUNT,
        age: TIME.SECONDS_PER_DAY * TIME.DAYS_PER_WEEK,
      },
      ...config.defaultJobOptions,
    }
  }

  /**
   * Returns (and lazily initializes) the underlying BullMQ `Queue` instance.
   */
  public getQueue(): Queue<TData, TResult> {
    // Step 1: Return cached singleton Queue when already initialized
    if (this._queue) return this._queue

    // Step 2: Construct Queue with BullMQ-safe Redis options and error listener
    this._queue = new Queue<TData, TResult>(this.queueName, {
      connection: getBullMQConnectionOptions(),
      defaultJobOptions: this.defaultJobOptions,
    })
    attachBullMQErrorHandler(this._queue, `Queue:${this.queueName}`)
    return this._queue
  }

  /**
   * Returns (and lazily initializes) a `QueueEvents` listener for job telemetry.
   */
  public getQueueEvents(): QueueEvents {
    // Step 1: Return cached QueueEvents instance if already created
    if (this._events) return this._events

    // Step 2: Create dedicated QueueEvents connection and wire error handler
    this._events = new QueueEvents(this.queueName, {
      connection: getBullMQConnectionOptions(),
    })
    attachBullMQErrorHandler(this._events, `QueueEvents:${this.queueName}`)
    return this._events
  }

  /**
   * Enqueues a single job with merged default options.
   */
  protected async enqueue(name: string, data: TData, opts?: JobsOptions) {
    // Step 1: Delegate to BullMQ Queue.add with queue-wide defaults
    const queue = this.getQueue() as unknown as {
      add(
        jobName: string,
        jobData: TData,
        jobOpts?: JobsOptions
      ): ReturnType<Queue<TData, TResult>["add"]>
    }
    return await queue.add(name, data, {
      ...this.defaultJobOptions,
      ...opts,
    })
  }

  /**
   * Registers or updates an idempotent repeatable/cron job with explicit timezone support.
   */
  protected async upsertRepeatable(
    jobId: string,
    name: string,
    data: TData,
    repeat: RepeatOptions,
    opts?: JobsOptions
  ) {
    // Step 1: Normalize timezone default to UTC for deterministic cluster scheduling
    const normalizedRepeat: RepeatOptions = {
      tz: "UTC",
      ...repeat,
    }

    // Step 2: Register repeatable job with deterministic jobId
    const queue = this.getQueue() as unknown as {
      add(
        jobName: string,
        jobData: TData,
        jobOpts?: JobsOptions & { repeat?: RepeatOptions }
      ): ReturnType<Queue<TData, TResult>["add"]>
    }
    return await queue.add(name, data, {
      ...this.defaultJobOptions,
      ...opts,
      jobId,
      repeat: normalizedRepeat,
    })
  }

  /**
   * Gracefully closes the Queue and QueueEvents connections.
   */
  public async close(): Promise<void> {
    // Step 1: Close QueueEvents first, then Queue
    if (this._events) {
      await this._events.close().catch((err) => {
        this.logger.warn("Background operation failed:", err)
      })
      this._events = null
    }
    if (this._queue) {
      await this._queue.close().catch((err) => {
        this.logger.warn("Background operation failed:", err)
      })
      this._queue = null
    }
  }
}
