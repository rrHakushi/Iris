"use client"

import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"

import { IconCalendar, IconClock } from "@NamelessLiberty/hephaestus/icons"

import { Badge, cn } from "@NamelessLiberty/hephaestus"

import { useBorealisCard } from "../borealis-card-context"

import type { BorealisCardExpandedContentProps } from "../types"

import { cleanMediaDescription, getEntityFallbackIcon } from "./shared"
import { BorealisCardHoverContent } from "./borealis-card-hover-content"

// 5.5 BorealisCard.ExpandedContent

// -----------------------------------------------------------------------------
export function BorealisCardExpandedContent({ imagePosition, priority = false, showHoverCard = true, className }: BorealisCardExpandedContentProps) {
  const { data, config } = useBorealisCard()
  const [imageError, setImageError] = useState(false)

  const effectiveRatio = config.aspectRatio ?? data.aspectRatio ?? "video"
  const details = data.hoverDetails
  const shouldShowSubtitle = config.showSubtitle ?? true
  const shouldShowDescription = config.showDescription ?? false
  const descriptionText = useMemo(() => cleanMediaDescription(data.description || details?.description), [data.description, details?.description])

  return (
    <>
      {/* 1. Thumbnail Image on Left or Right */}
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-(--radius-lg) bg-(--accent) select-none",
          effectiveRatio === "video" && "aspect-video w-32 sm:w-44 md:w-52",
          effectiveRatio === "poster" && "w-20 sm:w-28 aspect-2/3",
          effectiveRatio === "square" && "w-20 sm:w-28 aspect-square",
          className
        )}
      >
        {data.href && data.href !== "#" ? (
          <Link href={data.href} tabIndex={-1} aria-hidden="true" className="focus-visible:ring-primary block size-full outline-none focus-visible:ring-2">
            {data.image && !imageError ? (
              <img src={data.image} alt={data.title} loading={priority ? "eager" : "lazy"} onError={() => setImageError(true)} className="rounded-xl size-full object-cover" />
            ) : (
              <div className="gap-1 p-2 flex size-full flex-col items-center justify-center text-grey-vibrant/60">
                {getEntityFallbackIcon(data.type)}
                <span className="font-medium text-center text-[10px] capitalize">{data.type}</span>
              </div>
            )}
          </Link>
        ) : (
          <div className="block size-full">
            {data.image && !imageError ? (
              <img src={data.image} alt={data.title} loading={priority ? "eager" : "lazy"} onError={() => setImageError(true)} className="rounded-xl size-full object-cover" />
            ) : (
              <div className="gap-1 p-2 flex size-full flex-col items-center justify-center text-grey-vibrant/60">
                {getEntityFallbackIcon(data.type)}
                <span className="font-medium text-center text-[10px] capitalize">{data.type}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Header Content next to Image (matching hoverCard header) */}
      <div className="min-w-0 gap-1.5 pe-1 flex flex-1 flex-col justify-center">
        {/* Title */}
        <div className="min-w-0 gap-0.5 flex flex-col">
          {data.href && data.href !== "#" ? (
            <Link href={data.href} title={data.title} className="text-sm font-bold tracking-tight sm:text-base line-clamp-2 font-mono text-primary-vibrant transition-colors group-hover/bcard:underline">
              {data.title}
            </Link>
          ) : (
            <span title={data.title} className="text-sm font-bold tracking-tight sm:text-base line-clamp-2 font-mono text-primary-vibrant">
              {data.title}
            </span>
          )}

          {shouldShowSubtitle && (data.titleNative || data.titleSecondary) && (
            <span title={data.titleNative ?? data.titleSecondary ?? ""} className="text-xs tracking-tight line-clamp-1 font-mono text-grey-vibrant/80">
              {data.titleNative ?? data.titleSecondary}
            </span>
          )}
        </div>

        {/* Quick Meta Row: Badges, Air Date, Duration */}
        <div className="gap-2 flex flex-wrap items-center font-mono text-[11px] text-grey-vibrant">
          {/* Badges (EP badge, Airing, Upcoming, Filler, Recap, Format, Queued, etc.) */}
          {data.badges && data.badges.length > 0 && (
            <div className="gap-1 flex flex-wrap items-center">
              {data.badges.map((b, idx) => (
                <Badge key={idx} variant="outline" size="xs" className={cn("px-1.5 py-0.5 font-bold tracking-wider shadow-xs font-mono text-[10px] uppercase", b.className)}>
                  {b.label}
                </Badge>
              ))}
            </div>
          )}

          {/* Air Date / Year with Calendar Icon */}
          {(details?.airDate || details?.year) && (
            <span className="gap-1 inline-flex items-center text-grey-vibrant select-none">
              <IconCalendar className="size-3.5 shrink-0 text-grey-vibrant/80" aria-hidden="true" />
              <span>{details.airDate ?? details.year}</span>
            </span>
          )}

          {/* Duration with Clock Icon */}
          {details?.duration && (
            <span className="gap-1 inline-flex items-center text-grey-vibrant select-none">
              <IconClock className="size-3.5 shrink-0 text-grey-vibrant/80" aria-hidden="true" />
              <span>{typeof details.duration === "number" ? `${details.duration}m` : details.duration}</span>
            </span>
          )}
        </div>

        {/* Optional Description / Synopsis */}
        {shouldShowDescription && descriptionText && (
          <p title={descriptionText} className="mt-0.5 text-xs leading-relaxed line-clamp-2 text-grey-vibrant/80 select-none">
            {descriptionText}
          </p>
        )}
      </div>

      {/* 3. Hover Card popover */}
      {showHoverCard && <BorealisCardHoverContent />}
    </>
  )
}

// -----------------------------------------------------------------------------
