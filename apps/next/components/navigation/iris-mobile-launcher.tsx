"use client"

import React, { useEffect, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { cn } from "@NamelessLiberty/hephaestus"
import {
  Badge,
  ScrollContainer,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  Text,
} from "@NamelessLiberty/hephaestus"
import { IconChevronDown } from "@NamelessLiberty/hephaestus/icons"
import type { SidebarItemChild, SidebarSection } from "@/types/sidebar-config"
import { Number as NumberUtils } from "@NamelessLiberty/hephaestus/lib/number"
import { hasActiveDescendant, isRouteActive } from "@/lib/navigation"
import { IrisUserMenu } from "./iris-user-menu"

const MAX_MOBILE_NAV_DEPTH = 5

function renderMobileSubItems(
  children: SidebarItemChild[],
  parentKey: string,
  pathname: string,
  searchParams: ReturnType<typeof useSearchParams>,
  openItems: Record<string, boolean>,
  toggleItem: (key: string) => void,
  handleNavigate: (href?: string, customOnClick?: () => void) => void,
  depth = 2
): React.ReactNode {
  return (
    <div className="my-1 ms-4 space-y-0.5 border-s border-border/50 py-1 ps-3 pe-1">
      {children.map((child, cIdx) => {
        if (child.component) {
          return (
            <div key={cIdx} className="w-full">
              {child.component}
            </div>
          )
        }

        const subKey = `${parentKey}:${child.dataKey || child.label || cIdx}`
        const isSubActive = child.isActive !== undefined ? child.isActive : isRouteActive(pathname, child.href, searchParams)
        const nested = depth < MAX_MOBILE_NAV_DEPTH && child.children && child.children.length > 0 ? child.children : undefined
        const isNestedActive = !!nested && hasActiveDescendant(child, pathname, searchParams, MAX_MOBILE_NAV_DEPTH, depth + 1)
        const isSubOpen = openItems[subKey] !== undefined ? openItems[subKey] : isNestedActive

        if (nested) {
          return (
            <div key={cIdx} className="flex flex-col">
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => (child.href ? handleNavigate(child.href, child.onClick) : toggleItem(subKey))}
                  className={cn(
                    "flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-start text-xs font-medium transition-colors",
                    isSubActive ? "bg-primary-vibrant/15 font-semibold text-primary-vibrant" : isNestedActive ? "font-semibold text-foreground" : "text-grey-vibrant hover:bg-accent/50 hover:text-foreground"
                  )}
                >
                  {child.icon && <span className="shrink-0 [&>svg]:size-3.5">{child.icon}</span>}
                  <span className="truncate">{child.label}</span>
                </button>
                <button type="button" onClick={() => toggleItem(subKey)} className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-grey-vibrant hover:bg-accent/50 hover:text-foreground">
                  <IconChevronDown className={cn("size-3.5 transition-transform duration-200", isSubOpen && "rotate-180")} />
                </button>
              </div>
              {isSubOpen && renderMobileSubItems(nested, subKey, pathname, searchParams, openItems, toggleItem, handleNavigate, depth + 1)}
            </div>
          )
        }

        return (
          <button
            key={cIdx}
            type="button"
            onClick={() => handleNavigate(child.href, child.onClick)}
            className={cn(
              "flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-start text-xs font-medium transition-colors",
              isSubActive ? "bg-primary-vibrant/15 font-semibold text-primary-vibrant" : "text-grey-vibrant hover:bg-accent/50 hover:text-foreground"
            )}
          >
            <span className="flex min-w-0 flex-1 items-center gap-2">
              {child.icon && <span className="shrink-0 [&>svg]:size-3.5">{child.icon}</span>}
              <span className="truncate">{child.label}</span>
            </span>
            {child.badge && (
              <Badge size="xs" variant="secondary" className="ms-auto shrink-0">
                {NumberUtils.formatBadge(Number(child.badge) || 0, 2)}
              </Badge>
            )}
          </button>
        )
      })}
    </div>
  )
}

export interface IrisMobileLauncherProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  navConfig?: SidebarSection[]
  onOpenSettings?: () => void
}

