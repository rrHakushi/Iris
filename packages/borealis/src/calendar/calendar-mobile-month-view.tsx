"use client"

import React, { useState, useMemo, useEffect } from "react"
import { useTranslations } from "next-intl"
import { IconCalendar, IconCalendarEvent, IconChevronLeft, IconChevronRight } from "@NamelessLiberty/hephaestus/icons"
import { Badge, Button, ButtonGroup, Card, cn } from "@NamelessLiberty/hephaestus"
import { CalendarItemCard } from "./calendar-item-card"
import type { CalendarItem } from "./calendar-types"
import { getMonthGridDays, getItemDateKey, toDateKey, isSameDay, getMediaTypeColor } from "./calendar-utils"

interface CalendarMobileMonthViewProps {
  currentDate: Date
  items: CalendarItem[]
  titlePreference?: "primary" | "secondary" | "native"
  onSelectDay?: (date: Date, items: CalendarItem[]) => void
}

const WEEKDAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const

export function CalendarMobileMonthView({ currentDate, items, titlePreference, onSelectDay }: CalendarMobileMonthViewProps) {
  const t = useTranslations("borealis.calendar")
  const today = useMemo(() => new Date(), [])
  const days = useMemo(() => getMonthGridDays(currentDate), [currentDate])

  // Initialize selectedDate to today if today is in the current month; otherwise day 1 of current month
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const isCurrentMonthNow = today.getFullYear() === currentDate.getFullYear() && today.getMonth() === currentDate.getMonth()
    return isCurrentMonthNow ? today : new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
  })

  // When currentDate changes (e.g. from header month arrows), sync selectedDate to that month
  useEffect(() => {
    setSelectedDate((prev) => {
      const isCurrentMonthNow = today.getFullYear() === currentDate.getFullYear() && today.getMonth() === currentDate.getMonth()

      if (isCurrentMonthNow) return today

      const year = currentDate.getFullYear()
      const month = currentDate.getMonth()
      const prevDateNum = prev.getDate()
      const lastDay = new Date(year, month + 1, 0).getDate()
      return new Date(year, month, Math.min(prevDateNum, lastDay))
    })
  }, [currentDate, today])

  // Group items by date key (YYYY-MM-DD)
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

  const selectedDateKey = useMemo(() => toDateKey(selectedDate), [selectedDate])

  const selectedDayItems = useMemo(() => itemsByDate.get(selectedDateKey) || [], [itemsByDate, selectedDateKey])

  const isSelectedToday = useMemo(() => isSameDay(selectedDate, today), [selectedDate, today])

  const selectedFormattedDate = useMemo(() => {
    return selectedDate.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    })
  }, [selectedDate])

  const handleSelectDate = (d: Date) => {
    setSelectedDate(d)
    const dayItems = itemsByDate.get(toDateKey(d)) || []
    onSelectDay?.(d, dayItems)
  }

  const handleJumpToToday = () => {
    handleSelectDate(today)
  }

  const handlePrevDay = () => {
    const prev = new Date(selectedDate)
    prev.setDate(prev.getDate() - 1)
    handleSelectDate(prev)
  }

  const handleNextDay = () => {
    const next = new Date(selectedDate)
    next.setDate(next.getDate() + 1)
    handleSelectDate(next)
  }

  return (
    <div className="gap-4 flex flex-col">
      {/* 1. Mini Month Interactive Matrix */}
      <Card className="gap-0 p-3 shadow-2xs">
        {/* Weekday Row Header */}
        <div className="pb-2 font-semibold grid grid-cols-7 text-center text-[11px] text-(--color-grey-vibrant)">
          {WEEKDAY_KEYS.map((day) => (
            <div key={day}>{t(`weekdays.${day}`)}</div>
          ))}
        </div>

        {/* 7-column Date Grid */}
        <div className="gap-y-1 grid grid-cols-7">
          {days.map((day) => {
            const dayItems = itemsByDate.get(day.dateKey) || []
            const isSelected = isSameDay(day.date, selectedDate)
            const hasReleases = dayItems.length > 0

            // Unique media types on this day for colored indicator dots
            const uniqueTypes = Array.from(new Set(dayItems.map((it) => it.mediaType))).slice(0, 3)

            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => handleSelectDate(day.date)}
                className={cn(
                  "group rounded-2xl p-1 relative flex aspect-square cursor-pointer flex-col items-center justify-center transition-all outline-none",
                  isSelected
                    ? "font-bold text-white shadow-xs bg-(--color-primary-vibrant)"
                    : day.isToday
                      ? "font-bold border border-(--color-primary-vibrant)/50 bg-(--color-primary-vibrant)/10 text-(--color-primary-vibrant)"
                      : day.isCurrentMonth
                        ? "text-(--foreground) hover:bg-(--accent)/60"
                        : "text-(--color-grey-vibrant)/40 hover:bg-(--accent)/30"
                )}
                aria-label={hasReleases ? t("dayWithReleasesAriaLabel", { date: day.date.toDateString(), count: dayItems.length }) : day.date.toDateString()}
              >
                {/* Day Number */}
                <span className="text-xs leading-none">{day.date.getDate()}</span>

                {/* Media Indicator Dots / Count */}
                <div className="mt-1 h-1.5 gap-0.5 flex items-center justify-center">
                  {isSelected
                    ? hasReleases && <span className="size-1 bg-white rounded-full" />
                    : hasReleases
                      ? uniqueTypes.map((type) => {
                          const color = getMediaTypeColor(type)
                          return <span key={type} className={cn("size-1 rounded-full", color.dot)} />
                        })
                      : null}
                </div>
              </button>
            )
          })}
        </div>
      </Card>

      {/* 2. Selected Day Schedule Section */}
      <div className="gap-3 flex flex-col">
        {/* Day Schedule Header */}
        <Card className="gap-2 px-3.5 py-2.5 shadow-2xs flex-row items-center justify-between">
          <div className="gap-2 flex items-center">
            <h3 className="text-sm font-bold text-(--foreground)">{isSelectedToday ? t("today") : selectedFormattedDate}</h3>
            {isSelectedToday && <span className="text-xs font-normal text-(--color-grey-vibrant)">({selectedFormattedDate})</span>}
            <Badge variant={selectedDayItems.length > 0 ? "primary" : "secondary"} size="xs" className="font-mono">
              {selectedDayItems.length}
            </Badge>
          </div>

          <div className="gap-1 flex items-center">
            {!isSelectedToday && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={handleJumpToToday}
                startIcon={<IconCalendar className="size-3" />}
                className="text-(--color-primary-vibrant) hover:bg-(--color-primary-vibrant)/10 hover:text-(--color-primary-vibrant)"
              >
                {t("today")}
              </Button>
            )}
            <ButtonGroup size="s" attached>
              <Button type="button" variant="outline" iconOnly onClick={handlePrevDay} aria-label={t("prevDay")}>
                <IconChevronLeft className="size-3.5" />
              </Button>
              <Button type="button" variant="outline" iconOnly onClick={handleNextDay} aria-label={t("nextDay")}>
                <IconChevronRight className="size-3.5" />
              </Button>
            </ButtonGroup>
          </div>
        </Card>

        {/* Selected Day Releases List */}
        {selectedDayItems.length > 0 ? (
          <div className="gap-2 flex flex-col">
            {selectedDayItems.map((item) => (
              <CalendarItemCard key={item.id} item={item} variant="agenda" titlePreference={titlePreference} />
            ))}
          </div>
        ) : (
          <div className="gap-2 rounded-3xl p-8 flex flex-col items-center justify-center border border-dashed border-(--border) bg-(--surface)/40 text-center">
            <div className="size-10 rounded-2xl flex items-center justify-center bg-(--accent) text-(--color-grey-vibrant)">
              <IconCalendarEvent className="size-5" />
            </div>
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-(--foreground)">{t("noReleasesOnDay")}</p>
              <p className="text-[11px] text-(--color-grey-vibrant)">{t("noReleasesOnDayDesc")}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
