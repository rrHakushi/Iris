"use client"

import React, { useState, useEffect, useMemo } from "react"
import {
  IconFilter,
  IconX,
  IconRotate,
  IconCheck,
  IconChevronDown,
  IconBookmark,
  IconListDetails,
  IconLink,
  IconBook,
  IconRotateClockwise,
  IconStar,
  IconFlag,
  IconCalendar,
  IconLock,
  IconFileText,
  IconDeviceTv,
  IconActivity,
  IconTag,
  IconBuilding,
  IconCalendarEvent,
  IconSun,
  IconWorld,
  IconListNumbers,
  IconFlame,
  IconSearch,
  IconHash,
  IconUsers,
  IconCertificate,
} from "@NamelessLiberty/hephaestus/icons"
import { Badge, Button, Input, Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger, cn } from "@NamelessLiberty/hephaestus"
import { useTranslations } from "next-intl"

export interface UserListFilterState {
  // Library filters
  statuses: string[]
  progressMin: number | null
  progressMax: number | null
  secondaryProgressMin: number | null
  secondaryProgressMax: number | null
  rewatchMin: number | null
  rewatchMax: number | null
  ratingMin: number | null
  ratingMax: number | null
  priorities: string[]
  startedAfter: string | null
  startedBefore: string | null
  completedAfter: string | null
  completedBefore: string | null
  privacy: "all" | "public" | "private"
  notes: "all" | "withNotes" | "withoutNotes"
  connections: string[]
  excludeConnections?: string[]

  // Series filters
  formats: string[]
  mediaStatuses: string[]
  genres: string[]
  companies: string[]
  seriesProgressMin: number | null
  seriesProgressMax: number | null
  seriesSecondaryProgressMin: number | null
  seriesSecondaryProgressMax: number | null
  seriesScoreMin?: number | null
  seriesScoreMax?: number | null
  adult: "all" | "sfw" | "nsfw"
  years: number[]
  seasons: string[]
  countries: string[]
  staff?: string[]
}

export const DEFAULT_USER_LIST_FILTER_STATE: UserListFilterState = {
  statuses: [],
  progressMin: null,
  progressMax: null,
  secondaryProgressMin: null,
  secondaryProgressMax: null,
  rewatchMin: null,
  rewatchMax: null,
  ratingMin: null,
  ratingMax: null,
  priorities: [],
  startedAfter: null,
  startedBefore: null,
  completedAfter: null,
  completedBefore: null,
  privacy: "all",
  notes: "all",
  connections: [],
  excludeConnections: [],

  formats: [],
  mediaStatuses: [],
  genres: [],
  companies: [],
  seriesProgressMin: null,
  seriesProgressMax: null,
  seriesSecondaryProgressMin: null,
  seriesSecondaryProgressMax: null,
  seriesScoreMin: null,
  seriesScoreMax: null,
  adult: "all",
  years: [],
  seasons: [],
  countries: [],
  staff: [],
}

export interface UserListFilterFacets {
  statuses?: Array<{ value: string; count: number }>
  formats?: Array<{ value: string; count: number }>
  mediaStatuses?: Array<{ value: string; count: number }>
  genres?: Array<{ value: string; count: number }>
  years?: Array<{ value: number; count: number }>
  priorities?: Array<{ value: string; count: number }>
  connections?: Array<{ value: string; count: number }>
  companies?: Array<{ value: string; count: number }>
  seasons?: Array<{ value: string; count: number }>
  countries?: Array<{ value: string; count: number }>
  privacyCounts?: { public: number; private: number }
  notesCounts?: {
    withNotes?: number
    withoutNotes?: number
    hasNotes?: number
    noNotes?: number
  }
  adultCounts?: { sfw: number; nsfw: number }
}

export interface UserListFilterSheetProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  filters: UserListFilterState
  onFiltersChange: (filters: UserListFilterState) => void
  facets: UserListFilterFacets
  mediaType: string
  trigger?: React.ReactNode
}

export function countActiveFilters(filters: UserListFilterState): number {
  let count = 0
  if (filters.statuses.length > 0) count += filters.statuses.length
  if (filters.progressMin !== null || filters.progressMax !== null) count++
  if (filters.secondaryProgressMin !== null || filters.secondaryProgressMax !== null) count++
  if (filters.rewatchMin !== null || filters.rewatchMax !== null) count++
  if (filters.ratingMin !== null || filters.ratingMax !== null) count++
  if (filters.priorities.length > 0) count += filters.priorities.length
  if (filters.startedAfter || filters.startedBefore) count++
  if (filters.completedAfter || filters.completedBefore) count++
  if (filters.privacy !== "all") count++
  if (filters.notes !== "all") count++
  if (filters.connections.length > 0) count += filters.connections.length
  if (filters.excludeConnections && filters.excludeConnections.length > 0) {
    count += filters.excludeConnections.length
  }

  if (filters.formats.length > 0) count += filters.formats.length
  if (filters.mediaStatuses.length > 0) count += filters.mediaStatuses.length
  if (filters.genres.length > 0) count += filters.genres.length
  if (filters.companies.length > 0) count += filters.companies.length
  if (filters.seriesProgressMin !== null || filters.seriesProgressMax !== null) count++
  if (filters.seriesSecondaryProgressMin !== null || filters.seriesSecondaryProgressMax !== null) count++
  if (filters.seriesScoreMin !== null && filters.seriesScoreMin !== undefined) count++
  if (filters.seriesScoreMax !== null && filters.seriesScoreMax !== undefined) count++
  if (filters.staff && filters.staff.length > 0) count += filters.staff.length
  if (filters.adult !== "all") count++
  if (filters.years.length > 0) count += filters.years.length
  if (filters.seasons.length > 0) count += filters.seasons.length
  if (filters.countries.length > 0) count += filters.countries.length

  return count
}

interface FilterAccordionRowProps {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  activeCount?: number
  isOpen: boolean
  onToggle: () => void
  children: React.ReactNode
}

