"use client"

import React, { useState, useEffect, useRef } from "react"
import Image from "next/image"
import { Card, CardHeader, CardTitle, CardContent, Input, Textarea, Button, Badge, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, cn, toast } from "@NamelessLiberty/hephaestus"
import {
  IconSparkles,
  IconSearch,
  IconTrash,
  IconDeviceTv,
  IconBook,
  IconMovie,
  IconDeviceGamepad,
  IconHeadphones,
  IconUser,
  IconBuildingCommunity,
  IconLoader2,
  IconChevronDown,
  IconX,
  IconCheck,
  IconExternalLink,
} from "@NamelessLiberty/hephaestus/icons"
import { elysia } from "@/lib/elysia"
import type { PinnedSpotlight } from "@NamelessLiberty/shared"
import { useTranslations } from "next-intl"
export interface PinnedSpotlightCardProps {
  spotlight?: PinnedSpotlight | null
  onChange: (spotlight: PinnedSpotlight | null) => void
  disabled?: boolean
}

interface SpotlightCategory {
  id: string
  name: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  path: string
}

const SPOTLIGHT_CATEGORIES: SpotlightCategory[] = [
  {
    id: "ANIME",
    name: "Anime",
    description: "Japanese animation series & movies",
    icon: IconDeviceTv,
    path: "anime",
  },
  {
    id: "MANGA",
    name: "Manga",
    description: "Japanese comics & serialized works",
    icon: IconBook,
    path: "manga",
  },
  {
    id: "MOVIE",
    name: "Movie",
    description: "Feature films & cinematic releases",
    icon: IconMovie,
    path: "movies",
  },
  {
    id: "TV",
    name: "TV Series",
    description: "Television drama, shows & seasons",
    icon: IconDeviceTv,
    path: "tv",
  },
  {
    id: "GAME",
    name: "Game",
    description: "Video games across PC & consoles",
    icon: IconDeviceGamepad,
    path: "games",
  },
  {
    id: "BOOK",
    name: "Book",
    description: "Novels, light novels & literature",
    icon: IconBook,
    path: "books",
  },
  {
    id: "MUSIC",
    name: "Music",
    description: "Albums, tracks, artists & OSTs",
    icon: IconHeadphones,
    path: "music",
  },
  {
    id: "CHARACTER",
    name: "Character",
    description: "Fictional characters & protagonists",
    icon: IconSparkles,
    path: "characters",
  },
  {
    id: "PERSON",
    name: "Staff & Cast",
    description: "Voice actors, directors & creators",
    icon: IconUser,
    path: "people",
  },
  {
    id: "STUDIO",
    name: "Studio",
    description: "Animation & game development studios",
    icon: IconBuildingCommunity,
    path: "studios",
  },
  {
    id: "CUSTOM",
    name: "Custom / Quote",
    description: "Personal quote, motto, or custom spotlight",
    icon: IconSparkles,
    path: "",
  },
]

