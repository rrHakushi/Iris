"use client"

import React, { useState, useEffect, useRef, useTransition, useCallback } from "react"
import { useTranslations } from "next-intl"
import { useSearchParams, useRouter, usePathname } from "next/navigation"
import { IconMusic, IconDisc } from "@NamelessLiberty/hephaestus/icons"
import { Button, ButtonGroup, Card } from "@NamelessLiberty/hephaestus"
import { type BrowseCategory, type VisitedMediaItem, BROWSE_CATEGORIES } from "@NamelessLiberty/borealis/lib/browse-history"
import { useBrowseHistory } from "@NamelessLiberty/borealis/hooks/use-browse-history"
import { searchCategoryMedia } from "@NamelessLiberty/borealis/lib/browse-search"
import { BrowseCategoryNav, getCategoryLabel } from "./browse-category-nav"
import { BrowseSearchBar } from "./browse-search-bar"
import { BrowseRecentQueries } from "./browse-recent-queries"
import { BrowseVisitedGrid } from "./browse-visited-grid"
import { BrowseSearchResults, type SearchResultItem } from "./browse-search-results"
import { useUser } from "@NamelessLiberty/eleuthia/context/user-context"
import { getMediaPreferences } from "@NamelessLiberty/shared"

type MusicBrowseType = "all" | "tracks" | "albums"

