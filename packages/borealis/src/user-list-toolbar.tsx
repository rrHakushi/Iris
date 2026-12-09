"use client"

import React, { useMemo } from "react"
import {
  IconSearch,
  IconX,
  IconSortAscending,
  IconSortDescending,
  IconChevronDown,
  IconLoader2,
  IconCheck,
  IconRotate,
} from "@NamelessLiberty/hephaestus/icons"
import {
  Button,
  Calendar,
  type CalendarDateRange,
  Card,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownTrigger,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Separator,
  cn,
} from "@NamelessLiberty/hephaestus"
import { MultiSelectFilterPopover } from "./multi-select-filter-popover"
import {
  type UserListFilterState,
  type UserListFilterFacets,
  DEFAULT_USER_LIST_FILTER_STATE,
  countActiveFilters,
} from "./user-list-filter-sheet"

export type ListViewTab = "list" | "comments" | "stats" | "activity" | "insights"
export type SortByOption = "updatedAt" | "score" | "title" | "progress" | "addedAt" | "createdAt" | "priority"
export type SortOrderOption = "asc" | "desc"

export interface UserListToolbarProps {
  mediaType: string
  activeTab: ListViewTab
  onTabChange: (tab: ListViewTab) => void
  searchQuery: string
  onSearchChange: (q: string) => void
  isSearching?: boolean
  sortBy: SortByOption
  onSortByChange: (sort: SortByOption) => void
  sortOrder: SortOrderOption
  onSortOrderChange: (order: SortOrderOption) => void
  filters: UserListFilterState
  onFiltersChange: (filters: UserListFilterState) => void
  facets?: UserListFilterFacets
  onOpenFilterSheet?: () => void
  action?: React.ReactNode
  className?: string
}

const SORT_OPTIONS: Array<{ value: SortByOption; label: string }> = [
  { value: "updatedAt", label: "Last Updated" },
  { value: "score", label: "Score" },
  { value: "title", label: "Title" },
  { value: "progress", label: "Progress" },
  { value: "priority", label: "Priority" },
  { value: "addedAt", label: "Date Added" },
]

const PRIORITY_OPTIONS = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
  { value: "HIGHER", label: "Higher" },
  { value: "ULTRA", label: "Ultra" },
  { value: "EXTREME", label: "Extreme" },
]

const SEASON_OPTIONS = [
  { value: "WINTER", label: "Winter" },
  { value: "SPRING", label: "Spring" },
  { value: "SUMMER", label: "Summer" },
  { value: "FALL", label: "Fall" },
]

