import * as React from "react"
import { cva } from "class-variance-authority"
import type { VariantProps } from "class-variance-authority"

import { cn } from "../../lib/utils"

export type EmptyProps = React.HTMLAttributes<HTMLDivElement>

export function Empty({ className, ...props }: EmptyProps) {
  return (
    <div
      data-slot="empty"
      className={cn(
        "flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-4 rounded-(--radius-lg) border border-dashed border-(--border) p-8 text-center text-balance",
        className
      )}
      {...props}
    />
  )
}

export type EmptyHeaderProps = React.HTMLAttributes<HTMLDivElement>

export function EmptyHeader({ className, ...props }: EmptyHeaderProps) {
  return (
    <div
      data-slot="empty-header"
      className={cn("flex max-w-sm flex-col items-center gap-2", className)}
      {...props}
    />
  )
}

export const emptyMediaVariants = cva(
  "mb-2 flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        icon: "flex size-10 shrink-0 items-center justify-center rounded-(--radius-md) bg-(--accent) text-(--foreground) [&_svg:not([class*='size-'])]:size-5",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface EmptyMediaProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof emptyMediaVariants> {}

export function EmptyMedia({
  className,
  variant = "default",
  ...props
}: EmptyMediaProps) {
  return (
    <div
      data-slot="empty-media"
      data-variant={variant}
      className={cn(emptyMediaVariants({ variant, className }))}
      {...props}
    />
  )
}

export type EmptyTitleProps = React.HTMLAttributes<HTMLDivElement>

export function EmptyTitle({ className, ...props }: EmptyTitleProps) {
  return (
    <div
      data-slot="empty-title"
      className={cn("text-sm font-semibold text-(--foreground) tracking-tight", className)}
      {...props}
    />
  )
}

export type EmptyDescriptionProps = React.HTMLAttributes<HTMLDivElement>

export function EmptyDescription({ className, ...props }: EmptyDescriptionProps) {
  return (
    <div
      data-slot="empty-description"
      className={cn(
        "text-xs leading-relaxed text-(--color-grey-vibrant) [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-(--color-primary-vibrant)",
        className
      )}
      {...props}
    />
  )
}

export type EmptyContentProps = React.HTMLAttributes<HTMLDivElement>

export function EmptyContent({ className, ...props }: EmptyContentProps) {
  return (
    <div
      data-slot="empty-content"
      className={cn(
        "flex w-full max-w-sm min-w-0 flex-col items-center gap-3 text-xs text-balance",
        className
      )}
      {...props}
    />
  )
}
