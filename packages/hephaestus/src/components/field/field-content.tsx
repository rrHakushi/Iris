"use client"

import * as React from "react"

import { cn } from "../../lib/utils"

/**
 * Props accepted by {@link FieldContent}.
 */
export type FieldContentProps = React.ComponentPropsWithoutRef<"div">

/**
 * Flex column wrapper for pairing a {@link FieldTitle} and {@link FieldDescription} beside a horizontal control.
 */
export function FieldContent({ className, ...props }: FieldContentProps) {
  return (
    <div
      data-slot="field-content"
      className={cn(
        "group/field-content flex flex-1 flex-col gap-1 leading-snug text-start",
        className
      )}
      {...props}
    />
  )
}
