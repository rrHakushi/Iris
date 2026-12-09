"use client"

import * as React from "react"
import { cva } from "class-variance-authority"
import type { VariantProps } from "class-variance-authority"

import { cn } from "../../lib/utils"

/**
 * Supported animation styles for {@link Skeleton}.
 */
export type SkeletonAnimation = "pulse" | "shimmer" | "static"

/**
 * Supported border radius tokens for {@link Skeleton}.
 */
export type SkeletonBorderRadius = "none" | "s" | "m" | "l" | "xl" | "full"

/**
 * Class-variance-authority definition for {@link Skeleton}.
 */
export const skeletonVariants = cva("block bg-(--accent)", {
  variants: {
    animation: {
      pulse: "animate-pulse",
      shimmer: "skeleton-shimmer",
      static: "",
    },
    borderRadius: {
      none: "rounded-(--radius-none)",
      s: "rounded-(--radius-sm)",
      m: "rounded-(--radius-md)",
      l: "rounded-(--radius-lg)",
      xl: "rounded-(--radius-xlg)",
      full: "rounded-full",
    },
  },
  defaultVariants: {
    animation: "pulse",
    borderRadius: "m",
  },
})

/**
 * Props accepted by {@link Skeleton}.
 */
export interface SkeletonProps
  extends React.ComponentPropsWithoutRef<"div">,
    VariantProps<typeof skeletonVariants> {
  /** Animation mode. Defaults to `"pulse"`. */
  animation?: SkeletonAnimation
  /** Border radius token. Defaults to `"m"`. */
  borderRadius?: SkeletonBorderRadius
}

/**
 * Placeholder loading block used to preview content shapes while data is fetching.
 */
export function Skeleton({
  className,
  animation = "pulse",
  borderRadius = "m",
  ...props
}: SkeletonProps) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn(skeletonVariants({ animation, borderRadius }), className)}
      {...props}
    />
  )
}
