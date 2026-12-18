"use client"

import React from "react"
import Link from "next/link"

import { cn } from "@NamelessLiberty/hephaestus"

import { useBorealisCard } from "../borealis-card-context"
import { getMediaDetailHref } from "@NamelessLiberty/borealis/lib/media-routes"
import type { BorealisCardExtrasProps } from "../types"

// -----------------------------------------------------------------------------
// 4. BorealisCard.Extras
// -----------------------------------------------------------------------------
export function BorealisCardExtras({ className, showActor = true, showMetaPills = true, showSubtext = true }: BorealisCardExtrasProps) {
  const { data, config } = useBorealisCard()

  if (config.showExtras === false) {
    return null
  }

  if (Boolean(data.listStatus) || (config.showProgress !== false && Boolean(data.progress))) {
    return null
  }

  // 1. Character Voice Actor row (matches provided reference screenshot)
  if (data.type === "character" && showActor && data.actor) {
    const actor = data.actor
    return (
      <div className={cn("gap-2 px-1 pt-1.5 pb-0.5 mt-auto flex items-center border-t border-border/40 text-[10px]", className)}>
        {actor.image ? (
          <img src={actor.image} alt={actor.namePrimary} loading="lazy" className="size-5 shrink-0 rounded-full object-cover ring-1 ring-border/50" />
        ) : (
          <div className="size-5 font-bold flex shrink-0 items-center justify-center rounded-full bg-(--accent) text-[8px] text-grey-vibrant">VA</div>
        )}

        <div className="min-w-0 flex flex-1 flex-col">
          <Link href={`/borealis/people/${actor.id}`} title={actor.namePrimary} className="font-semibold text-cyan-400 hover:text-cyan-300 dark:text-cyan-400 truncate text-[11px] hover:underline">
            {actor.namePrimary}
          </Link>
          {actor.language && <span className="truncate text-[10px] text-grey-vibrant/80">{actor.language}</span>}
        </div>
      </div>
    )
  }

  // 1b. Character Media Appearance row (used on Person/Staff voiced characters)
  if (data.type === "character" && showActor && data.media) {
    const media = data.media
    const mediaHref = getMediaDetailHref(media.mediaType, media.id)
    const extraCount = data.appearances && data.appearances.length > 1 ? data.appearances.length - 1 : 0
    const metaLabel = [media.format, media.year, extraCount > 0 ? `+${extraCount} more` : null].filter(Boolean).join(" • ")
    return (
      <div className={cn("gap-2 px-1 pt-1.5 pb-0.5 mt-auto flex items-center border-t border-border/40 text-[10px]", className)}>
        {media.coverImage ? (
          <img src={media.coverImage} alt={media.titlePrimary} loading="lazy" className="h-6 w-4.5 rounded-xs shrink-0 object-cover ring-1 ring-border/50" />
        ) : (
          <div className="size-5 rounded-xs font-bold flex shrink-0 items-center justify-center bg-(--accent) text-[8px] text-grey-vibrant">{media.mediaType.slice(0, 2)}</div>
        )}

        <div className="min-w-0 flex flex-1 flex-col">
          <Link href={mediaHref} title={media.titlePrimary} className="font-semibold text-cyan-400 hover:text-cyan-300 dark:text-cyan-400 truncate text-[11px] hover:underline">
            {media.titlePrimary}
          </Link>
          {metaLabel && <span className="truncate text-[10px] text-grey-vibrant/80">{metaLabel}</span>}
        </div>
      </div>
    )
  }

  // 2. Staff Person subtext (role / occupation)
  if (data.type === "staff" && showSubtext && data.subtext) {
    return (
      <div className={cn("px-1 pt-1.5 pb-0.5 mt-auto border-t border-border/40 text-[10px] text-grey-vibrant", className)}>
        <span className="font-medium line-clamp-1">{data.subtext}</span>
      </div>
    )
  }

  // 3. Media Metadata Pills / Studio
  if (showMetaPills && (data.metaPills?.length || data.subtext)) {
    return (
      <div className={cn("gap-1 px-1 pt-1.5 pb-0.5 mt-auto flex items-center border-t border-border/40 text-[10px] text-grey-vibrant", className)}>
        {data.subtext ? (
          <span className="font-medium line-clamp-1 truncate text-grey-vibrant/90">{data.subtext}</span>
        ) : data.metaPills && data.metaPills.length > 0 ? (
          <span className="line-clamp-1 truncate text-grey-vibrant/75">{data.metaPills.join(" • ")}</span>
        ) : null}
      </div>
    )
  }

  return null
}
