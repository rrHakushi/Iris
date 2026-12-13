import * as React from "react"
import { cva } from "class-variance-authority"
import type { VariantProps } from "class-variance-authority"

import { cn } from "../../lib/utils"

export const bubbleVariants = cva(
  "relative flex max-w-[85%] flex-col gap-1 rounded-(--radius-lg) px-3.5 py-2.5 text-sm leading-relaxed",
  {
    variants: {
      variant: {
        default: "border border-(--border) bg-(--surface) text-(--foreground)",
        primary: "bg-(--color-primary-vibrant) text-white",
        muted: "bg-(--accent) text-(--foreground)",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BubbleProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof bubbleVariants> {}

export function Bubble({ className, variant = "default", ...props }: BubbleProps) {
  return (
    <div
      data-slot="bubble"
      className={cn(bubbleVariants({ variant, className }))}
      {...props}
    />
  )
}

export type BubbleGroupProps = React.HTMLAttributes<HTMLDivElement>

export function BubbleGroup({ className, ...props }: BubbleGroupProps) {
  return (
    <div
      data-slot="bubble-group"
      className={cn("flex flex-col gap-1.5", className)}
      {...props}
    />
  )
}

export type BubbleContentProps = React.HTMLAttributes<HTMLDivElement>

export function BubbleContent({ className, ...props }: BubbleContentProps) {
  return (
    <div data-slot="bubble-content" className={cn("break-words", className)} {...props} />
  )
}

export type BubbleReactionsProps = React.HTMLAttributes<HTMLDivElement>

export function BubbleReactions({ className, ...props }: BubbleReactionsProps) {
  return (
    <div
      data-slot="bubble-reactions"
      className={cn("mt-1 flex flex-wrap items-center gap-1", className)}
      {...props}
    />
  )
}
