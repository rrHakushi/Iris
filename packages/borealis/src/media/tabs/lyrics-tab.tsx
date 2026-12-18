"use client"

import React from "react"
import { IconMicrophone } from "@NamelessLiberty/hephaestus/icons"
import { MusicLyrics } from "../music/music-lyrics"
import { useTranslations } from "next-intl"

interface LyricsTabProps {
  lyrics?: string | null
  syncedLyrics?: string | null
  title?: string
  artist?: string | null
}

export function LyricsTab({ lyrics, syncedLyrics, title, artist }: LyricsTabProps) {
  const t = useTranslations("borealis.mediaTabs")
  if (!lyrics && !syncedLyrics) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 py-12 text-center">
        <IconMicrophone className="size-8 text-grey-vibrant/40" aria-hidden="true" />
        <p className="mt-2 text-sm text-grey-vibrant">{t("noLyrics")}</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <MusicLyrics lyrics={lyrics} syncedLyrics={syncedLyrics} title={title} artist={artist} defaultExpanded={true} />
    </div>
  )
}
