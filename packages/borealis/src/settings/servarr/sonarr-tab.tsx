"use client"

import React from "react"
import Link from "next/link"
import { ServarrSettingsShell } from "@NamelessLiberty/borealis"
import { IconDeviceTv, IconCloudDownload, IconServer } from "@NamelessLiberty/hephaestus/icons"
import type { SettingsTabProps } from "@/components/navigation/settings-tabs/types"

const SONARR_LINKS = [
  {
    href: "/borealis/servarr/sonarr/series",
    label: "Series",
    icon: IconDeviceTv,
  },
  {
    href: "/borealis/servarr/sonarr/queue",
    label: "Queue",
    icon: IconCloudDownload,
  },
  {
    href: "/borealis/servarr/sonarr/system",
    label: "System",
    icon: IconServer,
  },
]

export function SonarrSettingsTab({}: SettingsTabProps): React.JSX.Element {
  return (
    <div className="animate-in space-y-5 pb-6 fade-in-50 w-full flex-1 duration-200">
      <div className="gap-2 pb-3 flex flex-wrap items-center border-b border-border/50">
        {SONARR_LINKS.map((item) => {
          const Icon = item.icon
          return (
            <Link key={item.href} href={item.href} className="h-8 gap-1.5 rounded-xl px-3 text-xs font-medium inline-flex items-center border border-border/60 bg-(--accent)/40 text-foreground transition-colors hover:bg-(--accent)">
              <Icon className="size-3.5 text-primary-vibrant" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </div>

      <ServarrSettingsShell app="sonarr" compact />
    </div>
  )
}
