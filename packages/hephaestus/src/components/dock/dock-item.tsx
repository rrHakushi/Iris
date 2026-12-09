"use client"

import * as React from "react"
import Link from "next/link"

import { cn } from "../../lib/utils"
import { Badge } from "../badge/badge"
import { isSidebarHrefActive } from "../sidebar/sidebar-utils"
import type { DockItemData } from "./dock-types"

const LONG_PRESS_MS = 450

/**
 * Props accepted by {@link DockItem}.
 */
export type DockItemProps = {
  /** Dock item configuration. */
  item: DockItemData
  /** Current pathname used to determine active state. */
  pathname?: string
  /** Optional navigation callback invoked on item or child selection. */
  onNavigate?: (item: DockItemData) => void
  /** Disables navigation in preview mode. */
  isPreview?: boolean
}

function DockSubMenu({
  items,
  pathname,
  onClose,
  onNavigate,
}: {
  items: DockItemData[]
  pathname?: string
  onClose: () => void
  onNavigate?: (item: DockItemData) => void
}) {
  return (
    <div
      data-slot="dock-submenu"
      className="absolute bottom-full start-1/2 z-50 mb-3 flex max-h-64 min-w-44 -translate-x-1/2 rtl:translate-x-1/2 flex-col gap-0.5 overflow-y-auto rounded-(--radius-lg) border border-(--frost-border) bg-(--frost-bg) p-1.5 shadow-(--shadow-lg) [backdrop-filter:blur(var(--frost-blur))_saturate(var(--frost-saturate))]"
      onClick={(event) => event.stopPropagation()}
    >
      {items.map((child, idx) => {
        const active =
          child.isActive !== undefined
            ? child.isActive
            : isSidebarHrefActive(pathname, child.href)

        if (child.component !== undefined) {
          return (
            <div key={child.id ?? child.label ?? idx} onClick={onClose}>
              {child.component}
            </div>
          )
        }

        const inner = (
          <>
            <span className="flex min-w-0 flex-1 items-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0">
              {child.icon}
              <span className="truncate text-xs font-medium">
                {child.label}
              </span>
            </span>
            {child.badge !== undefined ? (
              <Badge size="xs" variant="secondary">
                {child.badge}
              </Badge>
            ) : null}
          </>
        )

        const rowClass = cn(
          "flex h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-(--radius-md) px-2.5 text-start transition-colors",
          active
            ? "bg-[color-mix(in_srgb,var(--color-primary-vibrant)_16%,transparent)] font-semibold text-(--color-primary-vibrant)"
            : "text-(--foreground) hover:bg-(--accent)"
        )

        if (child.href !== undefined) {
          return (
            <Link
              key={child.id ?? child.label ?? idx}
              href={child.href}
              className={rowClass}
              onClick={() => {
                child.onClick?.()
                onNavigate?.(child)
                onClose()
              }}
            >
              {inner}
            </Link>
          )
        }

        return (
          <button
            key={child.id ?? child.label ?? idx}
            type="button"
            className={rowClass}
            onClick={() => {
              child.onClick?.()
              onNavigate?.(child)
              onClose()
            }}
          >
            {inner}
          </button>
        )
      })}
    </div>
  )
}

function useDockLongPress(hasChildren: boolean, onOpenMenu: () => void) {
  const timerRef = React.useRef<number | null>(null)
  const longPressedRef = React.useRef(false)

  const startPress = () => {
    if (!hasChildren) return
    longPressedRef.current = false
    timerRef.current = window.setTimeout(() => {
      longPressedRef.current = true
      onOpenMenu()
    }, LONG_PRESS_MS)
  }

  const cancelPress = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  return { longPressedRef, startPress, cancelPress }
}

function DockPillContent({
  item,
  isActive,
}: {
  item: DockItemData
  isActive: boolean
}) {
  return (
    <>
      {isActive ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full bg-[color-mix(in_srgb,var(--color-primary-vibrant)_14%,transparent)]"
        />
      ) : null}
      <span
        className={cn(
          "relative z-10 transition-transform duration-150 [&>svg]:size-5",
          isActive && "scale-105"
        )}
      >
        {item.icon}
      </span>
      <span className="relative z-10 max-w-16 truncate text-[10px] leading-tight font-medium">
        {item.label}
      </span>
      {item.badge !== undefined ? (
        <Badge
          size="xs"
          variant="primary"
          className="absolute top-0.5 end-1 z-20 h-4 px-1 text-[9px]"
        >
          {item.badge}
        </Badge>
      ) : null}
    </>
  )
}

/**
 * Individual pill control inside {@link Dock}, supporting active indicators, badges, and long-press sub-menus.
 */
export function DockItem({
  item,
  pathname,
  onNavigate,
  isPreview = false,
}: DockItemProps) {
  const [menuOpen, setMenuOpen] = React.useState(false)
  const containerRef = React.useRef<HTMLDivElement | null>(null)

  const hasChildren = item.children !== undefined && item.children.length > 0
  const isActive =
    item.isActive !== undefined
      ? item.isActive
      : isSidebarHrefActive(pathname, item.href)

  const { longPressedRef, startPress, cancelPress } = useDockLongPress(
    hasChildren,
    () => setMenuOpen(true)
  )

  React.useEffect(() => {
    if (!menuOpen) {
      return
    }
    const handleOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener("mousedown", handleOutside)
    return () => document.removeEventListener("mousedown", handleOutside)
  }, [menuOpen])

  const handleClick = (event: React.MouseEvent) => {
    if (isPreview) {
      event.preventDefault()
      return
    }
    if (longPressedRef.current) {
      event.preventDefault()
      longPressedRef.current = false
      return
    }
    if (hasChildren && item.href === undefined) {
      event.preventDefault()
      setMenuOpen((prev) => !prev)
      return
    }
    item.onClick?.()
    onNavigate?.(item)
  }

  if (item.component !== undefined) {
    return <div className="flex items-center">{item.component}</div>
  }

  const pillClass = cn(
    "relative flex h-12 min-w-14 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full px-2.5 transition-all duration-150 outline-none select-none",
    "focus-visible:shadow-(--focus-ring)",
    isActive
      ? "font-semibold text-(--color-primary-vibrant)"
      : "text-(--foreground)/75 hover:text-(--foreground)"
  )

  const pressHandlers = {
    onClick: handleClick,
    onMouseDown: startPress,
    onTouchStart: startPress,
    onMouseUp: cancelPress,
    onTouchEnd: cancelPress,
    onMouseLeave: cancelPress,
  }

  return (
    <div
      ref={containerRef}
      data-slot="dock-item"
      className="relative flex flex-1 flex-col items-center"
    >
      {item.href !== undefined ? (
        <Link href={item.href} className={pillClass} {...pressHandlers}>
          <DockPillContent item={item} isActive={isActive} />
        </Link>
      ) : (
        <button type="button" className={pillClass} {...pressHandlers}>
          <DockPillContent item={item} isActive={isActive} />
        </button>
      )}

      {menuOpen && item.children !== undefined ? (
        <DockSubMenu
          items={item.children}
          pathname={pathname}
          onClose={() => setMenuOpen(false)}
          onNavigate={onNavigate}
        />
      ) : null}
    </div>
  )
}
