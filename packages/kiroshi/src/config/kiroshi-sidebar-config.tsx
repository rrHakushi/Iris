"use client"

import React, { useMemo } from "react"
import { useTranslations } from "next-intl"
import type { SidebarConfig } from "@/types/sidebar-config"
import {
  IconSearch,
  IconHistory,
  IconWorld,
  IconPhoto,
  IconNews,
  IconVideo,
  IconMap,
  IconMusic,
  IconCode,
  IconAtom,
  IconFolder,
  IconUsers,
} from "@NamelessLiberty/hephaestus/icons"
import type { Session } from "@NamelessLiberty/eleuthia/context/session-context"

export function getKiroshiSidebarConfig(session: Session | null, t?: (key: string) => string): SidebarConfig {
  const tr = (key: string, fallback: string) => {
    if (!t) return fallback
    try {
      const res = t(key)
      return res && !res.includes(".") ? res : fallback
    } catch {
      return fallback
    }
  }

  return [
    // ----------------------------------------------------
    // Mobile-Only Bottom Dock (#$Phone)
    // ----------------------------------------------------
    {
      section: "#$Phone",
      dataKey: "mobile-dock",
      items: [
        {
          label: tr("search", "Search"),
          dataKey: "phone-search",
          href: "/kiroshi",
          icon: <IconSearch className="size-5" />,
          position: 1,
        },
        {
          label: tr("images", "Images"),
          dataKey: "phone-images",
          href: "/kiroshi?category=images",
          icon: <IconPhoto className="size-5" />,
          position: 2,
        },
        {
          label: tr("news", "News"),
          dataKey: "phone-news",
          href: "/kiroshi?category=news",
          icon: <IconNews className="size-5" />,
          position: 3,
        },
        {
          label: tr("history", "History"),
          dataKey: "phone-history",
          href: "/kiroshi?view=history",
          icon: <IconHistory className="size-5" />,
          position: 4,
        },
      ],
    },

    // ----------------------------------------------------
    // Discover Section
    // ----------------------------------------------------
    {
      section: "",
      dataKey: "search-section",
      items: [
        {
          label: tr("webSearch", "Web Search"),
          dataKey: "search-web",
          href: "/kiroshi",
          icon: <IconSearch className="size-4" />,
          position: 1,
        },
        {
          label: tr("searchHistory", "Search History"),
          dataKey: "search-history",
          href: "/kiroshi?view=history",
          icon: <IconHistory className="size-4" />,
          position: 2,
        },
      ],
    },

    // ----------------------------------------------------
    // Quick Categories Section
    // ----------------------------------------------------
    {
      section: tr("categories", "Categories"),
      dataKey: "categories-section",
      items: [
        {
          label: tr("general", "General"),
          dataKey: "cat-general",
          href: "/kiroshi?category=general",
          icon: <IconWorld className="size-4" />,
          position: 1,
        },
        {
          label: tr("images", "Images"),
          dataKey: "cat-images",
          href: "/kiroshi?category=images",
          icon: <IconPhoto className="size-4" />,
          position: 2,
        },
        {
          label: tr("videos", "Videos"),
          dataKey: "cat-videos",
          href: "/kiroshi?category=videos",
          icon: <IconVideo className="size-4" />,
          position: 3,
        },
        {
          label: tr("news", "News"),
          dataKey: "cat-news",
          href: "/kiroshi?category=news",
          icon: <IconNews className="size-4" />,
          position: 4,
        },
        {
          label: tr("map", "Map"),
          dataKey: "cat-map",
          href: "/kiroshi?category=map",
          icon: <IconMap className="size-4" />,
          position: 5,
        },
        {
          label: tr("music", "Music"),
          dataKey: "cat-music",
          href: "/kiroshi?category=music",
          icon: <IconMusic className="size-4" />,
          position: 6,
        },
        {
          label: tr("it", "IT"),
          dataKey: "cat-it",
          href: "/kiroshi?category=it",
          icon: <IconCode className="size-4" />,
          position: 7,
        },
        {
          label: tr("science", "Science"),
          dataKey: "cat-science",
          href: "/kiroshi?category=science",
          icon: <IconAtom className="size-4" />,
          position: 8,
        },
        {
          label: tr("files", "Files"),
          dataKey: "cat-files",
          href: "/kiroshi?category=files",
          icon: <IconFolder className="size-4" />,
          position: 9,
        },
        {
          label: tr("social", "Social"),
          dataKey: "cat-social",
          href: "/kiroshi?category=social_media",
          icon: <IconUsers className="size-4" />,
          position: 10,
        },
      ],
    },
  ]
}

export function useKiroshiSidebarConfig(session: Session | null): SidebarConfig {
  const t = useTranslations("kiroshi.sidebar")
  return useMemo(() => getKiroshiSidebarConfig(session, t), [session, t])
}

// Aliases for backwards compatibility
export const getSearchSidebarConfig = getKiroshiSidebarConfig
export const useSearchSidebarConfig = useKiroshiSidebarConfig
