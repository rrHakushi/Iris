"use client"

import React, { useState } from "react"
import { Card } from "@NamelessLiberty/hephaestus"
import { cn } from "@NamelessLiberty/hephaestus"
import { Badge } from "@NamelessLiberty/hephaestus"
import { useTranslations } from "next-intl"

export interface MonthlyActivityData {
  year: number
  month: number
  count: number
}

export interface WeeklyActivityData {
  year: number
  week: number
  count: number
}

export interface DayOfWeekData {
  day: number // 0 = Sun, 1 = Mon, ..., 6 = Sat
  name: string
  count: number
  percentage: number
}

interface ActivityHeatmapProps {
  data?: MonthlyActivityData[]
  monthlyData?: MonthlyActivityData[]
  weeklyData?: WeeklyActivityData[]
  dayOfWeekData?: DayOfWeekData[]
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

const ORDERED_DAYS = [
  { day: 1, name: "Monday", short: "Mon" },
  { day: 2, name: "Tuesday", short: "Tue" },
  { day: 3, name: "Wednesday", short: "Wed" },
  { day: 4, name: "Thursday", short: "Thu" },
  { day: 5, name: "Friday", short: "Fri" },
  { day: 6, name: "Saturday", short: "Sat" },
  { day: 0, name: "Sunday", short: "Sun" },
]

export function ActivityHeatmap({ data, monthlyData: propMonthlyData, weeklyData = [], dayOfWeekData = [] }: ActivityHeatmapProps): React.JSX.Element | null {
  const t = useTranslations("borealis.stats")
  const monthlyData = propMonthlyData ?? data ?? []
  const [activeTab, setActiveTab] = useState<"monthly" | "weekly" | "days">("monthly")

  const hasMonthly = monthlyData.length > 0
  const hasWeekly = weeklyData.length > 0
  const hasDaily = dayOfWeekData.length > 0

  if (!hasMonthly && !hasWeekly && !hasDaily) return null

  // Active years for monthly
  const monthlyYears = Array.from(new Set(monthlyData.map((d) => d.year))).sort((a, b) => b - a)
  const currentMonthlyYears = monthlyYears.slice(0, 3)

  // Active years for weekly
  const weeklyYears = Array.from(new Set(weeklyData.map((d) => d.year))).sort((a, b) => b - a)
  const currentWeeklyYears = weeklyYears.slice(0, 3)

  const maxMonthlyCount = Math.max(...monthlyData.map((d) => d.count), 1)
  const maxWeeklyCount = Math.max(...weeklyData.map((d) => d.count), 1)
  const maxDailyCount = Math.max(...dayOfWeekData.map((d) => d.count), 1)

  return (
    <Card className="rounded-2xl p-5 shadow-xs backdrop-blur-xl flex flex-col border border-(--border) bg-(--surface) transition-all hover:border-(--border) hover:bg-(--surface)">
      {/* Header with Title and Mode Switcher */}
      <div className="mb-4 gap-3 flex flex-wrap items-center justify-between">
        <h3 className="text-sm font-semibold tracking-wide font-heading text-(--foreground) uppercase">{activeTab === "monthly" ? "Monthly Activity" : activeTab === "weekly" ? "Weekly Activity" : "Days of the Week"}</h3>

        <div className="gap-1 rounded-xl p-1 backdrop-blur-sm flex items-center border border-(--border)/60 bg-(--surface)/30">
          <button
            type="button"
            onClick={() => setActiveTab("monthly")}
            className={cn("px-2.5 py-1 text-xs font-semibold rounded-lg transition-all", activeTab === "monthly" ? "text-white shadow-xs bg-(--color-primary-vibrant)" : "text-(--color-grey-vibrant) hover:text-(--foreground)")}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("weekly")}
            className={cn("px-2.5 py-1 text-xs font-semibold rounded-lg transition-all", activeTab === "weekly" ? "text-white shadow-xs bg-(--color-primary-vibrant)" : "text-(--color-grey-vibrant) hover:text-(--foreground)")}
          >
            Weekly
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("days")}
            className={cn("px-2.5 py-1 text-xs font-semibold rounded-lg transition-all", activeTab === "days" ? "text-white shadow-xs bg-(--color-primary-vibrant)" : "text-(--color-grey-vibrant) hover:text-(--foreground)")}
          >
            Days of Week
          </button>
        </div>
      </div>

