"use client"

import React, { useState, useEffect, useCallback } from "react"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { Button } from "@NamelessLiberty/hephaestus"
import { Badge } from "@NamelessLiberty/hephaestus"
import { Progress } from "@NamelessLiberty/hephaestus"
import { Spinner } from "@NamelessLiberty/hephaestus"
import { Card, CardContent } from "@NamelessLiberty/hephaestus"
import { IconCloudDownload, IconRefresh, IconTrash, IconFileImport, IconAlertTriangle, IconCheck, IconPlayerPause, IconSettings, IconLink, IconClock, IconBrandSpeedtest, IconDownload } from "@NamelessLiberty/hephaestus/icons"
import { servarrRequest, type ServarrApp } from "./servarr-client"
import { useServarrRealtime } from "./use-servarr-realtime"
import { elysia } from "@/lib/elysia"
import { dedupGet, invalidateDedup } from "@/lib/request-dedup"
import { toast } from "@NamelessLiberty/hephaestus"
import { cn } from "@NamelessLiberty/hephaestus"
import Link from "next/link"
import { useTranslations } from "next-intl"

export interface ServarrQueueViewProps {
  provider: "SONARR" | "RADARR" | "ALL"
}

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes === 0) return "0 B"
  const k = 1024
  const sizes = ["B", "KB", "MB", "GB", "TB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

function formatTimeLeft(timeleft?: string): string {
  if (!timeleft) return "—"
  // Handles formats like "00:15:30" or ISO durations
  if (timeleft.startsWith("00:00:00")) return "Finished"
  return timeleft
}

export function ServarrQueueView({ provider }: ServarrQueueViewProps) {
  const t = useTranslations("borealis.servarr")
  const { data: session, status: authStatus } = useSession()
  const [items, setItems] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [filter, setFilter] = useState<"all" | "downloading" | "queued" | "failed">("all")
  const [autoRefresh, setAutoRefresh] = useState<number>(5) // 5s interval default
  const [isManualImportOpen, setIsManualImportOpen] = useState(false)
  const [removingId, setRemovingId] = useState<number | null>(null)
  const [grabbingId, setGrabbingId] = useState<number | null>(null)

  const inFlightRef = React.useRef(false)
  const lastLoadedKeyRef = React.useRef<string | null>(null)

  const loadQueue = useCallback(
    async (silent = false, force = false) => {
      if (authStatus === "loading") return
      if (!silent && inFlightRef.current) return
      inFlightRef.current = true
      if (!silent) setIsLoading(true)
      else setIsRefreshing(true)

      try {
        const records = await dedupGet(
          `servarr:${provider}:queue`,
          async () => {
            const list: any[] = []
            if (provider === "RADARR" || provider === "ALL") {
              const res = await elysia.servarr.radarr.queue.get({
                fetch: { credentials: "include" },
              })
              if (res?.data?.success && Array.isArray(res.data.records)) {
                list.push(
                  ...res.data.records.map((r: any) => ({
                    ...r,
                    _provider: "RADARR",
                  }))
                )
              }
            }

            if (provider === "SONARR" || provider === "ALL") {
              const res = await elysia.servarr.sonarr.queue.get({
                fetch: { credentials: "include" },
              })
              if (res?.data?.success && Array.isArray(res.data.records)) {
                list.push(
                  ...res.data.records.map((r: any) => ({
                    ...r,
                    _provider: "SONARR",
                  }))
                )
              }
            }
            return list
          },
          { force, ttlMs: silent ? 0 : 2500 }
        )

        setItems(records)
      } catch {
        // Silently fail on background refresh
      } finally {
        if (!silent) setIsLoading(false)
        setIsRefreshing(false)
        inFlightRef.current = false
      }
    },
    [provider, authStatus]
  )

  useEffect(() => {
    if (authStatus === "loading") return
    if (lastLoadedKeyRef.current === provider) return
    lastLoadedKeyRef.current = provider
    loadQueue()
  }, [authStatus, provider, loadQueue])

  useServarrRealtime({
    app: provider === "RADARR" ? "radarr" : "sonarr",
    topics: ["queue", "command"],
    onSync: () => {
      invalidateDedup(`servarr:${provider}:queue`)
      void loadQueue(true, true)
    },
    enabled: provider !== "ALL",
    fallbackPollMs: 15_000,
  })

  const handleGrabQueueItem = async (item: any) => {
    const itemApp: ServarrApp = item._provider === "RADARR" ? "radarr" : "sonarr"
    setGrabbingId(item.id)
    try {
      const res = await servarrRequest(itemApp, `/queue/grab/${item.id}`, {
        method: "POST",
      })
      if (!res.ok) throw new Error(res.error || "Failed to grab release")
      toast.success("Grab triggered for queued release")
      invalidateDedup(`servarr:${provider}:queue`)
      await loadQueue(true, true)
    } catch (err: any) {
      toast.error(err?.message || "Failed to grab queued release")
    } finally {
      setGrabbingId(null)
    }
  }

  // Auto-refresh timer
  useEffect(() => {
    if (autoRefresh <= 0) return
    const interval = setInterval(() => {
      loadQueue(true)
    }, autoRefresh * 1000)
    return () => clearInterval(interval)
  }, [autoRefresh, loadQueue])

  const handleRemoveQueueItem = async (item: any, removeFromClient = true, blocklist = false) => {
    setRemovingId(item.id)
    try {
      let res: any
      const prov = item._provider || provider
      if (prov === "RADARR") {
        res = await elysia.servarr.radarr.queue.delete(
          {
            id: item.id,
            removeFromClient,
            blocklist,
          },
          {
            query: {
              id: item.id,
              removeFromClient,
              blocklist,
            },
            fetch: { credentials: "include" },
          }
        )
      } else {
        res = await elysia.servarr.sonarr.queue.delete(
          {
            id: item.id,
            removeFromClient,
            blocklist,
          },
          {
            query: {
              id: item.id,
              removeFromClient,
              blocklist,
            },
            fetch: { credentials: "include" },
          }
        )
      }

      if (res?.data?.success) {
        toast.success("Removed download from queue")
        setItems((prev) => prev.filter((i) => i.id !== item.id))
      } else {
        toast.error((res?.data as any)?.message || "Failed to remove item")
      }
    } catch {
      toast.error("Failed to remove item from queue")
    } finally {
      setRemovingId(null)
    }
  }

  const processedItems = React.useMemo(() => {
    let list = [...items]
    if (filter === "downloading") {
      list = list.filter((i) => i.status === "downloading")
    } else if (filter === "queued") {
      list = list.filter((i) => i.status === "queued" || i.status === "pending")
    } else if (filter === "failed") {
      list = list.filter((i) => i.status === "failed" || i.status === "warning" || (Array.isArray(i.statusMessages) && i.statusMessages.length > 0))
    }
    return list
  }, [items, filter])

  return (
    <div className="p-4 md:p-6 flex w-full flex-1 flex-col overflow-x-hidden">
      {/* Header Toolbar */}
      <div className="mb-5 gap-2.5 pb-3.5 flex flex-wrap items-center justify-between border-b border-border/60">
        {/* Left Action Buttons */}
        <div className="gap-1.5 flex flex-wrap items-center">
          <Button variant="outline" size="s" disabled={isRefreshing} onClick={() => loadQueue(true)} className="h-8 gap-1.5 rounded-xl text-xs font-medium">
            {isRefreshing ? <Spinner className="size-3.5" /> : <IconRefresh className="size-3.5 text-primary-vibrant" />}
            <span>{t("refreshQueue")}</span>
          </Button>
        </div>

        {/* Right Controls */}
        <div className="gap-2 flex flex-wrap items-center">
          {/* Status Filter */}
          <div className="rounded-xl p-0.5 flex items-center border border-border/60 bg-accent/40">
            {(
              [
                { id: "all", label: "All" },
                { id: "downloading", label: "Downloading" },
                { id: "queued", label: "Queued" },
                { id: "failed", label: "Warnings / Failed" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn("px-2.5 py-1 text-xs font-medium cursor-pointer rounded-lg transition-all select-none", filter === f.id ? "shadow-xs bg-background text-foreground" : "text-grey-vibrant hover:text-foreground")}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Auto Refresh Toggle */}
          <div className="gap-1.5 rounded-xl px-2 py-0.5 text-xs flex items-center border border-border/60 bg-accent/40 text-grey-vibrant">
            <IconClock className="size-3.5 shrink-0" />
            <select value={autoRefresh} onChange={(e) => setAutoRefresh(Number(e.target.value))} className="text-xs font-medium cursor-pointer bg-transparent text-foreground outline-hidden">
              <option value="5" className="bg-surface text-foreground">
                5s Auto
              </option>
              <option value="10" className="bg-surface text-foreground">
                10s Auto
              </option>
              <option value="30" className="bg-surface text-foreground">
                30s Auto
              </option>
              <option value="0" className="bg-surface text-foreground">
                Off
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="py-24 flex flex-1 flex-col items-center justify-center">
          <Spinner className="size-8 text-primary-vibrant" />
          <p className="mt-3 text-xs font-medium text-grey-vibrant">{t("loadingQueue")}</p>
        </div>
      ) : processedItems.length === 0 ? (
        <div className="py-24 flex flex-1 flex-col items-center justify-center text-center">
          <div className="size-14 rounded-2xl flex items-center justify-center border border-border/50 bg-accent/40 text-grey-vibrant">
            <IconCloudDownload className="size-7" />
          </div>
          <h3 className="mt-3 text-sm font-semibold font-heading text-foreground">{t("queueEmpty")}</h3>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-grey-vibrant">{t("queueEmptyDesc")}</p>
        </div>
      ) : (
        /* IRIS Native Queue Table */
        <div className="rounded-2xl shadow-xs overflow-x-auto border border-border/40 bg-surface text-surface-foreground ring-1 ring-foreground/5 dark:ring-foreground/10">
          <table className="text-xs w-full border-collapse text-start">
            <thead>
              <tr className="font-semibold border-b border-border/40 bg-accent/40 text-grey-vibrant">
                <th className="p-3.5 text-start">{t("mediaReleaseTitle")}</th>
                <th className="p-3.5 text-start">{t("progressSize")}</th>
                <th className="p-3.5 text-start">{t("client")}</th>
                <th className="p-3.5 text-start">{t("timeLeft")}</th>
                <th className="p-3.5 text-start">{t("status")}</th>
                <th className="p-3.5 text-end">{t("actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {processedItems.map((item) => {
                const title = item.title || item.series?.title || item.movie?.title || "Unknown Item"
                const size = item.size || 0
                const sizeleft = item.sizeleft || 0
                const downloaded = Math.max(0, size - sizeleft)
                const percent = size > 0 ? Math.min(100, Math.round((downloaded / size) * 100)) : 0
                const isRemoving = removingId === item.id
                const hasWarnings = Array.isArray(item.statusMessages) && item.statusMessages.length > 0

                return (
                  <tr key={item.id} className="transition-colors hover:bg-accent/30">
                    <td className="max-w-sm p-3.5 font-medium text-foreground">
                      <div className="font-semibold truncate font-heading text-foreground">{title}</div>
                      {item.episode && (
                        <div className="mt-0.5 truncate font-mono text-[11px] text-grey-vibrant">
                          S{String(item.episode.seasonNumber).padStart(2, "0")}E{String(item.episode.episodeNumber).padStart(2, "0")} — {item.episode.title}
                        </div>
                      )}
                      {hasWarnings && (
                        <div className="mt-1 gap-1 text-amber-500 flex items-center text-[10.5px]">
                          <IconAlertTriangle className="size-3.5 shrink-0" />
                          <span className="truncate">{item.statusMessages.map((m: any) => m.messages?.join(", ") || m.title).join("; ")}</span>
                        </div>
                      )}
                    </td>

                    <td className="p-3.5 min-w-[180px]">
                      <div className="mb-1 flex items-center justify-between font-mono text-[10.5px] text-grey-vibrant">
                        <span>{percent}%</span>
                        <span>
                          {formatBytes(downloaded)} / {formatBytes(size)}
                        </span>
                      </div>
                      <Progress value={percent} className="h-1.5" />
                    </td>

                    <td className="p-3.5 text-grey-vibrant">
                      <div className="font-medium text-foreground">{item.downloadClient || "Download Client"}</div>
                      <div className="font-mono text-[10px] text-grey-vibrant uppercase">{item.protocol || "Torrent"}</div>
                    </td>

                    <td className="p-3.5 font-mono text-[11px] text-grey-vibrant">{formatTimeLeft(item.timeleft)}</td>

                    <td className="p-3.5">
                      <Badge
                        variant="outline"
                        className={cn(
                          "py-0 font-semibold text-[10px] capitalize",
                          item.status === "downloading"
                            ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-500"
                            : item.status === "failed"
                              ? "border-destructive/20 bg-negative-vibrant/10 text-negative-vibrant"
                              : "border-primary/20 bg-primary-vibrant/10 text-primary-vibrant"
                        )}
                      >
                        {item.status || "Queued"}
                      </Badge>
                    </td>

                    <td className="p-3.5 text-end">
                      <div className="gap-1 flex items-center justify-end">
                        <Button
                          variant="ghost"
                          size="s"
                          disabled={grabbingId === item.id}
                          onClick={() => handleGrabQueueItem(item)}
                          className="h-7 rounded-xl px-2 text-xs text-emerald-500 hover:bg-emerald-500/10"
                          aria-label={t("grabForceDownload")}
                        >
                          {grabbingId === item.id ? <Spinner className="size-3" /> : <IconDownload className="size-3.5" />}
                        </Button>
                        <Button
                          variant="ghost"
                          size="s"
                          disabled={isRemoving}
                          onClick={() => handleRemoveQueueItem(item)}
                          className="h-7 rounded-xl px-2 text-xs text-negative-vibrant hover:bg-negative-vibrant/10"
                          aria-label={t("cancelRemoveQueue")}
                        >
                          {isRemoving ? <Spinner className="size-3" /> : <IconTrash className="size-3.5" />}
                        </Button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
