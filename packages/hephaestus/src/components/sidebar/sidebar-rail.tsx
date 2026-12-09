"use client"

import * as React from "react"

import { cn } from "../../lib/utils"
import { useSidebar } from "../../providers/sidebar-provider"

/**
 * Props accepted by {@link SidebarRail}.
 */
export type SidebarRailProps = React.ComponentPropsWithoutRef<"button">

/**
 * Slim interactive edge rail on desktop {@link Sidebar} to toggle expanded/collapsed state.
 */
export function SidebarRail({
  className,
  onClick,
  ...props
}: SidebarRailProps) {
  const { toggleSidebar, position } = useSidebar()
  const isRight = position === "right"

  return (
    <button
      type="button"
      data-slot="sidebar-rail"
      aria-label="Toggle sidebar"
      tabIndex={-1}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) {
          toggleSidebar()
        }
      }}
      className={cn(
        "absolute inset-y-0 z-20 hidden w-2 cursor-ew-resize transition-colors sm:block",
        "hover:bg-[color-mix(in_srgb,var(--color-primary-vibrant)_30%,transparent)]",
        isRight ? "-start-1" : "-end-1",
        className
      )}
      {...props}
    />
  )
}
