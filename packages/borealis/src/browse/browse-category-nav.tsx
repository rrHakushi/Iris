"use client"

import React, { useRef, useEffect } from "react"
import { useTranslations } from "next-intl"
import {
  IconTheater,
  IconBook,
  IconMovie,
  IconDeviceTv,
  IconDeviceGamepad,
  IconBook2,
  IconMusic,
  IconUser,
  IconUsers,
  IconBuildingStore,
  IconCategory,
} from "@NamelessLiberty/hephaestus/icons"
import { Button, cn } from "@NamelessLiberty/hephaestus"
import { type BrowseCategory, BROWSE_CATEGORIES } from "@NamelessLiberty/borealis/lib/browse-history"

const CATEGORY_ICONS: Record<BrowseCategory, React.ComponentType<{ className?: string }>> = {
  anime: IconTheater,
  manga: IconBook,
  movies: IconMovie,
  tv: IconDeviceTv,
  games: IconDeviceGamepad,
  books: IconBook2,
  music: IconMusic,
  characters: IconUser,
  people: IconUsers,
  studios: IconBuildingStore,
  other: IconCategory,
}

interface BrowseCategoryNavProps {
  activeCategory: BrowseCategory
  onSelectCategory: (category: BrowseCategory) => void
  className?: string
}

export function getCategoryLabel(cat: BrowseCategory, t: (key: string) => string): string {
  switch (cat) {
    case "anime":
      return t("categories.anime")
    case "manga":
      return t("categories.manga")
    case "movies":
      return t("categories.movies")
    case "tv":
      return t("categories.tv")
    case "games":
      return t("categories.games")
    case "books":
      return t("categories.books")
    case "music":
      return t("categories.music")
    case "characters":
      return t("categories.characters")
    case "people":
      return t("categories.people")
    case "studios":
      return t("categories.studios")
    case "other":
      return t("categories.other")
  }
}

export function BrowseCategoryNav({ activeCategory, onSelectCategory, className }: BrowseCategoryNavProps) {
  const t = useTranslations("browse")
  const containerRef = useRef<HTMLDivElement>(null)
  const activeBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (activeBtnRef.current && containerRef.current) {
      const container = containerRef.current
      const btn = activeBtnRef.current
      const targetScroll = btn.offsetLeft - container.offsetWidth / 2 + btn.offsetWidth / 2
      container.scrollTo({
        left: Math.max(0, targetScroll),
        behavior: "smooth",
      })
    }
  }, [activeCategory])

  return (
    <nav aria-label={t("title")} className={cn("relative flex items-center justify-center overflow-hidden", className)}>
      <div
        ref={containerRef}
        role="tablist"
        aria-orientation="horizontal"
        className="no-scrollbar flex w-full items-center overflow-x-auto py-0.5"
      >
        <div className="mx-auto flex w-max items-center gap-1.5">
          {BROWSE_CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICONS[cat.key]
          const isActive = activeCategory === cat.key

          return (
            <Button
              key={cat.key}
              ref={isActive ? activeBtnRef : null}
              type="button"
              variant={isActive ? "primary" : "outline"}
              size="s"
              borderRadius="xl"
              startIcon={<Icon className="size-3.5" aria-hidden="true" />}
              aria-current={isActive ? "page" : undefined}
              id={`tab-${cat.key}`}
              onClick={() => onSelectCategory(cat.key)}
              onKeyDown={(e) => {
                const tabs = BROWSE_CATEGORIES.map((c) => c.key)
                const currentIndex = tabs.indexOf(activeCategory)
                if (e.key === "ArrowRight") {
                  e.preventDefault()
                  const nextIndex = (currentIndex + 1) % tabs.length
                  onSelectCategory(tabs[nextIndex]!)
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault()
                  const prevIndex = (currentIndex - 1 + tabs.length) % tabs.length
                  onSelectCategory(tabs[prevIndex]!)
                }
              }}
              className={cn(
                "shrink-0 rounded-full text-xs",
                !isActive && "bg-(--background)/60 text-muted-foreground hover:text-(--foreground)"
              )}
            >
              {getCategoryLabel(cat.key, t)}
            </Button>
          )
        })}
        </div>
      </div>
    </nav>
  )
}
