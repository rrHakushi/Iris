"use client"

import React, { useEffect, useState } from "react"
import { Card, CardContent, Switch } from "@NamelessLiberty/hephaestus"
import { IconZoomIn } from "@NamelessLiberty/hephaestus/icons"
import { getLockZoomEnabled, setLockZoomEnabled } from "@/lib/viewport-zoom-lock"
import type { SettingsTabProps } from "../types"
import { useTranslations } from "next-intl"

export function AppearanceSettingsTab({}: SettingsTabProps): React.JSX.Element {
  const tUi = useTranslations("navigation.settings.customization.appearance")
  const t = useTranslations("navigation.settings.customization.appearance")
  const [lockZoom, setLockZoom] = useState(false)

  useEffect(() => {
    setLockZoom(getLockZoomEnabled())
  }, [])

  const handleToggleLockZoom = (checked: boolean) => {
    setLockZoom(checked)
    setLockZoomEnabled(checked)
  }

  return (
    <div className="animate-in space-y-6 pb-6 fade-in-50 w-full flex-1 duration-200">
      <Card>
        <CardContent className="gap-4 flex items-center justify-between">
          <div className="gap-3 flex items-start">
            <div className="mt-0.5 size-9 rounded-xl flex shrink-0 items-center justify-center bg-primary-vibrant/10 text-primary-vibrant">
              <IconZoomIn className="size-4.5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">{t("lockZoom")}</p>
              <p className="text-xs text-muted-foreground">{tUi("lockZoomDesc")}</p>
            </div>
          </div>
          <Switch checked={lockZoom} onCheckedChange={handleToggleLockZoom} aria-label={t("lockZoom")} />
        </CardContent>
      </Card>
    </div>
  )
}
