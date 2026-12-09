"use client"

import * as React from "react"

import { cn } from "../../lib/utils"

/**
 * Supported visual variants for {@link FieldLegend}.
 */
export type FieldLegendVariant = "legend" | "label"

/**
 * Props accepted by {@link FieldLegend}.
 */
export type FieldLegendProps = React.ComponentPropsWithoutRef<"legend"> & {
  /** Typography scale: `"legend"` (heading) or `"label"` (compact form label). Defaults to `"legend"`. */
  variant?: FieldLegendVariant
}

/**
 * Accessible `<legend>` heading for a {@link FieldSet}.
 */
export function FieldLegend({
  className,
  variant = "legend",
  ...props
}: FieldLegendProps) {
  return (
    <legend
      data-slot="field-legend"
      data-variant={variant}
      className={cn(
        "mb-3 font-heading font-medium text-start text-(--foreground)",
        "data-[variant=label]:text-sm data-[variant=legend]:text-base",
        className
      )}
      {...props}
    />
  )
}
