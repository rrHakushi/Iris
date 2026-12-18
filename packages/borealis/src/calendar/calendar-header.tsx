"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { IconChevronLeft, IconChevronRight, IconCalendar, IconSearch, IconX, IconBookmark, IconSparkles, IconTheater, IconBook, IconDeviceTv, IconMovie, IconDeviceGamepad, IconBook2, IconMusic } from "@NamelessLiberty/hephaestus/icons"
import { Button, ButtonGroup, Card, InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, Separator, Tabs, TabsList, TabsTrigger, Tooltip, TooltipContent, TooltipTrigger, cn } from "@NamelessLiberty/hephaestus"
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
  icon: React.ReactNode
}[] = [
  { key: "all", icon: <IconSparkles className="size-3.5 shrink-0" aria-hidden="true" /> },
  { key: "anime", icon: <IconTheater className="size-3.5 shrink-0" aria-hidden="true" /> },
  { key: "manga", icon: <IconBook className="size-3.5 shrink-0" aria-hidden="true" /> },
  { key: "tv", icon: <IconDeviceTv className="size-3.5 shrink-0" aria-hidden="true" /> },
  { key: "movie", icon: <IconMovie className="size-3.5 shrink-0" aria-hidden="true" /> },
  { key: "game", icon: <IconDeviceGamepad className="size-3.5 shrink-0" aria-hidden="true" /> },
  { key: "book", icon: <IconBook2 className="size-3.5 shrink-0" aria-hidden="true" /> },
  { key: "music", icon: <IconMusic className="size-3.5 shrink-0" aria-hidden="true" /> },
]

export function CalendarHeader({ currentDate, viewMode, onViewModeChange, onPrev, onNext, onToday, activeType, onTypeChange, onlyInLists, onOnlyInListsChange, searchQuery, onSearchChange, counts, isAuthenticated }: CalendarHeaderProps) {
  const t = useTranslations("borealis.calendar")
  const monthTitle = currentDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  })

  const totalCount = Object.values(counts).reduce((acc, c) => acc + c, 0)

  return (
    <Card className="gap-3 p-4 sm:p-5">
      {/* 1. TOP ROW: Centered Media Type Filter Pills (matching Browse/Discover header) */}
      <nav aria-label={t("filtersLabel")} className="relative flex items-center justify-center overflow-hidden">
        <div className="no-scrollbar py-0.5 flex w-full items-center overflow-x-auto">
          <div className="gap-1.5 mx-auto flex w-max items-center">
            {MEDIA_FILTERS.map((f) => {
              const count = f.key === "all" ? totalCount : (counts[f.key] ?? 0)
              const isSelected = activeType === f.key

              return (
                <Button
                  key={f.key}
                  type="button"
                  variant={isSelected ? "primary" : "outline"}
                  size="s"
                  startIcon={f.icon}
                  aria-pressed={isSelected}
                  onClick={() => onTypeChange(f.key)}
                  className={cn("text-xs shrink-0 rounded-full", !isSelected && "bg-(--background)/60 text-(--color-grey-vibrant) hover:text-(--foreground)")}
                >
                  <span>{t(`filters.${f.key}`)}</span>
                  {count > 0 && <span className={cn("ms-0.5 px-1.5 py-0.5 font-semibold rounded-full text-[10px] leading-none", isSelected ? "bg-white/20 text-white" : "bg-(--accent) text-(--color-grey-vibrant)")}>{count}</span>}
                </Button>
              )
            })}
          </div>
        </div>
      </nav>

      <Separator />

      {/* 2. BOTTOM ROW: Search Input + Date Navigation, View Switcher & List Filter */}
      <div className="gap-3 lg:flex-row lg:items-center lg:justify-between flex flex-col">
        {/* Left: Real-time search filter */}
        <div className="lg:max-w-md lg:flex-1 w-full">
          <InputGroup className="h-9 bg-(--background)/70">
            <InputGroupAddon align="inline-start">
              <IconSearch className="size-4" aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput type="text" value={searchQuery} onChange={(e) => onSearchChange(e.target.value)} placeholder={t("filterPlaceholder")} className="text-xs sm:text-sm" />
            {searchQuery && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton type="button" variant="ghost" size="xs" onClick={() => onSearchChange("")} aria-label={t("clearSearch")}>
                  <IconX className="size-3.5" aria-hidden="true" />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
        </div>

        {/* Right: Month Title, Date Nav, View Mode Tabs, Only in Lists */}
        <div className="gap-2 lg:justify-end flex flex-wrap items-center justify-between">
          {/* Date Heading + Prev/Next/Today */}
          <div className="gap-2 flex items-center">
            <h2 suppressHydrationWarning className="text-sm font-bold tracking-tight sm:text-base text-(--foreground)">
              {monthTitle}
            </h2>

            <ButtonGroup size="s" attached>
              <Button type="button" variant="outline" iconOnly onClick={onPrev} aria-label={t("prevPeriod")}>
                <IconChevronLeft className="size-3.5" />
              </Button>
              <Button type="button" variant="outline" onClick={onToday} startIcon={<IconCalendar className="size-3.5" />}>
                {t("today")}
              </Button>
              <Button type="button" variant="outline" iconOnly onClick={onNext} aria-label={t("nextPeriod")}>
                <IconChevronRight className="size-3.5" />
              </Button>
            </ButtonGroup>
          </div>

          <div className="gap-2 flex items-center">
            {/* View Mode Tabs */}
            <Tabs value={viewMode} onValueChange={(v) => onViewModeChange(v as CalendarViewMode)}>
              <TabsList size="s">
                <TabsTrigger value="month">{t("views.month")}</TabsTrigger>
                <TabsTrigger value="week">{t("views.week")}</TabsTrigger>
                <TabsTrigger value="agenda">{t("views.agenda")}</TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Only in Lists Toggle */}
            {isAuthenticated ? (
              <Button
                type="button"
                variant={onlyInLists ? "primary" : "outline"}
                size="s"
                startIcon={<IconBookmark className={cn("size-3.5", onlyInLists && "fill-current")} />}
                aria-pressed={onlyInLists}
                aria-label={t("onlyInMyLists")}
                onClick={() => onOnlyInListsChange(!onlyInLists)}
                className={cn("text-xs rounded-full", !onlyInLists && "bg-(--background)/60 text-(--color-grey-vibrant) hover:text-(--foreground)")}
              >
                <span className="sm:inline hidden">{t("onlyInLists")}</span>
              </Button>
            ) : (
              <Tooltip>
                <TooltipTrigger>
                  <Button type="button" variant="outline" size="s" disabled startIcon={<IconBookmark className="size-3.5" />} className="text-xs rounded-full bg-(--background)/60">
                    <span className="sm:inline hidden">{t("onlyInLists")}</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t("signInToFilter")}</TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>
      </div>
    </Card>
  )
}
