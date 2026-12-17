"use client"

import React, { useMemo } from "react"
import { useTranslations } from "next-intl"
import Link from "next/link"
import Image from "next/image"
import { IconDeviceTv, IconBook, IconMovie, IconDeviceGamepad, IconBook2, IconMusic, IconTheater, IconClock, IconBookmark } from "@NamelessLiberty/hephaestus/icons"
import { Badge, cn } from "@NamelessLiberty/hephaestus"
import { BorealisCardRoot, BorealisCardHoverContent, normalizeBorealisData } from "@NamelessLiberty/borealis"
import type { CalendarItem, CalendarMediaType } from "./calendar-types"
import { getMediaHref, getMediaTypeColor, formatReleaseTime } from "./calendar-utils"

export function getMediaIcon(mediaType: CalendarMediaType, className = "size-3.5") {
  switch (mediaType) {
    case "anime":
      return <IconTheater className={className} />
    case "manga":
      return <IconBook className={className} />
    case "tv":
      return <IconDeviceTv className={className} />
    case "movie":
      return <IconMovie className={className} />
    case "game":
      return <IconDeviceGamepad className={className} />
    case "book":
      return <IconBook2 className={className} />
    case "music":
      return <IconMusic className={className} />
  }
}

interface CalendarItemCardProps {
  item: CalendarItem
  variant?: "compact" | "detailed" | "agenda"
  titlePreference?: "primary" | "secondary" | "native"
  showHoverCard?: boolean
  onClick?: () => void
}

