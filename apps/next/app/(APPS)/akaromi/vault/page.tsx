"use client"

import React, { Suspense } from "react"
import Image from "next/image"
import { AkaromiVaultView } from "@NamelessLiberty/akaromi"
import { useTranslations } from "next-intl"

export default function VaultPage() {
  const t = useTranslations("akaromi.pages.vault")
  return (
    <Suspense
      fallback={
        <div className="p-8 flex flex-1 items-center justify-center">
          <div className="gap-2 text-xs flex items-center text-grey-vibrant">
            <Image src="/icons/akaromi.png" alt={t("akaromiAlt")} width={16} height={16} className="animate-pulse object-contain" />
            <span>{t("loading")}</span>
          </div>
        </div>
      }
    >
      <AkaromiVaultView filter="all" />
    </Suspense>
  )
}
