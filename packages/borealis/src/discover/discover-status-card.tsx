"use client"

import React from "react"
import { useTranslations } from "next-intl"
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

const SORT_KEYS: DiscoverSortByOption[] = [
  "popularity",
  "score",
  "favorites",
  "title",
  "releaseDate",
  "updatedAt",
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
  const t = useTranslations("borealis.discover")
  const tCommon = useTranslations("borealis.common")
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
      { value: "RELEASING", label: t("statuses.RELEASING") },
      { value: "RELEASED", label: t("statuses.RELEASED") },
      { value: "UPCOMING", label: t("statuses.UPCOMING") },
      { value: "CANCELLED", label: t("statuses.CANCELLED") },
      { value: "HIATUS", label: t("statuses.HIATUS") },
    ]
  }, [facets.statuses, isStatusSupported, t])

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
        { value: "Female", label: t("genders.female") },
        { value: "Male", label: t("genders.male") },
        { value: "Non-binary", label: t("genders.nonBinary") },
        { value: "Other", label: t("genders.other") },
      ]
    }
    if (category === "staff") {
      return [
        { value: "Female", label: t("genders.female") },
        { value: "Male", label: t("genders.male") },
      ]
    }
    if (category === "studios") {
      return [
        { value: "ANIMATION_STUDIO", label: t("studioTypes.animationStudio") },
        { value: "STUDIO", label: t("studioTypes.studio") },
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
  }, [facets.formats, category, t])

  const genreOptions = React.useMemo(() => {
    const characterMediaLabels: Record<string, string> = {
      ANIME: t("categories.anime"),
      MANGA: t("categories.manga"),
      MOVIE: t("categories.movies"),
      TV: t("categories.tv"),
      BOOK: t("categories.books"),
      GAME: t("categories.games"),
      MUSIC: t("categories.music"),
      OTHER: t("categories.other"),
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
        { value: "ANIME", label: t("categories.anime") },
        { value: "MANGA", label: t("categories.manga") },
        { value: "MOVIE", label: t("categories.movies") },
        { value: "TV", label: t("categories.tv") },
        { value: "BOOK", label: t("categories.books") },
        { value: "GAME", label: t("categories.games") },
        { value: "OTHER", label: t("categories.other") },
      ]
    }
    return []
  }, [facets.genres, category, t])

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
      { value: "WINTER", label: t("seasons.WINTER") },
      { value: "SPRING", label: t("seasons.SPRING") },
      { value: "SUMMER", label: t("seasons.SUMMER") },
      { value: "FALL", label: t("seasons.FALL") },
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
  }, [facets.seasons, category, t])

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

  const currentSortLabel = t(`sort.${sortBy}`)
  const formatsLabel = category === "characters" || category === "staff" ? t("filterLabels.gender") : category === "studios" ? t("filterLabels.type") : category === "games" ? t("filterLabels.platform") : t("filterLabels.format")
  const genresLabel = category === "characters" ? t("filterLabels.media") : category === "staff" ? t("filterLabels.occupations") : t("filterLabels.genres")
  const yearsLabel = category === "characters" || category === "staff" ? t("filterLabels.birthYear") : t("filterLabels.year")

  return (
    <Card variant="primary" size="m" className={cn("gap-3 p-4 sm:p-5", className)}>
      {/* 1. TOP ROW: Centered Media & Entity Type Selection Pills */}
      <nav aria-label={t("categoriesLabel")} className="relative flex items-center justify-center overflow-hidden">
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
                  startIcon={CATEGORY_ICON_MAP[item.key]}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "shrink-0 rounded-full text-xs",
                    !isActive && "bg-(--background)/60 text-grey-vibrant hover:text-(--foreground)"
                  )}
                >
                  {t(`categories.${item.key}`)}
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
          <InputGroup size="m" className="h-9 bg-(--background)/70">
            <InputGroupAddon align="inline-start">
              {isSearching ? (
                <IconLoader2 className="size-4 animate-spin text-primary-vibrant" aria-hidden="true" />
              ) : (
                <IconSearch className="size-4" aria-hidden="true" />
              )}
            </InputGroupAddon>
            <InputGroupInput
              type="text"
              placeholder={t("searchPlaceholder", { category: t(`categories.${category}`) })}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="text-xs sm:text-sm"
            />
            {searchQuery && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => onSearchChange("")}
                  aria-label={tCommon("clearSearch")}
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
            <MultiSelectFilterPopover label={t("filterLabels.status")} options={statusOptions} selected={selectedStatuses} onChange={onStatusesChange} />
          )}

          {formatOptions.length > 0 && (
            <MultiSelectFilterPopover label={formatsLabel} options={formatOptions} selected={selectedFormats} onChange={onFormatsChange} />
          )}

          {genreOptions.length > 0 && (
            <MultiSelectFilterPopover label={genresLabel} options={genreOptions} selected={selectedGenres} onChange={onGenresChange} />
          )}

          {category === "anime" && onSeasonsChange && (
            <MultiSelectFilterPopover label={t("filterLabels.season")} options={seasonOptions} selected={selectedSeasons || []} onChange={onSeasonsChange} />
          )}

          {yearOptions.length > 0 && (
            <MultiSelectFilterPopover label={yearsLabel} options={yearOptions} selected={selectedYears} onChange={onYearsChange} />
          )}

          {(category === "music" || artistOptions.length > 0) && onArtistsChange && (
            <MultiSelectFilterPopover label={t("filterLabels.artists")} options={artistOptions} selected={selectedArtists || []} onChange={onArtistsChange} />
          )}

          {/* Sort Dropdown */}
          <Dropdown>
            <DropdownTrigger
              variant="outline"
              size="s"
              endIcon={<IconChevronDown className="size-3.5 opacity-60" />}
              className="rounded-full bg-(--background)/60 text-xs font-medium text-grey-vibrant hover:text-(--foreground)"
            >
              <span>{currentSortLabel}</span>
            </DropdownTrigger>
            <DropdownContent side="bottom" align="end" className="w-48">
              {SORT_KEYS.map((key) => {
                const isSelected = key === sortBy
                return (
                  <DropdownItem
                    key={key}
                    onClick={() => onSortByChange(key)}
                    className={cn("justify-between text-xs", isSelected && "bg-primary-vibrant/10 font-semibold text-primary-vibrant")}
                  >
                    <span>{t(`sort.${key}`)}</span>
                    {isSelected && <IconCheck className="size-3.5 text-primary-vibrant" />}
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
            onClick={() => onSortOrderChange(sortOrder === "asc" ? "desc" : "asc")}
            aria-label={sortOrder === "asc" ? t("sortAscending") : t("sortDescending")}
            className="rounded-full bg-(--background)/60 text-grey-vibrant hover:text-(--foreground)"
          >
            {sortOrder === "asc" ? <IconSortAscending className="size-4" /> : <IconSortDescending className="size-4" />}
          </Button>
        </div>
      </div>
    </Card>
  )
}
