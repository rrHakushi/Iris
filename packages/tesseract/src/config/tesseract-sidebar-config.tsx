"use client"

import { useMemo } from "react"
import { useTranslations } from "next-intl"
import { IconHome } from "@NamelessLiberty/hephaestus/icons"
import type { SidebarConfig } from "@/types/sidebar-config"
import type { Session } from "@NamelessLiberty/eleuthia/context/session-context"

/**
 * Tesseract uses a single shared local-network page with a Home link back to /.
 */
export function getTesseractSidebarConfig(_session?: Session | null, t?: (key: string) => string): SidebarConfig {
  const homeLabel = t ? t("home") : "Home"
  return [
    {
      section: "#$Phone",
      dataKey: "tesseract-main-phone",
      items: [
        {
          label: homeLabel,
          dataKey: "tesseract-home-phone",
          href: "/tesseract",
          icon: <IconHome className="size-4 shrink-0" />,
          position: 1,
        },
      ],
    },
    {
      section: "",
      dataKey: "tesseract-main",
      items: [
        {
          label: homeLabel,
          dataKey: "tesseract-home",
          href: "/tesseract",
          icon: <IconHome className="size-4 shrink-0" />,
        },
      ],
    },
  ]
}

export function useTesseractSidebarConfig(session?: Session | null): SidebarConfig {
  const t = useTranslations("tesseract.sidebar")
  return useMemo(() => getTesseractSidebarConfig(session, (k) => t(k as any)), [session, t])
}

export const tesseractSidebarConfig: SidebarConfig = getTesseractSidebarConfig()
