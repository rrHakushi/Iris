"use client"

import React, { memo } from "react"
import { useTranslations } from "next-intl"
import { IconWorld, IconPhoto, IconPlayerPlay, IconNews, IconMap, IconMusic, IconCode, IconAtom, IconFolder, IconUsers } from "@NamelessLiberty/hephaestus/icons"
import { Button, cn } from "@NamelessLiberty/hephaestus"
import type { SearchCategoryItem } from "./types"

export const CATEGORIES: SearchCategoryItem[] = [
  { id: "general", label: "General", icon: IconWorld },
  { id: "images", label: "Images", icon: IconPhoto },
  { id: "videos", label: "Videos", icon: IconPlayerPlay },
  { id: "news", label: "News", icon: IconNews },
  { id: "map", label: "Map", icon: IconMap },
  { id: "music", label: "Music", icon: IconMusic },
  { id: "it", label: "IT", icon: IconCode },
  { id: "science", label: "Science", icon: IconAtom },
  { id: "files", label: "Files", icon: IconFolder },
  { id: "social_media", label: "Social", icon: IconUsers },
]

export interface KiroshiCategoryTabsProps {
  activeCategory: string
  onSelectCategory: (categoryId: string) => void
  className?: string
}

export const KiroshiCategoryTabs = memo(function KiroshiCategoryTabs({ activeCategory, onSelectCategory, className }: KiroshiCategoryTabsProps): React.JSX.Element {
  const t = useTranslations("kiroshi.categoryTabs")

  return (
    <nav aria-label={t("ariaLabel")} className={cn("relative flex items-center justify-center overflow-hidden", className)}>
      <div role="tablist" aria-orientation="horizontal" className="no-scrollbar flex w-full items-center overflow-x-auto py-0.5">
        <div className="mx-auto flex w-max items-center gap-1.5">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon
            const isActive = activeCategory === cat.id
            return (
              <Button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                variant={isActive ? "primary" : "outline"}
                size="s"
                startIcon={<Icon className="size-3.5 shrink-0" aria-hidden="true" />}
                onClick={() => onSelectCategory(cat.id)}
                className={cn(
                  "shrink-0 rounded-full text-xs",
                  !isActive && "bg-(--background)/60 text-(--color-grey-vibrant) hover:text-(--foreground)"
                )}
              >
                {t(cat.id)}
              </Button>
            )
          })}
        </div>
      </div>
    </nav>
  )
})
