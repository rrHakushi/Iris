"use client"

import React, { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { IconActivity, IconArrowLeft, IconArrowRight, IconCopy, IconMinus, IconPlayerPause, IconPlayerPlay, IconSquare, IconX } from "@NamelessLiberty/hephaestus/icons"
import { GlassCard } from "@NamelessLiberty/borealis/components/glass-card"
import { cn } from "@NamelessLiberty/hephaestus"

interface TauriWindowHandle {
  minimize: () => Promise<void>
  toggleMaximize: () => Promise<void>
  close: () => Promise<void>
  isMaximized: () => Promise<boolean>
}

interface TauriGlobal {
  core?: {
    invoke?: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>
  }
  event?: {
    listen?: <T = unknown>(event: string, handler: (event: { payload: T }) => void) => Promise<() => void>
  }
  window?: {
    getCurrentWindow?: () => TauriWindowHandle
  }
}

interface TrackedEntry {
  mediaType: string
  mediaId: number
  title: string
  executables: string[]
  accumulatedSeconds: number
  pendingSyncHours: number
  isPaused: boolean
  isRunning: boolean
}

interface TrackerHourPayload {
  mediaType: string
  mediaId: number
  pendingSyncHours: number
}

async function syncPendingEntryHours(mediaType: string, mediaId: number, count: number): Promise<void> {
  const invoke = getTauri()?.core?.invoke
  if (!invoke || count <= 0 || !mediaId) return

  const segment = mediaType === "other" ? "other" : "games"
  const res = await fetch(`/elysia/borealis/lists/${segment}/${mediaId}/increment`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ count }),
  })

  if (res.ok) {
    await invoke("tracker_ack_synced_hours", { mediaType, mediaId, count })
  }
}

const KNOWN_APPS = new Set(["akaromi", "borealis", "eleuthia", "kiroshi", "reliquary", "runa", "tesseract"])

function resolveActiveAppId(pathname: string | null): string {
  const segment = pathname?.split("/").filter(Boolean)[0]?.toLowerCase()
  if (segment && KNOWN_APPS.has(segment)) {
    return segment
  }
  return "default"
}

function getTauri(): TauriGlobal | null {
  if (typeof window === "undefined") return null
  return (window as unknown as { __TAURI__?: TauriGlobal }).__TAURI__ ?? null
}

function getTauriWindow(): TauriWindowHandle | null {
  return getTauri()?.window?.getCurrentWindow?.() ?? null
}

function formatDuration(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds))
  const mins = Math.floor(clamped / 60)
  const secs = clamped % 60
  return `${mins}m ${secs.toString().padStart(2, "0")}s`
}

