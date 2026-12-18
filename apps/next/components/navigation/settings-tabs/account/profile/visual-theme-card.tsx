"use client"

import React, { useState, useEffect } from "react"
import { Card, CardHeader, CardTitle, CardContent, Input, Button } from "@NamelessLiberty/hephaestus"
import { IconPalette, IconColorPicker, IconRotate2 } from "@NamelessLiberty/hephaestus/icons"
import { useTranslations } from "next-intl"

export interface VisualThemeCardProps {
  accentColor?: string | null
  onAccentColorChange: (color: string | null) => void
  disabled?: boolean
}

export function VisualThemeCard({ accentColor, onAccentColorChange, disabled = false }: VisualThemeCardProps): React.JSX.Element {
  const tUi = useTranslations("navigation.settings.account.profile")
  const t = useTranslations("navigation.settings.account.profile")
  const [customHex, setCustomHex] = useState(accentColor || "")

  useEffect(() => {
    setCustomHex(accentColor || "")
  }, [accentColor])

  const handleHexInput = (val: string) => {
    setCustomHex(val)
    const cleaned = val.trim()
    if (/^#[0-9A-Fa-f]{6}$/.test(cleaned)) {
      onAccentColorChange(cleaned)
    }
  }

  const handleNativeColorPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setCustomHex(val)
    onAccentColorChange(val)
  }

  const handleReset = () => {
    setCustomHex("")
    onAccentColorChange(null)
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="gap-2 text-sm font-bold flex items-center">
            <IconPalette className="size-4 text-primary-vibrant" />
            {tUi("accentColorTitle")}
          </CardTitle>
          {accentColor && (
            <Button type="button" variant="ghost" disabled={disabled} onClick={handleReset}>
              <IconRotate2 className="size-3" />
              {tUi("resetToDefault")}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="gap-1.5 text-xs font-semibold flex items-center text-foreground">
            <IconColorPicker className="size-3.5 text-primary-vibrant" />
            {tUi("customAccentColor")}
          </label>
          {accentColor && <span className="px-2 py-0.5 font-medium rounded-full bg-primary-vibrant/10 text-[10px] text-primary-vibrant">Active: {accentColor.toUpperCase()}</span>}
        </div>

        <div className="gap-2 flex items-center">
          <div className="relative flex shrink-0 items-center">
            <input
              type="color"
              disabled={disabled}
              value={accentColor?.startsWith("#") ? accentColor : "#f43f5e"}
              onChange={handleNativeColorPick}
              className="size-8 p-0.5 cursor-pointer rounded-lg border border-border/60 bg-transparent transition-all hover:scale-105 disabled:opacity-50"
              title={t("openPalette")}
            />
          </div>

          <div className="relative flex-1">
            <Input type="text" disabled={disabled} placeholder="#RRGGBB (e.g. #8b5cf6)" value={customHex} onChange={(e) => handleHexInput(e.target.value)} maxLength={7} className="font-mono uppercase" />
          </div>

          {customHex && /^#[0-9A-Fa-f]{6}$/.test(customHex.trim()) && <div className="size-8 shadow-2xs shrink-0 rounded-lg border border-border/60" style={{ backgroundColor: customHex.trim() }} title={t("currentColorPreview")} />}

          {accentColor && (
            <span title={t("resetColor")}>
              <Button type="button" variant="outline" disabled={disabled} onClick={handleReset} aria-label={t("resetColor")}>
                <IconRotate2 className="size-3.5" />
                <span className="sm:inline hidden">{t("resetShort")}</span>
              </Button>
            </span>
          )}
        </div>
        <p className="text-[11px] text-(--color-grey-vibrant)">{t("accentHint")}</p>
      </CardContent>
    </Card>
  )
}
