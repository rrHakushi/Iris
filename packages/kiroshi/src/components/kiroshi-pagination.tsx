"use client"

import React, { memo } from "react"
import { Button, cn } from "@NamelessLiberty/hephaestus"
import { IconChevronLeft, IconChevronRight } from "@NamelessLiberty/hephaestus/icons"

export interface KiroshiPaginationProps {
  currentPage: number
  isLoading: boolean
  onPageChange: (newPage: number) => void
  className?: string
}

export const KiroshiPagination = memo(function KiroshiPagination({ currentPage, isLoading, onPageChange, className }: KiroshiPaginationProps): React.JSX.Element {
  return (
    <nav aria-label="Pagination" className={cn("flex items-center justify-between border-t border-(--border) pt-4 pb-12 sm:pt-6 sm:pb-0", className)}>
      <Button
        type="button"
        variant="outline"
        size="s"
        borderRadius="xl"
        disabled={currentPage <= 1 || isLoading}
        onClick={() => onPageChange(currentPage - 1)}
        startIcon={<IconChevronLeft className="size-3.5" />}
        className="rounded-full text-xs"
      >
        Previous
      </Button>

      <span className="font-mono text-xs text-(--color-dim-pastel)">Page {currentPage}</span>

      <Button
        type="button"
        variant="outline"
        size="s"
        borderRadius="xl"
        disabled={isLoading}
        onClick={() => onPageChange(currentPage + 1)}
        endIcon={<IconChevronRight className="size-3.5" />}
        className="rounded-full text-xs"
      >
        Next
      </Button>
    </nav>
  )
})
