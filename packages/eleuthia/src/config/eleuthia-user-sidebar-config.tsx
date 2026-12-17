"use client"

import React, { useMemo } from "react"
import { useTranslations } from "next-intl"
import type { SidebarConfig } from "@/types/sidebar-config"
import { IconLayoutDashboard, IconPlayerPlay, IconList, IconHeart, IconChartBar, IconUsers } from "@NamelessLiberty/hephaestus/icons"

export interface EleuthiaUserSidebarOptions {
  username?: string
  userId?: string
  activeTab?: string
  onSelectTab?: (tabId: string) => void
  t?: (key: string) => string
}

export const ELEUTHIA_USER_TABS = [
  { id: "overview", defaultName: "Overview", icon: IconLayoutDashboard },
  { id: "activity", defaultName: "Activity", icon: IconPlayerPlay },
  { id: "lists", defaultName: "Lists", icon: IconList },
  { id: "favorites", defaultName: "Favorites", icon: IconHeart },
  { id: "friends", defaultName: "Friends", icon: IconUsers },
  { id: "stats", defaultName: "Stats", icon: IconChartBar },
] as const

export function getEleuthiaUserSidebarConfig({ username, userId, activeTab = "overview", onSelectTab, t }: EleuthiaUserSidebarOptions): SidebarConfig {
  const tr = (key: string, fallback: string): string => {
    if (!t) return fallback
    try {
      const res = t(key)
      return res && !res.includes(".") ? res : fallback
    } catch {
      return fallback
    }
  }

  const targetId = userId || username
  const userBaseHref = `/eleuthia/users/${targetId}`
  const visibleTabs = ELEUTHIA_USER_TABS

  return [
    // ----------------------------------------------------
    // Mobile Bottom Dock (#$Phone)
    // ----------------------------------------------------
    {
      section: "#$Phone",
      dataKey: "mobile-dock",
      items: visibleTabs.slice(0, 4).map((tab, idx) => {
        const Icon = tab.icon
        const isSelected = activeTab === tab.id
        return {
          label: tr(tab.id, tab.defaultName),
          dataKey: `phone-${tab.id}`,
          href: `${userBaseHref}?tab=${tab.id}`,
          icon: <Icon className="size-5" />,
          isActive: isSelected,
          onClick: () => onSelectTab?.(tab.id),
          position: idx + 1,
        }
      }),
    },

    // ----------------------------------------------------
    // Main User Profile Navigation
    // Empty section heading so top/bottom horizontal mode renders directly as segmented pills
    // ----------------------------------------------------
    {
      section: "",
      dataKey: "account-user-tabs",
      items: visibleTabs.map((tab, idx) => {
        const Icon = tab.icon
        const isSelected = activeTab === tab.id
        return {
          label: tr(tab.id, tab.defaultName),
          dataKey: tab.id,
          href: `${userBaseHref}?tab=${tab.id}`,
          icon: <Icon className="size-4 shrink-0" />,
          isActive: isSelected,
          onClick: () => onSelectTab?.(tab.id),
          position: idx + 1,
        }
      }),
    },
  ]
}

export function useEleuthiaUserSidebarConfig(options: EleuthiaUserSidebarOptions): SidebarConfig {
  const tOwn = useTranslations("navigation.userProfileTabs")
  const onSelectTabRef = React.useRef(options.onSelectTab)
  onSelectTabRef.current = options.onSelectTab

  const tRef = React.useRef(options.t ?? ((key: string) => tOwn(key as any)))
  tRef.current = options.t ?? ((key: string) => tOwn(key as any))

  const stableOnSelectTab = React.useCallback((tabId: string) => {
    onSelectTabRef.current?.(tabId)
  }, [])

  return useMemo(
    () =>
      getEleuthiaUserSidebarConfig({
        username: options.username,
        userId: options.userId,
        activeTab: options.activeTab,
        onSelectTab: stableOnSelectTab,
        t: tRef.current,
      }),
    [options.username, options.userId, options.activeTab, stableOnSelectTab]
  )
}

// Aliases for backwards compatibility
export type AccountUserSidebarOptions = EleuthiaUserSidebarOptions
export const ACCOUNT_USER_TABS = ELEUTHIA_USER_TABS
export const getAccountUserSidebarConfig = getEleuthiaUserSidebarConfig
export const useAccountUserSidebarConfig = useEleuthiaUserSidebarConfig
