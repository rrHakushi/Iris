"use client"

import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { createPortal } from "react-dom"

import {
  IconActivity,
  IconCalendar,
  IconCheck,
  IconClock,
  IconDeviceTv,
  IconFileText,
  IconFlag,
  IconFolder,
  IconLayoutGrid,
  IconLink,
  IconLoader2,
  IconLock,
  IconMicrophone,
  IconPencil,
  IconRotate2,
  IconStar,
  IconX,
} from "@NamelessLiberty/hephaestus/icons"

import { Button, Separator, cn } from "@NamelessLiberty/hephaestus"

import { useBorealisCard } from "../borealis-card-context"
import {
  getRepeatLabel,
  BorealisCardHoverEditForm,
  getBackendMediaId,
  toBackendMediaType,
  BorealisCardHoverEpisodesTab,
  BorealisCardHoverRewatchesTab,
  BorealisCardHoverConnectionsTab,
  BorealisCardHoverWatchlistsTab,
} from "./borealis-card-hover-tabs"
import { BorealisCardHoverTrackingTab } from "./borealis-card-hover-tracking-tab"
import { BorealisFormattedText } from "../formatted-text"

import { MediaStatusBadge } from "../media-status-badge"
import { MediaListStatusBadge } from "../media-list-status-badge"
import { FavoriteButton, type FavoriteType } from "../media/favorite-button"
import { getMediaDetailHref } from "@NamelessLiberty/borealis/lib/media-routes"

import { normalizeListStatus, type ListStatus } from "../media-list-status-text"
import { getGenderBadgeClasses } from "../status"
import type { BorealisCardHoverContentProps, BorealisCardSavePayload } from "../types"

import { formatDateToYmd, synthesizeWatchedEpisodes } from "./shared"
import { useTranslations } from "next-intl"

// 5. BorealisCard.HoverContent

