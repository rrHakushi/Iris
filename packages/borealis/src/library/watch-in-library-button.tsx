"use client"

import React, { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, formatMediaTime } from "@NamelessLiberty/hephaestus"
import { IconPlayerPlay } from "@NamelessLiberty/hephaestus/icons"
import { borealisLibraryClient, type LibraryFileDetail } from "./library-client"

export interface WatchInLibraryButtonProps {
  mediaType: "anime" | "tv" | "movie" | "book"
  mediaId: number
  className?: string
}

function formatDurationHuman(seconds?: number | null): string | null {
  if (!seconds || seconds <= 0) return null
  const totalMin = Math.round(seconds / 60)
  const hrs = Math.floor(totalMin / 60)
  const mins = totalMin % 60
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`
}

export function WatchInLibraryButton({ mediaType, mediaId, className }: WatchInLibraryButtonProps) {
  const router = useRouter()
  const [resumeFile, setResumeFile] = useState<LibraryFileDetail | null>(null)

  useEffect(() => {
    let cancelled = false
    void borealisLibraryClient
      .findPlayableForMedia(mediaType, mediaId)
      .then((res) => {
        const firstMatch = res.matches[0]
        if (!cancelled && res.available && firstMatch && firstMatch.files.length > 0) {
          const target =
            firstMatch.files.find((f) => f.progress && !f.progress.completed && f.progress.positionSec > 5) ??
            firstMatch.files.find((f) => !f.progress?.completed) ??
            firstMatch.files[0] ??
            null
          setResumeFile(target)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [mediaType, mediaId])

  if (!resumeFile) return null

  const pos = resumeFile.progress && !resumeFile.progress.completed ? resumeFile.progress.positionSec : 0
  const dur = resumeFile.durationSec ?? null
  const remaining = dur ? Math.max(0, dur - pos) : null
  const endsAt =
    remaining !== null && remaining > 0
      ? new Date(Date.now() + remaining * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : null

  const durStr = formatDurationHuman(dur)
  const tooltipText = [durStr, endsAt ? `Ends at ${endsAt}` : null].filter(Boolean).join(" · ")

  const btn = (
    <Button onClick={() => router.push(`/borealis/watch/${resumeFile.id}`)} className={className}>
      <IconPlayerPlay className="mr-1.5 size-4" />
      {mediaType === "book"
        ? pos > 0
          ? `Resume (${Math.round(pos)}%)`
          : "Read"
        : pos > 5
          ? `Resume${resumeFile.episodeNumber ? ` E${resumeFile.episodeNumber}` : ""} (${formatMediaTime(pos)})`
          : `Play${resumeFile.episodeNumber ? ` E${resumeFile.episodeNumber}` : ""}`}
    </Button>
  )

  if (!tooltipText) return btn

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>{btn}</TooltipTrigger>
        <TooltipContent>{tooltipText}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
