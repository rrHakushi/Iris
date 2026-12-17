"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { cn } from "@NamelessLiberty/hephaestus"
import {
  DockItem,
  RadialMenu,
  ScrollContainer,
  dockVariants,
} from "@NamelessLiberty/hephaestus"
import type { DockItemData as HephaestusDockItemData, RadialMenuItem } from "@NamelessLiberty/hephaestus"
import { Number as NumberUtils } from "@NamelessLiberty/hephaestus/lib/number"
import { isRouteActive } from "@/lib/navigation"
import type { SidebarConfig, SidebarItem, SidebarItemChild, DockItemData } from "@/types/sidebar-config"
import { IconLayoutGrid, IconX } from "@NamelessLiberty/hephaestus/icons"
import { IrisMobileLauncher } from "./iris-mobile-launcher"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { useUser } from "@NamelessLiberty/eleuthia/context/user-context"
import { getDockCustomization, type CustomDockGroup } from "@NamelessLiberty/shared"
import { hasPermission } from "@NamelessLiberty/permissions"
import { useDevice } from "@NamelessLiberty/hephaestus"
import { useAllAppSidebarConfigs } from "@/config/sidebars"
import { renderDockGroupIcon } from "@/config/dock-group-icons"
import { useIrisApps, renderIrisAppIcon, type IrisApp } from "@/config/irisApps"

export interface IrisBottomDockProps {
  pathname: string
  appId?: string
  searchParams?: URLSearchParams | { get: (name: string) => string | null; toString: () => string } | null
  navConfig?: SidebarConfig
  setOpenMobile?: (open: boolean) => void
  onOpenSettings?: () => void
  items?: DockItemData[]
  className?: string
  /** Whether the dock is being rendered in preview mode */
  isPreview?: boolean
  /** Currently focused position slot (1-4) in preview mode */
  focusedSlot?: string | null
  /** Callback when a position slot is focused */
  onFocusSlot?: (pos: string) => void
  /** Callback when a position slot is cleared */
  onClearSlot?: (pos: string) => void
  /** Lookup function for item metadata in preview mode */
  findItemByKey?: (key: string | null | undefined) => SidebarItem | undefined
  /** Temporary position slots mapping in preview mode */
  tempPositions?: Record<string, string | null>
  /** Optional label for empty slots */
  emptySlotLabel?: string
  /** Custom groups list (optional override) */
  customGroups?: CustomDockGroup[]
}

