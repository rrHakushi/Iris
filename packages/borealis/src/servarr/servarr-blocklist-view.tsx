"use client"

import React, { useState, useEffect } from "react"
import { Button } from "@NamelessLiberty/hephaestus"
import { Input } from "@NamelessLiberty/hephaestus"
import { Badge } from "@NamelessLiberty/hephaestus"
import { Checkbox } from "@NamelessLiberty/hephaestus"
import { Spinner } from "@NamelessLiberty/hephaestus"
import { IconSearch, IconRefresh, IconShieldLock, IconTrash, IconCheck, IconAlertCircle } from "@NamelessLiberty/hephaestus/icons"
import { elysia } from "@/lib/elysia"
import { dedupGet, invalidateDedup } from "@/lib/request-dedup"
import { toast } from "@NamelessLiberty/hephaestus"
import { cn } from "@NamelessLiberty/hephaestus"
import { useServarrRealtime } from "./use-servarr-realtime"
import { useTranslations } from "next-intl"

export interface ServarrBlocklistViewProps {
  provider: "SONARR" | "RADARR"
}

export function ServarrBlocklistView({ provider }: ServarrBlocklistViewProps) {
  const t = useTranslations("borealis.servarr")
  const [isLoading, setIsLoading] = useState(true)
  const [records, setRecords] = useState<any[]>([])
  const [totalRecords, setTotalRecords] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(50)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [isDeleting, setIsDeleting] = useState(false)

  const inFlightRef = React.useRef(false)
  const lastLoadedKeyRef = React.useRef<string | null>(null)

  const fetchBlocklist = React.useCallback(
    async (force = false) => {
      if (!force && inFlightRef.current) return
      inFlightRef.current = true
      setIsLoading(true)
      try {
        const cacheKey = `servarr:${provider}:blocklist:${page}:${pageSize}`
        const res = (await dedupGet(
          cacheKey,
          () =>
            provider === "SONARR"
              ? elysia.servarr.sonarr.blocklist.get({
                  query: {
                    page,
                    pageSize,
                    sortKey: "date",
                    sortDirection: "descending",
                  },
                })
              : elysia.servarr.radarr.blocklist.get({
                  query: {
                    page,
                    pageSize,
                    sortKey: "date",
                    sortDirection: "descending",
                  },
                }),
          { force, ttlMs: 2500 }
        )) as any

        if (res?.data?.success && Array.isArray(res.data.records)) {
          setRecords(res.data.records)
          setTotalRecords(res.data.totalRecords || res.data.records.length)
        } else {
          setRecords([])
          setTotalRecords(0)
        }
      } catch (err: any) {
        toast.error("Failed to load blocklist", {
          description: err.message || "Network error",
        })
      } finally {
        setIsLoading(false)
        inFlightRef.current = false
      }
    },
    [provider, page, pageSize]
  )

  useEffect(() => {
    const key = `${provider}-${page}`
    if (lastLoadedKeyRef.current === key) return
    lastLoadedKeyRef.current = key
    setSelectedIds(new Set())
    fetchBlocklist()
  }, [provider, page, fetchBlocklist])

  useServarrRealtime({
    app: provider === "RADARR" ? "radarr" : "sonarr",
    topics: ["blocklist", "command"],
    onSync: () => {
      invalidateDedup(`servarr:${provider}:blocklist`)
      void fetchBlocklist(true)
    },
    fallbackPollMs: 45_000,
  })

  const handleToggleSelect = (id: number) => {
    const next = new Set(selectedIds)
    if (next.has(id)) {
      next.delete(id)
    } else {
      next.add(id)
    }
    setSelectedIds(next)
  }

  const handleToggleSelectAll = () => {
    if (selectedIds.size === records.length) {
      setSelectedIds(new Set())
    } else {
      const all = new Set<number>(records.map((r) => r.id).filter(Boolean))
      setSelectedIds(all)
    }
  }

  const handleUnblock = async (ids: number[]) => {
    if (ids.length === 0) return

    setIsDeleting(true)
    try {
      let res: any
      if (provider === "SONARR") {
        res = await elysia.servarr.sonarr.blocklist.delete({ ids })
      } else {
        res = await elysia.servarr.radarr.blocklist.delete({ ids })
      }

      if (res?.data?.success) {
        toast.success(`Removed ${ids.length} release${ids.length > 1 ? "s" : ""} from blocklist`)
        setSelectedIds(new Set())
        invalidateDedup(`servarr:${provider}:blocklist`)
        fetchBlocklist(true)
      } else {
        toast.error("Failed to remove from blocklist", {
          description: res?.data?.message || "Unknown error",
        })
      }
    } catch (err: any) {
      toast.error("Unblock request failed", {
        description: err.message || "Network error",
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const filteredRecords = records.filter((rec) => {
    if (!searchTerm) return true
    const term = searchTerm.toLowerCase()
    const sourceTitle = (rec.sourceTitle || "").toLowerCase()
    const indexer = (rec.indexer || "").toLowerCase()
    return sourceTitle.includes(term) || indexer.includes(term)
  })

  return (
    <div className="space-y-6">
      {/* Header controls */}
      <div className="gap-4 sm:flex-row sm:items-center flex flex-col justify-between">
        <div className="max-w-md relative flex-1">
          <IconSearch className="left-3.5 size-4 absolute top-1/2 -translate-y-1/2 text-grey-vibrant" />
          <Input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder={t("filterBlacklisted")} className="h-9 rounded-xl pl-10 text-xs border-border/60 bg-background/50" />
        </div>

        <div className="gap-2 sm:self-auto flex items-center self-start">
          {selectedIds.size > 0 && (
            <Button variant="primary" size="s" disabled={isDeleting} onClick={() => handleUnblock(Array.from(selectedIds))} className="gap-2 bg-rose-600 text-white hover:bg-rose-700 shadow-sm">
              {isDeleting ? <Spinner className="size-4" /> : <IconTrash className="size-4" />}
              Unblock Selected ({selectedIds.size})
            </Button>
          )}

          <Button variant="outline" size="s" onClick={() => fetchBlocklist(true)} disabled={isLoading} className="gap-2">
            <IconRefresh className={cn("size-4", isLoading && "animate-spin")} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Main Table */}
      {isLoading ? (
        <div className="gap-3 py-20 flex flex-col items-center justify-center text-grey-vibrant">
          <Spinner className="size-6 text-primary-vibrant" />
          <span className="text-sm font-medium">{t("checkingBlocklist")}</span>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="gap-3 rounded-2xl py-20 flex flex-col items-center justify-center border border-dashed border-border/50 bg-surface/20 text-center text-grey-vibrant">
          <IconCheck className="size-10 text-emerald-500" />
          <div>
            <h3 className="text-base font-semibold font-heading text-foreground">{t("blocklistEmpty")}</h3>
            <p className="mt-1 max-w-sm text-xs">No blacklisted or permanently failed releases in your {provider === "SONARR" ? "Sonarr" : "Radarr"} instance.</p>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl shadow-xs overflow-hidden border border-border/40 bg-surface text-surface-foreground ring-1 ring-foreground/5 dark:ring-foreground/10">
          <div className="overflow-x-auto">
            <table className="text-xs w-full border-collapse text-left">
              <thead>
                <tr className="font-semibold border-b border-border/40 bg-accent/40 text-grey-vibrant">
                  <th className="w-10 p-3.5 text-center">
                    <Checkbox checked={selectedIds.size === filteredRecords.length && filteredRecords.length > 0} onChange={handleToggleSelectAll} />
                  </th>
                  <th className="p-3.5">{t("releaseTitle")}</th>
                  <th className="p-3.5">{t("indexerClient")}</th>
                  <th className="p-3.5">{t("quality")}</th>
                  <th className="p-3.5">{t("dateBlocked")}</th>
                  <th className="p-3.5 text-right">{t("actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {filteredRecords.map((item) => {
                  const isSelected = selectedIds.has(item.id)
                  const releaseName = item.sourceTitle || "Unknown Release"
                  const indexer = item.indexer || item.downloadClient || "—"
                  const qualityName = item.quality?.quality?.name || item.quality?.name || "—"
                  const dateStr = item.date ? new Date(item.date).toLocaleDateString() : "—"

                  return (
                    <tr key={item.id} onClick={() => handleToggleSelect(item.id)} className={cn("cursor-pointer transition-colors hover:bg-accent/30", isSelected && "bg-primary-vibrant/5 dark:bg-primary-vibrant/10")}>
                      <td className="p-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                        <Checkbox checked={isSelected} onChange={() => handleToggleSelect(item.id)} />
                      </td>

                      <td className="max-w-md p-3.5 font-medium text-foreground">
                        <div className="space-y-0.5">
                          <span className="text-xs font-semibold block truncate font-mono text-foreground" title={releaseName}>
                            {releaseName}
                          </span>
                          {item.message && <p className="truncate text-[11px] text-negative-vibrant">{item.message}</p>}
                        </div>
                      </td>

                      <td className="p-3.5 text-grey-vibrant">{indexer}</td>

                      <td className="p-3.5 font-mono text-grey-vibrant">
                        <Badge variant="secondary" className="py-0 text-[10px]">
                          {qualityName}
                        </Badge>
                      </td>

                      <td className="p-3.5 whitespace-nowrap text-grey-vibrant">{dateStr}</td>

                      <td className="p-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="s" aria-label={t("removeFromBlocklist")} onClick={() => handleUnblock([item.id])} className="h-7 w-7 p-0 hover:text-rose-500 text-grey-vibrant">
                          <IconTrash className="size-3.5" />
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
