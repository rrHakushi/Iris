"use client"

import * as React from "react"
import { cva } from "class-variance-authority"
import type { VariantProps } from "class-variance-authority"

import { cn } from "../../lib/utils"
import type { AvatarBorderRadius, AvatarSize } from "./avatar-context"

const avatarGroupCountVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center bg-(--surface) font-mono font-medium text-(--color-dim-pastel) ring-2 ring-(--background) border border-(--border) select-none",
  {
    variants: {
      size: {
        xs: "size-6 text-[10px]",
        s: "size-8 text-xs",
        m: "size-10 text-xs",
        l: "size-12 text-sm",
        xl: "size-16 text-base",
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
      size: "m",
      borderRadius: "full",
    },
  }
)

/**
 * Props accepted by {@link AvatarGroupCount}.
 */
export interface AvatarGroupCountProps
  extends React.ComponentPropsWithoutRef<"div">,
    VariantProps<typeof avatarGroupCountVariants> {
  /** Dimensions matching sibling {@link Avatar}s. Defaults to `"m"`. */
  size?: AvatarSize
  /** Border radius matching sibling {@link Avatar}s. Defaults to `"full"`. */
  borderRadius?: AvatarBorderRadius
}

/**
 * Overflow counter chip rendered at the end of an {@link AvatarGroup} (e.g. `+4`).
 */
export function AvatarGroupCount({
  className,
  size = "m",
  borderRadius = "full",
  ...props
}: AvatarGroupCountProps) {
  return (
    <div
      data-slot="avatar-group-count"
      className={cn(avatarGroupCountVariants({ size, borderRadius }), className)}
      {...props}
    />
  )
}
