"use client"

import * as React from "react"

import { cn } from "../../lib/utils"

/**
 * Props accepted by {@link AvatarOverlay}.
 */
export interface AvatarOverlayProps extends React.ComponentPropsWithoutRef<"div"> {
  /** Shows the overlay only when hovering/focusing the parent {@link Avatar}. Defaults to `true`. */
  visibleOnHover?: boolean
  /** Applies a subtle backdrop blur behind the overlay content. Defaults to `false`. */
  blur?: boolean
}

/**
 * Interactive or informational overlay rendered inside an {@link Avatar} (e.g. edit/upload icon).
 */
export function AvatarOverlay({
  className,
  visibleOnHover = true,
  blur = false,
  ...props
}: AvatarOverlayProps) {
  return (
    <div
      data-slot="avatar-overlay"
      className={cn(
        "absolute inset-0 z-10 flex items-center justify-center rounded-[inherit] bg-black/55 text-white transition-opacity duration-150",
        blur && "[backdrop-filter:blur(var(--blur-low))]",
        visibleOnHover
          ? "opacity-0 group-hover/avatar:opacity-100 group-focus-within/avatar:opacity-100"
          : "opacity-100",
        "[&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    />
  )
}
