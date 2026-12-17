"use client"

import React from "react"
import { IconKey } from "@NamelessLiberty/hephaestus/icons"
import { AkaromiPasswordGenerator, AkaromiToolShell } from "@NamelessLiberty/akaromi"
import { useTranslations } from "next-intl"

export default function PasswordToolPage() {
  const t = useTranslations("akaromi.tools.password")
  return (
    <AkaromiToolShell title={t("title")} icon={IconKey}>
      <AkaromiPasswordGenerator />
    </AkaromiToolShell>
  )
}