export function PinnedSpotlightCard({ spotlight, onChange, disabled = false }: PinnedSpotlightCardProps): React.JSX.Element {
  const tUi = useTranslations("navigation.settings.account.profile")
  const t = useTranslations("navigation.settings.account.profile")
  const isEnabled = Boolean(spotlight)
  const selectedCategory = spotlight?.mediaType || "ANIME"
  const currentCategoryConfig = SPOTLIGHT_CATEGORIES.find((c) => c.id === selectedCategory) || SPOTLIGHT_CATEGORIES[0]!
  const CategoryIcon = currentCategoryConfig.icon

  // Modals state
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [searchModalOpen, setSearchModalOpen] = useState(false)

  // Search state inside Search Modal
  const [modalSearchQuery, setModalSearchQuery] = useState("")
  const [modalSearchCategory, setModalSearchCategory] = useState(selectedCategory)
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Open search modal with current category
  const handleOpenSearchModal = () => {
    setModalSearchCategory(selectedCategory)
    setModalSearchQuery("")
    setSearchResults([])
    setSearchModalOpen(true)
  }

  // Focus search input on modal open
  useEffect(() => {
    if (searchModalOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 100)
    }
  }, [searchModalOpen])

  // Live debounced search against Elysia search endpoints
  useEffect(() => {
    if (!searchModalOpen || modalSearchCategory === "CUSTOM") {
      setSearchResults([])
      setIsSearching(false)
      return
    }

    const trimmed = modalSearchQuery.trim()
    if (trimmed.length < 3) {
      setSearchResults([])
      setIsSearching(false)
      return
    }

    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current)

    setIsSearching(true)
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const catConfig = SPOTLIGHT_CATEGORIES.find((c) => c.id === modalSearchCategory)
        const targetCategory = (catConfig?.path || "media") as "media" | "anime" | "manga" | "movies" | "tv" | "games" | "music" | "books" | "characters" | "people" | "studios"

        const { data, error } = await elysia.borealis.search.get({
          query: {
            q: trimmed,
            category: targetCategory,
            limit: 20,
          },
        })

        const items = !error && data?.results ? data.results : []
        setSearchResults(items.slice(0, 16))
      } catch (err) {
        console.error("[PinnedSpotlightCard] Search error:", err)
        setSearchResults([])
      } finally {
        setIsSearching(false)
      }
    }, 280)

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current)
    }
  }, [modalSearchQuery, modalSearchCategory, searchModalOpen])

  const handleToggle = () => {
    if (isEnabled) {
      onChange(null)
      toast.info("Spotlight removed from profile.")
    } else {
      onChange({
        title: "",
        subtitle: "",
        mediaType: "ANIME",
        customNote: "",
        imageUrl: "",
        link: "",
      })
      toast.success("Spotlight showcase enabled.")
    }
  }

  const handleFieldChange = (field: keyof PinnedSpotlight, value: any) => {
    onChange({
      ...(spotlight || {}),
      [field]: value,
    })
  }

  const handleSelectCategory = (catId: string) => {
    handleFieldChange("mediaType", catId)
    setCategoryModalOpen(false)
    toast.success(`Category set to ${SPOTLIGHT_CATEGORIES.find((c) => c.id === catId)?.name}`)
  }

  const handleSelectResult = (item: any) => {
    const catConfig = SPOTLIGHT_CATEGORIES.find((c) => c.id === modalSearchCategory)
    const title = item.titlePrimary || item.namePrimary || item.name || item.title || "Selected Entity"
    const subtitle =
      item.titleSecondary ||
      item.nameSecondary ||
      item.nameNative ||
      item.titleNative ||
      (item.seasonYear ? `${item.seasonSeason ? item.seasonSeason + " " : ""}${item.seasonYear}` : null) ||
      (item.releaseDateYear ? String(item.releaseDateYear) : null) ||
      (item.startDateYear ? String(item.startDateYear) : null) ||
      (item.releaseYear ? String(item.releaseYear) : null) ||
      (item.publishedYear ? String(item.publishedYear) : null) ||
      (Array.isArray(item.primaryOccupations) ? item.primaryOccupations.slice(0, 2).join(", ") : null) ||
      (Array.isArray(item.platforms) ? item.platforms.slice(0, 3).join(", ") : null) ||
      ""
    const cover = item.coverImage || item.image || item.cover || null
    const link = catConfig?.path ? `/borealis/${catConfig.path}/${item.id}` : ""

    onChange({
      ...(spotlight || {}),
      title,
      subtitle: subtitle || undefined,
      mediaType: modalSearchCategory,
      mediaId: item.id,
      imageUrl: cover || undefined,
      link: link || undefined,
    })

    setSearchModalOpen(false)
    setModalSearchQuery("")
    setSearchResults([])
    toast.success(`Filled spotlight from "${title}"`)
  }

  const handleClearDetails = () => {
    onChange({
      ...(spotlight || {}),
      title: "",
      subtitle: "",
      imageUrl: "",
      link: "",
    })
    toast.info("Spotlight details cleared.")
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-sm font-bold">
            <IconSparkles className="size-4 text-primary-vibrant" />
            {tUi("spotlightShowcaseTitle")}
          </CardTitle>
        </div>

        <Button type="button" variant={isEnabled ? "primary" : "outline"} onClick={handleToggle} disabled={disabled}>
          {isEnabled ? tUi("enabled") : tUi("enable")}
        </Button>
      </CardHeader>

      {isEnabled && spotlight && (
        <CardContent className="space-y-5 border-t border-border/40 pt-5">
          {/* Action Row: Category Picker Modal Button & Search Database Modal Button */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* 1. Category Modal Button */}
            <button
              type="button"
              onClick={() => setCategoryModalOpen(true)}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-border/70 bg-(--surface)/80 px-3.5 py-2 text-xs font-semibold text-foreground shadow-2xs transition-all hover:border-primary/50 hover:bg-(--accent)/70"
            >
              <CategoryIcon className="size-4 text-primary-vibrant" />
              <span>
                {tUi("categoryLabel")} <strong className="text-foreground">{currentCategoryConfig.name}</strong>
              </span>
              <IconChevronDown className="size-3.5 text-(--color-grey-vibrant)" />
            </button>

            {/* 2. Search Database Modal Button (for all non-custom types) */}
            {selectedCategory !== "CUSTOM" && (
              <Button
                type="button"
                variant="outline"
                onClick={handleOpenSearchModal}
              >
                <IconSearch className="size-3.5" />
                <span>Search {currentCategoryConfig.name} Database...</span>
              </Button>
            )}

            {/* 3. Clear Details Button (if filled) */}
            {(spotlight.title || spotlight.imageUrl || spotlight.link) && (
              <Button type="button" variant="ghost" onClick={handleClearDetails} className="text-(--color-grey-vibrant) hover:text-negative-vibrant">
                <IconTrash className="size-3.5" />
                <span>{t("clearFields")}</span>
              </Button>
            )}
          </div>

          {/* Spotlight Details Fields Form */}
          <div className="space-y-4 rounded-2xl border border-border/60 bg-(--accent)/20 p-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Title */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">{t("spotlightTitleLabel")}</label>
                <Input value={spotlight.title || ""} onChange={(e) => handleFieldChange("title", e.target.value)} placeholder={tUi("spotlightTitlePlaceholder")} disabled={disabled} />
              </div>

              {/* Subtitle */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">{t("spotlightSubtitleLabel")}</label>
                <Input value={spotlight.subtitle || ""} onChange={(e) => handleFieldChange("subtitle", e.target.value)} placeholder={t("spotlightSubtitlePlaceholder")} disabled={disabled} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Cover Artwork Image URL */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">{t("spotlightCoverLabel")}</label>
                <Input value={spotlight.imageUrl || ""} onChange={(e) => handleFieldChange("imageUrl", e.target.value)} placeholder="https://..." disabled={disabled} />
              </div>

              {/* Redirection Link */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">{t("spotlightLinkLabel")}</label>
                <Input value={spotlight.link || ""} onChange={(e) => handleFieldChange("link", e.target.value)} placeholder="/borealis/anime/123 or https://..." disabled={disabled} />
              </div>
            </div>

            {/* Custom Quote / Note */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">{t("spotlightNoteLabel")}</label>
              <Textarea
                value={spotlight.customNote || ""}
                onChange={(e) => handleFieldChange("customNote", e.target.value)}
                placeholder={t("spotlightNotePlaceholder")}
                disabled={disabled}
                className="min-h-[70px] resize-none"
              />
            </div>

            {/* Live Preview of Spotlight Card */}
            {(spotlight.title || spotlight.customNote || spotlight.imageUrl) && (
              <div className="pt-2">
                <label className="mb-2 block text-[11px] font-bold tracking-wider text-(--color-grey-vibrant) uppercase">{t("spotlightLivePreview")}</label>
                <div className="overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-(--surface)/90 via-(--surface)/50 to-primary/5 p-4 shadow-xs">
                  <div className="flex items-start gap-4">
                    {spotlight.imageUrl ? (
                      <div className="relative aspect-[3/4] size-16 shrink-0 overflow-hidden rounded-xl border border-border/60 bg-(--accent)/40 shadow-xs">
                        <Image src={spotlight.imageUrl} alt={spotlight.title || "Spotlight"} fill sizes="64px" unoptimized className="object-cover" />
                      </div>
                    ) : (
                      <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-primary-vibrant/10 text-primary-vibrant">
                        <CategoryIcon className="size-7" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">
                          <CategoryIcon className="size-2.5" />
                          <span>{currentCategoryConfig.name}</span>
                        </Badge>
                      </div>
                      <h4 className="truncate font-heading text-sm font-bold text-foreground">{spotlight.title || "Untitled Spotlight"}</h4>
                      {spotlight.subtitle && <p className="truncate text-xs font-medium text-(--color-grey-vibrant)">{spotlight.subtitle}</p>}
                      {spotlight.customNote && <p className="mt-1 text-xs text-foreground/90 italic">&ldquo;{spotlight.customNote}&rdquo;</p>}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      )}

      {/* 1. Category Selection Modal Dialog */}
      <Dialog open={categoryModalOpen} onOpenChange={setCategoryModalOpen}>
        <DialogContent className="z-[100] sm:max-w-xl">
          <DialogHeader className="pe-8">
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <IconSparkles className="size-4 text-primary-vibrant" />
              {tUi("selectSpotlightCategory")}
            </DialogTitle>
            <DialogDescription>{t("spotlightChooseCategory")}</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-2">
            {SPOTLIGHT_CATEGORIES.map((cat) => {
              const Icon = cat.icon
              const isSelected = selectedCategory === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-2xl border p-3 text-start transition-all",
                    isSelected ? "border-primary bg-primary-vibrant/15 shadow-2xs ring-1 ring-primary/40" : "border-border/60 bg-(--surface)/60 hover:border-border hover:bg-(--accent)/50"
                  )}
                >
                  <div className={cn("flex size-8 shrink-0 items-center justify-center rounded-xl transition-colors", isSelected ? "bg-primary-vibrant text-primary-vibrant-foreground" : "bg-(--accent) text-(--color-grey-vibrant)")}>
                    <Icon className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-foreground">{cat.name}</span>
                      {isSelected && <IconCheck className="size-3.5 text-primary-vibrant" />}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-tight text-(--color-grey-vibrant)">{cat.description}</p>
                  </div>
                </button>
              )
            })}
          </div>
        </DialogContent>
      </Dialog>

      {/* 2. Search & Select Modal Dialog */}
      <Dialog open={searchModalOpen} onOpenChange={setSearchModalOpen}>
        <DialogContent className="z-[100] flex max-h-[85vh] flex-col gap-3 overflow-hidden sm:max-w-3xl">
          <DialogHeader className="pe-8 pb-2">
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <IconSearch className="size-4 text-primary-vibrant" />
              {tUi("searchDatabase")}
            </DialogTitle>
            <DialogDescription>{t("spotlightSearchHint")}</DialogDescription>
          </DialogHeader>

          <div className="flex min-h-0 w-full flex-1 flex-col space-y-3 overflow-hidden pt-1">
            {/* Category Switcher Tabs inside Search Modal */}
            <div className="flex w-full shrink-0 scrollbar-thin items-center gap-1.5 overflow-x-auto pb-1.5">
              {SPOTLIGHT_CATEGORIES.filter((c) => c.id !== "CUSTOM").map((cat) => {
                const Icon = cat.icon
                const isSelected = modalSearchCategory === cat.id
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setModalSearchCategory(cat.id)
                      setSearchResults([])
                    }}
                    className={cn(
                      "flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-all",
                      isSelected ? "border border-primary bg-primary-vibrant/15 font-bold text-primary-vibrant shadow-2xs" : "border border-border/50 bg-background/50 text-(--color-grey-vibrant) hover:bg-(--accent)/60 hover:text-foreground"
                    )}
                  >
                    <Icon className="size-3.5" />
                    <span>{cat.name}</span>
                  </button>
                )
              })}
            </div>

            {/* Search Input Bar */}
            <div className="relative w-full">
              <Input
                ref={searchInputRef}
                placeholder={`Search ${SPOTLIGHT_CATEGORIES.find((c) => c.id === modalSearchCategory)?.name || "media"} by title, name, or keyword...`}
                value={modalSearchQuery}
                onChange={(e) => setModalSearchQuery(e.target.value)}
                className="ps-9 pe-9"
              />
              <div className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-(--color-grey-vibrant)">{isSearching ? <IconLoader2 className="size-4 animate-spin text-primary-vibrant" /> : <IconSearch className="size-4" />}</div>
              {modalSearchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setModalSearchQuery("")
                    setSearchResults([])
                  }}
                  className="absolute inset-y-0 end-2.5 flex cursor-pointer items-center text-(--color-grey-vibrant) hover:text-foreground"
                >
                  <IconX className="size-3.5" />
                </button>
              )}
            </div>

            {/* Results Grid / States */}
            <div className="max-h-[48vh] min-h-[220px] w-full overflow-y-auto pe-1">
              {isSearching && (
                <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 text-center text-xs text-(--color-grey-vibrant)">
                  <IconLoader2 className="size-6 animate-spin text-primary-vibrant" />
                  <span>{t("spotlightSearching")}</span>
                </div>
              )}

              {!isSearching && searchResults.length > 0 && (
                <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {searchResults.map((result) => {
                    const title = result.titlePrimary || result.namePrimary || result.name || result.title || "Item"
                    const subtitle =
                      result.titleSecondary ||
                      result.nameSecondary ||
                      result.nameNative ||
                      result.titleNative ||
                      (result.seasonYear ? `${result.seasonSeason ? result.seasonSeason + " " : ""}${result.seasonYear}` : null) ||
                      (result.releaseDateYear ? String(result.releaseDateYear) : null) ||
                      (result.startDateYear ? String(result.startDateYear) : null) ||
                      (result.releaseYear ? String(result.releaseYear) : null) ||
                      (result.publishedYear ? String(result.publishedYear) : null) ||
                      (Array.isArray(result.primaryOccupations) ? result.primaryOccupations.slice(0, 2).join(", ") : null) ||
                      (Array.isArray(result.platforms) ? result.platforms.slice(0, 3).join(", ") : null) ||
                      ""
                    const cover = result.coverImage || result.image || result.cover || null
                    const format = result.format || result.mediaType || result.type || null

                    return (
                      <button
                        key={result.id}
                        type="button"
                        onClick={() => handleSelectResult(result)}
                        className="group flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-border/50 bg-(--surface)/60 p-2.5 text-start transition-all hover:border-primary/50 hover:bg-primary-vibrant/5 hover:shadow-xs"
                      >
                        <div className="relative aspect-[3/4] size-12 shrink-0 overflow-hidden rounded-xl border border-border/50 bg-(--accent)/40 shadow-2xs">
                          {cover ? (
                            <Image src={cover} alt={title} fill sizes="48px" unoptimized className="object-cover transition-transform duration-200 group-hover:scale-105" />
                          ) : (
                            <div className="flex size-full items-center justify-center text-[10px] text-(--color-grey-vibrant)">{tUi("noImg")}</div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <h5 className="truncate font-heading text-xs font-bold text-foreground group-hover:text-primary-vibrant">{title}</h5>
                            {format && (
                              <Badge variant="secondary">
                                {format}
                              </Badge>
                            )}
                          </div>
                          {subtitle && <p className="mt-0.5 truncate text-[11px] text-(--color-grey-vibrant)">{subtitle}</p>}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}

              {!isSearching && modalSearchQuery.trim().length >= 3 && searchResults.length === 0 && (
                <div className="flex min-h-[200px] flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 p-6 text-center text-xs text-(--color-grey-vibrant)">
                  <IconSearch className="mb-2 size-6 opacity-40" />
                  <span>
                    No matches found for &ldquo;{modalSearchQuery}&rdquo; in {modalSearchCategory}
                  </span>
                </div>
              )}

              {!isSearching && modalSearchQuery.trim().length < 3 && (
                <div className="flex min-h-[200px] flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 p-6 text-center text-xs text-(--color-grey-vibrant)">
                  <IconSearch className="mb-2 size-6 text-primary-vibrant/60" />
                  <span>Type at least 3 characters to search the {modalSearchCategory} database</span>
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
