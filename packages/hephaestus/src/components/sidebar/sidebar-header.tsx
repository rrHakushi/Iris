"use client"

import * as React from "react"

import { cn } from "../../lib/utils"

/**
 * Props accepted by {@link SidebarHeader}.
 */
export type SidebarHeaderProps = React.ComponentPropsWithoutRef<"div">

/**
 * Sticky top header slot inside {@link Sidebar}.
 */
export function SidebarHeader({ className, ...props }: SidebarHeaderProps) {
  return (
    <div
      data-slot="sidebar-header"
      className={cn(
        "flex shrink-0 flex-col gap-2 border-b border-(--border) p-2.5",
        className
      )}
      {...props}
    />
  )
}
