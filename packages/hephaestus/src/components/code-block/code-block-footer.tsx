"use client"

import * as React from "react"

import { cn } from "../../lib/utils"

/**
 * Props accepted by {@link CodeBlockFooter}.
 */
export type CodeBlockFooterProps = React.ComponentPropsWithoutRef<"div">

/**
 * Footer region of a {@link CodeBlock} for language badges, status notes, or secondary actions.
 */
export function CodeBlockFooter({ className, ...props }: CodeBlockFooterProps) {
  return (
    <div
      data-slot="code-block-footer"
      className={cn(
        "flex min-w-0 shrink-0 items-center gap-2 border-t border-(--border) px-4 py-2 text-xs text-(--color-grey-vibrant)",
        "group-data-[size=s]/code-block:px-3 group-data-[size=s]/code-block:py-1.5",
        className
      )}
      {...props}
    />
  )
}
