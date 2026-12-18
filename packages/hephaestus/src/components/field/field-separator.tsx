"use client"

import * as React from "react"

import { cn } from "../../lib/utils"
import { Separator } from "../separator/separator"

/**
 * Props accepted by {@link FieldSeparator}.
 */
export type FieldSeparatorProps = React.ComponentPropsWithoutRef<"div"> & {
  /** Optional centered label rendered over the divider line. */
  children?: React.ReactNode
}

/**
 * Horizontal divider separating sections within a {@link FieldGroup}, with optional centered text.
 */
export function FieldSeparator({
  children,
  className,
  ...props
}: FieldSeparatorProps) {
  return (
    <div
      data-slot="field-separator"
      data-content={children !== undefined ? "true" : undefined}
      className={cn("relative -my-1 flex h-5 items-center text-xs", className)}
      {...props}
    >
      <Separator className="w-full" />
      {children !== undefined && children !== null ? (
        <span
          data-slot="field-separator-content"
          className="absolute start-1/2 -translate-x-1/2 rtl:translate-x-1/2 bg-(--surface) px-2 text-(--color-grey-vibrant)"
        >
          {children}
        </span>
      ) : null}
    </div>
  )
}
