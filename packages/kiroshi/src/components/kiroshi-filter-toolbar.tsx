"use client"

import React, { memo } from "react"
import { useTranslations } from "next-intl"
import {
  Button,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownTrigger,
  cn,
} from "@NamelessLiberty/hephaestus"
import { IconCheck, IconChevronDown } from "@NamelessLiberty/hephaestus/icons"

export const TIME_RANGES = [
  { id: "anytime", label: "Anytime", value: "" },
  { id: "day", label: "Past day", value: "day" },
  { id: "week", label: "Past week", value: "week" },
  { id: "month", label: "Past month", value: "month" },
  { id: "year", label: "Past year", value: "year" },
]

export const LANGUAGES = [
  { id: "auto", label: "Auto-detect (en-US)", value: "auto" },
  { id: "en-US", label: "English (US)", value: "en-US" },
  { id: "ja-JP", label: "Japanese (日本語)", value: "ja-JP" },
  { id: "de-DE", label: "German (Deutsch)", value: "de-DE" },
  { id: "fr-FR", label: "French (Français)", value: "fr-FR" },
  { id: "all", label: "All Languages", value: "all" },
]

export const SAFE_SEARCH_OPTIONS = [
  { id: "0", label: "SafeSearch: Off", value: "0" },
  { id: "1", label: "SafeSearch: Moderate", value: "1" },
  { id: "2", label: "SafeSearch: Strict", value: "2" },
]

function FilterDropdown({
  label,
  value,
  options,
  onSelect,
}: {
  label: string
  value: string
  options: Array<{ id: string; label: string; value: string }>
  onSelect: (value: string) => void
}) {
  return (
    <Dropdown>
      <DropdownTrigger
        variant="outline"
        size="s"
        endIcon={<IconChevronDown className="size-3.5 opacity-60" />}
        className="rounded-full bg-(--background)/60 text-xs font-medium text-(--color-grey-vibrant) hover:text-(--foreground)"
      >
        <span>{label}</span>
      </DropdownTrigger>
      <DropdownContent side="bottom" align="start" className="w-48">
        {options.map((opt) => {
          const isSelected = value === opt.value
          return (
            <DropdownItem
              key={opt.id}
              onSelect={() => onSelect(opt.value)}
              className={cn(
                "justify-between text-xs",
                isSelected && "bg-(--color-primary-vibrant)/10 font-semibold text-(--color-primary-vibrant)"
              )}
            >
              <span>{opt.label}</span>
              {isSelected && <IconCheck className="size-3.5 text-(--color-primary-vibrant)" />}
            </DropdownItem>
          )
        })}
      </DropdownContent>
    </Dropdown>
  )
}

export interface KiroshiFilterToolbarProps {
  timeRange: string
  language: string
  safeSearch: string
  responseTimeMs?: number
  numberOfResults?: number
  onChangeFilter: (key: "timeRange" | "language" | "safeSearch", value: string) => void
  className?: string
}

export const KiroshiFilterToolbar = memo(function KiroshiFilterToolbar({
  timeRange,
  language,
  safeSearch,
  responseTimeMs = 0,
  numberOfResults = 0,
  onChangeFilter,
  className,
}: KiroshiFilterToolbarProps): React.JSX.Element {
  const t = useTranslations("kiroshi.filterToolbar")

  const timeRangeOptions = TIME_RANGES.map((item) => ({
    ...item,
    label: t(`timeRanges.${item.id}`),
  }))

  const langKeyMap: Record<string, string> = {
    auto: "auto",
    "en-US": "enUS",
    "ja-JP": "jaJP",
    "de-DE": "deDE",
    "fr-FR": "frFR",
    all: "all",
  }

  const languageOptions = LANGUAGES.map((item) => ({
    ...item,
    label: t(`languages.${langKeyMap[item.id] ?? "auto"}`),
  }))

  const safeSearchKeyMap: Record<string, string> = {
    "0": "off",
    "1": "moderate",
    "2": "strict",
  }

  const safeSearchOptions = SAFE_SEARCH_OPTIONS.map((item) => ({
    ...item,
    label: t(`safeSearch.${safeSearchKeyMap[item.id] ?? "off"}`),
  }))

  const currentLangLabel = languageOptions.find((l) => l.value === language)?.label || t("languages.fallback")
  const currentTimeLabel = timeRangeOptions.find((tr) => tr.value === timeRange)?.label || t("timeRanges.anytime")
  const currentSafeLabel = safeSearchOptions.find((s) => s.value === safeSearch)?.label || t("safeSearch.fallback")

  return (
    <div className={cn("no-scrollbar flex flex-wrap items-center justify-between gap-2 overflow-x-auto text-xs text-(--color-grey-vibrant)", className)}>
      <div className="flex shrink-0 items-center gap-1.5">
        <FilterDropdown
          label={currentLangLabel}
          value={language}
          options={languageOptions}
          onSelect={(val) => onChangeFilter("language", val)}
        />
        <FilterDropdown
          label={currentTimeLabel}
          value={timeRange}
          options={timeRangeOptions}
          onSelect={(val) => onChangeFilter("timeRange", val)}
        />
        <FilterDropdown
          label={currentSafeLabel}
          value={safeSearch}
          options={safeSearchOptions}
          onSelect={(val) => onChangeFilter("safeSearch", val)}
        />
      </div>

      {responseTimeMs > 0 && (
        <div className="hidden shrink-0 items-center gap-2 font-mono text-[11px] text-(--color-grey-vibrant) sm:flex">
          <span>▸ {(responseTimeMs / 1000).toFixed(1)}s</span>
          {numberOfResults > 0 && <span>{t("resultsCount", { count: numberOfResults.toLocaleString() })}</span>}
        </div>
      )}
    </div>
  )
})
