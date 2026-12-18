"use client"

import React from "react"
import { useTranslations } from "next-intl"
import type { SettingsTabProps } from "../types"

export function PrivacySettingsTab({}: SettingsTabProps): React.JSX.Element {
  const t = useTranslations("navigation.settings.account.privacy")

  return <div className="animate-in space-y-6 pb-6 fade-in-50 w-full flex-1 duration-200"></div>
}
