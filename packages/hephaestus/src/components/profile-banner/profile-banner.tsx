"use client"

import * as React from "react"
import Image, { type ImageProps } from "next/image"

import { cn } from "../../lib/utils"
import { Badge } from "../badge/badge"

function isValidMediaUrl(url?: string | null): url is string {
  if (!url || typeof url !== "string") return false
  const trimmed = url.trim()
  return (
    trimmed !== "" &&
    trimmed !== "none" &&
    (trimmed.startsWith("/") ||
      trimmed.startsWith("http") ||
      trimmed.startsWith("data:") ||
      trimmed.startsWith("blob:"))
  )
}

export interface BannerImageProps
  extends Omit<ImageProps, "src" | "alt" | "className" | "fill"> {
  /** Image source URL. */
  src: string
  /** Accessible alternative text. */
  alt: string
  /** Optional class name applied to the outer container. */
  className?: string
  /** Optional class name applied to the foreground banner `Image`. */
  imgClassName?: string
}

/**
 * Renders a banner image over a solid surface background without any blurred backdrop or glow.
 * Uses `object-cover` on small screens so it scales cleanly, and `object-contain` on desktop.
 */
export function BannerImage({
  src,
  alt,
  className,
  imgClassName,
  sizes = "100vw",
  unoptimized = true,
  ...imgProps
}: BannerImageProps): React.JSX.Element {
  return (
    <div
      className={cn(
        "relative size-full overflow-hidden bg-(--surface)",
        className
      )}
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        unoptimized={unoptimized}
        className={cn(
          "object-cover object-center md:object-contain",
          imgClassName
        )}
        {...imgProps}
      />
    </div>
  )
}

export interface ProfileBannerProps {
  /** Banner image URL (renders fallback watermark when omitted). */
  bannerUrl?: string | null
  /** Optional transparent overlay image URL rendered over the banner. */
  bannerOverlayUrl?: string | null
  /** Avatar image URL. */
  avatarUrl?: string | null
  /** Avatar shape: `"circle"` (default) or `"poster"` (2:3 cover). */
  avatarShape?: "circle" | "poster"
  /** Optional avatar decoration frame URL. */
  avatarFrame?: string | null
  /** Primary display name (falls back to `username` or `"User"`). */
  displayName?: string | null
  /** Optional `@username` handle. */
  username?: string | null
  /** Optional inline style for the display name (e.g. gradient text). */
  nameStyle?: React.CSSProperties
  /** Optional class name for the display name (e.g. text effect classes). */
  nameClassName?: string
  /** Optional pronouns badge text. */
  pronouns?: string | null
  /** Optional status text shown in the speech bubble next to the avatar. */
  statusText?: string | null
  /** Optional compact badge rendered on the top-left of the avatar/poster (e.g. `"12 / 12 Ep"`). */
  avatarBadge?: string | null
  /** Optional watermark text when no `bannerUrl` is set. Defaults to `"IRIS"`. */
  fallbackWatermark?: string
  /** Action buttons rendered on the top-right below the banner (opposite the avatar). */
  actions?: React.ReactNode
  /** Extra content rendered below the identity row (e.g. metadata chips, badges). */
  children?: React.ReactNode
  /** Right-aligned slot on the identity row (e.g. view switcher tabs or social links). */
  rightContent?: React.ReactNode
  /** Optional outer class name. */
  className?: string
}

/**
 * Generic profile hero banner with overlapping avatar, optional frame, status bubble,
 * action toolbar, and identity/navigation row.
 */
