"use client"

import React, { useEffect, useState } from "react"
import { Card, CardContent, Switch } from "@NamelessLiberty/hephaestus"
import { IconZoomIn } from "@NamelessLiberty/hephaestus/icons"
import { getLockZoomEnabled, setLockZoomEnabled } from "@/lib/viewport-zoom-lock"
import type { SettingsTabProps } from "../types"

export function AppearanceSettingsTab({}: SettingsTabProps): React.JSX.Element {
  const [lockZoom, setLockZoom] = useState(false)

  useEffect(() => {
    setLockZoom(getLockZoomEnabled())
  }, [])

  const handleToggleLockZoom = (checked: boolean) => {
    setLockZoom(checked)
    setLockZoomEnabled(checked)
  }

  return (
    <div className="w-full flex-1 animate-in space-y-6 pb-6 duration-200 fade-in-50">
      <Card>
        <CardContent className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-vibrant/10 text-primary-vibrant">
              <IconZoomIn className="size-4.5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">Lock zoom</p>
              <p className="text-xs text-muted-foreground">
                Prevent mobile browsers (such as iOS WebKit) from automatically zooming in when an input field is focused.
              </p>
            </div>
          </div>
          <Switch checked={lockZoom} onCheckedChange={handleToggleLockZoom} aria-label="Lock zoom" />
        </CardContent>
      </Card>
    </div>
  )
}
