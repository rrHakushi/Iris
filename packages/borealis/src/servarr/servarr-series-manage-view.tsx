"use client"

import React, { useState, useEffect, useCallback, useMemo } from "react"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { Button } from "@NamelessLiberty/hephaestus"
import { Badge } from "@NamelessLiberty/hephaestus"
import { Checkbox } from "@NamelessLiberty/hephaestus"
import { Input } from "@NamelessLiberty/hephaestus"
import { Spinner } from "@NamelessLiberty/hephaestus"
import { Dialog, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@NamelessLiberty/hephaestus"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@NamelessLiberty/hephaestus"
import { Label } from "@NamelessLiberty/hephaestus"
import { Switch } from "@NamelessLiberty/hephaestus"
import { servarrRequest, type ServarrApp } from "./servarr-client"
import { useServarrRealtime } from "./use-servarr-realtime"
import { IconSearch, IconFolder, IconTrash, IconRefresh, IconArrowsSort, IconCheck, IconEye, IconEyeOff, IconDeviceTv, IconMovie, IconListCheck, IconFilter } from "@NamelessLiberty/hephaestus/icons"
import { elysia } from "@/lib/elysia"
import { dedupGet, invalidateDedup } from "@/lib/request-dedup"
import { toast } from "@NamelessLiberty/hephaestus"
import { cn } from "@NamelessLiberty/hephaestus"
import { ServarrInteractiveSearchDialog } from "./servarr-interactive-search-dialog"
import { ServarrFileManagerDialog } from "./servarr-file-manager-dialog"
import { useTranslations } from "next-intl"

export interface ServarrSeriesManageViewProps {
  provider: "SONARR" | "RADARR"
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—"
  try {
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  } catch {
    return dateStr
  }
}

export function ServarrSeriesManageView({ provider }: ServarrSeriesManageViewProps) {
  const tUi = useTranslations("borealis.servarr")
  const { data: session, status: authStatus } = useSession()
  const pageTitle = provider === "RADARR" ? "Radarr" : "Sonarr"
  const itemNoun = provider === "RADARR" ? "movie" : "series"

  const [items, setItems] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [filter, setFilter] = useState<"all" | "monitored" | "unmonitored" | "downloaded" | "missing">("all")
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())

  // Modal states for File Manager and Interactive Search
  const [activeSearchItem, setActiveSearchItem] = useState<{
    id: number
    title: string
  } | null>(null)
  const [activeFileItem, setActiveFileItem] = useState<{
    id: number
    title: string
  } | null>(null)

  // Bulk action states
  const [isBulkOperating, setIsBulkOperating] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [deleteFilesOnDisk, setDeleteFilesOnDisk] = useState(false)
  const [addImportListExclusion, setAddImportListExclusion] = useState(false)

  // Extended mass edit & Season Pass state
  const app: ServarrApp = provider === "RADARR" ? "radarr" : "sonarr"
  const [qualityProfiles, setQualityProfiles] = useState<{ id: number; name: string }[]>([])
  const [rootFolders, setRootFolders] = useState<{ id: number; path: string }[]>([])
  const [tags, setTags] = useState<{ id: number; label: string }[]>([])
  const [bulkQualityId, setBulkQualityId] = useState<string>("")
  const [bulkRootFolder, setBulkRootFolder] = useState<string>("")
  const [bulkTagId, setBulkTagId] = useState<string>("")
  const [bulkMinAvailability, setBulkMinAvailability] = useState<string>("")
  const [moveFilesOnFolderChange, setMoveFilesOnFolderChange] = useState(false)
  const [isSeasonPassOpen, setIsSeasonPassOpen] = useState(false)
  const [seasonPassMonitor, setSeasonPassMonitor] = useState<string>("all")

  const inFlightRef = React.useRef(false)
  const lastLoadedKeyRef = React.useRef<string | null>(null)

  const loadMedia = useCallback(
    async (silent = false, force = false) => {
      if (authStatus === "loading") return
      if (!silent && inFlightRef.current) return
      inFlightRef.current = true
      if (!silent) setIsLoading(true)
      try {
        const res = (await dedupGet(
          `servarr:${provider}:library`,
          () =>
            provider === "RADARR"
              ? elysia.servarr.radarr.library.get({
                  fetch: { credentials: "include" },
                })
              : elysia.servarr.sonarr.library.get({
                  fetch: { credentials: "include" },
                }),
          { force, ttlMs: 3000 }
        )) as any

        if (res?.data?.success && Array.isArray(res.data.items)) {
          setItems(res.data.items)
        } else {
          setItems([])
        }
      } catch {
        toast.error(`Failed to load ${pageTitle} library`)
      } finally {
        if (!silent) setIsLoading(false)
        inFlightRef.current = false
      }
    },
    [provider, pageTitle, authStatus]
  )

  useEffect(() => {
    if (authStatus === "loading") return
    if (lastLoadedKeyRef.current === provider) return
    lastLoadedKeyRef.current = provider
    loadMedia()
    void (async () => {
      try {
        const [qpRes, rfRes, tagRes] = await Promise.all([
          servarrRequest<{ id: number; name: string }[]>(app, "/rules/qualityprofile"),
          servarrRequest<{ id: number; path: string }[]>(app, "/rules/rootfolder"),
          servarrRequest<{ id: number; label: string }[]>(app, "/rules/tag"),
        ])
        if (qpRes.ok && Array.isArray(qpRes.data)) setQualityProfiles(qpRes.data)
        if (rfRes.ok && Array.isArray(rfRes.data)) setRootFolders(rfRes.data)
        if (tagRes.ok && Array.isArray(tagRes.data)) setTags(tagRes.data)
      } catch {
        // Non-fatal
      }
    })()
  }, [authStatus, provider, app, loadMedia])

  useServarrRealtime({
    app,
    topics: ["movie", "series", "command", "moviefile", "episodefile"],
    onSync: () => {
      void loadMedia(true, true)
    },
    fallbackPollMs: 45_000,
  })

  const applyBulkEditorPatch = async (patch: Record<string, any>) => {
    if (selectedIds.size === 0) return
    setIsBulkOperating(true)
    try {
      const ids = Array.from(selectedIds)
      const payload = app === "radarr" ? { movieIds: ids, ...patch } : { seriesIds: ids, ...patch }
      const res = await servarrRequest(app, app === "radarr" ? "/movie/editor" : "/series/editor", {
        method: "PUT",
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error(res.error || "Bulk update failed")
      toast.success(`Updated ${ids.length} ${itemNoun}(s)`)
      await loadMedia(true, true)
    } catch (err: any) {
      toast.error(err?.message || "Bulk update failed")
    } finally {
      setIsBulkOperating(false)
    }
  }

  const handleSeasonPassApply = async () => {
    if (app !== "sonarr" || selectedIds.size === 0) return
    setIsBulkOperating(true)
    try {
      const ids = Array.from(selectedIds)
      const res = await servarrRequest("sonarr", "/seasonpass", {
        method: "POST",
        body: JSON.stringify({
          series: ids.map((id) => ({ id })),
          monitoringOptions: { monitor: seasonPassMonitor },
        }),
      })
      if (!res.ok) throw new Error(res.error || "Season Pass update failed")
      toast.success(`Season Pass applied to ${ids.length} series`)
      setIsSeasonPassOpen(false)
      await loadMedia(true, true)
    } catch (err: any) {
      toast.error(err?.message || "Season Pass update failed")
    } finally {
      setIsBulkOperating(false)
    }
  }

  // Filtered Items
  const processedItems = useMemo(() => {
    let list = [...items]

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      list = list.filter((i) => i.title?.toLowerCase().includes(q) || i.originalTitle?.toLowerCase().includes(q) || i.year?.toString().includes(q))
    }

    if (filter === "monitored") {
      list = list.filter((i) => i.monitored)
    } else if (filter === "unmonitored") {
      list = list.filter((i) => !i.monitored)
    } else if (filter === "downloaded") {
      list = list.filter((i) => i.hasFile)
    } else if (filter === "missing") {
      list = list.filter((i) => !i.hasFile && i.monitored)
    }

    return list
  }, [items, searchQuery, filter])

  // Selection handlers
  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAll = () => {
    if (selectedIds.size === processedItems.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(processedItems.map((i) => Number(i.id))))
    }
  }

  // Bulk Operations
  const handleBulkMonitored = async (monitored: boolean) => {
    const ids = Array.from(selectedIds)
    if (ids.length === 0) return

    setIsBulkOperating(true)
    try {
      let res: any
      if (provider === "RADARR") {
        res = await elysia.servarr.radarr.manage.put({ movieIds: ids, monitored }, { fetch: { credentials: "include" } })
      } else {
        res = await elysia.servarr.sonarr.manage.put({ seriesIds: ids, monitored }, { fetch: { credentials: "include" } })
      }

      if (res?.data?.success) {
        toast.success(`Set ${ids.length} ${itemNoun}s to ${monitored ? "Monitored" : "Unmonitored"}`)
        await loadMedia(true, true)
        setSelectedIds(new Set())
      } else {
        toast.error((res?.data as any)?.message || "Failed to update monitored status")
      }
    } catch {
      toast.error("Bulk update failed")
    } finally {
      setIsBulkOperating(false)
    }
  }

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds)
    if (ids.length === 0) return

    setIsBulkOperating(true)
    try {
      let res: any
      if (provider === "RADARR") {
        res = await elysia.servarr.radarr.manage.delete(
          {
            movieIds: ids,
            deleteFiles: deleteFilesOnDisk,
            addImportListExclusion,
          },
          { fetch: { credentials: "include" } }
        )
      } else {
        res = await elysia.servarr.sonarr.manage.delete(
          {
            seriesIds: ids,
            deleteFiles: deleteFilesOnDisk,
            addImportListExclusion,
          },
          { fetch: { credentials: "include" } }
        )
      }

      if (res?.data?.success) {
        toast.success(`Deleted ${ids.length} ${itemNoun}s successfully`)
        setIsDeleteDialogOpen(false)
        setSelectedIds(new Set())
        await loadMedia(true, true)
      } else {
        toast.error((res?.data as any)?.message || "Failed to delete items")
      }
    } catch {
      toast.error("Bulk delete failed")
    } finally {
      setIsBulkOperating(false)
    }
  }

  return (
    <div className="flex w-full flex-1 flex-col overflow-x-hidden p-4 pb-24 md:p-6">
      {/* Header Toolbar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5 border-b border-border/60 pb-3.5">
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary-vibrant/10 text-primary-vibrant">{provider === "RADARR" ? <IconMovie className="size-5" /> : <IconDeviceTv className="size-5" />}</div>
          <div>
            <h2 className="text-sm font-bold text-foreground">Manage {provider === "RADARR" ? "Movies" : "Series"}</h2>
            <p className="text-xs text-grey-vibrant">{tUi("massEditorDesc")}</p>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search Input */}
          <div className="relative w-40 sm:w-56">
            <IconSearch className="absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-grey-vibrant" />
            <Input type="text" placeholder={`Filter ${itemNoun}s...`} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="h-8 ps-8 text-xs" />
          </div>

          {/* Filter Toggle */}
          <div className="flex items-center rounded-xl border border-border/60 bg-accent/40 p-0.5">
            {(
              [
                { id: "all", label: "All" },
                { id: "downloaded", label: "Downloaded" },
                { id: "missing", label: "Wanted" },
                { id: "unmonitored", label: "Unmonitored" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn("cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-all select-none", filter === f.id ? "bg-background text-foreground shadow-xs" : "text-grey-vibrant hover:text-foreground")}
              >
                {f.label}
              </button>
            ))}
          </div>

          <Button variant="outline" size="s" onClick={() => loadMedia(true, true)} className="h-8 gap-1.5 rounded-xl text-xs">
            <IconRefresh className="size-3.5" />
            <span>{tUi("refresh")}</span>
          </Button>
        </div>
      </div>

      {/* Main Table Area */}
      {isLoading ? (
        <div className="flex flex-1 flex-col items-center justify-center py-24">
          <Spinner className="size-8 text-primary-vibrant" />
          <p className="mt-3 text-xs text-grey-vibrant">Loading {itemNoun}s for management...</p>
        </div>
      ) : processedItems.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-20 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl border border-border/50 bg-accent/40 text-grey-vibrant">{provider === "RADARR" ? <IconMovie className="size-6" /> : <IconDeviceTv className="size-6" />}</div>
          <h3 className="mt-3 text-sm font-semibold text-foreground">No {itemNoun}s found</h3>
          <p className="mt-1 max-w-sm text-xs text-grey-vibrant">{searchQuery ? `No items match "${searchQuery}".` : `Your ${pageTitle} library currently has no media items.`}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border/40 bg-surface text-surface-foreground shadow-xs ring-1 ring-foreground/5 dark:ring-foreground/10">
          <table className="w-full border-collapse text-start text-xs">
            <thead>
              <tr className="border-b border-border/40 bg-accent/40 font-semibold text-grey-vibrant">
                <th className="w-8 p-3.5 text-center">
                  <Checkbox checked={selectedIds.size > 0 && selectedIds.size === processedItems.length} onChange={toggleSelectAll} />
                </th>
                <th className="p-3.5 text-start">{tUi("title")}</th>
                <th className="p-3.5 text-start">{tUi("year")}</th>
                <th className="p-3.5 text-start">{tUi("status")}</th>
                <th className="p-3.5 text-start">{tUi("qualityProfile")}</th>
                <th className="p-3.5 text-start">{tUi("added")}</th>
                <th className="p-3.5 text-end">{tUi("actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {processedItems.map((item) => {
                const isSelected = selectedIds.has(Number(item.id))

                return (
                  <tr key={item.id} className={cn("transition-colors", isSelected ? "bg-primary-vibrant/5 dark:bg-primary-vibrant/10" : "hover:bg-accent/30")}>
                    <td className="p-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                      <Checkbox checked={isSelected} onChange={() => toggleSelect(Number(item.id))} />
                    </td>

                    <td className="p-3.5 font-medium text-foreground">
                      <div className="flex items-center gap-2.5">
                        {item.posterUrl ? (
                          <img src={item.posterUrl} alt={item.title} className="size-8 rounded-lg object-cover" />
                        ) : (
                          <div className="flex size-8 items-center justify-center rounded-lg bg-accent/60 text-grey-vibrant">{provider === "RADARR" ? <IconMovie className="size-4" /> : <IconDeviceTv className="size-4" />}</div>
                        )}
                        <div>
                          <div className="max-w-xs truncate font-heading font-semibold text-foreground">{item.title}</div>
                          {item.originalTitle && item.originalTitle !== item.title && <div className="max-w-xs truncate text-[10px] text-grey-vibrant">{item.originalTitle}</div>}
                        </div>
                      </div>
                    </td>

                    <td className="p-3.5 font-mono text-grey-vibrant">{item.year || "—"}</td>

                    <td className="p-3.5">
                      <Badge
                        variant="outline"
                        className={cn(
                          "py-0 text-[10px] font-semibold",
                          item.hasFile ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-500" : item.monitored ? "border-primary/20 bg-primary-vibrant/10 text-primary-vibrant" : "bg-accent text-grey-vibrant"
                        )}
                      >
                        {item.hasFile ? "Downloaded" : item.monitored ? "Wanted" : "Unmonitored"}
                      </Badge>
                    </td>

                    <td className="p-3.5 text-grey-vibrant">{item.qualityProfile || "Any"}</td>

                    <td className="p-3.5 text-grey-vibrant">{formatDate(item.added)}</td>

                    <td className="p-3.5 text-end">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Interactive Release Search */}
                        <Button
                          variant="ghost"
                          size="s"
                          onClick={() =>
                            setActiveSearchItem({
                              id: Number(item.id),
                              title: item.title,
                            })
                          }
                          className="h-7 rounded-xl px-2 text-xs text-primary-vibrant hover:bg-primary-vibrant/10"
                          aria-label={tUi("interactiveSearchManual")}
                        >
                          <IconSearch className="size-3.5" />
                          <span className="ms-1 hidden sm:inline">{tUi("search")}</span>
                        </Button>

                        {/* Manage Files on Disk */}
                        <Button
                          variant="ghost"
                          size="s"
                          onClick={() =>
                            setActiveFileItem({
                              id: Number(item.id),
                              title: item.title,
                            })
                          }
                          className="h-7 rounded-xl px-2 text-xs text-amber-500 hover:bg-amber-500/10"
                          aria-label={tUi("manageDiskFiles")}
                        >
                          <IconFolder className="size-3.5" />
                          <span className="ms-1 hidden sm:inline">{tUi("files")}</span>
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

      {/* Floating Bulk Actions Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed inset-x-0 bottom-6 z-30 flex justify-center px-4">
          <div className="flex max-w-5xl flex-wrap items-center gap-2 rounded-2xl border border-border/80 bg-surface/95 p-2 shadow-xl backdrop-blur-md">
            <span className="ps-2 pe-1 text-xs font-bold text-foreground">{selectedIds.size} Selected</span>

            <div className="h-4 w-px bg-border/80" />

            <Button variant="outline" size="s" disabled={isBulkOperating} onClick={() => handleBulkMonitored(true)} className="h-8 gap-1.5 rounded-xl text-xs">
              <IconEye className="size-3.5 text-primary-vibrant" />
              <span>{tUi("monitor")}</span>
            </Button>

            <Button variant="outline" size="s" disabled={isBulkOperating} onClick={() => handleBulkMonitored(false)} className="h-8 gap-1.5 rounded-xl text-xs">
              <IconEyeOff className="size-3.5 text-grey-vibrant" />
              <span>{tUi("unmonitor")}</span>
            </Button>

            {qualityProfiles.length > 0 && (
              <div className="flex items-center gap-1">
                <Select value={bulkQualityId || null} onValueChange={(k) => setBulkQualityId(String(k ?? ""))} placeholder={tUi("qualityProfile")}>
                  <SelectTrigger className="h-8 w-36 rounded-xl text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                      {qualityProfiles.map((qp) => (
                        <SelectItem key={qp.id} id={String(qp.id)}>
                          {qp.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                <Button
                  size="s"
                  variant="outline"
                  disabled={!bulkQualityId || isBulkOperating}
                  onClick={() =>
                    applyBulkEditorPatch({
                      qualityProfileId: Number(bulkQualityId),
                    })
                  }
                  className="h-8 rounded-xl text-xs"
                >
                  Apply
                </Button>
              </div>
            )}

            {rootFolders.length > 0 && (
              <div className="flex items-center gap-1">
                <Select value={bulkRootFolder || null} onValueChange={(k) => setBulkRootFolder(String(k ?? ""))} placeholder={tUi("rootFolder")}>
                  <SelectTrigger className="h-8 w-36 rounded-xl text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                      {rootFolders.map((rf) => (
                        <SelectItem key={rf.id} id={rf.path}>
                          {rf.path}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                <label className="flex cursor-pointer items-center gap-1 text-[11px] text-grey-vibrant">
                  <Checkbox checked={moveFilesOnFolderChange} onChange={(v) => setMoveFilesOnFolderChange(Boolean(v))} />
                  <span>{tUi("move")}</span>
                </label>
                <Button
                  size="s"
                  variant="outline"
                  disabled={!bulkRootFolder || isBulkOperating}
                  onClick={() =>
                    applyBulkEditorPatch({
                      rootFolderPath: bulkRootFolder,
                      moveFiles: moveFilesOnFolderChange,
                    })
                  }
                  className="h-8 rounded-xl text-xs"
                >
                  Set Folder
                </Button>
              </div>
            )}

            {tags.length > 0 && (
              <div className="flex items-center gap-1">
                <Select value={bulkTagId || null} onValueChange={(k) => setBulkTagId(String(k ?? ""))} placeholder={tUi("tagPlaceholder")}>
                  <SelectTrigger className="h-8 w-28 rounded-xl text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                      {tags.map((t) => (
                        <SelectItem key={t.id} id={String(t.id)}>
                          {t.label}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                <Button
                  size="s"
                  variant="outline"
                  disabled={!bulkTagId || isBulkOperating}
                  onClick={() =>
                    applyBulkEditorPatch({
                      tags: [Number(bulkTagId)],
                      applyTags: "add",
                    })
                  }
                  className="h-8 rounded-xl text-xs"
                >
                  +Tag
                </Button>
              </div>
            )}

            {app === "radarr" && (
              <div className="flex items-center gap-1">
                <Select value={bulkMinAvailability || null} onValueChange={(k) => setBulkMinAvailability(String(k ?? ""))} placeholder={tUi("minAvailabilityPlaceholder")}>
                  <SelectTrigger className="h-8 w-36 rounded-xl text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                      <SelectItem id="announced">{tUi("announced")}</SelectItem>
                      <SelectItem id="inCinemas">{tUi("inCinemas")}</SelectItem>
                      <SelectItem id="released">{tUi("released")}</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  size="s"
                  variant="outline"
                  disabled={!bulkMinAvailability || isBulkOperating}
                  onClick={() =>
                    applyBulkEditorPatch({
                      minimumAvailability: bulkMinAvailability,
                    })
                  }
                  className="h-8 rounded-xl text-xs"
                >
                  Set
                </Button>
              </div>
            )}

            {app === "sonarr" && (
              <Button variant="outline" size="s" disabled={isBulkOperating} onClick={() => setIsSeasonPassOpen(true)} className="h-8 gap-1.5 rounded-xl text-xs">
                <IconListCheck className="size-3.5 text-primary-vibrant" />
                <span>{tUi("seasonPass")}</span>
              </Button>
            )}

            <Button variant="destructive" size="s" disabled={isBulkOperating} onClick={() => setIsDeleteDialogOpen(true)} className="h-8 gap-1.5 rounded-xl text-xs">
              <IconTrash className="size-3.5" />
              <span>{tUi("delete")}</span>
            </Button>
          </div>
        </div>
      )}

      {/* Sonarr Season Pass Modal */}
      <Dialog open={isSeasonPassOpen} onOpenChange={(open) => !open && setIsSeasonPassOpen(false)} className="p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{tUi("sonarrSeasonPass")}</DialogTitle>
          <DialogDescription>Apply a season &amp; episode monitoring preset to {selectedIds.size} selected series.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs">{tUi("monitoringStrategy")}</Label>
            <Select value={seasonPassMonitor} onValueChange={(k) => setSeasonPassMonitor(String(k ?? "all"))}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                  <SelectItem id="all">{tUi("allEpisodes")}</SelectItem>
                  <SelectItem id="future">{tUi("futureEpisodes")}</SelectItem>
                  <SelectItem id="missing">{tUi("missingEpisodes")}</SelectItem>
                  <SelectItem id="existing">{tUi("existingEpisodes")}</SelectItem>
                  <SelectItem id="firstSeason">{tUi("firstSeason")}</SelectItem>
                  <SelectItem id="lastSeason">{tUi("lastSeason")}</SelectItem>
                  <SelectItem id="latestSeason">{tUi("latestSeason")}</SelectItem>
                  <SelectItem id="pilot">{tUi("pilotEpisode")}</SelectItem>
                  <SelectItem id="none">{tUi("none")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" size="s" onClick={() => setIsSeasonPassOpen(false)}>
            Cancel
          </Button>
          <Button size="s" disabled={isBulkOperating} onClick={handleSeasonPassApply}>
            {isBulkOperating ? "Applying..." : "Apply Season Pass"}
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Interactive Search Modal */}
      {activeSearchItem && <ServarrInteractiveSearchDialog open={Boolean(activeSearchItem)} onClose={() => setActiveSearchItem(null)} provider={provider} mediaId={activeSearchItem.id} mediaTitle={activeSearchItem.title} />}

      {/* File Manager Modal */}
      {activeFileItem && (
        <ServarrFileManagerDialog open={Boolean(activeFileItem)} onClose={() => setActiveFileItem(null)} provider={provider} mediaId={activeFileItem.id} mediaTitle={activeFileItem.title} onFileDeleted={() => loadMedia(true)} />
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={(open) => !open && setIsDeleteDialogOpen(false)} className="p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold text-rose-500">
            <IconTrash className="size-5" />
            <span>
              Delete {selectedIds.size} {itemNoun}s
            </span>
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs text-grey-vibrant">
            Are you sure you want to remove the selected {itemNoun}s from {pageTitle}?
          </DialogDescription>
        </DialogHeader>

        <div className="my-2 space-y-2.5">
          <label htmlFor="bulk-exclusion-checkbox" className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-border/40 bg-accent/20 p-3.5 transition-colors hover:bg-accent/30">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-foreground">{tUi("addListExclusion")}</div>
              <div className="text-[11px] leading-normal text-grey-vibrant">Prevent selected {itemNoun}s from being re-added by lists</div>
            </div>
            <Checkbox id="bulk-exclusion-checkbox" checked={addImportListExclusion} onChange={(selected: boolean) => setAddImportListExclusion(selected)} className="mt-0.5 shrink-0" />
          </label>

          <label htmlFor="bulk-delete-files-checkbox" className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-border/40 bg-accent/20 p-3.5 transition-colors hover:bg-accent/30">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-foreground">{tUi("deleteMediaFiles")}</div>
              <div className="text-[11px] leading-normal text-grey-vibrant">{tUi("deleteMediaFilesDesc")}</div>
            </div>
            <Checkbox id="bulk-delete-files-checkbox" checked={deleteFilesOnDisk} onChange={(selected: boolean) => setDeleteFilesOnDisk(selected)} className="mt-0.5 shrink-0" />
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="outline" size="s" onClick={() => setIsDeleteDialogOpen(false)} className="h-8 rounded-xl text-xs">
            Cancel
          </Button>
          <Button variant="destructive" size="s" disabled={isBulkOperating} onClick={handleBulkDelete} className="h-8 gap-1.5 rounded-xl text-xs">
            {isBulkOperating ? <Spinner className="size-3.5" /> : <IconTrash className="size-3.5" />}
            <span>Delete {selectedIds.size} Items</span>
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