export function BrowsePageClient() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const rawUrlCategory = (searchParams.get("category") || "").toLowerCase()
  const matchedCategory = BROWSE_CATEGORIES.find((c) => c.key.toLowerCase() === rawUrlCategory)?.key
  const initialCategory: BrowseCategory = matchedCategory ?? "anime"
  const initialQuery = searchParams.get("q") || ""

  const urlType = searchParams.get("type") as MusicBrowseType | null
  const initialMusicType: MusicBrowseType = urlType === "tracks" || urlType === "albums" ? urlType : "all"

  const [activeCategory, setActiveCategory] = useState<BrowseCategory>(initialCategory)
  const [musicType, setMusicType] = useState<MusicBrowseType>(initialMusicType)

  const { user } = useUser()
  const mediaTitlePreference = getMediaPreferences(user?.customization).title || "primary"

  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery.trim())
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isSearchingExternal, setIsSearchingExternal] = useState(false)
  const [hasSearchedExternal, setHasSearchedExternal] = useState(false)
  const [, startTransition] = useTransition()

  const { isLoaded, getCategoryHistory, addQuery, addVisit, removeQuery, removeVisit, clearCategory, clearAll } = useBrowseHistory()

  const currentCategoryHistory = getCategoryHistory(activeCategory)
  const t = useTranslations("browse")
  const categoryLabel = getCategoryLabel(activeCategory, t)

  const handleSelectCategory = useCallback(
    (category: BrowseCategory) => {
      if (category === activeCategory) return
      setActiveCategory(category)
      setSearchQuery("")
      setDebouncedQuery("")
      setSearchResults([])
      setMusicType("all")

      const params = new URLSearchParams(searchParams.toString())
      params.set("category", category)
      params.delete("q")
      params.delete("type")
      router.replace(`${pathname}?${params.toString()}`, { scroll: false })
    },
    [activeCategory, pathname, router, searchParams]
  )

  const handleSelectMusicType = useCallback(
    (type: MusicBrowseType) => {
      setMusicType(type)
      const params = new URLSearchParams(searchParams.toString())
      if (type === "all") {
        params.delete("type")
      } else {
        params.set("type", type)
      }
      router.replace(`${pathname}?${params.toString()}`, { scroll: false })
    },
    [pathname, router, searchParams]
  )

  useEffect(() => {
    setHasSearchedExternal(false)
    setIsSearchingExternal(false)
  }, [debouncedQuery])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim())
    }, 500)
    return () => clearTimeout(timer)
  }, [searchQuery])

  useEffect(() => {
    const currentQ = searchParams.get("q") || ""
    if (debouncedQuery !== currentQ) {
      const params = new URLSearchParams(searchParams.toString())
      if (debouncedQuery) {
        params.set("q", debouncedQuery)
      } else {
        params.delete("q")
      }
      router.replace(`${pathname}?${params.toString()}`, { scroll: false })
    }
  }, [debouncedQuery, pathname, router, searchParams])

  useEffect(() => {
    const rawCatParam = (searchParams.get("category") || "").toLowerCase()
    const matchedCat = BROWSE_CATEGORIES.find((c) => c.key.toLowerCase() === rawCatParam)?.key
    const qParam = searchParams.get("q") || ""
    const typeParam = searchParams.get("type") as MusicBrowseType | null

    if (matchedCat) {
      setActiveCategory((prev) => (prev !== matchedCat ? matchedCat : prev))
    }

    if (typeParam === "tracks" || typeParam === "albums") {
      setMusicType(typeParam)
    } else if (!typeParam) {
      setMusicType("all")
    }

    if (qParam !== debouncedQuery) {
      setSearchQuery(qParam)
      setDebouncedQuery(qParam.trim())
    }
  }, [searchParams])

  const abortControllerRef = useRef<AbortController | null>(null)
  const lastSavedQueryRef = useRef<{ category: string; query: string } | null>(null)

  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 2) {
      setSearchResults([])
      setIsSearching(false)
      return
    }

    abortControllerRef.current?.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller

    setIsSearching(true)

    if (lastSavedQueryRef.current?.category !== activeCategory || lastSavedQueryRef.current?.query !== debouncedQuery) {
      lastSavedQueryRef.current = {
        category: activeCategory,
        query: debouncedQuery,
      }
      addQuery(activeCategory, debouncedQuery)
    }

    searchCategoryMedia(activeCategory, debouncedQuery, controller.signal, mediaTitlePreference, activeCategory === "music" ? musicType : undefined)
      .then((items) => {
        startTransition(() => {
          setSearchResults(items)
          setIsSearching(false)
        })
      })
      .catch((err) => {
        if ((err as Error)?.name !== "AbortError") {
          setIsSearching(false)
        }
      })

    return () => {
      controller.abort()
    }
  }, [debouncedQuery, activeCategory, addQuery, mediaTitlePreference, musicType])

  const handleSearchExternal = useCallback(async () => {
    if (!debouncedQuery || debouncedQuery.length < 2 || isSearchingExternal || hasSearchedExternal) {
      return
    }

    setIsSearchingExternal(true)
    try {
      const items = await searchCategoryMedia(
        activeCategory,
        debouncedQuery,
        undefined,
        mediaTitlePreference,
        activeCategory === "music" ? musicType : undefined,
        true
      )

      startTransition(() => {
        setSearchResults((prev) => {
          const existingIds = new Set(prev.map((r) => r.id))
          const newItems = items.filter((item) => !existingIds.has(item.id))
          return [...prev, ...newItems]
        })
        setHasSearchedExternal(true)
        setIsSearchingExternal(false)
      })
    } catch {
      setIsSearchingExternal(false)
    }
  }, [activeCategory, debouncedQuery, isSearchingExternal, hasSearchedExternal, mediaTitlePreference, musicType])

  const handleQuerySelect = (query: string) => {
    setSearchQuery(query)
  }

  const handleClear = useCallback(() => {
    setSearchQuery("")
    setDebouncedQuery("")
    setSearchResults([])
    setHasSearchedExternal(false)
    setIsSearchingExternal(false)
    const params = new URLSearchParams(searchParams.toString())
    params.delete("q")
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }, [pathname, router, searchParams])

  const handleVisit = (item: VisitedMediaItem) => {
    addVisit(activeCategory, item)
  }

  return (
    <div className="flex w-full flex-1 flex-col bg-(--background) text-(--foreground)">
      <main className="mx-auto flex w-full max-w-[84rem] flex-1 flex-col gap-5 px-4 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:px-8">
        <h1 className="sr-only">
          {t("title")} - {categoryLabel}
        </h1>

        {/* Search-first Hephaestus Header Card */}
        <Card variant="primary" size="m" className="gap-3 p-4 sm:p-5">
          <BrowseCategoryNav activeCategory={activeCategory} onSelectCategory={handleSelectCategory} className="w-full" />

          <BrowseSearchBar
            category={activeCategory}
            value={searchQuery}
            onChange={setSearchQuery}
            onClear={handleClear}
            onSwitchCategory={handleSelectCategory}
            isLoading={isSearching}
            showExternalButton={
              !isSearching &&
              debouncedQuery.length >= 2 &&
              ["anime", "manga", "movies", "tv", "games", "books", "music"].includes(activeCategory)
            }
            isSearchingExternal={isSearchingExternal}
            isExternalDisabled={hasSearchedExternal}
            onSearchExternal={handleSearchExternal}
          />

          {activeCategory === "music" && (
            <div className="flex items-center justify-center pt-0.5">
              <ButtonGroup size="xs" attached aria-label={t("filterByType")}>
                <Button variant={musicType === "all" ? "primary" : "outline"} onClick={() => handleSelectMusicType("all")}>
                  {t("all")}
                </Button>
                <Button
                  variant={musicType === "tracks" ? "primary" : "outline"}
                  startIcon={<IconMusic className="size-3.5" aria-hidden="true" />}
                  onClick={() => handleSelectMusicType("tracks")}
                >
                  {t("tracks")}
                </Button>
                <Button
                  variant={musicType === "albums" ? "primary" : "outline"}
                  startIcon={<IconDisc className="size-3.5" aria-hidden="true" />}
                  onClick={() => handleSelectMusicType("albums")}
                >
                  {t("albums")}
                </Button>
              </ButtonGroup>
            </div>
          )}

          <BrowseRecentQueries
            queries={isLoaded ? currentCategoryHistory.recentBrowseQueries : []}
            categoryLabel={categoryLabel}
            onSelectQuery={handleQuerySelect}
            onRemoveQuery={(q) => removeQuery(activeCategory, q)}
            onClearCategory={() => clearCategory(activeCategory)}
            onClearAll={clearAll}
            hasVisitedItems={isLoaded && currentCategoryHistory.recentBrowseVisits.length > 0}
          />
        </Card>

        <div className="mx-auto w-full max-w-6xl">
          {debouncedQuery.length >= 2 ? (
            <BrowseSearchResults
              results={searchResults}
              query={debouncedQuery}
              category={activeCategory}
              categoryLabel={categoryLabel}
              isLoading={isSearching}
              onVisit={handleVisit}
              musicType={musicType}
            />
          ) : (
            <BrowseVisitedGrid
              items={isLoaded ? currentCategoryHistory.recentBrowseVisits : []}
              category={activeCategory}
              categoryLabel={categoryLabel}
              onVisit={handleVisit}
              onRemove={(id, type) => removeVisit(activeCategory, id, type)}
              musicType={musicType}
            />
          )}
        </div>
      </main>
    </div>
  )
}
