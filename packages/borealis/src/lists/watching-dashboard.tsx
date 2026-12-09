"use client"

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react"
import Link from "next/link"
import dynamic from "next/dynamic"
import { useSession, signIn } from "@/context/session-context"
import {
  IconDeviceTv,
  IconMovie,
  IconBook2,
  IconDeviceGamepad,
  IconBook,
  IconEye,
  IconPlayerPlay,
  IconCompass,
  IconLogin,
  IconCheck,
  IconGripVertical,
  IconPencil,
  IconRotateClockwise,
  IconChevronUp,
  IconLayoutGrid,
  IconCategory,
} from "@NamelessLiberty/hephaestus/icons"
import { Badge, Button, Card, Collapsible, CollapsibleContent, CollapsibleTrigger, Skeleton, Spinner, cn } from "@NamelessLiberty/hephaestus"
import { toast } from "sonner"
import { elysia } from "@/lib/elysia"
import { useUser } from "@/context/user-context"
import { getMediaPreferences } from "@NamelessLiberty/shared"
import { BorealisCard, BorealisCardGroup, getMediaListStatusText, useDragReorder, type DragReorderItemProps, type ListStatus, type BorealisCardSavePayload } from "@NamelessLiberty/borealis"
import { saveListEntry } from "@NamelessLiberty/borealis/lib/save-list-entry"
import { toNormalizedMedia, toMediaListEntry } from "./media-list-grid"
import type { MediaListType, ListEntryData } from "./types"

const MediaListModal = dynamic(() => import("../media/list/media-list-modal").then((m) => m.MediaListModal), { ssr: false })

export type WatchingMediaListType = Exclude<MediaListType, "music">

const DEFAULT_CATEGORY_ORDER: WatchingMediaListType[] = ["anime", "tv", "movie", "manga", "game", "book", "other"]

const CATEGORY_META: Record<
  WatchingMediaListType,
  {
    statusParam: string
    label: string
    activeVerb: string
    progressUnit: string
    icon: React.ComponentType<{ className?: string }>
  }
> = {
  anime: {
    statusParam: "IN_PROGRESS",
    label: "Anime",
    activeVerb: "Watching",
    progressUnit: "Ep",
    icon: IconDeviceTv,
  },
  tv: {
    statusParam: "IN_PROGRESS",
    label: "TV Shows",
    activeVerb: "Watching",
    progressUnit: "Ep",
    icon: IconDeviceTv,
  },
  movie: {
    statusParam: "IN_PROGRESS",
    label: "Movies",
    activeVerb: "Watching",
    progressUnit: "Movie",
    icon: IconMovie,
  },
  manga: {
    statusParam: "IN_PROGRESS",
    label: "Manga",
    activeVerb: "Reading",
    progressUnit: "Ch",
    icon: IconBook2,
  },
  game: {
    statusParam: "IN_PROGRESS",
    label: "Games",
    activeVerb: "Playing",
    progressUnit: "Hours",
    icon: IconDeviceGamepad,
  },
  book: {
    statusParam: "IN_PROGRESS",
    label: "Books",
    activeVerb: "Reading",
    progressUnit: "Ch",
    icon: IconBook,
  },
  other: {
    statusParam: "IN_PROGRESS",
    label: "Other",
    activeVerb: "Tracking",
    progressUnit: "Hours",
    icon: IconCategory,
  },
}

const STORAGE_ORDER_KEY = "iris-watching-section-order"
const STORAGE_COLLAPSED_KEY = "iris-watching-collapsed-sections"

const watchingClientCache = new Map<string, { lists: any; timestamp: number }>()
const watchingInFlightRequests = new Map<string, Promise<any>>()
const WATCHING_CACHE_TTL_MS = 60 * 1000 // 1 minute

export function invalidateWatchingCache(userId?: string) {
  if (userId) {
    watchingClientCache.delete(userId)
  } else {
    watchingClientCache.clear()
  }
}

function getInitialCategoryOrder(customization?: unknown): WatchingMediaListType[] {
  // 1. Check user customization
  const saved = (customization as any)?.watchingDashboard?.sectionOrder
  if (Array.isArray(saved) && saved.length > 0) {
    const valid = saved.filter((k): k is WatchingMediaListType => DEFAULT_CATEGORY_ORDER.includes(k))
    const rest = DEFAULT_CATEGORY_ORDER.filter((k) => !valid.includes(k))
    return [...valid, ...rest]
  }

  // 2. Check localStorage fallback
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem(STORAGE_ORDER_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed) && parsed.length > 0) {
          const valid = parsed.filter((k): k is WatchingMediaListType => DEFAULT_CATEGORY_ORDER.includes(k))
          const rest = DEFAULT_CATEGORY_ORDER.filter((k) => !valid.includes(k))
          return [...valid, ...rest]
        }
      }
    } catch {
      // ignore storage error
    }
  }

  return DEFAULT_CATEGORY_ORDER
}

function getInitialCollapsedSections(): Record<string, boolean> {
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem(STORAGE_COLLAPSED_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          return parsed
        }
      }
    } catch {
      // ignore
    }
  }
  return {}
}

const CARD_FIXED_WIDTH = 140
const CARD_GAP = 10

function useGridColumns(containerRef: React.RefObject<HTMLDivElement | null>): number {
  const [cols, setCols] = useState(8)
  useEffect(() => {
    const calculate = (width: number) => {
      if (width <= 0) return
      const count = Math.max(1, Math.floor((width + CARD_GAP) / (CARD_FIXED_WIDTH + CARD_GAP)))
      setCols(count)
    }

    const el = containerRef.current
    if (el) {
      calculate(el.clientWidth)
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          calculate(entry.contentRect.width)
        }
      })
      ro.observe(el)
      return () => ro.disconnect()
    }

    const updateCols = () => {
      const w = window.innerWidth
      const sidebar = w >= 768 ? 256 : 0
      const padding = w >= 640 ? 48 : 24
      calculate(w - sidebar - padding)
    }
    updateCols()
    window.addEventListener("resize", updateCols, { passive: true })
    return () => window.removeEventListener("resize", updateCols)
  }, [containerRef])
  return cols
}

