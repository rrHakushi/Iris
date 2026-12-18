"use client"

import React, { useState, useMemo } from "react"
import { IconDisc, IconSearch, IconClock } from "@NamelessLiberty/hephaestus/icons"
import { Input } from "@NamelessLiberty/hephaestus"
import type { MusicTrackItem } from "../media-types"
import { MusicTracklist } from "../music/music-tracklist"
import { useTranslations } from "next-intl"

interface TracksTabProps {
  tracks: MusicTrackItem[]
  albumTitle?: string
  albumArtistPersonId?: number | null
  disableTrackLinks?: boolean
}

function formatTotalDuration(tracks: MusicTrackItem[]): string {
  const totalSeconds = tracks.reduce((acc, t) => acc + (t.duration || 0), 0)
  if (totalSeconds <= 0) return ""

  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours > 0) {
    return `${hours} hr ${minutes} min`
  }
  return `${minutes} min ${seconds} sec`
}

export function TracksTab({ tracks, albumTitle, albumArtistPersonId, disableTrackLinks = false }: TracksTabProps) {
  const tUi = useTranslations("borealis.mediaTabs")
  const [searchQuery, setSearchQuery] = useState("")

  const filteredTracks = useMemo(() => {
    if (!searchQuery.trim()) return tracks
    const q = searchQuery.toLowerCase().trim()
    return tracks.filter((t) => t.titlePrimary.toLowerCase().includes(q) || (t.artistName && t.artistName.toLowerCase().includes(q)))
  }, [tracks, searchQuery])

  const totalDurationStr = useMemo(() => formatTotalDuration(tracks), [tracks])

  return (
    <div className="gap-6 flex flex-col">
      {/* Header bar with count, total duration, and search */}
      <div className="gap-3 sm:flex-row sm:items-center sm:justify-between flex flex-col">
        <div className="gap-2.5 flex items-center">
          <div className="size-9 rounded-xl flex items-center justify-center bg-primary-vibrant/10 text-primary-vibrant">
            <IconDisc className="size-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col">
            <h2 className="text-base font-semibold text-foreground">{tUi("albumTracklist")}</h2>
            <div className="gap-2 text-xs flex items-center text-grey-vibrant">
              <span>{tracks.length} tracks</span>
              {totalDurationStr && (
                <>
                  <span>•</span>
                  <span>{totalDurationStr}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {tracks.length > 5 && (
          <div className="sm:w-64 relative w-full">
            <IconSearch className="start-3 size-3.5 absolute top-1/2 -translate-y-1/2 text-grey-vibrant" aria-hidden="true" />
            <Input type="text" placeholder={tUi("searchTracksPlaceholder")} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="h-8 rounded-2xl ps-8 text-xs" />
          </div>
        )}
      </div>

      {/* Tracklist content */}
      <MusicTracklist tracks={filteredTracks} albumTitle={albumTitle} albumArtistPersonId={albumArtistPersonId} disableTrackLinks={disableTrackLinks} />
    </div>
  )
}
