"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { IconSearchOff, IconMusic, IconDisc } from "@NamelessLiberty/hephaestus/icons"
import { Badge, Card, CardGroup, Grid, Skeleton, cn } from "@NamelessLiberty/hephaestus"
import { BorealisCard, type BorealisEntityType } from "@NamelessLiberty/borealis"
import type { BrowseCategory, VisitedMediaItem } from "@NamelessLiberty/borealis/lib/browse-history"

export interface SearchResultItem {
  id: number | string
  title: string
  titlePrimary?: string | null
  titleNative?: string | null
  titleSecondary?: string | null
  coverImage?: string | null
  bannerImage?: string | null
  format?: string | null
  status?: string | null
  year?: number | string | null
  seasonYear?: number | null
  averageScore?: number | null
  episodeCount?: number | null
  chapterCount?: number | null
  volumeCount?: number | null
  genres?: any[]
  studios?: any[]
  queuedForFetch?: boolean
  type?: "TRACK" | "ALBUM"
  artist?: string | null
  album?: string | null
  duration?: number | null
  audioPreviewUrl?: string | null
  explicitLyrics?: boolean | null
  description?: string | null
  gender?: string | null
  age?: string | number | null
  raw?: any
}

interface BrowseSearchResultsProps {
  results: SearchResultItem[]
  query: string
  category: BrowseCategory
  categoryLabel: string
  isLoading: boolean
  onVisit: (item: VisitedMediaItem) => void
  musicType?: "all" | "tracks" | "albums"
  className?: string
}

function EmptySearchState({ title, description }: { title: string; description: string }) {
  return (
    <Card variant="outline" size="l" borderRadius="xl" className="my-2 items-center justify-center border-dashed p-12 text-center">
      <div className="mb-2 flex size-14 items-center justify-center rounded-2xl border border-(--border) bg-(--surface) text-muted-foreground">
        <IconSearchOff className="size-7 stroke-[1.5]" aria-hidden="true" />
      </div>
      <h3 className="font-heading text-sm font-semibold text-(--foreground)">{title}</h3>
      <p className="max-w-sm text-xs text-muted-foreground">{description}</p>
    </Card>
  )
}

