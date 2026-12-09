"use client"

import React from "react"
import {
  IconSearch,
  IconX,
  IconSortAscending,
  IconSortDescending,
  IconChevronDown,
  IconLoader2,
  IconTheater,
  IconDeviceTv,
  IconBook,
  IconMovie,
  IconDeviceGamepad,
  IconBook2,
  IconMusic,
  IconUserHeart,
  IconUserCheck,
  IconBuildingSkyscraper,
  IconCategory,
  IconCheck,
} from "@NamelessLiberty/hephaestus/icons"
import {
  Button,
  Card,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownTrigger,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  Separator,
  cn,
} from "@NamelessLiberty/hephaestus"
import { MultiSelectFilterPopover } from "@NamelessLiberty/borealis"
import { type DiscoverCategory, type DiscoverSortByOption, type DiscoverSortOrderOption, type DiscoverFilterFacets, DISCOVER_MEDIA_METAS } from "./discover-types"

export interface DiscoverStatusCardProps {
  category: DiscoverCategory
  searchQuery: string
  onSearchChange: (q: string) => void
  isSearching?: boolean
  facets: DiscoverFilterFacets
  selectedStatuses: string[]
  onStatusesChange: (statuses: string[]) => void
  selectedFormats: string[]
  onFormatsChange: (formats: string[]) => void
  selectedGenres: string[]
  onGenresChange: (genres: string[]) => void
  selectedYears: string[]
  onYearsChange: (years: string[]) => void
  selectedSeasons?: string[]
  onSeasonsChange?: (seasons: string[]) => void
  selectedArtists?: string[]
  onArtistsChange?: (artists: string[]) => void
  sortBy: DiscoverSortByOption
  onSortByChange: (sort: DiscoverSortByOption) => void
  sortOrder: DiscoverSortOrderOption
  onSortOrderChange: (order: DiscoverSortOrderOption) => void
  className?: string
}

const CATEGORY_ICON_MAP: Record<DiscoverCategory, React.ReactNode> = {
  anime: <IconTheater className="size-3.5 shrink-0" />,
  manga: <IconBook className="size-3.5 shrink-0" />,
  movies: <IconMovie className="size-3.5 shrink-0" />,
  tv: <IconDeviceTv className="size-3.5 shrink-0" />,
  games: <IconDeviceGamepad className="size-3.5 shrink-0" />,
  books: <IconBook2 className="size-3.5 shrink-0" />,
  music: <IconMusic className="size-3.5 shrink-0" />,
  other: <IconCategory className="size-3.5 shrink-0" />,
  characters: <IconUserHeart className="size-3.5 shrink-0" />,
  staff: <IconUserCheck className="size-3.5 shrink-0" />,
  studios: <IconBuildingSkyscraper className="size-3.5 shrink-0" />,
}

const SORT_OPTIONS: Array<{ value: DiscoverSortByOption; label: string }> = [
  { value: "popularity", label: "Popularity" },
  { value: "score", label: "Top Rated" },
  { value: "favorites", label: "Favorites" },
  { value: "title", label: "Title" },
  { value: "releaseDate", label: "Release Date" },
  { value: "updatedAt", label: "Recently Updated" },
]

