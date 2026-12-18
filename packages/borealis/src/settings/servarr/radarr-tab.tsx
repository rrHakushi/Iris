"use client"

import React from "react"
import Link from "next/link"
import { ServarrSettingsShell } from "@NamelessLiberty/borealis"
import { IconMovie, IconCloudDownload, IconServer } from "@NamelessLiberty/hephaestus/icons"
import type { SettingsTabProps } from "@/components/navigation/settings-tabs/types"

const RADARR_LINKS = [
  { href: "/borealis/servarr/radarr/movies", label: "Movies", icon: IconMovie },
  {
    href: "/borealis/servarr/radarr/queue",
    label: "Queue",
    icon: IconCloudDownload,
  },
  {
    href: "/borealis/servarr/radarr/system",
    label: "System",
    icon: IconServer,
  },
]

export function RadarrSettingsTab({}: SettingsTabProps): React.JSX.Element {
  return (
    <div className="animate-in space-y-5 pb-6 fade-in-50 w-full flex-1 duration-200">
      <div className="gap-2 pb-3 flex flex-wrap items-center border-b border-border/50">
        {RADARR_LINKS.map((item) => {
          const Icon = item.icon
          return (
            <Link key={item.href} href={item.href} className="h-8 gap-1.5 rounded-xl px-3 text-xs font-medium inline-flex items-center border border-border/60 bg-(--accent)/40 text-foreground transition-colors hover:bg-(--accent)">
              <Icon className="size-3.5 text-primary-vibrant" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </div>

      <ServarrSettingsShell app="radarr" compact />
    </div>
  )
}
