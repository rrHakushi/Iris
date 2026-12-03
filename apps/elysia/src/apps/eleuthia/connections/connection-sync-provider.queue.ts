import type { ConnectionProvider } from "@NamelessLiberty/db"
import { BaseBullMQQueue } from "../../../core/bullmq/base.queue"
import type { ConnectionSyncJobData } from "./connection-sync.wrk"

export class ConnectionSyncProviderQueue extends BaseBullMQQueue<ConnectionSyncJobData> {
  constructor(provider: ConnectionProvider) {
    super({
      queueName: `connection-sync-${provider.toLowerCase()}`,
      defaultJobOptions: {
        attempts: 4, // 1 initial try + 3 retries (for 429 rate limits)
        backoff: {
          type: "fixed",
          delay: 60000, // 1 minute between retries
        },
        removeOnComplete: { count: 1000 },
        removeOnFail: { count: 5000 },
      },
    })
  }
}
