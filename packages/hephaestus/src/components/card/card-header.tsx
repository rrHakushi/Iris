"use client"

import * as React from "react"

import { cn } from "../../lib/utils"

/**
 * Props accepted by {@link CardHeader}.
 */
export type CardHeaderProps = React.ComponentPropsWithoutRef<"div">

/**
 * Header region of a {@link Card}, supporting a title, optional description, and a trailing {@link CardAction}.
 */
export function CardHeader({ className, ...props }: CardHeaderProps) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "group/card-header @container/card-header grid auto-rows-min items-start gap-1.5 px-(--card-spacing)",
        "has-data-[slot=card-action]:grid-cols-[1fr_auto]",
        "has-data-[slot=card-description]:grid-rows-[auto_auto]",
        "[.border-b]:border-(--border) [.border-b]:pb-(--card-spacing)",
        className
      )}
      {...props}
    />
  )
}
