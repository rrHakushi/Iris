"use client"

import React, { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { IconAlertTriangle, IconLock, IconWorld } from "@NamelessLiberty/hephaestus/icons"
import { toast } from "@NamelessLiberty/hephaestus"
import { cn } from "@NamelessLiberty/hephaestus"
import { Badge } from "@NamelessLiberty/hephaestus"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { useUser } from "@NamelessLiberty/eleuthia/context/user-context"
import { elysia } from "@/lib/elysia"
import { saveListEntry } from "@NamelessLiberty/borealis/lib/save-list-entry"
import { getMediaPreferences } from "@NamelessLiberty/shared"
import { formatMediaTitle } from "@NamelessLiberty/borealis/lib/browse-search"
import { BorealisCard } from "../borealis-card"
import type { BorealisCardSavePayload } from "../types"
import type { ListStatus } from "../media-list-status-text"
import type { MediaTabItem, MediaTabKey, NormalizedMediaData } from "./media-types"
import { MediaTabNav } from "./media-tab-nav"
import { toCanonicalCategory } from "./list/types"
import { GlassCard } from "../glass-card"
import { WatchInLibraryButton } from "../library/watch-in-library-button"
import { useTranslations } from "next-intl"

interface MediaHeroProps {
  media: NormalizedMediaData
  isQueuedFetch?: boolean
  tabs?: MediaTabItem[]
  activeTab?: MediaTabKey
  onSelectTab?: (tab: MediaTabKey) => void
}

export function MediaHero({ media, isQueuedFetch, tabs, activeTab, onSelectTab }: MediaHeroProps) {
  const t = useTranslations("borealis.mediaDetail")
  const [posterError, setPosterError] = useState(false)
  const [bannerError, setBannerError] = useState(false)
  const [listEntry, setListEntry] = useState<any | null>(null)
  const fetchedKeyRef = useRef<string | null>(null)
  const isFetchingRef = useRef(false)

  const { data: session, status: authStatus } = useSession()
  const { user } = useUser()
  const username = user?.username || (session?.user as { username?: string })?.username
  const isAuthenticated = authStatus === "authenticated" && Boolean(username)
  const titlePref = getMediaPreferences(user?.customization).title || "primary"

  const canonicalCategory = toCanonicalCategory(media.category)

  const fetchListEntry = useCallback(async () => {
    if (!isAuthenticated || !username || !media.id) return
    const key = `${username}:${canonicalCategory}:${media.id}`
    if (fetchedKeyRef.current === key || isFetchingRef.current) return

    isFetchingRef.current = true
    try {
      const numericId = Number(media.id)
      let res: { data?: any; error?: any }

      switch (canonicalCategory) {
        case "anime":
          res = await elysia.borealis.lists.anime({ animeId: numericId }).get()
          break
        case "manga":
          res = await elysia.borealis.lists.manga({ mangaId: numericId }).get()
          break
        case "movie":
          res = await elysia.borealis.lists.movies({ movieId: numericId }).get()
          break
        case "tv":
          res = await elysia.borealis.lists.tv({ tvId: numericId }).get()
          break
        case "game":
          res = await elysia.borealis.lists.games({ gameId: numericId }).get()
          break
        case "book":
          res = await elysia.borealis.lists.books({ bookId: numericId }).get()
          break
        case "music":
          res = await elysia.borealis.lists.music({ musicId: numericId }).get()
          break
        case "other":
          res = await elysia.borealis.lists.other({ otherId: numericId }).get()
          break
      }

      fetchedKeyRef.current = key
      if (!res.error && res.data?.inList && res.data.entry) {
        setListEntry(res.data.entry)
      }
    } catch {
      // Silently ignore hover fetch errors
    } finally {
      isFetchingRef.current = false
    }
  }, [isAuthenticated, username, canonicalCategory, media.id])

  useEffect(() => {
    fetchListEntry()
  }, [fetchListEntry])

  const handleSaveEntry = useCallback(
    async (payload: BorealisCardSavePayload) => {
      if (!isAuthenticated) return
      try {
        const nextPayload: BorealisCardSavePayload = {
          ...payload,
          notes: payload.notes || null,
        }
        const saved = await saveListEntry(media.category, media.id, nextPayload)
        setListEntry((prev: any) => ({
          ...(prev ?? {}),
          ...(saved ?? {}),
          status: payload.status,
          score: payload.score,
          progress: payload.progress,
          chaptersProgress: payload.chaptersProgress ?? payload.progress,
          volumesProgress: payload.volumesProgress,
          notes: nextPayload.notes,
          private: payload.isPrivate,
          priority: payload.priority,
          startedAt: payload.startedAt,
          completedAt: payload.completedAt,
        }))
        toast.success("List entry updated")
      } catch (err: any) {
        toast.error(err?.message || "Failed to update list entry")
      }
    },
    [isAuthenticated, media.category, media.id]
  )

  const handleStatusChange = useCallback(
    async (newStatus: ListStatus) => {
      const currentProgress = listEntry?.progress ?? listEntry?.chaptersProgress ?? listEntry?.progressChapters ?? 0
      const currentVolumes = listEntry?.volumesProgress ?? listEntry?.progressVolumes ?? 0

      let nextProgress = currentProgress
      let nextChapters = currentProgress
      let nextVolumes = currentVolumes

      if (newStatus === "COMPLETED") {
        if (typeof media.episodeCount === "number" && media.episodeCount > 0) {
          nextProgress = media.episodeCount
        }
        const chapterMax = typeof media.chapterCount === "number" && media.chapterCount > 0 ? media.chapterCount : typeof media.pageCount === "number" && media.pageCount > 0 ? media.pageCount : undefined
        if (chapterMax !== undefined) {
          nextChapters = chapterMax
          if (canonicalCategory === "manga" || canonicalCategory === "book") {
            nextProgress = chapterMax
          }
        }
        if (typeof media.volumeCount === "number" && media.volumeCount > 0) {
          nextVolumes = media.volumeCount
        }
      }

      await handleSaveEntry({
        status: newStatus,
        score: listEntry?.score ?? null,
        progress: nextProgress,
        chaptersProgress: nextChapters,
        volumesProgress: nextVolumes,
        notes: listEntry?.notes ?? null,
        isPrivate: listEntry?.private ?? false,
        priority: listEntry?.priority,
      })
    },
    [handleSaveEntry, listEntry, canonicalCategory, media.episodeCount, media.chapterCount, media.pageCount, media.volumeCount]
  )

  const handleScoreChange = useCallback(
    async (newScore: number | null) => {
      const currentProgress = listEntry?.progress ?? listEntry?.chaptersProgress ?? listEntry?.progressChapters ?? 0
      await handleSaveEntry({
        status: listEntry?.status ?? "IN_PROGRESS",
        score: newScore,
        progress: currentProgress,
        notes: listEntry?.notes ?? null,
        isPrivate: listEntry?.private ?? false,
        priority: listEntry?.priority,
      })
    },
    [handleSaveEntry, listEntry]
  )

  const handleIncrement = useCallback(
    async (count: number) => {
      const currentProgress = listEntry?.progress ?? listEntry?.chaptersProgress ?? listEntry?.progressChapters ?? 0
      await handleSaveEntry({
        status: listEntry?.status ?? "IN_PROGRESS",
        score: listEntry?.score ?? null,
        progress: Math.max(0, Number(currentProgress) + count),
        notes: listEntry?.notes ?? null,
        isPrivate: listEntry?.private ?? false,
        priority: listEntry?.priority,
      })
    },
    [handleSaveEntry, listEntry]
  )

  const mainTitle = formatMediaTitle(media, titlePref)

  const artistDisplay = typeof media.artist === "object" && media.artist !== null ? (media.artist as any).namePrimary : typeof media.artist === "string" ? media.artist : null

  const albumDisplay = typeof media.album === "object" && media.album !== null ? (media.album as any).titlePrimary : typeof media.album === "string" ? media.album : null

  return (
    <div className="relative w-full">
      {/* Backdrop Banner */}
      <div className="h-40 sm:h-52 md:h-60 relative w-full overflow-hidden bg-accent">
        {media.bannerImage && !bannerError ? (
          <img src={media.bannerImage} alt="" aria-hidden="true" onError={() => setBannerError(true)} className="h-full w-full object-cover object-center" />
        ) : media.coverImage && !posterError ? (
          <img src={media.coverImage} alt="" aria-hidden="true" className="blur-xl h-full w-full scale-125 object-cover object-center brightness-50" />
        ) : (
          <div className="from-muted/80 via-muted/40 h-full w-full bg-gradient-to-b to-background" />
        )}

        {/* Queued Fetch Warning - frosted pill in top end of banner */}
        {isQueuedFetch && (
          <div className="end-3 top-3 gap-1.5 px-3 py-1 font-bold text-amber-300 backdrop-blur-md sm:end-6 sm:top-4 absolute z-10 flex items-center rounded-full border border-frost bg-frost font-mono text-[11px] shadow-lg select-none">
            <IconAlertTriangle className="size-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <span>{t("syncingDetails")}</span>
          </div>
        )}
      </div>

      {/* Hero Row: BorealisCard Cover + Title on the right (mobile & desktop), Tabs full-width below on mobile and under Title on sm+ */}
      <div className="-mt-28 px-4 sm:-mt-36 sm:px-6 md:-mt-40 lg:px-8 relative z-10 w-full">
        <div className="gap-x-3 gap-y-4 sm:grid-rows-[1fr_auto] sm:gap-x-4 sm:gap-y-2.5 md:gap-x-5 grid grid-cols-[auto_minmax(0,1fr)] items-end">
          {/* Library BorealisCard for Cover Image */}
          <div className="sm:row-span-2 shrink-0 self-end">
            <BorealisCard
              key={listEntry ? "entry-loaded" : "entry-pending"}
              type={media.category}
              data={listEntry ? { media, entry: listEntry } : media}
              href="#"
              titlePreference={titlePref}
              showHoverCard={true}
              showTabNav={true}
              showSubtitle={false}
              showHoverSubtitle={false}
              showBadges={false}
              canEdit={isAuthenticated}
              statusIconOnly
              onSaveEntry={isAuthenticated ? handleSaveEntry : undefined}
              onStatusChange={isAuthenticated ? handleStatusChange : undefined}
              onScoreChange={isAuthenticated ? handleScoreChange : undefined}
              onIncrement={isAuthenticated ? handleIncrement : undefined}
              className={cn("shadow-2xl", media.category === "music" ? "w-28 sm:w-36 md:w-40" : "w-28 sm:w-32 md:w-36")}
            >
              <BorealisCard.Image aspectRatio={media.category === "music" ? "square" : "poster"} showBadges={false} />
              {isAuthenticated && <BorealisCard.Extras />}
              <BorealisCard.HoverContent />
            </BorealisCard>
          </div>

          {/* Title GlassCard + Right-aligned Watch CTA */}
          <div className="min-w-0 gap-4 flex flex-wrap items-end justify-between self-end">
            <GlassCard variant="tinted" className="gap-1 p-2.5 sm:px-5 sm:py-4 flex w-fit max-w-full flex-col">
              <h1 className="text-base leading-tight font-bold tracking-tight sm:text-2xl lg:text-3xl font-mono text-balance text-foreground">{mainTitle}</h1>

              {media.category === "other" && (
                <div className="mt-1 gap-2 flex flex-wrap items-center">
                  <Badge variant={media.isPublished ? "secondary" : "outline"} className="gap-1 font-medium text-[11px]">
                    {media.isPublished ? (
                      <>
                        <IconWorld className="size-3" aria-hidden="true" />
                        <span>{t("public")}</span>
                      </>
                    ) : (
                      <>
                        <IconLock className="size-3" aria-hidden="true" />
                        <span>{t("private")}</span>
                      </>
                    )}
                  </Badge>
                </div>
              )}

              {/* Music: Artist and Album info */}
              {media.category === "music" && (artistDisplay || (albumDisplay && media.albumId && media.format === "TRACK")) && (
                <div className="gap-x-2 gap-y-0.5 text-xs flex flex-wrap items-center font-mono text-grey-vibrant">
                  {artistDisplay && (
                    <span className="font-semibold text-foreground">
                      by{" "}
                      {media.artistPersonId ? (
                        <Link href={`/borealis/people/${media.artistPersonId}`} className="text-foreground transition-colors hover:text-primary-vibrant hover:underline">
                          {artistDisplay}
                        </Link>
                      ) : (
                        artistDisplay
                      )}
                    </span>
                  )}
                  {albumDisplay && media.albumId && media.format === "TRACK" && (
                    <>
                      {artistDisplay && <span>•</span>}
                      <span>
                        From album{" "}
                        <Link href={`/borealis/music/albums/${media.albumId}`} className="font-medium text-primary-vibrant hover:underline">
                          {albumDisplay}
                        </Link>
                      </span>
                    </>
                  )}
                </div>
              )}

              {/* Tagline */}
              {media.tagline && (
                <p className="text-xs text-grey-vibrant italic select-text">
                  &ldquo;{media.tagline.replace(/^["“”]|["“”]$/g, "")}
                  &rdquo;
                </p>
              )}
            </GlassCard>

            {isAuthenticated && (canonicalCategory === "anime" || canonicalCategory === "tv" || canonicalCategory === "movie" || canonicalCategory === "book") && (
              <WatchInLibraryButton mediaType={canonicalCategory} mediaId={Number(media.id)} />
            )}
          </div>

          {/* Separated Navigation Tabs Bar: full width below on mobile, directly under Title on sm+ */}
          {tabs && activeTab && onSelectTab && (
            <div className="min-w-0 sm:col-span-1 sm:col-start-2 col-span-2">
              <GlassCard variant="normal" className="px-3 py-1.5 sm:px-4">
                <MediaTabNav tabs={tabs} activeTab={activeTab} onSelectTab={onSelectTab} embedded />
              </GlassCard>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
