"use client"

import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"

import { cn } from "@NamelessLiberty/hephaestus"

import { useBorealisCard } from "../borealis-card-context"

import type { BorealisCardTitleProps } from "../types"

// 3. BorealisCard.Title

// -----------------------------------------------------------------------------
export function BorealisCardTitle({ className, showSubtitle: overrideShowSubtitle, showDescription: overrideShowDescription, titleClassName, subtitleClassName, descriptionClassName }: BorealisCardTitleProps) {
  const { data, config } = useBorealisCard()
  const shouldShowSubtitle = overrideShowSubtitle ?? config.showSubtitle ?? true
  const shouldShowDescription = overrideShowDescription ?? config.showDescription ?? false

  const descriptionText = data.description || data.hoverDetails?.description

  return (
    <div className={cn("min-w-0 gap-0.5 px-2.5 py-2 flex flex-col", className)}>
      {data.href && data.href !== "#" ? (
        <Link href={data.href} title={data.title} className={cn("text-xs font-bold sm:text-sm block truncate font-mono text-foreground transition-colors hover:text-primary-vibrant hover:underline", titleClassName)}>
          {data.title}
        </Link>
      ) : (
        <span title={data.title} className={cn("text-xs font-bold sm:text-sm block truncate font-mono text-foreground", titleClassName)}>
          {data.title}
        </span>
      )}

      {shouldShowSubtitle && (data.titleNative || data.titleSecondary) && (
        <span title={data.titleNative ?? data.titleSecondary ?? ""} className={cn("tracking-tight block truncate font-mono text-[10px] text-grey-vibrant/80", subtitleClassName)}>
          {data.titleNative ?? data.titleSecondary}
        </span>
      )}

      {shouldShowDescription && descriptionText && (
        <p title={descriptionText} className={cn("mt-0.5 leading-snug line-clamp-2 text-[11px] text-grey-vibrant/80 select-none", descriptionClassName)}>
          {descriptionText}
        </p>
      )}
    </div>
  )
}
