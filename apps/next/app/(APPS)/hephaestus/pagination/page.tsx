"use client"

import * as React from "react"
import {
  Button,
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  Separator,
} from "@NamelessLiberty/hephaestus"

const TOTAL_PAGES = 10
const INITIAL_PAGE = 3
const PAGE_ONE = 1
const BOUNDARY_THRESHOLD = 4
const SIBLING_OFFSET = 1
const ELLIPSIS_START_GAP = 3
const ELLIPSIS_END_GAP = 2
const COMPACT_WINDOW = 5

type PageToken = number | "ellipsis-start" | "ellipsis-end"

function getPaginationTokens(current: number, total: number): PageToken[] {
  if (total <= COMPACT_WINDOW + ELLIPSIS_END_GAP) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }

  const tokens: PageToken[] = [PAGE_ONE]
  const showStartEllipsis = current > BOUNDARY_THRESHOLD
  const showEndEllipsis = current < total - ELLIPSIS_START_GAP

  if (showStartEllipsis) {
    tokens.push("ellipsis-start")
  }

  const start = showStartEllipsis
    ? Math.min(current - SIBLING_OFFSET, total - BOUNDARY_THRESHOLD)
    : PAGE_ONE + 1
  const end = showEndEllipsis
    ? Math.max(current + SIBLING_OFFSET, COMPACT_WINDOW)
    : total - 1

  for (let p = start; p <= end; p++) {
    tokens.push(p)
  }

  if (showEndEllipsis) {
    tokens.push("ellipsis-end")
  }
  tokens.push(total)
  return tokens
}

function PaginationPlayground() {
  const [page, setPage] = React.useState(INITIAL_PAGE)
  const [iconOnlyNav, setIconOnlyNav] = React.useState(false)

  const goTo = (next: number) => {
    setPage(Math.min(TOTAL_PAGES, Math.max(PAGE_ONE, next)))
  }

  const tokens = getPaginationTokens(page, TOTAL_PAGES)

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-base font-semibold text-start">Playground</h3>
        <div className="flex items-center gap-3">
          <Button
            size="xs"
            variant={iconOnlyNav ? "primary" : "outline"}
            onClick={() => setIconOnlyNav((prev) => !prev)}
          >
            Icon-only Prev/Next
          </Button>
          <span className="font-mono text-xs text-(--color-grey-vibrant)">
            Page {page} of {TOTAL_PAGES}
          </span>
        </div>
      </div>

      <div className="flex min-h-24 items-center justify-center rounded-(--radius-md) border border-(--border) bg-(--background) p-6">
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                iconOnly={iconOnlyNav}
                disabled={page <= PAGE_ONE}
                onClick={() => goTo(page - 1)}
              />
            </PaginationItem>

            {tokens.map((token) =>
              typeof token === "number" ? (
                <PaginationItem key={token}>
                  <PaginationLink isActive={page === token} onClick={() => goTo(token)}>
                    {token}
                  </PaginationLink>
                </PaginationItem>
              ) : (
                <PaginationItem key={token}>
                  <PaginationEllipsis />
                </PaginationItem>
              )
            )}

            <PaginationItem>
              <PaginationNext
                iconOnly={iconOnlyNav}
                disabled={page >= TOTAL_PAGES}
                onClick={() => goTo(page + 1)}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </section>
  )
}

export default function PaginationShowcasePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-heading text-2xl font-bold text-start">Pagination</h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          Accessible page navigation with previous/next controls (text or icon-only), sliding page windows, and ellipsis indicators.
        </p>
      </header>

      <PaginationPlayground />

      <Separator />
    </div>
  )
}
