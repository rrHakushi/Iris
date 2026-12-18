"use client"

import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { createPortal } from "react-dom"
import { Checkbox } from "@NamelessLiberty/hephaestus"
import { cn } from "@NamelessLiberty/hephaestus"
import { IconCalendar, IconClock, IconDeviceTv, IconMovie } from "@NamelessLiberty/hephaestus/icons"
import { normalizeServarrBorealisData, type ServarrCardKind } from "./servarr-normalizer"
import type { ServarrApp } from "./servarr-client"
import type { BorealisNormalizedData } from "../types"

export interface ServarrMediaCardProps {
  item: any
  app: ServarrApp
  kind: ServarrCardKind
  variant?: "poster" | "overview" | "banner"
  qualityProfileName?: string
  href?: string
  selectable?: boolean
  selected?: boolean
  onToggleSelect?: (id: number) => void
}

function ServarrProgressPill({ data }: { data: BorealisNormalizedData }) {
  if (!data.progress) return null
  const { current, max, unit } = data.progress
  const isComplete = typeof max === "number" && max > 0 && current >= max
  const label = typeof max === "number" ? `${current}/${max}${unit ? ` ${unit}` : ""}` : `${current}${unit ? ` ${unit}` : ""}`

  return (
    <span
      className={cn(
        "px-1.5 py-0.5 font-bold tracking-tight backdrop-blur-md inline-flex items-center rounded-md border font-mono text-[10px] shadow-md",
        isComplete ? "border-emerald-500/40 bg-zinc-950/85 text-emerald-400" : "border-zinc-700/70 bg-zinc-950/85 text-zinc-200"
      )}
    >
      {label}
    </span>
  )
}

interface HoverPortalProps {
  isOpen: boolean
  anchorRef: React.RefObject<HTMLDivElement | null>
  data: BorealisNormalizedData
  onMouseEnter: () => void
  onMouseLeave: () => void
}

