"use client"

import React, { useState } from "react"
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts"
import { Button, ButtonGroup, Card } from "@NamelessLiberty/hephaestus"
import { useTranslations } from "next-intl"

export interface YearGraphData {
  year: number
  titles: number
  meanScore: number
  hours: number
}

interface YearTimelineChartProps {
  releaseYears: YearGraphData[]
  activityYears: YearGraphData[]
  mediaType: string
}

type TimelineMetric = "titles" | "hours" | "meanScore"

export function YearTimelineChart({ releaseYears, activityYears, mediaType }: YearTimelineChartProps): React.JSX.Element {
  const t = useTranslations("borealis.stats")
  const [activeMode, setActiveMode] = useState<"release" | "activity">("activity")
  const [activeMetric, setActiveMetric] = useState<TimelineMetric>("titles")

  const isReading = mediaType === "manga" || mediaType === "book"
  const activityLabel = isReading ? "Read Year" : "Watch Year"
  const activeData = activeMode === "activity" ? activityYears : releaseYears

  return (
    <Card className="gap-4 p-5 shadow-xs transition-all">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-sm font-semibold tracking-wide text-(--foreground) uppercase">
          {activeMode === "activity" ? `${activityLabel} Timeline` : "Release Year Timeline"}
        </h3>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Metric Selector Pills */}
          <ButtonGroup size="xs" attached>
            <Button type="button" variant={activeMetric === "titles" ? "primary" : "outline"} onClick={() => setActiveMetric("titles")}>
              Titles
            </Button>
            <Button type="button" variant={activeMetric === "hours" ? "primary" : "outline"} onClick={() => setActiveMetric("hours")}>
              Hours
            </Button>
            <Button type="button" variant={activeMetric === "meanScore" ? "primary" : "outline"} onClick={() => setActiveMetric("meanScore")}>
              Score
            </Button>
          </ButtonGroup>

          {/* Mode Switcher Pills */}
          <ButtonGroup size="xs" attached>
            <Button type="button" variant={activeMode === "activity" ? "primary" : "outline"} onClick={() => setActiveMode("activity")}>
              {activityLabel}
            </Button>
            <Button type="button" variant={activeMode === "release" ? "primary" : "outline"} onClick={() => setActiveMode("release")}>
              Release Year
            </Button>
          </ButtonGroup>
        </div>
      </div>

      <div className="w-full">
        {activeData.length === 0 ? (
          <div className="flex h-56 w-full items-center justify-center text-xs text-(--color-grey-vibrant)">{t("noYearData")}</div>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="year" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--color-grey-vibrant)" }} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "var(--color-grey-vibrant)" }}
                  allowDecimals={activeMetric !== "titles"}
                  domain={activeMetric === "meanScore" ? [0, 10] : [0, "auto"]}
                />
                <Tooltip
                  cursor={{ fill: "var(--accent)", opacity: 0.2 }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const data = payload[0]?.payload as YearGraphData | undefined
                    if (!data) return null
                    return (
                      <div className="flex flex-col gap-1 rounded-xl border border-(--border) bg-(--surface) px-3 py-2 text-xs shadow-md">
                        <div className="font-semibold text-(--foreground)">{data.year}</div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-(--color-grey-vibrant)">{t("titlesLabel")}</span>
                          <span className="font-semibold text-(--foreground)">{data.titles.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-(--color-grey-vibrant)">{t("hoursLabel")}</span>
                          <span className="font-semibold text-(--foreground)">{data.hours}h</span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-(--color-grey-vibrant)">{t("meanScoreLabel")}</span>
                          <span className="font-semibold text-(--foreground)">{data.meanScore > 0 ? data.meanScore.toFixed(1) : "—"}</span>
                        </div>
                      </div>
                    )
                  }}
                />
                <Bar dataKey={activeMetric} fill="var(--color-primary-vibrant)" fillOpacity={0.85} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </Card>
  )
}
