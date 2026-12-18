"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Badge, Button, formatMediaTime } from "@NamelessLiberty/hephaestus"
import { hasPermission, IRISFlags } from "@NamelessLiberty/permissions"
import { useUser } from "@NamelessLiberty/eleuthia/context/user-context"
import { IconCheck, IconEdit, IconPlayerPlay } from "@NamelessLiberty/hephaestus/icons"
import { borealisLibraryClient, type LibraryFileDetail } from "./library-client"
import { FixMatchDialog } from "./fix-match-dialog"

export interface LibraryPlaybackSectionProps {
  mediaType: "anime" | "tv" | "movie" | "book"
  mediaId: number
  title: string
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B"
  const units = ["B", "KB", "MB", "GB", "TB"]
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  return `${(bytes / 1024 ** idx).toFixed(idx >= 3 ? 2 : 0)} ${units[idx]}`
}

export function LibraryPlaybackSection({ mediaType, mediaId, title }: LibraryPlaybackSectionProps) {
  const { user } = useUser()
  const canManage =
    hasPermission(user?.permissions ?? null, IRISFlags.ADMINISTRATOR) ||
    hasPermission(user?.permissions ?? null, IRISFlags.MANAGE_MEDIA_LIBRARIES)

  const [match, setMatch] = useState<{
    libraryId: string
    libraryName: string
    itemId: string
    files: LibraryFileDetail[]
  } | null>(null)
  const [fixOpen, setFixOpen] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await borealisLibraryClient.findPlayableForMedia(mediaType, mediaId)
      const first = res.matches[0]
      if (res.available && first && first.files.length > 0) {
        setMatch({
          libraryId: first.libraryId,
          libraryName: first.libraryName,
          itemId: first.itemId,
          files: first.files,
        })
      } else {
        setMatch(null)
      }
    } catch {
      /* ignored */
    }
  }, [mediaType, mediaId])

  useEffect(() => {
    void load()
  }, [load])

  const seasonGroups = useMemo(() => {
    if (!match || mediaType === "movie") return null
    const map = new Map<number, LibraryFileDetail[]>()
    for (const f of match.files) {
      const s = f.seasonNumber ?? 1
      const list = map.get(s) ?? []
      list.push(f)
      map.set(s, list)
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0])
  }, [match, mediaType])

  if (!match) return null

  const renderFileRow = (f: LibraryFileDetail) => {
    const dur = f.durationSec ?? f.progress?.durationSec ?? 0
    const pos = f.progress?.positionSec ?? 0
    const pct = dur > 0 ? Math.min(100, (pos / dur) * 100) : 0
    const primaryAudio = f.audioTracks?.find((a) => a.isDefault) ?? f.audioTracks?.[0]

    return (
      <Link
        key={f.id}
        href={`/borealis/watch/${f.id}`}
        className="group relative flex flex-col gap-3 overflow-hidden rounded-xl border border-border/80 bg-card/70 p-3.5 transition hover:border-primary/60 hover:bg-card sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
            {f.progress?.completed ? <IconCheck className="size-4" /> : <IconPlayerPlay className="size-4" />}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">
              {f.episodeNumber !== null && f.episodeNumber !== undefined
                ? `E${String(f.episodeNumber).padStart(2, "0")}${
                    f.episodeEndNumber ? `-E${String(f.episodeEndNumber).padStart(2, "0")}` : ""
                  }${f.episodeTitle ? ` · ${f.episodeTitle}` : ""}`
                : title}
            </div>
            <div className="truncate text-xs text-muted-foreground">
              {f.fileName} · {formatBytes(f.fileSize)}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {f.videoCodec && <Badge variant="secondary">{f.videoCodec.toUpperCase()}</Badge>}
          {f.height && <Badge variant="outline">{f.height}p</Badge>}
          {f.isHdr && <Badge variant="outline">HDR</Badge>}
          {primaryAudio && (
            <Badge variant="outline">
              {primaryAudio.codec.toUpperCase()} {primaryAudio.channels}ch
            </Badge>
          )}
          {f.subtitleTracks?.length > 0 && <Badge variant="outline">{f.subtitleTracks.length} subs</Badge>}
          {f.durationSec ? (
            <span className="ml-2 font-mono text-xs text-muted-foreground">{formatMediaTime(f.durationSec)}</span>
          ) : null}
        </div>

        {pct > 1 && !f.progress?.completed && (
          <div className="absolute inset-x-0 bottom-0 h-0.5 bg-muted">
            <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
          </div>
        )}
      </Link>
    )
  }

  return (
    <section className="mb-8 flex flex-col gap-3 rounded-2xl border border-border/70 bg-card/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Available in {match.libraryName}
          </h2>
          <Badge variant="secondary">{match.files.length} {match.files.length === 1 ? "file" : "files"}</Badge>
        </div>

        {canManage && (
          <Button variant="outline" onClick={() => setFixOpen(true)}>
            <IconEdit className="mr-1.5 size-3.5" />
            Fix Match
          </Button>
        )}
      </div>

      {seasonGroups ? (
        <div className="space-y-4">
          {seasonGroups.map(([seasonNum, seasonFiles]) => (
            <div key={seasonNum} className="space-y-2">
              <div className="text-xs font-medium text-muted-foreground">
                {seasonNum === 0 ? "Specials" : `Season ${seasonNum}`} ({seasonFiles.length})
              </div>
              <div className="grid grid-cols-1 gap-2">{seasonFiles.map(renderFileRow)}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2">{match.files.map(renderFileRow)}</div>
      )}

      {canManage && (
        <FixMatchDialog
          open={fixOpen}
          onOpenChange={setFixOpen}
          libraryId={match.libraryId}
          itemId={match.itemId}
          mediaType={mediaType === "anime" ? "ANIME" : mediaType === "tv" ? "TV" : mediaType === "book" ? "BOOK" : "MOVIE"}
          initialQuery={title}
          onMatched={() => void load()}
        />
      )}
    </section>
  )
}