function FilterAccordionRow({ id: _id, label, icon: Icon, activeCount = 0, isOpen, onToggle, children }: FilterAccordionRowProps): React.JSX.Element {
  return (
    <div className="border-b border-(--border) transition-colors last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        className={cn(
          "px-5 py-2.5 flex w-full cursor-pointer items-center justify-between text-start transition-colors select-none",
          isOpen ? "bg-(--accent)/60 text-(--foreground)" : "text-(--color-grey-vibrant) hover:bg-(--accent)/40 hover:text-(--foreground)"
        )}
      >
        <div className="min-w-0 gap-3 flex items-center">
          <Icon className="size-4 shrink-0 text-(--color-grey-vibrant)" />
          <span className="text-xs font-semibold tracking-wide truncate text-(--foreground)">{label}</span>
        </div>

        <div className="gap-2 flex shrink-0 items-center">
          {activeCount > 0 && (
            <Badge variant="primary" size="xs" className="font-mono">
              {activeCount}
            </Badge>
          )}
          <IconChevronDown className={cn("size-3.5 text-(--color-grey-vibrant) transition-transform duration-200", isOpen && "rotate-180 text-(--foreground)")} />
        </div>
      </button>

      {isOpen && <div className="animate-in px-5 pt-3 pb-4 fade-in-50 border-t border-(--border) bg-(--background)/60 duration-150">{children}</div>}
    </div>
  )
}

