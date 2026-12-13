"use client"

import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"

import { IconCheck, IconStar, IconX } from "@NamelessLiberty/hephaestus/icons"

import {
  Button,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownTrigger,
  cn,
} from "@NamelessLiberty/hephaestus"
import { useBorealisCard } from "../borealis-card-context"

import { normalizeListStatus, type ListStatus } from "../media-list-status-text"
import type { BorealisCardImageProps } from "../types"

import { SCORE_OPTIONS, getEntityFallbackIcon } from "./shared"
import { BorealisCardStatusProgress } from "./borealis-card-status-progress"

// 2. BorealisCard.Image

// -----------------------------------------------------------------------------
export function BorealisCardImage({ className, aspectRatio, showBadges: overrideShowBadges, onScoreChange, children }: BorealisCardImageProps) {
  const { data, config, localScore, setLocalScore, localStatus, localProgress } = useBorealisCard()
  const [imageError, setImageError] = useState(false)

  const effectiveRatio = aspectRatio ?? config.aspectRatio ?? data.aspectRatio
  const shouldShowBadges = overrideShowBadges ?? config.showBadges ?? true

  const scoreFormatted = data.hoverDetails?.scoreFormatted
  const isEntity = data.type === "character" || data.type === "characters" || data.type === "staff" || data.type === "people" || data.type === "studio" || data.type === "studios" || data.type === "episode" || data.type === "episodes"
  const effectiveOnScoreChange = onScoreChange ?? config.onScoreChange

  const containerClassName = cn(
    "relative block w-full overflow-hidden rounded-(--radius-lg) bg-(--accent) outline-none select-none focus-visible:ring-2 focus-visible:ring-primary",
    effectiveRatio === "square" && "aspect-square",
    (effectiveRatio === "poster" || !effectiveRatio) && "aspect-2/3 aspect-[2/3]",
    effectiveRatio === "video" && "aspect-video",
    className
  )

  const content = (
    <>
      {data.image && !imageError ? (
        <img src={data.image} alt={data.title} loading="lazy" onError={() => setImageError(true)} className="size-full rounded-xl object-cover" />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-1.5 p-3 text-grey-vibrant/60">
          {getEntityFallbackIcon(data.type)}
          <span className="text-center text-[10px] font-medium capitalize">{data.type}</span>
        </div>
      )}

      {/* Top-Left Overlaid Status & Progress */}
      <div className="pointer-events-none absolute start-1.5 top-1.5 z-10 flex max-w-[calc(100%-0.75rem)] items-center">
        <BorealisCardStatusProgress />
      </div>

      {/* Bottom gradient shadow for badge legibility */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

      {/* Bottom Overlaid Badges: Format / Role Badges + Score Badge right next to each other */}
      {shouldShowBadges && (data.badges.length > 0 || !isEntity) && (
        <div className="pointer-events-none absolute start-1.5 bottom-1.5 z-10 flex flex-wrap items-center gap-1">
          {data.badges.map((badge, idx) => (
            <span key={idx} className={cn("inline-flex items-center justify-center rounded-md px-1.5 py-0.5 font-mono text-[10px] font-black tracking-wider uppercase shadow-md transition-colors", badge.className)}>
              {badge.label}
            </span>
          ))}

          {/* Score Badge next to Format Badge for all media types */}
          {!isEntity &&
            (() => {
              const entryScore =
                localScore !== undefined
                  ? localScore
                  : typeof data.raw?.entry?.score === "number" && data.raw.entry.score > 0
                    ? data.raw.entry.score
                    : typeof data.raw?.score === "number" && data.raw.score > 0
                      ? data.raw.score
                      : typeof data.hoverDetails?.userScore === "number" && data.hoverDetails.userScore > 0
                        ? data.hoverDetails.userScore
                        : null
              const currentScoreNum = entryScore ?? (typeof data.hoverDetails?.score === "number" && data.hoverDetails.score > 0 ? data.hoverDetails.score : null)
              const displayScore = effectiveOnScoreChange || config.onSaveEntry ? (entryScore !== null && entryScore > 0 ? (entryScore > 10 ? (entryScore / 10).toFixed(1) : entryScore.toFixed(1)) : "N/A") : (scoreFormatted ?? "N/A")
              const hasScore = displayScore !== "N/A"

              const handleScoreSelect = (scoreVal: number | null) => {
                setLocalScore?.(scoreVal)
                if (effectiveOnScoreChange) {
                  effectiveOnScoreChange(scoreVal)
                } else if (config.onSaveEntry) {
                  config.onSaveEntry({
                    status: localStatus ?? normalizeListStatus(data.raw?.entry?.status ?? data.hoverDetails?.listStatus) ?? "IN_PROGRESS",
                    score: scoreVal,
                    progress: localProgress ?? data.progress?.current ?? data.raw?.entry?.progress ?? 0,
                  })
                }
              }

              if (effectiveOnScoreChange || config.onSaveEntry) {
                return (
                  <div
                    className="pointer-events-auto"
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                    }}
                  >
                    <Dropdown>
                      <DropdownTrigger
                        variant="ghost"
                        size="xs"
                        effect="frost"
                        className={cn(
                          "h-5 cursor-pointer gap-1 px-1.5 text-[10px] font-black shadow-md select-none",
                          hasScore ? "border-primary/50 bg-(--surface)/90! text-(--foreground)!" : "border-(--border) bg-(--surface)/90! text-(--foreground)/75!"
                        )}
                        aria-label={`Score: ${displayScore}. Click to change.`}
                      >
                        <IconStar className={cn("size-3", hasScore ? "text-primary-vibrant" : "text-grey-vibrant")} />
                        <span>{displayScore}</span>
                      </DropdownTrigger>
                      <DropdownContent
                        side="bottom"
                        align="start"
                        effect="frost"
                        className="z-[100]! max-h-[140px] w-auto min-w-[115px] [scrollbar-width:thin] overflow-y-auto overscroll-contain text-[10px] shadow-2xl"
                      >
                        {SCORE_OPTIONS.map((scoreVal) => {
                          const isSelected = currentScoreNum !== null && (currentScoreNum === scoreVal || currentScoreNum / 10 === scoreVal || currentScoreNum === scoreVal * 10)
                          return (
                            <DropdownItem
                              key={scoreVal}
                              onClick={() => handleScoreSelect(scoreVal)}
                              className="flex min-h-6 cursor-pointer items-center gap-1.5 px-2 py-1 text-[10px] font-medium"
                            >
                              <IconStar className="size-3 shrink-0 text-primary-vibrant" />
                              <span className={cn(isSelected && "font-bold text-(--foreground)")}>
                                {scoreVal} <span className="text-primary-vibrant">/</span> 10
                              </span>
                              {isSelected && <IconCheck className="ms-auto size-3 shrink-0 text-primary-vibrant" />}
                            </DropdownItem>
                          )
                        })}
                        <DropdownItem
                          onClick={() => handleScoreSelect(null)}
                          className="flex min-h-6 cursor-pointer items-center gap-1.5 px-2 py-1 text-[9px] font-medium text-primary-vibrant"
                        >
                          <IconX className="size-3 shrink-0 text-primary-vibrant" />
                          <span>N/A</span>
                          {!hasScore && <IconCheck className="ms-auto size-3 shrink-0 text-primary-vibrant" />}
                        </DropdownItem>
                      </DropdownContent>
                    </Dropdown>
                  </div>
                )
              }

              return (
                <div
                  className={cn(
                    "inline-flex h-5 items-center gap-1 rounded-(--radius-md) border bg-(--surface)/90 px-1.5 font-mono text-[10px] font-black shadow-md backdrop-blur-md",
                    hasScore ? "border-primary/50 text-(--foreground)" : "border-(--border) text-(--foreground)/75"
                  )}
                >
                  <IconStar className={cn("size-3", hasScore ? "text-primary-vibrant" : "text-(--foreground)/60")} />
                  <span>{displayScore}</span>
                </div>
              )
            })()}
        </div>
      )}

      {children}
    </>
  )

  if (data.href && data.href !== "#") {
    return (
      <Link href={data.href} className={containerClassName}>
        {content}
      </Link>
    )
  }

  return <div className={containerClassName}>{content}</div>
}