export function TauriTitlebarImpl(): React.JSX.Element | null {
  const t = useTranslations("navigation.titlebar")
  const [isTauri, setIsTauri] = useState(false)
  const [isDesktopTauri, setIsDesktopTauri] = useState(false)
  const [pageTitle, setPageTitle] = useState("NamelessLiberty")
  const [isMaximized, setIsMaximized] = useState(false)
  const [globalPaused, setGlobalPaused] = useState(false)
  const [trackedEntries, setTrackedEntries] = useState<TrackedEntry[]>([])
  const [trackerOpen, setTrackerOpen] = useState(false)
  const [navState, setNavState] = useState({ index: 0, maxIndex: 0 })
  const navActionRef = useRef<"back" | "forward" | null>(null)
  const lastPathRef = useRef<string | null>(null)
  const trackerContainerRef = useRef<HTMLDivElement>(null)
  const pathname = usePathname()

  const activeAppId = resolveActiveAppId(pathname)
  const isBorealis = activeAppId === "borealis"

  useEffect(() => {
    const win = getTauriWindow()
    if (!win) return

    const isMobilePlatform = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    setIsTauri(true)
    setIsDesktopTauri(!isMobilePlatform)

    if (isMobilePlatform) {
      document.documentElement.classList.add("tauri-mobile")
      return () => {
        document.documentElement.classList.remove("tauri-mobile")
      }
    }

    document.documentElement.classList.add("tauri-shell")

    win
      .isMaximized()
      .then(setIsMaximized)
      .catch(() => {})

    const handleResize = () => {
      win
        .isMaximized()
        .then(setIsMaximized)
        .catch(() => {})
    }
    window.addEventListener("resize", handleResize)

    return () => {
      window.removeEventListener("resize", handleResize)
      document.documentElement.classList.remove("tauri-shell")
    }
  }, [])

  // Sync desktop titlebar text with document.title
  useEffect(() => {
    if (!isDesktopTauri) return

    const syncTitle = () => {
      const next = document.title?.trim()
      setPageTitle(next || "NamelessLiberty")
    }

    syncTitle()
    const titleEl = document.querySelector("title")
    if (!titleEl) return

    const observer = new MutationObserver(syncTitle)
    observer.observe(titleEl, {
      childList: true,
      characterData: true,
      subtree: true,
    })

    return () => observer.disconnect()
  }, [isDesktopTauri, pathname])

  // Track route history index for accurate Back / Forward disabled state
  useEffect(() => {
    if (!isTauri) return
    if (lastPathRef.current === null) {
      lastPathRef.current = pathname
      return
    }
    if (lastPathRef.current === pathname) return
    lastPathRef.current = pathname

    const action = navActionRef.current
    navActionRef.current = null

    setNavState((prev) => {
      if (action === "back") {
        return { ...prev, index: Math.max(0, prev.index - 1) }
      }
      if (action === "forward") {
        return { ...prev, index: Math.min(prev.maxIndex, prev.index + 1) }
      }
      const nextIndex = prev.index + 1
      return { index: nextIndex, maxIndex: nextIndex }
    })
  }, [isTauri, pathname])

  useEffect(() => {
    if (!isTauri) return
    const invoke = getTauri()?.core?.invoke
    if (!invoke) return
    invoke("set_active_app", { appId: activeAppId }).catch(() => {})
  }, [isTauri, activeAppId])

  useEffect(() => {
    if (!isBorealis) {
      setTrackerOpen(false)
    }
  }, [isBorealis])

  // Close tracker popover on outside click or Escape
  useEffect(() => {
    if (!trackerOpen) return

    const handlePointerDown = (e: PointerEvent) => {
      if (trackerContainerRef.current && !trackerContainerRef.current.contains(e.target as Node)) {
        setTrackerOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTrackerOpen(false)
    }

    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [trackerOpen])

  useEffect(() => {
    if (!isDesktopTauri) return
    const tauri = getTauri()
    const invoke = tauri?.core?.invoke
    const listen = tauri?.event?.listen
    if (!invoke) return

    invoke<boolean>("tracker_get_global_paused")
      .then(setGlobalPaused)
      .catch(() => {})

    invoke<TrackedEntry[]>("tracker_get_all")
      .then((list) => setTrackedEntries(list ?? []))
      .catch(() => {})

    const flushAllPending = async () => {
      try {
        const entries = await invoke<TrackedEntry[]>("tracker_get_all")
        if (entries) setTrackedEntries(entries)
        for (const entry of entries ?? []) {
          if (entry.pendingSyncHours > 0) {
            await syncPendingEntryHours(entry.mediaType, entry.mediaId, entry.pendingSyncHours).catch(() => {})
          }
        }
      } catch {
        // Ignore if offline or unauthenticated
      }
    }

    void flushAllPending()
    const retryTimer = window.setInterval(() => void flushAllPending(), 30_000)

    let unlistenHour: (() => void) | undefined
    let unlistenState: (() => void) | undefined
    let unlistenGlobalPause: (() => void) | undefined
    if (listen) {
      void listen<TrackerHourPayload>("tracker-hour-ready", (ev) => {
        const { mediaType, mediaId, pendingSyncHours } = ev.payload
        void syncPendingEntryHours(mediaType, mediaId, pendingSyncHours).catch(() => {})
      }).then((fn) => {
        unlistenHour = fn
      })

      void listen<TrackedEntry[]>("tracker-state", (ev) => {
        setTrackedEntries(ev.payload ?? [])
      }).then((fn) => {
        unlistenState = fn
      })

      void listen<boolean>("tracker-global-paused", (ev) => {
        setGlobalPaused(Boolean(ev.payload))
      }).then((fn) => {
        unlistenGlobalPause = fn
      })
    }

    return () => {
      window.clearInterval(retryTimer)
      unlistenHour?.()
      unlistenState?.()
      unlistenGlobalPause?.()
    }
  }, [isDesktopTauri])

  // Open external target="_blank" links (e.g. Kiroshi search results) in the system browser when running in Tauri
  useEffect(() => {
    if (!isTauri) return
    const invoke = getTauri()?.core?.invoke
    if (!invoke) return

    const handleDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return
      }
      const target = e.target as Element | null
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null
      if (!anchor) return

      const rawHref = anchor.getAttribute("href") || ""
      if (!/^https?:\/\//i.test(rawHref)) return

      const isBlank = anchor.target === "_blank"
      const isExternalOrigin = anchor.origin !== window.location.origin
      if (!isBlank && !isExternalOrigin) return

      e.preventDefault()
      invoke("plugin:opener|open_url", { url: anchor.href }).catch(() => {
        window.open(anchor.href, "_blank", "noopener,noreferrer")
      })
    }

    document.addEventListener("click", handleDocumentClick)
    return () => document.removeEventListener("click", handleDocumentClick)
  }, [isTauri])

  if (!isTauri || !isDesktopTauri) return null

  const win = getTauriWindow()
  const canGoBack = navState.index > 0
  const canGoForward = navState.index < navState.maxIndex
  const hasActiveTracking = !globalPaused && trackedEntries.some((e) => e.isRunning && !e.isPaused)

  const handleBack = () => {
    if (!canGoBack) return
    navActionRef.current = "back"
    window.history.back()
  }

  const handleForward = () => {
    if (!canGoForward) return
    navActionRef.current = "forward"
    window.history.forward()
  }

  const handleToggleGlobalPause = () => {
    const invoke = getTauri()?.core?.invoke
    if (!invoke) return
    invoke<boolean>("tracker_toggle_global_pause")
      .then(setGlobalPaused)
      .catch(() => {})
  }

  const handleToggleEntryPause = (entry: TrackedEntry) => {
    const invoke = getTauri()?.core?.invoke
    if (!invoke) return
    invoke<TrackedEntry>("tracker_toggle_pause", {
      mediaType: entry.mediaType,
      mediaId: entry.mediaId,
      title: entry.title,
    })
      .then((updated) => {
        setTrackedEntries((prev) => prev.map((item) => (item.mediaType === updated.mediaType && item.mediaId === updated.mediaId ? updated : item)))
      })
      .catch(() => {})
  }

  return (
    <header className="top-0 h-9 border-zinc-800 bg-zinc-950 text-zinc-400 sticky z-50 flex w-full shrink-0 items-center justify-between border-b select-none">
      <div className="flex h-full items-center">
        <button
          type="button"
          disabled={!canGoBack}
          onClick={handleBack}
          title={t("back")}
          aria-label={t("back")}
          className="w-9 hover:bg-zinc-800 hover:text-zinc-100 inline-flex h-full items-center justify-center transition-colors disabled:pointer-events-none disabled:opacity-30"
        >
          <IconArrowLeft className="size-4" />
        </button>
        <button
          type="button"
          disabled={!canGoForward}
          onClick={handleForward}
          title={t("forward")}
          aria-label={t("forward")}
          className="w-9 hover:bg-zinc-800 hover:text-zinc-100 inline-flex h-full items-center justify-center transition-colors disabled:pointer-events-none disabled:opacity-30"
        >
          <IconArrowRight className="size-4" />
        </button>
      </div>

      <div data-tauri-drag-region className="px-2 text-xs font-medium text-zinc-400 flex h-full flex-1 items-center justify-center truncate">
        {pageTitle}
      </div>

      <div className="flex h-full items-center">
        {isBorealis && (
          <div ref={trackerContainerRef} className="relative flex h-full items-center">
            <button
              type="button"
              onClick={() => setTrackerOpen((prev) => !prev)}
              title={t("tracking")}
              aria-label={t("tracking")}
              className={cn(
                "w-9 hover:bg-zinc-800 hover:text-zinc-100 relative inline-flex h-full cursor-pointer items-center justify-center transition-colors",
                trackerOpen && "bg-zinc-800 text-zinc-100",
                globalPaused && "text-amber-400",
                hasActiveTracking && "text-emerald-400"
              )}
            >
              <IconActivity className="size-4" />
            </button>

            {trackerOpen && (
              <GlassCard variant="tinted" className="end-1 top-10 w-80 p-3 text-xs absolute z-50">
                <div className="mb-2.5 gap-2 border-white/10 pb-2 flex items-center justify-between border-b">
                  <div className="gap-1.5 font-semibold text-zinc-100 flex items-center">
                    <IconActivity className="size-3.5 text-primary-vibrant" />
                    <span>{t("tracking")}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleGlobalPause}
                    className={cn(
                      "gap-1 px-2 py-0.5 font-medium inline-flex cursor-pointer items-center rounded-md border text-[11px] transition-colors",
                      globalPaused ? "border-amber-500/40 bg-amber-500/15 text-amber-400 hover:bg-amber-500/25" : "border-white/15 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100"
                    )}
                  >
                    {globalPaused ? (
                      <>
                        <IconPlayerPlay className="size-3" />
                        <span>{t("resumeAll")}</span>
                      </>
                    ) : (
                      <>
                        <IconPlayerPause className="size-3" />
                        <span>{t("pauseAll")}</span>
                      </>
                    )}
                  </button>
                </div>

                {trackedEntries.length === 0 ? (
                  <p className="py-4 text-zinc-400 text-center text-[11px]">{t("noTrackedGames")}</p>
                ) : (
                  <div className="max-h-72 space-y-2 pe-0.5 overflow-y-auto">
                    {trackedEntries.map((entry) => {
                      const paused = globalPaused || entry.isPaused
                      const pct = Math.min(100, Math.round((entry.accumulatedSeconds / 3600) * 100))
                      const statusLabel = paused ? t("statusPaused") : entry.isRunning ? t("statusTracking") : t("statusStopped")

                      return (
                        <div key={`${entry.mediaType}-${entry.mediaId}`} className="rounded-xl border-white/10 bg-zinc-950/50 p-2.5 border">
                          <div className="mb-1.5 gap-2 flex items-center justify-between">
                            <span className="font-medium text-zinc-100 truncate">{entry.title || `#${entry.mediaId}`}</span>
                            <div className="gap-1.5 flex shrink-0 items-center">
                              <span
                                className={cn(
                                  "px-1.5 py-0.5 font-semibold rounded-full border text-[9px]",
                                  paused ? "border-amber-500/40 bg-amber-500/15 text-amber-400" : entry.isRunning ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400" : "border-zinc-700 bg-zinc-800/70 text-zinc-400"
                                )}
                              >
                                {statusLabel}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleToggleEntryPause(entry)}
                                title={entry.isPaused ? t("resume") : t("pause")}
                                aria-label={entry.isPaused ? t("resume") : t("pause")}
                                className="size-6 border-white/10 bg-zinc-900/80 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100 inline-flex cursor-pointer items-center justify-center rounded-md border transition-colors"
                              >
                                {entry.isPaused ? <IconPlayerPlay className="size-3" /> : <IconPlayerPause className="size-3" />}
                              </button>
                            </div>
                          </div>

                          <div className="mb-1 text-zinc-400 flex items-center justify-between text-[10px]">
                            <span className="font-mono">
                              {formatDuration(entry.accumulatedSeconds)} / 60m ({pct}%)
                            </span>
                            {entry.pendingSyncHours > 0 && <span className="text-primary-vibrant">{t("queuedHours", { hours: entry.pendingSyncHours })}</span>}
                          </div>

                          <div className="h-1.5 bg-zinc-800 w-full overflow-hidden rounded-full">
                            <div className={cn("h-full rounded-full transition-all duration-300", paused ? "bg-amber-500/80" : "bg-primary-vibrant")} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </GlassCard>
            )}
          </div>
        )}

        <button type="button" onClick={() => void win?.minimize()} title={t("minimize")} aria-label={t("minimize")} className="w-10 hover:bg-zinc-800 hover:text-zinc-100 inline-flex h-full items-center justify-center transition-colors">
          <IconMinus className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => void win?.toggleMaximize()}
          title={isMaximized ? t("restore") : t("maximize")}
          aria-label={isMaximized ? t("restore") : t("maximize")}
          className="w-10 hover:bg-zinc-800 hover:text-zinc-100 inline-flex h-full items-center justify-center transition-colors"
        >
          {isMaximized ? <IconCopy className="size-3.5" /> : <IconSquare className="size-3.5" />}
        </button>
        <button type="button" onClick={() => void win?.close()} title={t("close")} aria-label={t("close")} className="w-10 hover:bg-red-600 hover:text-white inline-flex h-full items-center justify-center transition-colors">
          <IconX className="size-4" />
        </button>
      </div>
    </header>
  )
}
