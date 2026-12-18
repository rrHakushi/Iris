"use client"

import React, { useMemo } from "react"
import { useTranslations } from "next-intl"
import { Badge, Card, cn } from "@NamelessLiberty/hephaestus"
import { CalendarItemCard } from "./calendar-item-card"
import type { CalendarItem } from "./calendar-types"
import { getWeekDays, getItemDateKey } from "./calendar-utils"

interface CalendarWeekViewProps {
  currentDate: Date
  items: CalendarItem[]
  titlePreference?: "primary" | "secondary" | "native"
}

export function CalendarWeekView({ currentDate, items, titlePreference }: CalendarWeekViewProps) {
  const t = useTranslations("borealis.calendar")
  const days = useMemo(() => getWeekDays(currentDate), [currentDate])

  const itemsByDate = useMemo(() => {
    const map = new Map<string, CalendarItem[]>()
    for (const item of items) {
      const dateKey = getItemDateKey(item.releaseDate)
      if (!dateKey) continue
      const existing = map.get(dateKey) || []
      existing.push(item)
      map.set(dateKey, existing)
    }
    return map
  }, [items])

  return (
    <div className="gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 grid flex-1 grid-cols-1 overflow-x-auto">
      {days.map((day) => {
        const dayItems = itemsByDate.get(day.dateKey) || []
        const weekdayName = day.date.toLocaleDateString(undefined, {
          weekday: "short",
        })

        return (
          <Card key={day.dateKey} className={cn("gap-2.5 p-3 shadow-2xs transition-colors", day.isToday && "border-(--color-primary-vibrant)/50 bg-(--color-primary-vibrant)/5")}>
            {/* Column Header */}
            <div className="pb-2 flex items-center justify-between border-b border-(--border)">
              <div className="gap-2 flex items-center">
                <span className={cn("size-7 text-xs font-bold flex items-center justify-center rounded-full", day.isToday ? "text-white shadow-2xs bg-(--color-primary-vibrant)" : "bg-(--accent) text-(--foreground)")}>
                  {day.date.getDate()}
                </span>
                <span className="text-xs font-semibold text-(--color-grey-vibrant)">{weekdayName}</span>
              </div>

              {dayItems.length > 0 && (
                <Badge variant="secondary" size="xs" className="font-semibold">
                  {dayItems.length}
                </Badge>
              )}
            </div>

            {/* Column Items */}
            <div className="gap-2 flex flex-1 flex-col">
              {dayItems.length > 0 ? (
                dayItems.map((item) => <CalendarItemCard key={item.id} item={item} variant="detailed" titlePreference={titlePreference} />)
              ) : (
                <div className="py-8 text-xs flex flex-1 items-center justify-center text-center text-(--color-grey-vibrant)/70 select-none">{t("noReleases")}</div>
              )}
            </div>
          </Card>
        )
      })}
    </div>
  )
}
