"use client"

import React, { memo } from "react"
import Link from "next/link"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { Card, Separator } from "@NamelessLiberty/hephaestus"
import { KiroshiSearchInput } from "./kiroshi-search-input"
import { KiroshiCategoryTabs } from "./kiroshi-category-tabs"
import { KiroshiFilterToolbar } from "./kiroshi-filter-toolbar"

export interface KiroshiResultsHeaderProps {
  query: string
  activeCategory: string
  timeRange: string
  language: string
  safeSearch: string
  responseTimeMs?: number
  numberOfResults?: number
  onSubmitSearch: (newQuery: string) => void
  onSelectCategory: (categoryId: string) => void
  onChangeFilter: (key: "timeRange" | "language" | "safeSearch", value: string) => void
}

export const KiroshiResultsHeader = memo(function KiroshiResultsHeader({
  query,
  activeCategory,
  timeRange,
  language,
  safeSearch,
  responseTimeMs,
  numberOfResults,
  onSubmitSearch,
  onSelectCategory,
  onChangeFilter,
}: KiroshiResultsHeaderProps): React.JSX.Element {
  const t = useTranslations("kiroshi.resultsHeader")
  return (
    <header className="px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8 w-full">
      <Card className="gap-3 p-4 sm:p-5 mx-auto w-full max-w-[84rem]">
        {/* Row 1: Centered Category Pills */}
        <KiroshiCategoryTabs activeCategory={activeCategory} onSelectCategory={onSelectCategory} />

        <Separator />

        {/* Row 2: Logo + Search Input + Filter Dropdowns */}
        <div className="gap-3 lg:flex-row lg:items-center lg:justify-between flex flex-col">
          <div className="min-w-0 gap-3 lg:max-w-xl flex flex-1 items-center">
            <Link href="/kiroshi" className="shrink-0 transition-transform duration-200 hover:scale-105" title={t("homeTitle")}>
              <Image src="/icons/kiroshi.png" alt="Kiroshi" width={36} height={36} className="size-8 sm:size-9 rounded-full object-contain" />
            </Link>
            <div className="min-w-0 flex-1">
              <KiroshiSearchInput initialValue={query} variant="compact" placeholder={t("searchPlaceholder")} onSubmit={onSubmitSearch} />
            </div>
          </div>

          <KiroshiFilterToolbar timeRange={timeRange} language={language} safeSearch={safeSearch} responseTimeMs={responseTimeMs} numberOfResults={numberOfResults} onChangeFilter={onChangeFilter} />
        </div>
      </Card>
    </header>
  )
})
