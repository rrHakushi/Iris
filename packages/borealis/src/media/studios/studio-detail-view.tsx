"use client"

import React, { useState, useMemo, useEffect, useRef, useCallback } from "react"
import Link from "next/link"
import Image from "next/image"
import {
  IconBuildingSkyscraper,
  IconWorld,
  IconShare,
  IconCheck,
  IconStar,
  IconPhotoOff,
  IconCalendar,
  IconMovie,
  IconSearch,
  IconX,
  IconLoader2,
  IconChevronDown,
  IconSortAscending,
  IconSortDescending,
  IconLayersLinked,
} from "@NamelessLiberty/hephaestus/icons"
import { DialogTrigger, Popover, Dialog } from "react-aria-components"
import { Badge } from "@NamelessLiberty/hephaestus"
import { Button, buttonVariants } from "@NamelessLiberty/hephaestus"
import { Input } from "@NamelessLiberty/hephaestus"
import { Separator } from "@NamelessLiberty/hephaestus"
import { cn } from "@NamelessLiberty/hephaestus"
import { toast } from "@NamelessLiberty/hephaestus"
import type { StudioDetails, StudioCreationItem } from "@NamelessLiberty/elysia"
import { elysia } from "@/lib/elysia"
import { FavoriteButton } from "../favorite-button"
import { getMediaDetailHref } from "@NamelessLiberty/borealis/lib/media-routes"
import { useUser } from "@NamelessLiberty/eleuthia/context/user-context"
import { getMediaPreferences } from "@NamelessLiberty/shared"
import { addBrowseVisitToStore } from "@NamelessLiberty/borealis/lib/browse-history"
import { useTranslations } from "next-intl"

interface StudioDetailViewProps {
  studio: StudioDetails
}

type SortByOption = "releaseDate" | "popularity" | "score" | "favorites" | "title"
type SortOrderOption = "asc" | "desc"
type MediaTypeFilter = "ALL" | "ANIME" | "MOVIE" | "TV" | "GAME" | "BOOK"

const SORT_OPTIONS: Array<{ value: SortByOption; label: string }> = [
  { value: "releaseDate", label: "Release Date" },
  { value: "popularity", label: "Popularity" },
  { value: "score", label: "Top Rated" },
  { value: "favorites", label: "Favorites" },
  { value: "title", label: "Title" },
]

const MEDIA_TYPE_FILTERS: Array<{ value: MediaTypeFilter; label: string }> = [
  { value: "ALL", label: "All Works" },
  { value: "ANIME", label: "Anime" },
  { value: "MOVIE", label: "Movies" },
  { value: "TV", label: "TV Shows" },
  { value: "GAME", label: "Games" },
  { value: "BOOK", label: "Books" },
]

