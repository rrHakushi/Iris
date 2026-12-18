"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import {
  IconArrowRight,
  IconBuildingCommunity,
  IconCalendarEvent,
  IconChartBar,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconCpu,
  IconDeviceTv,
  IconDisc,
  IconExternalLink,
  IconFlame,
  IconHash,
  IconHeartFilled,
  IconInfoCircle,
  IconLanguage,
  IconLink,
  IconPhotoOff,
  IconSparkles,
  IconStarFilled,
  IconTrophy,
  IconWorld,
  IconMicrophone,
  IconPlayerPlay,
  IconPlayerPause,
} from "@NamelessLiberty/hephaestus/icons"
import { Badge } from "@NamelessLiberty/hephaestus"
import { Button, buttonVariants } from "@NamelessLiberty/hephaestus"
import { cn } from "@NamelessLiberty/hephaestus"
import { usePlayAudio } from "@NamelessLiberty/hephaestus/hooks/use-play-audio"
import { GlassCard } from "../../glass-card"
import { useUser } from "@NamelessLiberty/eleuthia/context/user-context"
import { getMediaPreferences, parseMalThemeSong, getDeezerFallbackSearchUrl } from "@NamelessLiberty/shared"
import { formatMediaTitle } from "@NamelessLiberty/borealis/lib/browse-search"
import { getMediaDetailHref } from "@NamelessLiberty/borealis/lib/media-routes"
import type { CharacterItem, NormalizedMediaData, RelationItem, SimilarMediaCardItem, ThemeSongItem } from "../media-types"
import { MusicTracklist } from "../music/music-tracklist"
import { MusicPlayerPreview } from "../music/music-player-preview"
import { MusicLyrics } from "../music/music-lyrics"
import { BorealisCard, BorealisCardGroup } from "@NamelessLiberty/borealis"
import { cleanMediaDescription } from "../../borealis-card/shared"
import { useTranslations } from "next-intl"

interface OverviewTabProps {
  media: NormalizedMediaData
  similarList: SimilarMediaCardItem[]
  onViewAllCharacters?: () => void
  onViewAllTracks?: () => void
  onViewAllLyrics?: () => void
}

