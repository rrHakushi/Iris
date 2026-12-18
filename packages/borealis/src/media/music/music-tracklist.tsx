"use client"

import React, { useState, useRef, useMemo } from "react"
import Link from "next/link"
import { IconDisc, IconMusic, IconPlayerPlay, IconPlayerPause } from "@NamelessLiberty/hephaestus/icons"
import { Button } from "@NamelessLiberty/hephaestus"
import { Badge } from "@NamelessLiberty/hephaestus"
import { cn } from "@NamelessLiberty/hephaestus"
import type { MusicTrackItem } from "../media-types"
import { useTranslations } from "next-intl"

interface MusicTracklistProps {
  tracks: MusicTrackItem[]
  albumTitle?: string
  albumArtistPersonId?: number | null
  className?: string
  limit?: number
  onViewAll?: () => void
  disableTrackLinks?: boolean
}

function formatDuration(seconds?: number | null): string {
  if (!seconds || seconds <= 0) return "--:--"
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, "0")}`
}

export function MusicTracklist({ tracks, albumTitle, albumArtistPersonId, className, limit, onViewAll, disableTrackLinks = false }: MusicTracklistProps) {
  const t = useTranslations("borealis.mediaDetail")
  const [playingTrackId, setPlayingTrackId] = useState<number | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // Stop playback when component unmounts
  React.useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
    }
  }, [])

  const handleTogglePlay = (e: React.MouseEvent, track: MusicTrackItem) => {
    e.stopPropagation()
    e.preventDefault()

    if (!track.audioPreviewUrl) return

    if (playingTrackId === track.id) {
      // Pause
      if (audioRef.current) {
        audioRef.current.pause()
      }
      setPlayingTrackId(null)
    } else {
      // Play new track
      if (audioRef.current) {
        audioRef.current.pause()
      }
      const audio = new Audio(track.audioPreviewUrl)
      audioRef.current = audio
      audio.play().catch(() => {
        setPlayingTrackId(null)
      })
      audio.onended = () => {
        setPlayingTrackId(null)
      }
      setPlayingTrackId(track.id)
    }
  }

  // Group by discNumber
  const discs = useMemo(() => {
    const map = new Map<number, MusicTrackItem[]>()
    for (const track of tracks) {
      const disc = track.discNumber || 1
      const list = map.get(disc) ?? []
      list.push(track)
      map.set(disc, list)
    }

    // Sort discs ascending
    return Array.from(map.entries()).sort(([a], [b]) => a - b)
  }, [tracks])

  const displayedDiscs = useMemo(() => {
    if (!limit) return discs

    let remaining = limit
    const result: Array<[number, MusicTrackItem[]]> = []

    for (const [discNum, discTracks] of discs) {
      if (remaining <= 0) break
      const slice = discTracks.slice(0, remaining)
      result.push([discNum, slice])
      remaining -= slice.length
    }

    return result
  }, [discs, limit])

  const totalTracksCount = tracks.length
  const hasMoreTracks = limit ? totalTracksCount > limit : false

  if (tracks.length === 0) {
    return (
      <div className="rounded-2xl py-10 flex flex-col items-center justify-center border border-dashed border-border/60 text-center">
        <IconDisc className="size-8 text-grey-vibrant/40" aria-hidden="true" />
        <p className="mt-2 text-sm text-grey-vibrant">{t("noTracksAvailable")}</p>
      </div>
    )
  }

  return (
    <div className={cn("gap-6 flex flex-col", className)}>
      {displayedDiscs.map(([discNumber, discTracks]) => (
        <div key={discNumber} className="gap-2.5 flex flex-col">
          {discs.length > 1 && (
            <div className="gap-2 px-1 text-xs font-semibold flex items-center text-grey-vibrant">
              <IconDisc className="size-3.5 text-primary-vibrant" aria-hidden="true" />
              <span>Disc {discNumber}</span>
              <span className="text-grey-vibrant/60">• {discTracks.length} tracks</span>
            </div>
          )}

          <div className="rounded-2xl shadow-xs divide-y divide-border/20 overflow-hidden border border-border/40 bg-surface/60">
            {discTracks.map((track, idx) => {
              const trackNum = track.trackNumber ?? idx + 1
              const isPlaying = playingTrackId === track.id
              const hasPreview = Boolean(track.audioPreviewUrl)

              return (
                <div key={track.id} className="group gap-3 px-3.5 py-2.5 sm:px-4 relative flex items-center justify-between transition-colors hover:bg-accent/40">
                  {/* Left Column: Track Number / Play Button & Title */}
                  <div className="min-w-0 gap-3 flex flex-1 items-center">
                    {/* Track Number / Audio Preview Toggle */}
                    <div className="size-7 flex shrink-0 items-center justify-center">
                      {hasPreview ? (
                        <button
                          type="button"
                          onClick={(e) => handleTogglePlay(e, track)}
                          className={cn(
                            "size-7 flex items-center justify-center rounded-full transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                            isPlaying ? "text-primary-vibrant-foreground shadow-xs scale-105 bg-primary-vibrant" : "text-grey-vibrant group-hover:scale-105 hover:bg-primary-vibrant/10 hover:text-primary-vibrant"
                          )}
                          title={isPlaying ? "Pause Preview" : "Play 30s Preview"}
                          aria-label={isPlaying ? `Pause preview of ${track.titlePrimary}` : `Play preview of ${track.titlePrimary}`}
                        >
                          {isPlaying ? (
                            <IconPlayerPause className="size-3.5 fill-current" aria-hidden="true" />
                          ) : (
                            <>
                              <span className="text-xs font-mono text-grey-vibrant group-hover:hidden">{trackNum}</span>
                              <IconPlayerPlay className="size-3.5 ps-0.5 hidden fill-current group-hover:block" aria-hidden="true" />
                            </>
                          )}
                        </button>
                      ) : (
                        <span className="text-xs font-mono text-grey-vibrant/80">{trackNum}</span>
                      )}
                    </div>

                    {/* Track Title and Artist */}
                    <div className="min-w-0 flex flex-1 flex-col">
                      {disableTrackLinks ? (
                        <span className="text-sm font-medium truncate text-foreground" title={track.titlePrimary}>
                          {track.titlePrimary}
                        </span>
                      ) : (
                        <Link
                          href={`/borealis/music/tracks/${track.id}`}
                          className="text-sm font-medium truncate text-foreground transition-colors hover:text-primary-vibrant focus-visible:underline focus-visible:outline-hidden"
                          title={track.titlePrimary}
                        >
                          {track.titlePrimary}
                        </Link>
                      )}
                      {track.artistName &&
                        (track.artistPersonId || albumArtistPersonId ? (
                          <Link href={`/borealis/people/${track.artistPersonId || albumArtistPersonId}`} className="text-xs truncate text-grey-vibrant transition-colors hover:text-primary-vibrant hover:underline">
                            {track.artistName}
                          </Link>
                        ) : (
                          <span className="text-xs truncate text-grey-vibrant">{track.artistName}</span>
                        ))}
                    </div>
                  </div>

                  {/* Right Column: Duration and Link Arrow */}
                  <div className="gap-3 flex shrink-0 items-center">
                    {hasPreview && (
                      <Badge variant="secondary" className="h-4 px-1.5 py-0 sm:inline-flex hidden font-mono text-[10px]">
                        Preview
                      </Badge>
                    )}
                    <span className="text-xs font-mono text-grey-vibrant tabular-nums">{formatDuration(track.duration)}</span>
                    {!disableTrackLinks && (
                      <Link
                        href={`/borealis/music/tracks/${track.id}`}
                        className="p-1 rounded-lg text-grey-vibrant/60 transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
                        aria-label={`View track details for ${track.titlePrimary}`}
                      >
                        <IconMusic className="size-4" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}

      {hasMoreTracks && onViewAll && (
        <div className="pt-1 flex justify-center">
          <Button variant="outline" size="s" onClick={onViewAll} className="gap-1.5 rounded-2xl text-xs font-medium">
            <span>View all {totalTracksCount} tracks</span>
          </Button>
        </div>
      )}
    </div>
  )
}
