"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Badge, Button, Card, Spinner, formatMediaTime } from "@NamelessLiberty/hephaestus"
import { hasPermission, IRISFlags } from "@NamelessLiberty/permissions"
import { useUser } from "@NamelessLiberty/eleuthia/context/user-context"
import { IconCheck, IconChevronLeft, IconClock, IconEdit, IconPlayerPlay } from "@NamelessLiberty/hephaestus/icons"
import { borealisLibraryClient, type LibraryFileDetail, type LibraryItemDetailResponse } from "./library-client"
import { FixMatchDialog } from "./fix-match-dialog"
import { BorealisCard } from "../borealis-card"
import { BorealisCardGroup } from "../borealis-card-group"

export interface LibraryItemDetailViewProps {
  libraryId: string
  itemId: string
}

function formatDurationHuman(seconds?: number | null): string | null {
  if (!seconds || seconds <= 0) return null
  const totalMin = Math.round(seconds / 60)
  const hrs = Math.floor(totalMin / 60)
  const mins = totalMin % 60
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B"
  const units = ["B", "KB", "MB", "GB", "TB"]
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  return `${(bytes / 1024 ** idx).toFixed(idx >= 3 ? 2 : 0)} ${units[idx]}`
}

export function LibraryItemDetailView({ libraryId, itemId }: LibraryItemDetailViewProps) {
  const router = useRouter()
  const { user } = useUser()
  const canManage =
    hasPermission(user?.permissions ?? null, IRISFlags.ADMINISTRATOR) ||
    hasPermission(user?.permissions ?? null, IRISFlags.MANAGE_MEDIA_LIBRARIES)

  const [data, setData] = useState<LibraryItemDetailResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [fixOpen, setFixOpen] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await borealisLibraryClient.getLibraryItemDetail(libraryId, itemId)
      setData(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load item")
    } finally {
      setLoading(false)
    }
  }, [libraryId, itemId])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!data?.item) return
    const { animeId, tvId, movieId } = data.item
    const target = animeId
      ? `/borealis/anime/${animeId}`
      : tvId
        ? `/borealis/tv/${tvId}`
        : movieId
          ? `/borealis/movies/${movieId}`
          : null
    if (target) {
      router.replace(target)
    }
  }, [data, router])

  const files = data?.files ?? []

  const seasonGroups = useMemo(() => {
    if (!data || data.item.mediaType === "MOVIE") return null
    const map = new Map<number, LibraryFileDetail[]>()
    for (const f of files) {
      const s = f.seasonNumber ?? 1
      const list = map.get(s) ?? []
      list.push(f)
      map.set(s, list)
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0])
  }, [data, files])

  if (loading) {
    return (
      <div className="flex h-64 w-full items-center justify-center">
        <Spinner className="size-6" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="w-full p-6">
        <Card className="p-6 text-center text-sm text-destructive">{error || "Item not found"}</Card>
      </div>
    )
  }

  const { item, library } = data
  const resumeFile =
    files.find((f) => f.progress && !f.progress.completed && f.progress.positionSec > 5) ??
    files.find((f) => !f.progress?.completed) ??
    files[0]

  const primaryDurationSec = resumeFile?.durationSec ?? (item.runtime ? item.runtime * 60 : null)
  const resumePosSec =
    resumeFile?.progress && !resumeFile.progress.completed ? resumeFile.progress.positionSec : 0
  const remainingSec = primaryDurationSec ? Math.max(0, primaryDurationSec - resumePosSec) : null
  const endsAtStr =
    remainingSec !== null && remainingSec > 0
      ? new Date(Date.now() + remainingSec * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : null

  const borealisHref = item.animeId
    ? `/borealis/anime/${item.animeId}`
    : item.tvId
      ? `/borealis/tv/${item.tvId}`
      : item.movieId
        ? `/borealis/movies/${item.movieId}`
        : null

  const renderFileRow = (f: LibraryFileDetail) => {
    const dur = f.durationSec ?? f.progress?.durationSec ?? 0
    const pos = f.progress?.positionSec ?? 0
    const pct = dur > 0 ? Math.min(100, (pos / dur) * 100) : 0
    const primaryAudio = f.audioTracks?.find((a) => a.isDefault) ?? f.audioTracks?.[0]

    return (
      <Link
        key={f.id}
        href={`/borealis/watch/${f.id}`}
        className="group relative flex flex-col gap-3 overflow-hidden rounded-xl border border-border/80 bg-card/70 p-4 transition hover:border-primary/60 hover:bg-card sm:flex-row sm:items-center sm:justify-between"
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
                : item.title}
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
    <div className="flex w-full flex-col gap-8 pb-12">
      {/* Full-Bleed Cinematic Banner Hero */}
      <div className="relative w-full overflow-hidden border-b border-border/60 bg-card/40">
        {item.bannerImage && (
          <div className="absolute inset-0">
            <img src={item.bannerImage} alt="" className="size-full object-cover opacity-35" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/30" />
            <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/60 to-transparent" />
          </div>
        )}

        <div className="relative flex w-full flex-col gap-6 px-5 py-6 md:px-8 md:py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={`/borealis/library/${libraryId}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-background/60 px-3 py-1.5 text-sm text-muted-foreground backdrop-blur transition hover:text-foreground"
            >
              <IconChevronLeft className="size-4" />
              <span>Back to {library.name}</span>
            </Link>

            <div className="flex items-center gap-2">
              {borealisHref && (
                <Button variant="outline" onClick={() => router.push(borealisHref)}>
                  View in Borealis
                </Button>
              )}
              {canManage && (
                <Button variant="outline" onClick={() => setFixOpen(true)}>
                  <IconEdit className="mr-1.5 size-3.5" />
                  Fix Match
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
            {item.coverImage ? (
              <img
                src={item.coverImage}
                alt={item.title}
                className="h-72 w-48 shrink-0 rounded-xl border border-white/10 object-cover shadow-2xl"
              />
            ) : (
              <div className="flex h-72 w-48 shrink-0 items-center justify-center rounded-xl border border-border bg-muted text-xs text-muted-foreground">
                No Poster
              </div>
            )}

            <div className="flex flex-1 flex-col gap-3.5">
              <div>
                <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{item.title}</h1>
                {item.subtitle && <p className="mt-1 text-sm text-muted-foreground">{item.subtitle}</p>}
              </div>

              {/* Jellyfin-style Metadata Row: Year · Duration · Ends at · Rating · Status */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted-foreground">
                {item.year && <span className="font-medium text-foreground">{item.year}</span>}
                {primaryDurationSec && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <IconClock className="size-3.5" />
                      {formatDurationHuman(primaryDurationSec)}
                    </span>
                  </>
                )}
                {endsAtStr && (
                  <>
                    <span>·</span>
                    <span>Ends at {endsAtStr}</span>
                  </>
                )}
                {item.imdbRating ? (
                  <>
                    <span>·</span>
                    <Badge variant="outline">IMDb {item.imdbRating.toFixed(1)}</Badge>
                  </>
                ) : item.averageScore ? (
                  <>
                    <span>·</span>
                    <Badge variant="outline">★ {Math.round(item.averageScore)}%</Badge>
                  </>
                ) : null}
                {item.status && <Badge variant="secondary">{item.status}</Badge>}
              </div>

              {/* Genres */}
              {item.genres && item.genres.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {item.genres.map((g) => (
                    <Badge key={g} variant="outline" className="text-xs font-normal">
                      {g}
                    </Badge>
                  ))}
                </div>
              )}

              {item.description && (
                <p className="max-w-4xl text-sm leading-relaxed text-muted-foreground">
                  {item.description.replace(/<[^>]+>/g, "")}
                </p>
              )}

              {resumeFile && (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button onClick={() => router.push(`/borealis/watch/${resumeFile.id}`)}>
                    <IconPlayerPlay className="mr-2 size-4" />
                    {resumeFile.progress && !resumeFile.progress.completed && resumeFile.progress.positionSec > 5
                      ? `Resume${resumeFile.episodeNumber ? ` E${resumeFile.episodeNumber}` : ""} (${formatMediaTime(resumeFile.progress.positionSec)})`
                      : `Play${resumeFile.episodeNumber ? ` E${resumeFile.episodeNumber}` : ""}`}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Media Files / Season-Grouped Episodes */}
      <section className="flex w-full flex-col gap-5 px-5 md:px-8">
        {seasonGroups ? (
          seasonGroups.map(([seasonNum, seasonFiles]) => (
            <div key={seasonNum} className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                {seasonNum === 0 ? "Specials" : `Season ${seasonNum}`} ({seasonFiles.length})
              </h2>
              <div className="grid grid-cols-1 gap-2.5">{seasonFiles.map(renderFileRow)}</div>
            </div>
          ))
        ) : (
          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Media File</h2>
            <div className="grid grid-cols-1 gap-2.5">{files.map(renderFileRow)}</div>
          </div>
        )}
      </section>

      {/* Characters (exact same BorealisCardGroup + BorealisCard as media pages) */}
      {item.characters && item.characters.length > 0 && (
        <div className="px-5 md:px-8">
          <BorealisCardGroup title="Characters" rowCount={1} dragFree expandable variant="none">
            {item.characters.map((ch) => (
              <BorealisCard
                key={ch.characterId}
                type="character"
                showSubtitle={false}
                data={{
                  id: ch.characterData?.id ?? ch.characterId,
                  characterId: ch.characterId,
                  namePrimary: ch.characterData?.namePrimary,
                  image: ch.characterData?.image,
                  role: ch.role,
                  actor: ch.actorData ?? undefined,
                }}
              />
            ))}
          </BorealisCardGroup>
        </div>
      )}

      {canManage && (
        <FixMatchDialog
          open={fixOpen}
          onOpenChange={setFixOpen}
          libraryId={libraryId}
          itemId={itemId}
          mediaType={item.mediaType}
          initialQuery={item.title}
          onMatched={() => void load()}
        />
      )}
    </div>
  )
}
