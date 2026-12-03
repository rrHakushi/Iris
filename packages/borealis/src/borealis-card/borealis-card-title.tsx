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

import { cn } from "@workspace/ui/lib/utils"

import { useBorealisCard } from "../borealis-card-context"

import type { BorealisCardTitleProps } from "../types"

// 3. BorealisCard.Title

// -----------------------------------------------------------------------------
export function BorealisCardTitle({
  className,
  showSubtitle: overrideShowSubtitle,
  showDescription: overrideShowDescription,
  titleClassName,
  subtitleClassName,
  descriptionClassName,
}: BorealisCardTitleProps) {
  const { data, config } = useBorealisCard()
  const shouldShowSubtitle = overrideShowSubtitle ?? config.showSubtitle ?? true
  const shouldShowDescription =
    overrideShowDescription ?? config.showDescription ?? false

  const descriptionText = data.description || data.hoverDetails?.description

  return (
    <div className={cn("flex min-w-0 flex-col gap-0.5 px-1 py-1.5", className)}>
      {data.href && data.href !== "#" ? (
        <Link
          href={data.href}
          title={data.title}
          className={cn(
            "block truncate font-mono text-xs font-bold text-foreground transition-colors hover:text-primary hover:underline sm:text-sm",
            titleClassName
          )}
        >
          {data.title}
        </Link>
      ) : (
        <span
          title={data.title}
          className={cn(
            "block truncate font-mono text-xs font-bold text-foreground sm:text-sm",
            titleClassName
          )}
        >
          {data.title}
        </span>
      )}

      {shouldShowSubtitle && (data.titleNative || data.titleSecondary) && (
        <span
          title={data.titleNative ?? data.titleSecondary ?? ""}
          className={cn(
            "block truncate font-mono text-[10px] tracking-tight text-muted-foreground/80",
            subtitleClassName
          )}
        >
          {data.titleNative ?? data.titleSecondary}
        </span>
      )}

      {shouldShowDescription && descriptionText && (
        <p
          title={descriptionText}
          className={cn(
            "mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground/80 select-none",
            descriptionClassName
          )}
        >
          {descriptionText}
        </p>
      )}
    </div>
  )
}
