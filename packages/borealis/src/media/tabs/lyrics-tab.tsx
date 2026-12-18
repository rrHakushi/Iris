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
      <div className="rounded-2xl py-12 flex flex-col items-center justify-center border border-dashed border-border/60 text-center">
        <IconMicrophone className="size-8 text-grey-vibrant/40" aria-hidden="true" />
        <p className="mt-2 text-sm text-grey-vibrant">{t("noLyrics")}</p>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <MusicLyrics lyrics={lyrics} syncedLyrics={syncedLyrics} title={title} artist={artist} defaultExpanded={true} />
    </div>
  )
}
