"use client"

import React, { useState, useEffect, useMemo } from "react"
import {
  IconAlertTriangle,
  IconCalendarOff,
  IconCheck,
  IconClock,
  IconLink,
  IconRefresh,
  IconSparkles,
  IconStarOff,
} from "@NamelessLiberty/hephaestus/icons"
import { Badge, Button, Card, Separator, Skeleton, cn } from "@NamelessLiberty/hephaestus"
import { elysia } from "@/lib/elysia"
import { BorealisCard, BorealisCardGroup, MultiSelectFilterPopover } from "@NamelessLiberty/borealis"
import { saveListEntry } from "@NamelessLiberty/borealis/lib/save-list-entry"
import type { ListEntryData, MediaListType } from "./types"

export interface ListInsightsTabProps {
  mediaType: MediaListType
  items: ListEntryData[]
  isLoadingList?: boolean
  mediaTitlePreference?: "primary" | "secondary" | "native"
  onItemUpdated?: (entryId: number, updatedEntry: any | null) => void
}

type InsightFilterKey =
  | "all"
  | "missing_dates"
  | "missing_score"
  | "end_without_start"
  | "progress_mismatch"
  | "stale_in_progress"

interface MissingRelationItem {
  targetId: number
  type: string
  sourceId: number
  target: {
    id: number
    titlePrimary: string
    titleSecondary?: string | null
    titleNative?: string | null
    coverImage?: string | null
    bannerImage?: string | null
    description?: string | null
    format?: string | null
    status?: string | null
    seasonYear?: number | null
    averageScore?: number | null
    genres?: Array<{ id: number; name: string }> | string[]
  } | null
}

const STALE_DAYS = 90
const STALE_MS = STALE_DAYS * 24 * 60 * 60 * 1000

function getTotalUnits(mediaType: MediaListType, media: ListEntryData["media"]): number {
  if (mediaType === "anime") return media.episodes ?? 0
  if (mediaType === "tv") return media.numberOfEpisodes ?? media.episodes ?? 0
  if (mediaType === "manga") return media.chapters ?? 0
  if (mediaType === "book") return media.pages ?? media.chapters ?? 0
  return 0
}

