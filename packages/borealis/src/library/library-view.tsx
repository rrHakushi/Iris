"use client"

import React, { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Badge, Button, Card, Input, Spinner, formatMediaTime } from "@NamelessLiberty/hephaestus"
import { IconPlayerPlay, IconRefresh, IconSearch } from "@NamelessLiberty/hephaestus/icons"
import { BorealisCard } from "../borealis-card"
import { BorealisCardGroup } from "../borealis-card-group"
import {
  borealisLibraryClient,
  type AccessibleLibrary,
  type ContinueWatchingItem,
  type LibraryGridItem,
} from "./library-client"

export interface LibraryViewProps {
  libraryId: string
}

export function LibraryView({ libraryId }: LibraryViewProps) {
  const [library, setLibrary] = useState<AccessibleLibrary | null>(null)
  const [items, setItems] = useState<LibraryGridItem[]>([])
  const [continueItems, setContinueItems] = useState<ContinueWatchingItem[]>([])
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<"title" | "recent" | "year">("title")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [res, cw] = await Promise.all([
        borealisLibraryClient.getLibraryItems(libraryId, { q: query || undefined, sort }),
        borealisLibraryClient.getContinueWatching().catch(() => []),
      ])
      setLibrary(res.library)
      setItems(res.items)
      setContinueItems(cw.filter((c) => c.libraryId === libraryId))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load library")
    } finally {
      setLoading(false)
    }
  }, [libraryId, query, sort])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <div className="flex w-full flex-col gap-8 px-5 py-6 md:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/60 pb-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{library?.name ?? "Media Library"}</h1>
          {library && <Badge variant="secondary">{library.type}</Badge>}
          <span className="text-xs text-muted-foreground">{items.length} items</span>
          {library?.scanStatus === "SCANNING" && (
            <Badge variant="outline" className="gap-1.5">
              <Spinner className="size-3" /> Scanning...
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56 sm:w-72">
            <IconSearch className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search library..."
              className="pl-8"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-border bg-card/50 p-0.5">
            {(["title", "recent", "year"] as const).map((s) => (
              <Button
                key={s}
                variant={sort === s ? "secondary" : "ghost"}
                onClick={() => setSort(s)}
                className="h-7 px-2.5 text-xs capitalize"
              >
                {s}
              </Button>
            ))}
          </div>

          <Button variant="outline" onClick={() => void load()} title="Refresh">
            <IconRefresh className="size-4" />
          </Button>
        </div>
      </div>

      {/* Continue Watching Rail */}
      {continueItems.length > 0 && !query && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Continue Watching</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {continueItems.map((cw) => {
              const pct = cw.durationSec > 0 ? Math.min(100, (cw.positionSec / cw.durationSec) * 100) : 0
              const remaining = cw.durationSec > cw.positionSec ? cw.durationSec - cw.positionSec : 0
              return (
                <Link
                  key={cw.fileId}
                  href={`/borealis/watch/${cw.fileId}`}
                  className="group relative flex flex-col overflow-hidden rounded-xl border border-border/80 bg-card transition hover:border-primary/60 hover:shadow-lg"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-muted">
                    {cw.bannerImage || cw.coverImage ? (
                      <img
                        src={cw.bannerImage || cw.coverImage || ""}
                        alt={cw.title}
                        className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : null}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                      <div className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl">
                        <IconPlayerPlay className="size-5" />
                      </div>
                    </div>
                    {remaining > 0 && (
                      <span className="absolute bottom-2 right-2 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] text-white">
                        -{formatMediaTime(remaining)}
                      </span>
                    )}
                  </div>
                  <div className="h-1 w-full bg-muted">
                    <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between gap-2 p-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">{cw.title}</div>
                      {cw.episodeNumber !== null && cw.episodeNumber !== undefined && (
                        <div className="truncate text-xs text-muted-foreground">
                          S{String(cw.seasonNumber ?? 1).padStart(2, "0")}E{String(cw.episodeNumber).padStart(2, "0")}
                          {cw.episodeTitle ? ` · ${cw.episodeTitle}` : ""}
                        </div>
                      )}
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* Main Poster Grid */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner className="size-6" />
        </div>
      ) : error ? (
        <Card className="p-6 text-center text-sm text-destructive">{error}</Card>
      ) : items.length === 0 ? (
        <Card className="p-12 text-center text-sm text-muted-foreground">
          No media items found in this library yet. Configure folders and run a scan in Settings → Borealis → Library.
        </Card>
      ) : (
        <BorealisCardGroup title="All Titles" grid minColumnWidth="11rem" gap="m">
          {items.map((item) => {
            const cardType = item.mediaType === "ANIME" ? "anime" : item.mediaType === "TV" ? "tv" : "movie"
            const borealisHref = item.borealisId
              ? item.mediaType === "ANIME"
                ? `/borealis/anime/${item.borealisId}`
                : item.mediaType === "TV"
                  ? `/borealis/tv/${item.borealisId}`
                  : `/borealis/movies/${item.borealisId}`
              : `/borealis/library/${libraryId}/${item.id}`

            return (
              <BorealisCard
                key={item.id}
                type={cardType}
                href={borealisHref}
                data={{
                  id: item.borealisId ?? item.id,
                  titlePrimary: item.title,
                  titleSecondary: item.titleSecondary ?? undefined,
                  titleNative: item.titleNative ?? undefined,
                  coverImage: item.coverImage ?? undefined,
                  bannerImage: item.bannerImage ?? undefined,
                  description: item.description ?? undefined,
                  status: item.status ?? undefined,
                  format: item.format ?? undefined,
                  averageScore: item.averageScore ?? undefined,
                  episodeCount: item.episodeCount ?? undefined,
                  runtime: item.runtime ?? undefined,
                  genres: item.genres ?? [],
                  releaseDateYear: item.year ?? undefined,
                  seasonYear: item.year ?? undefined,
                  firstAiredYear: item.year ?? undefined,
                }}
              />
            )
          })}
        </BorealisCardGroup>
      )}
    </div>
  )
}
