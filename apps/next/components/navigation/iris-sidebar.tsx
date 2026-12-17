"use client"

import React, { useEffect, useMemo, useState, useCallback } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { useTranslations } from "next-intl"
import { hasPermission } from "@NamelessLiberty/permissions"
import { cn } from "@NamelessLiberty/hephaestus"
import {
  Badge,
  Button,
  ButtonGroup,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
  DropdownSub,
  DropdownSubContent,
  DropdownSubTrigger,
  DropdownTrigger,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@NamelessLiberty/hephaestus"
import { IconChevronDown, IconAdjustmentsHorizontal } from "@NamelessLiberty/hephaestus/icons"
import { useUser } from "@NamelessLiberty/eleuthia/context/user-context"
import { useAllAppSidebarConfigs } from "@/config/sidebars"
import { applySidebarCustomization, hasActiveDescendant, isRouteActive } from "@/lib/navigation"
import { getAppSidebarCustomization, type AppSidebarCustomization } from "@NamelessLiberty/shared"
import type { SidebarConfig, SidebarItem, SidebarItemChild, SidebarSection } from "@/types/sidebar-config"
import { Number as NumberUtils } from "@NamelessLiberty/hephaestus/lib/number"
import { useIrisSidebar } from "./sidebar-provider"
import { IrisBottomDock } from "./iris-bottom-dock"
import { IrisAppMenu } from "./iris-app-menu"
import { IrisUserMenu, openSettingsModal } from "./iris-user-menu"
import { useDragScroll } from "@NamelessLiberty/hephaestus/hooks/use-drag-scroll"

function formatBadge(badge: string | number | undefined): string | null {
  if (badge === undefined || badge === null || badge === "") return null
  if (typeof badge === "number") {
    return NumberUtils.formatBadge(badge, 2)
  }
  const numeric = Number(badge)
  if (!isNaN(numeric) && String(badge).trim() !== "") {
    return NumberUtils.formatBadge(numeric, 2)
  }
  return String(badge)
}

const MAX_NAV_DEPTH = 5

function renderHorizontalSubDropdowns(children: SidebarItemChild[], pathname: string, searchParams: ReturnType<typeof useSearchParams>, onNavigate: (child: SidebarItemChild) => void, depth = 2): React.ReactNode {
  return children.map((child, cIdx) => {
    const isSubActive = child.isActive !== undefined ? child.isActive : isRouteActive(pathname, child.href, searchParams)
    const nested = depth < MAX_NAV_DEPTH && child.children && child.children.length > 0 ? child.children : undefined
    const isDescActive = !!nested && hasActiveDescendant(child, pathname, searchParams, MAX_NAV_DEPTH, depth + 1)

    if (nested) {
      return (
        <DropdownSub key={cIdx}>
          <DropdownSubTrigger className={cn("flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs", (isSubActive || isDescActive) && "bg-primary-vibrant/10 font-bold text-primary-vibrant")}>
            <span className="flex items-center gap-2">
              {child.icon && <span className="size-3.5 shrink-0">{child.icon}</span>}
              <span>{child.label}</span>
            </span>
          </DropdownSubTrigger>
          <DropdownSubContent className="min-w-44 rounded-2xl p-1.5 shadow-xl">
            {child.href && (
              <DropdownItem
                className={cn("flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs", isSubActive && "bg-primary-vibrant/10 font-bold text-primary-vibrant")}
                onClick={() => onNavigate(child)}
              >
                <span className="flex items-center gap-2">
                  {child.icon && <span className="size-3.5 shrink-0">{child.icon}</span>}
                  <span>{child.label}</span>
                </span>
              </DropdownItem>
            )}
            {renderHorizontalSubDropdowns(nested, pathname, searchParams, onNavigate, depth + 1)}
          </DropdownSubContent>
        </DropdownSub>
      )
    }

    return (
      <DropdownItem
        key={cIdx}
        className={cn("flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs", isSubActive && "bg-primary-vibrant/10 font-bold text-primary-vibrant")}
        onClick={() => onNavigate(child)}
      >
        <span className="flex items-center gap-2">
          {child.icon && <span className="size-3.5 shrink-0">{child.icon}</span>}
          <span>{child.label}</span>
        </span>
        {child.badge && (
          <Badge variant="secondary" className="h-4 px-1.5 text-[9px]">
            {formatBadge(child.badge)}
          </Badge>
        )}
      </DropdownItem>
    )
  })
}

function renderVerticalSubMenu(
  children: SidebarItemChild[],
  parentKey: string,
  pathname: string,
  searchParams: ReturnType<typeof useSearchParams>,
  openItems: Record<string, boolean>,
  toggleItem: (key: string) => void,
  handleNavClick: (e: React.MouseEvent, href?: string, customOnClick?: (e: React.MouseEvent) => void) => void,
  depth = 2,
  toggleSubmenuLabel = "Toggle submenu"
): React.ReactNode {
  return (
    <ul className="ms-3.5 me-0 mt-1 flex flex-col gap-0.5 border-s border-(--border)/60 ps-2 pe-0">
      {children.map((child, childIdx) => {
        if (child.component) {
          return <SidebarMenuItem key={childIdx}>{child.component}</SidebarMenuItem>
        }

        const subKey = `${parentKey}:${child.dataKey || child.label || childIdx}`
        const isSubDirectActive = child.isActive !== undefined ? child.isActive : isRouteActive(pathname, child.href, searchParams)
        const nested = depth < MAX_NAV_DEPTH && child.children && child.children.length > 0 ? child.children : undefined
        const isNestedActive = !!nested && hasActiveDescendant(child, pathname, searchParams, MAX_NAV_DEPTH, depth + 1)
        const isSubOpen = openItems[subKey] !== undefined ? openItems[subKey] : isNestedActive

        if (nested) {
          return (
            <SidebarMenuItem key={childIdx}>
              <div className="flex items-center gap-0.5">
                {child.href && !child.preventRedirect ? (
                  <SidebarMenuButton
                    size="s"
                    href={child.href}
                    isActive={isSubDirectActive}
                    className={cn("min-w-0 flex-1 justify-between gap-2", isSubDirectActive ? "bg-primary-vibrant/10 font-semibold text-primary-vibrant hover:bg-primary-vibrant/15 hover:text-primary-vibrant" : isNestedActive ? "font-medium text-foreground" : "")}
                    onClick={(e) => handleNavClick(e, child.href, child.onClick)}
                  >
                    <span className="flex min-w-0 flex-1 items-center gap-2">
                      {child.icon && <span className="shrink-0">{child.icon}</span>}
                      <span className="truncate">{child.label}</span>
                    </span>
                  </SidebarMenuButton>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleItem(subKey)}
                    className={cn(
                      "flex h-7 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md px-2 text-start text-xs transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      isSubDirectActive || isNestedActive ? "font-medium text-foreground" : "text-sidebar-foreground/80"
                    )}
                  >
                    {child.icon && <span className="shrink-0">{child.icon}</span>}
                    <span className="truncate">{child.label}</span>
                  </button>
                )}
                <button
                  type="button"
                  aria-label={toggleSubmenuLabel}
                  onClick={() => toggleItem(subKey)}
                  className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-grey-vibrant hover:bg-sidebar-accent hover:text-foreground"
                >
                  <IconChevronDown className={cn("size-3.5 transition-transform duration-200", isSubOpen && "rotate-180")} />
                </button>
              </div>
              {isSubOpen && renderVerticalSubMenu(nested, subKey, pathname, searchParams, openItems, toggleItem, handleNavClick, depth + 1, toggleSubmenuLabel)}
            </SidebarMenuItem>
          )
        }

        return (
          <SidebarMenuItem key={childIdx}>
            <SidebarMenuButton
              size="s"
              href={child.href || "#"}
              isActive={isSubDirectActive}
              className={cn("w-full justify-between gap-2", isSubDirectActive && "bg-primary-vibrant/10 font-semibold text-primary-vibrant hover:bg-primary-vibrant/15 hover:text-primary-vibrant")}
              onClick={(e) => {
                handleNavClick(e, child.href, child.onClick)
              }}
            >
              <span className="flex min-w-0 flex-1 items-center gap-2">
                {child.icon && <span className="shrink-0">{child.icon}</span>}
                <span className="truncate">{child.label}</span>
              </span>
              {child.badge && (
                <Badge variant="secondary" className="ms-auto h-4 shrink-0 px-1.5 text-[10px]">
                  {formatBadge(child.badge)}
                </Badge>
              )}
            </SidebarMenuButton>
          </SidebarMenuItem>
        )
      })}
    </ul>
  )
}