export function CalendarItemCard({ item, variant = "compact", titlePreference = "primary", showHoverCard = true, onClick }: CalendarItemCardProps) {
  const t = useTranslations("borealis.calendar")
  const href = getMediaHref(item.mediaType, item.mediaId)
  const color = getMediaTypeColor(item.mediaType)
  const time = formatReleaseTime(item.releaseDate)

  const displayTitle = titlePreference === "secondary" && item.titleSecondary ? item.titleSecondary : titlePreference === "native" && item.titleNative ? item.titleNative : item.title

  const altTitle = displayTitle !== item.title ? item.title : item.titleSecondary && item.titleSecondary !== displayTitle ? item.titleSecondary : item.titleNative && item.titleNative !== displayTitle ? item.titleNative : null

  const normalized = useMemo(() => {
    const norm = normalizeBorealisData(
      item.mediaType,
      {
        ...item,
        id: item.mediaId,
        mediaId: item.mediaId,
      },
      href,
      { titlePreference }
    )

    if (item.bannerImage) {
      norm.hoverDetails.bannerImage = item.bannerImage
    }
    if (item.coverImage) {
      norm.hoverDetails.coverImage = item.coverImage
    }
    if (item.status && !norm.hoverDetails.status) {
      norm.hoverDetails.status = item.status
    }

    const formatDetailParts: string[] = []
    if (item.format) {
      formatDetailParts.push(item.format)
    }
    if (item.detail && (!item.format || !item.detail.toLowerCase().includes(item.format.toLowerCase()))) {
      formatDetailParts.push(item.detail)
    } else if (!item.format && item.episodeNumber) {
      formatDetailParts.push(`EP ${item.episodeNumber}`)
    }
    if (formatDetailParts.length > 0) {
      norm.hoverDetails.format = formatDetailParts.join(" • ")
    }

    if (item.releaseDate) {
      const d = new Date(item.releaseDate)
      if (!isNaN(d.getTime())) {
        const formattedDate = d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
        norm.hoverDetails.airDate = time ? `${formattedDate} • ${time}` : formattedDate
      }
    }

    return norm
  }, [item, href, titlePreference, time])

  // Compact variant: used in Month view day cells
  if (variant === "compact") {
    const compactCard = (
      <Link
        href={href}
        onClick={(e) => {
          e.stopPropagation()
          onClick?.()
        }}
        className={cn("group/item relative flex w-full items-center gap-1.5 overflow-hidden rounded-xl border border-(--border) p-1 pe-2 text-start transition-all hover:border-(--color-primary-vibrant)/40 hover:shadow-xs", color.bg)}
      >
        {/* Tiny Poster Thumbnail */}
        {item.coverImage ? (
          <div className="relative size-6 shrink-0 overflow-hidden rounded-lg bg-(--accent)">
            <Image src={item.coverImage} alt={displayTitle} fill sizes="24px" className="object-cover" unoptimized />
          </div>
        ) : (
          <div className={cn("flex size-6 shrink-0 items-center justify-center rounded-lg bg-(--background)/60", color.text)}>{getMediaIcon(item.mediaType, "size-3")}</div>
        )}

        {/* Title & Detail */}
        <div className="flex min-w-0 flex-1 flex-col justify-center leading-tight">
          <span className="truncate text-xs font-medium text-(--foreground)">{displayTitle}</span>
          <span className={cn("truncate text-[10px] font-medium", color.text)}>{item.detail || item.mediaType.toUpperCase()}</span>
        </div>

        {/* In User List Indicator */}
        {item.inUserList && (
          <div className="shrink-0 text-(--color-primary-vibrant)">
            <IconBookmark className="size-3 fill-(--color-primary-vibrant)" />
          </div>
        )}
      </Link>
    )

    if (showHoverCard) {
      return (
        <BorealisCardRoot data={normalized} showHoverCard={true} showTabNav={false} canEdit={false} className="w-full flex-col rounded-none border-0 bg-transparent p-0 shadow-none hover:border-transparent hover:shadow-none">
          {compactCard}
          <BorealisCardHoverContent />
        </BorealisCardRoot>
      )
    }

    return compactCard
  }

  // Detailed variant: used in Week view columns
  if (variant === "detailed") {
    const detailedCard = (
      <Link
        href={href}
        onClick={(e) => {
          e.stopPropagation()
          onClick?.()
        }}
        className={cn("group/item relative flex w-full flex-col gap-2 rounded-2xl border border-(--border) bg-(--background) p-2.5 transition-all hover:border-(--color-primary-vibrant)/40 hover:shadow-xs", color.border)}
      >
        <div className="flex gap-2.5">
          {item.coverImage ? (
            <div className="relative h-16 w-11 shrink-0 overflow-hidden rounded-xl bg-(--accent) shadow-2xs">
              <Image src={item.coverImage} alt={displayTitle} fill sizes="44px" className="object-cover" unoptimized />
            </div>
          ) : (
            <div className={cn("flex h-16 w-11 shrink-0 items-center justify-center rounded-xl bg-(--accent)", color.text)}>{getMediaIcon(item.mediaType, "size-5")}</div>
          )}

          <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
            <div className="space-y-0.5">
              <div className="flex items-center justify-between gap-1">
                <span className={cn("inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-semibold tracking-wider uppercase", color.bg, color.text)}>
                  {getMediaIcon(item.mediaType, "size-2.5")}
                  {item.mediaType}
                </span>
                {item.inUserList && <IconBookmark className="size-3.5 fill-(--color-primary-vibrant) text-(--color-primary-vibrant)" />}
              </div>
              <h4 className="line-clamp-2 text-xs leading-snug font-semibold text-(--foreground) group-hover/item:text-(--color-primary-vibrant)">{displayTitle}</h4>
            </div>

            <div className="flex items-center justify-between text-[11px] text-(--color-grey-vibrant)">
              <span className={cn("font-medium", color.text)}>{item.detail || item.format || ""}</span>
              {time && (
                <span className="flex items-center gap-0.5 font-mono text-[10px]">
                  <IconClock className="size-2.5" />
                  {time}
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>
    )

    if (showHoverCard) {
      return (
        <BorealisCardRoot data={normalized} showHoverCard={true} showTabNav={false} canEdit={false} className="w-full flex-col rounded-none border-0 bg-transparent p-0 shadow-none hover:border-transparent hover:shadow-none">
          {detailedCard}
          <BorealisCardHoverContent />
        </BorealisCardRoot>
      )
    }

    return detailedCard
  }

  // Agenda variant: used in List/Agenda view
  return (
    <Link
      href={href}
      onClick={(e) => {
        e.stopPropagation()
        onClick?.()
      }}
      className="group/item flex items-center justify-between gap-4 rounded-2xl border border-(--border) bg-(--surface) p-3 transition-all hover:border-(--color-primary-vibrant)/40 hover:bg-(--accent)/40 hover:shadow-xs"
    >
      <div className="flex min-w-0 items-center gap-3">
        {/* Poster */}
        {item.coverImage ? (
          <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-xl bg-(--accent) shadow-2xs">
            <Image src={item.coverImage} alt={displayTitle} fill sizes="48px" className="object-cover" unoptimized />
          </div>
        ) : (
          <div className={cn("flex h-16 w-12 shrink-0 items-center justify-center rounded-xl bg-(--accent)", color.text)}>{getMediaIcon(item.mediaType, "size-5")}</div>
        )}

        {/* Title, Subtitle, Detail */}
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase", color.bg, color.text)}>
              {getMediaIcon(item.mediaType, "size-3")}
              {item.mediaType}
            </span>
            {item.inUserList && (
              <Badge variant="outline" size="xs" className="text-(--color-primary-vibrant)">
                <IconBookmark className="size-2.5 fill-(--color-primary-vibrant)" />
                {t("tracked")}
              </Badge>
            )}
          </div>

          <h4 className="line-clamp-2 text-sm leading-snug font-semibold break-words text-(--foreground) group-hover/item:text-(--color-primary-vibrant)">{displayTitle}</h4>
          {altTitle && <p className="line-clamp-1 text-xs break-words text-(--color-grey-vibrant)">{altTitle}</p>}

          <div className="flex items-center gap-2 text-xs text-(--color-grey-vibrant)">
            {item.detail && <span className={cn("font-medium", color.text)}>{item.detail}</span>}
            {item.episodeTitle && (
              <>
                <span>•</span>
                <span className="truncate italic">&ldquo;{item.episodeTitle}&rdquo;</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Time Badge */}
      {time && (
        <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-(--border) bg-(--background)/70 px-2.5 py-1 text-xs font-medium text-(--color-grey-vibrant)">
          <IconClock className="size-3.5 text-(--color-primary-vibrant)" />
          <span className="font-mono">{time}</span>
        </div>
      )}
    </Link>
  )
}
