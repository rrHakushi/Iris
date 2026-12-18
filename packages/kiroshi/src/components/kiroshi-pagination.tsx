"use client"

import React, { memo } from "react"
import { useTranslations } from "next-intl"
import { Button, cn } from "@NamelessLiberty/hephaestus"
import { IconChevronLeft, IconChevronRight } from "@NamelessLiberty/hephaestus/icons"

export interface KiroshiPaginationProps {
  currentPage: number
  isLoading: boolean
  onPageChange: (newPage: number) => void
  className?: string
}

export const KiroshiPagination = memo(function KiroshiPagination({ currentPage, isLoading, onPageChange, className }: KiroshiPaginationProps): React.JSX.Element {
  const t = useTranslations("kiroshi.pagination")

  return (
    <nav aria-label={t("ariaLabel")} className={cn("pt-4 pb-12 sm:pt-6 sm:pb-0 flex items-center justify-between border-t border-(--border)", className)}>
      <Button type="button" variant="outline" size="s" disabled={currentPage <= 1 || isLoading} onClick={() => onPageChange(currentPage - 1)} startIcon={<IconChevronLeft className="size-3.5" />} className="text-xs rounded-full">
        {t("previous")}
      </Button>

      <span className="text-xs font-mono text-(--color-grey-vibrant)">{t("page", { page: currentPage })}</span>

      <Button type="button" variant="outline" size="s" disabled={isLoading} onClick={() => onPageChange(currentPage + 1)} endIcon={<IconChevronRight className="size-3.5" />} className="text-xs rounded-full">
        {t("next")}
      </Button>
    </nav>
  )
})
