"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { Badge, Dialog, DialogContent, DialogHeader, DialogTitle } from "@NamelessLiberty/hephaestus"
import { CalendarItemCard } from "./calendar-item-card"
import type { CalendarItem } from "./calendar-types"

interface CalendarDayDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  date: Date | null
  items: CalendarItem[]
  titlePreference?: "primary" | "secondary" | "native"
}

export function CalendarDayDialog({ open, onOpenChange, date, items, titlePreference }: CalendarDayDialogProps) {
  const t = useTranslations("borealis.calendar")
  if (!date) return null

  const formattedDate = date.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl" className="p-5 sm:p-6 max-h-[85vh]">
        <DialogHeader className="pb-3 border-b border-(--border)">
          <div className="gap-2 pe-8 flex items-center justify-between">
            <DialogTitle className="text-base font-bold sm:text-lg">{formattedDate}</DialogTitle>
            <Badge variant="secondary">{t("releaseCount", { count: items.length })}</Badge>
          </div>
        </DialogHeader>

        <div className="gap-2.5 pe-1 pt-2 flex max-h-[65vh] flex-col overflow-y-auto">
          {items.map((item) => (
            <CalendarItemCard key={item.id} item={item} variant="agenda" titlePreference={titlePreference} onClick={() => onOpenChange(false)} />
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