export function DiscoverStatusCard({
  category,
  searchQuery,
  onSearchChange,
  isSearching = false,
  facets,
  selectedStatuses,
  onStatusesChange,
  selectedFormats,
  onFormatsChange,
  selectedGenres,
  onGenresChange,
  selectedYears,
  onYearsChange,
  selectedSeasons,
  onSeasonsChange,
  selectedArtists,
  onArtistsChange,
  sortBy,
  onSortByChange,
  sortOrder,
  onSortOrderChange,
  className,
}: DiscoverStatusCardProps): React.JSX.Element {
  const isStatusSupported = category !== "music" && category !== "books" && category !== "characters" && category !== "staff" && category !== "studios"

  const statusOptions = React.useMemo(() => {
    if (!isStatusSupported) return []
    if (facets.statuses && facets.statuses.length > 0) {
      return facets.statuses.map((s) => ({
        value: s.value,
        label: s.value.replace(/_/g, " "),
        count: s.count,
      }))
    }
    return [
      { value: "RELEASING", label: "Releasing" },
      { value: "RELEASED", label: "Released" },
      { value: "UPCOMING", label: "Upcoming" },
      { value: "CANCELLED", label: "Cancelled" },
      { value: "HIATUS", label: "Hiatus" },
    ]
  }, [facets.statuses, isStatusSupported])

  const formatOptions = React.useMemo(() => {
    if (category === "movies") return []
    if (facets.formats && facets.formats.length > 0) {
      return facets.formats.map((f) => ({
        value: f.value,
        label: f.value.replace(/_/g, " "),
        count: f.count,
      }))
    }
    if (category === "characters") {
      return [
        { value: "Female", label: "Female" },
        { value: "Male", label: "Male" },
        { value: "Non-binary", label: "Non-binary" },
        { value: "Other", label: "Other" },
      ]
    }
    if (category === "staff") {
      return [
        { value: "Female", label: "Female" },
        { value: "Male", label: "Male" },
      ]
    }
    if (category === "studios") {
      return [
        { value: "ANIMATION_STUDIO", label: "Animation Studio" },
        { value: "STUDIO", label: "Studio" },
      ]
    }

    const fallbackMap: Record<string, string[]> = {
      anime: ["TV", "MOVIE", "OVA", "ONA", "SPECIAL", "TV_SHORT", "MUSIC"],
      manga: ["MANGA", "NOVEL", "ONE_SHOT", "MANHWA", "MANHUA"],
      tv: ["SERIES", "MINISERIES", "SPECIAL"],
      games: ["GAME", "DLC", "REMAKE", "REMASTER"],
      books: ["BOOK", "HARDCOVER", "PAPERBACK", "EBOOK", "AUDIOBOOK"],
      music: ["ALBUM", "TRACK"],
    }

    return (fallbackMap[category] || []).map((fmt) => ({
      value: fmt,
      label: fmt.replace(/_/g, " "),
    }))
  }, [facets.formats, category])

  const genreOptions = React.useMemo(() => {
    const characterMediaLabels: Record<string, string> = {
      ANIME: "Anime",
      MANGA: "Manga",
      MOVIE: "Movies",
      TV: "TV Shows",
      BOOK: "Books",
      GAME: "Games",
      MUSIC: "Music",
      OTHER: "Other",
    }
    if (facets.genres && facets.genres.length > 0) {
      return facets.genres.map((g) => ({
        value: g.value,
        label: category === "characters" ? (characterMediaLabels[g.value.toUpperCase()] ?? g.value) : g.value,
        count: g.count,
      }))
    }
    if (category === "characters") {
      return [
        { value: "ANIME", label: "Anime" },
        { value: "MANGA", label: "Manga" },
        { value: "MOVIE", label: "Movies" },
        { value: "TV", label: "TV Shows" },
        { value: "BOOK", label: "Books" },
        { value: "GAME", label: "Games" },
        { value: "OTHER", label: "Other" },
      ]
    }
    return []
  }, [facets.genres, category])

  const yearOptions = React.useMemo(() => {
    if (category === "studios") return []
    if (facets.years && facets.years.length > 0) {
      return facets.years.map((y) => ({
        value: String(y.value),
        label: String(y.value),
        count: y.count,
      }))
    }
    const currentYear = new Date().getFullYear()
    const fallbackYears: Array<{ value: string; label: string }> = []
    for (let y = currentYear; y >= currentYear - 30; y--) {
      fallbackYears.push({ value: String(y), label: String(y) })
    }
    return fallbackYears
  }, [facets.years, category])

  const seasonOptions = React.useMemo(() => {
    if (category !== "anime") return []
    const seasonsList = [
      { value: "WINTER", label: "Winter" },
      { value: "SPRING", label: "Spring" },
      { value: "SUMMER", label: "Summer" },
      { value: "FALL", label: "Fall" },
    ]
    if (facets.seasons && facets.seasons.length > 0) {
      return seasonsList.map((s) => {
        const found = facets.seasons?.find((f) => f.value.toUpperCase() === s.value)
        return {
          ...s,
          count: found?.count,
        }
      })
    }
    return seasonsList
  }, [facets.seasons, category])

  const artistOptions = React.useMemo(() => {
    if (facets.artists && facets.artists.length > 0) {
      return facets.artists.map((a) => ({
        value: a.value,
        label: a.value,
        count: a.count,
      }))
    }
    return []
  }, [facets.artists])

  const currentSortLabel = SORT_OPTIONS.find((s) => s.value === sortBy)?.label || "Popularity"
  const formatsLabel = category === "characters" || category === "staff" ? "Gender" : category === "studios" ? "Type" : category === "games" ? "Platform" : "Format"
  const genresLabel = category === "characters" ? "Media" : category === "staff" ? "Occupations" : "Genres"
  const yearsLabel = category === "characters" || category === "staff" ? "Birth Year" : "Year"

  return (
    <Card variant="default" size="m" borderRadius="xl" className={cn("gap-3 p-4 sm:p-5", className)}>
      {/* 1. TOP ROW: Centered Media & Entity Type Selection Pills */}
      <nav aria-label="Discover Categories" className="relative flex items-center justify-center overflow-hidden">
        <div className="no-scrollbar flex w-full items-center overflow-x-auto py-0.5">
          <div className="mx-auto flex w-max items-center gap-1.5">
            {DISCOVER_MEDIA_METAS.map((item) => {
              const isActive = item.key === category

              return (
                <Button
                  key={item.key}
                  href={item.href}
                  variant={isActive ? "primary" : "outline"}
                  size="s"
                  borderRadius="xl"
                  startIcon={CATEGORY_ICON_MAP[item.key]}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "shrink-0 rounded-full text-xs",
                    !isActive && "bg-(--background)/60 text-muted-foreground hover:text-(--foreground)"
                  )}
                >
                  {item.label}
                </Button>
              )
            })}
          </div>
        </div>
      </nav>

      <Separator />

      {/* 2. BOTTOM ROW: Search Bar & Multi-Select Filter Controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Search input */}
        <div className="w-full lg:max-w-md lg:flex-1">
          <InputGroup size="m" borderRadius="xl" className="h-9 bg-(--background)/70">
            <InputGroupAddon align="inline-start">
              {isSearching ? (
                <IconLoader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
              ) : (
                <IconSearch className="size-4" aria-hidden="true" />
              )}
            </InputGroupAddon>
            <InputGroupInput
              type="text"
              placeholder={`Search ${category}...`}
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

        {/* Right: Multi-select dropdowns & Sort controls */}
        <div className="no-scrollbar flex flex-wrap items-center gap-2 overflow-x-auto">
          {statusOptions.length > 0 && (
            <MultiSelectFilterPopover label="Status" options={statusOptions} selected={selectedStatuses} onChange={onStatusesChange} />
          )}

          {formatOptions.length > 0 && (
            <MultiSelectFilterPopover label={formatsLabel} options={formatOptions} selected={selectedFormats} onChange={onFormatsChange} />
          )}

          {genreOptions.length > 0 && (
            <MultiSelectFilterPopover label={genresLabel} options={genreOptions} selected={selectedGenres} onChange={onGenresChange} />
          )}

          {category === "anime" && onSeasonsChange && (
            <MultiSelectFilterPopover label="Season" options={seasonOptions} selected={selectedSeasons || []} onChange={onSeasonsChange} />
          )}

          {yearOptions.length > 0 && (
            <MultiSelectFilterPopover label={yearsLabel} options={yearOptions} selected={selectedYears} onChange={onYearsChange} />
          )}

          {(category === "music" || artistOptions.length > 0) && onArtistsChange && (
            <MultiSelectFilterPopover label="Artists" options={artistOptions} selected={selectedArtists || []} onChange={onArtistsChange} />
          )}

          {/* Sort Dropdown */}
          <Dropdown>
            <DropdownTrigger
              variant="outline"
              size="s"
              borderRadius="xl"
              endIcon={<IconChevronDown className="size-3.5 opacity-60" />}
              className="rounded-full bg-(--background)/60 text-xs font-medium text-muted-foreground hover:text-(--foreground)"
            >
              <span>{currentSortLabel}</span>
            </DropdownTrigger>
            <DropdownContent side="bottom" align="end" effect="frost" className="w-48">
              {SORT_OPTIONS.map((opt) => {
                const isSelected = opt.value === sortBy
                return (
                  <DropdownItem
                    key={opt.value}
                    onClick={() => onSortByChange(opt.value)}
                    className={cn("justify-between text-xs", isSelected && "bg-primary/10 font-semibold text-primary")}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <IconCheck className="size-3.5 text-primary" />}
                  </DropdownItem>
                )
              })}
            </DropdownContent>
          </Dropdown>

          {/* Sort Order Direction Toggle */}
          <Button
            type="button"
            variant="outline"
            size="s"
            iconOnly
            borderRadius="xl"
            onClick={() => onSortOrderChange(sortOrder === "asc" ? "desc" : "asc")}
            aria-label={sortOrder === "asc" ? "Sort Ascending" : "Sort Descending"}
            className="rounded-full bg-(--background)/60 text-muted-foreground hover:text-(--foreground)"
          >
            {sortOrder === "asc" ? <IconSortAscending className="size-4" /> : <IconSortDescending className="size-4" />}
          </Button>
        </div>
      </div>
    </Card>
  )
}
