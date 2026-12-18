"use client"

import React, { memo, useState } from "react"
import { useTranslations } from "next-intl"
import { IconSparkles, IconCopy, IconCheck } from "@NamelessLiberty/hephaestus/icons"
import { toast } from "@NamelessLiberty/hephaestus"
import { Button, Card, cn } from "@NamelessLiberty/hephaestus"

export interface KiroshiAnswersCardProps {
  answers: string[]
  className?: string
}

export const KiroshiAnswersCard = memo(function KiroshiAnswersCard({ answers, className }: KiroshiAnswersCardProps): React.JSX.Element | null {
  const t = useTranslations("kiroshi.answersCard")
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)

  if (!answers || answers.length === 0) return null

  const handleCopy = (ans: string, index: number) => {
    navigator.clipboard.writeText(ans)
    setCopiedIndex(index)
    toast.success(t("copiedToast"))
    setTimeout(() => {
      setCopiedIndex(null)
    }, 2000)
  }

  return (
    <div className={cn("w-full min-w-0 space-y-3", className)}>
      {answers.map((ans, idx) => (
        <Card
          key={idx}
          className="relative w-full min-w-0 gap-2 border-(--color-primary-vibrant)/25 bg-(--color-primary-vibrant)/5 p-4 text-start transition-all duration-200 hover:border-(--color-primary-vibrant)/40 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-(--color-primary-vibrant) uppercase">
              <IconSparkles className="size-4 shrink-0" />
              <span>{t("quickAnswer")}</span>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              iconOnly
              onClick={() => handleCopy(ans, idx)}
              title={t("copyAnswer")}
              aria-label={t("copyAnswer")}
              className="text-(--color-grey-vibrant) hover:text-(--color-primary-vibrant)"
            >
              {copiedIndex === idx ? <IconCheck className="size-3.5 text-(--color-positive-vibrant)" /> : <IconCopy className="size-3.5" />}
            </Button>
          </div>
          <p className="text-sm leading-relaxed break-words text-(--foreground) sm:text-base">{ans}</p>
        </Card>
      ))}
    </div>
  )
})