// -----------------------------------------------------------------------------
export function BorealisCardHoverContent({ className, placement }: BorealisCardHoverContentProps) {
  const t = useTranslations("borealis.card")
  const {
    data,
    config,
    isHovered,
    popoverPlacement,
    containerRef,
    popoverRef: contextPopoverRef,
    handleMouseEnter,
    handleMouseLeave,
    setLocalScore,
    setLocalStatus,
    setLocalProgress,
    isHoverCardEditing,
    setIsHoverCardEditing,
  } = useBorealisCard()

  const [activeTab, setActiveTab] = useState<"general" | "episodes" | "repeats" | "connections" | "watchlists" | "tracking">("general")
  const [isDesktopTauri, setIsDesktopTauri] = useState(false)

  useEffect(() => {
    const hasTauri = typeof window !== "undefined" && Boolean((window as unknown as { __TAURI__?: unknown }).__TAURI__)
    const isMobile = typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    setIsDesktopTauri(hasTauri && !isMobile)
  }, [])

  const rawEntry = data.raw?.entry ?? data.raw?.listEntry ?? data.raw
  const rawMedia = data.raw?.media ?? data.raw

  // Central Draft State shared across General, Episodes, and Rewatches tabs
  const [draftStatus, setDraftStatus] = useState<ListStatus>(() => {
    return normalizeListStatus(rawEntry?.status ?? data.hoverDetails?.listStatus) ?? "IN_PROGRESS"
  })

  const [draftScore, setDraftScore] = useState<number | null>(() => {
    const s = rawEntry?.score ?? data.hoverDetails?.userScore
    return typeof s === "number" && s > 0 ? (s > 10 ? s / 10 : s) : null
  })

  const maxUnits = typeof data.progress?.max === "number" && data.progress.max > 0 ? data.progress.max : typeof data.hoverDetails?.episodeCount === "number" && data.hoverDetails.episodeCount > 0 ? data.hoverDetails.episodeCount : null

  const maxChapters =
    typeof data.progress?.chapterMax === "number" && data.progress.chapterMax > 0 ? data.progress.chapterMax : typeof data.hoverDetails?.chapterCount === "number" && data.hoverDetails.chapterCount > 0 ? data.hoverDetails.chapterCount : null

  const maxVolumes =
    typeof data.progress?.volumeMax === "number" && data.progress.volumeMax > 0 ? data.progress.volumeMax : typeof data.hoverDetails?.volumeCount === "number" && data.hoverDetails.volumeCount > 0 ? data.hoverDetails.volumeCount : null

  const [draftProgress, setDraftProgress] = useState<number>(() => {
    const p = data.progress?.current ?? rawEntry?.progress ?? 0
    return maxUnits ? Math.min(maxUnits, p) : p
  })

  const [draftChaptersProgress, setDraftChaptersProgress] = useState<number>(() => {
    const cp = data.progress?.chapterCurrent ?? rawEntry?.chaptersProgress ?? rawEntry?.progressChapters ?? 0
    return maxChapters ? Math.min(maxChapters, cp) : cp
  })

  const [draftVolumesProgress, setDraftVolumesProgress] = useState<number>(() => {
    const vp = data.progress?.volumeCurrent ?? rawEntry?.volumesProgress ?? rawEntry?.progressVolumes ?? 0
    return maxVolumes ? Math.min(maxVolumes, vp) : vp
  })

  const initialHistory = useMemo(() => {
    const raw = rawEntry?.rereadHistory ?? rawEntry?.rewatchHistory ?? rawEntry?.replayHistory ?? []
    let list: any[] = []
    if (Array.isArray(raw)) {
      list = raw
    } else if (typeof raw === "string") {
      try {
        let parsed = JSON.parse(raw)
        if (typeof parsed === "string") {
          try {
            parsed = JSON.parse(parsed)
          } catch {}
        }
        if (Array.isArray(parsed)) list = parsed
      } catch {}
    }
    return list.map((item: any) => ({
      ...item,
      startedAt: formatDateToYmd(item.startedAt),
      completedAt: formatDateToYmd(item.completedAt),
    }))
  }, [rawEntry])

  const [draftHistory, setDraftHistory] = useState<any[]>(() => initialHistory)

  const [draftRewatched, setDraftRewatched] = useState<number>(() => {
    const r = rawEntry?.rewatched ?? rawEntry?.reread ?? rawEntry?.replayed ?? rawEntry?.playCount ?? 0
    return Math.max(Number(r) || 0, initialHistory.length)
  })

  const [draftStartedAt, setDraftStartedAt] = useState<string>(() => {
    return formatDateToYmd(rawEntry?.startedAt)
  })

  const [draftCompletedAt, setDraftCompletedAt] = useState<string>(() => {
    return formatDateToYmd(rawEntry?.completedAt)
  })

  const [draftIsPrivate, setDraftIsPrivate] = useState<boolean>(() => {
    return Boolean(rawEntry?.private ?? rawEntry?.isPrivate ?? false)
  })

  const [draftPriority, setDraftPriority] = useState<string>(() => {
    return (rawEntry?.priority ?? "LOW").toUpperCase()
  })

  const [draftNotes, setDraftNotes] = useState<string>(() => {
    return rawEntry?.notes ?? ""
  })

  const [draftWatchedEpisodes, setDraftWatchedEpisodes] = useState<any[]>(() => {
    if (Array.isArray(rawEntry?.watchedEpisodes) && rawEntry.watchedEpisodes.length > 0) {
      return rawEntry.watchedEpisodes
    }
    const seasonsList: any[] = Array.isArray(rawMedia?.seasons) ? rawMedia.seasons : Array.isArray(data.hoverDetails?.seasons) ? data.hoverDetails.seasons : []
    const curProg = Number(data.progress?.current ?? rawEntry?.progress ?? 0)
    return synthesizeWatchedEpisodes(seasonsList, curProg)
  })

  const [draftConnections, setDraftConnections] = useState<Record<string, any>>(() => {
    const c = rawEntry?.connections ?? data.hoverDetails?.connections
    if (c && typeof c === "object" && !Array.isArray(c)) {
      return { ...c }
    }
    return {}
  })

  const [draftListChanges, setDraftListChanges] = useState<Record<string, boolean>>({})
  const [draftNewLists, setDraftNewLists] = useState<string[]>([])
  const [playlistRefreshKey, setPlaylistRefreshKey] = useState<number>(0)

  const [isSaving, setIsSaving] = useState(false)

  // Only auto-complete when progress is actively increased by the user to reach or exceed maxCount
  const prevProgRef = useRef({
    progress: draftProgress,
    chapters: draftChaptersProgress,
  })
  useEffect(() => {
    const prev = prevProgRef.current
    const progIncreased = draftProgress > prev.progress || draftChaptersProgress > prev.chapters
    prevProgRef.current = {
      progress: draftProgress,
      chapters: draftChaptersProgress,
    }

    if (progIncreased) {
      if (((maxUnits && draftProgress >= maxUnits) || (maxChapters && draftChaptersProgress >= maxChapters)) && draftStatus !== "COMPLETED") {
        setDraftStatus("COMPLETED")
        const today = new Date().toISOString().slice(0, 10)
        if (!draftCompletedAt) setDraftCompletedAt(today)
        if (!draftStartedAt) setDraftStartedAt(today)
      }
    }
  }, [draftProgress, draftChaptersProgress, maxUnits, maxChapters, draftStatus, draftCompletedAt, draftStartedAt])

  useEffect(() => {
    if (!isHoverCardEditing) {
      setDraftNotes(rawEntry?.notes ?? "")
      setDraftStartedAt(formatDateToYmd(rawEntry?.startedAt))
      setDraftCompletedAt(formatDateToYmd(rawEntry?.completedAt))
      setDraftIsPrivate(Boolean(rawEntry?.private ?? rawEntry?.isPrivate ?? false))
      setDraftPriority((rawEntry?.priority ?? "LOW").toUpperCase())
    }
  }, [isHoverCardEditing, rawEntry?.notes, rawEntry?.startedAt, rawEntry?.completedAt, rawEntry?.private, rawEntry?.isPrivate, rawEntry?.priority])

  const handleSave = async () => {
    if (isSaving) return
    setIsSaving(true)
    try {
      const payload: BorealisCardSavePayload = {
        status: draftStatus,
        priority: draftPriority,
        score: draftScore !== null && draftScore > 0 ? Math.round(Number(draftScore) * 10) / 10 : null,
        progress: draftProgress,
        chaptersProgress: draftChaptersProgress,
        volumesProgress: draftVolumesProgress,
        startedAt: draftStartedAt || null,
        completedAt: draftCompletedAt || null,
        rewatched: draftRewatched,
        isPrivate: draftIsPrivate,
        notes: draftNotes || null,
        watchedEpisodes: draftWatchedEpisodes,
        rewatchHistory: draftHistory,
        rereadHistory: draftHistory,
        connections: Object.keys(draftConnections).length > 0 ? draftConnections : null,
      }

      if (config.onSaveEntry) {
        await config.onSaveEntry(payload)
      }

      setDraftListChanges({})
      setDraftNewLists([])
      setPlaylistRefreshKey((k) => k + 1)

      setLocalScore?.(payload.score)
      setLocalStatus?.(payload.status)
      setLocalProgress?.(payload.progress)
      setIsHoverCardEditing?.(false)
    } catch (err: any) {
      console.error("Failed to save entry from hover card:", err)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    setDraftStatus(normalizeListStatus(rawEntry?.status ?? data.hoverDetails?.listStatus) ?? "IN_PROGRESS")
    const s = rawEntry?.score ?? data.hoverDetails?.userScore
    setDraftScore(typeof s === "number" && s > 0 ? (s > 10 ? s / 10 : s) : null)
    setDraftProgress(data.progress?.current ?? rawEntry?.progress ?? 0)
    setDraftChaptersProgress(data.progress?.chapterCurrent ?? rawEntry?.chaptersProgress ?? rawEntry?.progressChapters ?? 0)
    setDraftVolumesProgress(data.progress?.volumeCurrent ?? rawEntry?.volumesProgress ?? rawEntry?.progressVolumes ?? 0)
    setDraftHistory(initialHistory)
    setDraftRewatched(Math.max(Number(rawEntry?.rewatched ?? rawEntry?.reread ?? rawEntry?.replayed ?? 0), initialHistory.length))
    setDraftStartedAt(formatDateToYmd(rawEntry?.startedAt))
    setDraftCompletedAt(formatDateToYmd(rawEntry?.completedAt))
    setDraftIsPrivate(Boolean(rawEntry?.private ?? rawEntry?.isPrivate ?? false))
    setDraftNotes(rawEntry?.notes ?? "")
    setDraftWatchedEpisodes(Array.isArray(rawEntry?.watchedEpisodes) ? rawEntry.watchedEpisodes : [])
    const c = rawEntry?.connections ?? data.hoverDetails?.connections
    setDraftConnections(c && typeof c === "object" && !Array.isArray(c) ? { ...c } : {})
    setDraftListChanges({})
    setDraftNewLists([])
    setIsHoverCardEditing?.(false)
  }

  const mediaId = Number(
    rawMedia?.id ||
      data.id ||
      (rawEntry as any)?.animeId ||
      (rawEntry as any)?.mangaId ||
      (rawEntry as any)?.movieId ||
      (rawEntry as any)?.tvId ||
      (rawEntry as any)?.gameId ||
      (rawEntry as any)?.bookId ||
      (rawEntry as any)?.musicId ||
      (rawEntry as any)?.otherId
  )

  const effectiveDescription = data.hoverDetails?.description || rawMedia?.description || data.description || null
  const effectiveGender = data.hoverDetails?.gender || (data as any)?.gender || rawMedia?.gender || null
  const effectiveAge = data.hoverDetails?.age || (data as any)?.age || rawMedia?.age || null

  const [mounted, setMounted] = useState(false)
  const [coords, setCoords] = useState<{
    top: number
    left: number
    maxHeight: number
    placement: "left" | "right"
  } | null>(null)
  const localPopoverRef = useRef<HTMLDivElement>(null)
  const popoverRef = contextPopoverRef ?? localPopoverRef

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if ((!isHovered && !isHoverCardEditing) || !containerRef?.current || typeof window === "undefined") {
      if (!isHoverCardEditing) {
        setCoords(null)
      }
      return
    }

    const updatePosition = () => {
      if (!containerRef?.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight

      const popoverWidth = Math.min(384, viewportWidth - 24)
      const gap = 14

      const spaceRight = viewportWidth - rect.right
      const spaceLeft = rect.left

      const requestedPlacement = placement ?? popoverPlacement
      let chosenPlacement: "left" | "right" = requestedPlacement === "left" ? "left" : "right"

      // Automatically place on the side that has sufficient space, avoiding clipping
      if (chosenPlacement === "right" && spaceRight < popoverWidth + gap && spaceLeft >= popoverWidth + gap) {
        chosenPlacement = "left"
      } else if (chosenPlacement === "left" && spaceLeft < popoverWidth + gap && spaceRight >= popoverWidth + gap) {
        chosenPlacement = "right"
      }

      let left = 0
      if (chosenPlacement === "right") {
        left = rect.right + gap
      } else {
        left = rect.left - popoverWidth - gap
      }

      // Clamp left within viewport bounds
      left = Math.max(12, Math.min(left, viewportWidth - popoverWidth - 12))

      // Vertical placement: measure popover if available, else conservative fallback
      const measuredHeight = popoverRef.current?.offsetHeight ?? 480
      const maxAllowedHeight = Math.max(180, viewportHeight - 32)
      const targetHeight = Math.min(measuredHeight, maxAllowedHeight)

      let top = rect.top
      // If hovering near the bottom of the viewport, shift up so popover is 100% visible
      if (top + targetHeight > viewportHeight - 16) {
        top = viewportHeight - targetHeight - 16
      }
      top = Math.max(16, top)
      const maxHeight = Math.max(180, viewportHeight - top - 16)

      setCoords({ top, left, maxHeight, placement: chosenPlacement })
    }

    updatePosition()
    window.addEventListener("scroll", updatePosition, true)
    window.addEventListener("resize", updatePosition)

    let observer: ResizeObserver | null = null
    if (typeof ResizeObserver !== "undefined" && popoverRef.current) {
      observer = new ResizeObserver(() => {
        updatePosition()
      })
      observer.observe(popoverRef.current)
    }

    return () => {
      window.removeEventListener("scroll", updatePosition, true)
      window.removeEventListener("resize", updatePosition)
      observer?.disconnect()
    }
  }, [isHovered, isHoverCardEditing, containerRef, placement, popoverPlacement])

  // Synchronously adjust coords if popover DOM height shifts after render
  useEffect(() => {
    if ((isHovered || isHoverCardEditing) && popoverRef.current && containerRef?.current && typeof window !== "undefined") {
      const rect = containerRef.current.getBoundingClientRect()
      const viewportHeight = window.innerHeight
      const measuredHeight = popoverRef.current.offsetHeight
      const maxAllowedHeight = Math.max(180, viewportHeight - 32)
      const targetHeight = Math.min(measuredHeight, maxAllowedHeight)

      let top = rect.top
      if (top + targetHeight > viewportHeight - 16) {
        top = viewportHeight - targetHeight - 16
      }
      top = Math.max(16, top)
      const maxHeight = Math.max(180, viewportHeight - top - 16)

      setCoords((prev) => {
        if (!prev) return null
        if (Math.abs(prev.top - top) < 1 && Math.abs(prev.maxHeight - maxHeight) < 1) {
          return prev
        }
        return { ...prev, top, maxHeight }
      })
    }
  })

  if (!config.showHoverCard || (!isHovered && !isHoverCardEditing) || !mounted || !coords) {
    return null
  }

  const details = data.hoverDetails
  // Remove subtitle from hoverCard by default as requested
  const shouldShowSubtitle = config.showHoverSubtitle === true

  const showEpisodesTab = data.type === "tv" || data.type === "anime"
  const showRepeatsTab = data.type !== "music"
  const showConnectionsTab = data.type !== "other"
  const showTrackingTab = isDesktopTauri && (data.type === "game" || data.type === "games" || data.type === "other")
  const repeatLabel = getRepeatLabel(data.type)

  const relationsCount = Array.isArray(rawMedia?.relations) ? rawMedia.relations.length : Array.isArray(data.hoverDetails?.relations) ? data.hoverDetails.relations.length : 0
  const watchlists: any[] = Array.isArray(rawEntry?.watchlists) ? rawEntry.watchlists : Array.isArray(rawEntry?.customLists) ? rawEntry.customLists : []
  const watchlistsCount = watchlists.length

  const totalEpisodeCount = data.hoverDetails?.episodeCount ?? rawMedia?.episodeCount ?? data.progress?.max

  const editActions = (
    <div className="gap-1.5 flex items-center">
      <Button
        type="button"
        variant="primary"
        size="xs"
        iconOnly
        disabled={isSaving}
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          handleSave()
        }}
        className="size-7"
        aria-label={t("save")}
        title={t("save")}
      >
        {isSaving ? <IconLoader2 className="size-3.5 animate-spin" /> : <IconCheck className="size-3.5 stroke-[2.5]" />}
      </Button>
      <Button
        type="button"
        variant="outline"
        size="xs"
        iconOnly
        disabled={isSaving}
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          handleCancel()
        }}
        className="size-7"
        aria-label={t("cancel")}
        title={t("cancel")}
      >
        <IconX className="size-3.5" />
      </Button>
    </div>
  )

  const content = (
    <div
      ref={popoverRef}
      role="tooltip"
      onClick={(e) => {
        e.stopPropagation()
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => {
        if (!isHoverCardEditing) {
          handleMouseLeave()
        }
      }}
      style={{
        position: "fixed",
        top: coords.top,
        left: coords.left,
        maxHeight: `${coords.maxHeight}px`,
        zIndex: 9999,
      }}
      className={cn(
        "min-h-0 w-80 sm:w-96 pointer-events-auto flex h-auto max-w-[calc(100vw-24px)] cursor-auto [scrollbar-width:thin] [scrollbar-color:var(--border)_transparent] flex-col overflow-y-auto overscroll-contain rounded-(--radius-xl) border border-(--frost-border) bg-(--frost-bg) text-(--foreground) shadow-(--frost-highlight) [backdrop-filter:blur(var(--frost-blur))_saturate(var(--frost-saturate))] select-text",
        coords.placement === "right" ? "hover-card-enter-right" : "hover-card-enter-left",
        className
      )}
    >
      {/* Invisible Hover Bridge spanning the 14px gap between card & popover - strictly outside popover */}
      <div className={cn("top-0 bottom-0 pointer-events-auto absolute z-0 bg-transparent", coords.placement === "right" ? "-left-[14px] w-[14px]" : "-right-[14px] w-[14px]")} aria-hidden="true" />

      {/* Banner Backdrop or blurred scaled coverImage fallback */}
      {(() => {
        const isPersonOrCharacter = data.type === "character" || data.type === "characters" || data.type === "staff" || data.type === "people"
        if (isPersonOrCharacter) return null

        const heroBanner = details?.bannerImage
        const heroCover = data.image || details?.coverImage || (rawMedia as any)?.coverImage || (rawMedia as any)?.posterImage
        const activeHero = heroBanner || heroCover

        if (!activeHero) return null

        return (
          <div className="h-28 rounded-t-2xl relative w-full shrink-0 overflow-hidden bg-(--surface)">
            <img src={activeHero} alt="" className={cn("size-full object-cover", !heroBanner && "blur-md scale-125 brightness-60")} />
          </div>
        )
      })()}

      {/* Tabs Icon Navigation Bar - Active tab expands icon with text label (only visible when showTabNav is true) */}
      {config.showTabNav && (
        <div className="gap-1 px-2.5 py-1.5 relative z-20 flex shrink-0 items-center justify-between border-b border-(--frost-border)">
          <div className="min-w-0 gap-1 flex [scrollbar-width:none] items-center overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab("general")}
              title={t("general")}
              aria-label={t("general")}
              className={cn(
                "h-7 gap-1.5 text-xs font-semibold backdrop-blur-md relative z-20 flex shrink-0 cursor-pointer items-center rounded-lg border transition-all duration-150 select-none",
                activeTab === "general"
                  ? "border-primary/50 px-2.5 shadow-xs bg-primary-vibrant/15 text-foreground [&_svg]:text-primary-vibrant"
                  : "px-2 dark:hover:bg-zinc-800/60 border-transparent text-foreground/80 hover:bg-accent/70 hover:text-primary-vibrant dark:text-foreground/80 dark:hover:text-primary-vibrant"
              )}
            >
              <IconLayoutGrid className="size-4 shrink-0" />
              {activeTab === "general" && <span className="whitespace-nowrap">{t("general")}</span>}
            </button>
            {showEpisodesTab && (
              <button
                type="button"
                onClick={() => setActiveTab("episodes")}
                title={t("episodes")}
                aria-label={t("episodes")}
                className={cn(
                  "h-7 gap-1.5 text-xs font-semibold backdrop-blur-md relative z-20 flex shrink-0 cursor-pointer items-center rounded-lg border transition-all duration-150 select-none",
                  activeTab === "episodes"
                    ? "border-primary/50 px-2.5 shadow-xs bg-primary-vibrant/15 text-foreground [&_svg]:text-primary-vibrant"
                    : "px-2 dark:hover:bg-zinc-800/60 border-transparent text-foreground/80 hover:bg-accent/70 hover:text-primary-vibrant dark:text-foreground/80 dark:hover:text-primary-vibrant"
                )}
              >
                <IconDeviceTv className="size-4 shrink-0" />
                {activeTab === "episodes" && <span className="whitespace-nowrap">{t("episodes")}</span>}
              </button>
            )}
            {showRepeatsTab && (
              <button
                type="button"
                onClick={() => setActiveTab("repeats")}
                title={repeatLabel.plural}
                aria-label={repeatLabel.plural}
                className={cn(
                  "h-7 gap-1.5 text-xs font-semibold backdrop-blur-md relative z-20 flex shrink-0 cursor-pointer items-center rounded-lg border transition-all duration-150 select-none",
                  activeTab === "repeats"
                    ? "border-primary/50 px-2.5 shadow-xs bg-primary-vibrant/15 text-foreground [&_svg]:text-primary-vibrant"
                    : "px-2 dark:hover:bg-zinc-800/60 border-transparent text-foreground/80 hover:bg-accent/70 hover:text-primary-vibrant dark:text-foreground/80 dark:hover:text-primary-vibrant"
                )}
              >
                <IconRotate2 className="size-4 shrink-0" />
                {activeTab === "repeats" && <span className="whitespace-nowrap">{repeatLabel.plural}</span>}
              </button>
            )}
            {showConnectionsTab && (
              <button
                type="button"
                onClick={() => setActiveTab("connections")}
                title={t("connections")}
                aria-label={t("connections")}
                className={cn(
                  "h-7 gap-1.5 text-xs font-semibold backdrop-blur-md relative z-20 flex shrink-0 cursor-pointer items-center rounded-lg border transition-all duration-150 select-none",
                  activeTab === "connections"
                    ? "border-primary/50 px-2.5 shadow-xs bg-primary-vibrant/15 text-foreground [&_svg]:text-primary-vibrant"
                    : "px-2 dark:hover:bg-zinc-800/60 border-transparent text-foreground/80 hover:bg-accent/70 hover:text-primary-vibrant dark:text-foreground/80 dark:hover:text-primary-vibrant"
                )}
              >
                <IconLink className="size-4 shrink-0" />
                {activeTab === "connections" && <span className="whitespace-nowrap">{t("connections")}</span>}
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab("watchlists")}
              title={t("customLists")}
              aria-label={t("customLists")}
              className={cn(
                "h-7 gap-1.5 text-xs font-semibold backdrop-blur-md relative z-20 flex shrink-0 cursor-pointer items-center rounded-lg border transition-all duration-150 select-none",
                activeTab === "watchlists"
                  ? "border-primary/50 px-2.5 shadow-xs bg-primary-vibrant/15 text-foreground [&_svg]:text-primary-vibrant"
                  : "px-2 dark:hover:bg-zinc-800/60 border-transparent text-foreground/80 hover:bg-accent/70 hover:text-primary-vibrant dark:text-foreground/80 dark:hover:text-primary-vibrant"
              )}
            >
              <IconFolder className="size-4 shrink-0" />
              {activeTab === "watchlists" && <span className="whitespace-nowrap">{t("customLists")}</span>}
            </button>
            {showTrackingTab && (
              <button
                type="button"
                onClick={() => setActiveTab("tracking")}
                title={t("tracking")}
                aria-label={t("tracking")}
                className={cn(
                  "h-7 gap-1.5 text-xs font-semibold backdrop-blur-md relative z-20 flex shrink-0 cursor-pointer items-center rounded-lg border transition-all duration-150 select-none",
                  activeTab === "tracking"
                    ? "border-primary/50 px-2.5 shadow-xs bg-primary-vibrant/15 text-foreground [&_svg]:text-primary-vibrant"
                    : "px-2 dark:hover:bg-zinc-800/60 border-transparent text-foreground/80 hover:bg-accent/70 hover:text-primary-vibrant dark:text-foreground/80 dark:hover:text-primary-vibrant"
                )}
              >
                <IconActivity className="size-4 shrink-0" />
                {activeTab === "tracking" && <span className="whitespace-nowrap">{t("tracking")}</span>}
              </button>
            )}
          </div>

          {/* Edit button (pencil) -> save + cancel icons while editing */}
          {config.canEdit && !isHoverCardEditing && (
            <Button
              type="button"
              variant="outline"
              size="xs"
              iconOnly
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setIsHoverCardEditing?.(true)
              }}
              className="size-7 relative z-20 ms-auto shrink-0"
              aria-label={t("editListEntry")}
              title={t("editListEntry")}
            >
              <IconPencil className="size-3.5" />
            </Button>
          )}
          {config.canEdit && isHoverCardEditing && <div className="relative z-20 ms-auto">{editActions}</div>}
        </div>
      )}

      {/* Tab 1: General */}
      {activeTab === "general" &&
        (isHoverCardEditing ? (
          <BorealisCardHoverEditForm
            data={data}
            config={config}
            draftStatus={draftStatus}
            setDraftStatus={setDraftStatus}
            draftScore={draftScore}
            setDraftScore={setDraftScore}
            draftPriority={draftPriority}
            setDraftPriority={setDraftPriority}
            draftProgress={draftProgress}
            setDraftProgress={setDraftProgress}
            draftChaptersProgress={draftChaptersProgress}
            setDraftChaptersProgress={setDraftChaptersProgress}
            draftVolumesProgress={draftVolumesProgress}
            setDraftVolumesProgress={setDraftVolumesProgress}
            draftRewatched={draftRewatched}
            setDraftRewatched={setDraftRewatched}
            draftStartedAt={draftStartedAt}
            setDraftStartedAt={setDraftStartedAt}
            draftCompletedAt={draftCompletedAt}
            setDraftCompletedAt={setDraftCompletedAt}
            draftIsPrivate={draftIsPrivate}
            setDraftIsPrivate={setDraftIsPrivate}
            draftNotes={draftNotes}
            setDraftNotes={setDraftNotes}
          />
        ) : (
          <div className="panel-enter gap-3 p-4 flex shrink-0 flex-col">
            {/* Section 1: Media Info */}
            <div className="gap-2.5 flex flex-col">
              {/* Title Header */}
              <div className="gap-0.5 flex flex-col">
                <div className="gap-2 flex items-start justify-between">
                  <h4 className="text-sm font-extrabold sm:text-base line-clamp-2 font-mono text-foreground">
                    {data.href && data.href !== "#" ? (
                      <Link href={data.href} className="text-foreground transition-colors hover:text-primary-vibrant hover:underline">
                        {data.title}
                      </Link>
                    ) : (
                      data.title
                    )}
                  </h4>
                  <div className="gap-1.5 flex shrink-0 items-center">
                    {(() => {
                      const isEpisodeType = data.type === "episode" || data.type === "episodes"
                      const favId = getBackendMediaId(data)
                      if (isEpisodeType || !favId) return null
                      const favType: FavoriteType =
                        data.type === "character" || data.type === "characters"
                          ? "CHARACTER"
                          : data.type === "staff" || data.type === "people"
                            ? "PERSON"
                            : data.type === "studio" || data.type === "studios"
                              ? "STUDIO"
                              : (toBackendMediaType(data.type) as FavoriteType)
                      return <FavoriteButton targetId={favId} type={favType} title={data.title} size="icon-sm" variant="outline" className="size-7 rounded-lg" />
                    })()}
                    {config.canEdit && !config.showTabNav && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          setIsHoverCardEditing?.(true)
                        }}
                        className="size-7 backdrop-blur-md hover:border-primary/50 dark:hover:border-primary/50 dark:hover:bg-zinc-800 flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-frost bg-frost/80 text-foreground/80 transition-colors hover:bg-accent hover:text-primary-vibrant dark:text-foreground/80 dark:hover:text-primary-vibrant"
                        aria-label={t("editListEntry")}
                        title={t("editListEntry")}
                      >
                        <IconPencil className="size-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {shouldShowSubtitle && (data.titleNative || data.titleSecondary) && <span className="text-xs font-medium font-mono text-grey-vibrant">{data.titleNative ?? data.titleSecondary}</span>}

                {Boolean((rawMedia as any)?.episodeTitle || (data.raw as any)?.episodeTitle) && (
                  <p className="mt-0.5 text-xs line-clamp-2 text-start text-grey-vibrant italic">
                    &ldquo;
                    {(rawMedia as any)?.episodeTitle || (data.raw as any)?.episodeTitle}
                    &rdquo;
                  </p>
                )}
              </div>

              {/* Media Meta Stats Row */}
              <div className="gap-2 text-xs font-medium flex flex-wrap items-center text-grey-vibrant">
                {details?.format && <span className="px-1.5 py-0.5 font-bold inline-flex items-center rounded-md border border-frost bg-frost font-mono text-[10px] text-foreground uppercase">{details.format}</span>}

                {details?.isQueued && (
                  <span className="border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-bold text-amber-600 shadow-xs dark:text-amber-300 inline-flex items-center rounded-md border font-mono text-[10px] uppercase">{t("queued")}</span>
                )}

                {details?.scoreFormatted && (
                  <div className="gap-1 border-primary/40 px-1.5 py-0.5 font-black shadow-xs inline-flex items-center rounded-md border bg-(--surface)/80 font-mono text-[10px] text-(--foreground)">
                    <IconStar className="size-3 text-primary-vibrant" />
                    <span>{details.scoreFormatted}</span>
                  </div>
                )}

                {details?.status && <MediaStatusBadge status={details.status} showIcon />}

                {(details?.airDate || details?.year) && (
                  <div className="gap-1 inline-flex items-center font-mono text-[11px] text-foreground transition-colors hover:text-primary-vibrant">
                    <IconCalendar className="size-3 text-primary-vibrant" />
                    <span>{details.airDate ?? details.year}</span>
                  </div>
                )}

                {details?.duration && (
                  <div className="gap-1 inline-flex items-center font-mono text-[11px] text-foreground transition-colors hover:text-primary-vibrant">
                    <IconClock className="size-3 text-primary-vibrant" />
                    <span>{typeof details.duration === "number" ? `${details.duration}m` : details.duration}</span>
                  </div>
                )}

                {effectiveGender && (
                  <span className={cn("px-1.5 py-0.5 font-bold inline-flex items-center rounded-md border font-mono text-[10px] uppercase transition-colors", getGenderBadgeClasses(effectiveGender))}>{effectiveGender}</span>
                )}

                {effectiveAge && (
                  <span className="px-1.5 py-0.5 font-bold inline-flex items-center rounded-md border border-frost bg-frost font-mono text-[10px] text-foreground transition-colors hover:text-primary-vibrant">
                    {effectiveAge.toLowerCase().includes("age") ? effectiveAge : `Age: ${effectiveAge}`}
                  </span>
                )}
              </div>

              {/* Formatted Description (only render if user is not the owner) */}
              {!config.canEdit && effectiveDescription ? <BorealisFormattedText text={effectiveDescription} className="text-xs leading-relaxed font-mono text-foreground/90 select-text" /> : null}

              {/* Voice Actor Spotlight for Characters */}
              {details?.actor && (
                <div className="gap-2.5 rounded-xl p-2.5 flex items-center border border-(--border) bg-(--surface)/70 select-text">
                  {details.actor.image ? (
                    <img src={details.actor.image} alt={details.actor.namePrimary} className="size-9 shrink-0 rounded-full object-cover ring-1 ring-(--border)" />
                  ) : (
                    <div className="size-9 text-xs font-bold flex shrink-0 items-center justify-center rounded-full bg-(--accent) text-primary-vibrant">
                      <IconMicrophone className="size-4" />
                    </div>
                  )}
                  <div className="min-w-0 flex flex-1 flex-col">
                    <span className="font-bold tracking-wide text-[10px] text-grey-vibrant uppercase">Voice Actor ({details.actor.language ?? "VA"})</span>
                    <a
                      href={`/borealis/people/${details.actor.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs font-bold text-cyan-600 hover:text-cyan-500 dark:text-cyan-400 dark:hover:text-cyan-300 cursor-pointer truncate hover:underline"
                    >
                      {details.actor.namePrimary}
                    </a>
                    {details.actor.nameNative && <span className="truncate font-mono text-[10px] text-grey-vibrant">{details.actor.nameNative}</span>}
                  </div>
                </div>
              )}

              {/* Media Appearances Spotlight for Characters (when shown on Person pages) */}
              {!details?.actor &&
                (() => {
                  const appearances = details?.appearances && details.appearances.length > 0 ? details.appearances : details?.media ? [details.media] : []
                  if (appearances.length === 0) return null

                  return (
                    <div className="gap-2 rounded-xl p-2.5 flex flex-col border border-(--border) bg-(--surface)/70 select-text">
                      <span className="font-bold tracking-wide text-[10px] text-grey-vibrant uppercase">{appearances.length === 1 ? "Appearance" : `Appearances (${appearances.length})`}</span>
                      <div className="max-h-48 gap-2 pe-1 flex [scrollbar-width:thin] flex-col overflow-y-auto">
                        {appearances.map((app) => {
                          const meta = [app.format, app.year].filter(Boolean).join(" • ")
                          return (
                            <Link
                              key={`${app.mediaType}-${app.id}`}
                              href={getMediaDetailHref(app.mediaType, app.id)}
                              onClick={(e) => e.stopPropagation()}
                              className="group/app gap-2.5 p-1 flex items-center rounded-lg transition-colors hover:bg-(--accent)"
                            >
                              {app.coverImage ? (
                                <img src={app.coverImage} alt={app.titlePrimary} className="h-10 w-7 shrink-0 rounded-md object-cover ring-1 ring-(--border)" />
                              ) : (
                                <div className="h-10 w-7 text-xs font-bold flex shrink-0 items-center justify-center rounded-md bg-(--accent) text-primary-vibrant">
                                  <IconDeviceTv className="size-3.5" />
                                </div>
                              )}
                              <div className="min-w-0 flex flex-1 flex-col">
                                <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400 truncate group-hover/app:underline">{app.titlePrimary}</span>
                                {meta && <span className="truncate font-mono text-[10px] text-grey-vibrant">{meta}</span>}
                              </div>
                            </Link>
                          )
                        })}
                      </div>
                    </div>
                  )
                })()}
            </div>

            {/* Section 2: List Info */}
            {(() => {
              const hasProgressInfo = Boolean(data.progress || draftProgress > 0 || draftChaptersProgress > 0 || draftVolumesProgress > 0)
              const hasScoreInfo = draftScore !== null && draftScore !== undefined
              const hasRewatchInfo = draftRewatched > 0
              const hasOwnerDetails = Boolean(config.canEdit && (hasScoreInfo || hasProgressInfo || hasRewatchInfo || draftStartedAt || draftCompletedAt || draftIsPrivate || draftNotes || draftPriority))
              const hasListInfo = Boolean(details?.listStatus || hasOwnerDetails)
              if (!hasListInfo) return null

              const isMangaOrBook = data.type === "manga" || data.type === "books" || data.type === "book"
              const progressMax = data.progress?.max ?? null
              const progressUnit = data.progress?.unit ?? "Ep"
              const chMax = data.progress?.chapterMax ?? null
              const volMax = data.progress?.volumeMax ?? null
              const normalizedPriority = (draftPriority || "LOW").toUpperCase()

              return (
                <>
                  <Separator />
                  <div className="gap-2.5 rounded-xl p-3 text-xs backdrop-blur-md flex flex-col border border-frost bg-frost/70">
                    {/* Status, Priority & Privacy */}
                    <div className="gap-2 flex flex-wrap items-center justify-between">
                      <div className="gap-1.5 flex flex-wrap items-center">{details?.listStatus && <MediaListStatusBadge status={details.listStatus} mediaType={data.type} showIcon />}</div>

                      {config.canEdit && (
                        <div className="gap-1.5 flex items-center">
                          <span
                            className={cn(
                              "gap-1 px-1.5 py-0.5 font-semibold backdrop-blur-md inline-flex items-center rounded-md border font-mono text-[10px]",
                              normalizedPriority === "ULTRA" && "border-(--color-priority-ultra-vibrant)/50 bg-(--color-priority-ultra-vibrant)/15 text-(--color-priority-ultra-vibrant)",
                              normalizedPriority === "HIGH" && "border-(--color-priority-high-vibrant)/50 bg-(--color-priority-high-vibrant)/15 text-(--color-priority-high-vibrant)",
                              normalizedPriority === "MEDIUM" && "border-(--color-priority-medium-vibrant)/50 bg-(--color-priority-medium-vibrant)/15 text-(--color-priority-medium-vibrant)",
                              (normalizedPriority === "LOW" || !["ULTRA", "HIGH", "MEDIUM"].includes(normalizedPriority)) && "border-(--color-priority-low-vibrant)/40 bg-(--color-priority-low-vibrant)/10 text-(--color-priority-low-vibrant)"
                            )}
                          >
                            <IconFlag className="size-3" />
                            <span>
                              {t("priorityLabel")} {normalizedPriority === "ULTRA" ? t("priorityUltra") : normalizedPriority === "HIGH" ? t("priorityHigh") : normalizedPriority === "MEDIUM" ? t("priorityMed") : t("priorityLow")}
                            </span>
                          </span>

                          {draftIsPrivate && (
                            <span className="gap-1 px-1.5 py-0.5 font-semibold backdrop-blur-md inline-flex items-center rounded-md border border-frost bg-frost/80 font-mono text-[10px] text-foreground transition-colors hover:text-primary-vibrant">
                              <IconLock className="size-3 text-primary-vibrant" />
                              {t("private")}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Labeled List Stats Grid */}
                    {config.canEdit && (hasScoreInfo || hasProgressInfo || hasRewatchInfo || draftStartedAt || draftCompletedAt) && (
                      <div className="gap-x-3 gap-y-2 pt-2 grid grid-cols-2 border-t border-border/50">
                        {hasScoreInfo && (
                          <div className="gap-0.5 flex flex-col">
                            <span className="gap-1 font-medium flex items-center text-[10px] text-grey-vibrant">
                              <IconStar className="size-3 text-primary-vibrant" />
                              {t("score")}
                            </span>
                            <span className="text-xs font-bold font-mono text-foreground">{draftScore} / 10</span>
                          </div>
                        )}

                        {hasProgressInfo && (
                          <div className="gap-0.5 flex flex-col">
                            <span className="gap-1 font-medium flex items-center text-[10px] text-grey-vibrant">
                              <IconDeviceTv className="size-3 text-primary-vibrant" />
                              {t("progress")}
                            </span>
                            <span className="text-xs font-semibold font-mono text-foreground">
                              {isMangaOrBook
                                ? `${draftChaptersProgress}${chMax ? `/${chMax}` : ""} ch${draftVolumesProgress > 0 || volMax ? ` · ${draftVolumesProgress}${volMax ? `/${volMax}` : ""} vol` : ""}`
                                : `${draftProgress}${progressMax ? ` / ${progressMax}` : ""} ${progressUnit}`}
                            </span>
                          </div>
                        )}

                        {hasRewatchInfo && (
                          <div className="gap-0.5 flex flex-col">
                            <span className="gap-1 font-medium flex items-center text-[10px] text-grey-vibrant">
                              <IconRotate2 className="size-3 text-primary-vibrant" />
                              {repeatLabel.plural}
                            </span>
                            <span className="text-xs font-semibold font-mono text-foreground">{draftRewatched}</span>
                          </div>
                        )}

                        {(draftStartedAt || draftCompletedAt) && (
                          <div className="gap-0.5 flex flex-col">
                            <span className="gap-1 font-medium flex items-center text-[10px] text-grey-vibrant">
                              <IconCalendar className="size-3 text-primary-vibrant" />
                              {draftStartedAt && draftCompletedAt ? t("dates") : draftStartedAt ? t("started") : t("completed")}
                            </span>
                            <span className="font-medium font-mono text-[11px] text-foreground">{draftStartedAt && draftCompletedAt ? `${draftStartedAt} → ${draftCompletedAt}` : draftStartedAt || draftCompletedAt}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Notes */}
                    {config.canEdit && draftNotes && (
                      <div className="gap-0.5 pt-2 flex flex-col border-t border-border/50">
                        <span className="gap-1 font-bold tracking-wider flex items-center text-[10px] text-grey-vibrant uppercase">
                          <IconFileText className="size-3 text-primary-vibrant" />
                          {t("notes")}
                        </span>
                        <p className="text-xs line-clamp-3 font-sans whitespace-pre-wrap text-foreground/90 select-text">{draftNotes}</p>
                      </div>
                    )}
                  </div>
                </>
              )
            })()}

            {/* Section 3: Tags / Genres */}
            {(() => {
              const genres = details?.genres ?? []
              const tags = details?.tags ?? []
              if (genres.length === 0 && tags.length === 0) return null

              return (
                <>
                  <Separator />
                  <div className="gap-1.5 flex flex-wrap">
                    {genres.map((genre, idx) => (
                      <span
                        key={`genre-${idx}`}
                        className="px-2 py-0.5 font-semibold shadow-2xs hover:border-primary/40 rounded-md border border-(--border) bg-(--surface)/70 font-mono text-[10px] text-(--foreground) transition-colors hover:text-primary-vibrant"
                      >
                        {genre}
                      </span>
                    ))}
                    {tags.map((tag, idx) => (
                      <span
                        key={`tag-${idx}`}
                        className="px-2 py-0.5 font-medium hover:border-primary/40 rounded-md border border-(--border)/60 bg-(--surface)/40 font-mono text-[10px] text-grey-vibrant transition-colors hover:text-foreground"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </>
              )
            })()}
          </div>
        ))}

      {/* Tab 2: Episodes */}
      {activeTab === "episodes" && (
        <BorealisCardHoverEpisodesTab
          data={data}
          config={config}
          draftWatchedEpisodes={draftWatchedEpisodes}
          setDraftWatchedEpisodes={setDraftWatchedEpisodes}
          draftProgress={draftProgress}
          setDraftProgress={setDraftProgress}
          setDraftStatus={setDraftStatus}
          isHoverCardEditing={isHoverCardEditing}
          onEditStart={() => setIsHoverCardEditing?.(true)}
        />
      )}

      {/* Tab 3: Rewatches */}
      {activeTab === "repeats" && (
        <BorealisCardHoverRewatchesTab
          data={data}
          config={config}
          draftHistory={draftHistory}
          setDraftHistory={setDraftHistory}
          draftRewatched={draftRewatched}
          setDraftRewatched={setDraftRewatched}
          isHoverCardEditing={isHoverCardEditing}
          onEditStart={() => setIsHoverCardEditing?.(true)}
        />
      )}

      {/* Tab 4: Connections */}
      {activeTab === "connections" && (
        <BorealisCardHoverConnectionsTab data={data} config={config} connections={draftConnections} onConnectionsChange={setDraftConnections} isHoverCardEditing={isHoverCardEditing} onEditStart={() => setIsHoverCardEditing?.(true)} />
      )}

      {/* Tab 5: Custom Lists */}
      {activeTab === "watchlists" && (
        <BorealisCardHoverWatchlistsTab
          data={data}
          config={config}
          isHoverCardEditing={isHoverCardEditing}
          onEditStart={() => setIsHoverCardEditing?.(true)}
          listChanges={draftListChanges}
          setListChanges={setDraftListChanges}
          newLists={draftNewLists}
          setNewLists={setDraftNewLists}
          refreshKey={playlistRefreshKey}
        />
      )}

      {/* Tab 6: Tracking (Tauri-only, games & other) */}
      {activeTab === "tracking" && showTrackingTab && <BorealisCardHoverTrackingTab data={data} isHoverCardEditing={isHoverCardEditing} />}

      {/* Edit mode actions: replace pencil with save (check) + cancel (x) */}
      {isHoverCardEditing && !config.showTabNav && <div className="px-3 py-2 backdrop-blur-md flex items-center justify-end border-b border-frost/60 bg-frost/60">{editActions}</div>}
    </div>
  )

  return createPortal(content, document.body)
}

// -----------------------------------------------------------------------------