export function IrisBottomDock({
  pathname,
  appId: appIdProp,
  searchParams: searchParamsProp,
  navConfig,
  setOpenMobile,
  onOpenSettings,
  items: customItems,
  className,
  isPreview = false,
  focusedSlot,
  onFocusSlot,
  onClearSlot,
  findItemByKey,
  tempPositions,
  emptySlotLabel,
  customGroups: customGroupsProp,
}: IrisBottomDockProps): React.JSX.Element | null {
  const t = useTranslations("navigation.dock")
  const { data: session } = useSession()
  const { user } = useUser()
  const { isMobile } = useDevice()
  const hookSearchParams = useSearchParams()
  const searchParams = searchParamsProp ?? hookSearchParams
  const [launcherOpen, setLauncherOpen] = useState(false)
  const [appWheelOpen, setAppWheelOpen] = useState(false)
  const [appOrder, setAppOrder] = useState<string[]>([])
  const middleButtonRef = useRef<HTMLButtonElement | null>(null)
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPressTriggeredRef = useRef(false)
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null)
  const resolvedEmptyLabel = emptySlotLabel || t("empty")

  const allAppConfigs = useAllAppSidebarConfigs(null)
  const irisApps = useIrisApps()
  const userPermissions = (session?.user as { permissions?: Parameters<typeof hasPermission>[0] } | undefined)?.permissions ?? null
  const visibleApps = useMemo((): IrisApp[] => {
    return irisApps.filter((app: IrisApp): boolean => {
      if (!app.permissions) return true
      return hasPermission(userPermissions, app.permissions, "any")
    })
  }, [irisApps, userPermissions])
  const sortedApps = useMemo((): IrisApp[] => {
    if (appOrder.length === 0) return visibleApps
    return [...visibleApps].sort((a, b) => {
      const idxA = appOrder.indexOf(a.name)
      const idxB = appOrder.indexOf(b.name)
      if (idxA !== -1 && idxB !== -1) return idxA - idxB
      if (idxA !== -1) return -1
      if (idxB !== -1) return 1
      return 0
    })
  }, [visibleApps, appOrder])
  const activeApp = useMemo(() => {
    if (appIdProp) {
      const found = irisApps.find((app) => app.id === appIdProp)
      if (found) return found
    }
    const current = irisApps.find((app) => (app.href !== "/" ? pathname.startsWith(app.href) : pathname === "/"))
    return current || irisApps[0]
  }, [pathname, irisApps, appIdProp])
  const activeAppId = appIdProp || activeApp?.id || "default"
  const appWheelItems = useMemo<RadialMenuItem[]>(
    () =>
      sortedApps.map((app) => ({
        id: app.id,
        label: app.name,
        href: app.href,
        icon: renderIrisAppIcon(app, "size-8"),
        isActive: activeApp?.id === app.id,
      })),
    [sortedApps, activeApp?.id]
  )

  useEffect(() => {
    const loadAppOrder = () => {
      try {
        const saved = localStorage.getItem("iris_app_order")
        setAppOrder(saved ? JSON.parse(saved) : [])
      } catch {
        // ignore
      }
    }
    loadAppOrder()
    window.addEventListener("iris-app-order-changed", loadAppOrder)
    return () => window.removeEventListener("iris-app-order-changed", loadAppOrder)
  }, [])

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current)
    }
  }, [])

  const [localMap, setLocalMap] = useState<Record<string, string | null> | null>(() => {
    if (typeof window !== "undefined") {
      try {
        const appKey = `iris-phone-dock-items-${activeAppId}`
        const stored = localStorage.getItem(appKey)
        if (stored) return JSON.parse(stored)
        // Fall back to legacy default storage key only on Borealis
        if (activeAppId === "borealis") {
          const legacy = localStorage.getItem("iris-phone-dock-items-default")
          return legacy ? JSON.parse(legacy) : null
        }
      } catch {
        return null
      }
    }
    return null
  })

  const [localGroups, setLocalGroups] = useState<CustomDockGroup[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem(`iris-phone-dock-custom-groups-${activeAppId}`) || localStorage.getItem("iris-phone-dock-custom-groups")
        if (stored) return JSON.parse(stored)
      } catch {
        // ignore
      }
    }
    return []
  })

  const resolvedGroups = useMemo((): CustomDockGroup[] => {
    if (customGroupsProp) return customGroupsProp
    if (user?.customization) {
      const dockCust = getDockCustomization(user.customization)
      const appGroups = (dockCust.apps as any)?.[activeAppId]?.customGroups
      if (Array.isArray(appGroups) && appGroups.length > 0) return appGroups
      const groups = dockCust.customGroups
      if (Array.isArray(groups) && groups.length > 0) return groups
    }
    return localGroups
  }, [customGroupsProp, user?.customization, localGroups, activeAppId])

  // Determine active custom dock slots: user profile customization > local storage
  const userPositions = useMemo(() => {
    if (!user?.customization) return null
    const dockCust = getDockCustomization(user.customization)
    const appPositions = (dockCust.apps as any)?.[activeAppId]?.positions
    if (appPositions && Object.values(appPositions).some(Boolean)) {
      return appPositions
    }
    if (activeAppId === "borealis" && dockCust.positions && Object.values(dockCust.positions).some(Boolean)) {
      return dockCust.positions
    }
    return null
  }, [user?.customization, activeAppId])

  const hasUserPositions = userPositions && Object.values(userPositions).some(Boolean)
  const customMap = hasUserPositions ? userPositions : localMap

  // Read initial local storage on mount and route changes (client-only)
  useEffect(() => {
    if (isPreview) return
    try {
      const appKey = `iris-phone-dock-items-${activeAppId}`
      const stored = localStorage.getItem(appKey)
      if (stored) {
        setLocalMap(JSON.parse(stored))
      } else if (activeAppId === "borealis") {
        const legacy = localStorage.getItem("iris-phone-dock-items-default")
        setLocalMap(legacy ? JSON.parse(legacy) : null)
      } else {
        setLocalMap(null)
      }
      const storedGroups = localStorage.getItem(`iris-phone-dock-custom-groups-${activeAppId}`) || localStorage.getItem("iris-phone-dock-custom-groups")
      if (storedGroups) {
        setLocalGroups(JSON.parse(storedGroups))
      }
    } catch {
      // ignore
    }
  }, [isPreview, activeAppId])

  // Listen for iris-sidebar-changed to reactively reload local storage
  useEffect(() => {
    if (isPreview) return
    const handleSidebarChanged = () => {
      try {
        const appKey = `iris-phone-dock-items-${activeAppId}`
        const stored = localStorage.getItem(appKey)
        if (stored) {
          setLocalMap(JSON.parse(stored))
        } else if (activeAppId === "borealis") {
          const legacy = localStorage.getItem("iris-phone-dock-items-default")
          setLocalMap(legacy ? JSON.parse(legacy) : null)
        } else {
          setLocalMap(null)
        }
        const storedGroups = localStorage.getItem(`iris-phone-dock-custom-groups-${activeAppId}`) || localStorage.getItem("iris-phone-dock-custom-groups")
        setLocalGroups(storedGroups ? JSON.parse(storedGroups) : [])
      } catch {
        // ignore
      }
    }
    window.addEventListener("iris-sidebar-changed", handleSidebarChanged)
    return () => {
      window.removeEventListener("iris-sidebar-changed", handleSidebarChanged)
    }
  }, [isPreview, activeAppId])

  // Sync server customization to localStorage when available
  useEffect(() => {
    if (isPreview) return
    if (user?.customization) {
      const dockCust = getDockCustomization(user.customization)
      const appPositions = (dockCust.apps as any)?.[activeAppId]?.positions
      const serverPositions = appPositions && Object.values(appPositions).some(Boolean) ? appPositions : activeAppId === "borealis" ? dockCust.positions : null

      if (serverPositions && Object.values(serverPositions).some(Boolean)) {
        try {
          const appKey = `iris-phone-dock-items-${activeAppId}`
          localStorage.setItem(appKey, JSON.stringify(serverPositions))
          setLocalMap(serverPositions)
        } catch {
          // ignore
        }
      }
      if (Array.isArray(dockCust.customGroups)) {
        try {
          localStorage.setItem(`iris-phone-dock-custom-groups-${activeAppId}`, JSON.stringify(dockCust.customGroups))
          setLocalGroups(dockCust.customGroups)
        } catch {
          // ignore
        }
      }
    }
  }, [user?.customization, isPreview, activeAppId])

  // Only render on phones (mobile) unless in preview mode (e.g. inside settings modal)
  if (!isPreview && !isMobile) {
    return null
  }
  // If custom items are provided, render custom scrolling dock
  if (customItems) {
    return <IrisCustomBottomDock customItems={customItems} pathname={pathname} className={className} />
  }

  // Preview mode (interactive slot selection inside settings modal)
  if (isPreview) {
    const renderPreviewSlot = (pos: string) => {
      const href = tempPositions ? tempPositions[pos] : undefined
      const item = findItemByKey ? findItemByKey(href) : undefined
      const isFocused = focusedSlot === pos
      const isAssigned = !!item

      return (
        <div key={pos} className="group/slot relative flex max-w-16 min-w-0 flex-1 flex-col items-center">
          <button
            type="button"
            onClick={() => onFocusSlot?.(pos)}
            className={cn(
              "relative flex min-h-12 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 transition-all duration-200 outline-none select-none",
              isFocused
                ? "z-10 border border-primary bg-primary-vibrant/15 font-semibold text-foreground shadow-xs"
                : isAssigned
                  ? "border border-transparent text-grey-vibrant hover:bg-accent/50 hover:text-foreground"
                  : "border border-dashed border-border/80 text-grey-vibrant/60 hover:border-border hover:bg-accent/30"
            )}
          >
            {isAssigned ? (
              <>
                <span className="relative z-10 [&>svg]:size-5">{item.icon}</span>
                <span className="relative z-10 max-w-full truncate px-0.5 text-center text-[10px] leading-tight font-medium whitespace-nowrap">{item.label}</span>
              </>
            ) : (
              <>
                <span className="text-xs font-bold opacity-60">+{pos}</span>
                <span className="text-[9px] font-medium opacity-50">{resolvedEmptyLabel}</span>
              </>
            )}
          </button>

          {isAssigned && onClearSlot && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onClearSlot(pos)
              }}
              className={cn(
                "text-negative-vibrant-foreground absolute -top-1 -right-1 z-20 flex size-4 cursor-pointer items-center justify-center rounded-full bg-negative-vibrant shadow-xs transition-all duration-150 hover:bg-negative-vibrant/90",
                isFocused ? "scale-100 opacity-100" : "scale-75 opacity-0 group-hover/slot:scale-100 group-hover/slot:opacity-100"
              )}
              aria-label={t("clearPosition", { pos })}
            >
              <IconX className="size-2.5 stroke-[3]" />
            </button>
          )}
        </div>
      )
    }

    return (
      <div
        onContextMenu={(e) => e.preventDefault()}
        className={cn(dockVariants({ effect: "frost" }), "relative w-full max-w-md justify-between px-3 py-2 select-none sm:gap-2", className)}
      >
        <div className="flex min-w-0 flex-1 items-center justify-around gap-1">
          {renderPreviewSlot("1")}
          {renderPreviewSlot("2")}
        </div>

        <div className="mx-1 flex size-10 shrink-0 items-center justify-center rounded-full" aria-label={t("toggleDrawer")}>
          {activeApp ? (
            renderIrisAppIcon(activeApp, "size-10")
          ) : (
            <div className="flex size-10 items-center justify-center rounded-full bg-primary-vibrant text-primary-vibrant-foreground shadow-xs">
              <IconLayoutGrid className="size-5" />
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 items-center justify-around gap-1">
          {renderPreviewSlot("3")}
          {renderPreviewSlot("4")}
        </div>
      </div>
    )
  }

  // Standalone Mobile Bottom Dock
  if (!navConfig || navConfig.length === 0) return null

  // Look for mobile dock section starting with #$ (e.g. #$Phone)
  const phoneSection = navConfig.find((s) => {
    const sec = s.section?.toLowerCase() || ""
    const dk = s.dataKey?.toLowerCase() || ""
    return sec.startsWith("#$") || sec === "phone" || sec === "#$phone" || dk.startsWith("#$") || dk === "phone" || dk === "mobile-dock"
  })

  const rawItems = phoneSection?.items ?? []

  // Lookup helper across active config and all registered apps
  const lookupItem = (key: string | null | undefined): SidebarItem | undefined => {
    if (!key) return undefined

    const matches = (it: SidebarItem | SidebarItemChild) => {
      const itDataKey = (it as any).dataKey
      const itComponentKey = it.component ? `label:${it.label}` : undefined
      return it.href === key || itDataKey === key || itComponentKey === key || it.label === key
    }

    // 1. Check current app navConfig
    if (navConfig) {
      for (const sec of navConfig) {
        for (const it of sec.items) {
          if (matches(it)) return it
          if (it.children) {
            for (const ch of it.children) {
              if (matches(ch)) return ch as SidebarItem
            }
          }
        }
      }
    }

    // 2. Cross-app fallback: search all registered app configs
    for (const app of allAppConfigs) {
      for (const sec of app.config) {
        for (const it of sec.items) {
          if (matches(it)) return it
          if (it.children) {
            for (const ch of it.children) {
              if (matches(ch)) return ch as SidebarItem
            }
          }
        }
      }
    }

    return undefined
  }

  const resolveSlotItem = (pos: string): SidebarItem | undefined => {
    if (customMap && pos in customMap) {
      const key = customMap[pos]
      if (key) {
        // Handle custom groups
        if (key.startsWith("group:")) {
          const groupId = key.slice("group:".length)
          const group = resolvedGroups.find((g: CustomDockGroup) => g.id === groupId)
          if (group) {
            const children = group.itemKeys.map((k: string) => lookupItem(k)).filter(Boolean) as SidebarItem[]
            return {
              label: group.label,
              icon: renderDockGroupIcon(group.icon, "size-5"),
              dataKey: key,
              children: children.map((c) => ({
                label: c.label,
                href: c.href,
                icon: c.icon,
              })),
            }
          }
        } else {
          const resolved = lookupItem(key)
          if (resolved) return resolved
        }
      }
    }
    // Fall back to default dock item defined for this position in active app
    return rawItems.find((i) => i.position === Number(pos))
  }

  const item1 = resolveSlotItem("1")
  const item2 = resolveSlotItem("2")
  const item3 = resolveSlotItem("3")
  const item4 = resolveSlotItem("4")

  const checkActive = (item: SidebarItem) => {
    if (item.isActive !== undefined) return item.isActive
    if (!item.href && (!item.children || item.children.length === 0)) return false

    const isDirectActive = isRouteActive(pathname, item.href, searchParams)
    const isChildActive = item.children && item.children.some((child) => (child.isActive !== undefined ? child.isActive : isRouteActive(pathname, child.href, searchParams)))

    return isDirectActive || !!isChildActive
  }

  const mapChildItem = (child: SidebarItemChild): HephaestusDockItemData => ({
    id: child.dataKey || child.label,
    label: child.label,
    icon: child.icon,
    href: child.href,
    isActive: child.isActive !== undefined ? child.isActive : isRouteActive(pathname, child.href, searchParams),
    badge: child.badge ? NumberUtils.formatBadge(Number(child.badge) || 0, 2) : undefined,
    component: child.component,
    onClick: child.onClick,
  })

  const mapItem = (item?: SidebarItem) => {
    if (!item) {
      return (
        <div className="flex max-w-16 min-w-0 flex-1 justify-center">
          <div className="min-h-11 w-full" aria-hidden="true" />
        </div>
      )
    }
    const dockData: HephaestusDockItemData = {
      id: item.href || item.dataKey || item.label,
      label: item.label,
      icon: item.icon,
      href: item.href,
      isActive: checkActive(item),
      badge: item.badge ? NumberUtils.formatBadge(Number(item.badge) || 0, 2) : undefined,
      component: item.component,
      children: item.children?.map(mapChildItem),
      onClick: item.onClick,
    }
    return (
      <div className="flex max-w-16 min-w-0 flex-1 justify-center">
        <DockItem item={dockData} pathname={pathname} />
      </div>
    )
  }

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        dockVariants({ effect: "frost" }),
        "fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 items-center justify-between gap-1 px-3 py-1.5 transition-all duration-300 ease-in-out select-none sm:gap-2 md:hidden",
        "pointer-events-auto translate-y-0 opacity-100",
        className
      )}
    >
      {/* Left items (1 and 2) */}
      <div className="flex min-w-0 flex-1 items-center justify-around gap-1">
        {mapItem(item1)}
        {mapItem(item2)}
      </div>

      {/* Middle Mobile Launcher Button (tap: launcher, hold down: rotating app semi-circle orbit) */}
      <button
        ref={middleButtonRef}
        type="button"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return
          longPressTriggeredRef.current = false
          pointerStartRef.current = { x: e.clientX, y: e.clientY }
          if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current)
          longPressTimerRef.current = setTimeout(() => {
            longPressTriggeredRef.current = true
            setAppWheelOpen(true)
          }, 400)
        }}
        onPointerMove={(e) => {
          if (!pointerStartRef.current || !longPressTimerRef.current) return
          const dist = Math.hypot(e.clientX - pointerStartRef.current.x, e.clientY - pointerStartRef.current.y)
          if (dist > 10) {
            clearTimeout(longPressTimerRef.current)
            longPressTimerRef.current = null
          }
        }}
        onPointerUp={() => {
          if (longPressTimerRef.current) {
            clearTimeout(longPressTimerRef.current)
            longPressTimerRef.current = null
          }
          pointerStartRef.current = null
        }}
        onPointerCancel={() => {
          if (longPressTimerRef.current) {
            clearTimeout(longPressTimerRef.current)
            longPressTimerRef.current = null
          }
          pointerStartRef.current = null
        }}
        onClick={() => {
          if (longPressTriggeredRef.current) {
            longPressTriggeredRef.current = false
            return
          }
          if (appWheelOpen) {
            setAppWheelOpen(false)
            return
          }
          setLauncherOpen(true)
        }}
        className="mx-1 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform select-none hover:scale-105 active:scale-95"
        aria-label={t("toggleLauncher")}
        aria-expanded={appWheelOpen || launcherOpen}
      >
        {activeApp ? (
          renderIrisAppIcon(activeApp, "size-10")
        ) : (
          <div className="flex size-10 items-center justify-center rounded-full bg-primary-vibrant text-primary-vibrant-foreground shadow-xs">
            <IconLayoutGrid className="size-5" />
          </div>
        )}
      </button>

      {/* Right items (3 and 4) */}
      <div className="flex min-w-0 flex-1 items-center justify-around gap-1">
        {mapItem(item3)}
        {mapItem(item4)}
      </div>

      {/* Rotating Semi-Circle App Switcher */}
      <RadialMenu
        open={appWheelOpen}
        onOpenChange={setAppWheelOpen}
        items={appWheelItems}
        anchorRef={middleButtonRef}
      />

      {/* Dedicated Mobile Launcher Bottom Sheet */}
      <IrisMobileLauncher open={launcherOpen} onOpenChange={setLauncherOpen} navConfig={navConfig} onOpenSettings={onOpenSettings} />
    </div>
  )
}

function IrisCustomBottomDock({ customItems, pathname, className }: { customItems: DockItemData[]; pathname: string; className?: string }): React.JSX.Element {
  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        dockVariants({ effect: "frost" }),
        "fixed bottom-4 left-1/2 z-50 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 overflow-hidden p-1.5 select-none md:hidden",
        "pointer-events-auto translate-y-0 opacity-100",
        className
      )}
    >
      <ScrollContainer
        orientation="horizontal"
        scrollbar={false}
        dragScroll
        className="w-full"
        contentClassName="items-center gap-1"
      >
        {customItems.map((item) => {
          const dockData: HephaestusDockItemData = {
            id: item.href || item.label,
            label: item.label,
            icon: item.icon,
            href: item.href,
            isActive: item.isActive,
            component: item.component,
            onClick: item.onClick,
          }
          return (
            <div key={item.label} className="flex flex-[0_0_20%] shrink-0 snap-center justify-center">
              <DockItem item={dockData} pathname={pathname} />
            </div>
          )
        })}
      </ScrollContainer>
    </div>
  )
}
