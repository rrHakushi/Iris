"use client"

import React, { useState, useEffect, useMemo } from "react"
import { Dialog, DialogHeader, DialogTitle, DialogDescription } from "@NamelessLiberty/hephaestus"
import { Button } from "@NamelessLiberty/hephaestus"
import { Input } from "@NamelessLiberty/hephaestus"
import { Badge } from "@NamelessLiberty/hephaestus"
import { Spinner } from "@NamelessLiberty/hephaestus"
import { IconSearch, IconDownload, IconAlertTriangle, IconArrowsSort, IconRefresh, IconFilter, IconServer } from "@NamelessLiberty/hephaestus/icons"
import { elysia } from "@/lib/elysia"
import { toast } from "@NamelessLiberty/hephaestus"
import { cn } from "@NamelessLiberty/hephaestus"
import { useTranslations } from "next-intl"

export interface ServarrInteractiveSearchDialogProps {
  isOpen: boolean
  onClose: () => void
  provider: "SONARR" | "RADARR"
  mediaId: number
  mediaTitle: string
  seasonNumber?: number
  seasonTitle?: string
  episodeId?: number
  episodeTitle?: string
}

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes === 0) return "—"
  const k = 1024
  const sizes = ["B", "KB", "MB", "GB", "TB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

function formatAge(ageHours?: number, publishDate?: string): string {
  if (typeof ageHours === "number") {
    if (ageHours < 24) return `${Math.max(1, Math.round(ageHours))}h ago`
    return `${Math.round(ageHours / 24)}d ago`
  }
  if (publishDate) {
    const diffMs = Date.now() - new Date(publishDate).getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    if (diffDays <= 0) return "Today"
    return `${diffDays}d ago`
  }
  return "—"
}

export function ServarrInteractiveSearchDialog({ isOpen, onClose, provider, mediaId, mediaTitle, seasonNumber, seasonTitle, episodeId, episodeTitle }: ServarrInteractiveSearchDialogProps) {
  const t = useTranslations("borealis.servarr")
  const [isLoading, setIsLoading] = useState(false)
  const [releases, setReleases] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedIndexerId, setSelectedIndexerId] = useState<number | undefined>(undefined)
  const [availableIndexers, setAvailableIndexers] = useState<Array<{ id: number; name: string }>>([])
  const [searchFilter, setSearchFilter] = useState("")
  const [sortKey, setSortKey] = useState<"seeders" | "size" | "age" | "quality">("seeders")
  const [sortAsc, setSortAsc] = useState(false)
  const [grabbingGuid, setGrabbingGuid] = useState<string | null>(null)

  // Compute initial default search string
  const defaultSearchTerm = useMemo(() => {
    if (!mediaTitle) return ""
    if (episodeTitle) {
      return `${mediaTitle} ${episodeTitle}`
    }
    if (seasonNumber !== undefined) {
      return `${mediaTitle} S${String(seasonNumber).padStart(2, "0")}`
    }
    return mediaTitle
  }, [mediaTitle, episodeTitle, seasonNumber])

  // Fetch configured indexers
  const fetchIndexers = async () => {
    try {
      let res: any
      if (provider === "RADARR") {
        res = await elysia.servarr.radarr.indexer.get({
          fetch: { credentials: "include" },
        })
      } else {
        res = await elysia.servarr.sonarr.indexer.get({
          fetch: { credentials: "include" },
        })
      }
      if (res?.data?.success && Array.isArray(res.data.indexers)) {
        setAvailableIndexers(
          res.data.indexers
            .filter((idx: any) => idx.enableRss || idx.enableInteractiveSearch || idx.enableAutomaticSearch || idx.name)
            .map((idx: any) => ({
              id: idx.id,
              name: idx.name || `Indexer #${idx.id}`,
            }))
        )
      }
    } catch {
      // Fallback: indexers will be auto-extracted from release results
    }
  }

  // Fetch releases from indexers
  const fetchReleases = async (overrideTerm?: string) => {
    if (!mediaId) return
    setIsLoading(true)
    try {
      let res: any
      const trimmedTerm = (overrideTerm ?? searchTerm).trim()
      const isCustomTerm = Boolean(trimmedTerm) && trimmedTerm !== defaultSearchTerm.trim()

      if (provider === "RADARR") {
        res = await elysia.servarr.radarr.release.get({
          query: {
            ...(isCustomTerm ? { term: trimmedTerm } : { movieId: mediaId }),
            ...(selectedIndexerId ? { indexerId: selectedIndexerId } : {}),
          },
          fetch: { credentials: "include" },
        })
      } else {
        res = await elysia.servarr.sonarr.release.get({
          query: {
            ...(isCustomTerm
              ? { term: trimmedTerm }
              : {
                  seriesId: mediaId,
                  ...(seasonNumber !== undefined ? { seasonNumber } : {}),
                  ...(episodeId ? { episodeId } : {}),
                }),
            ...(selectedIndexerId ? { indexerId: selectedIndexerId } : {}),
          },
          fetch: { credentials: "include" },
        })
      }

      if (res?.data?.success && Array.isArray(res.data.releases)) {
        setReleases(res.data.releases)

        // Merge any new indexers found in results into availableIndexers
        const foundIndexers = new Map<number, string>()
        res.data.releases.forEach((r: any) => {
          if (r.indexerId && r.indexer) {
            foundIndexers.set(r.indexerId, r.indexer)
          }
        })
        if (foundIndexers.size > 0) {
          setAvailableIndexers((prev) => {
            const map = new Map<number, string>()
            prev.forEach((i) => map.set(i.id, i.name))
            foundIndexers.forEach((name, id) => map.set(id, name))
            return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
          })
        }
      } else {
        setReleases([])
      }
    } catch {
      toast.error("Failed to query indexers for releases")
      setReleases([])
    } finally {
      setIsLoading(false)
    }
  }

  // Reset and initialize on open
  useEffect(() => {
    if (isOpen) {
      setSearchTerm(defaultSearchTerm)
      setSelectedIndexerId(undefined)
      setSearchFilter("")
      fetchIndexers()
      fetchReleases(defaultSearchTerm)
    } else {
      setReleases([])
      setSearchFilter("")
    }
  }, [isOpen, mediaId, seasonNumber, episodeId])

  const handleGrabRelease = async (release: any) => {
    const guid = release.guid || release.downloadUrl || release.title
    setGrabbingGuid(guid)
    try {
      let res: any
      if (provider === "RADARR") {
        res = await elysia.servarr.radarr.release.post(
          {
            guid: release.guid,
            indexerId: release.indexerId,
            title: release.title,
            downloadUrl: release.downloadUrl,
            protocol: release.protocol,
            publishDate: release.publishDate,
          },
          { fetch: { credentials: "include" } }
        )
      } else {
        res = await elysia.servarr.sonarr.release.post(
          {
            guid: release.guid,
            indexerId: release.indexerId,
            title: release.title,
            downloadUrl: release.downloadUrl,
            protocol: release.protocol,
            publishDate: release.publishDate,
          },
          { fetch: { credentials: "include" } }
        )
      }

      if (res?.error) {
        toast.error((res.error.value as any)?.message || "Failed to grab release")
      } else {
        toast.success(`Release "${release.title}" sent to download client!`)
        onClose()
      }
    } catch {
      toast.error("Failed to send release to download client")
    } finally {
      setGrabbingGuid(null)
    }
  }

  // Filter and sort releases client-side
  const filteredReleases = useMemo(() => {
    let list = [...releases]

    // Filter by selected indexer if not queried at indexer level
    if (selectedIndexerId) {
      list = list.filter((rel) => rel.indexerId === selectedIndexerId)
    }

    // Quick text filter
    if (searchFilter.trim()) {
      const q = searchFilter.toLowerCase().trim()
      list = list.filter((rel) => (rel.title || "").toLowerCase().includes(q) || (rel.indexer || "").toLowerCase().includes(q) || (rel.quality?.quality?.name || "").toLowerCase().includes(q))
    }

    list.sort((a, b) => {
      let diff = 0
      if (sortKey === "seeders") {
        diff = (a.seeders ?? 0) - (b.seeders ?? 0)
      } else if (sortKey === "size") {
        diff = (a.size ?? 0) - (b.size ?? 0)
      } else if (sortKey === "age") {
        diff = (a.ageHours ?? 0) - (b.ageHours ?? 0)
      } else if (sortKey === "quality") {
        const qA = a.quality?.quality?.name || ""
        const qB = b.quality?.quality?.name || ""
        diff = qA.localeCompare(qB)
      }
      return sortAsc ? diff : -diff
    })

    return list
  }, [releases, selectedIndexerId, searchFilter, sortKey, sortAsc])

  const targetDescription = episodeTitle
    ? `Episode: "${episodeTitle}"`
    : seasonTitle
      ? `${seasonTitle} Release Packs`
      : seasonNumber !== undefined
        ? `Season ${seasonNumber} Release Packs`
        : provider === "SONARR"
          ? "All Series & Season Releases"
          : "Movie Releases"

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()} className="sm:max-w-4xl">
      <div className="min-w-0 gap-4 flex w-full flex-col">
        <DialogHeader>
          <div className="pe-8 flex items-center justify-between">
            <div>
              <DialogTitle className="gap-2 text-base font-semibold flex items-center font-heading">
                <IconSearch className="size-4 text-primary-vibrant" />
                <span>{t("interactiveSearchTitle")}</span>
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-grey-vibrant">
                <span className="font-semibold text-foreground/80">{mediaTitle}</span>
                {" • "}
                <span>{targetDescription}</span>
              </DialogDescription>
            </div>
            <Button variant="outline" size="s" onClick={() => fetchReleases()} disabled={isLoading} className="h-8 gap-1.5 rounded-xl text-xs">
              {isLoading ? <Spinner className="size-3.5" /> : <IconRefresh className="size-3.5" />}
              <span>{t("refresh")}</span>
            </Button>
          </div>
        </DialogHeader>

        {/* Primary Search Controls: Search String & Indexer Picker */}
        <div className="gap-2 rounded-2xl p-3 sm:flex-row sm:items-center flex flex-col items-stretch border border-border/40 bg-accent/30">
          {/* Editable Search Query String */}
          <div className="relative min-w-[220px] flex-1">
            <IconSearch className="start-2.5 size-3.5 absolute top-1/2 -translate-y-1/2 text-grey-vibrant" />
            <Input
              type="text"
              placeholder={t("searchQueryPlaceholder")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && fetchReleases()}
              className="h-8 rounded-xl ps-8 text-xs w-full bg-background font-mono"
            />
          </div>

          {/* Indexer Selection Dropdown */}
          <div className="gap-1.5 flex shrink-0 items-center">
            <IconServer className="size-3.5 sm:block hidden shrink-0 text-grey-vibrant" />
            <select
              value={selectedIndexerId ?? ""}
              onChange={(e) => {
                const val = e.target.value ? Number(e.target.value) : undefined
                setSelectedIndexerId(val)
              }}
              className="h-8 rounded-xl px-2.5 text-xs font-medium max-w-[180px] truncate border border-border/60 bg-background text-foreground outline-hidden"
            >
              <option value="" className="bg-surface text-foreground">
                All Indexers ({availableIndexers.length > 0 ? availableIndexers.length : "Auto"})
              </option>
              {availableIndexers.map((idx) => (
                <option key={idx.id} value={idx.id} className="bg-surface text-foreground">
                  {idx.name}
                </option>
              ))}
            </select>
          </div>

          {/* Search Button */}
          <Button size="s" onClick={() => fetchReleases()} disabled={isLoading} className="h-8 gap-1.5 rounded-xl text-xs font-semibold shadow-xs shrink-0">
            {isLoading ? <Spinner className="size-3.5" /> : <IconSearch className="size-3.5" />}
            <span>{t("searchIndexers")}</span>
          </Button>
        </div>

        {/* Secondary Filter & Sort Toolbar */}
        <div className="gap-2.5 pb-2.5 flex w-full flex-wrap items-center justify-between border-b border-border/40">
          {/* Quick client-side filter */}
          <div className="w-56 relative">
            <IconFilter className="start-2.5 size-3.5 absolute top-1/2 -translate-y-1/2 text-grey-vibrant" />
            <Input type="text" placeholder={t("filterReleasesPlaceholder")} value={searchFilter} onChange={(e) => setSearchFilter(e.target.value)} className="h-7 rounded-xl ps-8 text-xs w-full" />
          </div>

          {/* Sort controls */}
          <div className="gap-2 text-xs flex items-center text-grey-vibrant">
            <span className="text-[11px]">{t("sortLabel")}</span>
            <select value={sortKey} onChange={(e) => setSortKey(e.target.value as any)} className="h-7 px-2 py-0.5 text-xs font-medium rounded-lg border border-border/60 bg-accent/30 text-foreground outline-hidden">
              <option value="seeders" className="bg-surface text-foreground">
                Seeders / Peers
              </option>
              <option value="size" className="bg-surface text-foreground">
                Size
              </option>
              <option value="age" className="bg-surface text-foreground">
                Age
              </option>
              <option value="quality" className="bg-surface text-foreground">
                Quality
              </option>
            </select>
            <button type="button" onClick={() => setSortAsc(!sortAsc)} className="rounded p-1 cursor-pointer text-grey-vibrant hover:text-foreground" title={sortAsc ? "Ascending" : "Descending"}>
              <IconArrowsSort className="size-3.5" />
            </button>
            <span className="ms-1 font-mono text-[11px] text-grey-vibrant/80">
              ({filteredReleases.length} release
              {filteredReleases.length !== 1 ? "s" : ""})
            </span>
          </div>
        </div>

        {/* Release Table / List */}
        <div className="max-h-[52vh] min-h-[240px] w-full overflow-y-auto">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center">
              <Spinner className="size-7 text-primary-vibrant" />
              <p className="mt-3 text-xs font-mono text-grey-vibrant">Querying indexers with "{searchTerm || mediaTitle}"...</p>
            </div>
          ) : filteredReleases.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center text-center">
              <IconSearch className="mb-2 size-8 text-grey-vibrant/40" />
              <p className="text-sm font-semibold font-heading text-foreground">{t("noReleasesFound")}</p>
              <p className="mt-1 max-w-sm text-xs text-grey-vibrant">{t("noReleasesFoundDesc")}</p>
            </div>
          ) : (
            <div className="w-full divide-y divide-border/30">
              {filteredReleases.map((rel, idx) => {
                const isRejected = Array.isArray(rel.rejections) && rel.rejections.length > 0
                const guid = rel.guid || rel.downloadUrl || String(idx)
                const isGrabbing = grabbingGuid === guid
                const qualityName = rel.quality?.quality?.name || rel.quality?.name || "Unknown"

                return (
                  <div
                    key={guid}
                    className={cn(
                      "my-1.5 gap-1.5 rounded-2xl p-3.5 shadow-xs flex w-full flex-col border border-border/40 bg-surface text-surface-foreground ring-1 ring-foreground/5 transition-colors dark:ring-foreground/10",
                      isRejected ? "bg-accent/20 opacity-80 hover:opacity-100" : "hover:bg-accent/30"
                    )}
                  >
                    <div className="gap-3 flex items-start justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="gap-2 flex flex-wrap items-center">
                          <span className="text-xs font-semibold font-heading break-all text-foreground">{rel.title}</span>
                          <Badge variant="secondary" className="px-1.5 py-0 font-bold text-[10px]">
                            {qualityName}
                          </Badge>
                          {rel.protocol && <span className="px-1 rounded-md bg-accent/60 font-mono text-[10px] text-grey-vibrant uppercase">{rel.protocol}</span>}
                        </div>

                        {/* Metadata row */}
                        <div className="mt-1.5 gap-3 flex flex-wrap items-center text-[11px] text-grey-vibrant">
                          <span className="px-1.5 py-0.5 font-semibold rounded-md border border-border/40 bg-accent/60 font-mono text-[10.5px] text-foreground/90">{rel.indexer || "Indexer"}</span>
                          <span>•</span>
                          <span className="font-mono">{formatBytes(rel.size)}</span>
                          <span>•</span>
                          <span>{formatAge(rel.ageHours, rel.publishDate)}</span>
                          {rel.seeders !== undefined && (
                            <>
                              <span>•</span>
                              <span className="font-semibold text-emerald-500 font-mono">↑ {rel.seeders} seeders</span>
                            </>
                          )}
                          {rel.leechers !== undefined && <span className="font-medium text-amber-500 font-mono">↓ {rel.leechers} peers</span>}
                        </div>

                        {/* Rejection Warnings */}
                        {isRejected && (
                          <div className="mt-1 gap-1.5 font-medium flex items-center text-[10.5px] text-negative-vibrant">
                            <IconAlertTriangle className="size-3.5 shrink-0" />
                            <span className="line-clamp-1">{rel.rejections.join("; ")}</span>
                          </div>
                        )}
                      </div>

                      {/* Download / Grab Action */}
                      <Button variant={isRejected ? "outline" : "primary"} size="s" disabled={isGrabbing} onClick={() => handleGrabRelease(rel)} className="h-8 gap-1.5 rounded-xl text-xs font-semibold shadow-xs shrink-0">
                        {isGrabbing ? <Spinner className="size-3.5" /> : <IconDownload className="size-3.5" />}
                        <span>{t("grab")}</span>
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  )
}
