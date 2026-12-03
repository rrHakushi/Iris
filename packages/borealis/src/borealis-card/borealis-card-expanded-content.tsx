"use client"

import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import Link from "next/link"

import { IconCalendar, IconClock } from "@tabler/icons-react"

import { cn } from "@workspace/ui/lib/utils"

import { useBorealisCard } from "../borealis-card-context"

import type { BorealisCardExpandedContentProps } from "../types"

import { cleanMediaDescription, getEntityFallbackIcon } from "./shared"
import { BorealisCardHoverContent } from "./borealis-card-hover-content"

// 5.5 BorealisCard.ExpandedContent

// -----------------------------------------------------------------------------
export function BorealisCardExpandedContent({
  imagePosition,
  priority = false,
  showHoverCard = true,
  className,
}: BorealisCardExpandedContentProps) {
  const { data, config } = useBorealisCard()
  const [imageError, setImageError] = useState(false)

  const effectiveRatio = config.aspectRatio ?? data.aspectRatio ?? "video"
  const details = data.hoverDetails
  const shouldShowSubtitle = config.showSubtitle ?? true
  const shouldShowDescription = config.showDescription ?? false
  const descriptionText = useMemo(
    () => cleanMediaDescription(data.description || details?.description),
    [data.description, details?.description]
  )

  return (
    <>
      {/* 1. Thumbnail Image on Left or Right */}
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-xl bg-muted select-none",
          effectiveRatio === "video" && "aspect-video w-32 sm:w-44 md:w-52",
          effectiveRatio === "poster" && "aspect-2/3 w-20 sm:w-28",
          effectiveRatio === "square" && "aspect-square w-20 sm:w-28",
          className
        )}
      >
        {data.href && data.href !== "#" ? (
          <Link
            href={data.href}
            tabIndex={-1}
            aria-hidden="true"
            className="block size-full outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {data.image && !imageError ? (
              <img
                src={data.image}
                alt={data.title}
                loading={priority ? "eager" : "lazy"}
                onError={() => setImageError(true)}
                className="size-full rounded-xl object-cover"
              />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-1 p-2 text-muted-foreground/60">
                {getEntityFallbackIcon(data.type)}
                <span className="text-center text-[10px] font-medium capitalize">
                  {data.type}
                </span>
              </div>
            )}
          </Link>
        ) : (
          <div className="block size-full">
            {data.image && !imageError ? (
              <img
                src={data.image}
                alt={data.title}
                loading={priority ? "eager" : "lazy"}
                onError={() => setImageError(true)}
                className="size-full rounded-xl object-cover"
              />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-1 p-2 text-muted-foreground/60">
                {getEntityFallbackIcon(data.type)}
                <span className="text-center text-[10px] font-medium capitalize">
                  {data.type}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Header Content next to Image (matching hoverCard header) */}
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 pe-1">
        {/* Title */}
        <div className="flex min-w-0 flex-col gap-0.5">
          {data.href && data.href !== "#" ? (
            <Link
              href={data.href}
              title={data.title}
              className="line-clamp-2 font-mono text-sm font-bold tracking-tight text-primary transition-colors group-hover/bcard:underline sm:text-base"
            >
              {data.title}
            </Link>
          ) : (
            <span
              title={data.title}
              className="line-clamp-2 font-mono text-sm font-bold tracking-tight text-primary sm:text-base"
            >
              {data.title}
            </span>
          )}

          {shouldShowSubtitle && (data.titleNative || data.titleSecondary) && (
            <span
              title={data.titleNative ?? data.titleSecondary ?? ""}
              className="line-clamp-1 font-mono text-xs tracking-tight text-muted-foreground/80"
            >
              {data.titleNative ?? data.titleSecondary}
            </span>
          )}
        </div>

        {/* Quick Meta Row: Badges, Air Date, Duration */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
          {/* Badges (EP badge, Airing, Upcoming, Filler, Recap, Format, Queued, etc.) */}
          {data.badges && data.badges.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              {data.badges.map((b, idx) => (
                <span
                  key={idx}
                  className={cn(
                    "inline-flex items-center justify-center rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase shadow-xs select-none",
                    b.className ||
                      "border border-border/60 bg-muted/50 text-foreground"
                  )}
                >
                  {b.label}
                </span>
              ))}
            </div>
          )}

          {/* Air Date / Year with Calendar Icon */}
          {(details?.airDate || details?.year) && (
            <span className="inline-flex items-center gap-1 text-muted-foreground select-none">
              <IconCalendar
                className="size-3.5 shrink-0 text-muted-foreground/80"
                aria-hidden="true"
              />
              <span>{details.airDate ?? details.year}</span>
            </span>
          )}

          {/* Duration with Clock Icon */}
          {details?.duration && (
            <span className="inline-flex items-center gap-1 text-muted-foreground select-none">
              <IconClock
                className="size-3.5 shrink-0 text-muted-foreground/80"
                aria-hidden="true"
              />
              <span>
                {typeof details.duration === "number"
                  ? `${details.duration}m`
                  : details.duration}
              </span>
            </span>
          )}
        </div>

        {/* Optional Description / Synopsis */}
        {shouldShowDescription && descriptionText && (
          <p
            title={descriptionText}
            className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground/80 select-none"
          >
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
