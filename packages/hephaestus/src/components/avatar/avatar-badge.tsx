"use client"

import * as React from "react"
import { cva } from "class-variance-authority"
import type { VariantProps } from "class-variance-authority"

import { cn } from "../../lib/utils"
import { useAvatar } from "./avatar-context"

/**
 * Supported status indicator presets for {@link AvatarBadge}.
 */
export type AvatarBadgeStatus = "primary" | "online" | "away" | "busy" | "offline"

/**
 * Supported corner positions for {@link AvatarBadge}.
 */
export type AvatarBadgePosition = "bottom-end" | "top-end" | "bottom-start" | "top-start"

/**
 * Class-variance-authority definition for {@link AvatarBadge}.
 */
export const avatarBadgeVariants = cva(
  "absolute z-10 inline-flex items-center justify-center rounded-full text-white ring-2 ring-(--background) select-none",
  {
    variants: {
      status: {
        primary: "bg-(--color-primary-vibrant)",
        online: "bg-(--color-positive-vibrant)",
        away: "bg-(--color-warning-vibrant) text-[#09090b]",
        busy: "bg-(--color-negative-vibrant)",
        offline: "bg-(--color-dim-vibrant)",
      },
      position: {
        "bottom-end": "end-0 bottom-0",
        "top-end": "end-0 top-0",
        "bottom-start": "start-0 bottom-0",
        "top-start": "start-0 top-0",
      },
      size: {
        xs: "size-2 [&>svg]:hidden",
        s: "size-2.5 [&>svg]:size-1.5",
        m: "size-3 [&>svg]:size-2",
        l: "size-3.5 [&>svg]:size-2.5",
        xl: "size-4 [&>svg]:size-3",
      },
    },
    defaultVariants: {
      status: "online",
      position: "bottom-end",
      size: "m",
    },
  }
)

/**
 * Props accepted by {@link AvatarBadge}.
 */
export interface AvatarBadgeProps
  extends React.ComponentPropsWithoutRef<"span">,
    Omit<VariantProps<typeof avatarBadgeVariants>, "size"> {
  /** Semantic status color preset. Defaults to `"online"`. */
  status?: AvatarBadgeStatus
  /** Logical corner placement. Defaults to `"bottom-end"`. */
  position?: AvatarBadgePosition
}

/**
 * Corner status dot or icon badge anchored to an {@link Avatar}.
 */
export function AvatarBadge({
  className,
  status = "online",
  position = "bottom-end",
  ...props
}: AvatarBadgeProps) {
  const { size } = useAvatar()

  return (
    <span
      data-slot="avatar-badge"
      data-status={status}
      className={cn(avatarBadgeVariants({ status, position, size }), className)}
      {...props}
    />
  )
}