function formatFacetLabel(val: string): string {
  return val
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

const SCORE_OPTIONS = Array.from({ length: 19 }, (_, i) => 1 + i * 0.5)

function ScoreRangeDropdown({
  label,
  minValue,
  maxValue,
  onChange,
}: {
  label: string
  minValue: number | null
  maxValue: number | null
  onChange: (min: number | null, max: number | null) => void
}) {
  const selected = useMemo<number[]>(() => {
    if (minValue === null && maxValue === null) return []
    if (minValue !== null && maxValue !== null) {
      return minValue === maxValue ? [minValue] : [minValue, maxValue]
    }
    const single = minValue ?? maxValue
    return single !== null ? [single] : []
  }, [minValue, maxValue])

  const isActive = selected.length > 0
  const triggerLabel =
    selected.length === 2
      ? `${label}: ${selected[0]}–${selected[1]}`
      : selected.length === 1
        ? `${label}: ${selected[0]}`
        : label

  const handleToggle = (val: number) => {
    if (selected.length === 0) {
      onChange(val, val)
    } else if (selected.length === 1) {
      const only = selected[0]!
      if (only === val) {
        onChange(null, null)
      } else {
        onChange(Math.min(only, val), Math.max(only, val))
      }
    } else {
      const [min, max] = selected as [number, number]
      if (val === min) {
        onChange(max, max)
      } else if (val === max) {
        onChange(min, min)
      } else {
        onChange(val, val)
      }
    }
  }

  return (
    <Dropdown>
      <DropdownTrigger
        variant="outline"
        size="s"
        borderRadius="xl"
        endIcon={<IconChevronDown className="size-3.5 opacity-60" />}
        className={cn(
          "rounded-full text-xs font-medium",
          isActive
            ? "border-(--color-primary-vibrant)/40 bg-(--color-primary-vibrant)/15 text-(--color-primary-vibrant)"
            : "bg-(--background)/60 text-(--color-dim-pastel) hover:text-(--foreground)"
        )}
      >
        <span>{triggerLabel}</span>
      </DropdownTrigger>
      <DropdownContent side="bottom" align="end" effect="frost" className="max-h-64 w-24 min-w-0 overflow-y-auto">
        {SCORE_OPTIONS.map((score) => {
          const isEndpoint = selected.includes(score)
          const isInRange = selected.length === 2 && score > selected[0]! && score < selected[1]!
          return (
            <DropdownItem
              key={score}
              keepOpen
              onSelect={() => handleToggle(score)}
              className={cn(
                "justify-between text-xs",
                isEndpoint && "bg-(--color-primary-vibrant)/15 font-semibold text-(--color-primary-vibrant)",
                isInRange && "bg-(--color-primary-vibrant)/8 text-(--foreground)"
              )}
            >
              <span>{score}</span>
              {isEndpoint && <IconCheck className="size-3.5 text-(--color-primary-vibrant)" />}
            </DropdownItem>
          )
        })}
      </DropdownContent>
    </Dropdown>
  )
}

function toIsoDateString(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function parseIsoDate(value: string | null): Date | undefined {
  if (!value) return undefined
  const [y, m, d] = value.split("-").map(Number)
  if (!y || !m || !d) return undefined
  const parsed = new Date(y, m - 1, d)
  return isNaN(parsed.getTime()) ? undefined : parsed
}

function DateRangePopover({
  startedAfter,
  completedBefore,
  onChange,
}: {
  startedAfter: string | null
  completedBefore: string | null
  onChange: (startedAfter: string | null, completedBefore: string | null) => void
}) {
  const from = useMemo(() => parseIsoDate(startedAfter), [startedAfter])
  const to = useMemo(() => parseIsoDate(completedBefore), [completedBefore])
  const isActive = Boolean(from || to)

  const triggerText = isActive
    ? `Dates: ${startedAfter ?? "…"}–${completedBefore ?? "…"}`
    : "Dates"

  return (
    <Popover>
      <PopoverTrigger
        variant="outline"
        size="s"
        borderRadius="xl"
        endIcon={<IconChevronDown className="size-3.5 opacity-60" />}
        className={cn(
          "rounded-full text-xs font-medium",
          isActive
            ? "border-(--color-primary-vibrant)/40 bg-(--color-primary-vibrant)/15 text-(--color-primary-vibrant)"
            : "bg-(--background)/60 text-(--color-dim-pastel) hover:text-(--foreground)"
        )}
      >
        <span>{triggerText}</span>
      </PopoverTrigger>
      <PopoverContent side="bottom" align="end" effect="frost" className="w-auto p-3">
        <Calendar
          mode="range"
          captionLayout="dropdown"
          selected={{ from, to }}
          onSelect={(val) => {
            const range = val as CalendarDateRange | undefined
            onChange(
              range?.from ? toIsoDateString(range.from) : null,
              range?.to ? toIsoDateString(range.to) : null
            )
          }}
          className="border-0 bg-transparent p-0 shadow-none"
        />
      </PopoverContent>
    </Popover>
  )
}

function RangePopover({
  label,
  minValue,
  maxValue,
  min = 0,
  max,
  step,
  onMinChange,
  onMaxChange,
}: {
  label: string
  minValue: number | null
  maxValue: number | null
  min?: number
  max?: number
  step?: number
  onMinChange: (v: number | null) => void
  onMaxChange: (v: number | null) => void
}) {
  const isActive = minValue !== null || maxValue !== null
  const activeText = isActive ? `${label}: ${minValue ?? "0"}–${maxValue ?? "∞"}` : label

  return (
    <Popover>
      <PopoverTrigger
        variant="outline"
        size="s"
        borderRadius="xl"
        endIcon={<IconChevronDown className="size-3.5 opacity-60" />}
        className={cn(
          "rounded-full text-xs font-medium",
          isActive
            ? "border-(--color-primary-vibrant)/40 bg-(--color-primary-vibrant)/15 text-(--color-primary-vibrant)"
            : "bg-(--background)/60 text-(--color-dim-pastel) hover:text-(--foreground)"
        )}
      >
        <span>{activeText}</span>
      </PopoverTrigger>
      <PopoverContent side="bottom" align="end" effect="frost" className="w-60 p-3">
        <div className="flex items-center gap-2">
          <Input
            type="number"
            size="s"
            min={min}
            max={max}
            step={step}
            placeholder="Min"
            value={minValue ?? ""}
            onChange={(e) => onMinChange(e.target.value === "" ? null : Number(e.target.value))}
            className="text-xs"
          />
          <span className="font-mono text-xs text-(--color-dim-pastel)">—</span>
          <Input
            type="number"
            size="s"
            min={min}
            max={max}
            step={step}
            placeholder="Max"
            value={maxValue ?? ""}
            onChange={(e) => onMaxChange(e.target.value === "" ? null : Number(e.target.value))}
            className="text-xs"
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function UserListToolbar({
  mediaType,
  activeTab,
  searchQuery,
  onSearchChange,
  isSearching = false,
  sortBy,
  onSortByChange,
  sortOrder,
  onSortOrderChange,
  filters,
  onFiltersChange,
  facets,
  action,
  className,
}: UserListToolbarProps): React.JSX.Element {
  const activeFilterCount = countActiveFilters(filters)
  const currentSortLabel = SORT_OPTIONS.find((s) => s.value === sortBy)?.label || "Last Updated"

  const statusOptions = useMemo(() => {
    if (facets?.statuses?.length) {
      return facets.statuses.map((s) => ({
        value: s.value,
        label: formatFacetLabel(s.value),
        count: s.count,
      }))
    }
    return [
      { value: "IN_PROGRESS", label: "In Progress" },
      { value: "COMPLETED", label: "Completed" },
      { value: "ON_HOLD", label: "On Hold" },
      { value: "DROPPED", label: "Dropped" },
      { value: "PLANNED", label: "Planned" },
      { value: "MAYBE", label: "Maybe" },
    ]
  }, [facets?.statuses])

  const formatOptions = useMemo(
    () => (facets?.formats ?? []).map((f) => ({ value: f.value, label: formatFacetLabel(f.value), count: f.count })),
    [facets?.formats]
  )

  const mediaStatusOptions = useMemo(
    () => (facets?.mediaStatuses ?? []).map((s) => ({ value: s.value, label: formatFacetLabel(s.value), count: s.count })),
    [facets?.mediaStatuses]
  )

  const genreOptions = useMemo(
    () => (facets?.genres ?? []).map((g) => ({ value: g.value, label: g.value, count: g.count })),
    [facets?.genres]
  )

  const yearOptions = useMemo(
    () => (facets?.years ?? []).map((y) => ({ value: String(y.value), label: String(y.value), count: y.count })),
    [facets?.years]
  )

  const seasonOptions = useMemo(() => {
    if (mediaType !== "anime") return []
    return SEASON_OPTIONS.map((s) => {
      const found = facets?.seasons?.find((f) => f.value.toUpperCase() === s.value)
      return { ...s, count: found?.count }
    })
  }, [facets?.seasons, mediaType])

  const priorityOptions = useMemo(
    () =>
      PRIORITY_OPTIONS.map((p) => {
        const found = facets?.priorities?.find((f) => f.value.toUpperCase() === p.value)
        return { ...p, count: found?.count }
      }),
    [facets?.priorities]
  )

  const countryOptions = useMemo(
    () => (facets?.countries ?? []).map((c) => ({ value: c.value, label: c.value, count: c.count })),
    [facets?.countries]
  )

  const companyOptions = useMemo(
    () => (facets?.companies ?? []).map((c) => ({ value: c.value, label: c.value, count: c.count })),
    [facets?.companies]
  )

  const connectionOptions = useMemo(
    () => (facets?.connections ?? []).map((c) => ({ value: c.value, label: c.value, count: c.count })),
    [facets?.connections]
  )

  const updateFilters = (patch: Partial<UserListFilterState>) => {
    onFiltersChange({ ...filters, ...patch })
  }

  return (
    <Card borderRadius="xl" className={cn("gap-3 p-3 sm:p-4", className)}>
      {/* 1. Top Row: Search, Series Filters, Sort */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Search input */}
        <div className="w-full lg:max-w-sm lg:flex-1">
          <InputGroup borderRadius="xl" className="h-9 bg-(--background)/70">
            <InputGroupAddon align="inline-start">
              {isSearching ? (
                <IconLoader2 className="size-4 animate-spin text-(--color-primary-vibrant)" aria-hidden="true" />
              ) : (
                <IconSearch className="size-4" aria-hidden="true" />
              )}
            </InputGroupAddon>
            <InputGroupInput
              type="text"
              placeholder={`Search ${mediaType}...`}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="text-xs sm:text-sm"
            />
            {searchQuery && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search"
                >
                  <IconX className="size-3.5" aria-hidden="true" />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
        </div>

        {/* Right: Action, Series Filters, Frosted Sort Dropdown */}
        <div className="no-scrollbar flex flex-wrap items-center gap-2 overflow-x-auto">
          {action}

          {activeTab === "list" && (
            <>
              {formatOptions.length > 0 && (
                <MultiSelectFilterPopover
                  label="Format"
                  options={formatOptions}
                  selected={filters.formats}
                  onChange={(formats) => updateFilters({ formats })}
                />
              )}

              {mediaStatusOptions.length > 0 && (
                <MultiSelectFilterPopover
                  label="Status"
                  options={mediaStatusOptions}
                  selected={filters.mediaStatuses}
                  onChange={(mediaStatuses) => updateFilters({ mediaStatuses })}
                />
              )}

              {genreOptions.length > 0 && (
                <MultiSelectFilterPopover
                  label="Genres"
                  options={genreOptions}
                  selected={filters.genres}
                  onChange={(genres) => updateFilters({ genres })}
                />
              )}

              {seasonOptions.length > 0 && (
                <MultiSelectFilterPopover
                  label="Season"
                  options={seasonOptions}
                  selected={filters.seasons}
                  onChange={(seasons) => updateFilters({ seasons })}
                />
              )}

              {yearOptions.length > 0 && (
                <MultiSelectFilterPopover
                  label="Year"
                  options={yearOptions}
                  selected={filters.years.map(String)}
                  onChange={(vals) => updateFilters({ years: vals.map(Number).filter((n) => !isNaN(n)) })}
                />
              )}

              {countryOptions.length > 0 && (
                <MultiSelectFilterPopover
                  label="Country"
                  options={countryOptions}
                  selected={filters.countries}
                  onChange={(countries) => updateFilters({ countries })}
                />
              )}

              {companyOptions.length > 0 && (
                <MultiSelectFilterPopover
                  label="Companies"
                  options={companyOptions}
                  selected={filters.companies}
                  onChange={(companies) => updateFilters({ companies })}
                />
              )}

              <ScoreRangeDropdown
                label="Average Score"
                minValue={filters.seriesScoreMin ?? null}
                maxValue={filters.seriesScoreMax ?? null}
                onChange={(seriesScoreMin, seriesScoreMax) => updateFilters({ seriesScoreMin, seriesScoreMax })}
              />

              <RangePopover
                label="Series Length"
                min={0}
                minValue={filters.seriesProgressMin}
                maxValue={filters.seriesProgressMax}
                onMinChange={(seriesProgressMin) => updateFilters({ seriesProgressMin })}
                onMaxChange={(seriesProgressMax) => updateFilters({ seriesProgressMax })}
              />

              {/* Content Rating Frosted Dropdown */}
              <Dropdown>
                <DropdownTrigger
                  variant="outline"
                  size="s"
                  borderRadius="xl"
                  endIcon={<IconChevronDown className="size-3.5 opacity-60" />}
                  className={cn(
                    "rounded-full text-xs font-medium",
                    filters.adult !== "all"
                      ? "border-(--color-primary-vibrant)/40 bg-(--color-primary-vibrant)/15 text-(--color-primary-vibrant)"
                      : "bg-(--background)/60 text-(--color-dim-pastel) hover:text-(--foreground)"
                  )}
                >
                  <span>{filters.adult === "all" ? "Content" : filters.adult.toUpperCase()}</span>
                </DropdownTrigger>
                <DropdownContent side="bottom" align="start" effect="frost" className="w-40">
                  {(
                    [
                      { value: "sfw", label: "SFW Only" },
                      { value: "nsfw", label: "NSFW (18+)" },
                    ] as const
                  ).map((opt) => (
                    <DropdownItem
                      key={opt.value}
                      onSelect={() => updateFilters({ adult: filters.adult === opt.value ? "all" : opt.value })}
                      className={cn("justify-between text-xs", filters.adult === opt.value && "bg-(--color-primary-vibrant)/10 font-semibold text-(--color-primary-vibrant)")}
                    >
                      <span>{opt.label}</span>
                      {filters.adult === opt.value && <IconCheck className="size-3.5 text-(--color-primary-vibrant)" />}
                    </DropdownItem>
                  ))}
                </DropdownContent>
              </Dropdown>
            </>
          )}

          {/* Frosted Sort Dropdown + Order Button */}
          <div className="flex items-center gap-1.5">
            <Dropdown>
              <DropdownTrigger
                variant="outline"
                size="s"
                borderRadius="xl"
                endIcon={<IconChevronDown className="size-3.5 opacity-60" />}
                className="rounded-full bg-(--background)/60 text-xs font-medium text-(--color-dim-pastel) hover:text-(--foreground)"
              >
                <span>{currentSortLabel}</span>
              </DropdownTrigger>
              <DropdownContent side="bottom" align="end" effect="frost" className="w-48">
                {SORT_OPTIONS.map((opt) => {
                  const isSelected = opt.value === sortBy
                  return (
                    <DropdownItem
                      key={opt.value}
                      onSelect={() => onSortByChange(opt.value)}
                      className={cn(
                        "justify-between text-xs",
                        isSelected && "bg-(--color-primary-vibrant)/10 font-semibold text-(--color-primary-vibrant)"
                      )}
                    >
                      <span>{opt.label}</span>
                      {isSelected && <IconCheck className="size-3.5 text-(--color-primary-vibrant)" />}
                    </DropdownItem>
                  )
                })}
              </DropdownContent>
            </Dropdown>

            <Button
              type="button"
              variant="outline"
              size="s"
              borderRadius="xl"
              iconOnly
              onClick={() => onSortOrderChange(sortOrder === "asc" ? "desc" : "asc")}
              aria-label={sortOrder === "asc" ? "Sort Ascending" : "Sort Descending"}
              className="rounded-full bg-(--background)/60 text-(--color-dim-pastel) hover:text-(--foreground)"
            >
              {sortOrder === "asc" ? <IconSortAscending className="size-4" /> : <IconSortDescending className="size-4" />}
            </Button>
          </div>
        </div>
      </div>

      {/* 2. Bottom Row: Library Filters (right-aligned) */}
      {activeTab === "list" && (
        <>
          <Separator />
          <div className="no-scrollbar flex flex-wrap items-center justify-end gap-2 overflow-x-auto">
            <MultiSelectFilterPopover
              label="Status"
              options={statusOptions}
              selected={filters.statuses}
              onChange={(statuses) => updateFilters({ statuses })}
            />

            <MultiSelectFilterPopover
              label="Priority"
              options={priorityOptions}
              selected={filters.priorities}
              onChange={(priorities) => updateFilters({ priorities })}
            />

            {connectionOptions.length > 0 && (
              <MultiSelectFilterPopover
                label="Connections"
                options={connectionOptions}
                selected={filters.connections}
                onChange={(connections) => updateFilters({ connections })}
              />
            )}

            {/* Privacy Frosted Dropdown */}
            <Dropdown>
              <DropdownTrigger
                variant="outline"
                size="s"
                borderRadius="xl"
                endIcon={<IconChevronDown className="size-3.5 opacity-60" />}
                className={cn(
                  "rounded-full text-xs font-medium",
                  filters.privacy !== "all"
                    ? "border-(--color-primary-vibrant)/40 bg-(--color-primary-vibrant)/15 text-(--color-primary-vibrant)"
                    : "bg-(--background)/60 text-(--color-dim-pastel) hover:text-(--foreground)"
                )}
              >
                <span>{filters.privacy === "all" ? "Privacy" : filters.privacy === "public" ? "Public" : "Private"}</span>
              </DropdownTrigger>
              <DropdownContent side="bottom" align="start" effect="frost" className="w-40">
                {(
                  [
                    { value: "public", label: "Public Only" },
                    { value: "private", label: "Private Only" },
                  ] as const
                ).map((opt) => (
                  <DropdownItem
                    key={opt.value}
                    onSelect={() => updateFilters({ privacy: filters.privacy === opt.value ? "all" : opt.value })}
                    className={cn("justify-between text-xs", filters.privacy === opt.value && "bg-(--color-primary-vibrant)/10 font-semibold text-(--color-primary-vibrant)")}
                  >
                    <span>{opt.label}</span>
                    {filters.privacy === opt.value && <IconCheck className="size-3.5 text-(--color-primary-vibrant)" />}
                  </DropdownItem>
                ))}
              </DropdownContent>
            </Dropdown>

            {/* Notes Frosted Dropdown */}
            <Dropdown>
              <DropdownTrigger
                variant="outline"
                size="s"
                borderRadius="xl"
                endIcon={<IconChevronDown className="size-3.5 opacity-60" />}
                className={cn(
                  "rounded-full text-xs font-medium",
                  filters.notes !== "all"
                    ? "border-(--color-primary-vibrant)/40 bg-(--color-primary-vibrant)/15 text-(--color-primary-vibrant)"
                    : "bg-(--background)/60 text-(--color-dim-pastel) hover:text-(--foreground)"
                )}
              >
                <span>{filters.notes === "all" ? "Notes" : filters.notes === "withNotes" ? "Has Notes" : "No Notes"}</span>
              </DropdownTrigger>
              <DropdownContent side="bottom" align="start" effect="frost" className="w-40">
                {(
                  [
                    { value: "withNotes", label: "With Notes" },
                    { value: "withoutNotes", label: "Without Notes" },
                  ] as const
                ).map((opt) => (
                  <DropdownItem
                    key={opt.value}
                    onSelect={() => updateFilters({ notes: filters.notes === opt.value ? "all" : opt.value })}
                    className={cn("justify-between text-xs", filters.notes === opt.value && "bg-(--color-primary-vibrant)/10 font-semibold text-(--color-primary-vibrant)")}
                  >
                    <span>{opt.label}</span>
                    {filters.notes === opt.value && <IconCheck className="size-3.5 text-(--color-primary-vibrant)" />}
                  </DropdownItem>
                ))}
              </DropdownContent>
            </Dropdown>

            <ScoreRangeDropdown
              label="Rating"
              minValue={filters.ratingMin}
              maxValue={filters.ratingMax}
              onChange={(ratingMin, ratingMax) => updateFilters({ ratingMin, ratingMax })}
            />

            <RangePopover
              label="Progress"
              min={0}
              minValue={filters.progressMin}
              maxValue={filters.progressMax}
              onMinChange={(progressMin) => updateFilters({ progressMin })}
              onMaxChange={(progressMax) => updateFilters({ progressMax })}
            />

            <RangePopover
              label="Rewatches"
              min={0}
              minValue={filters.rewatchMin}
              maxValue={filters.rewatchMax}
              onMinChange={(rewatchMin) => updateFilters({ rewatchMin })}
              onMaxChange={(rewatchMax) => updateFilters({ rewatchMax })}
            />

            <DateRangePopover
              startedAfter={filters.startedAfter}
              completedBefore={filters.completedBefore}
              onChange={(startedAfter, completedBefore) => updateFilters({ startedAfter, completedBefore })}
            />

            {/* Clear All Filters */}
            {activeFilterCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="s"
                borderRadius="xl"
                startIcon={<IconRotate className="size-3.5" />}
                onClick={() => onFiltersChange(DEFAULT_USER_LIST_FILTER_STATE)}
                className="rounded-full text-xs text-(--color-dim-pastel) hover:text-(--foreground)"
              >
                Reset ({activeFilterCount})
              </Button>
            )}
          </div>
        </>
      )}
    </Card>
  )
}
