"use client"

import { IconSparkles } from "@NamelessLiberty/hephaestus/icons"
import { useTranslations } from "next-intl"

interface EmptyTabProps {
  type?: "recommendations"
}

export function EmptyTab({ type = "recommendations" }: EmptyTabProps) {
  const t = useTranslations("borealis.mediaTabs")
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 p-12 text-center">
      <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-accent text-grey-vibrant/60">
        <IconSparkles className="size-6" aria-hidden="true" />
      </div>

      <h3 className="text-sm font-semibold text-foreground">{t("noRecommendationsTitle")}</h3>

      <p className="mt-1 max-w-sm text-xs text-grey-vibrant">{t("noRecommendationsDesc")}</p>
    </div>
  )
}