export function IrisMobileLauncher({ open, onOpenChange, navConfig = [], onOpenSettings }: IrisMobileLauncherProps): React.JSX.Element {
  const t = useTranslations("navigation.mobileLauncher")
  const pathname = usePathname() || "/"
  const searchParams = useSearchParams()
  const router = useRouter()

  // Track expanded state for sections (open by default)
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    Overview: true,
    Collections: true,
    Storage: true,
    "Plan & Status": true,
    Administration: true,
  })

  // Track expanded state for items with children (CLOSED by default like sidebar)
  const [openItems, setOpenItems] = useState<Record<string, boolean>>({})

  const toggleSection = (secName: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [secName]: !prev[secName],
    }))
  }

  const toggleItem = (itemKey: string) => {
    setOpenItems((prev) => ({
      ...prev,
      [itemKey]: !prev[itemKey],
    }))
  }

  // Filter out mobile dock sections (#$Phone) from launcher sections
  const launcherSections = navConfig.filter((sec) => {
    const name = sec.section?.toLowerCase() || ""
    return !name.startsWith("#$") && sec.dataKey?.toLowerCase() !== "mobile-dock"
  })

  // Ensure parent items of active children are opened on route change
  useEffect(() => {
    launcherSections.forEach((section) => {
      section.items.forEach((item, iIdx) => {
        if (item.children && item.children.length > 0) {
          const hasActiveChild = hasActiveDescendant(item, pathname, searchParams, MAX_MOBILE_NAV_DEPTH)
          if (hasActiveChild) {
            const key = item.dataKey || item.label || `item-${iIdx}`
            setOpenItems((prev) => ({ ...prev, [key]: true }))
          }
        }
      })
    })
  }, [pathname, searchParams, launcherSections])

  const handleNavigate = (href?: string, customOnClick?: () => void) => {
    if (customOnClick) {
      customOnClick()
    }
    if (href) {
      onOpenChange(false)
      router.push(href)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        effect="frost"
        className="z-50 flex max-h-[70vh] flex-col overflow-hidden rounded-t-[2rem] p-0 shadow-2xl md:hidden"
      >
        {/* Top Grab Handle */}
        <div className="flex shrink-0 justify-center pt-3 pb-2">
          <div className="h-1.5 w-10 rounded-full bg-(--foreground)/25" />
        </div>

        <SheetHeader className="sr-only">
          <SheetTitle>{t("title")}</SheetTitle>
        </SheetHeader>

        {/* Scrollable Content */}
        <ScrollContainer scrollbar={false} className="flex-1 px-5 py-2" contentClassName="gap-4">
          {/* Categorized Navigation Sections & Components */}
          {launcherSections.map((section: SidebarSection, sIdx: number) => {
            const secKey = section.section || `sec-${sIdx}`
            const isExpanded = expandedSections[secKey] ?? true
            if (!section.items || section.items.length === 0) return null

            return (
              <section key={sIdx} className="space-y-1.5">
                {section.section && (
                  <button type="button" onClick={() => toggleSection(secKey)} className="flex w-full cursor-pointer items-center justify-between px-1 py-0.5">
                    <Text as="span" variant="muted" size="xs" weight="semibold" className="tracking-wider uppercase">
                      {section.section}
                    </Text>
                    <IconChevronDown className={cn("size-3.5 text-(--foreground)/75 transition-transform duration-200", !isExpanded && "-rotate-90")} />
                  </button>
                )}

                {isExpanded && (
                  <div className="space-y-1 rounded-2xl border border-(--frost-border) bg-(--frost-bg) p-1.5 shadow-(--shadow-sm)">
                    {section.items.map((item, iIdx) => {
                      const itemKey = item.dataKey || item.label || `item-${iIdx}`
                      const hasChildren = !!(item.children && item.children.length > 0)
                      const isChildActive = hasChildren && hasActiveDescendant(item, pathname, searchParams, MAX_MOBILE_NAV_DEPTH)
                      const isDirectActive = item.isActive !== undefined ? item.isActive : isRouteActive(pathname, item.href, searchParams)
                      const isActive = isDirectActive || isChildActive
                      const isOpen = openItems[itemKey] ?? false

                      if (item.component) {
                        return (
                          <div key={iIdx} className="w-full">
                            {item.component}
                          </div>
                        )
                      }

                      if (hasChildren) {
                        return (
                          <div key={iIdx} className="flex flex-col">
                            <div className="flex items-center justify-between">
                              <button
                                type="button"
                                onClick={() => (item.href ? handleNavigate(item.href) : toggleItem(itemKey))}
                                className={cn(
                                  "flex min-w-0 flex-1 cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-start text-xs font-medium transition-colors",
                                  isDirectActive ? "bg-primary-vibrant/15 font-semibold text-primary-vibrant" : isChildActive ? "font-medium text-(--foreground)" : "text-(--foreground) hover:bg-(--accent)"
                                )}
                              >
                                <span className="flex min-w-0 flex-1 items-center gap-2.5">
                                  {item.icon && <span className="shrink-0 [&>svg]:size-4">{item.icon}</span>}
                                  <Text as="span" size="s" weight="medium" className="truncate text-current">
                                    {item.label}
                                  </Text>
                                </span>
                                {item.badge && (
                                  <Badge size="xs" variant="secondary" className="me-1 shrink-0">
                                    {NumberUtils.formatBadge(Number(item.badge) || 0, 2)}
                                  </Badge>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => toggleItem(itemKey)}
                                className="flex size-9 cursor-pointer items-center justify-center rounded-xl text-(--foreground)/70 transition-colors hover:bg-(--accent) hover:text-(--foreground)"
                                aria-label={isOpen ? t("collapse") : t("expand")}
                              >
                                <IconChevronDown className={cn("size-4 transition-transform duration-200", isOpen && "rotate-180")} />
                              </button>
                            </div>

                            {isOpen && renderMobileSubItems(item.children!, itemKey, pathname, searchParams, openItems, toggleItem, handleNavigate, 2)}
                          </div>
                        )
                      }

                      return (
                        <button
                          key={iIdx}
                          type="button"
                          onClick={() => handleNavigate(item.href)}
                          className={cn(
                            "flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-start text-xs font-medium transition-colors",
                            isActive ? "bg-primary-vibrant/15 font-semibold text-primary-vibrant" : "text-(--foreground) hover:bg-(--accent)"
                          )}
                        >
                          <span className="flex min-w-0 flex-1 items-center gap-2.5">
                            {item.icon && <span className="shrink-0 [&>svg]:size-4">{item.icon}</span>}
                            <Text as="span" size="s" weight="medium" className="truncate text-current">
                              {item.label}
                            </Text>
                          </span>
                          {item.badge && (
                            <Badge size="xs" variant="secondary" className="ms-auto shrink-0">
                              {NumberUtils.formatBadge(Number(item.badge) || 0, 2)}
                            </Badge>
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}
              </section>
            )
          })}
        </ScrollContainer>

        {/* Account & User Menu at the Bottom */}
        <div className="shrink-0 bg-transparent px-5 pt-2 pb-5">
          <IrisUserMenu onOpenSettings={onOpenSettings} placement="top" className="w-full max-w-none" />
        </div>
      </SheetContent>
    </Sheet>
  )
}
