"use client"

import * as React from "react"

import { cn } from "../../lib/utils"

/**
 * Props accepted by {@link CodeBlockTitle}.
 */
export type CodeBlockTitleProps = React.ComponentPropsWithoutRef<"div">

/**
 * Filename or label displayed inside {@link CodeBlockHeader}.
 */
export function CodeBlockTitle({ className, ...props }: CodeBlockTitleProps) {
  return (
    <div
      data-slot="code-block-title"
      className={cn(
        "flex min-w-0 items-center gap-1.5 truncate font-sans text-xs font-medium text-(--foreground)",
        "group-data-[variant=destructive]/code-block:text-(--color-negative-vibrant)",
        "[&_svg]:pointer-events-none [&_svg]:size-3.5 [&_svg]:shrink-0",
        className
      )}
      {...props}
    />
  )
}
