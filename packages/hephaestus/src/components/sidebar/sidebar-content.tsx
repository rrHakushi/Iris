"use client"

import * as React from "react"

import { cn } from "../../lib/utils"
import { ScrollContainer } from "../scroll-container/scroll-container"

/**
 * Props accepted by {@link SidebarContent}.
 */
export type SidebarContentProps = React.ComponentPropsWithoutRef<"div">

/**
 * Scrollable body region inside {@link Sidebar} powered by {@link ScrollContainer}.
 */
export function SidebarContent({
  className,
  children,
  ...props
}: SidebarContentProps) {
  return (
    <ScrollContainer
      data-slot="sidebar-content"
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-2 py-2 group-data-[collapsible=icon]/sidebar:overflow-visible",
        className
      )}
      {...props}
    >
      {children}
    </ScrollContainer>
  )
}