function formatRelationTypeLabel(type: string): string {
  return type
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function getEntryInsights(item: ListEntryData, mediaType: MediaListType, nowMs: number): InsightFilterKey[] {
  const flags: InsightFilterKey[] = []
  const { entry, media } = item
  const status = String(entry.status ?? "").toUpperCase()
  const progress = entry.progress ?? 0
  const total = getTotalUnits(mediaType, media)

  if (status === "COMPLETED") {
    if (!entry.startedAt || !entry.completedAt) {
      flags.push("missing_dates")
    }
    if (entry.score === null || entry.score === undefined || entry.score === 0) {
      flags.push("missing_score")
    }
  }

  if (Boolean(entry.completedAt) && !entry.startedAt) {
    flags.push("end_without_start")
  }

  const mediaStatus = String(media.status ?? "").toUpperCase()
  const isMediaFinished = mediaStatus === "FINISHED" || mediaStatus === "RELEASED"

  if (isMediaFinished && total > 0) {
    const isCompletedIncomplete = status === "COMPLETED" && progress < total
    const isInProgressMismatch =
      status === "IN_PROGRESS" && (progress === 0 || progress >= total)
    if (isCompletedIncomplete || isInProgressMismatch) {
      flags.push("progress_mismatch")
    }
  }

  if (status === "IN_PROGRESS" && entry.updatedAt) {
    const updatedMs = new Date(entry.updatedAt).getTime()
    if (!isNaN(updatedMs) && nowMs - updatedMs >= STALE_MS) {
      flags.push("stale_in_progress")
    }
  }

  return flags
}

const INSIGHT_CATEGORIES: Array<{
  key: InsightFilterKey
  label: string
  icon: React.ReactNode
}> = [
  { key: "all", label: "All Issues", icon: <IconSparkles className="size-3.5" /> },
  { key: "missing_dates", label: "Completed Missing Dates", icon: <IconCalendarOff className="size-3.5" /> },
  { key: "missing_score", label: "Completed Missing Score", icon: <IconStarOff className="size-3.5" /> },
  { key: "end_without_start", label: "End Without Start", icon: <IconAlertTriangle className="size-3.5" /> },
  { key: "progress_mismatch", label: "Progress Mismatch", icon: <IconAlertTriangle className="size-3.5" /> },
  { key: "stale_in_progress", label: "Stale In Progress (90d+)", icon: <IconClock className="size-3.5" /> },
]

export function ListInsightsTab({
  mediaType,
  items,
  isLoadingList = false,
  mediaTitlePreference = "primary",
  onItemUpdated,
}: ListInsightsTabProps): React.JSX.Element {
  const [activeInsight, setActiveInsight] = useState<InsightFilterKey>("all")
  const [missingRelations, setMissingRelations] = useState<MissingRelationItem[]>([])
  const [isLoadingRelations, setIsLoadingRelations] = useState(true)
  const [selectedRelationTypes, setSelectedRelationTypes] = useState<string[]>([])
  const [selectedFormats, setSelectedFormats] = useState<string[]>([])

  const nowMs = useMemo(() => Date.now(), [])

  const fetchMissingRelations = async () => {
    setIsLoadingRelations(true)
    try {
      const { data, error } = await (elysia.borealis.lists as any).insights.get({
        query: { mediaType },
      })
      if (!error && data?.success) {
        setMissingRelations(data.missingRelations || [])
      }
    } catch {
      // Silently ignore network errors
    } finally {
      setIsLoadingRelations(false)
    }
  }

  useEffect(() => {
    fetchMissingRelations()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaType])

  // Compute per-entry insights
  const entryInsights = useMemo(() => {
    const counts: Record<InsightFilterKey, number> = {
      all: 0,
      missing_dates: 0,
      missing_score: 0,
      end_without_start: 0,
      progress_mismatch: 0,
      stale_in_progress: 0,
    }

    const flagged: Array<{ item: ListEntryData; flags: InsightFilterKey[] }> = []

    for (const item of items) {
      const flags = getEntryInsights(item, mediaType, nowMs)
      if (flags.length > 0) {
        counts.all++
        for (const f of flags) {
          counts[f]++
        }
        flagged.push({ item, flags })
      }
    }

    return { counts, flagged }
  }, [items, mediaType, nowMs])

  const visibleEntries = useMemo(() => {
    if (activeInsight === "all") return entryInsights.flagged
    return entryInsights.flagged.filter((x) => x.flags.includes(activeInsight))
  }, [entryInsights.flagged, activeInsight])

  // Facets for Missing Relations
  const relationTypeOptions = useMemo(() => {
    const counts = new Map<string, number>()
    for (const rel of missingRelations) {
      counts.set(rel.type, (counts.get(rel.type) ?? 0) + 1)
    }
    return Array.from(counts.entries()).map(([value, count]) => ({
      value,
      label: formatRelationTypeLabel(value),
      count,
    }))
  }, [missingRelations])

  const formatOptions = useMemo(() => {
    const counts = new Map<string, number>()
    for (const rel of missingRelations) {
      const fmt = rel.target?.format
      if (fmt) counts.set(fmt, (counts.get(fmt) ?? 0) + 1)
    }
    return Array.from(counts.entries()).map(([value, count]) => ({
      value,
      label: formatRelationTypeLabel(value),
      count,
    }))
  }, [missingRelations])

  const filteredMissingRelations = useMemo(() => {
    return missingRelations.filter((rel) => {
      if (selectedRelationTypes.length > 0 && !selectedRelationTypes.includes(rel.type)) {
        return false
      }
      if (selectedFormats.length > 0 && (!rel.target?.format || !selectedFormats.includes(rel.target.format))) {
        return false
      }
      return true
    })
  }, [missingRelations, selectedRelationTypes, selectedFormats])

  const sourceTitleById = useMemo(() => {
    const map = new Map<number, string>()
    for (const item of items) {
      const title = item.media.titlePrimary || item.media.title || item.media.name || `#${item.media.id}`
      map.set(item.media.id, title)
    }
    return map
  }, [items])

  return (
    <div className="space-y-6">
      {/* 1. Entry Data Quality Insights */}
      <Card borderRadius="xl" className="gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <IconSparkles className="size-4 text-(--color-primary-vibrant)" />
            <h2 className="font-heading text-sm font-bold tracking-wide text-(--foreground) uppercase">
              Entry Insights
            </h2>
            <Badge variant="secondary" size="xs" className="font-mono">
              {entryInsights.counts.all}
            </Badge>
          </div>
          <span className="text-xs text-(--color-dim-pastel)">Hover any cover to edit tracking, dates, or score</span>
        </div>

        {/* Category Filter Pills */}
        <div className="no-scrollbar flex flex-wrap items-center gap-1.5 overflow-x-auto">
          {INSIGHT_CATEGORIES.map((cat) => {
            const count = entryInsights.counts[cat.key]
            const isSelected = activeInsight === cat.key
            return (
              <Button
                key={cat.key}
                type="button"
                variant={isSelected ? "primary" : "outline"}
                size="s"
                borderRadius="xl"
                startIcon={cat.icon}
                onClick={() => setActiveInsight(cat.key)}
                className={cn(
                  "rounded-full text-xs",
                  !isSelected && "bg-(--background)/60 text-(--color-dim-pastel) hover:text-(--foreground)"
                )}
              >
                <span>{cat.label}</span>
                {count > 0 && (
                  <span
                    className={cn(
                      "ms-0.5 rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none font-semibold",
                      isSelected ? "bg-white/20 text-white" : "bg-(--accent) text-(--color-dim-pastel)"
                    )}
                  >
                    {count}
                  </span>
                )}
              </Button>
            )
          })}
        </div>

        <Separator />

        {isLoadingList ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} borderRadius="l" className="aspect-2/3 w-full" />
            ))}
          </div>
        ) : visibleEntries.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-(--accent) text-(--color-positive-vibrant)">
              <IconCheck className="size-5" />
            </div>
            <p className="text-sm font-semibold text-(--foreground)">Everything looks clean</p>
            <p className="text-xs text-(--color-dim-pastel)">No entries match this insight check.</p>
          </div>
        ) : (
          <BorealisCardGroup grid className="w-full">
            {visibleEntries.map(({ item }) => (
              <BorealisCard
                key={item.entry.id}
                type={mediaType}
                data={item}
                titlePreference={mediaTitlePreference}
                showSubtitle={false}
                showHoverSubtitle={false}
                showTabNav={true}
                showExtras={true}
                statusIconOnly={true}
                canEdit={true}
                onSaveEntry={async (payload: any) => {
                  await saveListEntry(mediaType, item.media.id, payload)
                  onItemUpdated?.(item.entry.id, {
                    ...item.entry,
                    ...payload,
                    private: payload.isPrivate ?? item.entry.private,
                  } as any)
                }}
                className="w-full"
              />
            ))}
          </BorealisCardGroup>
        )}
      </Card>

      {/* 2. Missing Same-Type Relations */}
      <Card borderRadius="xl" className="gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <IconLink className="size-4 text-(--color-primary-vibrant)" />
            <h2 className="font-heading text-sm font-bold tracking-wide text-(--foreground) uppercase">
              Missing Relations
            </h2>
            <Badge variant="secondary" size="xs" className="font-mono">
              {filteredMissingRelations.length}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {relationTypeOptions.length > 0 && (
              <MultiSelectFilterPopover
                label="Relation Type"
                options={relationTypeOptions}
                selected={selectedRelationTypes}
                onChange={setSelectedRelationTypes}
              />
            )}

            {formatOptions.length > 0 && (
              <MultiSelectFilterPopover
                label="Format"
                options={formatOptions}
                selected={selectedFormats}
                onChange={setSelectedFormats}
              />
            )}

            <Button
              type="button"
              variant="outline"
              size="s"
              borderRadius="xl"
              iconOnly
              onClick={fetchMissingRelations}
              disabled={isLoadingRelations}
              aria-label="Refresh missing relations"
              className="rounded-full bg-(--background)/60 text-(--color-dim-pastel) hover:text-(--foreground)"
            >
              <IconRefresh className={cn("size-3.5", isLoadingRelations && "animate-spin")} />
            </Button>
          </div>
        </div>

        <Separator />

        {isLoadingRelations ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} borderRadius="l" className="aspect-2/3 w-full" />
            ))}
          </div>
        ) : filteredMissingRelations.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-(--accent) text-(--color-positive-vibrant)">
              <IconCheck className="size-5" />
            </div>
            <p className="text-sm font-semibold text-(--foreground)">No missing relations</p>
            <p className="text-xs text-(--color-dim-pastel)">
              {missingRelations.length === 0
                ? "All connected entries of this media type are already in your list."
                : "No missing relations match the selected filters."}
            </p>
          </div>
        ) : (
          <BorealisCardGroup grid className="w-full">
            {filteredMissingRelations.map((rel) => {
              if (!rel.target) return null
              const sourceTitle = sourceTitleById.get(rel.sourceId)
              return (
                <div key={`${rel.targetId}-${rel.type}`} className="flex w-full flex-col gap-1.5">
                  <BorealisCard
                    type={mediaType}
                    data={rel.target}
                    titlePreference={mediaTitlePreference}
                    showTabNav={true}
                    canEdit={true}
                    onSaveEntry={async (payload: any) => {
                      await saveListEntry(mediaType, rel.targetId, payload)
                      await fetchMissingRelations()
                    }}
                    className="w-full"
                  />
                  <div className="flex items-center justify-between gap-1 px-0.5">
                    <Badge variant="outline" size="xs">
                      {formatRelationTypeLabel(rel.type)}
                    </Badge>
                    {sourceTitle && (
                      <span className="truncate text-[10px] text-(--color-dim-pastel)" title={`From: ${sourceTitle}`}>
                        {sourceTitle}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </BorealisCardGroup>
        )}
      </Card>
    </div>
  )
}