function ServarrCardHoverPopover({ isOpen, anchorRef, data, onMouseEnter, onMouseLeave }: HoverPortalProps) {
  const [mounted, setMounted] = useState(false)
  const [coords, setCoords] = useState<{
    top: number
    left: number
    maxHeight: number
    placement: "left" | "right"
  } | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!isOpen || !anchorRef.current || typeof window === "undefined") {
      setCoords(null)
      return
    }

    const update = () => {
      if (!anchorRef.current) return
      const rect = anchorRef.current.getBoundingClientRect()
      const vw = window.innerWidth
      const vh = window.innerHeight
      const width = Math.min(384, vw - 24)
      const gap = 14
      const spaceRight = vw - rect.right
      const spaceLeft = rect.left

      const placement: "left" | "right" = spaceRight >= width + gap ? "right" : spaceLeft >= width + gap ? "left" : spaceRight >= spaceLeft ? "right" : "left"

      const left = placement === "right" ? Math.min(rect.right + gap, vw - width - 12) : Math.max(12, rect.left - width - gap)
      const top = Math.max(12, Math.min(rect.top, vh - 360))
      const maxHeight = Math.max(240, vh - top - 16)

      setCoords({ top, left, maxHeight, placement })
    }

    update()
    window.addEventListener("scroll", update, true)
    window.addEventListener("resize", update)
    return () => {
      window.removeEventListener("scroll", update, true)
      window.removeEventListener("resize", update)
    }
  }, [isOpen, anchorRef])

  if (!mounted || !isOpen || !coords) return null

  const details = data.hoverDetails
  const description = details?.description || data.description
  const heroImage = details?.bannerImage || data.image

  const popover = (
    <div
      role="tooltip"
      onClick={(e) => e.stopPropagation()}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{
        position: "fixed",
        top: coords.top,
        left: coords.left,
        maxHeight: `${coords.maxHeight}px`,
        zIndex: 9999,
      }}
      className="w-80 animate-in rounded-2xl shadow-2xl backdrop-blur-2xl fade-in-0 zoom-in-95 sm:w-96 flex max-w-[calc(100vw-24px)] [scrollbar-width:thin] [scrollbar-color:var(--border)_transparent] flex-col overflow-y-auto overscroll-contain border border-frost bg-frost text-primary-vibrant duration-150 select-text"
    >
      {/* Invisible Hover Bridge spanning the 14px gap */}
      <div className={cn("top-0 bottom-0 pointer-events-auto absolute z-0 bg-transparent", coords.placement === "right" ? "-left-[14px] w-[14px]" : "-right-[14px] w-[14px]")} aria-hidden="true" />

      {heroImage && (
        <div className="h-28 relative w-full shrink-0 overflow-hidden bg-accent">
          <img src={heroImage} alt={data.title} className="size-full object-cover" />
          <div className="inset-0 from-black/80 via-black/30 absolute bg-gradient-to-t to-transparent" />
        </div>
      )}

      <div className="gap-3 p-4 flex flex-col">
        <div className="gap-0.5 flex flex-col">
          <h4 className="text-sm font-extrabold sm:text-base line-clamp-2 font-mono text-foreground">
            {data.href && data.href !== "#" ? (
              <Link href={data.href} className="text-foreground transition-colors hover:text-primary-vibrant hover:underline">
                {data.title}
              </Link>
            ) : (
              data.title
            )}
          </h4>
          {data.titleNative && data.titleNative !== data.title && <span className="mt-0.5 text-xs block truncate font-mono text-grey-vibrant">{data.titleNative}</span>}
        </div>

        <div className="gap-2 text-xs font-medium flex flex-wrap items-center text-grey-vibrant">
          {details?.format && <span className="px-1.5 py-0.5 font-bold inline-flex items-center rounded-md border border-frost bg-frost font-mono text-[10px] text-foreground uppercase">{details.format}</span>}
          {details?.status && <span className="px-1.5 py-0.5 font-semibold inline-flex items-center rounded-md border border-border/60 bg-accent/70 font-mono text-[10px] text-foreground capitalize">{details.status}</span>}
          {details?.year && (
            <span className="gap-1 inline-flex items-center font-mono text-[11px] text-foreground">
              <IconCalendar className="size-3 text-primary-vibrant" />
              <span>{details.year}</span>
            </span>
          )}
          {details?.duration && (
            <span className="gap-1 inline-flex items-center font-mono text-[11px] text-foreground">
              <IconClock className="size-3 text-primary-vibrant" />
              <span>{details.duration}</span>
            </span>
          )}
        </div>

        {description && <p className="text-xs leading-relaxed line-clamp-5 font-sans text-foreground/90">{description}</p>}

        {details?.genres && details.genres.length > 0 && (
          <div className="gap-1.5 pt-2.5 flex flex-wrap border-t border-border/60">
            {details.genres.map((genre, idx) => (
              <span key={idx} className="px-2 py-0.5 font-semibold shadow-xs rounded-md border border-border/60 bg-accent/70 font-mono text-[10px] text-foreground">
                {genre}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )

  return createPortal(popover, document.body)
}

export function ServarrMediaCard({ item, app, kind, variant = "poster", qualityProfileName, href, selectable = false, selected = false, onToggleSelect }: ServarrMediaCardProps) {
  const data = normalizeServarrBorealisData(item, {
    app,
    kind,
    qualityProfileName,
    href,
    preferBanner: variant === "banner",
  })

  const cardRef = useRef<HTMLDivElement>(null)
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [isHovered, setIsHovered] = useState(false)
  const [imageError, setImageError] = useState(false)

  const handleMouseEnter = () => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
    hoverTimerRef.current = setTimeout(() => setIsHovered(true), 160)
  }

  const handleMouseLeave = () => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
    hoverTimerRef.current = setTimeout(() => setIsHovered(false), 140)
  }

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
    }
  }, [])

  const numericId = Number(item?.id)
  const stopNav = (e: React.SyntheticEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const FallbackIcon = data.type === "tv" ? IconDeviceTv : IconMovie

  if (variant === "overview") {
    return (
      <div
        ref={cardRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="bcard group/bcard gap-3 rounded-2xl p-2 hover:border-primary/50 hover:shadow-primary/5 sm:gap-4 relative flex w-full flex-row items-center border border-border/60 bg-surface text-start text-primary-vibrant transition-all duration-200 hover:shadow-lg"
      >
        <div className="w-20 rounded-xl sm:w-24 relative aspect-2/3 shrink-0 overflow-hidden bg-accent select-none">
          {data.href && data.href !== "#" ? (
            <Link href={data.href} className="focus-visible:ring-primary block size-full outline-none focus-visible:ring-2">
              {data.image && !imageError ? (
                <img src={data.image} alt={data.title} loading="lazy" onError={() => setImageError(true)} className="rounded-xl size-full object-cover" />
              ) : (
                <div className="gap-1 p-2 flex size-full flex-col items-center justify-center text-grey-vibrant/60">
                  <FallbackIcon className="size-6" />
                </div>
              )}
            </Link>
          ) : (
            <div className="block size-full">
              {data.image && !imageError ? (
                <img src={data.image} alt={data.title} loading="lazy" onError={() => setImageError(true)} className="rounded-xl size-full object-cover" />
              ) : (
                <div className="gap-1 p-2 flex size-full flex-col items-center justify-center text-grey-vibrant/60">
                  <FallbackIcon className="size-6" />
                </div>
              )}
            </div>
          )}
          {selectable && Number.isFinite(numericId) && onToggleSelect && (
            <div onClick={stopNav} className="start-1.5 top-1.5 bg-zinc-950/85 p-1 backdrop-blur-sm absolute z-10 flex items-center justify-center rounded-md">
              <Checkbox checked={selected} onChange={() => onToggleSelect(numericId)} aria-label={`Select ${data.title}`} />
            </div>
          )}
        </div>

        <div className="min-w-0 gap-1.5 pe-1 flex flex-1 flex-col">
          <div className="min-w-0">
            {data.href && data.href !== "#" ? (
              <Link href={data.href} title={data.title} className="text-sm font-bold tracking-tight sm:text-base line-clamp-1 font-mono text-foreground transition-colors hover:text-primary-vibrant hover:underline">
                {data.title}
              </Link>
            ) : (
              <span title={data.title} className="text-sm font-bold tracking-tight sm:text-base line-clamp-1 font-mono text-foreground">
                {data.title}
              </span>
            )}
            {data.subtext && <span className="block truncate font-mono text-[11px] text-grey-vibrant">{data.subtext}</span>}
          </div>

          <div className="gap-1.5 flex flex-wrap items-center">
            <ServarrProgressPill data={data} />
          </div>

          {data.description && <p className="text-xs leading-snug line-clamp-2 text-grey-vibrant">{data.description}</p>}
        </div>

        <ServarrCardHoverPopover open={isHovered} anchorRef={cardRef} data={data} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} />
      </div>
    )
  }

  return (
    <div
      ref={cardRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="bcard group/bcard rounded-2xl p-1.5 hover:border-primary/50 hover:shadow-primary/5 relative flex w-full flex-col border border-border/60 bg-surface text-primary-vibrant transition-all duration-200 hover:shadow-lg"
    >
      <div className={cn("rounded-xl relative w-full overflow-hidden bg-accent select-none", variant === "banner" ? "aspect-video" : "aspect-2/3")}>
        {data.href && data.href !== "#" ? (
          <Link href={data.href} className="focus-visible:ring-primary block size-full outline-none focus-visible:ring-2">
            {data.image && !imageError ? (
              <img src={data.image} alt={data.title} loading="lazy" onError={() => setImageError(true)} className="rounded-xl size-full object-cover" />
            ) : (
              <div className="gap-1.5 p-3 flex size-full flex-col items-center justify-center text-grey-vibrant/60">
                <FallbackIcon className="size-8" />
                <span className="font-medium text-center text-[10px] capitalize">{data.type}</span>
              </div>
            )}
          </Link>
        ) : (
          <div className="block size-full">
            {data.image && !imageError ? (
              <img src={data.image} alt={data.title} loading="lazy" onError={() => setImageError(true)} className="rounded-xl size-full object-cover" />
            ) : (
              <div className="gap-1.5 p-3 flex size-full flex-col items-center justify-center text-grey-vibrant/60">
                <FallbackIcon className="size-8" />
                <span className="font-medium text-center text-[10px] capitalize">{data.type}</span>
              </div>
            )}
          </div>
        )}

        {/* Top-Start Checkbox + Progress Pill */}
        <div className="start-1.5 top-1.5 gap-1 pointer-events-none absolute z-10 flex items-center">
          {selectable && Number.isFinite(numericId) && onToggleSelect && (
            <div onClick={stopNav} className="bg-zinc-950/85 p-1 backdrop-blur-sm pointer-events-auto flex items-center justify-center rounded-md">
              <Checkbox checked={selected} onChange={() => onToggleSelect(numericId)} aria-label={`Select ${data.title}`} />
            </div>
          )}
          <ServarrProgressPill data={data} />
        </div>
      </div>

      {/* Title & Compact Subtitle */}
      <div className="min-w-0 gap-0.5 px-1 py-1.5 flex flex-col">
        {data.href && data.href !== "#" ? (
          <Link href={data.href} title={data.title} className="text-xs font-bold sm:text-sm block truncate font-mono text-foreground transition-colors hover:text-primary-vibrant hover:underline">
            {data.title}
          </Link>
        ) : (
          <span title={data.title} className="text-xs font-bold sm:text-sm block truncate font-mono text-foreground">
            {data.title}
          </span>
        )}
        {data.subtext && (
          <span title={data.subtext} className="tracking-tight block truncate font-mono text-[10px] text-grey-vibrant/80">
            {data.subtext}
          </span>
        )}
      </div>

      <ServarrCardHoverPopover open={isHovered} anchorRef={cardRef} data={data} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} />
    </div>
  )
}