      {/* 1. Monthly Activity View */}
      {activeTab === "monthly" && (
        <div className="space-y-4">
          {currentMonthlyYears.map((year) => {
            const yearData = monthlyData.filter((d) => d.year === year)
            const monthMap: Record<number, number> = {}
            for (const d of yearData) {
              monthMap[d.month] = d.count
            }

            const yearTotal = yearData.reduce((sum, d) => sum + d.count, 0)

            return (
              <div key={year} className="space-y-2">
                <div className="text-xs font-semibold flex items-center justify-between">
                  <span className="font-heading text-(--foreground)">{year}</span>
                  <span className="text-(--color-grey-vibrant)">{yearTotal.toLocaleString()} titles</span>
                </div>

                <div className="gap-2 sm:grid-cols-12 grid grid-cols-6">
                  {MONTH_NAMES.map((name, idx) => {
                    const monthNum = idx + 1
                    const count = monthMap[monthNum] || 0
                    const ratio = count / maxMonthlyCount

                    let intensityClass = "bg-(--accent)/30 text-(--color-grey-vibrant) border-(--border)/30"
                    if (count > 0) {
                      if (ratio > 0.75) {
                        intensityClass = "bg-(--color-primary-vibrant) text-white border-primary shadow-xs font-bold"
                      } else if (ratio > 0.4) {
                        intensityClass = "bg-(--color-primary-vibrant)/70 text-white border-primary/60 font-semibold"
                      } else if (ratio > 0.15) {
                        intensityClass = "bg-(--color-primary-vibrant)/35 text-(--foreground) border-primary/30"
                      } else {
                        intensityClass = "bg-(--color-primary-vibrant)/15 text-(--foreground) border-primary/20"
                      }
                    }

                    return (
                      <div key={name} className={cn("rounded-xl p-2 flex flex-col items-center justify-center border text-center transition-all hover:scale-105", intensityClass)} title={`${name} ${year}: ${count} titles`}>
                        <span className="text-[10px] uppercase">{name}</span>
                        <span className="mt-0.5 text-xs font-heading">{count > 0 ? count : "—"}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* 2. Weekly Activity View */}
      {activeTab === "weekly" && (
        <div className="space-y-6">
          {currentWeeklyYears.length === 0 ? (
            <p className="py-4 text-xs text-center text-(--color-grey-vibrant)">{t("noWeeklyActivity")}</p>
          ) : (
            currentWeeklyYears.map((year) => {
              const yearData = weeklyData.filter((d) => d.year === year)
              const weekMap: Record<number, number> = {}
              for (const d of yearData) {
                weekMap[d.week] = d.count
              }

              const yearTotal = yearData.reduce((sum, d) => sum + d.count, 0)

              const quarters = [
                { label: "Q1", range: "Jan–Mar", start: 1, end: 13 },
                { label: "Q2", range: "Apr–Jun", start: 14, end: 26 },
                { label: "Q3", range: "Jul–Sep", start: 27, end: 39 },
                { label: "Q4", range: "Oct–Dec", start: 40, end: 52 },
              ]

              return (
                <div key={year} className="space-y-3">
                  <div className="text-xs font-semibold flex items-center justify-between">
                    <span className="font-heading text-(--foreground)">{year}</span>
                    <span className="text-(--color-grey-vibrant)">{yearTotal.toLocaleString()} titles</span>
                  </div>

                  <div className="gap-3 sm:grid-cols-2 xl:grid-cols-4 grid grid-cols-1">
                    {quarters.map((q) => {
                      const weeksInQuarter: number[] = []
                      let qTotal = 0
                      for (let w = q.start; w <= q.end; w++) {
                        weeksInQuarter.push(w)
                        qTotal += weekMap[w] || 0
                      }

                      return (
                        <div key={q.label} className="space-y-2 rounded-xl p-3 border border-(--border)/40 bg-(--background)/30">
                          <div className="font-semibold flex items-center justify-between text-[11px] text-(--color-grey-vibrant)">
                            <span>
                              {q.label} <span className="font-normal text-[10px]">({q.range})</span>
                            </span>
                            <span className="tabular-nums">{qTotal.toLocaleString()} titles</span>
                          </div>

                          <div className="gap-1 grid grid-cols-7">
                            {weeksInQuarter.map((weekNum) => {
                              const count = weekMap[weekNum] || 0
                              const ratio = count / maxWeeklyCount

                              let intensityClass = "bg-(--accent)/20 border-(--border)/20 text-(--color-grey-vibrant)/60"
                              if (count > 0) {
                                if (ratio > 0.75) {
                                  intensityClass = "bg-(--color-primary-vibrant) text-white border-primary shadow-xs font-bold"
                                } else if (ratio > 0.4) {
                                  intensityClass = "bg-(--color-primary-vibrant)/70 text-white border-primary/60 font-semibold"
                                } else if (ratio > 0.15) {
                                  intensityClass = "bg-(--color-primary-vibrant)/35 text-(--foreground) border-primary/30"
                                } else {
                                  intensityClass = "bg-(--color-primary-vibrant)/15 text-(--foreground) border-primary/20"
                                }
                              }

                              return (
                                <div
                                  key={weekNum}
                                  className={cn("h-8 flex cursor-default flex-col items-center justify-center rounded-lg border text-center transition-all hover:scale-110", intensityClass)}
                                  title={`Week ${weekNum} (${year}): ${count} titles`}
                                >
                                  <span className="font-mono text-[9px] leading-none">W{weekNum}</span>
                                  {count > 0 ? <span className="mt-0.5 font-semibold font-heading text-[10px] leading-none">{count}</span> : <span className="mt-0.5 text-[8px] leading-none opacity-40">·</span>}
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* 3. Days of the Week View */}
      {activeTab === "days" && (
        <div className="space-y-2.5">
          {dayOfWeekData.length === 0 ? (
            <p className="py-4 text-xs text-center text-(--color-grey-vibrant)">{t("noDailyActivity")}</p>
          ) : (
            ORDERED_DAYS.map((od) => {
              const item = dayOfWeekData.find((d) => d.day === od.day)
              const count = item?.count || 0
              const percentage = item?.percentage || 0
              const isBusiest = count === maxDailyCount && count > 0

              return (
                <div
                  key={od.day}
                  className={cn("gap-1.5 rounded-xl p-3 flex flex-col border border-(--border)/40 bg-(--background)/30 transition-colors hover:border-(--border)/80", isBusiest && "border-primary/40 bg-(--color-primary-vibrant)/5")}
                >
                  <div className="text-xs flex items-center justify-between">
                    <div className="gap-2 flex items-center">
                      <span className="font-semibold text-(--foreground)">{od.name}</span>
                      {isBusiest && (
                        <Badge variant="secondary" className="border-primary/30 py-0 font-semibold rounded-lg bg-(--color-primary-vibrant)/15 text-[10px] text-(--color-primary-vibrant)">
                          Busiest Day
                        </Badge>
                      )}
                    </div>

                    <div className="gap-2 text-xs flex items-center">
                      <span className="font-semibold font-heading text-(--foreground) tabular-nums">
                        {count.toLocaleString()} {count === 1 ? "title" : "titles"}
                      </span>
                      <span className="w-12 text-end text-(--color-grey-vibrant) tabular-nums">{percentage.toFixed(1)}%</span>
                    </div>
                  </div>

                  {/* Visual distribution bar */}
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-(--accent)/40">
                    <div
                      className={cn("h-full rounded-full transition-all duration-500", isBusiest ? "bg-(--color-primary-vibrant)" : "bg-(--color-primary-vibrant)/60")}
                      style={{
                        width: `${Math.min(100, (count / maxDailyCount) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}
    </Card>
  )
}
