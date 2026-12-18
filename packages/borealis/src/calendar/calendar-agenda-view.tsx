"use client"

import React, { useMemo } from "react"
import { useTranslations } from "next-intl"
import { IconCalendarEvent } from "@NamelessLiberty/hephaestus/icons"
import { Badge } from "@NamelessLiberty/hephaestus"
import { CalendarItemCard } from "./calendar-item-card"
import type { CalendarItem } from "./calendar-types"
import { isSameDay, getItemDate, getItemDateKey } from "./calendar-utils"

interface CalendarAgendaViewProps {
  items: CalendarItem[]
  titlePreference?: "primary" | "secondary" | "native"
}

export function CalendarAgendaView({ items, titlePreference }: CalendarAgendaViewProps) {
  const t = useTranslations("borealis.calendar")
  const today = useMemo(() => new Date(), [])

  // Group items by date string (YYYY-MM-DD)
  const groupedByDate = useMemo(() => {
    const map = new Map<string, { date: Date; items: CalendarItem[] }>()
    for (const item of items) {
      const dateKey = getItemDateKey(item.releaseDate)
      if (!dateKey) continue
      const existing = map.get(dateKey)
      if (existing) {
        existing.items.push(item)
      } else {
        map.set(dateKey, {
          date: getItemDate(item.releaseDate),
          items: [item],
        })
      }
    }
    return Array.from(map.values()).sort((a, b) => a.date.getTime() - b.date.getTime())
  }, [items])

  if (groupedByDate.length === 0) {
    return (
      <div className="gap-3 rounded-3xl p-12 flex flex-1 flex-col items-center justify-center border border-dashed border-(--border) text-center">
        <div className="size-12 rounded-2xl flex items-center justify-center bg-(--accent) text-(--color-grey-vibrant)">
          <IconCalendarEvent className="size-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-(--foreground)">{t("noReleasesScheduled")}</h3>
          <p className="text-xs text-(--color-grey-vibrant)">{t("noReleasesScheduledDesc")}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="gap-6 flex flex-1 flex-col">
      {groupedByDate.map(({ date, items: groupItems }) => {
        const isCurrentDay = isSameDay(date, today)
        const dateString = date.toLocaleDateString(undefined, {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        })

        return (
          <div key={date.toISOString()} className="gap-2.5 flex flex-col">
            {/* Date Section Header */}
            <div className="gap-2.5 flex items-center">
              <h3 className="text-sm font-bold text-(--foreground)">{dateString}</h3>
              {isCurrentDay && <Badge>{t("today")}</Badge>}
              <span className="text-xs text-(--color-grey-vibrant)">({groupItems.length})</span>
            </div>

            {/* List of items */}
            <div className="gap-2 flex flex-col">
              {groupItems.map((item) => (
                <CalendarItemCard key={item.id} item={item} variant="agenda" titlePreference={titlePreference} />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