// -----------------------------------------------------------------------------
// Category Section with Sentinel for Progressive Fetching & Collapse
// -----------------------------------------------------------------------------
interface WatchingCategorySectionProps {
  type: WatchingMediaListType
  data: {
    items: ListEntryData[]
    isLoaded: boolean
    isLoading: boolean
  }
  meta: (typeof CATEGORY_META)[WatchingMediaListType]
  cols: number
  isCollapsed: boolean
  onToggleCollapse: (type: WatchingMediaListType) => void
  isEditMode?: boolean
  isDragging?: boolean
  dragProps?: DragReorderItemProps
  mediaTitlePreference: "primary" | "secondary" | "native"
  onOpenEditModal: (item: ListEntryData, mediaType?: MediaListType) => void
  onIncrementProgress: (item: ListEntryData, count: number, mediaType?: MediaListType) => Promise<void>
  onStatusChange: (item: ListEntryData, newStatus: ListStatus, mediaType: WatchingMediaListType) => Promise<void>
  onScoreChange: (item: ListEntryData, newScore: number | null, mediaType: WatchingMediaListType) => Promise<void>
  onIncrementVolume?: (item: ListEntryData, count: number, mediaType: WatchingMediaListType) => Promise<void>
  onSaveEntry?: (item: ListEntryData, payload: BorealisCardSavePayload, mediaType: WatchingMediaListType) => Promise<void>
  prioritySection?: boolean
}

function WatchingCategorySection({
  type,
  data,
  meta,
  cols,
  isCollapsed,
  onToggleCollapse,
  isEditMode = false,
  isDragging = false,
  dragProps,
  mediaTitlePreference,
  onOpenEditModal,
  onIncrementProgress,
  onStatusChange,
  onScoreChange,
  onIncrementVolume,
  onSaveEntry,
  prioritySection = false,
}: WatchingCategorySectionProps) {
  const SectionIcon = meta.icon
  const [isOverflowing, setIsOverflowing] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)

  // Not loaded yet: render skeleton while loading
  if (!data.isLoaded) {
    return (
      <div className="min-h-[40px] w-full">
        {data.isLoading && (
          <Card variant="default" size="s" borderRadius="xl" className="gap-3 p-4 sm:p-5">
            <div className="flex items-center gap-2.5">
              <Skeleton className="size-6" borderRadius="m" />
              <SectionIcon className="size-4 text-primary" />
              <Skeleton className="h-5 w-28" borderRadius="m" />
            </div>
            {!isCollapsed && (
              <div className="grid grid-cols-[repeat(auto-fill,140px)] gap-2.5">
                {Array.from({ length: cols }).map((_, i) => (
                  <Skeleton key={i} className="aspect-[2/3] w-[140px]" borderRadius="l" />
                ))}
              </div>
            )}
          </Card>
        )}
      </div>
    )
  }

  // Loaded but 0 items: collapse completely
  if (data.items.length === 0) {
    return null
  }

  return (
    <section
      aria-label={`${meta.label} in progress`}
      className={cn("w-full transition-transform duration-150", isEditMode && "cursor-grab active:cursor-grabbing")}
      {...dragProps}
    >
      <Collapsible
        variant="default"
        size="s"
        borderRadius="xl"
        open={!isCollapsed}
        onOpenChange={() => onToggleCollapse(type)}
        className={cn(
          "w-full gap-0 transition-all duration-150",
          isEditMode && "border-primary/40 ring-1 ring-primary/20",
          isDragging && "scale-[0.99] border-primary opacity-50 ring-2 ring-primary/30"
        )}
      >
        <div className="flex items-center justify-between gap-2 select-none">
          <div className="flex min-w-0 items-center gap-2">
            {isEditMode && <IconGripVertical className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
            <CollapsibleTrigger className="group flex min-w-0 items-center gap-2 rounded-(--radius-md) px-1 py-0.5 text-start font-heading text-sm font-bold tracking-tight text-(--foreground) transition-colors hover:text-primary">
              <SectionIcon className="size-4 shrink-0 text-primary" />
              <span className="truncate">{meta.label}</span>
              <Badge variant="outline" size="xs" effect="frost" borderRadius="full" className="font-mono tabular-nums">
                {data.items.length}
              </Badge>
            </CollapsibleTrigger>
          </div>

          {!isCollapsed && (isOverflowing || isExpanded) && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              borderRadius="xl"
              onClick={() => setIsExpanded((prev) => !prev)}
              endIcon={isExpanded ? <IconChevronUp className="size-3.5" /> : <IconLayoutGrid className="size-3.5" />}
              className="h-7 shrink-0 px-2.5 text-xs text-muted-foreground hover:text-(--foreground)"
            >
              {isExpanded ? "Show less" : "Show more"}
            </Button>
          )}
        </div>

        {/* Media cards in smooth BorealisCardGroup carousel or expanded grid */}
        <CollapsibleContent>
          <div className={cn("pt-3", isEditMode && "pointer-events-none")}>
            <BorealisCardGroup
              rowCount={1}
              dragFree
              grid={isExpanded}
              slideStep={3}
              contentClassName={isExpanded ? "grid-cols-[repeat(auto-fill,10rem)]" : undefined}
              onOverflowChange={setIsOverflowing}
              className="w-full"
            >
              {data.items.map((item, idx) => (
                <BorealisCard
                  key={`${item.entry.id}-${item.media.id}`}
                  type={type}
                  data={item}
                  titlePreference={mediaTitlePreference}
                  showSubtitle={false}
                  showHoverSubtitle={false}
                  showTabNav={true}
                  canEdit={true}
                  statusIconOnly
                  onStatusChange={(newStatus) => onStatusChange(item, newStatus, type)}
                  onScoreChange={(newScore) => onScoreChange(item, newScore, type)}
                  onSaveEntry={onSaveEntry ? (payload) => onSaveEntry(item, payload, type) : undefined}
                  onEdit={() => onOpenEditModal(item, type)}
                  onIncrement={(count) => onIncrementProgress(item, count, type)}
                  onIncrementVolume={onIncrementVolume ? (count) => onIncrementVolume(item, count, type) : undefined}
                  priority={prioritySection && idx === 0}
                />
              ))}
            </BorealisCardGroup>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </section>
  )
}

