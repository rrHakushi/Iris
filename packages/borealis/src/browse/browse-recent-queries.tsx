"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { IconHistory, IconX, IconTrash } from "@NamelessLiberty/hephaestus/icons"
import {
  Button,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownTrigger,
} from "@NamelessLiberty/hephaestus"

interface BrowseRecentQueriesProps {
  queries: string[]
  categoryLabel: string
  onSelectQuery: (query: string) => void
  onRemoveQuery: (query: string) => void
  onClearCategory: () => void
  onClearAll: () => void
  hasVisitedItems?: boolean
}

export function BrowseRecentQueries({
  queries,
  categoryLabel,
  onSelectQuery,
  onRemoveQuery,
  onClearCategory,
  onClearAll,
}: BrowseRecentQueriesProps) {
  const t = useTranslations("browse")

  if (queries.length === 0) {
    return null
  }

  return (
    <section aria-label={t("recentSearches")} className="flex w-full items-center gap-2 pt-0.5">
      <div className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <IconHistory className="size-3.5 text-primary" aria-hidden="true" />
        <span>{t("recent")}:</span>
      </div>

      <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
        {queries.map((q) => (
          <div
            key={q}
            className="inline-flex shrink-0 items-center rounded-full border border-(--border) bg-(--background)/60 text-xs text-(--foreground)"
          >
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => onSelectQuery(q)}
              className="h-6 max-w-[200px] truncate rounded-s-full rounded-e-none ps-2.5 pe-1 text-xs font-normal"
              aria-label={t("searchFor", { query: q })}
            >
              <span className="truncate">{q}</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              iconOnly
              onClick={() => onRemoveQuery(q)}
              aria-label={t("removeRecentQuery", { query: q })}
              className="size-6 rounded-s-none rounded-e-full text-muted-foreground hover:text-(--color-negative-vibrant)"
            >
              <IconX className="size-3" aria-hidden="true" />
            </Button>
          </div>
        ))}
      </div>

      <div className="ms-auto shrink-0">
        <Dropdown>
          <DropdownTrigger
            variant="outline"
            size="xs"
            iconOnly
            aria-label={t("moreClearOptions")}
            className="text-muted-foreground hover:text-(--color-negative-vibrant)"
          >
            <IconTrash className="size-3.5" aria-hidden="true" />
          </DropdownTrigger>
          <DropdownContent side="bottom" align="end" effect="frost" className="w-48">
            <DropdownItem
              variant="destructive"
              onClick={() => onClearCategory()}
              className="gap-2 text-xs"
            >
              <IconTrash className="size-3.5" aria-hidden="true" />
              <span>{t("clearCategoryHistory", { category: categoryLabel })}</span>
            </DropdownItem>
            <DropdownItem
              variant="destructive"
              onClick={() => onClearAll()}
              className="gap-2 text-xs"
            >
              <IconTrash className="size-3.5" aria-hidden="true" />
              <span>{t("clearAllCategories")}</span>
            </DropdownItem>
          </DropdownContent>
        </Dropdown>
      </div>
    </section>
  )
}
