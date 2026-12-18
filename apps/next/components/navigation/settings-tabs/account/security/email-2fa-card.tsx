"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { Switch, Badge } from "@NamelessLiberty/hephaestus"
import { IconMail, IconMailCheck } from "@NamelessLiberty/hephaestus/icons"

export interface Email2faCardProps {
  enabled: boolean
  originalEnabled: boolean
  email: string
  onChange: (enabled: boolean) => void
  disabled?: boolean
}

export function Email2faCard({ enabled, originalEnabled, email, onChange, disabled = false }: Email2faCardProps): React.JSX.Element {
  const t = useTranslations("navigation.settings.account.security")
  const isDirty = enabled !== originalEnabled

  return (
    <div className="space-y-3.5 rounded-2xl p-4 shadow-2xs sm:space-y-4 sm:p-5 border border-border/60 bg-(--accent)/20">
      <div className="gap-3 flex items-center justify-between">
        <div className="min-w-0 gap-2.5 flex items-center">
          <div className="size-8 rounded-xl border-primary/20 flex shrink-0 items-center justify-center border bg-primary-vibrant/10 text-primary-vibrant">
            <IconMail className="size-4" />
          </div>
          <div className="min-w-0">
            <div className="gap-2 flex flex-wrap items-center">
              <h4 className="text-sm font-semibold text-foreground">{t("emailTwoFactor")}</h4>
              {enabled ? (
                <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                  {t("enabled")}
                </Badge>
              ) : (
                <Badge variant="outline" className="text-(--color-grey-vibrant)">
                  {t("disabled")}
                </Badge>
              )}
              {isDirty && <span className="animate-pulse border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-medium text-amber-400 rounded-full border text-[10px]">{t("pendingSave")}</span>}
            </div>
          </div>
        </div>

        <Switch checked={enabled} onCheckedChange={onChange} disabled={disabled} aria-label={t("toggleEmail2faAria")} />
      </div>

      <div className="gap-2 rounded-xl p-3 sm:flex-row sm:items-center flex flex-col justify-between border border-border/50 bg-background/50">
        <div className="gap-2 text-xs flex items-center text-(--color-grey-vibrant)">
          <IconMailCheck className="size-4 shrink-0 text-primary-vibrant" />
          <span>{t("codesDeliveredTo")}</span>
        </div>
        <span className="px-2.5 py-1 text-xs font-medium truncate rounded-lg border border-border/60 bg-(--accent)/60 font-mono text-foreground">{email || t("noEmailLinked")}</span>
      </div>
    </div>
  )
}