export interface IrisSidebarProps extends Omit<React.ComponentProps<typeof Sidebar>, "children"> {
  initialConfig?: SidebarConfig
  onOpenSettings?: () => void
  appId?: string
}

export function IrisSidebar({ initialConfig, onOpenSettings, className, variant = "inset", ...props }: IrisSidebarProps): React.JSX.Element {
  const t = useTranslations("navigation.sidebar")
  const tSettings = useTranslations("navigation.sidebarSettings")
  const { data: session } = useSession()
  const { user, updateSidebar } = useUser()
  const allAppConfigs = useAllAppSidebarConfigs(session)
  const pathname = usePathname() || "/"
  const searchParams = useSearchParams()
  const router = useRouter()
  const { isMobile, setOpenMobile, state } = useSidebar()
  const { sidebarConfig, position } = useIrisSidebar(initialConfig)
  const activeConfig = initialConfig !== undefined && initialConfig.length === 0 ? [] : sidebarConfig && sidebarConfig.length > 0 ? sidebarConfig : initialConfig || []

  // Track expanded state of menu items with submenus
  const [openItems, setOpenItems] = useState<Record<string, boolean>>({})

  // Track expanded state for sections (open by default)
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({})

  const toggleSection = (secKey: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [secKey]: prev[secKey] !== undefined ? !prev[secKey] : false,
    }))
  }

  const toggleItem = (key: string, currentOpen?: boolean) => {
    setOpenItems((prev) => ({
      ...prev,
      [key]: currentOpen !== undefined ? !currentOpen : !prev[key],
    }))
  }

  // Filter and sort items based on permissions and position
  const userPermissions = (session?.user as any)?.permissions ?? null

  const resolvedConfig = useMemo(() => {
    return activeConfig
      .filter((section: SidebarSection) => {
        const secName = section.section?.toLowerCase() || ""
        // Exclude mobile-only dock sections (starting with #$) from desktop sidebar
        if (secName.startsWith("#$")) return false
        if (section.permissions && !hasPermission(userPermissions, section.permissions, "any")) {
          return false
        }
        return true
      })
      .map((section: SidebarSection) => {
        const filteredItems = section.items
          .filter((item: SidebarItem) => {
            if (item.permissions && !hasPermission(userPermissions, item.permissions, "any")) {
              return false
            }
            return true
          })
          .map((item: SidebarItem) => {
            if (!item.children) return item
            const filterChildPerms = (children: SidebarItemChild[], depth = 2): SidebarItemChild[] =>
              children
                .filter((ch) => !ch.permissions || hasPermission(userPermissions, ch.permissions, "any"))
                .map((ch) =>
                  ch.children && depth < MAX_NAV_DEPTH
                    ? {
                        ...ch,
                        children: filterChildPerms(ch.children, depth + 1),
                      }
                    : ch
                )
            return { ...item, children: filterChildPerms(item.children, 2) }
          })

        // Sort positive at top (1, 2, ...), undefined in middle (0), negative in footer (-1, -2, ...)
        const indexed = filteredItems.map((item, idx) => ({ item, idx }))
        indexed.sort((a, b) => {
          const posA = a.item.position !== undefined ? a.item.position : 0
          const posB = b.item.position !== undefined ? b.item.position : 0
          if (posA > 0 && posB > 0) return posA - posB || a.idx - b.idx
          if (posA > 0) return -1
          if (posB > 0) return 1
          if (posA < 0 && posB < 0) return posA - posB || a.idx - b.idx
          if (posA < 0) return 1
          if (posB < 0) return -1
          return a.idx - b.idx
        })

        return {
          ...section,
          items: indexed.map((x) => x.item),
        }
      })
  }, [activeConfig, userPermissions])

  const isRight = position === "right"
  const isTop = position === "top"
  const isBottom = position === "bottom"
  const isHorizontal = isTop || isBottom

  const horizontalNavDragScroll = useDragScroll<HTMLElement>({
    enableWheel: true,
    speed: 1.2,
  })

  const currentAppId =
    props.appId ||
    (pathname.startsWith("/akaromi") || pathname.startsWith("/IRIS-pass")
      ? "akaromi"
      : pathname.startsWith("/eleuthia") || pathname.startsWith("/IRIS-account")
        ? "eleuthia"
        : pathname.startsWith("/kiroshi") || pathname.startsWith("/IRIS-search")
          ? "kiroshi"
          : pathname.startsWith("/tesseract")
            ? "tesseract"
            : pathname.startsWith("/reliquary")
              ? "reliquary"
              : "borealis")

  // Real-time synchronization of per-app sidebar layout customization
  const [appCustomization, setAppCustomization] = useState<AppSidebarCustomization | undefined>(() => {
    if (user?.customization) {
      return getAppSidebarCustomization(user.customization, currentAppId)
    }
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("iris-sidebar-customization")
        if (stored) {
          const parsed = JSON.parse(stored)
          if (parsed?.[currentAppId]) return parsed[currentAppId]
        }
      } catch {}
    }
    return undefined
  })

  useEffect(() => {
    if (user?.customization) {
      setAppCustomization(getAppSidebarCustomization(user.customization, currentAppId))
    }
  }, [user?.customization, currentAppId])

  useEffect(() => {
    const handleCustChange = (e: Event) => {
      const customEvent = e as CustomEvent<Record<string, AppSidebarCustomization>>
      if (customEvent.detail?.[currentAppId]) {
        setAppCustomization(customEvent.detail[currentAppId])
      }
    }
    window.addEventListener("iris-sidebar-customization-changed", handleCustChange)
    return () => {
      window.removeEventListener("iris-sidebar-customization-changed", handleCustChange)
    }
  }, [currentAppId])

  const handleNavClick = useCallback(
    (e: React.MouseEvent, href?: string, customOnClick?: (e: React.MouseEvent) => void) => {
      if (customOnClick) {
        customOnClick(e)
      }

      if (!href || href === "#" || href.startsWith("http://") || href.startsWith("https://")) {
        if ((!href || href === "#") && customOnClick) {
          e.preventDefault()
        }
        return
      }

      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) {
        return
      }

      e.preventDefault()
      router.push(href)
    },
    [router]
  )

  // Resolved hierarchy with user customizations applied
  const customizedConfig = useMemo(() => {
    return applySidebarCustomization(resolvedConfig, appCustomization, allAppConfigs)
  }, [resolvedConfig, appCustomization, allAppConfigs])

  const allItemHrefs = useMemo(() => {
    const hrefs: string[] = []
    const collect = (items: SidebarItemChild[]) => {
      for (const it of items) {
        if (it.href && it.href !== "#") {
          hrefs.push(it.href.split("#")[0] ?? "")
        }
        if (it.children) collect(it.children)
      }
    }
    for (const sec of customizedConfig) {
      collect(sec.items)
    }
    return hrefs
  }, [customizedConfig])

  const isBestRouteMatch = useCallback(
    (href?: string) => {
      if (!isRouteActive(pathname, href, searchParams)) return false
      if (!href || href === "#") return true
      const cleanHref = href.split("#")[0] ?? ""
      const [targetPath = "", targetQuery = ""] = cleanHref.split("?")
      return !allItemHrefs.some((other) => {
        if (other === cleanHref || !isRouteActive(pathname, other, searchParams)) return false
        const [otherPath = "", otherQuery = ""] = other.split("?")
        if (otherPath.length > targetPath.length) return true
        return otherPath === targetPath && otherQuery.length > targetQuery.length
      })
    },
    [pathname, searchParams, allItemHrefs]
  )

  // Ensure parent items of active children are opened on route change
  useEffect(() => {
    customizedConfig.forEach((section) => {
      section.items.forEach((item) => {
        if (item.children && item.children.length > 0) {
          const hasActiveChild = hasActiveDescendant(item, pathname, searchParams, 5)
          if (hasActiveChild) {
            const key = item.dataKey || item.label
            setOpenItems((prev) => {
              if (prev[key]) return prev
              return { ...prev, [key]: true }
            })
          }
        }
      })
    })
  }, [pathname, searchParams, customizedConfig])

  // --- TOP / BOTTOM HORIZONTAL BAR MODE ---
  if (isHorizontal && !isMobile) {
    return (
      <header
        className={cn(
          "sticky z-40 flex h-14 w-full shrink-0 items-center justify-between border-b border-border/60 bg-background/80 px-4 backdrop-blur-xl transition-colors select-none sm:px-6 lg:px-8",
          isTop ? "top-0 md:rounded-t-2xl" : "bottom-0 mt-auto border-t border-b-0 md:rounded-b-2xl",
          className
        )}
      >
        {/* Left: App Branding Switcher */}
        <div className="flex shrink-0 items-center gap-3">
          <div className="w-[240px] shrink-0">
            <IrisAppMenu />
          </div>
        </div>

        {/* Center: Horizontally Scrollable Segmented Navigation with Section Dropdowns (mouse drag-to-scroll) */}
        <div className="relative flex min-w-0 flex-1 items-center overflow-hidden">
          <nav
            ref={horizontalNavDragScroll.ref}
            {...horizontalNavDragScroll.events}
            className={cn("no-scrollbar flex min-w-0 flex-1 scrollbar-none items-center justify-start overflow-x-auto px-2 py-1 select-none", horizontalNavDragScroll.isDragging ? "cursor-grabbing" : "cursor-grab")}
          >
            <div className="mx-auto flex shrink-0 items-center gap-1 rounded-2xl border border-border/60 bg-accent/30 p-1 shadow-2xs backdrop-blur-md">
              {customizedConfig.map((section: SidebarSection, sectionIdx: number) => {
                const visibleItems = section.items.filter((item: SidebarItem) => (item.position ?? 0) >= 0)
                if (visibleItems.length === 0) return null

                const hasSectionTitle = Boolean(section.section && section.section.trim() !== "")

                // CASE 1: Dropdown by section (if label not empty)
                if (hasSectionTitle) {
                  const isSectionActive = visibleItems.some((item) => {
                    if (item.isActive) return true
                    if (isRouteActive(pathname, item.href, searchParams)) return true
                    if (hasActiveDescendant(item, pathname, searchParams, 5)) return true
                    return false
                  })

                  const sectionHref = (section as any).href as string | undefined
                  const hasValidSectionHref = Boolean(sectionHref && sectionHref !== "#")

                  const menuContent = (
                    <DropdownContent side={isBottom ? "top" : "bottom"} align="start" offset={8} className="min-w-48 rounded-2xl p-1.5 shadow-xl">
                      <DropdownLabel className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-grey-vibrant uppercase">{section.section}</DropdownLabel>
                      <DropdownSeparator />

                      {visibleItems.map((item, itemIdx) => {
                        const isDirectActive = item.isActive !== undefined ? item.isActive : isRouteActive(pathname, item.href, searchParams)
                        const hasChildren = Boolean(item.children && item.children.length > 0)
                        const isChildActive = hasChildren && hasActiveDescendant(item, pathname, searchParams, MAX_NAV_DEPTH)
                        const isActive = isDirectActive || isChildActive

                        if (item.component) {
                          return (
                            <div key={itemIdx} className="p-1">
                              {item.component}
                            </div>
                          )
                        }

                        if (hasChildren) {
                          return (
                            <DropdownSub key={itemIdx}>
                              <DropdownSubTrigger className={cn("flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs", isChildActive && "bg-primary-vibrant/10 font-bold text-primary-vibrant")}>
                                <span className="flex items-center gap-2">
                                  {item.icon && <span className="size-3.5 shrink-0">{item.icon}</span>}
                                  <span>{item.label}</span>
                                </span>
                              </DropdownSubTrigger>
                              <DropdownSubContent className="min-w-44 rounded-2xl p-1.5 shadow-xl">
                                {renderHorizontalSubDropdowns(
                                  item.children!,
                                  pathname,
                                  searchParams,
                                  (child) => {
                                    if (child.href) router.push(child.href)
                                    else child.onClick?.()
                                  },
                                  2
                                )}
                              </DropdownSubContent>
                            </DropdownSub>
                          )
                        }

                        return (
                          <DropdownItem
                            key={itemIdx}
                            className={cn("flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs", isActive && "bg-primary-vibrant/10 font-bold text-primary-vibrant")}
                            onClick={() => {
                              if (item.href) router.push(item.href)
                              else item.onClick?.()
                            }}
                          >
                            <span className="flex items-center gap-2">
                              {item.icon && <span className="size-3.5 shrink-0">{item.icon}</span>}
                              <span>{item.label}</span>
                            </span>
                            {item.badge && (
                              <Badge variant="secondary" className="h-4 px-1.5 text-[9px]">
                                {formatBadge(item.badge)}
                              </Badge>
                            )}
                          </DropdownItem>
                        )
                      })}
                    </DropdownContent>
                  )

                  if (hasValidSectionHref) {
                    return (
                      <div
                        key={sectionIdx}
                        className={cn(
                          "group flex shrink-0 items-center rounded-xl border transition-all duration-200",
                          isSectionActive ? "border-primary/40 bg-primary-vibrant/15 text-primary-vibrant shadow-xs ring-1 ring-primary/20" : "border-transparent text-grey-vibrant hover:bg-accent/60 hover:text-foreground"
                        )}
                      >
                        <Link
                          href={sectionHref!}
                          draggable={false}
                          className={cn(
                            "flex cursor-pointer items-center gap-1.5 rounded-s-xl px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors select-none",
                            isRouteActive(pathname, sectionHref, searchParams) ? "font-bold text-primary-vibrant" : "text-inherit hover:text-foreground"
                          )}
                        >
                          <span>{section.section}</span>
                        </Link>
                        <span className={cn("h-3.5 w-px shrink-0 transition-colors", isSectionActive ? "bg-primary-vibrant/30" : "bg-border/60")} />
                        <Dropdown>
                          <DropdownTrigger
                            variant="ghost"
                            size="s"
                            className={cn(
                              "flex h-7 w-6 cursor-pointer items-center justify-center rounded-none rounded-e-xl p-0 transition-colors",
                              isSectionActive ? "text-primary-vibrant hover:bg-primary-vibrant/20" : "text-grey-vibrant hover:bg-accent/80 hover:text-foreground"
                            )}
                            aria-label={`${section.section} options`}
                          >
                            <IconChevronDown className="size-3.5 opacity-70" />
                          </DropdownTrigger>
                          {menuContent}
                        </Dropdown>
                      </div>
                    )
                  }

                  return (
                    <Dropdown key={sectionIdx}>
                      <DropdownTrigger
                        variant="ghost"
                        size="s"
                        className={cn(
                          "flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all duration-200",
                          isSectionActive ? "border border-primary/40 bg-primary-vibrant/15 font-bold text-primary-vibrant shadow-xs ring-1 ring-primary/20" : "border border-transparent text-grey-vibrant hover:bg-accent/60 hover:text-foreground"
                        )}
                      >
                        <span>{section.section}</span>
                        <IconChevronDown className="size-3.5 opacity-60" />
                      </DropdownTrigger>
                      {menuContent}
                    </Dropdown>
                  )
                }

                // CASE 2: Section label is empty -> Render items directly as pills in the segmented bar!
                return visibleItems.map((item, itemIdx) => {
                  const hasChildren = Boolean(item.children && item.children.length > 0)
                  const isChildActive = hasChildren && hasActiveDescendant(item, pathname, searchParams, MAX_NAV_DEPTH)
                  const isDirectActive = item.isActive !== undefined ? item.isActive : isRouteActive(pathname, item.href, searchParams)
                  const isActive = isDirectActive || isChildActive
                  const hasValidHref = Boolean(item.href && item.href !== "#")

                  if (item.component) {
                    return (
                      <div key={itemIdx} className="shrink-0">
                        {item.component}
                      </div>
                    )
                  }

                  if (hasChildren) {
                    const childrenMenu = (
                      <DropdownContent side={isBottom ? "top" : "bottom"} align="start" offset={8} className="min-w-44 rounded-2xl p-1.5 shadow-xl">
                        {renderHorizontalSubDropdowns(
                          item.children!,
                          pathname,
                          searchParams,
                          (child) => {
                            if (child.href) router.push(child.href)
                            else child.onClick?.()
                          },
                          2
                        )}
                      </DropdownContent>
                    )

                    if (hasValidHref) {
                      return (
                        <div
                          key={itemIdx}
                          className={cn(
                            "group flex shrink-0 items-center rounded-xl border transition-all duration-200",
                            isActive ? "border-primary/40 bg-primary-vibrant/15 text-primary-vibrant shadow-xs ring-1 ring-primary/20" : "border-transparent text-grey-vibrant hover:bg-accent/60 hover:text-foreground"
                          )}
                        >
                          <Link
                            href={item.href!}
                            draggable={false}
                            onClick={item.onClick}
                            className={cn(
                              "flex cursor-pointer items-center gap-1.5 rounded-s-xl px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors select-none",
                              isDirectActive ? "font-bold text-primary-vibrant" : "text-inherit hover:text-foreground"
                            )}
                          >
                            {item.icon && <span className="size-3.5 shrink-0">{item.icon}</span>}
                            <span>{item.label}</span>
                            {item.badge && (
                              <Badge variant="secondary" className="h-4 px-1.5 text-[9px]">
                                {formatBadge(item.badge)}
                              </Badge>
                            )}
                          </Link>

                          <span className={cn("h-3.5 w-px shrink-0 transition-colors", isActive ? "bg-primary-vibrant/30" : "bg-border/60")} />

                          <Dropdown>
                            <DropdownTrigger
                              variant="ghost"
                              size="s"
                              className={cn(
                                "flex h-7 w-6 cursor-pointer items-center justify-center rounded-none rounded-e-xl p-0 transition-colors",
                                isActive ? "text-primary-vibrant hover:bg-primary-vibrant/20" : "text-grey-vibrant hover:bg-accent/80 hover:text-foreground"
                              )}
                              aria-label={`${item.label} options`}
                            >
                              <IconChevronDown className="size-3.5 opacity-70" />
                            </DropdownTrigger>
                            {childrenMenu}
                          </Dropdown>
                        </div>
                      )
                    }

                    return (
                      <Dropdown key={itemIdx}>
                        <DropdownTrigger
                          variant="ghost"
                          size="s"
                          className={cn(
                            "flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all duration-200",
                            isActive ? "border border-primary/40 bg-primary-vibrant/15 font-bold text-primary-vibrant shadow-xs ring-1 ring-primary/20" : "border border-transparent text-grey-vibrant hover:bg-accent/60 hover:text-foreground"
                          )}
                        >
                          {item.icon && <span className="size-3.5 shrink-0">{item.icon}</span>}
                          <span>{item.label}</span>
                          {item.badge && (
                            <Badge variant="secondary" className="h-4 px-1.5 text-[9px]">
                              {formatBadge(item.badge)}
                            </Badge>
                          )}
                          <IconChevronDown className="size-3.5 opacity-60" />
                        </DropdownTrigger>
                        {childrenMenu}
                      </Dropdown>
                    )
                  }

                  // Standard Pill Button / Link
                  if (hasValidHref) {
                    return (
                      <Link
                        key={itemIdx}
                        href={item.href!}
                        draggable={false}
                        className={cn(
                          "flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all duration-200 select-none",
                          isDirectActive ? "border border-primary/40 bg-primary-vibrant/15 font-bold text-primary-vibrant shadow-xs ring-1 ring-primary/20" : "border border-transparent text-grey-vibrant hover:bg-accent/60 hover:text-foreground"
                        )}
                        onClick={item.onClick}
                      >
                        {item.icon && <span className="size-3.5 shrink-0">{item.icon}</span>}
                        <span>{item.label}</span>
                        {item.badge && (
                          <Badge variant="secondary" className="h-4 px-1.5 text-[9px]">
                            {formatBadge(item.badge)}
                          </Badge>
                        )}
                      </Link>
                    )
                  }

                  return (
                    <button
                      key={itemIdx}
                      type="button"
                      draggable={false}
                      onClick={item.onClick}
                      className={cn(
                        "flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all duration-200 select-none",
                        isActive ? "border border-primary/40 bg-primary-vibrant/15 font-bold text-primary-vibrant shadow-xs ring-1 ring-primary/20" : "border border-transparent text-grey-vibrant hover:bg-accent/60 hover:text-foreground"
                      )}
                    >
                      {item.icon && <span className="pointer-events-none size-3.5 shrink-0">{item.icon}</span>}
                      <span>{item.label}</span>
                      {item.badge && (
                        <Badge variant="secondary" className="h-4 px-1.5 text-[9px]">
                          {formatBadge(item.badge)}
                        </Badge>
                      )}
                    </button>
                  )
                })
              })}
            </div>
          </nav>
        </div>

        {/* Right: Merged User Menu Trigger */}
        <div className="flex shrink-0 items-center gap-3">
          <div className="flex w-[240px] shrink-0 justify-end">
            <IrisUserMenu onOpenSettings={onOpenSettings} placement={isBottom ? "top end" : "bottom end"} />
          </div>
        </div>
      </header>
    )
  }

  // --- VERTICAL SIDEBAR MODE (LEFT / RIGHT) ---
  return (
    <>
      <Sidebar position={isRight ? "right" : "left"} variant={variant} className={cn(className)} {...props}>
        {/* Header: App Context Switcher */}
        <SidebarHeader className="border-b border-sidebar-border/60 p-2">
          <IrisAppMenu />
        </SidebarHeader>

        {/* Content: Categorized Menu Sections */}
        <SidebarContent className="no-scrollbar">
          {customizedConfig.map((section: SidebarSection, sectionIdx: number) => {
            const visibleItems = section.items.filter((item: SidebarItem) => (item.position ?? 0) >= 0)
            if (visibleItems.length === 0) return null

            const secKey = section.dataKey || section.section || `sec-${sectionIdx}`
            const isExpanded = state === "collapsed" ? true : (expandedSections[secKey] ?? true)
            const isCustomSec = secKey.startsWith("group-sec:")

            return (
              <SidebarGroup key={sectionIdx} className="space-y-1 px-2 py-1">
                {section.section && (
                  <SidebarGroupLabel
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        toggleSection(secKey)
                      }
                    }}
                    onClick={() => toggleSection(secKey)}
                    className="group/section flex w-full cursor-pointer items-center justify-between px-2 py-1 text-[11px] font-semibold tracking-wider text-grey-vibrant uppercase transition-colors select-none group-data-[collapsible=icon]:hidden hover:text-foreground"
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="truncate">{section.section}</span>
                      {isCustomSec && (
                        <Badge variant="secondary" className="h-3.5 px-1 text-[8px] tracking-normal uppercase">
                          {tSettings("customBadge")}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      {section.sectionActions && (
                        <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                          {section.sectionActions}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          openSettingsModal("sidebar")
                        }}
                        className="rounded p-0.5 text-grey-vibrant opacity-0 transition-opacity group-hover/section:opacity-100 hover:text-foreground"
                        title={tSettings("customizeSidebar")}
                        aria-label={tSettings("customizeSidebar")}
                      >
                        <IconAdjustmentsHorizontal className="size-3" />
                      </button>
                      <IconChevronDown className={cn("size-3.5 transition-transform duration-200", !isExpanded && "-rotate-90")} />
                    </div>
                  </SidebarGroupLabel>
                )}

                {isExpanded && (
                  <SidebarMenu className="gap-1 shadow-xs transition-all group-data-[collapsible=icon]:p-1">
                    {visibleItems.map((item: SidebarItem, itemIdx: number) => {
                      const itemKey = item.dataKey || item.label
                      const hasChildren = !!(item.children && item.children.length > 0)
                      const isChildActive = hasChildren && hasActiveDescendant(item, pathname, searchParams, MAX_NAV_DEPTH)
                      const isDirectActive = item.isActive !== undefined ? item.isActive : isBestRouteMatch(item.href)
                      const isActive = isDirectActive || isChildActive

                      const isOpen = openItems[itemKey] !== undefined ? openItems[itemKey] : isChildActive

                      // If item is a custom component, render it directly
                      if (item.component) {
                        return <SidebarMenuItem key={itemIdx}>{item.component}</SidebarMenuItem>
                      }

                      return (
                        <SidebarMenuItem key={itemIdx}>
                          {hasChildren ? (
                            <div className="flex w-full flex-col">
                              <ButtonGroup
                                size="m"
                                attached
                                className={cn(
                                  "w-full rounded-(--radius-md)",
                                  isDirectActive &&
                                    "bg-[color-mix(in_srgb,var(--color-primary-vibrant)_14%,transparent)] text-(--color-primary-vibrant)"
                                )}
                              >
                                <Button
                                  href={item.href}
                                  variant="ghost"
                                  startIcon={item.icon}
                                  className={cn(
                                    "h-9 min-w-0 flex-1 justify-start gap-2.5 px-2.5 text-sm",
                                    isDirectActive
                                      ? "font-semibold text-(--color-primary-vibrant) hover:bg-transparent hover:text-(--color-primary-vibrant)"
                                      : isChildActive
                                        ? "font-medium text-foreground"
                                        : "text-foreground/80"
                                  )}
                                  onClick={(e: React.MouseEvent) => {
                                    if (item.href) {
                                      handleNavClick(e, item.href)
                                    } else {
                                      toggleItem(itemKey, isOpen)
                                    }
                                  }}
                                >
                                  <span className="truncate">{item.label}</span>
                                  {item.badge && (
                                    <Badge variant="secondary" className="ms-auto h-4 shrink-0 px-1.5 text-[10px]">
                                      {formatBadge(item.badge)}
                                    </Badge>
                                  )}
                                </Button>
                                <Button
                                  variant="ghost"
                                  iconOnly
                                  className={cn(
                                    "h-9 w-9",
                                    isDirectActive
                                      ? "text-(--color-primary-vibrant) hover:bg-[color-mix(in_srgb,var(--color-primary-vibrant)_10%,transparent)] hover:text-(--color-primary-vibrant)"
                                      : "text-grey-vibrant hover:text-foreground"
                                  )}
                                  onClick={(e: React.MouseEvent) => {
                                    e.preventDefault()
                                    e.stopPropagation()
                                    toggleItem(itemKey, isOpen)
                                  }}
                                  aria-label={isOpen ? t("collapse") : t("expand")}
                                >
                                  <IconChevronDown className={cn("size-3.5 transition-transform duration-200", isOpen && "rotate-180")} />
                                </Button>
                              </ButtonGroup>

                              {isOpen && renderVerticalSubMenu(item.children!, itemKey, pathname, searchParams, openItems, toggleItem, handleNavClick, 2, t("toggleSubmenu"))}
                            </div>
                          ) : (
                            <SidebarMenuButton
                              href={item.href || "#"}
                              isActive={isDirectActive}
                              tooltip={state === "collapsed" ? item.label : undefined}
                              className={cn("w-full justify-between gap-2", isDirectActive && "bg-primary-vibrant/10 font-semibold text-primary-vibrant hover:bg-primary-vibrant/15 hover:text-primary-vibrant")}
                              onClick={(e) => {
                                handleNavClick(e, item.href, item.onClick)
                              }}
                              {...(item.dataKey?.startsWith("link:") && item.href?.startsWith("http")
                                ? {
                                    target: "_blank",
                                    rel: "noopener noreferrer",
                                  }
                                : {})}
                            >
                              <span className="flex min-w-0 flex-1 items-center gap-2.5">
                                {item.icon && <span className="shrink-0">{item.icon}</span>}
                                <span className="truncate">{item.label}</span>
                              </span>
                              {item.badge && (
                                <Badge variant="secondary" className="ml-auto h-4 shrink-0 px-1.5 text-[10px]">
                                  {formatBadge(item.badge)}
                                </Badge>
                              )}
                            </SidebarMenuButton>
                          )}
                        </SidebarMenuItem>
                      )
                    })}
                  </SidebarMenu>
                )}
              </SidebarGroup>
            )
          })}
        </SidebarContent>

        {/* Footer: Custom widgets (negative position items) & Merged User profile menu */}
        <SidebarFooter className="border-t border-sidebar-border/60 p-2">
          {customizedConfig
            .flatMap((s) => s.items)
            .filter((item) => (item.position ?? 0) < 0)
            .map((item, idx) => (
              <div key={idx} className="w-full">
                {item.component ? item.component : null}
              </div>
            ))}

          <IrisUserMenu onOpenSettings={onOpenSettings} placement={isMobile ? "top" : undefined} />
        </SidebarFooter>
      </Sidebar>

      {/* Mobile Bottom Dock (rendered on phones only) */}
      {isMobile ? <IrisBottomDock pathname={pathname} searchParams={searchParams} navConfig={activeConfig} setOpenMobile={setOpenMobile} onOpenSettings={onOpenSettings} /> : null}
    </>
  )
}

export default IrisSidebar