export function BrowseSearchResults({
  results,
  query,
  category,
  categoryLabel,
  isLoading,
  onVisit,
  musicType = "all",
  className,
}: BrowseSearchResultsProps) {
  const t = useTranslations("browse")
  const isMusic = category === "music"

  if (isLoading) {
    return (
      <section aria-label="Search Results Loading" className={className}>
        <Grid mode="auto-fill" minColumnWidth="10rem" gap="m">
          {Array.from({ length: 14 }).map((_, i) => (
            <Card key={i} variant="default" size="s" borderRadius="xl" className="gap-2 p-2">
              <Skeleton className={cn("w-full", isMusic ? "aspect-square" : "aspect-[2/3]")} borderRadius="l" />
              <Skeleton className="h-4 w-3/4" borderRadius="m" />
              <Skeleton className="h-3 w-full" borderRadius="m" />
            </Card>
          ))}
        </Grid>
      </section>
    )
  }

  if (results.length === 0) {
    return (
      <EmptySearchState
        title={t("noResultsTitle", { category: categoryLabel.toLowerCase(), query })}
        description={t("noResultsDesc")}
      />
    )
  }

  const renderItemCard = (item: SearchResultItem) => {
    const isAlbum = item.type?.toUpperCase() === "ALBUM"
    const musicSubpath = isAlbum ? "albums" : "tracks"
    const queuedParam = item.queuedForFetch ? "?queuedFetch=true" : ""
    const href =
      category === "music"
        ? `/borealis/music/${musicSubpath}/${item.id}${queuedParam}`
        : item.queuedForFetch
          ? `/borealis/${category}/${item.id}?queuedFetch=true`
          : `/borealis/${category}/${item.id}`

    const handleVisitClick = () => {
      const { queuedForFetch: _ignored, ...cleanRaw } = (item.raw ?? item) as Record<string, any>
      onVisit({
        id: item.id,
        title: item.title,
        titlePrimary: item.titlePrimary ?? item.title,
        titleNative: item.titleNative ?? null,
        titleSecondary: item.titleSecondary ?? null,
        coverImage: item.coverImage ?? null,
        bannerImage: item.bannerImage ?? null,
        description: item.description ?? null,
        format: item.format ?? null,
        status: item.status ?? null,
        year: item.year ?? null,
        seasonYear: item.seasonYear ?? (typeof item.year === "number" ? item.year : null),
        averageScore: item.averageScore ?? null,
        chapterCount: item.chapterCount ?? null,
        episodeCount: item.episodeCount ?? null,
        volumeCount: item.volumeCount ?? null,
        genres: item.genres ?? [],
        studios: item.studios ?? [],
        queuedForFetch: false,
        type: item.type,
        artist: item.artist ?? null,
        album: item.album ?? null,
        duration: item.duration ?? null,
        audioPreviewUrl: item.audioPreviewUrl ?? null,
        explicitLyrics: item.explicitLyrics ?? null,
        gender: item.gender ?? null,
        age: item.age ?? null,
        visitedAt: Date.now(),
        raw: cleanRaw,
      })
    }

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
      queuedForFetch: item.queuedForFetch ?? rawData.queuedForFetch,
      subtext: item.artist ? (!isAlbum && item.album ? `${item.artist} • ${item.album}` : item.artist) : rawData.subtext,
    }

    return (
      <div
        key={item.id}
        onClick={handleVisitClick}
        onAuxClick={(e) => {
          if (e.button === 1) handleVisitClick()
        }}
        onContextMenu={handleVisitClick}
        className="w-full"
      >
        <BorealisCard type={category as BorealisEntityType} href={href} data={cardData} showSubtitle={false} showExtras={false} className="w-full" />
      </div>
    )
  }

  if (isMusic) {
    const trackResults = results.filter((r) => r.type !== "ALBUM")
    const albumResults = results.filter((r) => r.type === "ALBUM")

    if (musicType === "tracks") {
      if (trackResults.length === 0) {
        return <EmptySearchState title={t("noTracksFound", { query })} description={t("noResultsDesc")} />
      }

      return (
        <section aria-label="Track Search Results" className={className}>
          <CardGroup layout="grid" minColumnWidth="10rem" gap="m" className="w-full">
            {trackResults.map((item) => renderItemCard(item))}
          </CardGroup>
        </section>
      )
    }

    if (musicType === "albums") {
      if (albumResults.length === 0) {
        return <EmptySearchState title={t("noAlbumsFound", { query })} description={t("noResultsDesc")} />
      }

      return (
        <section aria-label="Album Search Results" className={className}>
          <CardGroup layout="grid" minColumnWidth="10rem" gap="m" className="w-full">
            {albumResults.map((item) => renderItemCard(item))}
          </CardGroup>
        </section>
      )
    }

    return (
      <section aria-label="Music Search Results" className={cn("flex flex-col gap-6", className)}>
        {trackResults.length > 0 && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <IconMusic className="size-4 text-primary" aria-hidden="true" />
              <h2 className="font-heading text-sm font-semibold tracking-tight text-(--foreground)">{t("tracks")}</h2>
              <Badge variant="outline" size="xs" effect="frost" borderRadius="full">
                {trackResults.length}
              </Badge>
            </div>
            <CardGroup layout="grid" minColumnWidth="10rem" gap="m" className="w-full">
              {trackResults.map((item) => renderItemCard(item))}
            </CardGroup>
          </div>
        )}

        {albumResults.length > 0 && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <IconDisc className="size-4 text-primary" aria-hidden="true" />
              <h2 className="font-heading text-sm font-semibold tracking-tight text-(--foreground)">{t("albums")}</h2>
              <Badge variant="outline" size="xs" effect="frost" borderRadius="full">
                {albumResults.length}
              </Badge>
            </div>
            <CardGroup layout="grid" minColumnWidth="10rem" gap="m" className="w-full">
              {albumResults.map((item) => renderItemCard(item))}
            </CardGroup>
          </div>
        )}
      </section>
    )
  }

  return (
    <section aria-label="Search Results" className={className}>
      <CardGroup layout="grid" minColumnWidth="10rem" gap="m" className="w-full">
        {results.map((item) => renderItemCard(item))}
      </CardGroup>
    </section>
  )
}
