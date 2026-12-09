"use client"

import * as React from "react"
import { cva } from "class-variance-authority"
import type { VariantProps } from "class-variance-authority"

import { cn } from "../../lib/utils"
import { AvatarContext } from "./avatar-context"
import type {
  AvatarBorderRadius,
  AvatarImageStatus,
  AvatarSize,
} from "./avatar-context"

/**
 * Class-variance-authority definition for {@link Avatar}.
 */
export const avatarVariants = cva(
  "group/avatar relative inline-flex shrink-0 items-center justify-center bg-(--accent) select-none",
  {
    variants: {
      size: {
        xs: "size-6 text-[10px]",
        s: "size-8 text-xs",
        m: "size-10 text-sm",
        l: "size-12 text-base",
        xl: "size-16 text-lg",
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
 * Props accepted by {@link Avatar}.
 */
export interface AvatarProps
  extends React.ComponentPropsWithoutRef<"div">,
    VariantProps<typeof avatarVariants> {
  /** Avatar dimensions. Defaults to `"m"`. */
  size?: AvatarSize
  /** Border radius token. Defaults to `"full"`. */
  borderRadius?: AvatarBorderRadius
}

/**
 * Root container for user/entity avatars, coordinating {@link AvatarImage},
 * {@link AvatarFallback}, {@link AvatarBadge}, and {@link AvatarOverlay}.
 */
export function Avatar({
  className,
  size = "m",
  borderRadius = "full",
  children,
  ...props
}: AvatarProps) {
  const [imageStatus, setImageStatus] = React.useState<AvatarImageStatus>("idle")

  const contextValue = React.useMemo(
    () => ({ size, borderRadius, imageStatus, setImageStatus }),
    [size, borderRadius, imageStatus]
  )

  return (
    <AvatarContext.Provider value={contextValue}>
      <div
        data-slot="avatar"
        data-size={size}
        data-radius={borderRadius}
        className={cn(avatarVariants({ size, borderRadius }), className)}
        {...props}
      >
        {children}
      </div>
    </AvatarContext.Provider>
  )
}