// -----------------------------------------------------------------------------
// Main WatchingDashboard
// -----------------------------------------------------------------------------
interface CategoryState {
  items: ListEntryData[]
  isLoaded: boolean
  isLoading: boolean
}

export function WatchingDashboard(): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null)
  const { data: session, status: authStatus } = useSession()
  const { user: currentUser, updateUser } = useUser()
  const userId = session?.user?.id || currentUser?.id
  const cols = useGridColumns(containerRef)

  const mediaTitlePreference = getMediaPreferences(currentUser?.customization).title || "primary"

  // ---------------------------------------------------------------------------
  // Category Order & Customization State
  // ---------------------------------------------------------------------------
  const [categoryOrder, setCategoryOrder] = useState<WatchingMediaListType[]>(() => getInitialCategoryOrder(currentUser?.customization))
  const [draftOrder, setDraftOrder] = useState<WatchingMediaListType[]>(categoryOrder)
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>(getInitialCollapsedSections)
  const [isEditMode, setIsEditMode] = useState(false)

  // Sync categoryOrder if currentUser customization updates from server
  useEffect(() => {
    if (currentUser?.customization) {
      const savedOrder = (currentUser.customization as any)?.watchingDashboard?.sectionOrder
      if (Array.isArray(savedOrder) && savedOrder.length > 0) {
        const nextOrder = getInitialCategoryOrder(currentUser.customization)
        setCategoryOrder((prev) => {
          const isSame = prev.length === nextOrder.length && prev.every((val, idx) => val === nextOrder[idx])
          return isSame ? prev : nextOrder
        })
      }
    }
  }, [currentUser?.customization])

  const saveCategoryOrder = useCallback(
    async (newOrder: WatchingMediaListType[]) => {
      const isSame = newOrder.length === categoryOrder.length && newOrder.every((val, idx) => val === categoryOrder[idx])
      if (isSame) return

      setCategoryOrder(newOrder)

      // 1. Instant local persistence
      try {
        localStorage.setItem(STORAGE_ORDER_KEY, JSON.stringify(newOrder))
      } catch {
        // ignore
      }

      // 2. Persist to DB user customization
      try {
        const existing = (currentUser?.customization as Record<string, unknown>) || {}
        const updatedCustomization = {
          ...existing,
          watchingDashboard: {
            ...((existing.watchingDashboard as Record<string, unknown>) || {}),
            sectionOrder: newOrder,
          },
        }
        await updateUser({ customization: updatedCustomization })
        toast.success("Section order saved")
      } catch (err) {
        console.error("Failed to save section order:", err)
        toast.error("Failed to save section order")
      }
    },
    [categoryOrder, currentUser?.customization, updateUser]
  )

  const handleResetOrder = useCallback(() => {
    setDraftOrder(DEFAULT_CATEGORY_ORDER)
    saveCategoryOrder(DEFAULT_CATEGORY_ORDER)
  }, [saveCategoryOrder])

  const activeOrder = isEditMode ? draftOrder : categoryOrder

  // Toggle hiding / collapsing a section on icon click (pure client-side state, zero API calls)
  const handleToggleCollapse = useCallback((type: WatchingMediaListType) => {
    setCollapsedSections((prev) => {
      const next = {
        ...prev,
        [type]: !prev[type],
      }
      try {
        localStorage.setItem(STORAGE_COLLAPSED_KEY, JSON.stringify(next))
      } catch {
        // ignore
      }
      return next
    })
  }, [])

  // ---------------------------------------------------------------------------
  // Progressive Category Data State
  // ---------------------------------------------------------------------------
  const [categoryData, setCategoryData] = useState<Record<WatchingMediaListType, CategoryState>>(() => {
    if (userId) {
      const cached = watchingClientCache.get(userId)
      if (cached && Date.now() - cached.timestamp < WATCHING_CACHE_TTL_MS) {
        const lists = cached.lists
        return {
          anime: {
            items: (lists.anime as ListEntryData[]) || [],
            isLoaded: true,
            isLoading: false,
          },
          tv: {
            items: (lists.tv as ListEntryData[]) || [],
            isLoaded: true,
            isLoading: false,
          },
          movie: {
            items: (lists.movie as ListEntryData[]) || [],
            isLoaded: true,
            isLoading: false,
          },
          manga: {
            items: (lists.manga as ListEntryData[]) || [],
            isLoaded: true,
            isLoading: false,
          },
          game: {
            items: (lists.game as ListEntryData[]) || [],
            isLoaded: true,
            isLoading: false,
          },
          book: {
            items: (lists.book as ListEntryData[]) || [],
            isLoaded: true,
            isLoading: false,
          },
          other: {
            items: (lists.other as ListEntryData[]) || [],
            isLoaded: true,
            isLoading: false,
          },
        }
      }
    }
    return {
      anime: { items: [], isLoaded: false, isLoading: false },
      tv: { items: [], isLoaded: false, isLoading: false },
      movie: { items: [], isLoaded: false, isLoading: false },
      manga: { items: [], isLoaded: false, isLoading: false },
      game: { items: [], isLoaded: false, isLoading: false },
      book: { items: [], isLoaded: false, isLoading: false },
      other: { items: [], isLoaded: false, isLoading: false },
    }
  })

  const visibleOrder = useMemo(
    () => activeOrder.filter((type) => categoryData[type].isLoaded && categoryData[type].items.length > 0),
    [activeOrder, categoryData]
  )

  const handleReorderVisible = useCallback((nextVisible: WatchingMediaListType[]) => {
    setDraftOrder((prev) => {
      const visibleSet = new Set(nextVisible)
      const hidden = prev.filter((t) => !visibleSet.has(t))
      return [...nextVisible, ...hidden]
    })
  }, [])

  const { draggedKey, getDragProps, resetDrag } = useDragReorder({
    items: visibleOrder,
    getKey: (type) => type,
    onReorder: handleReorderVisible,
    enabled: isEditMode,
  })

  const handleToggleEditMode = useCallback(() => {
    if (!isEditMode) {
      setDraftOrder(categoryOrder)
      setIsEditMode(true)
      return
    }
    resetDrag()
    setIsEditMode(false)
    const isSame = draftOrder.length === categoryOrder.length && draftOrder.every((v, i) => v === categoryOrder[i])
    if (!isSame) {
      saveCategoryOrder(draftOrder)
    }
  }, [isEditMode, categoryOrder, draftOrder, saveCategoryOrder, resetDrag])

  // Edit Modal State
  const [editingItem, setEditingItem] = useState<{
    item: ListEntryData
    mediaType: WatchingMediaListType
  } | null>(null)

  const handleOpenEditModal = useCallback((item: ListEntryData, mediaType?: MediaListType) => {
    setEditingItem({
      item,
      mediaType: (mediaType as WatchingMediaListType) || "anime",
    })
  }, [])

  // ---------------------------------------------------------------------------
  // Fetch All Watching Categories at Once (with in-flight deduplication & caching)
  // ---------------------------------------------------------------------------
  const fetchAllCategories = useCallback(
    async (forceRefresh = false) => {
      if (!userId) return

      if (!forceRefresh) {
        const cached = watchingClientCache.get(userId)
        if (cached && Date.now() - cached.timestamp < WATCHING_CACHE_TTL_MS) {
          const lists = cached.lists
          setCategoryData({
            anime: {
              items: (lists.anime as ListEntryData[]) || [],
              isLoaded: true,
              isLoading: false,
            },
            tv: {
              items: (lists.tv as ListEntryData[]) || [],
              isLoaded: true,
              isLoading: false,
            },
            movie: {
              items: (lists.movie as ListEntryData[]) || [],
              isLoaded: true,
              isLoading: false,
            },
            manga: {
              items: (lists.manga as ListEntryData[]) || [],
              isLoaded: true,
              isLoading: false,
            },
            game: {
              items: (lists.game as ListEntryData[]) || [],
              isLoaded: true,
              isLoading: false,
            },
            book: {
              items: (lists.book as ListEntryData[]) || [],
              isLoaded: true,
              isLoading: false,
            },
            other: {
              items: (lists.other as ListEntryData[]) || [],
              isLoaded: true,
              isLoading: false,
            },
          })
          return
        }

        const inFlight = watchingInFlightRequests.get(userId)
        if (inFlight) {
          try {
            const res = await inFlight
            if (res?.data?.success && res.data.lists) {
              const lists = res.data.lists
              setCategoryData({
                anime: {
                  items: (lists.anime as ListEntryData[]) || [],
                  isLoaded: true,
                  isLoading: false,
                },
                tv: {
                  items: (lists.tv as ListEntryData[]) || [],
                  isLoaded: true,
                  isLoading: false,
                },
                movie: {
                  items: (lists.movie as ListEntryData[]) || [],
                  isLoaded: true,
                  isLoading: false,
                },
                manga: {
                  items: (lists.manga as ListEntryData[]) || [],
                  isLoaded: true,
                  isLoading: false,
                },
                game: {
                  items: (lists.game as ListEntryData[]) || [],
                  isLoaded: true,
                  isLoading: false,
                },
                book: {
                  items: (lists.book as ListEntryData[]) || [],
                  isLoaded: true,
                  isLoading: false,
                },
                other: {
                  items: (lists.other as ListEntryData[]) || [],
                  isLoaded: true,
                  isLoading: false,
                },
              })
            }
          } catch {}
          return
        }
      }

      setCategoryData((prev) => {
        const next = { ...prev }
        for (const k of DEFAULT_CATEGORY_ORDER) {
          next[k] = { ...next[k], isLoading: true }
        }
        return next
      })

      const promise = (async () => {
        return await (elysia.borealis.lists as any).watching.get({
          query: { userId, limit: 100 },
        })
      })().finally(() => {
        watchingInFlightRequests.delete(userId)
      })

      watchingInFlightRequests.set(userId, promise)

      try {
        const res = await promise

        if (res?.data?.success && res.data.lists) {
          watchingClientCache.set(userId, {
            lists: res.data.lists,
            timestamp: Date.now(),
          })
          const lists = res.data.lists
          setCategoryData({
            anime: {
              items: (lists.anime as ListEntryData[]) || [],
              isLoaded: true,
              isLoading: false,
            },
            tv: {
              items: (lists.tv as ListEntryData[]) || [],
              isLoaded: true,
              isLoading: false,
            },
            movie: {
              items: (lists.movie as ListEntryData[]) || [],
              isLoaded: true,
              isLoading: false,
            },
            manga: {
              items: (lists.manga as ListEntryData[]) || [],
              isLoaded: true,
              isLoading: false,
            },
            game: {
              items: (lists.game as ListEntryData[]) || [],
              isLoaded: true,
              isLoading: false,
            },
            book: {
              items: (lists.book as ListEntryData[]) || [],
              isLoaded: true,
              isLoading: false,
            },
            other: {
              items: (lists.other as ListEntryData[]) || [],
              isLoaded: true,
              isLoading: false,
            },
          })
        } else {
          setCategoryData((prev) => {
            const next = { ...prev }
            for (const k of DEFAULT_CATEGORY_ORDER) {
              next[k] = { ...next[k], isLoaded: true, isLoading: false }
            }
            return next
          })
        }
      } catch (err) {
        console.error("[WatchingDashboard] Failed to fetch all watching media:", err)
        setCategoryData((prev) => {
          const next = { ...prev }
          for (const k of DEFAULT_CATEGORY_ORDER) {
            next[k] = { ...next[k], isLoaded: true, isLoading: false }
          }
          return next
        })
      }
    },
    [userId]
  )

  const fetchCategory = useCallback(
    async (type: WatchingMediaListType) => {
      invalidateWatchingCache(userId)
      fetchAllCategories(true)
    },
    [fetchAllCategories, userId]
  )

  // Fetch all categories at once immediately when authenticated
  useEffect(() => {
    if (authStatus === "authenticated" && userId) {
      fetchAllCategories()
    }
  }, [authStatus, userId, fetchAllCategories])

  // ---------------------------------------------------------------------------
  // Debounced Increment Handler (Optimistic Update)
  // ---------------------------------------------------------------------------
  const handleIncrementProgress = useCallback(
    async (item: ListEntryData, count: number, mediaType?: MediaListType) => {
      if (!userId || !mediaType) return

      const type = mediaType as WatchingMediaListType
      const entryId = item.entry.id
      const mediaId = Number(item.media?.id || (item.entry as any)?.animeId || (item.entry as any)?.mangaId || (item.entry as any)?.tvId || (item.entry as any)?.movieId || (item.entry as any)?.gameId || (item.entry as any)?.bookId)
      const nowIso = new Date().toISOString()

      const maxCount: number | null = (() => {
        if (type === "manga") {
          if (typeof (item.media as any).chapterCount === "number" && (item.media as any).chapterCount > 0) {
            return (item.media as any).chapterCount
          }
          if (typeof (item.media as any).chapters === "number" && (item.media as any).chapters > 0) {
            return (item.media as any).chapters
          }
          return null
        }
        if (type === "anime") {
          const isOngoing = String((item.media as any)?.status).toUpperCase() === "RELEASING" || !(item.media as any)?.episodeCount || (item.media as any)?.episodeCount <= 0
          if (isOngoing) {
            return null
          }
          if (typeof (item.media as any).episodesCount === "number" && (item.media as any).episodesCount > 0) {
            return (item.media as any).episodesCount
          }
          if (typeof (item.media as any).episodeCount === "number" && (item.media as any).episodeCount > 0) {
            return (item.media as any).episodeCount
          }
          return null
        }
        if (type === "tv") {
          const st = String((item.media as any)?.status).toUpperCase()
          const isOngoing = st === "RELEASING" || st === "RETURNING_SERIES" || !(item.media as any)?.episodeCount || (item.media as any)?.episodeCount <= 0
          if (isOngoing) {
            return null
          }
          if (typeof (item.media as any).episodeCount === "number" && (item.media as any).episodeCount > 0) {
            return (item.media as any).episodeCount
          }
          return null
        }
        if (type === "book") {
          if (typeof (item.media as any).chapterCount === "number" && (item.media as any).chapterCount > 0) {
            return (item.media as any).chapterCount
          }
          if (typeof (item.media as any).chapters === "number" && (item.media as any).chapters > 0) {
            return (item.media as any).chapters
          }
          return null
        }
        if (type === "other") {
          const incKey = (item.media as any)?.incrementFieldKey
          if (incKey && Array.isArray((item.media as any)?.progressFields)) {
            const field = (item.media as any).progressFields.find((f: any) => f.key === incKey)
            if (field && typeof field.max === "number" && field.max > 0) {
              return field.max
            }
          }
          return null
        }
        return null
      })()

      const currentProgress = type === "manga" ? (item.entry.chaptersProgress ?? 0) : (item.entry.progress ?? 0)

      if (maxCount !== null && currentProgress >= maxCount) {
        toast.error("Already at maximum progress")
        return
      }

      // Optimistic state update in categoryData
      setCategoryData((prev) => {
        const cat = prev[type]
        const updatedItems = cat.items
          .map((it) => {
            if (it.entry.id === entryId) {
              if (type === "manga") {
                const rawNext = (it.entry.chaptersProgress ?? 0) + count
                const nextProg = maxCount && maxCount > 0 ? Math.min(rawNext, maxCount) : rawNext
                const isCompleted = maxCount && maxCount > 0 && nextProg >= maxCount
                if (isCompleted) return null
                return {
                  ...it,
                  entry: {
                    ...it.entry,
                    chaptersProgress: nextProg,
                    updatedAt: nowIso,
                  },
                }
              }

              if (type === "movie") {
                return null
              }

              const rawNext = (it.entry.progress ?? 0) + count
              const nextProg = maxCount && maxCount > 0 ? Math.min(rawNext, maxCount) : rawNext
              const isCompleted = maxCount && maxCount > 0 && nextProg >= maxCount
              if (isCompleted) return null
              return {
                ...it,
                entry: {
                  ...it.entry,
                  progress: nextProg,
                  updatedAt: nowIso,
                },
              }
            }
            return it
          })
          .filter(Boolean) as ListEntryData[]

        return {
          ...prev,
          [type]: { ...cat, items: updatedItems },
        }
      })

      try {
        const numMediaId = Number(mediaId)

        if (type === "anime") {
          const { error } = await elysia.borealis.lists.anime({ animeId: numMediaId }).increment.post({ count })
          if (error) throw new Error("Failed to increment anime progress")
          const nextProg = (item.entry.progress ?? 0) + count
          const isCompleted = maxCount && maxCount > 0 && nextProg >= maxCount
          toast.success(isCompleted ? "Completed anime!" : `Episode ${nextProg} marked as watched`)
        } else if (type === "tv") {
          const { error } = await elysia.borealis.lists.tv({ tvId: numMediaId }).increment.post({ count })
          if (error) throw new Error("Failed to increment TV progress")
          const nextProg = (item.entry.progress ?? 0) + count
          const isCompleted = maxCount && maxCount > 0 && nextProg >= maxCount
          toast.success(isCompleted ? "Completed TV show!" : `Episode ${nextProg} marked as watched`)
        } else if (type === "manga") {
          const { error } = await elysia.borealis.lists.manga({ mangaId: numMediaId }).increment.post({
            count,
            type: "chapter",
          })
          if (error) throw new Error("Failed to increment manga progress")
          const nextProg = (item.entry.chaptersProgress ?? 0) + count
          const isCompleted = maxCount && maxCount > 0 && nextProg >= maxCount
          toast.success(isCompleted ? "Completed manga!" : `Chapter ${nextProg} marked as read`)
        } else if (type === "movie") {
          const { error } = await elysia.borealis.lists.movies({ movieId: numMediaId }).increment.post({ count: 1 })
          if (error) throw new Error("Failed to mark movie as completed")
          toast.success("Movie marked as watched!")
        } else if (type === "game") {
          const { error } = await elysia.borealis.lists.games({ gameId: numMediaId }).increment.post({ count })
          if (error) throw new Error("Failed to increment playtime")
          toast.success(`Logged +${count} hrs`)
        } else if (type === "book") {
          const { error } = await elysia.borealis.lists.books({ bookId: numMediaId }).increment.post({ count, type: "chapter" })
          if (error) throw new Error("Failed to increment book progress")
          const nextProg = (item.entry.progress ?? 0) + count
          const isCompleted = maxCount && maxCount > 0 && nextProg >= maxCount
          toast.success(isCompleted ? "Completed book!" : `Chapter ${nextProg} marked as read`)
        } else if (type === "other") {
          const { error } = await elysia.borealis.lists.other({ otherId: numMediaId }).increment.post({ count })
          if (error) throw new Error("Failed to increment progress")
          const nextProg = (item.entry.progress ?? 0) + count
          toast.success(`Progress updated (+${count})`)
        }
      } catch (err) {
        console.error("[WatchingDashboard] Failed to increment progress:", err)
        toast.error("Failed to update progress")
        fetchCategory(type)
      }
    },
    [userId]
  )

  const handleEntryUpdated = useCallback((entryId: number, updated: any) => {
    setCategoryData((prev) => {
      const next = { ...prev }
      let changed = false
      for (const type of DEFAULT_CATEGORY_ORDER) {
        const cat = next[type]
        if (!cat.isLoaded) continue
        const idx = cat.items.findIndex((it) => it.entry.id === entryId)
        if (idx !== -1) {
          changed = true
          const newStatus = updated?.status?.toUpperCase()
          const isStillActive = newStatus === "IN_PROGRESS" || newStatus === "WATCHING" || newStatus === "CURRENT" || newStatus === "TRACKING" || newStatus === "READING" || newStatus === "PLAYING" || newStatus === "LISTENING"
          if (updated?.status && !isStillActive) {
            next[type] = {
              ...cat,
              items: cat.items.filter((it) => it.entry.id !== entryId),
            }
          } else {
            next[type] = {
              ...cat,
              items: cat.items.map((it) =>
                it.entry.id === entryId
                  ? {
                      ...it,
                      entry: { ...it.entry, ...updated },
                      media: updated.media ? { ...it.media, ...updated.media } : it.media,
                    }
                  : it
              ),
            }
          }
        }
      }
      return changed ? next : prev
    })
  }, [])

  const handleStatusChange = useCallback(
    async (item: ListEntryData, newStatus: ListStatus, mediaType: WatchingMediaListType) => {
      const entryId = item.entry.id
      const numMediaId = Number(item.media?.id || (item.entry as any)?.animeId || (item.entry as any)?.mangaId || (item.entry as any)?.tvId || (item.entry as any)?.movieId || (item.entry as any)?.gameId || (item.entry as any)?.bookId)

      const m: any = item.media ?? {}
      const epMax = newStatus === "COMPLETED" && typeof m.episodeCount === "number" && m.episodeCount > 0 ? m.episodeCount : undefined
      const chMax = newStatus === "COMPLETED" && typeof m.chapterCount === "number" && m.chapterCount > 0 ? m.chapterCount : newStatus === "COMPLETED" && typeof m.pageCount === "number" && m.pageCount > 0 ? m.pageCount : undefined
      const volMax = newStatus === "COMPLETED" && typeof m.volumeCount === "number" && m.volumeCount > 0 ? m.volumeCount : undefined

      // Optimistically update local dashboard state
      handleEntryUpdated(entryId, {
        status: newStatus,
        ...(epMax !== undefined ? { progress: epMax } : {}),
        ...(chMax !== undefined
          ? {
              chaptersProgress: chMax,
              progressChapters: chMax,
              progress: chMax,
            }
          : {}),
        ...(volMax !== undefined ? { volumesProgress: volMax, progressVolumes: volMax } : {}),
      } as any)

      try {
        let res: { error?: any }
        switch (mediaType) {
          case "anime":
            res = await elysia.borealis.lists.anime({ animeId: numMediaId }).post({
              status: newStatus,
              ...(epMax !== undefined ? { progress: epMax } : {}),
            })
            break
          case "manga":
            res = await elysia.borealis.lists.manga({ mangaId: numMediaId }).post({
              status: newStatus,
              ...(chMax !== undefined ? { chaptersProgress: chMax } : {}),
              ...(volMax !== undefined ? { volumesProgress: volMax } : {}),
            })
            break
          case "movie":
            res = await elysia.borealis.lists.movies({ movieId: numMediaId }).post({ status: newStatus })
            break
          case "tv":
            res = await elysia.borealis.lists.tv({ tvId: numMediaId }).post({
              status: newStatus,
              ...(epMax !== undefined ? { progress: epMax } : {}),
            })
            break
          case "game":
            res = await elysia.borealis.lists.games({ gameId: numMediaId }).post({ status: newStatus })
            break
          case "book":
            res = await elysia.borealis.lists.books({ bookId: numMediaId }).post({
              status: newStatus,
              ...(chMax !== undefined ? { progressChapters: chMax } : {}),
              ...(volMax !== undefined ? { progressVolumes: volMax } : {}),
            })
            break
          case "other":
            res = await elysia.borealis.lists.other({ otherId: numMediaId }).post({ status: newStatus })
            break
        }

        if (res?.error) {
          throw new Error(res.error.value?.message || "Failed to update status")
        }
        toast.success(`Status changed to ${getMediaListStatusText(newStatus, mediaType)}`)
      } catch (err) {
        console.error("[WatchingDashboard] Failed to update status:", err)
        toast.error("Failed to update status")
        fetchCategory(mediaType)
      }
    },
    [handleEntryUpdated, fetchCategory]
  )

  const handleScoreChange = useCallback(
    async (item: ListEntryData, newScore: number | null, mediaType: WatchingMediaListType) => {
      if (!userId || !mediaType) return

      const entryId = item.entry.id
      const mediaId = Number(
        item.media?.id ||
          (item.entry as any)?.animeId ||
          (item.entry as any)?.mangaId ||
          (item.entry as any)?.tvId ||
          (item.entry as any)?.movieId ||
          (item.entry as any)?.gameId ||
          (item.entry as any)?.bookId ||
          (item.entry as any)?.otherId
      )

      handleEntryUpdated(entryId, { score: newScore ?? 0 })

      try {
        const numMediaId = Number(mediaId)
        let res: { error?: any }

        switch (mediaType) {
          case "anime":
            res = await elysia.borealis.lists.anime({ animeId: numMediaId }).post({ score: newScore ?? 0 })
            break
          case "manga":
            res = await elysia.borealis.lists.manga({ mangaId: numMediaId }).post({ score: newScore ?? 0 })
            break
          case "movie":
            res = await elysia.borealis.lists.movies({ movieId: numMediaId }).post({ score: newScore ?? 0 })
            break
          case "tv":
            res = await elysia.borealis.lists.tv({ tvId: numMediaId }).post({ score: newScore ?? 0 })
            break
          case "game":
            res = await elysia.borealis.lists.games({ gameId: numMediaId }).post({ score: newScore ?? 0 })
            break
          case "book":
            res = await elysia.borealis.lists.books({ bookId: numMediaId }).post({ score: newScore ?? 0 })
            break
          case "other":
            res = await elysia.borealis.lists.other({ otherId: numMediaId }).post({ score: newScore ?? 0 })
            break
        }

        if (res?.error) {
          throw new Error(res.error.value?.message || "Failed to update score")
        }
        toast.success(newScore ? `Rated ${newScore}/10` : "Rating cleared")
      } catch (err) {
        console.error("[WatchingDashboard] Failed to update score:", err)
        toast.error("Failed to update score")
        fetchCategory(mediaType)
      }
    },
    [handleEntryUpdated, fetchCategory, userId]
  )

  const handleIncrementVolume = useCallback(
    async (item: ListEntryData, count: number, mediaType: WatchingMediaListType) => {
      if (!userId || !mediaType) return
      const entryId = item.entry.id
      const mediaId = Number(item.media?.id || (item.entry as any)?.mangaId || (item.entry as any)?.bookId)
      const nowIso = new Date().toISOString()
      const currentVol = Number(item.entry.volumesProgress ?? 0)
      const nextVol = currentVol + count

      setCategoryData((prev) => {
        const cat = prev[mediaType]
        const updatedItems = cat.items.map((it) => {
          if (it.entry.id === entryId) {
            return {
              ...it,
              entry: {
                ...it.entry,
                volumesProgress: nextVol,
                updatedAt: nowIso,
              },
            }
          }
          return it
        })
        return {
          ...prev,
          [mediaType]: { ...cat, items: updatedItems },
        }
      })

      try {
        const numMediaId = Number(mediaId)
        if (mediaType === "manga") {
          const { error } = await elysia.borealis.lists.manga({ mangaId: numMediaId }).increment.post({ count, type: "volume" })
          if (error) throw new Error("Failed to increment volume")
          toast.success(`Volume ${nextVol} marked as read`)
        } else if (mediaType === "book") {
          const { error } = await elysia.borealis.lists.books({ bookId: numMediaId }).increment.post({ count, type: "volume" })
          if (error) throw new Error("Failed to increment volume")
          toast.success(`Volume ${nextVol} marked as read`)
        }
      } catch (err) {
        console.error("[WatchingDashboard] Failed to increment volume:", err)
        toast.error("Failed to increment volume")
        fetchCategory(mediaType)
      }
    },
    [fetchCategory, userId]
  )

  const handleSaveEntry = useCallback(
    async (item: ListEntryData, payload: BorealisCardSavePayload, mediaType: WatchingMediaListType) => {
      const mediaId = Number(
        item.media?.id ||
          (item.entry as any)?.animeId ||
          (item.entry as any)?.mangaId ||
          (item.entry as any)?.movieId ||
          (item.entry as any)?.tvId ||
          (item.entry as any)?.gameId ||
          (item.entry as any)?.bookId ||
          (item.entry as any)?.musicId ||
          (item.entry as any)?.otherId
      )
      await saveListEntry(mediaType, mediaId, payload)
      invalidateWatchingCache(userId)
      handleEntryUpdated(item.entry.id, payload)
      toast.success("List entry updated")
    },
    [handleEntryUpdated, userId]
  )

  // ---------------------------------------------------------------------------
  // Unauthenticated State
  // ---------------------------------------------------------------------------
  if (authStatus === "unauthenticated" || (!session && authStatus !== "loading")) {
    return (
      <div className="flex min-h-[60vh] w-full flex-col items-center justify-center p-4">
        <Card variant="default" size="l" borderRadius="xl" className="max-w-md items-center p-8 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary">
            <IconEye className="size-7" />
          </div>
          <h2 className="mt-4 font-heading text-xl font-semibold tracking-tight text-(--foreground) md:text-2xl">Login to Manage Watched Media</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Sign in to track what you&apos;re watching, reading, or playing, update your episode progress, and organize your media lists.</p>
          <Button
            type="button"
            variant="primary"
            size="m"
            borderRadius="xl"
            startIcon={<IconLogin className="size-4" />}
            onClick={() => signIn()}
            className="mt-6 px-5 text-sm font-medium"
          >
            Sign In
          </Button>
        </Card>
      </div>
    )
  }

  // ---------------------------------------------------------------------------
  // Initial Loading State (before categories are loaded)
  // ---------------------------------------------------------------------------
  const isNoneLoaded = Object.values(categoryData).every((d) => !d.isLoaded)
  const isAnyLoading = Object.values(categoryData).some((d) => d.isLoading)
  if (isNoneLoaded && isAnyLoading) {
    return (
      <div className="flex min-h-[50vh] w-full flex-col items-center justify-center gap-3">
        <Spinner className="size-6 text-primary" />
        <span className="text-xs font-medium text-muted-foreground">Loading watching media…</span>
      </div>
    )
  }

  // ---------------------------------------------------------------------------
  // Total items calculation & Empty State
  // ---------------------------------------------------------------------------
  const totalActiveItems = Object.values(categoryData).reduce((sum, d) => sum + d.items.length, 0)
  const allCategoriesChecked = Object.values(categoryData).every((d) => d.isLoaded)

  if (allCategoriesChecked && totalActiveItems === 0) {
    return (
      <div className="flex min-h-[60vh] w-full flex-col items-center justify-center p-4">
        <Card variant="outline" size="l" borderRadius="xl" className="max-w-md items-center border-dashed p-8 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl border border-(--border) bg-(--surface) text-muted-foreground">
            <IconPlayerPlay className="size-7" />
          </div>
          <h2 className="mt-4 font-heading text-xl font-semibold tracking-tight text-(--foreground) md:text-2xl">Start Watching Media</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">You aren&apos;t tracking any active media right now. Browse our library and add titles to your watching, reading, or playing lists.</p>
          <Link
            href="/borealis/browse"
            className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
          >
            <IconCompass className="size-4" />
            <span>Browse Media</span>
          </Link>
        </Card>
      </div>
    )
  }

  // ---------------------------------------------------------------------------
  // Active In-Progress Dashboard
  // ---------------------------------------------------------------------------
  return (
    <div ref={containerRef} className="flex w-full flex-col gap-5 pb-12">
      {/* Top-Right Fixed Floating Edit / Reorder Toggle */}
      <div className="fixed top-4 end-5 z-40 flex items-center gap-2">
        {isEditMode && (
          <Button
            type="button"
            variant="outline"
            size="s"
            effect="frost"
            borderRadius="xl"
            startIcon={<IconRotateClockwise className="size-3.5" />}
            onClick={handleResetOrder}
            className="h-9 rounded-full border-(--border) bg-(--surface)/90 px-3 text-xs font-medium shadow-md backdrop-blur-md"
            aria-label="Reset section order to default"
          >
            Reset
          </Button>
        )}
        <Button
          type="button"
          variant={isEditMode ? "primary" : "outline"}
          size="s"
          effect={isEditMode ? undefined : "frost"}
          borderRadius="xl"
          onClick={handleToggleEditMode}
          className={cn(
            "size-9 rounded-full p-0 shadow-md transition-all",
            !isEditMode && "border-(--border) bg-(--surface)/90 text-muted-foreground backdrop-blur-md hover:text-(--foreground)"
          )}
          aria-label={isEditMode ? "Done reordering sections" : "Edit section order"}
          title={isEditMode ? "Save order" : "Reorder sections"}
        >
          {isEditMode ? <IconCheck className="size-4" /> : <IconPencil className="size-4" />}
        </Button>
      </div>

      {/* Ordered Category Sections */}
      <div className="flex flex-col gap-5">
        {activeOrder.map((type, idx) => (
          <WatchingCategorySection
            key={type}
            type={type}
            data={categoryData[type]}
            meta={CATEGORY_META[type]}
            cols={cols}
            isCollapsed={Boolean(collapsedSections[type])}
            onToggleCollapse={handleToggleCollapse}
            isEditMode={isEditMode}
            isDragging={draggedKey === type}
            dragProps={isEditMode ? getDragProps(type) : undefined}
            mediaTitlePreference={mediaTitlePreference}
            onOpenEditModal={handleOpenEditModal}
            onIncrementProgress={handleIncrementProgress}
            onStatusChange={handleStatusChange}
            onScoreChange={handleScoreChange}
            onIncrementVolume={handleIncrementVolume}
            onSaveEntry={handleSaveEntry}
            prioritySection={idx === 0}
          />
        ))}
      </div>

      {/* Entry Edit Modal */}
      {editingItem && (
        <MediaListModal
          isOpen={Boolean(editingItem)}
          onOpenChange={(open) => {
            if (!open) setEditingItem(null)
          }}
          media={toNormalizedMedia(editingItem.item.media, editingItem.mediaType)}
          initialEntry={toMediaListEntry(editingItem.item.entry)}
          onEntryUpdated={(updated) => {
            handleEntryUpdated(editingItem.item.entry.id, updated)
          }}
        />
      )}
    </div>
  )
}
