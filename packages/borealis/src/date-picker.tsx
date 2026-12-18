"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { parseDate, type CalendarDate, getLocalTimeZone, today } from "@internationalized/date"
import { IconCalendar, IconX } from "@NamelessLiberty/hephaestus/icons"
import { Calendar, Popover, PopoverContent, PopoverTrigger, cn } from "@NamelessLiberty/hephaestus"

export interface BorealisDatePickerProps {
  value?: string | null
  onChange: (value: string | null) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  ariaLabel?: string
  align?: "start" | "end"
  minValue?: string | null
  maxValue?: string | null
}

function formatDateToYmd(val: any): string {
  if (!val) return ""
  if (typeof val === "string") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val
    const d = new Date(val)
    if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10)
    return ""
  }
  if (val instanceof Date && !isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10)
  }
  return ""
}

export function BorealisDatePicker({ value, onChange, placeholder, className = "", disabled = false, ariaLabel, align = "start", minValue, maxValue }: BorealisDatePickerProps) {
  const t = useTranslations("borealis.common")
  const resolvedPlaceholder = placeholder ?? t("pickDate")
  const resolvedAriaLabel = ariaLabel ?? t("datePicker")
  const date = React.useMemo<CalendarDate | null>(() => {
    if (!value) return null
    try {
      const ymd = formatDateToYmd(value)
      return ymd ? parseDate(ymd) : null
    } catch {
      return null
    }
  }, [value])

  const minDate = React.useMemo<CalendarDate | null>(() => {
    if (!minValue) return null
    try {
      const ymd = formatDateToYmd(minValue)
      return ymd ? parseDate(ymd) : null
    } catch {
      return null
    }
  }, [minValue])

  const maxDate = React.useMemo<CalendarDate | null>(() => {
    if (!maxValue) return null
    try {
      const ymd = formatDateToYmd(maxValue)
      return ymd ? parseDate(ymd) : null
    } catch {
      return null
    }
  }, [maxValue])

  const [open, setOpen] = React.useState(false)

  const handleSelect = (newDate: CalendarDate | null, close?: () => void) => {
    if (newDate) {
      if (minDate && newDate.compare(minDate) < 0) return
      if (maxDate && newDate.compare(maxDate) > 0) return
      onChange(newDate.toString())
    } else {
      onChange(null)
    }
    if (close) close()
  }

  const isTodayDisabled = React.useMemo(() => {
    const todayDate = today(getLocalTimeZone())
    if (minDate && todayDate.compare(minDate) < 0) return true
    if (maxDate && todayDate.compare(maxDate) > 0) return true
    return false
  }, [minDate, maxDate])

  const handleSetToday = (close?: () => void) => {
    if (isTodayDisabled) return
    const todayDate = today(getLocalTimeZone())
    onChange(todayDate.toString())
    if (close) close()
  }

  const formattedDisplay = React.useMemo(() => {
    if (!date) return ""
    try {
      return date.toDate(getLocalTimeZone()).toLocaleDateString(undefined, {
        dateStyle: "medium",
      })
    } catch {
      return date.toString()
    }
  }, [date])

  const selectedJsDate = React.useMemo<Date | undefined>(() => {
    if (!date) return undefined
    try {
      return date.toDate(getLocalTimeZone())
    } catch {
      return undefined
    }
  }, [date])

  const minJsDate = React.useMemo<Date | undefined>(() => {
    if (!minDate) return undefined
    try {
      return minDate.toDate(getLocalTimeZone())
    } catch {
      return undefined
    }
  }, [minDate])

  const maxJsDate = React.useMemo<Date | undefined>(() => {
    if (!maxDate) return undefined
    try {
      return maxDate.toDate(getLocalTimeZone())
    } catch {
      return undefined
    }
  }, [maxDate])

  const handleCalendarSelect = (val: Date | { from?: Date; to?: Date } | Date[] | undefined) => {
    const picked = val instanceof Date ? val : undefined
    if (!picked) {
      onChange(null)
      setOpen(false)
      return
    }
    const ymd = `${picked.getFullYear()}-${String(picked.getMonth() + 1).padStart(2, "0")}-${String(picked.getDate()).padStart(2, "0")}`
    onChange(ymd)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        variant="ghost"
        disabled={disabled}
        aria-label={resolvedAriaLabel}
        className={cn(
          "h-8 px-2 py-1 text-xs font-normal text-white backdrop-blur-md hover:border-zinc-500 hover:bg-zinc-900/80 focus-visible:ring-primary relative flex w-full cursor-pointer items-center justify-between rounded-lg border border-frost bg-frost/80 transition-colors focus-visible:ring-1 focus-visible:outline-none",
          disabled && "cursor-not-allowed opacity-50",
          className
        )}
      >
        <div className="min-w-0 gap-1.5 flex items-center truncate">
          <IconCalendar className="size-3.5 text-zinc-400 shrink-0" />
          <span className={cn("truncate font-mono text-[11px]", formattedDisplay ? "font-medium text-white" : "text-zinc-500")}>{formattedDisplay || resolvedPlaceholder}</span>
        </div>

        {value ? (
          <span
            role="button"
            tabIndex={0}
            onPointerDown={(e) => {
              e.stopPropagation()
            }}
            onClick={(e) => {
              e.stopPropagation()
              onChange(null)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.stopPropagation()
                onChange(null)
              }
            }}
            className="p-0.5 text-zinc-400 hover:text-white cursor-pointer transition-colors"
            aria-label={t("clearDate")}
          >
            <IconX className="size-3" />
          </span>
        ) : null}
      </PopoverTrigger>

      <PopoverContent side="bottom" align={align} className="gap-0 rounded-xl p-0 text-zinc-100 shadow-2xl backdrop-blur-2xl z-[10000] w-auto overflow-hidden border border-frost bg-frost">
        <div className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-y-auto outline-none">
          <Calendar mode="single" selected={selectedJsDate} defaultMonth={selectedJsDate} minDate={minJsDate} maxDate={maxJsDate} onSelect={handleCalendarSelect} className="p-3 border-0 bg-transparent shadow-none" />
          <div className="px-3 py-2 text-xs flex items-center justify-between border-t border-frost/60 bg-frost/40">
            <button
              type="button"
              disabled={isTodayDisabled}
              onClick={() => handleSetToday(() => setOpen(false))}
              className={cn("font-medium cursor-pointer text-[11px] text-primary-vibrant transition-colors hover:underline", isTodayDisabled && "cursor-not-allowed opacity-40 hover:no-underline")}
            >
              {t("today")}
            </button>
            <button
              type="button"
              onClick={() => {
                onChange(null)
                setOpen(false)
              }}
              className="text-zinc-400 hover:text-red-400 cursor-pointer text-[11px] transition-colors"
            >
              {t("clear")}
            </button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export { BorealisDatePicker as DatePicker, type BorealisDatePickerProps as DatePickerProps }
