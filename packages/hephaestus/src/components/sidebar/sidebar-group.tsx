"use client"

import * as React from "react"

import { cn } from "../../lib/utils"

/**
 * Props accepted by {@link SidebarGroup}.
 */
export type SidebarGroupProps = React.ComponentPropsWithoutRef<"section">

/**
 * Logical section container inside {@link SidebarContent}.
 */
export function SidebarGroup({ className, ...props }: SidebarGroupProps) {
  return (
    <section
      data-slot="sidebar-group"
      className={cn("flex flex-col gap-1 px-2 py-1", className)}
      {...props}
    />
  )
}

/**
 * Props accepted by {@link SidebarGroupLabel}.
 */
export type SidebarGroupLabelProps = React.ComponentPropsWithoutRef<"div">

/**
 * Section heading label inside {@link SidebarGroup} (hidden in icon-collapsed mode).
 */
export function SidebarGroupLabel({
  className,
  ...props
}: SidebarGroupLabelProps) {
  return (
    <div
      data-slot="sidebar-group-label"
      className={cn(
        "flex items-center justify-between px-2 py-1 text-[11px] font-semibold tracking-wider text-(--color-grey-vibrant) uppercase select-none",
        "group-data-[collapsible=icon]/sidebar:hidden",
        className
      )}
      {...props}
    />
  )
}