export function UserListFilterSheet({ isOpen, onOpenChange, filters, onFiltersChange, facets, mediaType, trigger }: UserListFilterSheetProps): React.JSX.Element {
  const t = useTranslations("borealis.listFilter")
  // Local draft filters with 300ms debounce to parent
  const [localFilters, setLocalFilters] = useState<UserListFilterState>(filters)

  // Track which dropdown accordion rows are expanded
  const [openDropdowns, setOpenDropdowns] = useState<Record<string, boolean>>({})

  // Search states for genres & companies
  const [genreSearch, setGenreSearch] = useState("")
  const [companySearch, setCompanySearch] = useState("")
  const [staffInput, setStaffInput] = useState("")

  useEffect(() => {
    setLocalFilters(filters)
  }, [filters])

  // 300ms debounce propagate to parent (only when localFilters diverges from filters)
  useEffect(() => {
    if (localFilters === filters) return
    const timer = setTimeout(() => {
      onFiltersChange(localFilters)
    }, 300)
    return () => clearTimeout(timer)
  }, [localFilters, filters, onFiltersChange])

  const activeCount = useMemo(() => countActiveFilters(localFilters), [localFilters])

  const toggleDropdown = (id: string) => {
    setOpenDropdowns((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const handleReset = () => {
    setLocalFilters(DEFAULT_USER_LIST_FILTER_STATE)
    onFiltersChange(DEFAULT_USER_LIST_FILTER_STATE)
  }

  const toggleArrayFilter = (key: keyof Pick<UserListFilterState, "statuses" | "priorities" | "connections" | "formats" | "mediaStatuses" | "genres" | "companies" | "seasons" | "countries">, val: string) => {
    setLocalFilters((prev) => {
      const current = prev[key] as string[]
      const exists = current.includes(val)
      const next = exists ? current.filter((x) => x !== val) : [...current, val]
      return { ...prev, [key]: next }
    })
  }

  const toggleYearFilter = (yr: number) => {
    setLocalFilters((prev) => {
      const exists = prev.years.includes(yr)
      const next = exists ? prev.years.filter((y) => y !== yr) : [...prev.years, yr]
      return { ...prev, years: next }
    })
  }

  // Media unit labels
  const progressLabel = mediaType === "manga" || mediaType === "book" ? "Chapters" : mediaType === "game" ? "Hours" : mediaType === "music" ? "Plays" : "Episodes"

  const secondaryLabel = mediaType === "manga" || mediaType === "book" ? "Volumes" : mediaType === "tv" ? "Seasons" : null

  const rewatchLabel = mediaType === "manga" || mediaType === "book" ? "Rereads" : mediaType === "game" ? "Replays" : mediaType === "music" ? "Relistens" : "Rewatches"

  const companyLabel =
    mediaType === "anime" ? "Studios" : mediaType === "tv" ? "Networks / Studios" : mediaType === "game" ? "Developers / Publishers" : mediaType === "music" ? "Record Labels" : mediaType === "movie" ? "Studios" : "Publisher"

  const yearLabel =
    mediaType === "anime" || mediaType === "tv" ? "Aired / Year" : mediaType === "manga" || mediaType === "book" ? "Published / Year" : mediaType === "game" || mediaType === "movie" || mediaType === "music" ? "Released / Year" : "Year"

  const seriesProgressLabel =
    mediaType === "manga" || mediaType === "book"
      ? "Chapters & Volumes"
      : mediaType === "tv"
        ? "Episodes & Seasons"
        : mediaType === "anime"
          ? "Episodes"
          : mediaType === "game"
            ? "Hours / Length"
            : mediaType === "music"
              ? "Tracks / Length"
              : mediaType === "movie"
                ? "Duration"
                : "Total Length"

  const seriesPrimaryUnit = mediaType === "manga" || mediaType === "book" ? "Chapters" : mediaType === "game" ? "Hours" : mediaType === "music" ? "Tracks" : mediaType === "movie" ? "Minutes" : "Episodes"

  const seriesSecondaryUnit = mediaType === "manga" || mediaType === "book" ? "Volumes" : mediaType === "tv" ? "Seasons" : null

  // Filtered genres based on search
  const filteredGenres = useMemo(() => {
    if (!facets.genres) return []
    if (!genreSearch.trim()) return facets.genres
    const q = genreSearch.toLowerCase()
    return facets.genres.filter((g) => g.value.toLowerCase().includes(q))
  }, [facets.genres, genreSearch])

  // Filtered companies based on search
  const filteredCompanies = useMemo(() => {
    if (!facets.companies) return []
    if (!companySearch.trim()) return facets.companies
    const q = companySearch.toLowerCase()
    return facets.companies.filter((c) => c.value.toLowerCase().includes(q))
  }, [facets.companies, companySearch])

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      {trigger && <SheetTrigger>{trigger}</SheetTrigger>}
      <SheetContent side="right" size="l" showCloseButton={false} className="p-0 sm:max-w-md flex w-full flex-col">
        {/* Top Header */}
        <div className="px-5 py-4 flex items-center justify-between border-b border-(--border)">
          <div className="gap-2 flex items-center">
            <IconFilter className="size-4.5 text-(--color-primary-vibrant)" />
            <SheetTitle className="text-base font-bold font-heading text-(--foreground)">{t("title")}</SheetTitle>
            <SheetDescription className="sr-only">{t("description")}</SheetDescription>
            {activeCount > 0 && (
              <Badge variant="primary" size="s" className="font-mono">
                {activeCount}
              </Badge>
            )}
          </div>

          <div className="gap-2 flex items-center">
            {activeCount > 0 && (
              <Button type="button" variant="ghost" size="s" startIcon={<IconRotate className="size-3.5" />} onClick={handleReset}>
                Reset
              </Button>
            )}
            <Button type="button" variant="outline" size="s" iconOnly onClick={() => onOpenChange(false)} aria-label={t("close")}>
              <IconX className="size-4" />
            </Button>
          </div>
        </div>

        {/* Scrollable Filters Accordion List */}
        <div className="flex-1 [scrollbar-width:thin] divide-y-0 overflow-y-auto">
          {/* ================================================================ */}
          {/* SECTION 1: LIBRARY                                               */}
          {/* ================================================================ */}
          <div className="px-5 pt-4 pb-1.5 border-b border-(--border) bg-(--background)/50">
            <span className="font-bold tracking-wider font-mono text-[11px] text-(--color-grey-vibrant) uppercase">{t("library")}</span>
          </div>

          {/* 1. Status Dropdown */}
          <FilterAccordionRow id="status" label="Status" icon={IconBookmark} activeCount={localFilters.statuses.length} open={Boolean(openDropdowns.status)} onToggle={() => toggleDropdown("status")}>
            <div className="gap-1.5 flex flex-wrap">
              {(
                facets.statuses || [
                  { value: "IN_PROGRESS", count: 0 },
                  { value: "COMPLETED", count: 0 },
                  { value: "ON_HOLD", count: 0 },
                  { value: "DROPPED", count: 0 },
                  { value: "PLANNED", count: 0 },
                  { value: "MAYBE", count: 0 },
                ]
              ).map((st) => {
                const isSelected = localFilters.statuses.includes(st.value)
                return (
                  <button
                    key={st.value}
                    type="button"
                    onClick={() => toggleArrayFilter("statuses", st.value)}
                    className={cn(
                      "gap-1.5 rounded-xl px-3 py-1 text-xs font-semibold flex cursor-pointer items-center border transition-all select-none",
                      isSelected ? "text-white shadow-xs border-(--color-primary-vibrant) bg-(--color-primary-vibrant)" : "hover:border-zinc-700 hover:bg-zinc-800/60 border-frost bg-frost/50 text-(--foreground)"
                    )}
                  >
                    <span>{st.value.charAt(0) + st.value.slice(1).toLowerCase().replace(/_/g, " ")}</span>
                    {st.count > 0 && <span className={cn("py-0.2 px-1.5 rounded-full font-mono text-[10px]", isSelected ? "bg-black/25 text-white" : "bg-zinc-800/80 text-(--color-grey-vibrant)")}>{st.count}</span>}
                  </button>
                )
              })}
            </div>
          </FilterAccordionRow>

          {/* 2. Connections Dropdown */}
          <FilterAccordionRow
            id="connections"
            label="Connections"
            icon={IconLink}
            activeCount={(localFilters.connections?.length || 0) + (localFilters.excludeConnections?.length || 0)}
            open={Boolean(openDropdowns.connections)}
            onToggle={() => toggleDropdown("connections")}
          >
            <div className="gap-1.5 flex flex-wrap">
              {(() => {
                const defaultProviders = ["AniList", "MyAnimeList", "SIMKL", "Bangumi", "Hikka", "MangaUpdates", "TMDB", "TVDB", "IGDB", "OpenLibrary", "MusicBrainz"]
                const facetMap = new Map<string, { value: string; count: number }>()
                for (const p of defaultProviders) {
                  facetMap.set(p.toLowerCase(), { value: p, count: 0 })
                }
                for (const c of facets.connections ?? []) {
                  const existing = facetMap.get(c.value.toLowerCase())
                  facetMap.set(c.value.toLowerCase(), {
                    value: existing?.value ?? c.value,
                    count: c.count,
                  })
                }
                return Array.from(facetMap.values())
              })().map((conn) => {
                const isIncluded = localFilters.connections.includes(conn.value)
                const isExcluded = (localFilters.excludeConnections ?? []).includes(conn.value)
                const handleCycle = () => {
                  setLocalFilters((prev) => {
                    const inc = prev.connections ?? []
                    const exc = prev.excludeConnections ?? []
                    if (!isIncluded && !isExcluded) {
                      return { ...prev, connections: [...inc, conn.value] }
                    }
                    if (isIncluded) {
                      return {
                        ...prev,
                        connections: inc.filter((v) => v !== conn.value),
                        excludeConnections: [...exc, conn.value],
                      }
                    }
                    return {
                      ...prev,
                      excludeConnections: exc.filter((v) => v !== conn.value),
                    }
                  })
                }
                return (
                  <button
                    key={conn.value}
                    type="button"
                    onClick={handleCycle}
                    title={isIncluded ? `Has ${conn.value} (click to switch to Doesn't have)` : isExcluded ? `Doesn't have ${conn.value} (click to clear)` : `Click to filter by Has ${conn.value}`}
                    className={cn(
                      "gap-1.5 rounded-xl px-3 py-1 text-xs font-semibold flex cursor-pointer items-center border transition-all select-none",
                      isIncluded
                        ? "text-white shadow-xs border-(--color-primary-vibrant) bg-(--color-primary-vibrant)"
                        : isExcluded
                          ? "border-destructive/60 shadow-xs bg-negative-vibrant/15 text-negative-vibrant"
                          : "border-border/60 bg-accent/40 text-(--color-grey-vibrant) hover:border-border hover:text-(--foreground)"
                    )}
                  >
                    {isIncluded && <IconCheck className="size-3 shrink-0" />}
                    {isExcluded && <IconX className="size-3 shrink-0" />}
                    <span>{conn.value}</span>
                    {conn.count > 0 && (
                      <span
                        className={cn(
                          "py-0.2 px-1.5 rounded-full font-mono text-[10px]",
                          isIncluded ? "bg-black/25 text-primary-vibrant-foreground" : isExcluded ? "bg-negative-vibrant/20 text-negative-vibrant" : "bg-accent text-(--color-grey-vibrant)"
                        )}
                      >
                        {conn.count}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </FilterAccordionRow>

          {/* 3. Progress Dropdown */}
          <FilterAccordionRow
            id="progress"
            label="Progress"
            icon={IconBook}
            activeCount={localFilters.progressMin !== null || localFilters.progressMax !== null || localFilters.secondaryProgressMin !== null || localFilters.secondaryProgressMax !== null ? 1 : 0}
            open={Boolean(openDropdowns.progress)}
            onToggle={() => toggleDropdown("progress")}
          >
            <div className="space-y-3">
              <div className="space-y-1.5">
                <span className="font-medium tracking-wider text-[11px] text-(--color-grey-vibrant) uppercase">{progressLabel}</span>
                <div className="gap-2 flex items-center">
                  <Input
                    type="number"
                    min={0}
                    placeholder={t("min")}
                    value={localFilters.progressMin ?? ""}
                    onChange={(e) =>
                      setLocalFilters((prev) => ({
                        ...prev,
                        progressMin: e.target.value === "" ? null : Number(e.target.value),
                      }))
                    }
                    className="h-8 rounded-xl text-xs border-(--border) bg-(--background)"
                  />
                  <span className="text-xs font-mono text-(--color-grey-vibrant)">—</span>
                  <Input
                    type="number"
                    min={0}
                    placeholder={t("max")}
                    value={localFilters.progressMax ?? ""}
                    onChange={(e) =>
                      setLocalFilters((prev) => ({
                        ...prev,
                        progressMax: e.target.value === "" ? null : Number(e.target.value),
                      }))
                    }
                    className="h-8 rounded-xl text-xs border-(--border) bg-(--background)"
                  />
                </div>
              </div>

              {secondaryLabel && (
                <div className="space-y-1.5">
                  <span className="font-medium tracking-wider text-[11px] text-(--color-grey-vibrant) uppercase">{secondaryLabel}</span>
                  <div className="gap-2 flex items-center">
                    <Input
                      type="number"
                      min={0}
                      placeholder={t("min")}
                      value={localFilters.secondaryProgressMin ?? ""}
                      onChange={(e) =>
                        setLocalFilters((prev) => ({
                          ...prev,
                          secondaryProgressMin: e.target.value === "" ? null : Number(e.target.value),
                        }))
                      }
                      className="h-8 rounded-xl text-xs border-(--border) bg-(--background)"
                    />
                    <span className="text-xs font-mono text-(--color-grey-vibrant)">—</span>
                    <Input
                      type="number"
                      min={0}
                      placeholder={t("max")}
                      value={localFilters.secondaryProgressMax ?? ""}
                      onChange={(e) =>
                        setLocalFilters((prev) => ({
                          ...prev,
                          secondaryProgressMax: e.target.value === "" ? null : Number(e.target.value),
                        }))
                      }
                      className="h-8 rounded-xl text-xs border-(--border) bg-(--background)"
                    />
                  </div>
                </div>
              )}
            </div>
          </FilterAccordionRow>

          {/* 4. Rereads / Rewatches Dropdown */}
          <FilterAccordionRow
            id="rewatch"
            label={rewatchLabel}
            icon={IconRotateClockwise}
            activeCount={localFilters.rewatchMin !== null || localFilters.rewatchMax !== null ? 1 : 0}
            open={Boolean(openDropdowns.rewatch)}
            onToggle={() => toggleDropdown("rewatch")}
          >
            <div className="gap-2 flex items-center">
              <Input
                type="number"
                min={0}
                placeholder={t("min")}
                value={localFilters.rewatchMin ?? ""}
                onChange={(e) =>
                  setLocalFilters((prev) => ({
                    ...prev,
                    rewatchMin: e.target.value === "" ? null : Number(e.target.value),
                  }))
                }
                className="h-8 rounded-xl text-xs border-(--border) bg-(--background)"
              />
              <span className="text-xs font-mono text-(--color-grey-vibrant)">—</span>
              <Input
                type="number"
                min={0}
                placeholder={t("max")}
                value={localFilters.rewatchMax ?? ""}
                onChange={(e) =>
                  setLocalFilters((prev) => ({
                    ...prev,
                    rewatchMax: e.target.value === "" ? null : Number(e.target.value),
                  }))
                }
                className="h-8 rounded-xl text-xs border-(--border) bg-(--background)"
              />
            </div>
          </FilterAccordionRow>

          {/* 5. My Rating Dropdown */}
          <FilterAccordionRow
            id="rating"
            label="My Rating"
            icon={IconStar}
            activeCount={localFilters.ratingMin !== null || localFilters.ratingMax !== null ? 1 : 0}
            open={Boolean(openDropdowns.rating)}
            onToggle={() => toggleDropdown("rating")}
          >
            <div className="gap-2 flex items-center">
              <Input
                type="number"
                min={0}
                max={10}
                step={0.5}
                placeholder={t("min")}
                value={localFilters.ratingMin ?? ""}
                onChange={(e) =>
                  setLocalFilters((prev) => ({
                    ...prev,
                    ratingMin: e.target.value === "" ? null : Number(e.target.value),
                  }))
                }
                className="h-8 rounded-xl text-xs border-(--border) bg-(--background)"
              />
              <span className="text-xs font-mono text-(--color-grey-vibrant)">—</span>
              <Input
                type="number"
                min={0}
                max={10}
                step={0.5}
                placeholder={t("max")}
                value={localFilters.ratingMax ?? ""}
                onChange={(e) =>
                  setLocalFilters((prev) => ({
                    ...prev,
                    ratingMax: e.target.value === "" ? null : Number(e.target.value),
                  }))
                }
                className="h-8 rounded-xl text-xs border-(--border) bg-(--background)"
              />
            </div>
          </FilterAccordionRow>

          {/* 6. Priority Dropdown */}
          <FilterAccordionRow id="priority" label="Priority" icon={IconFlag} activeCount={localFilters.priorities.length} open={Boolean(openDropdowns.priority)} onToggle={() => toggleDropdown("priority")}>
            <div className="gap-1.5 grid grid-cols-4">
              {[
                {
                  key: "LOW",
                  label: "Low",
                  color: "border-(--color-priority-low-vibrant)/60 text-(--color-priority-low-vibrant) bg-(--color-priority-low-vibrant)/20",
                },
                {
                  key: "MEDIUM",
                  label: "Med",
                  color: "border-(--color-priority-medium-vibrant)/60 text-(--color-priority-medium-vibrant) bg-(--color-priority-medium-vibrant)/20",
                },
                {
                  key: "HIGH",
                  label: "High",
                  color: "border-(--color-priority-high-vibrant)/60 text-(--color-priority-high-vibrant) bg-(--color-priority-high-vibrant)/20",
                },
                {
                  key: "ULTRA",
                  label: "Ultra",
                  color: "border-(--color-priority-ultra-vibrant)/60 text-(--color-priority-ultra-vibrant) bg-(--color-priority-ultra-vibrant)/20",
                },
              ].map((p) => {
                const isSelected = localFilters.priorities.includes(p.key)
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => toggleArrayFilter("priorities", p.key)}
                    className={cn(
                      "rounded-xl py-1.5 text-xs font-bold flex cursor-pointer items-center justify-center border transition-all select-none",
                      isSelected ? cn("shadow-xs", p.color) : "border-(--border) bg-(--surface) text-(--color-grey-vibrant) hover:text-(--foreground)"
                    )}
                  >
                    {p.label}
                  </button>
                )
              })}
            </div>
          </FilterAccordionRow>

          {/* 7. Privacy Dropdown */}
          <FilterAccordionRow id="privacy" label="Privacy" icon={IconLock} activeCount={localFilters.privacy !== "all" ? 1 : 0} open={Boolean(openDropdowns.privacy)} onToggle={() => toggleDropdown("privacy")}>
            <div className="gap-2 grid grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  setLocalFilters((prev) => ({
                    ...prev,
                    privacy: prev.privacy === "public" ? "all" : "public",
                  }))
                }
                className={cn(
                  "rounded-xl py-2 text-xs font-semibold cursor-pointer border transition-all select-none",
                  localFilters.privacy === "public" ? "text-white shadow-xs border-(--color-primary-vibrant) bg-(--color-primary-vibrant)" : "border-(--border) bg-(--surface) text-(--color-grey-vibrant) hover:text-(--foreground)"
                )}
              >
                Public Only
              </button>
              <button
                type="button"
                onClick={() =>
                  setLocalFilters((prev) => ({
                    ...prev,
                    privacy: prev.privacy === "private" ? "all" : "private",
                  }))
                }
                className={cn(
                  "rounded-xl py-2 text-xs font-semibold cursor-pointer border transition-all select-none",
                  localFilters.privacy === "private" ? "text-white shadow-xs border-(--color-primary-vibrant) bg-(--color-primary-vibrant)" : "border-(--border) bg-(--surface) text-(--color-grey-vibrant) hover:text-(--foreground)"
                )}
              >
                Private Only
              </button>
            </div>
          </FilterAccordionRow>

          {/* 8. Notes Dropdown */}
          <FilterAccordionRow id="notes" label="Notes" icon={IconFileText} activeCount={localFilters.notes !== "all" ? 1 : 0} open={Boolean(openDropdowns.notes)} onToggle={() => toggleDropdown("notes")}>
            <div className="gap-2 grid grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  setLocalFilters((prev) => ({
                    ...prev,
                    notes: prev.notes === "withNotes" ? "all" : "withNotes",
                  }))
                }
                className={cn(
                  "rounded-xl py-2 text-xs font-semibold cursor-pointer border transition-all select-none",
                  localFilters.notes === "withNotes" ? "text-white shadow-xs border-(--color-primary-vibrant) bg-(--color-primary-vibrant)" : "border-(--border) bg-(--surface) text-(--color-grey-vibrant) hover:text-(--foreground)"
                )}
              >
                Has Notes
              </button>
              <button
                type="button"
                onClick={() =>
                  setLocalFilters((prev) => ({
                    ...prev,
                    notes: prev.notes === "withoutNotes" ? "all" : "withoutNotes",
                  }))
                }
                className={cn(
                  "rounded-xl py-2 text-xs font-semibold cursor-pointer border transition-all select-none",
                  localFilters.notes === "withoutNotes" ? "text-white shadow-xs border-(--color-primary-vibrant) bg-(--color-primary-vibrant)" : "border-(--border) bg-(--surface) text-(--color-grey-vibrant) hover:text-(--foreground)"
                )}
              >
                No Notes
              </button>
            </div>
          </FilterAccordionRow>

          {/* 9. Dates Dropdown */}
          <FilterAccordionRow
            id="dates"
            label="Dates"
            icon={IconCalendar}
            activeCount={(localFilters.startedAfter || localFilters.startedBefore ? 1 : 0) + (localFilters.completedAfter || localFilters.completedBefore ? 1 : 0)}
            open={Boolean(openDropdowns.dates)}
            onToggle={() => toggleDropdown("dates")}
          >
            <div className="space-y-3">
              <div className="space-y-1.5">
                <span className="font-medium tracking-wider text-[11px] text-(--color-grey-vibrant) uppercase">{t("started")}</span>
                <div className="gap-2 flex items-center">
                  <Input
                    type="date"
                    value={localFilters.startedAfter ?? ""}
                    onChange={(e) =>
                      setLocalFilters((prev) => ({
                        ...prev,
                        startedAfter: e.target.value || null,
                      }))
                    }
                    className="h-8 rounded-xl text-xs border-(--border) bg-(--background) text-(--foreground)"
                  />
                  <span className="text-xs font-mono text-(--color-grey-vibrant)">—</span>
                  <Input
                    type="date"
                    value={localFilters.startedBefore ?? ""}
                    onChange={(e) =>
                      setLocalFilters((prev) => ({
                        ...prev,
                        startedBefore: e.target.value || null,
                      }))
                    }
                    className="h-8 rounded-xl text-xs border-(--border) bg-(--background) text-(--foreground)"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-medium tracking-wider text-[11px] text-(--color-grey-vibrant) uppercase">{t("completed")}</span>
                <div className="gap-2 flex items-center">
                  <Input
                    type="date"
                    value={localFilters.completedAfter ?? ""}
                    onChange={(e) =>
                      setLocalFilters((prev) => ({
                        ...prev,
                        completedAfter: e.target.value || null,
                      }))
                    }
                    className="h-8 rounded-xl text-xs border-(--border) bg-(--background) text-(--foreground)"
                  />
                  <span className="text-xs font-mono text-(--color-grey-vibrant)">—</span>
                  <Input
                    type="date"
                    value={localFilters.completedBefore ?? ""}
                    onChange={(e) =>
                      setLocalFilters((prev) => ({
                        ...prev,
                        completedBefore: e.target.value || null,
                      }))
                    }
                    className="h-8 rounded-xl text-xs border-(--border) bg-(--background) text-(--foreground)"
                  />
                </div>
              </div>
            </div>
          </FilterAccordionRow>

          {/* ================================================================ */}
          {/* SECTION 2: SERIES                                                */}
          {/* ================================================================ */}
          <div className="px-5 pt-5 pb-1.5 border-t border-b border-(--border) bg-(--background)/50">
            <span className="font-bold tracking-wider font-mono text-[11px] text-(--color-grey-vibrant) uppercase">{t("series")}</span>
          </div>

          {/* 1. Format Dropdown */}
          {facets.formats && facets.formats.length > 0 && (
            <FilterAccordionRow id="format" label="Format" icon={IconDeviceTv} activeCount={localFilters.formats.length} open={Boolean(openDropdowns.format)} onToggle={() => toggleDropdown("format")}>
              <div className="gap-1.5 flex flex-wrap">
                {facets.formats.map((fmt) => {
                  const isSelected = localFilters.formats.includes(fmt.value)
                  return (
                    <button
                      key={fmt.value}
                      type="button"
                      onClick={() => toggleArrayFilter("formats", fmt.value)}
                      className={cn(
                        "gap-1.5 rounded-xl px-2.5 py-1 text-xs font-semibold tracking-wider flex cursor-pointer items-center border uppercase transition-all select-none",
                        isSelected ? "text-white shadow-xs border-(--color-primary-vibrant) bg-(--color-primary-vibrant)" : "hover:border-zinc-700 hover:bg-zinc-800/60 border-frost bg-frost/50 text-(--foreground)"
                      )}
                    >
                      <span>{fmt.value.replace(/_/g, " ")}</span>
                      {fmt.count > 0 && <span className={cn("py-0.2 px-1.5 rounded-full font-mono text-[10px]", isSelected ? "bg-black/25 text-white" : "bg-zinc-800/80 text-(--color-grey-vibrant)")}>{fmt.count}</span>}
                    </button>
                  )
                })}
              </div>
            </FilterAccordionRow>
          )}

          {/* 2. Status (Release Status) Dropdown */}
          {facets.mediaStatuses && facets.mediaStatuses.length > 0 && (
            <FilterAccordionRow id="mediaStatus" label="Status" icon={IconActivity} activeCount={localFilters.mediaStatuses.length} open={Boolean(openDropdowns.mediaStatus)} onToggle={() => toggleDropdown("mediaStatus")}>
              <div className="gap-1.5 flex flex-wrap">
                {facets.mediaStatuses.map((ms) => {
                  const isSelected = localFilters.mediaStatuses.includes(ms.value)
                  return (
                    <button
                      key={ms.value}
                      type="button"
                      onClick={() => toggleArrayFilter("mediaStatuses", ms.value)}
                      className={cn(
                        "gap-1.5 rounded-xl px-2.5 py-1 text-xs font-semibold flex cursor-pointer items-center border transition-all select-none",
                        isSelected ? "text-white shadow-xs border-(--color-primary-vibrant) bg-(--color-primary-vibrant)" : "hover:border-zinc-700 hover:bg-zinc-800/60 border-frost bg-frost/50 text-(--foreground)"
                      )}
                    >
                      <span>{ms.value.charAt(0) + ms.value.slice(1).toLowerCase().replace(/_/g, " ")}</span>
                      {ms.count > 0 && <span className={cn("py-0.2 px-1.5 rounded-full font-mono text-[10px]", isSelected ? "bg-black/25 text-white" : "bg-zinc-800/80 text-(--color-grey-vibrant)")}>{ms.count}</span>}
                    </button>
                  )
                })}
              </div>
            </FilterAccordionRow>
          )}

          {/* 3. Genres & Tags Dropdown */}
          {facets.genres && facets.genres.length > 0 && (
            <FilterAccordionRow id="genres" label="Genres & Tags" icon={IconTag} activeCount={localFilters.genres.length} open={Boolean(openDropdowns.genres)} onToggle={() => toggleDropdown("genres")}>
              <div className="space-y-2.5">
                {facets.genres.length > 8 && (
                  <div className="relative">
                    <IconSearch className="start-3 size-3.5 pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 text-(--color-grey-vibrant)" />
                    <Input type="text" placeholder={t("searchGenres")} value={genreSearch} onChange={(e) => setGenreSearch(e.target.value)} className="h-7.5 rounded-xl ps-8 text-xs border-(--border) bg-(--background)" />
                    {genreSearch && (
                      <Button variant="ghost" size="xs" iconOnly onClick={() => setGenreSearch("")} className="end-2 size-4.5 hover:text-white absolute top-1/2 -translate-y-1/2 rounded-full text-(--color-grey-vibrant)">
                        <IconX className="size-3" />
                      </Button>
                    )}
                  </div>
                )}
                <div className="max-h-48 gap-1.5 flex [scrollbar-width:thin] flex-wrap overflow-y-auto">
                  {filteredGenres.map((g) => {
                    const isSelected = localFilters.genres.includes(g.value)
                    return (
                      <button
                        key={g.value}
                        type="button"
                        onClick={() => toggleArrayFilter("genres", g.value)}
                        className={cn(
                          "gap-1.5 rounded-xl px-2.5 py-1 text-xs font-semibold flex cursor-pointer items-center border transition-all select-none",
                          isSelected ? "text-white shadow-xs border-(--color-primary-vibrant) bg-(--color-primary-vibrant)" : "hover:border-zinc-700 hover:bg-zinc-800/60 border-frost bg-frost/50 text-(--foreground)"
                        )}
                      >
                        <span>{g.value}</span>
                        {g.count > 0 && <span className={cn("py-0.2 px-1.5 rounded-full font-mono text-[10px]", isSelected ? "bg-black/25 text-white" : "bg-zinc-800/80 text-(--color-grey-vibrant)")}>{g.count}</span>}
                      </button>
                    )
                  })}
                </div>
              </div>
            </FilterAccordionRow>
          )}

          {/* 4. Publisher / Studio Dropdown */}
          {facets.companies && facets.companies.length > 0 && (
            <FilterAccordionRow id="company" label={companyLabel} icon={IconBuilding} activeCount={localFilters.companies.length} open={Boolean(openDropdowns.company)} onToggle={() => toggleDropdown("company")}>
              <div className="space-y-2.5">
                {facets.companies.length > 8 && (
                  <div className="relative">
                    <IconSearch className="start-3 size-3.5 pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 text-(--color-grey-vibrant)" />
                    <Input
                      type="text"
                      placeholder={`Search ${companyLabel.toLowerCase()}...`}
                      value={companySearch}
                      onChange={(e) => setCompanySearch(e.target.value)}
                      className="h-7.5 rounded-xl ps-8 text-xs border-(--border) bg-(--background)"
                    />
                    {companySearch && (
                      <Button variant="ghost" size="xs" iconOnly onClick={() => setCompanySearch("")} className="end-2 size-4.5 hover:text-white absolute top-1/2 -translate-y-1/2 rounded-full text-(--color-grey-vibrant)">
                        <IconX className="size-3" />
                      </Button>
                    )}
                  </div>
                )}
                <div className="max-h-48 gap-1.5 flex [scrollbar-width:thin] flex-wrap overflow-y-auto">
                  {filteredCompanies.map((c) => {
                    const isSelected = localFilters.companies.includes(c.value)
                    return (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => toggleArrayFilter("companies", c.value)}
                        className={cn(
                          "gap-1.5 rounded-xl px-2.5 py-1 text-xs font-semibold flex cursor-pointer items-center border transition-all select-none",
                          isSelected ? "text-white shadow-xs border-(--color-primary-vibrant) bg-(--color-primary-vibrant)" : "hover:border-zinc-700 hover:bg-zinc-800/60 border-frost bg-frost/50 text-(--foreground)"
                        )}
                      >
                        <span>{c.value}</span>
                        {c.count > 0 && <span className={cn("py-0.2 px-1.5 rounded-full font-mono text-[10px]", isSelected ? "bg-black/25 text-white" : "bg-zinc-800/80 text-(--color-grey-vibrant)")}>{c.count}</span>}
                      </button>
                    )
                  })}
                </div>
              </div>
            </FilterAccordionRow>
          )}

          {/* 5. Published / Year Dropdown */}
          {facets.years && facets.years.length > 0 && (
            <FilterAccordionRow id="year" label={yearLabel} icon={IconCalendarEvent} activeCount={localFilters.years.length} open={Boolean(openDropdowns.year)} onToggle={() => toggleDropdown("year")}>
              <div className="max-h-44 gap-1.5 flex [scrollbar-width:thin] flex-wrap overflow-y-auto">
                {facets.years.map((yr) => {
                  const isSelected = localFilters.years.includes(yr.value)
                  return (
                    <button
                      key={yr.value}
                      type="button"
                      onClick={() => toggleYearFilter(yr.value)}
                      className={cn(
                        "gap-1.5 rounded-xl px-2.5 py-1 text-xs font-semibold flex cursor-pointer items-center border font-mono transition-all select-none",
                        isSelected ? "text-white shadow-xs border-(--color-primary-vibrant) bg-(--color-primary-vibrant)" : "hover:border-zinc-700 hover:bg-zinc-800/60 border-frost bg-frost/50 text-(--foreground)"
                      )}
                    >
                      <span>{yr.value}</span>
                      {yr.count > 0 && <span className={cn("py-0.2 px-1.5 rounded-full text-[10px]", isSelected ? "bg-black/25 text-white" : "bg-zinc-800/80 text-(--color-grey-vibrant)")}>{yr.count}</span>}
                    </button>
                  )
                })}
              </div>
            </FilterAccordionRow>
          )}

          {/* 6. Staff Dropdown */}
          <FilterAccordionRow id="staff" label="Staff" icon={IconUsers} activeCount={localFilters.staff?.length || 0} open={Boolean(openDropdowns.staff)} onToggle={() => toggleDropdown("staff")}>
            <div className="space-y-2">
              <Input
                type="text"
                placeholder={t("searchStaff")}
                value={staffInput}
                onChange={(e) => setStaffInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && staffInput.trim()) {
                    e.preventDefault()
                    const val = staffInput.trim()
                    if (!localFilters.staff?.includes(val)) {
                      setLocalFilters((prev) => ({
                        ...prev,
                        staff: [...(prev.staff || []), val],
                      }))
                    }
                    setStaffInput("")
                  }
                }}
                className="h-8 rounded-xl text-xs border-(--border) bg-(--background)"
              />
              {localFilters.staff && localFilters.staff.length > 0 && (
                <div className="gap-1.5 pt-1 flex flex-wrap">
                  {localFilters.staff.map((name) => (
                    <span key={name} className="gap-1 border-primary/40 px-2 py-0.5 text-xs font-medium inline-flex items-center rounded-lg border bg-primary-vibrant/20 text-primary-vibrant">
                      <span>{name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setLocalFilters((prev) => ({
                            ...prev,
                            staff: prev.staff?.filter((s) => s !== name),
                          }))
                        }
                        className="hover:text-white text-primary-vibrant"
                      >
                        <IconX className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </FilterAccordionRow>

          {/* 7. Rating (Series Average Rating) Dropdown */}
          <FilterAccordionRow
            id="seriesRating"
            label="Rating"
            icon={IconStar}
            activeCount={(localFilters.seriesScoreMin !== null && localFilters.seriesScoreMin !== undefined) || (localFilters.seriesScoreMax !== null && localFilters.seriesScoreMax !== undefined) ? 1 : 0}
            open={Boolean(openDropdowns.seriesRating)}
            onToggle={() => toggleDropdown("seriesRating")}
          >
            <div className="gap-2 flex items-center">
              <Input
                type="number"
                min={0}
                max={10}
                step={0.5}
                placeholder={t("min")}
                value={localFilters.seriesScoreMin ?? ""}
                onChange={(e) =>
                  setLocalFilters((prev) => ({
                    ...prev,
                    seriesScoreMin: e.target.value === "" ? null : Number(e.target.value),
                  }))
                }
                className="h-8 rounded-xl text-xs border-(--border) bg-(--background)"
              />
              <span className="text-xs font-mono text-(--color-grey-vibrant)">—</span>
              <Input
                type="number"
                min={0}
                max={10}
                step={0.5}
                placeholder={t("max")}
                value={localFilters.seriesScoreMax ?? ""}
                onChange={(e) =>
                  setLocalFilters((prev) => ({
                    ...prev,
                    seriesScoreMax: e.target.value === "" ? null : Number(e.target.value),
                  }))
                }
                className="h-8 rounded-xl text-xs border-(--border) bg-(--background)"
              />
            </div>
          </FilterAccordionRow>

          {/* 6. Season Dropdown (Anime / TV) */}
          {facets.seasons && facets.seasons.length > 0 && (
            <FilterAccordionRow id="season" label="Season" icon={IconSun} activeCount={localFilters.seasons.length} open={Boolean(openDropdowns.season)} onToggle={() => toggleDropdown("season")}>
              <div className="gap-1.5 grid grid-cols-4">
                {facets.seasons.map((s) => {
                  const isSelected = localFilters.seasons.includes(s.value)
                  return (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => toggleArrayFilter("seasons", s.value)}
                      className={cn(
                        "rounded-xl py-1.5 text-xs font-semibold flex cursor-pointer items-center justify-center border capitalize transition-all select-none",
                        isSelected ? "text-white shadow-xs border-(--color-primary-vibrant) bg-(--color-primary-vibrant)" : "hover:border-zinc-700 hover:bg-zinc-800/60 border-frost bg-frost/50 text-(--foreground)"
                      )}
                    >
                      <span>{s.value.toLowerCase()}</span>
                    </button>
                  )
                })}
              </div>
            </FilterAccordionRow>
          )}

          {/* 7. Country of Origin Dropdown */}
          {facets.countries && facets.countries.length > 0 && (
            <FilterAccordionRow id="country" label="Origin / Country" icon={IconWorld} activeCount={localFilters.countries.length} open={Boolean(openDropdowns.country)} onToggle={() => toggleDropdown("country")}>
              <div className="gap-1.5 flex flex-wrap">
                {facets.countries.map((c) => {
                  const isSelected = localFilters.countries.includes(c.value)
                  return (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => toggleArrayFilter("countries", c.value)}
                      className={cn(
                        "gap-1.5 rounded-xl px-2.5 py-1 text-xs font-semibold tracking-wider flex cursor-pointer items-center border uppercase transition-all select-none",
                        isSelected ? "text-white shadow-xs border-(--color-primary-vibrant) bg-(--color-primary-vibrant)" : "hover:border-zinc-700 hover:bg-zinc-800/60 border-frost bg-frost/50 text-(--foreground)"
                      )}
                    >
                      <span>{c.value}</span>
                      {c.count > 0 && <span className={cn("py-0.2 px-1.5 rounded-full font-mono text-[10px]", isSelected ? "bg-black/25 text-white" : "bg-zinc-800/80 text-(--color-grey-vibrant)")}>{c.count}</span>}
                    </button>
                  )
                })}
              </div>
            </FilterAccordionRow>
          )}

          {/* 8. Total Units / Length Dropdown */}
          <FilterAccordionRow
            id="seriesProgress"
            label={seriesProgressLabel}
            icon={IconListNumbers}
            activeCount={(localFilters.seriesProgressMin !== null || localFilters.seriesProgressMax !== null ? 1 : 0) + (localFilters.seriesSecondaryProgressMin !== null || localFilters.seriesSecondaryProgressMax !== null ? 1 : 0)}
            open={Boolean(openDropdowns.seriesProgress)}
            onToggle={() => toggleDropdown("seriesProgress")}
          >
            <div className="space-y-3">
              {/* Primary Series Unit */}
              <div className="space-y-1.5">
                {seriesSecondaryUnit && <span className="font-medium tracking-wider text-[11px] text-(--color-grey-vibrant) uppercase">{seriesPrimaryUnit}</span>}
                <div className="gap-2 flex items-center">
                  <Input
                    type="number"
                    min={0}
                    placeholder={t("min")}
                    value={localFilters.seriesProgressMin ?? ""}
                    onChange={(e) =>
                      setLocalFilters((prev) => ({
                        ...prev,
                        seriesProgressMin: e.target.value === "" ? null : Number(e.target.value),
                      }))
                    }
                    className="h-8 rounded-xl text-xs border-(--border) bg-(--background)"
                  />
                  <span className="text-xs font-mono text-(--color-grey-vibrant)">—</span>
                  <Input
                    type="number"
                    min={0}
                    placeholder={t("max")}
                    value={localFilters.seriesProgressMax ?? ""}
                    onChange={(e) =>
                      setLocalFilters((prev) => ({
                        ...prev,
                        seriesProgressMax: e.target.value === "" ? null : Number(e.target.value),
                      }))
                    }
                    className="h-8 rounded-xl text-xs border-(--border) bg-(--background)"
                  />
                </div>
              </div>

              {/* Secondary Series Unit (e.g. Volumes for Manga/Books, Seasons for TV/Anime) */}
              {seriesSecondaryUnit && (
                <div className="space-y-1.5">
                  <span className="font-medium tracking-wider text-[11px] text-(--color-grey-vibrant) uppercase">{seriesSecondaryUnit}</span>
                  <div className="gap-2 flex items-center">
                    <Input
                      type="number"
                      min={0}
                      placeholder={t("min")}
                      value={localFilters.seriesSecondaryProgressMin ?? ""}
                      onChange={(e) =>
                        setLocalFilters((prev) => ({
                          ...prev,
                          seriesSecondaryProgressMin: e.target.value === "" ? null : Number(e.target.value),
                        }))
                      }
                      className="h-8 rounded-xl text-xs border-(--border) bg-(--background)"
                    />
                    <span className="text-xs font-mono text-(--color-grey-vibrant)">—</span>
                    <Input
                      type="number"
                      min={0}
                      placeholder={t("max")}
                      value={localFilters.seriesSecondaryProgressMax ?? ""}
                      onChange={(e) =>
                        setLocalFilters((prev) => ({
                          ...prev,
                          seriesSecondaryProgressMax: e.target.value === "" ? null : Number(e.target.value),
                        }))
                      }
                      className="h-8 rounded-xl text-xs border-(--border) bg-(--background)"
                    />
                  </div>
                </div>
              )}
            </div>
          </FilterAccordionRow>

          {/* 11. Content Rating Dropdown */}
          <FilterAccordionRow id="adult" label="Content Rating" icon={IconFlame} activeCount={localFilters.adult !== "all" ? 1 : 0} open={Boolean(openDropdowns.adult)} onToggle={() => toggleDropdown("adult")}>
            <div className="gap-2 grid grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  setLocalFilters((prev) => ({
                    ...prev,
                    adult: prev.adult === "sfw" ? "all" : "sfw",
                  }))
                }
                className={cn(
                  "rounded-xl py-2 text-xs font-semibold cursor-pointer border transition-all select-none",
                  localFilters.adult === "sfw" ? "text-white shadow-xs border-(--color-primary-vibrant) bg-(--color-primary-vibrant)" : "border-(--border) bg-(--surface) text-(--color-grey-vibrant) hover:text-(--foreground)"
                )}
              >
                SFW Only
              </button>
              <button
                type="button"
                onClick={() =>
                  setLocalFilters((prev) => ({
                    ...prev,
                    adult: prev.adult === "nsfw" ? "all" : "nsfw",
                  }))
                }
                className={cn(
                  "rounded-xl py-2 text-xs font-semibold cursor-pointer border transition-all select-none",
                  localFilters.adult === "nsfw" ? "border-rose-500 bg-rose-500/20 text-rose-300 shadow-xs" : "border-(--border) bg-(--surface) text-(--color-grey-vibrant) hover:text-(--foreground)"
                )}
              >
                NSFW (18+)
              </button>
            </div>
          </FilterAccordionRow>
        </div>
      </SheetContent>
    </Sheet>
  )
}