export function OverviewTab({ media, similarList, onViewAllCharacters, onViewAllTracks, onViewAllLyrics }: OverviewTabProps) {
  const tUi = useTranslations("borealis.mediaTabs")
  const { user } = useUser()
  const titlePref = getMediaPreferences(user?.customization).title || "primary"

  const artistDisplay = typeof media.artist === "object" && media.artist !== null ? (media.artist as any).namePrimary : typeof media.artist === "string" ? media.artist : null

  const albumDisplay = typeof media.album === "object" && media.album !== null ? (media.album as any).titlePrimary : typeof media.album === "string" ? media.album : null

  const similarScrollRef = useRef<HTMLDivElement>(null)
  const similarListItems = useMemo(() => similarList.slice(0, 24), [similarList])

  const scrollSimilar = (direction: "left" | "right") => {
    if (similarScrollRef.current) {
      const scrollAmount = direction === "left" ? -similarScrollRef.current.clientWidth : similarScrollRef.current.clientWidth
      similarScrollRef.current.scrollBy({
        left: scrollAmount,
        behavior: "smooth",
      })
    }
  }

  // Top 16 characters prioritized by MAIN, with native/first available VA
  const featuredCharacters = useMemo(() => {
    const isAnime = media.category === "anime"

    // Group character items by characterId to aggregate all voice actors for each character
    const charMap = new Map<
      number,
      {
        character: CharacterItem
        japaneseEntry: CharacterItem | null
        firstEntry: CharacterItem | null
      }
    >()

    for (const item of media.characters) {
      let existing = charMap.get(item.characterId)
      if (!existing) {
        existing = {
          character: item,
          japaneseEntry: null,
          firstEntry: null,
        }
        charMap.set(item.characterId, existing)
      }

      if (item.actor) {
        const lang = item.actor.language?.trim().toLowerCase()
        const isJapanese = lang === "japanese" || lang === "ja" || lang === "jpn" || (lang ? lang.includes("japanese") : false)

        if (isJapanese && !existing.japaneseEntry) {
          existing.japaneseEntry = item
        }
        if (!existing.firstEntry) {
          existing.firstEntry = item
        }
      }
    }

    // Build unique character list
    const uniqueList: CharacterItem[] = []
    for (const { character, japaneseEntry, firstEntry } of charMap.values()) {
      if (isAnime) {
        // For anime: show Japanese voice actor if available, otherwise first available voice actor or fallback
        const entryToUse = japaneseEntry ?? firstEntry ?? character
        uniqueList.push({
          ...entryToUse,
          actor: entryToUse.actor ?? null,
        })
      } else {
        // For other media (movies, TV, etc.): use the actor on the character entry or first available actor
        const entryToUse = character.actor ? character : (firstEntry ?? character)
        uniqueList.push(entryToUse)
      }
    }

    // Sort: MAIN first, characters with actor, then by order
    uniqueList.sort((a, b) => {
      if (a.role === "MAIN" && b.role !== "MAIN") return -1
      if (b.role === "MAIN" && a.role !== "MAIN") return 1

      const aHasActor = a.actor ? 1 : 0
      const bHasActor = b.actor ? 1 : 0
      if (aHasActor !== bHasActor) return bHasActor - aHasActor

      return (a.order ?? 999) - (b.order ?? 999)
    })

    return uniqueList.slice(0, 16)
  }, [media.characters, media.category])

  const [isSynopsisExpanded, setIsSynopsisExpanded] = useState(false)
  const [isSynopsisTruncated, setIsSynopsisTruncated] = useState(false)
  const synopsisRef = useRef<HTMLParagraphElement>(null)

  // Parse description cleanly
  const cleanDescription = useMemo(() => cleanMediaDescription(media.description), [media.description])

  useEffect(() => {
    setIsSynopsisExpanded(false)
  }, [cleanDescription])

  useEffect(() => {
    const el = synopsisRef.current
    if (!el || isSynopsisExpanded) return

    const checkTruncation = () => {
      setIsSynopsisTruncated(el.scrollHeight > el.clientHeight + 1)
    }

    checkTruncation()

    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(checkTruncation)
    observer.observe(el)
    return () => observer.disconnect()
  }, [cleanDescription, isSynopsisExpanded])

  // Helper to format full dates
  const formatFullDate = (year?: number | null, month?: number | null, day?: number | null) => {
    if (!year) return null
    if (!month) return `${year}`
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    const monthStr = monthNames[month - 1] || `${month}`
    if (!day) return `${monthStr} ${year}`
    return `${monthStr} ${day}, ${year}`
  }

  const startDateFormatted = formatFullDate(media.startDateYear, media.startDateMonth, media.startDateDay)
  const endDateFormatted = formatFullDate(media.endDateYear, media.endDateMonth, media.endDateDay)

  const airedRange = useMemo(() => {
    if (media.category === "movies" || media.category === "games" || media.category === "books" || media.format === "MOVIE" || media.format === "GAME" || media.format === "BOOK") {
      return startDateFormatted ?? null
    }
    if (startDateFormatted && endDateFormatted) {
      return `${startDateFormatted} to ${endDateFormatted}`
    }
    if (startDateFormatted) {
      if (media.status?.toUpperCase() === "FINISHED" || media.status?.toUpperCase() === "RELEASED" || media.status?.toUpperCase() === "PUBLISHED") {
        return startDateFormatted
      }
      return `${startDateFormatted} to ?`
    }
    return null
  }, [media.category, media.format, media.status, startDateFormatted, endDateFormatted])

  const opSongs = media.themeSongs?.op ?? []
  const edSongs = media.themeSongs?.ed ?? []
  const hasThemeSongs = opSongs.length > 0 || edSongs.length > 0

  // Theme songs 30s audio preview playback state
  const { currentSource: playingThemeAudioSource, isPlaying: isThemeAudioPlaying, toggle: toggleThemeAudio } = usePlayAudio()
  const playingThemeAudio = isThemeAudioPlaying && typeof playingThemeAudioSource === "string" ? playingThemeAudioSource : null

  const handleToggleThemeAudio = React.useCallback(
    (audioUrl: string | null) => {
      if (!audioUrl) return
      void toggleThemeAudio(audioUrl)
    },
    [toggleThemeAudio]
  )

  // Studios breakdown
  const animationStudios = media.studios.filter((s) => s.studio.isAnimationStudio || s.isMain).map((s) => s.studio)

  const producerStudios = media.studios.filter((s) => !s.studio.isAnimationStudio && !s.isMain).map((s) => s.studio)

  const isReleasing = media.status?.toUpperCase() === "RELEASING"

  // Resolve next airing episode if status is releasing:
  // If nextAiringDate is older than current date/time say "airing now", if older than 1 day, show when next episode
  const nextAiring = useMemo(() => {
    if (!isReleasing) return null

    const now = Date.now()
    const ONE_DAY_MS = 24 * 60 * 60 * 1000

    const evaluateCandidate = (epNum: number, dateVal: string | Date | null | undefined) => {
      if (!dateVal) return { episodeNumber: epNum, date: null, isAiringNow: false }
      const d = new Date(dateVal)
      if (isNaN(d.getTime())) return { episodeNumber: epNum, date: null, isAiringNow: false }

      const diff = now - d.getTime()

      // If older than 1 day, it has already passed: move on to the next episode
      if (diff >= ONE_DAY_MS) {
        return null
      }

      // If older than current time (< 1 day old), it's currently airing
      if (diff >= 0) {
        return {
          episodeNumber: epNum,
          date: d,
          isAiringNow: true,
        }
      }

      // In the future
      return {
        episodeNumber: epNum,
        date: d,
        isAiringNow: false,
      }
    }

    // 1. Direct nextAiringEpisodeNumber & nextAiringAt
    if (media.nextAiringEpisodeNumber && media.nextAiringAt) {
      const candidate = evaluateCandidate(media.nextAiringEpisodeNumber, media.nextAiringAt)
      if (candidate) {
        return candidate
      }
      // If direct next airing is older than 1 day, fall through to dig up the actual next episode
    }

    // 2. Dig up from airingSchedule by current date
    if (media.airingSchedule && media.airingSchedule.length > 0) {
      const sortedSchedule = media.airingSchedule.slice().sort((a, b) => a.episodeNumber - b.episodeNumber)

      // First check if an episode is "airing now" (aired within the last 24h)
      const airingNowItem = sortedSchedule.find((item) => {
        const t = new Date(item.airingAt).getTime()
        if (isNaN(t)) return false
        const diff = now - t
        return diff >= 0 && diff < ONE_DAY_MS
      })

      if (airingNowItem) {
        return {
          episodeNumber: airingNowItem.episodeNumber,
          date: new Date(airingNowItem.airingAt),
          isAiringNow: true,
        }
      }

      // Otherwise find the first upcoming episode strictly in the future (airingAt > now)
      const futureItem = sortedSchedule.find((item) => {
        const t = new Date(item.airingAt).getTime()
        return !isNaN(t) && t > now
      })

      if (futureItem) {
        return {
          episodeNumber: futureItem.episodeNumber,
          date: new Date(futureItem.airingAt),
          isAiringNow: false,
        }
      }
    }

    // 3. Dig up from episodes airDate
    if (media.episodes && media.episodes.length > 0) {
      const sortedEps = media.episodes.filter((ep) => ep.airDate).sort((a, b) => a.number - b.number)

      const airingNowEp = sortedEps.find((ep) => {
        const t = new Date(ep.airDate!).getTime()
        if (isNaN(t)) return false
        const diff = now - t
        return diff >= 0 && diff < ONE_DAY_MS
      })

      if (airingNowEp) {
        return {
          episodeNumber: airingNowEp.number,
          date: new Date(airingNowEp.airDate!),
          isAiringNow: true,
        }
      }

      const futureEp = sortedEps.find((ep) => {
        const t = new Date(ep.airDate!).getTime()
        return !isNaN(t) && t > now
      })

      if (futureEp) {
        return {
          episodeNumber: futureEp.number,
          date: new Date(futureEp.airDate!),
          isAiringNow: false,
        }
      }

      // 4. Fallback: next episode after current highest
      const maxEp = Math.max(...media.episodes.map((e) => e.number))
      return {
        episodeNumber: maxEp + 1,
        date: null,
        isAiringNow: false,
      }
    }

    return null
  }, [isReleasing, media.nextAiringEpisodeNumber, media.nextAiringAt, media.airingSchedule, media.episodes])

  const formatTimeUntil = (targetDate: Date) => {
    const diffMs = targetDate.getTime() - Date.now()
    if (diffMs <= 0) return "Airing now"
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const days = Math.floor(diffHours / 24)
    const hours = diffHours % 24
    if (days > 0) {
      return `in ${days}d ${hours}h`
    }
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
    return `in ${hours}h ${minutes}m`
  }

  const formatCurrency = (val: number | bigint | string | null | undefined) => {
    if (val === null || val === undefined) return null
    const num = typeof val === "bigint" ? Number(val) : typeof val === "string" ? parseFloat(val) : val
    if (isNaN(num) || num <= 0) return null
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(num)
  }

  const formatLanguage = (langCode: string | null | undefined) => {
    if (!langCode) return null
    try {
      const name = new Intl.DisplayNames(["en"], { type: "language" }).of(langCode)
      return name ? `${name} (${langCode.toUpperCase()})` : langCode.toUpperCase()
    } catch {
      return langCode.toUpperCase()
    }
  }

  const formatCountry = (countryCode: string | null | undefined) => {
    if (!countryCode) return null
    try {
      const name = new Intl.DisplayNames(["en"], { type: "region" }).of(countryCode)
      return name ? `${name} (${countryCode.toUpperCase()})` : countryCode.toUpperCase()
    } catch {
      return countryCode.toUpperCase()
    }
  }

  return (
    <div className="gap-10 flex flex-col">
      {/* 1. Main Column (Synopsis, Characters, Themes, Relations, Similar) + Narrow Right-Aligned Sidebar */}
      <div className="gap-8 lg:grid-cols-[1fr_260px] grid grid-cols-1">
        {/* Main Column */}
        <div className="min-w-0 gap-8 flex flex-col">
          {/* Next Airing Episode Highlight Banner if status is Releasing */}
          {isReleasing && nextAiring && (
            <div className="gap-4 rounded-2xl border-emerald-500/30 bg-emerald-500/10 p-3.5 shadow-xs sm:px-4 flex items-center justify-between border">
              <div className="min-w-0 gap-3 flex items-center">
                <div className="size-9 rounded-xl bg-emerald-600 text-white shadow-xs flex shrink-0 items-center justify-center">
                  <IconClock className="size-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex flex-col">
                  <div className="gap-2 flex items-center">
                    <span className="text-sm font-semibold text-foreground">
                      Episode {nextAiring.episodeNumber}
                      {nextAiring.isAiringNow && " - Airing now"}
                    </span>
                    {!nextAiring.isAiringNow && (
                      <Badge variant="outline" className="h-4 border-emerald-500/40 px-1.5 py-0 font-bold tracking-wider text-emerald-600 dark:text-emerald-400 text-[10px] uppercase">
                        Airing Next
                      </Badge>
                    )}
                  </div>
                  {nextAiring.date && (
                    <span className="text-xs text-grey-vibrant">
                      {nextAiring.isAiringNow
                        ? `Aired today at ${nextAiring.date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`
                        : nextAiring.date.toLocaleDateString("en-US", {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                    </span>
                  )}
                </div>
              </div>

              {!nextAiring.isAiringNow && nextAiring.date && (
                <div className="sm:flex hidden shrink-0 flex-col items-end text-end">
                  <span className="font-bold tracking-wider text-[10px] text-grey-vibrant uppercase">{tUi("countdown")}</span>
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">{formatTimeUntil(nextAiring.date)}</span>
                </div>
              )}
            </div>
          )}

          {/* Synopsis in Card */}
          <section aria-labelledby="synopsis-heading">
            <GlassCard variant="normal" className="p-4 sm:p-5">
              <h2 id="synopsis-heading" className="mb-2.5 text-base font-semibold text-foreground">
                Synopsis
              </h2>
              {cleanDescription ? (
                <div>
                  <p ref={synopsisRef} className={cn("text-sm leading-relaxed whitespace-pre-line text-foreground/80", !isSynopsisExpanded && "sm:line-clamp-none line-clamp-4")}>
                    {cleanDescription}
                  </p>
                  {(isSynopsisTruncated || isSynopsisExpanded) && (
                    <button
                      type="button"
                      onClick={() => setIsSynopsisExpanded((prev) => !prev)}
                      className="mt-2 text-xs font-semibold sm:hidden cursor-pointer text-primary-vibrant outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {isSynopsisExpanded ? "Show less" : "Show more"}
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-sm text-grey-vibrant italic">{tUi("noSynopsis")}</p>
              )}
            </GlassCard>
          </section>

          {/* Awards & Accolades */}
          {media.awards && (Array.isArray(media.awards) ? media.awards.length > 0 : String(media.awards).trim().length > 0) && (
            <div className="gap-3 rounded-2xl border-amber-500/30 bg-amber-500/5 p-4 text-xs shadow-xs flex items-start border">
              <div className="size-9 rounded-xl bg-amber-500/10 text-amber-500 flex shrink-0 items-center justify-center">
                <IconTrophy className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 gap-0.5 flex flex-col">
                <span className="font-semibold tracking-wider text-amber-600 dark:text-amber-400 text-[11px] text-foreground uppercase">{tUi("awardsAndAccolades")}</span>
                <p className="text-xs leading-relaxed text-foreground/90">{Array.isArray(media.awards) ? media.awards.join(", ") : media.awards}</p>
              </div>
            </div>
          )}

          {/* Game: PC System Requirements */}
          {media.requirements && (media.requirements.minimum || media.requirements.recommended) && (
            <section aria-labelledby="requirements-heading">
              <GlassCard variant="normal" className="gap-3 p-4 sm:p-5 flex flex-col">
                <div className="gap-2 flex items-center">
                  <IconCpu className="size-4 text-primary-vibrant" aria-hidden="true" />
                  <h2 id="requirements-heading" className="text-base font-semibold text-foreground">
                    System Requirements
                  </h2>
                </div>
                <div className="gap-3.5 md:grid-cols-2 grid grid-cols-1">
                  {media.requirements.minimum && (
                    <div className="gap-1.5 rounded-xl p-3 text-xs flex flex-col border border-border/30 bg-accent/20">
                      <span className="font-semibold tracking-wider text-[11px] text-foreground text-grey-vibrant uppercase">{tUi("minimum")}</span>
                      <div className="leading-relaxed text-[11px] whitespace-pre-line text-grey-vibrant select-text">
                        {typeof media.requirements.minimum === "string"
                          ? media.requirements.minimum.replace(/<[^>]*>/g, "").trim()
                          : Object.entries(media.requirements.minimum).map(([k, v]) => (
                              <div key={k} className="py-0.5 flex justify-between border-b border-border/10">
                                <span className="font-medium capitalize">{k}:</span>
                                <span className="text-end text-foreground">{String(v)}</span>
                              </div>
                            ))}
                      </div>
                    </div>
                  )}
                  {media.requirements.recommended && (
                    <div className="gap-1.5 rounded-xl p-3 text-xs flex flex-col border border-border/30 bg-accent/20">
                      <span className="font-semibold tracking-wider text-[11px] text-foreground text-grey-vibrant uppercase">{tUi("recommended")}</span>
                      <div className="leading-relaxed text-[11px] whitespace-pre-line text-grey-vibrant select-text">
                        {typeof media.requirements.recommended === "string"
                          ? media.requirements.recommended.replace(/<[^>]*>/g, "").trim()
                          : Object.entries(media.requirements.recommended).map(([k, v]) => (
                              <div key={k} className="py-0.5 flex justify-between border-b border-border/10">
                                <span className="font-medium capitalize">{k}:</span>
                                <span className="text-end text-foreground">{String(v)}</span>
                              </div>
                            ))}
                      </div>
                    </div>
                  )}
                </div>
              </GlassCard>
            </section>
          )}

          {/* Music: Audio Preview Player for Tracks */}
          {media.category === "music" && media.audioPreviewUrl && (
            <section aria-labelledby="preview-heading" className="gap-2 flex flex-col">
              <MusicPlayerPreview audioUrl={media.audioPreviewUrl} title={media.titlePrimary} artist={media.artist} />
            </section>
          )}

          {/* Music: From the Album Card for Tracks */}
          {media.category === "music" && media.album && media.albumId && (
            <section aria-labelledby="parent-album-heading" className="gap-2.5 flex flex-col">
              <div className="gap-2 flex items-center">
                <IconDisc className="size-4 text-primary-vibrant" aria-hidden="true" />
                <h2 id="parent-album-heading" className="text-base font-semibold text-foreground">
                  From the Album
                </h2>
              </div>

              <Link
                href={`/borealis/music/albums/${media.albumId}`}
                className="group gap-4 rounded-2xl p-3.5 shadow-xs hover:border-primary/40 flex items-center justify-between border border-border/40 bg-surface transition-all hover:bg-accent/30"
              >
                <div className="min-w-0 gap-3 flex items-center">
                  <div className="size-14 rounded-xl shadow-2xs relative aspect-square shrink-0 overflow-hidden bg-accent">
                    {media.coverImage ? (
                      <img src={media.coverImage} alt={media.album} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-grey-vibrant/50">
                        <IconPhotoOff className="size-5" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 gap-0.5 flex flex-col">
                    <span className="text-sm font-semibold truncate text-foreground transition-colors group-hover:text-primary-vibrant">{albumDisplay}</span>
                    <div className="gap-2 text-xs flex flex-wrap items-center text-grey-vibrant">
                      {artistDisplay && <span>{artistDisplay}</span>}
                      {typeof media.trackNumber === "number" && (
                        <>
                          <span>•</span>
                          <span>Track #{media.trackNumber}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="gap-1 text-xs font-medium flex shrink-0 items-center text-primary-vibrant">
                  <span className="sm:inline hidden">{tUi("viewAlbum")}</span>
                  <IconArrowRight className="size-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                </div>
              </Link>
            </section>
          )}

          {/* Music / Other: Album Tracklist Preview */}
          {(media.category === "music" || media.category === "other") && media.tracks && media.tracks.length > 0 && (
            <section aria-labelledby="tracklist-heading" className="gap-3 flex flex-col">
              <div className="flex items-center justify-between">
                <div className="gap-2 flex items-center">
                  <IconDisc className="size-4 text-primary-vibrant" aria-hidden="true" />
                  <h2 id="tracklist-heading" className="text-base font-semibold text-foreground">
                    Tracklist
                  </h2>
                  <span className="text-xs text-grey-vibrant">({media.tracks.length} tracks)</span>
                </div>
                {media.tracks.length > 8 && onViewAllTracks && (
                  <Button variant="ghost" size="s" onClick={onViewAllTracks} className="h-7 gap-1 text-xs text-primary-vibrant hover:text-primary-vibrant/80">
                    <span>{tUi("viewAll")}</span>
                    <IconArrowRight className="size-3" aria-hidden="true" />
                  </Button>
                )}
              </div>

              <MusicTracklist tracks={media.tracks} albumTitle={media.titlePrimary} albumArtistPersonId={media.artistPersonId} limit={8} onViewAll={onViewAllTracks} disableTrackLinks={media.category === "other"} />
            </section>
          )}

          {/* Music / Other: Lyrics */}
          {(media.category === "music" || media.category === "other") && (media.lyrics || media.syncedLyrics) && <MusicLyrics lyrics={media.lyrics} syncedLyrics={media.syncedLyrics} title={media.titlePrimary} artist={media.artist} />}

          {/* 2. Featured Characters (1 row scrollable) */}
          {featuredCharacters.length > 0 && (
            <BorealisCardGroup title={tUi("characters")} rowCount={1} dragFree expandable variant="none">
              {featuredCharacters.map((item) => (
                <BorealisCard
                  key={item.characterId}
                  type="character"
                  titlePreference={titlePref}
                  showSubtitle={false}
                  data={{
                    id: item.characterId,
                    characterId: item.characterId,
                    namePrimary: item.namePrimary,
                    nameNative: item.nameNative,
                    image: item.image,
                    role: item.role,
                    actor: item.actor,
                    description: item.description,
                    gender: item.gender,
                    age: item.age,
                  }}
                />
              ))}
            </BorealisCardGroup>
          )}

          {/* 3. Theme Songs */}
          {hasThemeSongs && (
            <section aria-labelledby="themes-heading">
              <div className="mb-3 gap-2 flex items-center">
                <IconDisc className="size-4 text-primary-vibrant" aria-hidden="true" />
                <h2 id="themes-heading" className="text-base font-semibold text-foreground">
                  {tUi("themeSongs")}
                </h2>
              </div>

              <div className="gap-4 sm:grid-cols-2 grid grid-cols-1">
                {opSongs.length > 0 && (
                  <GlassCard variant="normal" className="p-4">
                    <h3 className="mb-2.5 text-xs font-semibold tracking-wider text-grey-vibrant uppercase">{tUi("openingThemes")}</h3>
                    <ul className="gap-1.5 pe-1.5 flex max-h-[240px] flex-col overflow-y-auto">
                      {opSongs.map((op, idx) => (
                        <ThemeSongRow key={idx} item={op} index={idx} playingAudioUrl={playingThemeAudio} onTogglePlay={handleToggleThemeAudio} />
                      ))}
                    </ul>
                  </GlassCard>
                )}

                {edSongs.length > 0 && (
                  <GlassCard variant="normal" className="p-4">
                    <h3 className="mb-2.5 text-xs font-semibold tracking-wider text-grey-vibrant uppercase">{tUi("endingThemes")}</h3>
                    <ul className="gap-1.5 pe-1.5 flex max-h-[240px] flex-col overflow-y-auto">
                      {edSongs.map((ed, idx) => (
                        <ThemeSongRow key={idx} item={ed} index={idx} playingAudioUrl={playingThemeAudio} onTogglePlay={handleToggleThemeAudio} />
                      ))}
                    </ul>
                  </GlassCard>
                )}
              </div>
            </section>
          )}

          {/* 4. Similar Titles (rendered via smooth BorealisCardGroup carousel) */}
          {similarListItems.length > 0 && (
            <BorealisCardGroup title={tUi("similarTitles")} rowCount={1} dragFree expandable variant="none">
              {similarListItems.map((item) => (
                <BorealisCard
                  key={item.id}
                  type={(item.type ?? media.category) as any}
                  titlePreference={titlePref}
                  showSubtitle={false}
                  showExtras={false}
                  data={{
                    id: item.id,
                    titlePrimary: item.titlePrimary,
                    titleSecondary: item.titleSecondary,
                    titleNative: item.titleNative,
                    coverImage: item.coverImage,
                    bannerImage: item.bannerImage,
                    description: item.description,
                    format: item.format,
                    status: item.status,
                    seasonYear: item.year,
                    year: item.year,
                    score: item.score,
                    averageScore: item.score,
                    genres: item.genres,
                  }}
                />
              ))}
            </BorealisCardGroup>
          )}
        </div>

        {/* Info Sidebar: NARROW & ALIGNED TO THE RIGHT */}
        <aside className="gap-3.5 flex flex-col">
          {/* 1. STATS CARD: [avgScore, favorites, popularity] */}
          <GlassCard variant="normal" className="gap-3 p-4 text-xs flex flex-col">
            <div className="pb-2 flex items-center justify-between border-b border-border/30">
              <span className="font-semibold tracking-wider text-[11px] text-grey-vibrant uppercase">{tUi("stats")}</span>
              <IconChartBar className="size-3.5 text-grey-vibrant" aria-hidden="true" />
            </div>

            <div className="gap-2 grid grid-cols-3">
              <div className="gap-1 rounded-xl px-2 py-2.5 flex flex-col items-center justify-center border border-border/30 bg-accent/30 text-center">
                <div className="gap-1 flex items-center text-primary-vibrant">
                  <IconStarFilled className="size-3.5" aria-hidden="true" />
                  <span className="text-sm font-bold text-foreground tabular-nums">
                    {typeof media.averageScore === "number" && media.averageScore > 0 ? (media.averageScore > 10 ? `${Math.round(media.averageScore)}%` : media.averageScore.toFixed(1)) : "—"}
                  </span>
                </div>
              </div>

              <div className="gap-1 rounded-xl px-2 py-2.5 flex flex-col items-center justify-center border border-border/30 bg-accent/30 text-center">
                <div className="gap-1 flex items-center text-primary-vibrant">
                  <IconHeartFilled className="size-3.5" aria-hidden="true" />
                  <span className="text-sm font-bold text-foreground tabular-nums">{typeof media.favorites === "number" ? media.favorites.toLocaleString() : "0"}</span>
                </div>
              </div>

              <div className="gap-1 rounded-xl px-2 py-2.5 flex flex-col items-center justify-center border border-border/30 bg-accent/30 text-center">
                <div className="gap-1 flex items-center text-primary-vibrant">
                  <IconFlame className="size-3.5" aria-hidden="true" />
                  <span className="text-sm font-bold text-foreground tabular-nums">{typeof media.popularity === "number" && media.popularity > 0 ? `#${media.popularity.toLocaleString()}` : "—"}</span>
                </div>
              </div>
            </div>
          </GlassCard>

          {/* Custom Metadata Card (Other category) */}
          {media.customFields && media.customFields.length > 0 && (
            <GlassCard variant="normal" className="gap-2 p-4 text-xs flex flex-col">
              <div className="pb-2 flex items-center justify-between border-b border-border/30">
                <span className="font-semibold tracking-wider text-[11px] text-grey-vibrant uppercase">{tUi("customInformation")}</span>
                <IconInfoCircle className="size-3.5 text-grey-vibrant" aria-hidden="true" />
              </div>
              <div className="flex flex-col divide-y divide-border/20">
                {media.customFields.map((cf, idx) => (
                  <div key={`${cf.label}-${idx}`} className="gap-1 py-1.5 flex flex-col">
                    <span className="text-[11px] text-grey-vibrant">{cf.label}</span>
                    {cf.type === "badges" ? (
                      <div className="gap-1 pt-0.5 flex flex-wrap">
                        {(Array.isArray(cf.value)
                          ? cf.value
                          : String(cf.value)
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean)
                        ).map((badge, bIdx) => (
                          <Badge key={`${badge}-${bIdx}`} variant="secondary" className="h-5 px-2 font-normal text-[11px]">
                            {badge}
                          </Badge>
                        ))}
                      </div>
                    ) : cf.type === "link" && typeof cf.value === "string" ? (
                      <a href={cf.value} target="_blank" rel="noopener noreferrer" className="font-medium truncate text-primary-vibrant hover:underline">
                        {cf.value}
                      </a>
                    ) : (
                      <span className="font-medium break-words text-foreground">{Array.isArray(cf.value) ? cf.value.join(", ") : cf.value}</span>
                    )}
                  </div>
                ))}
              </div>
            </GlassCard>
          )}

          {/* 2. INFORMATION CARD: Remaining general metadata */}
          <GlassCard variant="normal" className="gap-2 p-4 text-xs flex flex-col">
            <div className="pb-2 flex items-center justify-between border-b border-border/30">
              <span className="font-semibold tracking-wider text-[11px] text-grey-vibrant uppercase">{tUi("information")}</span>
              <IconInfoCircle className="size-3.5 text-grey-vibrant" aria-hidden="true" />
            </div>

            <div className="flex flex-col divide-y divide-border/20">
              {/* Format */}
              <div className="gap-3 py-1.5 flex items-center justify-between">
                <span className="shrink-0 text-grey-vibrant">{tUi("format")}</span>
                <span className="font-medium text-end text-foreground uppercase">{media.format ?? "Unknown"}</span>
              </div>

              {/* Source Material */}
              {media.source && (
                <div className="gap-3 py-1.5 flex items-center justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("source")}</span>
                  <span className="font-medium text-end text-foreground capitalize">{media.source.replace(/_/g, " ").toLowerCase()}</span>
                </div>
              )}

              {/* Status */}
              {media.status && (
                <div className="gap-3 py-1.5 flex items-center justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("status")}</span>
                  <Badge variant="secondary" className="font-semibold text-[10px] capitalize">
                    {media.status.toLowerCase().replace(/_/g, " ")}
                  </Badge>
                </div>
              )}

              {/* Show Type (TV) */}
              {media.showType && media.showType.toLowerCase() !== media.format?.toLowerCase() && (
                <div className="gap-3 py-1.5 flex items-center justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("type")}</span>
                  <span className="font-medium text-end text-foreground capitalize">{media.showType}</span>
                </div>
              )}

              {/* Original Language */}
              {media.originalLanguage && formatLanguage(media.originalLanguage) && (
                <div className="gap-3 py-1.5 flex items-center justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("language")}</span>
                  <span className="font-medium text-end text-foreground">{formatLanguage(media.originalLanguage)}</span>
                </div>
              )}

              {/* Country of Origin */}
              {media.countryOfOrigin && (
                <div className="gap-3 py-1.5 flex items-center justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("country")}</span>
                  <span className="font-medium text-end text-foreground">{formatCountry(media.countryOfOrigin)}</span>
                </div>
              )}

              {/* Age Rating & Guide */}
              {(media.ageRating || media.ageRatingGuide) && (
                <div className="gap-0.5 py-1.5 flex flex-col">
                  <div className="gap-3 flex items-center justify-between">
                    <span className="shrink-0 text-grey-vibrant">{tUi("rating")}</span>
                    <span className="font-medium text-end text-foreground">{media.ageRating ? media.ageRating.toUpperCase().replace(/_/g, "-") : "Not Rated"}</span>
                  </div>
                  {media.ageRatingGuide && <span className="leading-tight text-end text-[10px] text-grey-vibrant">{media.ageRatingGuide}</span>}
                </div>
              )}

              {/* Budget (Movies) */}
              {media.budget && formatCurrency(media.budget) && (
                <div className="gap-3 py-1.5 flex items-center justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("budget")}</span>
                  <span className="font-medium text-end text-foreground tabular-nums">{formatCurrency(media.budget)}</span>
                </div>
              )}

              {/* Box Office / Revenue (Movies) */}
              {media.revenue && formatCurrency(media.revenue) && (
                <div className="gap-3 py-1.5 flex items-center justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("boxOffice")}</span>
                  <span className="font-medium text-end text-foreground tabular-nums">{formatCurrency(media.revenue)}</span>
                </div>
              )}

              {/* Game: Platforms */}
              {media.platforms && media.platforms.length > 0 && (
                <div className="gap-1 py-1.5 flex flex-col">
                  <span className="text-grey-vibrant">{tUi("platforms")}</span>
                  <div className="gap-1 flex flex-wrap justify-end">
                    {media.platforms.map((plat, idx) => (
                      <Badge key={idx} variant="outline" className="text-[10px]">
                        {plat}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Game: Franchise */}
              {media.franchise && (
                <div className="gap-3 py-1.5 flex items-center justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("franchise")}</span>
                  <span className="font-medium text-end text-foreground">{media.franchise}</span>
                </div>
              )}

              {/* Game: Game Modes */}
              {media.gameModes && media.gameModes.length > 0 && (
                <div className="gap-3 py-1.5 flex items-start justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("modes")}</span>
                  <span className="font-medium text-end text-foreground">{media.gameModes.join(", ")}</span>
                </div>
              )}

              {/* Game: Perspectives */}
              {media.playerPerspectives && media.playerPerspectives.length > 0 && (
                <div className="gap-3 py-1.5 flex items-start justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("perspectives")}</span>
                  <span className="font-medium text-end text-foreground">{media.playerPerspectives.join(", ")}</span>
                </div>
              )}

              {/* Game: Controller Support */}
              {media.controllerSupport && (
                <div className="gap-3 py-1.5 flex items-center justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("controller")}</span>
                  <span className="font-medium text-end text-foreground">{media.controllerSupport}</span>
                </div>
              )}

              {/* Game: Steam Deck */}
              {media.steamDeckStatus && (
                <div className="gap-3 py-1.5 flex items-center justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("steamDeck")}</span>
                  <Badge variant="secondary" className="font-semibold text-[10px]">
                    {media.steamDeckStatus}
                  </Badge>
                </div>
              )}

              {/* Book: Authors */}
              {media.authors && media.authors.length > 0 && (
                <div className="gap-3 py-1.5 flex items-start justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("authors")}</span>
                  <span className="font-medium text-end text-foreground">{media.authors.join(", ")}</span>
                </div>
              )}

              {/* Book: Series */}
              {media.series && (
                <div className="gap-3 py-1.5 flex items-start justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("series")}</span>
                  <span className="font-medium text-end text-foreground">
                    {media.series}
                    {typeof media.seriesPosition === "number" ? ` #${media.seriesPosition}` : ""}
                  </span>
                </div>
              )}

              {/* Book: Retail Price */}
              {typeof media.retailPrice === "number" && (
                <div className="gap-3 py-1.5 flex items-center justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("price")}</span>
                  <span className="font-medium text-end text-foreground tabular-nums">
                    {media.retailPriceCurrency ? `${media.retailPriceCurrency} ` : "$"}
                    {media.retailPrice.toFixed(2)}
                  </span>
                </div>
              )}

              {/* Book: Subjects */}
              {media.subjects && media.subjects.length > 0 && (
                <div className="gap-1 py-1.5 flex flex-col">
                  <span className="text-grey-vibrant">{tUi("subjects")}</span>
                  <div className="gap-1 flex flex-wrap justify-end">
                    {media.subjects.slice(0, 5).map((subj, idx) => (
                      <Badge key={idx} variant="outline" className="text-[10px]">
                        {subj}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Music: Artist */}
              {artistDisplay && (
                <div className="gap-3 py-1.5 flex items-center justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("artist")}</span>
                  {media.artistPersonId ? (
                    <Link href={`/borealis/people/${media.artistPersonId}`} className="font-medium text-end text-primary-vibrant transition-colors hover:underline">
                      {artistDisplay}
                    </Link>
                  ) : (
                    <span className="font-medium text-end text-foreground">{artistDisplay}</span>
                  )}
                </div>
              )}

              {/* Music: Album (for Tracks) */}
              {albumDisplay && media.albumId && media.format === "TRACK" && (
                <div className="gap-3 py-1.5 flex items-center justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("album")}</span>
                  <Link href={`/borealis/music/albums/${media.albumId}`} className="font-medium text-end text-primary-vibrant hover:underline">
                    {albumDisplay}
                  </Link>
                </div>
              )}

              {/* Music: Track & Disc Number (for Tracks) */}
              {typeof media.trackNumber === "number" && (
                <div className="gap-3 py-1.5 flex items-center justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("track")}</span>
                  <span className="font-medium text-end text-foreground tabular-nums">
                    #{media.trackNumber}
                    {typeof media.discNumber === "number" && media.discNumber > 1 ? ` (Disc ${media.discNumber})` : ""}
                  </span>
                </div>
              )}

              {/* Music: ISRC (for Tracks) */}
              {media.isrc && (
                <div className="gap-3 py-1.5 flex items-center justify-between">
                  <span className="shrink-0 text-grey-vibrant">ISRC</span>
                  <span className="text-end font-mono text-[11px] text-foreground">{media.isrc}</span>
                </div>
              )}

              {/* Music: Local Listeners */}
              {typeof media.listeners === "number" && media.category === "music" && (
                <div className="gap-3 py-1.5 flex items-center justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("listeners")}</span>
                  <span className="font-medium text-end text-foreground tabular-nums">{media.listeners.toLocaleString()}</span>
                </div>
              )}

              {/* Music: Local Scrobbles */}
              {typeof media.playCount === "number" && media.category === "music" && (
                <div className="gap-3 py-1.5 flex items-center justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("scrobbles")}</span>
                  <span className="font-medium text-end text-foreground tabular-nums">{media.playCount.toLocaleString()}</span>
                </div>
              )}

              {/* Official Hashtag */}
              {media.hashtag && (
                <div className="gap-3 py-1.5 flex items-start justify-between">
                  <span className="shrink-0 text-grey-vibrant">{tUi("hashtag")}</span>
                  <div className="gap-1 flex flex-wrap justify-end text-end">
                    {media.hashtag
                      .split(/\s+/)
                      .filter(Boolean)
                      .map((tag, idx) => {
                        const cleanTag = tag.replace(/^#/, "")
                        return (
                          <a key={idx} href={`https://twitter.com/hashtag/${cleanTag}`} target="_blank" rel="noreferrer" className="font-medium text-primary-vibrant hover:underline">
                            #{cleanTag}
                          </a>
                        )
                      })}
                  </div>
                </div>
              )}

              {/* Genres */}
              {media.genres && media.genres.length > 0 && (
                <div className="gap-1.5 py-1.5 flex flex-col">
                  <span className="text-grey-vibrant">{tUi("genres")}</span>
                  <div className="gap-1 flex flex-wrap">
                    {media.genres.map((genre) => (
                      <Badge key={genre.id} variant="secondary" className="font-medium text-[10px]">
                        {genre.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Tags */}
              {media.tags && media.tags.length > 0 && (
                <div className="gap-1.5 py-1.5 flex flex-col">
                  <span className="text-grey-vibrant">{tUi("tags")}</span>
                  <div className="gap-1 flex flex-wrap">
                    {media.tags.map((tag) => (
                      <Badge key={tag.id} variant="outline" title={tag.description ?? undefined} className="font-normal text-[10px] text-grey-vibrant hover:text-foreground">
                        {tag.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </GlassCard>

          {/* 3. DATES CARD: [start, end, season, broadcast] */}
          {(startDateFormatted || endDateFormatted || media.firstAiredYear || media.lastAiredYear || media.seasonYear || (isReleasing && nextAiring) || (media.broadcastDays && media.broadcastDays.length > 0) || media.broadcastTime) && (
            <GlassCard variant="normal" className="gap-2 p-4 text-xs flex flex-col">
              <div className="pb-2 flex items-center justify-between border-b border-border/30">
                <span className="font-semibold tracking-wider text-[11px] text-grey-vibrant uppercase">{tUi("dates")}</span>
                <IconCalendarEvent className="size-3.5 text-grey-vibrant" aria-hidden="true" />
              </div>

              <div className="flex flex-col divide-y divide-border/20">
                {startDateFormatted && (
                  <div className="gap-3 py-1.5 flex items-center justify-between">
                    <span className="shrink-0 text-grey-vibrant">{media.category === "movies" || media.category === "games" || media.category === "books" || media.category === "music" ? "Release Date" : "Start Date"}</span>
                    <span className="font-medium text-end text-foreground">{startDateFormatted}</span>
                  </div>
                )}

                {endDateFormatted && (
                  <div className="gap-3 py-1.5 flex items-center justify-between">
                    <span className="shrink-0 text-grey-vibrant">{tUi("endDate")}</span>
                    <span className="font-medium text-end text-foreground">{endDateFormatted}</span>
                  </div>
                )}

                {!startDateFormatted && media.firstAiredYear && (
                  <div className="gap-3 py-1.5 flex items-center justify-between">
                    <span className="shrink-0 text-grey-vibrant">{tUi("startDate")}</span>
                    <span className="font-medium text-end text-foreground">{formatFullDate(media.firstAiredYear, media.firstAiredMonth, media.firstAiredDay)}</span>
                  </div>
                )}

                {!endDateFormatted && media.lastAiredYear && (
                  <div className="gap-3 py-1.5 flex items-center justify-between">
                    <span className="shrink-0 text-grey-vibrant">{tUi("endDate")}</span>
                    <span className="font-medium text-end text-foreground">{formatFullDate(media.lastAiredYear, media.lastAiredMonth, media.lastAiredDay)}</span>
                  </div>
                )}

                {media.seasonYear && (
                  <div className="gap-3 py-1.5 flex items-center justify-between">
                    <span className="shrink-0 text-grey-vibrant">{tUi("season")}</span>
                    <span className="font-medium text-end text-foreground capitalize">{media.seasonSeason ? `${media.seasonSeason.toLowerCase()} ${media.seasonYear}` : media.seasonYear}</span>
                  </div>
                )}

                {isReleasing && nextAiring && (
                  <div className="gap-3 py-1.5 flex items-start justify-between">
                    <span className="shrink-0 text-grey-vibrant">{nextAiring.isAiringNow ? "Broadcast" : "Next Episode"}</span>
                    <div className="flex flex-col items-end text-end">
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        Ep {nextAiring.episodeNumber} {nextAiring.isAiringNow && "• Airing Now"}
                      </span>
                      {!nextAiring.isAiringNow && nextAiring.date && <span className="text-[10px] text-grey-vibrant">{formatTimeUntil(nextAiring.date)}</span>}
                    </div>
                  </div>
                )}

                {((media.broadcastDays && media.broadcastDays.length > 0) || media.broadcastTime) && (
                  <div className="gap-3 py-1.5 flex items-start justify-between">
                    <span className="shrink-0 text-grey-vibrant">{tUi("schedule")}</span>
                    <span className="font-medium text-end text-foreground">{[media.broadcastDays?.join(", "), media.broadcastTime ? `at ${media.broadcastTime}` : null].filter(Boolean).join(" ")}</span>
                  </div>
                )}
              </div>
            </GlassCard>
          )}

          {/* 4. EPISODE INFO CARD: [Episodes, duration] */}
          {((typeof media.episodeCount === "number" && media.episodeCount > 0) ||
            (typeof media.episodeDuration === "number" && media.episodeDuration > 0) ||
            (typeof media.runtime === "number" && media.runtime > 0) ||
            (typeof media.seasonCount === "number" && media.seasonCount > 0) ||
            (typeof media.chapterCount === "number" && media.chapterCount > 0) ||
            (typeof media.volumeCount === "number" && media.volumeCount > 0) ||
            (typeof media.pageCount === "number" && media.pageCount > 0) ||
            (typeof media.duration === "number" && media.duration > 0) ||
            (typeof media.totalTracks === "number" && media.totalTracks > 0)) && (
            <GlassCard variant="normal" className="gap-2 p-4 text-xs flex flex-col">
              <div className="pb-2 flex items-center justify-between border-b border-border/30">
                <span className="font-semibold tracking-wider text-[11px] text-grey-vibrant uppercase">
                  {media.category === "manga" || media.category === "books" ? "Publication Info" : media.category === "music" ? "Track Info" : "Episode Info"}
                </span>
                <IconDeviceTv className="size-3.5 text-grey-vibrant" aria-hidden="true" />
              </div>

              <div className="flex flex-col divide-y divide-border/20">
                {typeof media.seasonCount === "number" && media.seasonCount > 0 && (
                  <div className="gap-3 py-1.5 flex items-center justify-between">
                    <span className="shrink-0 text-grey-vibrant">{tUi("seasons")}</span>
                    <span className="font-semibold text-end text-foreground tabular-nums">{media.seasonCount}</span>
                  </div>
                )}

                {typeof media.episodeCount === "number" && media.episodeCount > 0 && media.category !== "manga" && media.category !== "books" && (
                  <div className="gap-3 py-1.5 flex items-center justify-between">
                    <span className="shrink-0 text-grey-vibrant">{tUi("episodes")}</span>
                    <span className="font-semibold text-end text-foreground tabular-nums">{media.episodeCount}</span>
                  </div>
                )}

                {typeof media.chapterCount === "number" && media.chapterCount > 0 && (
                  <div className="gap-3 py-1.5 flex items-center justify-between">
                    <span className="shrink-0 text-grey-vibrant">{tUi("chapters")}</span>
                    <span className="font-semibold text-end text-foreground tabular-nums">{media.chapterCount}</span>
                  </div>
                )}

                {typeof media.volumeCount === "number" && media.volumeCount > 0 && (
                  <div className="gap-3 py-1.5 flex items-center justify-between">
                    <span className="shrink-0 text-grey-vibrant">{tUi("volumes")}</span>
                    <span className="font-semibold text-end text-foreground tabular-nums">{media.volumeCount}</span>
                  </div>
                )}

                {typeof media.pageCount === "number" && media.pageCount > 0 && (
                  <div className="gap-3 py-1.5 flex items-center justify-between">
                    <span className="shrink-0 text-grey-vibrant">{tUi("pages")}</span>
                    <span className="font-semibold text-end text-foreground tabular-nums">{media.pageCount.toLocaleString()}</span>
                  </div>
                )}

                {typeof media.totalTracks === "number" && media.totalTracks > 0 && (
                  <div className="gap-3 py-1.5 flex items-center justify-between">
                    <span className="shrink-0 text-grey-vibrant">{tUi("tracks")}</span>
                    <span className="font-semibold text-end text-foreground tabular-nums">{media.totalTracks}</span>
                  </div>
                )}

                {typeof media.episodeDuration === "number" && media.episodeDuration > 0 && (
                  <div className="gap-3 py-1.5 flex items-center justify-between">
                    <span className="shrink-0 text-grey-vibrant">{tUi("duration")}</span>
                    <span className="font-semibold text-end text-foreground tabular-nums">{media.episodeDuration} min</span>
                  </div>
                )}

                {typeof media.runtime === "number" && media.runtime > 0 && (
                  <div className="gap-3 py-1.5 flex items-center justify-between">
                    <span className="shrink-0 text-grey-vibrant">{tUi("duration")}</span>
                    <span className="font-semibold text-end text-foreground tabular-nums">{media.runtime} min</span>
                  </div>
                )}

                {typeof media.duration === "number" && media.duration > 0 && (
                  <div className="gap-3 py-1.5 flex items-center justify-between">
                    <span className="shrink-0 text-grey-vibrant">{tUi("duration")}</span>
                    <span className="font-semibold text-end text-foreground tabular-nums">
                      {media.category === "music"
                        ? media.duration >= 3600
                          ? `${Math.floor(media.duration / 3600)}h ${Math.floor((media.duration % 3600) / 60)}m`
                          : `${Math.floor(media.duration / 60)}m ${media.duration % 60}s`
                        : `${media.duration} min`}
                    </span>
                  </div>
                )}
              </div>
            </GlassCard>
          )}

          {/* 5. PRODUCERS CARD: [Studios, Producers, Networks, Developers, Publishers] */}
          {(animationStudios.length > 0 || producerStudios.length > 0 || (media.networks && media.networks.length > 0) || (media.developers && media.developers.length > 0) || (media.publishers && media.publishers.length > 0)) && (
            <GlassCard variant="normal" className="gap-2.5 p-4 text-xs flex flex-col">
              <div className="pb-2 flex items-center justify-between border-b border-border/30">
                <span className="font-semibold tracking-wider text-[11px] text-grey-vibrant uppercase">{tUi("producers")}</span>
                <IconBuildingCommunity className="size-3.5 text-grey-vibrant" aria-hidden="true" />
              </div>

              <div className="flex flex-col divide-y divide-border/20">
                {media.category === "movies" ? (
                  (animationStudios.length > 0 || producerStudios.length > 0) && (
                    <div className="gap-1.5 py-1.5 flex flex-col">
                      <span className="text-[11px] text-grey-vibrant">{tUi("production")}</span>
                      <div className="gap-1.5 flex flex-wrap">
                        {[...animationStudios, ...producerStudios].map((st, idx) => (
                          <Link
                            key={st.id || idx}
                            href={`/borealis/studios/${st.id}`}
                            className="px-2 py-0.5 font-medium hover:border-primary/40 inline-flex items-center rounded-lg border border-border/40 bg-accent/40 text-[11px] text-foreground transition-colors hover:bg-primary-vibrant/10 hover:text-primary-vibrant"
                          >
                            {st.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )
                ) : (
                  <>
                    {animationStudios.length > 0 && (
                      <div className="gap-1.5 py-1.5 flex flex-col">
                        <span className="text-[11px] text-grey-vibrant">{tUi("studios")}</span>
                        <div className="gap-1.5 flex flex-wrap">
                          {animationStudios.map((st, idx) => (
                            <Link
                              key={st.id || idx}
                              href={`/borealis/studios/${st.id}`}
                              className="border-primary/30 px-2 py-0.5 font-medium inline-flex items-center rounded-lg border bg-primary-vibrant/10 text-[11px] text-primary-vibrant transition-colors hover:bg-primary-vibrant/20"
                            >
                              {st.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {producerStudios.length > 0 && (
                      <div className="gap-1.5 py-1.5 flex flex-col">
                        <span className="text-[11px] text-grey-vibrant">{tUi("producers")}</span>
                        <div className="gap-1.5 flex flex-wrap">
                          {producerStudios.map((st, idx) => (
                            <Link
                              key={st.id || idx}
                              href={`/borealis/studios/${st.id}`}
                              className="px-2 py-0.5 font-medium hover:border-primary/40 inline-flex items-center rounded-lg border border-border/40 bg-accent/40 text-[11px] text-foreground transition-colors hover:bg-primary-vibrant/10 hover:text-primary-vibrant"
                            >
                              {st.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {media.networks && media.networks.length > 0 && (
                  <div className="gap-1.5 py-1.5 flex flex-col">
                    <span className="text-[11px] text-grey-vibrant">{tUi("networks")}</span>
                    <div className="gap-1 flex flex-wrap">
                      {media.networks.map((net, idx) => (
                        <Badge key={idx} variant="secondary" className="font-medium text-[10px]">
                          {net}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {media.developers && media.developers.length > 0 && (
                  <div className="gap-3 py-1.5 flex items-start justify-between">
                    <span className="shrink-0 text-grey-vibrant">{tUi("developers")}</span>
                    <span className="font-medium text-end text-foreground">{media.developers.join(", ")}</span>
                  </div>
                )}

                {media.publishers && media.publishers.length > 0 && (
                  <div className="gap-3 py-1.5 flex items-start justify-between">
                    <span className="shrink-0 text-grey-vibrant">{tUi("publishers")}</span>
                    <span className="font-medium text-end text-foreground">{media.publishers.join(", ")}</span>
                  </div>
                )}
              </div>
            </GlassCard>
          )}

          {/* 6. ALTERNATIVE TITLES CARD */}
          {(media.titleSecondary || media.titleNative || (media.synonyms && media.synonyms.length > 0)) && (
            <GlassCard variant="normal" className="gap-2 p-4 text-xs flex flex-col">
              <div className="pb-2 flex items-center justify-between border-b border-border/30">
                <span className="font-semibold tracking-wider text-[11px] text-grey-vibrant uppercase">{tUi("alternativeTitles")}</span>
                <IconLanguage className="size-3.5 text-grey-vibrant" aria-hidden="true" />
              </div>
              <ul className="flex flex-col divide-y divide-border/15">
                {media.titleSecondary && media.titleSecondary !== media.titlePrimary && (
                  <li className="gap-3 py-1 leading-snug flex items-baseline justify-between text-[11px]">
                    <span className="shrink-0 text-grey-vibrant">{tUi("secondary")}</span>
                    <span className="text-end break-words text-foreground/85">{media.titleSecondary}</span>
                  </li>
                )}
                {media.titleNative && (
                  <li className="gap-3 py-1 leading-snug flex items-baseline justify-between text-[11px]">
                    <span className="shrink-0 text-grey-vibrant">{tUi("native")}</span>
                    <span className="font-japanese text-end break-words text-foreground/85">{media.titleNative}</span>
                  </li>
                )}
                {(media.synonyms ?? [])
                  .filter((syn) => syn !== media.titlePrimary && syn !== media.titleSecondary && syn !== media.titleNative)
                  .map((syn, idx) => (
                    <li key={idx} className="py-1 leading-snug text-end text-[11px] break-words text-foreground/85">
                      {syn}
                    </li>
                  ))}
              </ul>
            </GlassCard>
          )}

          {/* 7. EXTERNAL LINKS CARD */}
          {((media.externalLinks && media.externalLinks.length > 0) ||
            media.lastFmUrl ||
            media.spotifyId ||
            media.appleMusicId ||
            media.youtubeMusicId ||
            media.musicBrainzId ||
            media.siteUrl ||
            media.buyLink ||
            media.previewLink ||
            media.infoLink) && (
            <GlassCard variant="normal" className="gap-2.5 p-4 text-xs flex flex-col">
              <div className="pb-2 flex items-center justify-between border-b border-border/30">
                <span className="font-semibold tracking-wider text-[11px] text-grey-vibrant uppercase">{tUi("externalLinks")}</span>
                <IconWorld className="size-3.5 text-grey-vibrant" aria-hidden="true" />
              </div>
              <div className="gap-1.5 flex flex-wrap">
                {/* Music streaming links */}
                {media.lastFmUrl && (
                  <a href={media.lastFmUrl} target="_blank" rel="noreferrer" className="gap-1 bg-red-600/10 px-2.5 py-1 font-medium text-red-600 hover:bg-red-600/20 inline-flex items-center rounded-lg text-[11px] transition-colors">
                    <span>Last.fm</span>
                    <IconExternalLink className="size-3 opacity-60" aria-hidden="true" />
                  </a>
                )}
                {media.spotifyId && (
                  <a
                    href={`https://open.spotify.com/${media.format === "TRACK" ? "track" : "album"}/${media.spotifyId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="gap-1 bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-500 hover:bg-emerald-500/20 inline-flex items-center rounded-lg text-[11px] transition-colors"
                  >
                    <span>Spotify</span>
                    <IconExternalLink className="size-3 opacity-60" aria-hidden="true" />
                  </a>
                )}
                {media.appleMusicId && (
                  <a
                    href={`https://music.apple.com/song/${media.appleMusicId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="gap-1 bg-rose-500/10 px-2.5 py-1 font-medium text-rose-500 hover:bg-rose-500/20 inline-flex items-center rounded-lg text-[11px] transition-colors"
                  >
                    <span>Apple Music</span>
                    <IconExternalLink className="size-3 opacity-60" aria-hidden="true" />
                  </a>
                )}
                {media.youtubeMusicId && (
                  <a
                    href={`https://music.youtube.com/watch?v=${media.youtubeMusicId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="gap-1 bg-red-500/10 px-2.5 py-1 font-medium text-red-500 hover:bg-red-500/20 inline-flex items-center rounded-lg text-[11px] transition-colors"
                  >
                    <span>YouTube Music</span>
                    <IconExternalLink className="size-3 opacity-60" aria-hidden="true" />
                  </a>
                )}
                {media.musicBrainzId && (
                  <a
                    href={`https://musicbrainz.org/${media.format === "TRACK" ? "recording" : "release-group"}/${media.musicBrainzId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="gap-1 bg-fuchsia-600/10 px-2.5 py-1 font-medium text-fuchsia-600 hover:bg-fuchsia-600/20 inline-flex items-center rounded-lg text-[11px] transition-colors"
                  >
                    <span>MusicBrainz</span>
                    <IconExternalLink className="size-3 opacity-60" aria-hidden="true" />
                  </a>
                )}
                {media.siteUrl && (
                  <a
                    href={media.siteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="gap-1 px-2.5 py-1 font-medium inline-flex items-center rounded-lg border border-border/40 bg-accent/40 text-[11px] text-foreground transition-colors hover:border-border hover:bg-accent"
                  >
                    <span>{tUi("officialSite")}</span>
                    <IconExternalLink className="size-3 opacity-60" aria-hidden="true" />
                  </a>
                )}
                {media.buyLink && (
                  <a
                    href={media.buyLink}
                    target="_blank"
                    rel="noreferrer"
                    className="gap-1 px-2.5 py-1 font-medium inline-flex items-center rounded-lg bg-primary-vibrant/10 text-[11px] text-primary-vibrant transition-colors hover:bg-primary-vibrant/20"
                  >
                    <span>{tUi("buy")}</span>
                    <IconExternalLink className="size-3 opacity-60" aria-hidden="true" />
                  </a>
                )}
                {media.previewLink && (
                  <a
                    href={media.previewLink}
                    target="_blank"
                    rel="noreferrer"
                    className="gap-1 px-2.5 py-1 font-medium inline-flex items-center rounded-lg border border-border/40 bg-accent/40 text-[11px] text-foreground transition-colors hover:border-border hover:bg-accent"
                  >
                    <span>{tUi("preview")}</span>
                    <IconExternalLink className="size-3 opacity-60" aria-hidden="true" />
                  </a>
                )}
                {media.infoLink && (
                  <a
                    href={media.infoLink}
                    target="_blank"
                    rel="noreferrer"
                    className="gap-1 px-2.5 py-1 font-medium inline-flex items-center rounded-lg border border-border/40 bg-accent/40 text-[11px] text-foreground transition-colors hover:border-border hover:bg-accent"
                  >
                    <span>{tUi("info")}</span>
                    <IconExternalLink className="size-3 opacity-60" aria-hidden="true" />
                  </a>
                )}
                {media.externalLinks?.map((link, idx) => (
                  <a
                    key={idx}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="gap-1 px-2.5 py-1 font-medium inline-flex items-center rounded-lg border border-border/40 bg-accent/40 text-[11px] text-foreground transition-colors hover:border-border hover:bg-accent"
                  >
                    <span>{link.site || link.type || "Link"}</span>
                    <IconExternalLink className="size-3 opacity-60" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </GlassCard>
          )}

          {/* 8. PROVIDER IDs CARD */}
          {(media.anilistId ||
            media.malId ||
            media.aniDBId ||
            media.tvDBId ||
            media.bangumiId ||
            media.kitsuId ||
            media.tmdbId ||
            media.imdbId ||
            media.simklId ||
            media.tvmazeId ||
            media.igdbId ||
            media.steamAppId ||
            media.rawgId ||
            media.giantbombId ||
            media.vndbId ||
            media.googleBookId ||
            media.isbn10 ||
            media.isbn13 ||
            media.openLibraryId ||
            media.deezerId) && (
            <GlassCard variant="normal" className="gap-2 p-4 text-xs flex flex-col">
              <div className="pb-2 flex items-center justify-between border-b border-border/30">
                <span className="font-semibold tracking-wider text-[11px] text-grey-vibrant uppercase">{tUi("ids")}</span>
                <IconHash className="size-3.5 text-grey-vibrant" aria-hidden="true" />
              </div>
              <div className="text-xs flex flex-col divide-y divide-border/20">
                {/* Games IDs */}
                {media.igdbId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">IGDB</span>
                    <a href={`https://www.igdb.com/games/${media.igdbId}`} target="_blank" rel="noreferrer" className="font-medium text-end font-mono text-[11px] text-primary-vibrant hover:underline">
                      #{media.igdbId}
                    </a>
                  </div>
                )}
                {media.steamAppId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">Steam</span>
                    <a href={`https://store.steampowered.com/app/${media.steamAppId}`} target="_blank" rel="noreferrer" className="font-medium text-end font-mono text-[11px] text-primary-vibrant hover:underline">
                      #{media.steamAppId}
                    </a>
                  </div>
                )}
                {media.rawgId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">RAWG</span>
                    <a href={`https://rawg.io/games/${media.rawgId}`} target="_blank" rel="noreferrer" className="font-medium text-end font-mono text-[11px] text-primary-vibrant hover:underline">
                      #{media.rawgId}
                    </a>
                  </div>
                )}
                {media.giantbombId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">Giant Bomb</span>
                    <span className="font-medium text-end font-mono text-[11px] text-foreground">{media.giantbombId}</span>
                  </div>
                )}
                {media.vndbId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">VNDB</span>
                    <a href={`https://vndb.org/v${media.vndbId.replace(/^v/, "")}`} target="_blank" rel="noreferrer" className="font-medium text-end font-mono text-[11px] text-primary-vibrant hover:underline">
                      {media.vndbId}
                    </a>
                  </div>
                )}

                {/* TV IDs */}
                {media.tvmazeId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">TVmaze</span>
                    <a href={`https://www.tvmaze.com/shows/${media.tvmazeId}`} target="_blank" rel="noreferrer" className="font-medium text-end font-mono text-[11px] text-primary-vibrant hover:underline">
                      #{media.tvmazeId}
                    </a>
                  </div>
                )}

                {/* Books IDs */}
                {media.googleBookId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">Google Books</span>
                    <a href={`https://books.google.com/books?id=${media.googleBookId}`} target="_blank" rel="noreferrer" className="font-medium text-end font-mono text-[11px] text-primary-vibrant hover:underline">
                      {media.googleBookId}
                    </a>
                  </div>
                )}
                {media.isbn13 && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">ISBN-13</span>
                    <span className="font-medium text-end font-mono text-[11px] text-foreground tabular-nums">{media.isbn13}</span>
                  </div>
                )}
                {media.isbn10 && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">ISBN-10</span>
                    <span className="font-medium text-end font-mono text-[11px] text-foreground tabular-nums">{media.isbn10}</span>
                  </div>
                )}
                {media.openLibraryId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">Open Library</span>
                    <a href={`https://openlibrary.org/books/${media.openLibraryId}`} target="_blank" rel="noreferrer" className="font-medium text-end font-mono text-[11px] text-primary-vibrant hover:underline">
                      {media.openLibraryId}
                    </a>
                  </div>
                )}

                {/* Music IDs */}
                {media.deezerId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">Deezer</span>
                    <a
                      href={`https://www.deezer.com/${media.format?.toUpperCase() === "ALBUM" ? "album" : "track"}/${media.deezerId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-end font-mono text-[11px] text-primary-vibrant hover:underline"
                    >
                      #{media.deezerId}
                    </a>
                  </div>
                )}

                {media.imdbId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">IMDb</span>
                    <a href={`https://www.imdb.com/title/${media.imdbId}`} target="_blank" rel="noreferrer" className="font-medium text-end font-mono text-[11px] text-primary-vibrant hover:underline">
                      {media.imdbId}
                    </a>
                  </div>
                )}
                {media.tmdbId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">TMDB</span>
                    <a
                      href={media.category === "movies" ? `https://www.themoviedb.org/movie/${media.tmdbId}` : `https://www.themoviedb.org/tv/${media.tmdbId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-end font-mono text-[11px] text-primary-vibrant hover:underline"
                    >
                      #{media.tmdbId}
                    </a>
                  </div>
                )}
                {media.tvDBId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">TheTVDB</span>
                    <a
                      href={media.category === "movies" ? `https://thetvdb.com/dereferrer/movie/${media.tvDBId}` : `https://thetvdb.com/dereferrer/series/${media.tvDBId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-end font-mono text-[11px] text-primary-vibrant hover:underline"
                    >
                      #{media.tvDBId}
                    </a>
                  </div>
                )}
                {media.simklId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">Simkl</span>
                    <a
                      href={media.category === "movies" ? `https://simkl.com/movies/${media.simklId}` : `https://simkl.com/anime/${media.simklId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-end font-mono text-[11px] text-primary-vibrant hover:underline"
                    >
                      #{media.simklId}
                    </a>
                  </div>
                )}
                {media.anilistId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">AniList</span>
                    <a
                      href={`https://anilist.co/${media.category === "manga" ? "manga" : "anime"}/${media.anilistId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-end font-mono text-[11px] text-primary-vibrant hover:underline"
                    >
                      #{media.anilistId}
                    </a>
                  </div>
                )}
                {media.malId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">MyAnimeList</span>
                    <a
                      href={`https://myanimelist.net/${media.category === "manga" ? "manga" : "anime"}/${media.malId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-end font-mono text-[11px] text-primary-vibrant hover:underline"
                    >
                      #{media.malId}
                    </a>
                  </div>
                )}
                {media.aniDBId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">AniDB</span>
                    <a href={`https://anidb.net/anime/${media.aniDBId}`} target="_blank" rel="noreferrer" className="font-medium text-end font-mono text-[11px] text-primary-vibrant hover:underline">
                      #{media.aniDBId}
                    </a>
                  </div>
                )}
                {media.bangumiId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">Bangumi</span>
                    <a href={`https://bgm.tv/subject/${media.bangumiId}`} target="_blank" rel="noreferrer" className="font-medium text-end font-mono text-[11px] text-primary-vibrant hover:underline">
                      #{media.bangumiId}
                    </a>
                  </div>
                )}
                {media.kitsuId && (
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-grey-vibrant">Kitsu</span>
                    <a
                      href={`https://kitsu.io/${media.category === "manga" ? "manga" : "anime"}/${media.kitsuId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-end font-mono text-[11px] text-primary-vibrant hover:underline"
                    >
                      #{media.kitsuId}
                    </a>
                  </div>
                )}
              </div>
            </GlassCard>
          )}
        </aside>
      </div>
    </div>
  )
}

interface ThemeSongRowProps {
  item: ThemeSongItem | string
  index: number
  playingAudioUrl: string | null
  onTogglePlay: (audioUrl: string | null) => void
}

function ThemeSongRow({ item, index, playingAudioUrl, onTogglePlay }: ThemeSongRowProps) {
  const isObj = typeof item === "object" && item !== null
  const rawText = isObj ? item.text : item
  const parsed = useMemo(() => parseMalThemeSong(rawText), [rawText])

  const title = isObj && item.title ? item.title : parsed.titleClean
  const titleNative = isObj && item.titleNative !== undefined ? item.titleNative : parsed.titleNative
  const artist = isObj && item.artist ? item.artist : parsed.artistClean
  const episodes = isObj && item.episodes !== undefined ? item.episodes : parsed.episodes
  const musicId = isObj ? item.musicId : null
  const previewUrl = isObj ? item.previewUrl : null
  const isDirectMatch = isObj ? Boolean(item.isDirectMatch) : false
  const deezerUrl = isObj && item.deezerUrl ? item.deezerUrl : getDeezerFallbackSearchUrl(artist, title)

  const isPlaying = Boolean(previewUrl && playingAudioUrl === previewUrl)

  return (
    <li className="group gap-2.5 rounded-xl px-2.5 py-1.5 flex items-center justify-between border border-transparent transition-colors hover:border-border/40 hover:bg-accent/40">
      <div className="min-w-0 gap-2.5 flex items-start">
        <span className="mt-0.5 size-5 font-semibold flex shrink-0 items-center justify-center rounded-md bg-accent text-[11px] text-grey-vibrant tabular-nums">{parsed.index ?? index + 1}</span>

        <div className="min-w-0 flex flex-col text-start">
          <div className="gap-1.5 flex flex-wrap items-center">
            {musicId ? (
              <Link
                href={getMediaDetailHref("music", musicId, {
                  itemType: "TRACK",
                })}
                className="group/link gap-1 text-xs font-semibold inline-flex items-center text-foreground transition-colors hover:text-primary-vibrant"
                title={`Open track #${musicId} in IRIS Music`}
              >
                <span className="truncate">{title}</span>
                {titleNative && <span className="font-normal text-grey-vibrant">({titleNative})</span>}
              </Link>
            ) : (
              <a
                href={deezerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group/link gap-1 text-xs font-semibold inline-flex items-center text-foreground transition-colors hover:text-primary-vibrant"
                title={isDirectMatch ? "Listen on Deezer" : "Search on Deezer"}
              >
                <span className="truncate">{title}</span>
                {titleNative && <span className="font-normal text-grey-vibrant">({titleNative})</span>}
                <IconExternalLink className="size-3 text-grey-vibrant opacity-0 transition-opacity group-hover/link:opacity-100" />
              </a>
            )}
          </div>

          <div className="mt-0.5 gap-1.5 flex flex-wrap items-center text-[11px] text-grey-vibrant">
            {artist && <span>by {artist}</span>}
            {episodes && (
              <Badge variant="outline" className="px-1.5 py-0 font-normal text-[10px] text-grey-vibrant">
                {episodes}
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className="gap-1 flex shrink-0 items-center">
        {previewUrl && (
          <Button variant="ghost" size="xs" onClick={() => onTogglePlay(previewUrl)} className="size-7 rounded-lg text-grey-vibrant hover:bg-accent hover:text-foreground" aria-label={isPlaying ? "Pause Preview" : "Play 30s Audio Preview"}>
            {isPlaying ? <IconPlayerPause className="size-3.5 animate-pulse text-primary-vibrant" /> : <IconPlayerPlay className="size-3.5" />}
          </Button>
        )}

        <a
          href={deezerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants({ variant: "ghost", size: "icon-xs" }), "size-7 rounded-lg text-grey-vibrant hover:bg-accent hover:text-foreground")}
          title={isDirectMatch ? "Listen on Deezer" : "Search on Deezer"}
          aria-label={isDirectMatch ? "Listen on Deezer" : "Search on Deezer"}
        >
          <IconDisc className={cn("size-3.5", isDirectMatch ? "text-primary-vibrant" : "text-grey-vibrant/60")} />
        </a>
      </div>
    </li>
  )
}
