"use client"

import React, { useState } from "react"
import { useTranslations } from "next-intl"
import { MediaStatsTab, CombinedStatsView, type MediaListType } from "@NamelessLiberty/borealis"
import { IconChartBar, IconDeviceTv, IconBook, IconMovie, IconDeviceGamepad } from "@NamelessLiberty/hephaestus/icons"
import { cn } from "@NamelessLiberty/hephaestus"

export interface StatsTabProps {
  username: string
  userId?: string
  isOwner: boolean
}

export type StatsCategoryType = "all" | MediaListType

const STATS_CATEGORIES: Array<{
  id: StatsCategoryType
  icon: React.ComponentType<{ className?: string }>
}> = [
  { id: "all", icon: IconChartBar },
  { id: "anime", icon: IconDeviceTv },
  { id: "manga", icon: IconBook },
  { id: "movie", icon: IconMovie },
  { id: "tv", icon: IconDeviceTv },
  { id: "game", icon: IconDeviceGamepad },
  { id: "book", icon: IconBook },
]

export function StatsTab({ username, userId }: StatsTabProps): React.JSX.Element {
  const t = useTranslations("eleuthia.profile.stats")
  const [selectedType, setSelectedType] = useState<StatsCategoryType>("all")

  return (
    <div className="space-y-6">
      {/* Media Type Switcher Bar */}
      <div className="gap-1.5 rounded-2xl p-3.5 shadow-xs flex flex-wrap items-center border border-(--border)/60 bg-(--surface)/60">
        {STATS_CATEGORIES.map((type) => {
          const Icon = type.icon
          const isSelected = selectedType === type.id
          return (
            <button
              key={type.id}
              type="button"
              onClick={() => setSelectedType(type.id)}
              className={cn(
                "gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold flex cursor-pointer items-center transition-all",
                isSelected
                  ? "font-bold shadow-2xs border border-(--color-primary-vibrant) bg-(--color-primary-vibrant)/15 text-(--color-primary-vibrant)"
                  : "border border-(--border)/50 text-(--color-grey-vibrant) hover:bg-(--accent)/60 hover:text-(--foreground)"
              )}
            >
              <Icon className="size-3.5" />
              <span>{t(`categories.${type.id}`)}</span>
            </button>
          )
        })}
      </div>

      {/* Overarching Combined Stats vs Media-Specific Stats */}
      {selectedType === "all" ? <CombinedStatsView key={`${username}-combined`} username={username} userId={userId} /> : <MediaStatsTab key={`${username}-${selectedType}`} username={username} userId={userId} mediaType={selectedType} />}
    </div>
  )
}
