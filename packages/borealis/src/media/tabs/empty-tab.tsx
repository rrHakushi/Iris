"use client"

import { IconSparkles } from "@NamelessLiberty/hephaestus/icons"
import { useTranslations } from "next-intl"

interface EmptyTabProps {
  type?: "recommendations"
}

export function EmptyTab({ type = "recommendations" }: EmptyTabProps) {
  const t = useTranslations("borealis.mediaTabs")
  return (
    <div className="rounded-2xl p-12 flex flex-col items-center justify-center border border-dashed border-border/60 text-center">
      <div className="mb-3 size-12 rounded-2xl flex items-center justify-center bg-accent text-grey-vibrant/60">
        <IconSparkles className="size-6" aria-hidden="true" />
      </div>

      <h3 className="text-sm font-semibold text-foreground">{t("noRecommendationsTitle")}</h3>

      <p className="mt-1 max-w-sm text-xs text-grey-vibrant">{t("noRecommendationsDesc")}</p>
    </div>
  )
}
