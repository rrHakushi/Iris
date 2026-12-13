"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { IconMusic, IconDisc, IconX } from "@NamelessLiberty/hephaestus/icons"
import { Button, CardGroup, cn } from "@NamelessLiberty/hephaestus"
import { BorealisCard, type BorealisEntityType } from "@NamelessLiberty/borealis"
import type { BrowseCategory, VisitedMediaItem } from "@NamelessLiberty/borealis/lib/browse-history"

interface BrowseVisitedGridProps {
  items: VisitedMediaItem[]
  category: BrowseCategory
  categoryLabel: string
  onVisit: (item: VisitedMediaItem) => void
  onRemove: (id: number | string, type?: "TRACK" | "ALBUM") => void
  musicType?: "all" | "tracks" | "albums"
  className?: string
}

export function BrowseVisitedGrid({
  items,
  category,
  categoryLabel,
  onVisit,
  onRemove,
  musicType = "all",
  className,
}: BrowseVisitedGridProps) {
  const t = useTranslations("browse")

  if (items.length === 0) {
    return null
  }

  const renderVisitedCard = (item: VisitedMediaItem) => {
    const isAlbum = item.type?.toUpperCase() === "ALBUM"
    const musicSubpath = isAlbum ? "albums" : "tracks"
    const queuedParam = item.queuedForFetch ? "?queuedFetch=true" : ""
    const href =
      category === "music"
        ? `/borealis/music/${musicSubpath}/${item.id}${queuedParam}`
        : item.queuedForFetch
          ? `/borealis/${category}/${item.id}?queuedFetch=true`
          : `/borealis/${category}/${item.id}`

    const rawData = item.raw ?? item
    const cardData = {
      ...rawData,
      id: item.id,
      titlePrimary: item.titlePrimary ?? rawData.titlePrimary ?? item.title,
      titleSecondary: item.titleSecondary ?? rawData.titleSecondary,
      titleNative: item.titleNative ?? rawData.titleNative,
      coverImage: item.coverImage ?? rawData.coverImage,
      bannerImage: item.bannerImage ?? rawData.bannerImage,
      description: item.description ?? rawData.description,
      gender: item.gender ?? rawData.gender,
      age: item.age ?? rawData.age,
      format: item.format ?? rawData.format,
      seasonYear: item.seasonYear ?? item.year ?? rawData.seasonYear ?? rawData.startDateYear,
      averageScore: item.averageScore ?? rawData.averageScore,
      chapterCount: item.chapterCount ?? rawData.chapterCount,
      episodeCount: item.episodeCount ?? rawData.episodeCount,
      volumeCount: item.volumeCount ?? rawData.volumeCount,
      status: item.status ?? rawData.status,
      genres: item.genres ?? rawData.genres ?? [],
      studios: item.studios ?? rawData.studios ?? [],
      queuedForFetch: false,
      subtext: item.artist ? (!isAlbum && item.album ? `${item.artist} • ${item.album}` : item.artist) : rawData.subtext,
    }

    const handleVisitClick = () => {
      const { queuedForFetch: _ignored, ...cleanRaw } = (item.raw ?? item) as Record<string, any>
      onVisit({
        ...item,
        queuedForFetch: false,
        raw: cleanRaw,
      })
    }

    return (
      <div
        key={`${item.id}-${item.visitedAt}`}
        className="group relative flex w-full flex-col"
        onClick={handleVisitClick}
        onAuxClick={(e) => {
          if (e.button === 1) handleVisitClick()
        }}
        onContextMenu={handleVisitClick}
      >
        <BorealisCard type={category as BorealisEntityType} href={href} data={cardData} showSubtitle={false} showExtras={false} className="w-full" />
        {onRemove && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            iconOnly
            effect="frost"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              onRemove(item.id, item.type)
            }}
            aria-label={t("removeFromVisited", { title: item.title })}
            className="absolute end-2 top-2 z-30 size-6 rounded-full opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100"
          >
            <IconX className="size-3.5" aria-hidden="true" />
          </Button>
        )}
      </div>
    )
  }

  if (category === "music") {
    const visitedTracks = items.filter((item) => item.type !== "ALBUM")
    const visitedAlbums = items.filter((item) => item.type === "ALBUM")

    if (musicType === "tracks") {
      if (visitedTracks.length === 0) return null
      return (
        <section aria-label={t("recentlyVisitedTracks")} className={className}>
          <div className="flex items-center gap-2 pb-3">
            <IconMusic className="size-4 text-primary-vibrant" aria-hidden="true" />
            <h2 className="font-heading text-sm font-semibold tracking-tight text-(--foreground)">{t("recentlyVisitedTracks")}</h2>
          </div>

          <CardGroup layout="grid" minColumnWidth="10rem" gap="m" className="w-full">
            {visitedTracks.map((item) => renderVisitedCard(item))}
          </CardGroup>
        </section>
      )
    }

    if (musicType === "albums") {
      if (visitedAlbums.length === 0) return null
      return (
        <section aria-label={t("recentlyVisitedAlbums")} className={className}>
          <div className="flex items-center gap-2 pb-3">
            <IconDisc className="size-4 text-primary-vibrant" aria-hidden="true" />
            <h2 className="font-heading text-sm font-semibold tracking-tight text-(--foreground)">{t("recentlyVisitedAlbums")}</h2>
          </div>

          <CardGroup layout="grid" minColumnWidth="10rem" gap="m" className="w-full">
            {visitedAlbums.map((item) => renderVisitedCard(item))}
          </CardGroup>
        </section>
      )
    }

    return (
      <section aria-label={t("recentlyVisited", { category: categoryLabel })} className={cn("flex flex-col gap-6", className)}>
        {visitedTracks.length > 0 && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <IconMusic className="size-4 text-primary-vibrant" aria-hidden="true" />
              <h2 className="font-heading text-sm font-semibold tracking-tight text-(--foreground)">{t("recentlyVisitedTracks")}</h2>
            </div>
            <CardGroup layout="grid" minColumnWidth="10rem" gap="m" className="w-full">
              {visitedTracks.map((item) => renderVisitedCard(item))}
            </CardGroup>
          </div>
        )}

        {visitedAlbums.length > 0 && (
          <div className="flex flex-col gap-3 pt-2">
            <div className="flex items-center gap-2">
              <IconDisc className="size-4 text-primary-vibrant" aria-hidden="true" />
              <h2 className="font-heading text-sm font-semibold tracking-tight text-(--foreground)">{t("recentlyVisitedAlbums")}</h2>
            </div>
            <CardGroup layout="grid" minColumnWidth="10rem" gap="m" className="w-full">
              {visitedAlbums.map((item) => renderVisitedCard(item))}
            </CardGroup>
          </div>
        )}
      </section>
    )
  }

  const title = t("recentlyVisited", { category: categoryLabel })

  return (
    <section aria-label={title} className={className}>
      <CardGroup layout="grid" minColumnWidth="10rem" gap="m" className="w-full">
        {items.map((item) => renderVisitedCard(item))}
      </CardGroup>
    </section>
  )
}
