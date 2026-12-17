import fs, { type FSWatcher } from "node:fs"
import { prisma } from "@NamelessLiberty/db"
import { assertAllowedMediaPath, WATCHER_DEBOUNCE_MS } from "./library.constants"
import { enqueueLibraryScan } from "./library.queue"

class LibraryWatcherService {
  private readonly watchers = new Map<string, FSWatcher[]>()
  private readonly debounceTimers = new Map<string, ReturnType<typeof setTimeout>>()

  public async startAll(): Promise<void> {
    await this.stopAll()

    try {
      const libraries = await prisma.orm.public.MediaLibrary.where({ autoWatch: true })
        .select("id", "paths")
        .all()

      for (const lib of libraries) {
        this.watchLibrary(lib.id, lib.paths)
      }
      if (libraries.length > 0) {
        console.info(`[BorealisLibrary] Watching ${libraries.length} media library(ies)`)
      }
    } catch (err) {
      console.warn(`[BorealisLibrary] Failed to initialize library watchers:`, err instanceof Error ? err.message : err)
    }
  }

  public async refreshLibrary(libraryId: string): Promise<void> {
    this.unwatchLibrary(libraryId)
    const lib = await prisma.orm.public.MediaLibrary.where({ id: libraryId })
      .select("id", "autoWatch", "paths")
      .first()
    if (lib && lib.autoWatch) {
      this.watchLibrary(lib.id, lib.paths)
    }
  }

  public watchLibrary(libraryId: string, paths: readonly string[]): void {
    this.unwatchLibrary(libraryId)
    const active: FSWatcher[] = []

    for (const rawPath of paths) {
      try {
        const safePath = assertAllowedMediaPath(rawPath)
        const watcher = fs.watch(safePath, { recursive: true }, (_event, filename) => {
          if (filename && filename.toString().startsWith(".")) return
          this.scheduleScan(libraryId)
        })
        if ("on" in watcher && typeof watcher.on === "function") {
          watcher.on("error", (err: Error) => {
            console.warn(`[BorealisLibrary] Watcher error for ${safePath}:`, err.message)
          })
        }
        active.push(watcher)
      } catch (err) {
        console.warn(`[BorealisLibrary] Cannot watch "${rawPath}":`, err instanceof Error ? err.message : err)
      }
    }

    if (active.length > 0) {
      this.watchers.set(libraryId, active)
    }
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