export function ProfileBanner({
  bannerUrl,
  bannerOverlayUrl,
  avatarUrl,
  avatarShape = "circle",
  avatarFrame,
  displayName,
  username,
  nameStyle,
  nameClassName,
  pronouns,
  statusText,
  avatarBadge,
  fallbackWatermark = "IRIS",
  actions,
  children,
  rightContent,
  className,
}: ProfileBannerProps): React.JSX.Element {
  const trimmedDisplay = displayName?.trim()
  const nameToShow = trimmedDisplay || username || "User"
  const showUsername = Boolean(username)
  const initial = (nameToShow ? nameToShow.charAt(0) : "U").toUpperCase()
  const hasValidBanner = isValidMediaUrl(bannerUrl)
  const hasValidOverlay = isValidMediaUrl(bannerOverlayUrl)
  const hasValidAvatar = isValidMediaUrl(avatarUrl)
  const hasValidFrame = isValidMediaUrl(avatarFrame)

  return (
    <div
      className={cn(
        "relative w-full border-b border-(--border)/60 bg-(--surface)/20",
        className
      )}
    >
      <div className="w-full px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
        {/* 1. Hero Banner */}
        <div className="relative h-36 w-full overflow-hidden rounded-2xl border border-(--border) bg-(--surface) shadow-md sm:h-48 sm:rounded-3xl md:aspect-[6/1] md:h-auto">
          {hasValidBanner ? (
            <BannerImage src={bannerUrl!} alt={`${nameToShow}'s banner`} />
          ) : (
            <div className="flex size-full items-center justify-end bg-gradient-to-br from-(--surface) via-(--background) to-(--accent)/30 pr-8 select-none">
              <span className="font-heading text-7xl font-black tracking-tighter opacity-15 md:text-8xl">
                {fallbackWatermark}
              </span>
            </div>
          )}

          {hasValidOverlay && (
            <div className="pointer-events-none absolute inset-0 z-1 select-none">
              <Image
                src={bannerOverlayUrl!}
                alt="Banner Overlay"
                fill
                sizes="100vw"
                priority
                unoptimized
                className="object-cover object-center"
              />
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 z-2 bg-gradient-to-t from-background/70 via-transparent to-transparent" />

          {actions && (
            <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5 sm:top-3 sm:right-3">
              {actions}
            </div>
          )}
        </div>

        {/* 2. Profile Details Bar */}
        <div className="relative z-10 w-full px-1 pb-4 sm:px-2">
          {/* Top Row: Avatar + Identity (and rightContent inline when no children) */}
          <div className="-mt-10 flex flex-col gap-3 sm:-mt-12 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex min-w-0 flex-1 items-end gap-3 sm:gap-4">
              <div
                className={cn(
                  "relative shrink-0",
                  avatarShape === "poster"
                    ? "w-24 aspect-[2/3] sm:w-28"
                    : "size-20 sm:size-24"
                )}
              >
                <div
                  className={cn(
                    "relative size-full overflow-hidden border-3 border-background bg-(--surface) shadow-2xl ring-1 ring-border/50",
                    avatarShape === "poster" ? "rounded-(--radius-md)" : "rounded-full"
                  )}
                >
                  {hasValidAvatar ? (
                    <Image
                      src={avatarUrl!}
                      alt={nameToShow}
                      fill
                      sizes="(max-width: 640px) 80px, 96px"
                      priority
                      unoptimized
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center bg-(--color-primary-vibrant)/15 font-heading text-xl font-black text-(--color-primary-vibrant) uppercase select-none sm:text-2xl">
                      {initial}
                    </div>
                  )}
                  {avatarBadge && (
                    <Badge
                      variant="dim"
                      size="xs"
                      effect="blur"
                      className="pointer-events-none absolute top-1.5 start-1.5 z-10 gap-1.5 border border-(--border)/60"
                    >
                      <span className="size-1.5 rounded-full bg-(--color-positive-vibrant)" />
                      {avatarBadge}
                    </Badge>
                  )}
                </div>

                {hasValidFrame && (
                  <div
                    className="pointer-events-none absolute z-20 select-none"
                    style={{
                      width: "130%",
                      height: "130%",
                      top: "-15%",
                      left: "-15%",
                    }}
                  >
                    <Image
                      src={avatarFrame!}
                      alt="Avatar Frame"
                      fill
                      sizes="(max-width: 640px) 104px, 125px"
                      unoptimized
                      priority
                      className="size-full object-contain"
                    />
                  </div>
                )}
              </div>

              {/* Name, Pronouns, Handle & Status */}
              <div className="min-w-0 flex-1 pb-0.5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <h1
                    className={cn(
                      "truncate font-heading text-xl font-bold tracking-tight sm:text-2xl",
                      nameClassName
                    )}
                    style={nameStyle}
                  >
                    {nameToShow}
                  </h1>

                  {pronouns && (
                    <Badge
                      variant="secondary"
                      className="rounded-xl px-2 py-0.5 text-[11px] font-medium"
                    >
                      {pronouns}
                    </Badge>
                  )}

                  {showUsername && (
                    <span className="font-mono text-xs font-medium text-(--color-grey-vibrant) sm:text-sm">
                      @{username}
                    </span>
                  )}

                  {statusText && (
                    <div className="hidden max-w-xs items-center md:flex">
                      <div className="flex shrink-0 items-center gap-0.5 pe-1.5 select-none">
                        <span className="size-1 rounded-full bg-border" />
                        <span className="size-1.5 rounded-full bg-border/90" />
                      </div>
                      <div className="truncate rounded-2xl border border-(--border)/70 bg-(--surface)/90 px-2.5 py-0.5 text-xs font-medium text-(--foreground) shadow-xs backdrop-blur-md">
                        {statusText}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {!children && rightContent && (
              <div className="shrink-0 pb-0.5">{rightContent}</div>
            )}
          </div>

          {statusText && (
            <div className="mt-2.5 md:hidden">
              <div className="inline-block max-w-full truncate rounded-xl border border-(--border)/70 bg-(--surface)/90 px-3 py-1 text-xs font-medium text-(--foreground) shadow-xs backdrop-blur-md">
                {statusText}
              </div>
            </div>
          )}

          {/* Secondary Row (only when children exist): Metadata/Badges on Left, rightContent on Right */}
          {children && (
            <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div className="min-w-0 space-y-2.5">{children}</div>
              {rightContent && (
                <div className="shrink-0">{rightContent}</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
