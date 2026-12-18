"use client"

import React from "react"
import { Card } from "@NamelessLiberty/hephaestus"
import { Progress } from "@NamelessLiberty/hephaestus"
import { useTranslations } from "next-intl"

export interface DistributionEntry {
  name: string
  count: number
  percentage: number
}

interface FormatCountryDistributionProps {
  formats: DistributionEntry[]
  countries: DistributionEntry[]
  statuses: DistributionEntry[]
}

const COUNTRY_NAMES: Record<string, string> = {
  JP: "Japan",
  KR: "South Korea",
  CN: "China",
  US: "United States",
  GB: "United Kingdom",
  FR: "France",
  DE: "Germany",
  TW: "Taiwan",
}

export function FormatCountryDistribution({ formats, countries, statuses }: FormatCountryDistributionProps): React.JSX.Element {
  const t = useTranslations("borealis.stats")
  return (
    <div className="gap-4 md:grid-cols-3 grid grid-cols-1">
      {/* 1. Status Distribution */}
      <Card className="rounded-2xl p-5 shadow-xs backdrop-blur-xl flex h-[320px] flex-col border border-(--border) bg-(--surface) transition-all hover:border-(--border) hover:bg-(--surface)">
        <h3 className="mb-3 text-sm font-semibold tracking-wide shrink-0 font-heading text-(--foreground) uppercase">{t("statusDistribution")}</h3>

        <div className="space-y-3 pe-1.5 flex-1 overflow-y-auto">
          {statuses.length === 0 ? (
            <p className="text-xs text-(--color-grey-vibrant)">{t("noEntriesFound")}</p>
          ) : (
            statuses.map((item) => (
              <div key={item.name} className="space-y-1">
                <div className="text-xs font-medium flex items-center justify-between">
                  <span className="text-(--foreground)">{item.name.replace(/_/g, " ")}</span>
                  <span className="text-(--color-grey-vibrant)">
                    {item.count.toLocaleString()} ({item.percentage}%)
                  </span>
                </div>
                <Progress value={item.percentage} aria-label={`${item.name.replace(/_/g, " ")}: ${item.count.toLocaleString()} titles (${item.percentage}%)`} className="h-1.5" />
              </div>
            ))
          )}
        </div>
      </Card>

      {/* 2. Format Distribution */}
      <Card className="rounded-2xl p-5 shadow-xs backdrop-blur-xl flex h-[320px] flex-col border border-(--border) bg-(--surface) transition-all hover:border-(--border) hover:bg-(--surface)">
        <h3 className="mb-3 text-sm font-semibold tracking-wide shrink-0 font-heading text-(--foreground) uppercase">{t("formatDistribution")}</h3>

        <div className="space-y-3 pe-1.5 flex-1 overflow-y-auto">
          {formats.length === 0 ? (
            <p className="text-xs text-(--color-grey-vibrant)">{t("noFormatsRecorded")}</p>
          ) : (
            formats.map((item) => (
              <div key={item.name} className="space-y-1">
                <div className="text-xs font-medium flex items-center justify-between">
                  <span className="text-(--foreground)">{item.name.replace(/_/g, " ")}</span>
                  <span className="text-(--color-grey-vibrant)">
                    {item.count.toLocaleString()} ({item.percentage}%)
                  </span>
                </div>
                <Progress value={item.percentage} aria-label={`${item.name.replace(/_/g, " ")}: ${item.count.toLocaleString()} titles (${item.percentage}%)`} className="h-1.5" />
              </div>
            ))
          )}
        </div>
      </Card>

      {/* 3. Country Distribution */}
      <Card className="rounded-2xl p-5 shadow-xs backdrop-blur-xl flex h-[320px] flex-col border border-(--border) bg-(--surface) transition-all hover:border-(--border) hover:bg-(--surface)">
        <h3 className="mb-3 text-sm font-semibold tracking-wide shrink-0 font-heading text-(--foreground) uppercase">{t("countryOfOrigin")}</h3>

        <div className="space-y-3 pe-1.5 flex-1 overflow-y-auto">
          {countries.length === 0 ? (
            <p className="text-xs text-(--color-grey-vibrant)">{t("noCountryData")}</p>
          ) : (
            countries.map((item) => {
              const displayName = COUNTRY_NAMES[item.name.toUpperCase()] || item.name
              return (
                <div key={item.name} className="space-y-1">
                  <div className="text-xs font-medium flex items-center justify-between">
                    <span className="text-(--foreground)">{displayName}</span>
                    <span className="text-(--color-grey-vibrant)">
                      {item.count.toLocaleString()} ({item.percentage}%)
                    </span>
                  </div>
                  <Progress value={item.percentage} aria-label={`${displayName}: ${item.count.toLocaleString()} titles (${item.percentage}%)`} className="h-1.5" />
                </div>
              )
            })
          )}
        </div>
      </Card>
    </div>
  )
}
