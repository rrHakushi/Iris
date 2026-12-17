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
    <div className="grid flex-1 grid-cols-1 gap-3 overflow-x-auto sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7">
      {days.map((day) => {
        const dayItems = itemsByDate.get(day.dateKey) || []
        const weekdayName = day.date.toLocaleDateString(undefined, {
          weekday: "short",
        })

        return (
          <Card
            key={day.dateKey}
            className={cn("gap-2.5 p-3 shadow-2xs transition-colors", day.isToday && "border-(--color-primary-vibrant)/50 bg-(--color-primary-vibrant)/5")}
          >
            {/* Column Header */}
            <div className="flex items-center justify-between border-b border-(--border) pb-2">
              <div className="flex items-center gap-2">
                <span className={cn("flex size-7 items-center justify-center rounded-full text-xs font-bold", day.isToday ? "bg-(--color-primary-vibrant) text-white shadow-2xs" : "bg-(--accent) text-(--foreground)")}>{day.date.getDate()}</span>
                <span className="text-xs font-semibold text-(--color-grey-vibrant)">{weekdayName}</span>
              </div>

              {dayItems.length > 0 && (
                <Badge variant="secondary" size="xs" className="font-semibold">
                  {dayItems.length}
                </Badge>
              )}
            </div>

            {/* Column Items */}
            <div className="flex flex-1 flex-col gap-2">
              {dayItems.length > 0 ? (
                dayItems.map((item) => <CalendarItemCard key={item.id} item={item} variant="detailed" titlePreference={titlePreference} />)
              ) : (
                <div className="flex flex-1 items-center justify-center py-8 text-center text-xs text-(--color-grey-vibrant)/70 select-none">{t("noReleases")}</div>
              )}
            </div>
          </Card>
        )
      })}
    </div>
  )
}
