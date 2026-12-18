"use client"

import React, { useTransition } from "react"
import { useLocale, useTranslations } from "next-intl"
import { useRouter } from "next/navigation"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, cn } from "@NamelessLiberty/hephaestus"
import { locales, localeNames, type Locale } from "@/i18n/routing"

export interface LanguageSelectorProps {
  variant?: "floating" | "inline"
  className?: string
}

export function LanguageSelector({ variant = "floating", className }: LanguageSelectorProps) {
  const t = useTranslations("auth.languageSelector")
  const currentLocale = useLocale() as Locale
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const handleSelectLocale = (nextLocale: Locale) => {
    if (!nextLocale || nextLocale === currentLocale) return

    document.cookie = `NEXT_LOCALE=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`

    startTransition(() => {
      router.refresh()
    })
  }

  const currentMeta = localeNames[currentLocale] ?? localeNames.en

  return (
    <div className={cn("z-50", variant === "floating" && "fixed end-5 top-5 md:end-8 md:top-8", className)}>
      <Select
        value={currentLocale}
        onValueChange={(value) => handleSelectLocale(value as Locale)}
        disabled={isPending}
      >
        <SelectTrigger aria-label={t("selectLanguage")} className="w-auto">
          <SelectValue>
            <span className="flex items-center gap-1.5">
              <span className="text-sm">{currentMeta.flag}</span>
              <span className="hidden font-mono text-[11px] text-(--color-grey-vibrant) uppercase sm:inline">{currentLocale}</span>
              <span>{currentMeta.nativeName}</span>
            </span>
          </SelectValue>
        </SelectTrigger>

        <SelectContent className="w-44">
          {locales.map((locale) => {
            const meta = localeNames[locale]
            return (
              <SelectItem key={locale} value={locale} textValue={meta.nativeName}>
                <span className="flex items-center gap-2">
                  <span className="text-sm">{meta.flag}</span>
                  <span>{meta.nativeName}</span>
                </span>
              </SelectItem>
            )
          })}
        </SelectContent>
      </Select>
    </div>
  )
}
