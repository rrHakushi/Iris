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
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {/* 1. Status Distribution */}
      <Card className="border-(--border) bg-(--surface) hover:border-(--border) hover:bg-(--surface) flex h-[320px] flex-col rounded-2xl border p-5 shadow-xs backdrop-blur-xl transition-all">
        <h3 className="mb-3 shrink-0 font-heading text-sm font-semibold tracking-wide text-(--foreground) uppercase">{t("statusDistribution")}</h3>

        <div className="flex-1 space-y-3 overflow-y-auto pe-1.5">
          {statuses.length === 0 ? (
            <p className="text-xs text-(--color-grey-vibrant)">{t("noEntriesFound")}</p>
          ) : (
            statuses.map((item) => (
              <div key={item.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium">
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
      <Card className="border-(--border) bg-(--surface) hover:border-(--border) hover:bg-(--surface) flex h-[320px] flex-col rounded-2xl border p-5 shadow-xs backdrop-blur-xl transition-all">
        <h3 className="mb-3 shrink-0 font-heading text-sm font-semibold tracking-wide text-(--foreground) uppercase">{t("formatDistribution")}</h3>

        <div className="flex-1 space-y-3 overflow-y-auto pe-1.5">
          {formats.length === 0 ? (
            <p className="text-xs text-(--color-grey-vibrant)">{t("noFormatsRecorded")}</p>
          ) : (
            formats.map((item) => (
              <div key={item.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium">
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
      <Card className="border-(--border) bg-(--surface) hover:border-(--border) hover:bg-(--surface) flex h-[320px] flex-col rounded-2xl border p-5 shadow-xs backdrop-blur-xl transition-all">
        <h3 className="mb-3 shrink-0 font-heading text-sm font-semibold tracking-wide text-(--foreground) uppercase">{t("countryOfOrigin")}</h3>

        <div className="flex-1 space-y-3 overflow-y-auto pe-1.5">
          {countries.length === 0 ? (
            <p className="text-xs text-(--color-grey-vibrant)">{t("noCountryData")}</p>
          ) : (
            countries.map((item) => {
              const displayName = COUNTRY_NAMES[item.name.toUpperCase()] || item.name
              return (
                <div key={item.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium">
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
