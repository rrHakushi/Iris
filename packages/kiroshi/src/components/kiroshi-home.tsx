"use client"

import React, { memo } from "react"
import { useTranslations } from "next-intl"
import { KiroshiSearchInput } from "./kiroshi-search-input"

export interface KiroshiHomeProps {
  onSearch: (query: string) => void
}

export const KiroshiHome = memo(function KiroshiHome({ onSearch }: KiroshiHomeProps): React.JSX.Element {
  const t = useTranslations("kiroshi.home")

  return (
    <div className="px-4 py-16 sm:py-24 flex flex-1 flex-col items-center justify-center">
      <div className="max-w-2xl space-y-6 sm:space-y-8 relative z-10 flex w-full flex-col items-center text-center">
        {/* Brand Hero */}
        <div className="space-y-2 flex flex-col items-center">
          <h1 className="from-emerald-500 via-cyan-500 to-violet-600 text-4xl font-extrabold tracking-tight sm:text-6xl bg-gradient-to-br bg-clip-text text-transparent">Kiroshi</h1>
        </div>

        {/* Hero Search Box */}
        <div className="w-full">
          <KiroshiSearchInput variant="hero" placeholder={t("searchPlaceholder")} autoFocus onSubmit={onSearch} />
        </div>
      </div>
    </div>
  )
})