export function StudioDetailView({ studio }: StudioDetailViewProps): React.JSX.Element {
  const t = useTranslations("borealis.mediaDetail")
  const { user } = useUser()
  const mediaTitlePreference = getMediaPreferences(user?.customization).title || "primary"

  // Track page visit in Browse recently visited
  useEffect(() => {
    if (!studio?.id) return
    addBrowseVisitToStore("studios", {
      id: studio.id,
      title: studio.name,
      titlePrimary: studio.name,
      format: studio.isAnimationStudio ? "Anime Studio" : "Studio",
    })
  }, [studio.id, studio.name, studio.isAnimationStudio])

  // Data & Pagination state
  const [creations, setCreations] = useState<StudioCreationItem[]>(studio.creations || [])
  const [nextCursor, setNextCursor] = useState<number | null>(studio.pagination?.nextCursor ?? null)
  const [hasMore, setHasMore] = useState<boolean>(Boolean(studio.pagination?.hasMore))
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const isFetchingRef = useRef(false)

  // Filters & Sorting state
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedMediaType, setSelectedMediaType] = useState<MediaTypeFilter>("ALL")
  const [sortBy, setSortBy] = useState<SortByOption>("releaseDate")
  const [sortOrder, setSortOrder] = useState<SortOrderOption>("desc")
  const [copied, setCopied] = useState(false)

  // Background backdrop banner from top creation with banner/cover
  const backdropImage = useMemo(() => {
    const topItem = creations.find((c) => c.bannerImage || c.coverImage)
    return topItem?.bannerImage || topItem?.coverImage || null
  }, [creations])

  // Year Range calculation
  const yearRange = useMemo(() => {
    const years = creations.map((c) => c.releaseYear).filter((y): y is number => typeof y === "number" && y > 1900)
    if (years.length === 0) return null
    const minYear = Math.min(...years)
    const maxYear = Math.max(...years)
    return minYear === maxYear ? String(minYear) : `${minYear} - ${maxYear}`
  }, [creations])

  // Share action
  const handleShare = useCallback(() => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      toast.success("Studio link copied to clipboard")
      setTimeout(() => setCopied(false), 2000)
    }
  }, [])

  // Infinite Scroll fetch function
  const loadMoreCreations = useCallback(async () => {
    setHasMore(false)
  }, [])

  // Reset creations when changing sort/filter options
  useEffect(() => {
    let isCancelled = false

    const reloadFiltered = async () => {
      try {
        const { data, error } = await elysia.borealis.studios({ id: studio.id }).get()

        if (!isCancelled && !error && data && data.success && data.studio?.creations) {
          setCreations(data.studio.creations)
          setHasMore(false)
        }
      } catch (err) {
        console.error("[StudioDetailView] Reload error:", err)
      }
    }

    reloadFiltered()
    return () => {
      isCancelled = true
    }
  }, [studio.id])

  // Sentinel IntersectionObserver for infinite scroll
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !isLoadingMore) {
          loadMoreCreations()
        }
      },
      { rootMargin: "600px 0px" }
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [loadMoreCreations, hasMore, isLoadingMore])

  // Filtered & Search-matched Creations
  const filteredCreations = useMemo(() => {
    let list = creations
    if (selectedMediaType !== "ALL") {
      list = list.filter((c) => c.mediaType.toUpperCase() === selectedMediaType)
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      list = list.filter((c) => {
        const p = c.titlePrimary?.toLowerCase() || ""
        const s = c.titleSecondary?.toLowerCase() || ""
        const n = c.titleNative?.toLowerCase() || ""
        return p.includes(q) || s.includes(q) || n.includes(q)
      })
    }
    return list
  }, [creations, selectedMediaType, searchQuery])

  // Group creations by year (descending or ascending based on sort order)
  const creationsGroupedByYear = useMemo(() => {
    const groups = new Map<string, StudioCreationItem[]>()

    for (const item of filteredCreations) {
      const yearKey = item.releaseYear ? String(item.releaseYear) : "TBA / Unknown"
      if (!groups.has(yearKey)) {
        groups.set(yearKey, [])
      }
      groups.get(yearKey)!.push(item)
    }

    // Sort group keys
    const sortedEntries = Array.from(groups.entries()).sort(([yearA], [yearB]) => {
      if (yearA === "TBA / Unknown") return 1
      if (yearB === "TBA / Unknown") return -1
      const numA = parseInt(yearA, 10)
      const numB = parseInt(yearB, 10)
      return sortOrder === "asc" ? numA - numB : numB - numA
    })

    return sortedEntries
  }, [filteredCreations, sortOrder])

  const currentSortLabel = SORT_OPTIONS.find((s) => s.value === sortBy)?.label || "Release Date"

  return (
    <div className="gap-8 pb-16 flex w-full flex-col">
      {/* 1. STUDIO HERO HEADER */}
      <div className="rounded-3xl backdrop-blur-xl relative overflow-hidden border border-border/60 bg-surface/90 shadow-sm">
        {/* Backdrop visual banner */}
        {backdropImage && (
          <div className="inset-0 blur-xl absolute z-0 overflow-hidden opacity-20 filter">
            <Image src={backdropImage} alt={studio.name} fill className="object-cover" priority />
            <div className="inset-0 from-card via-card/80 absolute bg-gradient-to-t to-transparent" />
          </div>
        )}

        <div className="gap-6 p-6 sm:p-8 lg:p-10 relative z-10 flex flex-col">
          <div className="gap-4 md:flex-row md:items-center md:justify-between flex flex-col">
            {/* Studio Icon & Info */}
            <div className="gap-4 sm:gap-5 flex items-start">
              <div className="size-16 rounded-2xl shadow-inner sm:size-20 flex shrink-0 items-center justify-center border border-border/80 bg-accent/80 text-primary-vibrant">
                <IconBuildingSkyscraper className="size-8 sm:size-10 stroke-[1.5]" />
              </div>

              <div className="gap-1.5 flex flex-col">
                <div className="gap-2 flex flex-wrap items-center">
                  <h1 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl text-foreground">{studio.name}</h1>
                  <Badge variant="secondary" className="border-primary/20 px-3 py-0.5 font-semibold tracking-wider rounded-full bg-primary-vibrant/10 text-[11px] text-primary-vibrant uppercase">
                    {studio.isAnimationStudio ? "Animation Studio" : "Production Studio"}
                  </Badge>
                </div>

                <div className="gap-3 text-xs sm:text-sm flex flex-wrap items-center text-grey-vibrant">
                  <span className="gap-1.5 flex items-center">
                    <IconMovie className="size-4 text-primary-vibrant opacity-70" />
                    <strong className="font-semibold text-foreground">{studio.creationsCount}</strong> Creations
                  </span>

                  {yearRange && (
                    <>
                      <span className="text-border">•</span>
                      <span className="gap-1.5 flex items-center">
                        <IconCalendar className="size-4 text-primary-vibrant opacity-70" />
                        <span>{yearRange}</span>
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Actions: Favorite, Website, Share */}
            <div className="gap-2.5 pt-2 md:pt-0 flex flex-wrap items-center">
              <FavoriteButton targetId={studio.id} type="STUDIO" showLabel variant="outline" size="s" className="h-9 rounded-2xl px-4 text-xs font-semibold" />

              {studio.siteUrl && (
                <a
                  href={studio.siteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-9 gap-1.5 rounded-2xl px-4 text-xs font-semibold border-border/70 text-foreground hover:bg-accent")}
                >
                  <IconWorld className="size-4 opacity-70" />
                  <span>{t("website")}</span>
                </a>
              )}

              <Button variant="outline" size="s" onPress={handleShare} className="h-9 gap-1.5 rounded-2xl px-4 text-xs font-semibold border-border/70 text-foreground hover:bg-accent">
                {copied ? <IconCheck className="size-4 text-emerald-500" /> : <IconShare className="size-4 opacity-70" />}
                <span>{copied ? "Copied" : "Share"}</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. FILTER & SORTING CONTROLS TOOLBAR */}
      <div className="gap-3 rounded-2xl p-3 backdrop-blur-xl lg:flex-row lg:items-center lg:justify-between flex flex-col border border-border/60 bg-surface/80 shadow-sm">
        {/* Left: Media Type Pills */}
        <div className="no-scrollbar gap-1.5 flex items-center overflow-x-auto">
          {MEDIA_TYPE_FILTERS.map((f) => {
            const isSelected = selectedMediaType === f.value
            return (
              <Button
                key={f.value}
                variant={isSelected ? "primary" : "ghost"}
                size="s"
                onPress={() => setSelectedMediaType(f.value)}
                className={cn(
                  "h-7 px-3 text-xs font-semibold tracking-wider shrink-0 rounded-full uppercase transition-all select-none",
                  isSelected ? "text-primary-vibrant-foreground shadow-primary/30 bg-primary-vibrant shadow-sm hover:bg-primary-vibrant/90" : "text-grey-vibrant hover:bg-accent/60 hover:text-foreground"
                )}
              >
                {f.label}
              </Button>
            )
          })}
        </div>

        {/* Right: Search + Sort Dropdown + Direction Toggle */}
        <div className="gap-2 pt-1 lg:pt-0 flex flex-wrap items-center">
          {/* Live Search input */}
          <div className="max-w-xs sm:w-56 relative w-full">
            <IconSearch className="start-3 size-3.5 pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 text-grey-vibrant" />
            <Input
              type="text"
              placeholder={t("searchCreations")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 rounded-2xl ps-8 pe-7 text-xs w-full border border-border/50 bg-background/50 placeholder:text-grey-vibrant focus-visible:bg-background"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="xs"
                onPress={() => setSearchQuery("")}
                aria-label={t("clearCreationsSearch")}
                className="end-1.5 size-5 absolute top-1/2 z-10 -translate-y-1/2 rounded-full text-grey-vibrant hover:text-foreground"
              >
                <IconX className="size-3" />
              </Button>
            )}
          </div>

          <Separator orientation="vertical" className="h-5 sm:block hidden bg-border/40" />

          {/* Sort Menu */}
          <DialogTrigger>
            <Button variant="outline" size="s" className="h-8 gap-1.5 rounded-2xl px-3 text-xs font-medium border border-border/60 bg-surface/60 text-foreground select-none hover:bg-accent hover:text-foreground">
              <span>{currentSortLabel}</span>
              <IconChevronDown className="size-3.5 shrink-0 opacity-60" />
            </Button>

            <Popover
              placement="bottom end"
              offset={6}
              className="w-44 rounded-2xl p-1 shadow-2xl backdrop-blur-2xl data-entering:animate-in data-entering:fade-in-0 data-entering:zoom-in-95 data-exiting:animate-out data-exiting:fade-out-0 data-exiting:zoom-out-95 z-50 overflow-hidden border border-border/70 bg-surface/95 text-surface-foreground outline-hidden duration-100"
            >
              <Dialog className="gap-0.5 flex flex-col outline-hidden">
                {SORT_OPTIONS.map((opt) => {
                  const isSelected = opt.value === sortBy
                  return (
                    <Button
                      key={opt.value}
                      variant="ghost"
                      size="s"
                      onPress={() => setSortBy(opt.value)}
                      className={cn(
                        "rounded-xl px-2.5 py-1.5 text-xs flex h-auto w-full items-center justify-between text-start select-none",
                        isSelected ? "font-semibold bg-primary-vibrant/10 text-primary-vibrant hover:bg-primary-vibrant/15" : "text-foreground hover:bg-accent/60"
                      )}
                    >
                      <span>{opt.label}</span>
                      {isSelected && <span className="size-1.5 rounded-full bg-primary-vibrant" />}
                    </Button>
                  )
                })}
              </Dialog>
            </Popover>
          </DialogTrigger>

          {/* Sort Direction Toggle */}
          <Button
            variant="outline"
            size="icon-sm"
            onPress={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
            aria-label={sortOrder === "asc" ? "Sort Ascending" : "Sort Descending"}
            className="size-8 rounded-2xl border border-border/60 bg-surface/60 text-grey-vibrant hover:bg-accent hover:text-foreground"
          >
            {sortOrder === "asc" ? <IconSortAscending className="size-4" /> : <IconSortDescending className="size-4" />}
          </Button>
        </div>
      </div>

      {/* 3. YEAR-BY-YEAR GROUPED CREATIONS TIMELINE */}
      {creationsGroupedByYear.length > 0 ? (
        <div className="gap-10 flex flex-col">
          {creationsGroupedByYear.map(([year, items]) => (
            <div key={year} className="gap-4 flex flex-col">
              {/* Year Section Header */}
              <div className="gap-3 flex items-center">
                <div className="gap-2 flex items-center">
                  <span className="size-2 shadow-primary/50 rounded-full bg-primary-vibrant shadow-sm" />
                  <h2 className="text-lg font-bold tracking-tight sm:text-xl text-foreground">{year}</h2>
                </div>
                <Badge variant="secondary" className="px-2.5 py-0.5 font-semibold rounded-full border-none bg-accent font-mono text-[11px] text-grey-vibrant">
                  {items.length} {items.length === 1 ? "release" : "releases"}
                </Badge>
                <div className="h-px flex-1 bg-border/40" />
              </div>

              {/* Creations Media Grid: fixed 140px cards auto-filling the row */}
              <div className="gap-2.5 sm:gap-3 grid grid-cols-[repeat(auto-fill,140px)]">
                {items.map((item) => (
                  <StudioCreationCard key={`${item.mediaType}-${item.mediaId}`} item={item} mediaTitlePreference={mediaTitlePreference} />
                ))}
              </div>
            </div>
          ))}

          {/* Bottom Loading Sentinel & Indicator */}
          <div ref={sentinelRef} className="min-h-12 py-6 flex w-full items-center justify-center">
            {isLoadingMore ? (
              <div className="gap-2 text-xs font-semibold tracking-wider flex items-center text-grey-vibrant uppercase">
                <IconLoader2 className="size-4 animate-spin text-primary-vibrant" />
                <span>{t("loadingMoreCreations")}</span>
              </div>
            ) : hasMore ? (
              <Button variant="outline" size="s" onPress={loadMoreCreations} className="h-8 px-4 text-xs font-semibold rounded-full border-border/60 text-grey-vibrant hover:text-foreground">
                Load More
              </Button>
            ) : creations.length > 0 ? (
              <p className="text-xs font-medium text-grey-vibrant/60">You've reached the end of all {creations.length} productions</p>
            ) : null}
          </div>
        </div>
      ) : (
        /* Empty State */
        <div className="rounded-3xl p-8 backdrop-blur-sm flex min-h-[300px] flex-col items-center justify-center border border-dashed border-border/60 text-center">
          <div className="size-14 rounded-2xl flex items-center justify-center bg-accent/50 text-grey-vibrant">
            <IconLayersLinked className="size-7 stroke-[1.5]" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-foreground">{t("noCreationsFound")}</h3>
          <p className="mt-1 max-w-sm text-xs text-grey-vibrant">{searchQuery ? `No creations matched "${searchQuery}". Try clearing search or switching filter.` : "No creations recorded for this studio under the selected filter."}</p>
          {(searchQuery || selectedMediaType !== "ALL") && (
            <Button
              variant="outline"
              size="s"
              onPress={() => {
                setSearchQuery("")
                setSelectedMediaType("ALL")
              }}
              className="mt-4 text-xs font-semibold rounded-full"
            >
              Reset Filters
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * Individual Creation Card for Studio timeline
 */
interface StudioCreationCardProps {
  item: StudioCreationItem
  mediaTitlePreference?: "primary" | "secondary" | "native"
}

function StudioCreationCard({ item, mediaTitlePreference = "primary" }: StudioCreationCardProps): React.JSX.Element {
  const t = useTranslations("borealis.mediaDetail")
  const [imgError, setImgError] = useState(false)

  const title = (() => {
    if (mediaTitlePreference === "native" && item.titleNative) {
      return item.titleNative
    }
    if (mediaTitlePreference === "secondary" && item.titleSecondary) {
      return item.titleSecondary
    }
    return item.titlePrimary || item.titleSecondary || "Untitled"
  })()

  const href = getMediaDetailHref(item.mediaType, item.mediaId, {
    format: item.format,
  })

  const scoreFormatted = item.averageScore !== null && item.averageScore !== undefined ? (item.averageScore > 10 ? item.averageScore / 10 : item.averageScore).toFixed(1) : null

  return (
    <Link
      href={href}
      className="group rounded-2xl hover:-translate-y-1 hover:border-primary/40 hover:shadow-primary/5 relative flex flex-col overflow-hidden border border-border/50 bg-surface/60 transition-all duration-200 select-none hover:shadow-lg"
    >
      {/* Cover Image Container */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-accent/40">
        {item.coverImage && !imgError ? (
          <Image
            src={item.coverImage}
            alt={title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, (max-width: 1280px) 16vw, 12vw"
            onError={() => setImgError(true)}
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="gap-1.5 flex size-full flex-col items-center justify-center text-grey-vibrant/60">
            <IconPhotoOff className="size-6" />
            <span className="font-medium text-[10px]">{t("noImage")}</span>
          </div>
        )}

        {/* Gradient Overlay */}
        <div className="inset-0 from-black/80 via-black/20 pointer-events-none absolute bg-gradient-to-t to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />

        {/* Top Badges: Format & Score */}
        <div className="inset-x-1.5 top-1.5 gap-1 absolute flex items-center justify-between">
          {item.format ? (
            <Badge variant="secondary" className="h-5 bg-black/60 px-1.5 font-semibold text-white/90 backdrop-blur-md rounded-md border-none text-[10px]">
              {item.format.replace(/_/g, " ")}
            </Badge>
          ) : (
            <span />
          )}

          {scoreFormatted ? (
            <Badge variant="secondary" className="h-5 gap-1 bg-black/60 px-1.5 font-bold text-amber-300 backdrop-blur-md flex items-center rounded-md border-none text-[10px]">
              <IconStar className="size-3 fill-amber-300 text-amber-300" />
              <span>{scoreFormatted}</span>
            </Badge>
          ) : null}
        </div>

        {/* Main studio indicator pill if isMain is true */}
        {item.isMain && (
          <div className="start-1.5 bottom-1.5 absolute opacity-90 transition-opacity">
            <span className="px-1.5 py-0.5 font-bold tracking-wider text-primary-vibrant-foreground backdrop-blur-md rounded-md bg-primary-vibrant/90 text-[9px] uppercase">{t("main")}</span>
          </div>
        )}
      </div>

      {/* Card Info Details */}
      <div className="gap-1 p-2 sm:p-2.5 flex flex-1 flex-col justify-between">
        <h3 title={title} className="text-xs font-semibold sm:text-sm line-clamp-2 text-foreground transition-colors group-hover:text-primary-vibrant">
          {title}
        </h3>

        {item.genres && item.genres.length > 0 ? <p className="line-clamp-1 text-[11px] text-grey-vibrant">{item.genres.slice(0, 2).join(", ")}</p> : null}
      </div>
    </Link>
  )
}
