"use client"

import * as React from "react"
import { cva } from "class-variance-authority"
import type { VariantProps } from "class-variance-authority"

import { cn } from "../../lib/utils"
import { useButtonGroup } from "./button-group-context"
import type { ButtonBorderRadius, ButtonSize } from "./button-group-context"

/**
 * Class-variance-authority definition for {@link ButtonGroupText}.
 */
export const buttonGroupTextVariants = cva(
  "inline-flex shrink-0 items-center gap-2 border border-(--border) bg-(--surface) font-medium text-(--surface-foreground) select-none [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      size: {
        xs: "h-6 px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        s: "h-7 px-2.5 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        m: "h-8 px-3 text-sm [&_svg:not([class*='size-'])]:size-4",
        l: "h-10 px-4 text-sm [&_svg:not([class*='size-'])]:size-4",
        xl: "h-12 px-5 text-base [&_svg:not([class*='size-'])]:size-5",
      },
      borderRadius: {
        none: "rounded-(--radius-none)",
        s: "rounded-(--radius-sm)",
        m: "rounded-(--radius-md)",
        l: "rounded-(--radius-lg)",
        xl: "rounded-(--radius-xlg)",
      },
    },
    defaultVariants: {
      size: "m",
      borderRadius: "m",
    },
  }
)

/**
 * Props for {@link ButtonGroupText}.
 */
export interface ButtonGroupTextProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof buttonGroupTextVariants> {
  /** Size token matching sibling buttons (inherits from {@link ButtonGroup} by default). */
  size?: ButtonSize
  /** Corner radius token (inherits from {@link ButtonGroup} by default). */
  borderRadius?: ButtonBorderRadius
  /** Ref forwarded to the `<div>` element. */
  ref?: React.Ref<HTMLDivElement>
}

/**
 * Static text or icon addon slot designed to sit flush inside a {@link ButtonGroup}.
 *
 * @example
 * ```tsx
 * <ButtonGroup>
 *   <ButtonGroupText>https://</ButtonGroupText>
 *   <Button variant="outline">Copy</Button>
 * </ButtonGroup>
 * ```
 */
export function ButtonGroupText({
  className,
  size,
  borderRadius,
  ref,
  ...props
}: ButtonGroupTextProps) {
  const group = useButtonGroup()
  const resolvedSize = size ?? group?.size ?? "m"
  const resolvedRadius = borderRadius ?? group?.borderRadius ?? "m"

  return (
    <div
      ref={ref}
      data-slot="button-group-text"
      data-size={resolvedSize}
      className={cn(
        buttonGroupTextVariants({ size: resolvedSize, borderRadius: resolvedRadius }),
        className
      )}
      {...props}
    />
  )
}
