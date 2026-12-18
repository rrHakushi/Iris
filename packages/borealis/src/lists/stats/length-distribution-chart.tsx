"use client"

import React from "react"
import { Card } from "@NamelessLiberty/hephaestus"
import { Progress } from "@NamelessLiberty/hephaestus"
export interface LengthBucketItem {
  label: string
  count: number
  description: string
}

interface LengthDistributionChartProps {
  buckets: LengthBucketItem[]
  mediaType: string
}

export function LengthDistributionChart({ buckets, mediaType }: LengthDistributionChartProps): React.JSX.Element | null {
  if (!buckets || buckets.length === 0) return null

  const total = buckets.reduce((sum, b) => sum + b.count, 0)
  const getHeader = () => {
    switch (mediaType) {
      case "anime":
      case "tv":
        return "Episode Count Distribution"
      case "manga":
        return "Chapter Count Distribution"
      case "movie":
        return "Runtime Distribution"
      case "game":
        return "Playtime Length Distribution"
      case "book":
        return "Book Length Distribution"
      default:
        return "Series Length Distribution"
    }
  }

  return (
    <Card className="rounded-2xl p-5 shadow-xs backdrop-blur-xl flex flex-col border border-(--border) bg-(--surface) transition-all hover:border-(--border) hover:bg-(--surface)">
      <h3 className="mb-4 text-sm font-semibold tracking-wide font-heading text-(--foreground) uppercase">{getHeader()}</h3>

      <div className="gap-3 sm:grid-cols-2 lg:grid-cols-4 grid grid-cols-1">
        {buckets.map((b) => {
          const pct = total > 0 ? Math.round((b.count / total) * 1000) / 10 : 0
          return (
            <div key={b.label} className="rounded-xl p-3.5 flex flex-col justify-between border border-(--border)/50 bg-(--background)/40 transition-colors hover:border-(--border)/80">
              <div>
                <span className="text-xs font-semibold text-(--foreground)">{b.label}</span>
                <div className="mt-1 gap-1.5 flex items-baseline">
                  <span className="text-xl font-bold font-heading text-(--color-primary-vibrant)">{b.count.toLocaleString()}</span>
                  <span className="text-[11px] text-(--color-grey-vibrant)">({pct}%)</span>
                </div>
              </div>
              <Progress value={pct} aria-label={`${b.label}: ${b.count.toLocaleString()} titles (${pct}%)`} className="mt-3 h-1" />
            </div>
          )
        })}
      </div>
    </Card>
  )
}
