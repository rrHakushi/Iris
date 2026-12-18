"use client"

import React from "react"
import { BarChart, Bar, XAxis, YAxis, Cell, ResponsiveContainer, Tooltip } from "recharts"
import { Badge, Card } from "@NamelessLiberty/hephaestus"
import { useTranslations } from "next-intl"

export interface ScoreDistributionProps {
  scores: Array<{ score: number; count: number }>
  unratedCount: number
  meanScore: number
}

export function ScoreDistributionChart({ scores, unratedCount, meanScore }: ScoreDistributionProps): React.JSX.Element {
  const t = useTranslations("borealis.stats")
  const totalScored = scores.reduce((sum, s) => sum + s.count, 0)
  const maxCount = Math.max(...scores.map((s) => s.count), 1)

  return (
    <Card className="gap-4 p-5 shadow-xs transition-all">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-sm font-semibold tracking-wide text-(--foreground) uppercase">{t("scoreDistribution")}</h3>

        <div className="flex items-center gap-1.5">
          {meanScore > 0 && (
            <Badge variant="secondary">
              {meanScore.toFixed(1)} avg
            </Badge>
          )}
          {unratedCount > 0 && (
            <Badge variant="secondary">
              {unratedCount.toLocaleString()} unrated
            </Badge>
          )}
        </div>
      </div>

      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={scores} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <XAxis dataKey="score" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--color-grey-vibrant)" }} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--color-grey-vibrant)" }} allowDecimals={false} />
            <Tooltip
              cursor={{ fill: "var(--accent)", opacity: 0.2 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const count = Number(payload[0]?.value ?? 0)
                const score = payload[0]?.payload?.score
                const pct = totalScored > 0 ? Math.round((count / totalScored) * 1000) / 10 : 0
                return (
                  <div className="rounded-xl border border-(--border) bg-(--surface) px-3 py-2 text-xs shadow-md">
                    <div className="font-semibold text-(--foreground)">Score {score}</div>
                    <div className="flex items-center gap-2 text-(--color-grey-vibrant)">
                      <span className="font-semibold text-(--foreground)">{count.toLocaleString()} titles</span>
                      <span>({pct}%)</span>
                    </div>
                  </div>
                )
              }}
            />
            <Bar dataKey="count" radius={[6, 6, 0, 0]}>
              {scores.map((entry) => {
                const isMax = entry.count === maxCount && entry.count > 0
                return <Cell key={`cell-${entry.score}`} fill="var(--color-primary-vibrant)" fillOpacity={entry.count > 0 ? (isMax ? 1 : 0.65) : 0.15} />
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
