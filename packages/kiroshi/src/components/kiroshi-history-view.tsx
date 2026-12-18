"use client"

import React, { useState, useEffect, useMemo, useCallback } from "react"
import { useTranslations } from "next-intl"
import { Badge, Button, Dialog, DialogContent, DialogHeader, DialogTitle, Input, Spinner, toast } from "@NamelessLiberty/hephaestus"
import { IconHistory, IconSearch, IconTrash, IconClock, IconCalendar, IconExternalLink, IconWorld, IconPhoto, IconPlayerPlay, IconNews } from "@NamelessLiberty/hephaestus/icons"
import { elysia } from "@/lib/elysia"
import type { HistoryItem } from "./types"

export interface KiroshiHistoryViewProps {
  onSelectQuery: (query: string, category?: string) => void
  onBackToSearch: () => void
}

type TypeFilter = "all" | "query" | "site"
type CategoryFilter = "all" | "general" | "images" | "videos" | "news"

export function KiroshiHistoryView({ onSelectQuery, onBackToSearch }: KiroshiHistoryViewProps): React.JSX.Element {
  const t = useTranslations("kiroshi.history")
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [filterText, setFilterText] = useState("")
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all")
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all")
  const [clearDialogOpen, setClearDialogOpen] = useState(false)
  const [isClearing, setIsClearing] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const loadHistory = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await elysia.kiroshi.history.get({
        query: { limit: "150" },
      })
      if (res.data?.success && Array.isArray(res.data.history)) {
        setHistory(res.data.history)
      }
    } catch (err) {
      console.warn("Failed to load search history:", err)
      toast.error(t("loadErrorToast"))
    } finally {
      setIsLoading(false)
    }
  }, [t])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  const handleDeleteItem = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    setDeletingId(id)
    try {
      await elysia.kiroshi.history.delete({
        query: { id },
      })
      setHistory((prev) => prev.filter((item) => item.id !== id))
      toast.success(t("removedToast"))
    } catch {
      toast.error(t("deleteErrorToast"))
    } finally {
      setDeletingId(null)
    }
  }

  const handleClearAll = async () => {
    setIsClearing(true)
    try {
      const res = await elysia.kiroshi.history.delete()
      if (res.data?.success) {
        setHistory([])
        setClearDialogOpen(false)
        toast.success(t("clearedToast"))
      } else {
        toast.error(t("clearErrorToast"))
      }
    } catch {
      toast.error(t("clearErrorToast"))
    } finally {
      setIsClearing(false)
    }
  }

  // Filter history
  const filteredHistory = useMemo(() => {
    const q = filterText.trim().toLowerCase()

    return history.filter((item) => {
      // Type filter
      const itemType = item.type || "query"
      if (typeFilter !== "all" && itemType !== typeFilter) {
        return false
      }

      // Category filter
      if (categoryFilter !== "all") {
        const itemCat = (item.category || "general").toLowerCase()
        if (itemCat !== categoryFilter) return false
      }

      // Text query search filter
      if (q) {
        const matchQuery = item.query?.toLowerCase().includes(q)
        const matchTitle = item.title?.toLowerCase().includes(q)
        const matchUrl = item.url?.toLowerCase().includes(q)
        const matchCat = item.category?.toLowerCase().includes(q)
        if (!matchQuery && !matchTitle && !matchUrl && !matchCat) {
          return false
        }
      }

      return true
    })
  }, [history, typeFilter, categoryFilter, filterText])

  // Group history by date
  const groupedHistory = useMemo(() => {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
    const yesterday = today - 24 * 60 * 60 * 1000
    const sevenDaysAgo = today - 7 * 24 * 60 * 60 * 1000

    const groups: {
      today: HistoryItem[]
      yesterday: HistoryItem[]
      pastWeek: HistoryItem[]
      older: HistoryItem[]
    } = {
      today: [],
      yesterday: [],
      pastWeek: [],
      older: [],
    }

    for (const item of filteredHistory) {
      const itemTime = new Date(item.createdAt).getTime()
      if (itemTime >= today) {
        groups.today.push(item)
      } else if (itemTime >= yesterday) {
        groups.yesterday.push(item)
      } else if (itemTime >= sevenDaysAgo) {
        groups.pastWeek.push(item)
      } else {
        groups.older.push(item)
      }
    }

    return [
      { title: t("today"), items: groups.today },
      { title: t("yesterday"), items: groups.yesterday },
      { title: t("pastWeek"), items: groups.pastWeek },
      { title: t("older"), items: groups.older },
    ].filter((g) => g.items.length > 0)
  }, [filteredHistory, t])

  const formatTime = (isoString: string) => {
    try {
      return new Date(isoString).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    } catch {
      return ""
    }
  }

  const getDomain = (urlStr?: string) => {
    if (!urlStr) return ""
    try {
      return new URL(urlStr).hostname.replace(/^www\./, "")
    } catch {
      return urlStr
    }
  }

  const getCategoryIcon = (category?: string) => {
    switch (category) {
      case "images":
        return <IconPhoto className="size-3.5" />
      case "videos":
        return <IconPlayerPlay className="size-3.5" />
      case "news":
        return <IconNews className="size-3.5" />
      default:
        return <IconWorld className="size-3.5" />
    }
  }

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 flex w-full flex-1 flex-col text-start">
      {/* Top Bar Navigation */}
      <div className="gap-4 pb-4 sm:flex-row sm:items-center flex flex-col justify-between border-b border-(--border)/40">
        <div>
          <h1 className="gap-2 text-xl font-bold tracking-tight sm:text-2xl flex items-center">
            <IconHistory className="size-5 sm:size-6 text-(--color-primary-vibrant)" />
            <span>{t("title")}</span>
          </h1>
        </div>

        {history.length > 0 && (
          <Button variant="outline" size="s" onClick={() => setClearDialogOpen(true)} className="gap-1.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive sm:self-auto self-start">
            <IconTrash className="size-3.5" />
            <span>{t("clearHistory")}</span>
          </Button>
        )}
      </div>

      {/* Filter Controls */}
      {history.length > 0 && (
        <div className="space-y-3">
          <div className="gap-3 sm:flex-row sm:items-center flex flex-col items-stretch">
            {/* Search Input */}
            <div className="relative flex-1">
              <IconSearch className="start-3 size-4 absolute top-1/2 -translate-y-1/2 text-(--color-grey-vibrant)" />
              <Input type="text" value={filterText} onChange={(e) => setFilterText(e.target.value)} placeholder={t("searchPlaceholder")} className="h-9 rounded-xl ps-9 pe-4 text-xs border-(--border)/60 bg-(--accent)/30" />
            </div>

            {/* Type Filter Tabs */}
            <div className="rounded-xl p-1 sm:self-auto flex items-center self-start border border-(--border)/40 bg-(--accent)/40">
              <button
                type="button"
                onClick={() => setTypeFilter("all")}
                className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${typeFilter === "all" ? "shadow-2xs bg-(--background) text-(--foreground)" : "text-(--color-grey-vibrant) hover:text-(--foreground)"}`}
              >
                {t("all")}
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("query")}
                className={`gap-1.5 px-3 py-1 text-xs font-medium flex items-center rounded-lg transition-colors ${typeFilter === "query" ? "shadow-2xs bg-(--background) text-(--foreground)" : "text-(--color-grey-vibrant) hover:text-(--foreground)"}`}
              >
                <IconSearch className="size-3" />
                <span>{t("searches")}</span>
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("site")}
                className={`gap-1.5 px-3 py-1 text-xs font-medium flex items-center rounded-lg transition-colors ${typeFilter === "site" ? "shadow-2xs bg-(--background) text-(--foreground)" : "text-(--color-grey-vibrant) hover:text-(--foreground)"}`}
              >
                <IconExternalLink className="size-3" />
                <span>{t("visitedSites")}</span>
              </button>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="gap-1.5 pb-1 text-xs flex items-center overflow-x-auto">
            <button
              type="button"
              onClick={() => setCategoryFilter("all")}
              className={`px-2.5 py-1 text-xs shrink-0 rounded-lg transition-colors ${
                categoryFilter === "all"
                  ? "font-medium border border-(--color-primary-vibrant)/30 bg-(--color-primary-vibrant)/10 text-(--color-primary-vibrant)"
                  : "border border-transparent bg-(--accent)/30 text-(--color-grey-vibrant) hover:text-(--foreground)"
              }`}
            >
              {t("allCategories")}
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter("general")}
              className={`gap-1.5 px-2.5 py-1 text-xs flex shrink-0 items-center rounded-lg transition-colors ${
                categoryFilter === "general"
                  ? "font-medium border border-(--color-primary-vibrant)/30 bg-(--color-primary-vibrant)/10 text-(--color-primary-vibrant)"
                  : "border border-transparent bg-(--accent)/30 text-(--color-grey-vibrant) hover:text-(--foreground)"
              }`}
            >
              <IconWorld className="size-3" />
              <span>{t("web")}</span>
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter("images")}
              className={`gap-1.5 px-2.5 py-1 text-xs flex shrink-0 items-center rounded-lg transition-colors ${
                categoryFilter === "images"
                  ? "font-medium border border-(--color-primary-vibrant)/30 bg-(--color-primary-vibrant)/10 text-(--color-primary-vibrant)"
                  : "border border-transparent bg-(--accent)/30 text-(--color-grey-vibrant) hover:text-(--foreground)"
              }`}
            >
              <IconPhoto className="size-3" />
              <span>{t("images")}</span>
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter("videos")}
              className={`gap-1.5 px-2.5 py-1 text-xs flex shrink-0 items-center rounded-lg transition-colors ${
                categoryFilter === "videos"
                  ? "font-medium border border-(--color-primary-vibrant)/30 bg-(--color-primary-vibrant)/10 text-(--color-primary-vibrant)"
                  : "border border-transparent bg-(--accent)/30 text-(--color-grey-vibrant) hover:text-(--foreground)"
              }`}
            >
              <IconPlayerPlay className="size-3" />
              <span>{t("videos")}</span>
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter("news")}
              className={`gap-1.5 px-2.5 py-1 text-xs flex shrink-0 items-center rounded-lg transition-colors ${
                categoryFilter === "news"
                  ? "font-medium border border-(--color-primary-vibrant)/30 bg-(--color-primary-vibrant)/10 text-(--color-primary-vibrant)"
                  : "border border-transparent bg-(--accent)/30 text-(--color-grey-vibrant) hover:text-(--foreground)"
              }`}
            >
              <IconNews className="size-3" />
              <span>{t("news")}</span>
            </button>
          </div>
        </div>
      )}

      {/* History Content */}
      {isLoading ? (
        <div className="space-y-3 py-20 flex flex-col items-center justify-center">
          <Spinner className="size-6 text-(--color-primary-vibrant)" />
          <span className="text-xs text-(--color-grey-vibrant)">{t("loading")}</span>
        </div>
      ) : history.length === 0 ? (
        <div className="space-y-3 py-16 flex flex-col items-start justify-center">
          <div className="size-12 rounded-2xl flex items-center justify-center bg-(--accent)/40 text-(--color-grey-vibrant)">
            <IconHistory className="size-6" />
          </div>
          <h2 className="text-base font-semibold">{t("emptyTitle")}</h2>
          <p className="max-w-md text-xs text-(--color-grey-vibrant)">{t("emptyDescription")}</p>
          <Button size="s" onClick={onBackToSearch} className="mt-2 text-xs">
            {t("startSearching")}
          </Button>
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="py-12 text-xs text-center text-(--color-grey-vibrant)">{t("noMatches")}</div>
      ) : (
        <div className="space-y-6">
          {groupedHistory.map((group) => (
            <div key={group.title} className="space-y-2">
              <div className="gap-1.5 px-1 text-xs font-semibold tracking-wider flex items-center text-(--color-grey-vibrant)/70 uppercase">
                <IconCalendar className="size-3.5" />
                <span>{group.title}</span>
              </div>

              <div className="rounded-2xl shadow-2xs divide-y divide-border/30 overflow-hidden border border-(--border)/40 bg-(--surface)/40">
                {group.items.map((item) => {
                  const isDeleting = deletingId === item.id
                  const isSite = item.type === "site"

                  if (isSite) {
                    const domain = getDomain(item.url)
                    return (
                      <div key={item.id} className="group gap-3 px-4 py-3 flex items-center justify-between transition-colors hover:bg-(--accent)/50">
                        <div className="min-w-0 gap-3 flex flex-1 items-center">
                          {/* Thumbnail / Category Icon */}
                          {item.thumbnail ? (
                            <img src={item.thumbnail} alt="" className="size-9 shrink-0 rounded-lg border border-(--border)/40 bg-(--accent)/30 object-cover" loading="lazy" />
                          ) : (
                            <div className="size-9 flex shrink-0 items-center justify-center rounded-lg border border-(--border)/40 bg-(--accent)/40 text-(--color-grey-vibrant)">{getCategoryIcon(item.category)}</div>
                          )}

                          <div className="min-w-0 space-y-0.5 flex flex-1 flex-col">
                            <div className="gap-2 flex items-center">
                              {domain && <span className="truncate font-mono text-[11px] text-(--color-grey-vibrant)/80">{domain}</span>}
                              {item.category && item.category !== "general" && (
                                <Badge variant="secondary" className="px-1.5 py-0 font-normal shrink-0 text-[10px]">
                                  {item.category}
                                </Badge>
                              )}
                            </div>

                            <a href={item.url || "#"} className="gap-1.5 text-sm font-medium inline-flex items-center truncate text-(--foreground) transition-colors hover:text-(--color-primary-vibrant) hover:underline">
                              <span className="truncate">{item.title || item.url || t("visitedSiteFallback")}</span>
                              <IconExternalLink className="size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-70" />
                            </a>

                            {item.query && item.query !== item.title && (
                              <button type="button" onClick={() => onSelectQuery(item.query, item.category)} className="truncate text-start text-[11px] text-(--color-grey-vibrant) transition-colors hover:text-(--foreground)">
                                {t("fromSearch")} <span className="font-medium italic">&ldquo;{item.query}&rdquo;</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="gap-2 flex shrink-0 items-center">
                          <span className="font-mono text-[11px] text-(--color-grey-vibrant)/70">{formatTime(item.createdAt)}</span>
                          <Button
                            variant="ghost"
                            size="s"
                            iconOnly
                            disabled={isDeleting}
                            onClick={(e) => handleDeleteItem(e, item.id)}
                            className="size-7 hover:bg-destructive/10 hover:text-destructive rounded-lg text-(--color-grey-vibrant) opacity-0 transition-opacity group-hover:opacity-100"
                            aria-label={t("deleteAria", { name: item.title || t("siteFallback") })}
                          >
                            {isDeleting ? <Spinner className="size-3" /> : <IconTrash className="size-3.5" />}
                          </Button>
                        </div>
                      </div>
                    )
                  }

                  // Default / Search query item
                  return (
                    <div key={item.id} onClick={() => onSelectQuery(item.query, item.category)} className="group gap-3 px-4 py-3 flex cursor-pointer items-center justify-between transition-colors hover:bg-(--accent)/50">
                      <div className="min-w-0 gap-3 flex items-center">
                        <IconClock className="size-4 shrink-0 text-(--color-grey-vibrant)/60 transition-colors group-hover:text-(--color-primary-vibrant)" />
                        <span className="text-sm font-medium truncate text-(--foreground)">{item.query}</span>
                        {item.category && item.category !== "general" && (
                          <Badge variant="secondary" className="px-1.5 py-0 font-normal shrink-0 text-[10px]">
                            {item.category}
                          </Badge>
                        )}
                      </div>

                      <div className="gap-2 flex shrink-0 items-center">
                        <span className="font-mono text-[11px] text-(--color-grey-vibrant)/70">{formatTime(item.createdAt)}</span>
                        <Button
                          variant="ghost"
                          size="s"
                          iconOnly
                          disabled={isDeleting}
                          onClick={(e) => handleDeleteItem(e, item.id)}
                          className="size-7 hover:bg-destructive/10 hover:text-destructive rounded-lg text-(--color-grey-vibrant) opacity-0 transition-opacity group-hover:opacity-100"
                          aria-label={t("deleteAria", { name: item.query })}
                        >
                          {isDeleting ? <Spinner className="size-3" /> : <IconTrash className="size-3.5" />}
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Clear Confirmation Dialog */}
      <Dialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <DialogContent size="m" className="space-y-4 p-5">
          <DialogHeader className="space-y-1.5 text-start">
            <DialogTitle className="text-base font-semibold">{t("clearDialogTitle")}</DialogTitle>
            <p className="text-xs leading-normal text-(--color-grey-vibrant)">{t("clearDialogDescription")}</p>
          </DialogHeader>

          <div className="gap-2 pt-2 flex items-center justify-end border-t border-(--border)">
            <Button type="button" variant="outline" size="s" disabled={isClearing} onClick={() => setClearDialogOpen(false)} className="text-xs">
              {t("cancel")}
            </Button>
            <Button type="button" variant="destructive" size="s" disabled={isClearing} onClick={handleClearAll} className="gap-1.5 text-xs font-semibold">
              {isClearing ? <Spinner className="size-3.5" /> : <IconTrash className="size-3.5" />}
              <span>{t("clearEverything")}</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
