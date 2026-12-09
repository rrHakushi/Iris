"use client"

import * as React from "react"

import { cn } from "../../lib/utils"

/**
 * Props accepted by {@link CardContent}.
 */
export type CardContentProps = React.ComponentPropsWithoutRef<"div">

/**
 * Main body content area of a {@link Card}.
 */
export function CardContent({ className, ...props }: CardContentProps) {
  return (
    <div
      data-slot="card-content"
      className={cn("px-(--card-spacing) text-start text-(--foreground)", className)}
      {...props}
    />
  )
}
