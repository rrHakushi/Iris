"use client"

import React, { useEffect, useRef } from "react"
import { useTranslations } from "next-intl"
import { IconInbox, IconX } from "@NamelessLiberty/hephaestus/icons"
import { Button, Card, CardGroup, Grid, Skeleton, Spinner, cn } from "@NamelessLiberty/hephaestus"
import { BorealisCard, type BorealisEntityType } from "@NamelessLiberty/borealis"
import type { DiscoverCategory, DiscoverItem } from "./discover-types"

export interface DiscoverMediaGridProps {
  category: DiscoverCategory
  items: DiscoverItem[]
  isLoading: boolean
  isLoadingMore?: boolean
  hasMore?: boolean
  onLoadMore?: () => void
  mediaTitlePreference?: "primary" | "secondary" | "native"
  searchQuery?: string
  onClearFilters?: () => void
  className?: string
}

export function DiscoverMediaGrid({
  category,
  items,
  isLoading,
  isLoadingMore = false,
  hasMore = false,
  onLoadMore,
  mediaTitlePreference = "primary",
  searchQuery,
  onClearFilters,
  className,
}: DiscoverMediaGridProps): React.JSX.Element {
  const t = useTranslations("borealis.discover")
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!hasMore || isLoading || isLoadingMore || !onLoadMore) return

    const handleCheck = () => {
      if (sentinelRef.current) {
        const rect = sentinelRef.current.getBoundingClientRect()
        if (rect.top <= window.innerHeight + 400) {
          onLoadMore()
        }
      }
    }

    window.addEventListener("scroll", handleCheck, true)

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore()
        }
      },
      { rootMargin: "400px" }
    )

    const el = sentinelRef.current
    if (el) observer.observe(el)

    return () => {
      window.removeEventListener("scroll", handleCheck, true)
      if (el) observer.unobserve(el)
    }
  }, [hasMore, isLoading, isLoadingMore, onLoadMore])

  if (isLoading) {
    const isMusic = category === "music"
    return (
      <Grid mode="auto-fill" minColumnWidth="10rem" gap="m" className={className}>
        {Array.from({ length: 24 }).map((_, i) => (
          <Card key={i} variant="primary" size="s" className="gap-2 p-2">
            <Skeleton className={cn("w-full", isMusic ? "aspect-square" : "aspect-[2/3]")} />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-full" />
          </Card>
        ))}
      </Grid>
    )
  }

  if (items.length === 0) {
    return (
      <Card variant="outline" size="l" className="items-center justify-center border-dashed py-16 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl border border-(--border) bg-(--surface) text-grey-vibrant">
          <IconInbox className="size-7" />
        </div>
        <h3 className="mt-4 font-heading text-base font-semibold text-(--foreground)">
          {searchQuery
            ? t("noResultsMatching", { category: t(`categories.${category}`), query: searchQuery })
            : t("noResults", { category: t(`categories.${category}`) })}
        </h3>
        <p className="mt-1 max-w-sm text-xs text-grey-vibrant">
          {searchQuery ? t("noResultsMatchingDesc") : t("noResultsDesc")}
        </p>
        {onClearFilters && (
          <Button
            type="button"
            variant="outline"
            size="s"
            startIcon={<IconX className="size-3.5" />}
            onClick={onClearFilters}
            className="mt-4 text-xs"
          >
            {t("clearFilters")}
          </Button>
        )}
      </Card>
    )
  }

  const cardType: BorealisEntityType =
    category === "characters" ? "character" : category === "studios" ? "studio" : (category as BorealisEntityType)

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <CardGroup layout="grid" minColumnWidth="10rem" gap="m" className="w-full">
        {items.map((item, idx) => (
          <BorealisCard
            key={`${item.id}-${idx}`}
            type={cardType}
            data={(item as any).raw ?? item}
            titlePreference={mediaTitlePreference}
            showSubtitle={false}
            showExtras={false}
            priority={idx < 8}
            className="w-full"
          />
        ))}
      </CardGroup>

      <div ref={sentinelRef} className="flex h-14 w-full items-center justify-center">
        {isLoadingMore && (
          <div className="flex items-center gap-2 text-xs text-grey-vibrant">
            <Spinner className="size-4" />
            <span>{t("loadingMore", { category: t(`categories.${category}`) })}</span>
          </div>
        )}
      </div>
    </div>
  )
}
