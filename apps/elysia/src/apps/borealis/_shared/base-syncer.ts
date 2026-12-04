/**
 * Abstract base class for Borealis entity and preview synchronization engines.
 */
export abstract class BaseMediaSyncer {
  protected readonly syncerName: string

  protected constructor(syncerName: string) {
    this.syncerName = syncerName
  }
}
