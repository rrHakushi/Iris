"use client"

import React from "react"
import {
  IconChevronLeft,
  IconChevronRight,
  IconCalendar,
  IconSearch,
  IconX,
  IconBookmark,
  IconSparkles,
  IconTheater,
  IconBook,
  IconDeviceTv,
  IconMovie,
  IconDeviceGamepad,
  IconBook2,
  IconMusic,
} from "@NamelessLiberty/hephaestus/icons"
import {
  Button,
  ButtonGroup,
  Card,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  Separator,
  Tabs,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  cn,
} from "@NamelessLiberty/hephaestus"
import type { CalendarViewMode, CalendarMediaTypeFilter } from "./calendar-types"

interface CalendarHeaderProps {
  currentDate: Date
  viewMode: CalendarViewMode
  onViewModeChange: (mode: CalendarViewMode) => void
  onPrev: () => void
  onNext: () => void
  onToday: () => void
  activeType: CalendarMediaTypeFilter
  onTypeChange: (type: CalendarMediaTypeFilter) => void
  onlyInLists: boolean
  onOnlyInListsChange: (enabled: boolean) => void
  searchQuery: string
  onSearchChange: (query: string) => void
  counts: Record<string, number>
  isAuthenticated: boolean
}

const MEDIA_FILTERS: {
  key: CalendarMediaTypeFilter
  label: string
  icon: React.ReactNode
}[] = [
  { key: "all", label: "All", icon: <IconSparkles className="size-3.5 shrink-0" aria-hidden="true" /> },
  { key: "anime", label: "Anime", icon: <IconTheater className="size-3.5 shrink-0" aria-hidden="true" /> },
  { key: "manga", label: "Manga", icon: <IconBook className="size-3.5 shrink-0" aria-hidden="true" /> },
  { key: "tv", label: "TV", icon: <IconDeviceTv className="size-3.5 shrink-0" aria-hidden="true" /> },
  { key: "movie", label: "Movies", icon: <IconMovie className="size-3.5 shrink-0" aria-hidden="true" /> },
  { key: "game", label: "Games", icon: <IconDeviceGamepad className="size-3.5 shrink-0" aria-hidden="true" /> },
  { key: "book", label: "Books", icon: <IconBook2 className="size-3.5 shrink-0" aria-hidden="true" /> },
  { key: "music", label: "Music", icon: <IconMusic className="size-3.5 shrink-0" aria-hidden="true" /> },
]

export function CalendarHeader({
  currentDate,
  viewMode,
  onViewModeChange,
  onPrev,
  onNext,
  onToday,
  activeType,
  onTypeChange,
  onlyInLists,
  onOnlyInListsChange,
  searchQuery,
  onSearchChange,
  counts,
  isAuthenticated,
}: CalendarHeaderProps) {
  const monthTitle = currentDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  })

  const totalCount = Object.values(counts).reduce((acc, c) => acc + c, 0)

  return (
    <Card borderRadius="xl" className="gap-3 p-4 sm:p-5">
      {/* 1. TOP ROW: Centered Media Type Filter Pills (matching Browse/Discover header) */}
      <nav aria-label="Calendar Media Filters" className="relative flex items-center justify-center overflow-hidden">
        <div className="no-scrollbar flex w-full items-center overflow-x-auto py-0.5">
          <div className="mx-auto flex w-max items-center gap-1.5">
            {MEDIA_FILTERS.map((f) => {
              const count = f.key === "all" ? totalCount : (counts[f.key] ?? 0)
              const isSelected = activeType === f.key

              return (
                <Button
                  key={f.key}
                  type="button"
                  variant={isSelected ? "primary" : "outline"}
                  size="s"
                  borderRadius="xl"
                  startIcon={f.icon}
                  aria-pressed={isSelected}
                  onClick={() => onTypeChange(f.key)}
                  className={cn(
                    "shrink-0 rounded-full text-xs",
                    !isSelected && "bg-(--background)/60 text-(--color-dim-pastel) hover:text-(--foreground)"
                  )}
                >
                  <span>{f.label}</span>
                  {count > 0 && (
                    <span
                      className={cn(
                        "ms-0.5 rounded-full px-1.5 py-0.5 text-[10px] leading-none font-semibold",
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
        </div>
      </nav>

      <Separator />

      {/* 2. BOTTOM ROW: Search Input + Date Navigation, View Switcher & List Filter */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Real-time search filter */}
        <div className="w-full lg:max-w-md lg:flex-1">
          <InputGroup borderRadius="xl" className="h-9 bg-(--background)/70">
            <InputGroupAddon align="inline-start">
              <IconSearch className="size-4" aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter releases by title..."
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

        {/* Right: Month Title, Date Nav, View Mode Tabs, Only in Lists */}
        <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
          {/* Date Heading + Prev/Next/Today */}
          <div className="flex items-center gap-2">
            <h2 suppressHydrationWarning className="text-sm font-bold tracking-tight text-(--foreground) sm:text-base">
              {monthTitle}
            </h2>

            <ButtonGroup size="s" attached>
              <Button type="button" variant="outline" iconOnly onClick={onPrev} aria-label="Previous period">
                <IconChevronLeft className="size-3.5" />
              </Button>
              <Button type="button" variant="outline" onClick={onToday} startIcon={<IconCalendar className="size-3.5" />}>
                Today
              </Button>
              <Button type="button" variant="outline" iconOnly onClick={onNext} aria-label="Next period">
                <IconChevronRight className="size-3.5" />
              </Button>
            </ButtonGroup>
          </div>

          <div className="flex items-center gap-2">
            {/* View Mode Tabs */}
            <Tabs value={viewMode} onValueChange={(v) => onViewModeChange(v as CalendarViewMode)}>
              <TabsList size="s">
                <TabsTrigger value="month">Month</TabsTrigger>
                <TabsTrigger value="week">Week</TabsTrigger>
                <TabsTrigger value="agenda">Agenda</TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Only in Lists Toggle */}
            {isAuthenticated ? (
              <Button
                type="button"
                variant={onlyInLists ? "primary" : "outline"}
                size="s"
                borderRadius="xl"
                startIcon={<IconBookmark className={cn("size-3.5", onlyInLists && "fill-current")} />}
                aria-pressed={onlyInLists}
                aria-label="Only in my lists"
                onClick={() => onOnlyInListsChange(!onlyInLists)}
                className={cn(
                  "rounded-full text-xs",
                  !onlyInLists && "bg-(--background)/60 text-(--color-dim-pastel) hover:text-(--foreground)"
                )}
              >
                <span className="hidden sm:inline">Only in lists</span>
              </Button>
            ) : (
              <Tooltip>
                <TooltipTrigger>
                  <Button
                    type="button"
                    variant="outline"
                    size="s"
                    borderRadius="xl"
                    disabled
                    startIcon={<IconBookmark className="size-3.5" />}
                    className="rounded-full bg-(--background)/60 text-xs"
                  >
                    <span className="hidden sm:inline">Only in lists</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Sign in to filter releases by your tracked lists</TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>
      </div>
    </Card>
  )
}
