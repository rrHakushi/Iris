import fs, { type FSWatcher } from "node:fs"
import { prisma } from "@NamelessLiberty/db"
import { assertAllowedMediaPath, WATCHER_DEBOUNCE_MS } from "./library.constants"
import { enqueueLibraryScan } from "./library.queue"

class LibraryWatcherService {
  private readonly watchers = new Map<string, FSWatcher[]>()
  private readonly debounceTimers = new Map<string, ReturnType<typeof setTimeout>>()

  public async startAll(): Promise<void> {
    await this.stopAll()
    // Libraries are backed by RustFS object storage; scans are triggered on upload, schedule, or manual request.
  }

  public async refreshLibrary(_libraryId: string): Promise<void> {
    // No-op for RustFS-backed libraries
  }

  public watchLibrary(_libraryId: string, _paths: readonly string[]): void {
    // No-op for RustFS-backed libraries
  }

  public unwatchLibrary(libraryId: string): void {
    const existing = this.watchers.get(libraryId)
    if (existing) {
      for (const w of existing) {
        try {
          w.close()
        } catch {
          /* ignored */
        }
      }
      this.watchers.delete(libraryId)
    }
    const timer = this.debounceTimers.get(libraryId)
    if (timer) {
      clearTimeout(timer)
      this.debounceTimers.delete(libraryId)
    }
  }

  private scheduleScan(libraryId: string): void {
    const prev = this.debounceTimers.get(libraryId)
    if (prev) clearTimeout(prev)

    const timer = setTimeout(() => {
      this.debounceTimers.delete(libraryId)
      void enqueueLibraryScan(libraryId, "watcher").catch((err) => {
        console.warn(`[BorealisLibrary] Watcher scan enqueue failed for ${libraryId}:`, err)
      })
    }, WATCHER_DEBOUNCE_MS)

    this.debounceTimers.set(libraryId, timer)
  }

  public async stopAll(): Promise<void> {
    for (const id of [...this.watchers.keys()]) {
      this.unwatchLibrary(id)
    }
  }
}

export const LibraryWatcherManager = new LibraryWatcherService()
