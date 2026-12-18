"use client"

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react"
import { Button } from "@NamelessLiberty/hephaestus"
import { Badge } from "@NamelessLiberty/hephaestus"
import { Input } from "@NamelessLiberty/hephaestus"
import { Spinner } from "@NamelessLiberty/hephaestus"
import {
  IconSearch,
  IconSparkles,
  IconFilePencil,
  IconFolder,
  IconTrash,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconArrowLeft,
  IconFileCheck,
  IconPhotoOff,
  IconDeviceTv,
  IconFileText,
  IconBookmark,
  IconBookmarkOff,
  IconCheck,
  IconX,
  IconFilter,
  IconLayoutGrid,
  IconEdit,
  IconExternalLink,
} from "@NamelessLiberty/hephaestus/icons"
import { Dialog, DialogFooter, DialogHeader, DialogTitle } from "@NamelessLiberty/hephaestus"
import { Label } from "@NamelessLiberty/hephaestus"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@NamelessLiberty/hephaestus"
import { Switch } from "@NamelessLiberty/hephaestus"
import { servarrRequest } from "./servarr-client"
import { useServarrRealtime } from "./use-servarr-realtime"
import { elysia } from "@/lib/elysia"
import { dedupGet, invalidateDedup } from "@/lib/request-dedup"
import { toast } from "@NamelessLiberty/hephaestus"
import { cn } from "@NamelessLiberty/hephaestus"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ServarrInteractiveSearchDialog } from "./servarr-interactive-search-dialog"
import { ServarrFileManagerDialog } from "./servarr-file-manager-dialog"
import { ServarrDeleteMediaDialog } from "./servarr-delete-dialog"
import { useTranslations } from "next-intl"

export interface ServarrSeriesDetailViewProps {
  seriesId: number
}

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes === 0) return "—"
  const k = 1024
  const sizes = ["B", "KB", "MB", "GB", "TB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—"
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return "—"
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  } catch {
    return "—"
  }
}

export function ServarrSeriesDetailView({ seriesId }: ServarrSeriesDetailViewProps) {
  const t = useTranslations("borealis.servarr")
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [seriesData, setSeriesData] = useState<any>(null)
  const [episodes, setEpisodes] = useState<any[]>([])
  const [files, setFiles] = useState<any[]>([])
  const [activeSeason, setActiveSeason] = useState<number | null>(null)
  const [expandedEpisodeId, setExpandedEpisodeId] = useState<number | null>(null)
  const [posterError, setPosterError] = useState(false)
  const [bannerError, setBannerError] = useState(false)

  // Season Picker & Navigation States
  const [isSeasonPickerOpen, setIsSeasonPickerOpen] = useState(false)
  const [seasonSearchQuery, setSeasonSearchQuery] = useState("")
  const pillsContainerRef = useRef<HTMLDivElement>(null)
  const seasonPickerRef = useRef<HTMLDivElement>(null)

  // Dialog States
  const [interactiveSearchTarget, setInteractiveSearchTarget] = useState<{
    type: "series" | "season" | "episode"
    seasonNumber?: number
    seasonTitle?: string
    episodeId?: number
    episodeTitle?: string
  } | null>(null)
  const [isRenameOpen, setIsRenameOpen] = useState(false)
  const [isFileManagerOpen, setIsFileManagerOpen] = useState(false)
  const [isManualImportOpen, setIsManualImportOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [borealisHref, setBorealisHref] = useState<string | null>(null)
  const [qualityProfiles, setQualityProfiles] = useState<{ id: number; name: string }[]>([])
  const [editForm, setEditForm] = useState<{
    monitored: boolean
    qualityProfileId: number
    seriesType: string
    seasonFolder: boolean
    monitorNewItems: string
    path: string
  }>({
    monitored: true,
    qualityProfileId: 1,
    seriesType: "standard",
    seasonFolder: true,
    monitorNewItems: "all",
    path: "",
  })
  const [isSavingEdit, setIsSavingEdit] = useState(false)

  const inFlightRef = useRef(false)
  const lastFetchedIdRef = useRef<number | null>(null)

  const fetchSeries = useCallback(
    async (force = false) => {
      if (!force && inFlightRef.current) return
      inFlightRef.current = true
      setIsLoading(true)
      try {
        const res = (await dedupGet(`servarr:sonarr:series:${seriesId}`, () => elysia.servarr.sonarr.series({ id: seriesId }).get(), { force, ttlMs: 3000 })) as any
        if (res?.data?.success && res.data.series) {
          setSeriesData(res.data.series)
          setEpisodes(res.data.episodes || [])
          setFiles(res.data.files || [])

          // Default to first monitored season or highest season
          const seasons = res.data.series.seasons || []
          if (seasons.length > 0) {
            setActiveSeason((prev) => {
              if (prev !== null && seasons.some((s: any) => s.seasonNumber === prev)) return prev
              const firstMonitored = seasons.find((s: any) => s.seasonNumber > 0 && s.monitored)
              return firstMonitored ? firstMonitored.seasonNumber : seasons[seasons.length - 1].seasonNumber
            })
          }
        } else {
          toast.error("Failed to load series details", {
            description: res?.data?.message || "Unknown error",
          })
        }
      } catch (err: any) {
        toast.error("Error loading series", { description: err.message })
      } finally {
        setIsLoading(false)
        inFlightRef.current = false
      }
    },
    [seriesId]
  )

  useEffect(() => {
    if (lastFetchedIdRef.current === seriesId) return
    lastFetchedIdRef.current = seriesId
    fetchSeries()
  }, [seriesId, fetchSeries])

  useEffect(() => {
    if (!seriesData?.id) return
    setEditForm({
      monitored: Boolean(seriesData.monitored),
      qualityProfileId: Number(seriesData.qualityProfileId || 1),
      seriesType: seriesData.seriesType || "standard",
      seasonFolder: Boolean(seriesData.seasonFolder ?? true),
      monitorNewItems: seriesData.monitorNewItems || "all",
      path: seriesData.path || "",
    })
    const params = new URLSearchParams()
    if (seriesData.tvdbId) params.set("tvdbId", String(seriesData.tvdbId))
    if (seriesData.imdbId) params.set("imdbId", String(seriesData.imdbId))
    if (seriesData.title) params.set("title", String(seriesData.title))

    void Promise.all([servarrRequest<{ href: string | null }>("sonarr", `/borealis-link?${params.toString()}`), servarrRequest<{ id: number; name: string }[]>("sonarr", "/rules/qualityprofile")]).then(([linkRes, qpRes]) => {
      if (linkRes.ok && linkRes.data?.href) setBorealisHref(linkRes.data.href)
      if (qpRes.ok && Array.isArray(qpRes.data)) setQualityProfiles(qpRes.data)
    })
  }, [seriesData?.id])

  useServarrRealtime({
    app: "sonarr",
    topics: ["series", "episode", "episodefile", "command", "queue"],
    onSync: () => {
      invalidateDedup(`servarr:sonarr:series:${seriesId}`)
      void fetchSeries(true)
    },
    fallbackPollMs: 45_000,
  })

  const handleSaveEdit = async () => {
    if (!seriesData) return
    setIsSavingEdit(true)
    try {
      const res = await elysia.servarr.sonarr.series({ id: seriesId }).put({
        ...seriesData,
        monitored: editForm.monitored,
        qualityProfileId: editForm.qualityProfileId,
        seriesType: editForm.seriesType,
        seasonFolder: editForm.seasonFolder,
        monitorNewItems: editForm.monitorNewItems,
        path: editForm.path,
      })
      if (res?.data?.success) {
        toast.success("Series settings saved")
        setIsEditOpen(false)
        invalidateDedup(`servarr:sonarr:series:${seriesId}`)
        await fetchSeries(true)
      } else {
        toast.error(res?.data?.message || "Failed to update series")
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update series")
    } finally {
      setIsSavingEdit(false)
    }
  }

  // Handle click outside for Season Picker Popover
  useEffect(() => {
    if (!isSeasonPickerOpen) return
    function handleClickOutside(event: MouseEvent) {
      if (seasonPickerRef.current && !seasonPickerRef.current.contains(event.target as Node)) {
        setIsSeasonPickerOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [isSeasonPickerOpen])

  // Auto-scroll active season pill into view
  useEffect(() => {
    if (!pillsContainerRef.current || activeSeason === null) return
    const activeEl = pillsContainerRef.current.querySelector(`[data-season-number="${activeSeason}"]`)
    if (activeEl) {
      activeEl.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      })
    }
  }, [activeSeason])

  // --- Monitoring Handlers ---
  const handleToggleSeriesMonitoring = async () => {
    if (!seriesData) return
    const newMonitored = !seriesData.monitored
    setSeriesData((prev: any) => ({ ...prev, monitored: newMonitored }))

    try {
      const res = await elysia.servarr.sonarr.series({ id: seriesId }).put({
        ...seriesData,
        monitored: newMonitored,
      })
      if (res?.data?.success) {
        toast.success(`Series monitoring ${newMonitored ? "enabled" : "disabled"}`)
      } else {
        toast.error("Failed to update series monitoring", {
          description: res?.data?.message || "Unknown error",
        })
        setSeriesData((prev: any) => ({ ...prev, monitored: !newMonitored }))
      }
    } catch (err: any) {
      toast.error("Failed to update series monitoring", {
        description: err.message,
      })
      setSeriesData((prev: any) => ({ ...prev, monitored: !newMonitored }))
    }
  }

  const handleToggleSeasonMonitoring = async (seasonNum: number) => {
    if (!seriesData) return
    const currentSeasonObj = seriesData.seasons?.find((s: any) => s.seasonNumber === seasonNum)
    const newMonitored = currentSeasonObj ? !currentSeasonObj.monitored : true

    const updatedSeasons = (seriesData.seasons || []).map((s: any) => (s.seasonNumber === seasonNum ? { ...s, monitored: newMonitored } : s))

    setSeriesData((prev: any) => ({ ...prev, seasons: updatedSeasons }))

    try {
      const res = await elysia.servarr.sonarr.series({ id: seriesId }).put({
        ...seriesData,
        seasons: updatedSeasons,
      })
      if (res?.data?.success) {
        toast.success(`Season ${seasonNum} monitoring ${newMonitored ? "enabled" : "disabled"}`)
      } else {
        toast.error("Failed to update season monitoring", {
          description: res?.data?.message || "Unknown error",
        })
        fetchSeries()
      }
    } catch (err: any) {
      toast.error("Failed to update season monitoring", {
        description: err.message,
      })
      fetchSeries()
    }
  }

  const handleToggleEpisodeMonitoring = async (ep: any) => {
    const newMonitored = ep.monitored === false ? true : false

    // Optimistic update
    setEpisodes((prev) => prev.map((e) => (e.id === ep.id ? { ...e, monitored: newMonitored } : e)))

    try {
      const res = await elysia.servarr.sonarr.episode({ id: ep.id }).put({
        ...ep,
        monitored: newMonitored,
      })
      if (res?.data?.success) {
        toast.success(`Episode ${ep.episodeNumber} ${newMonitored ? "monitored" : "unmonitored"}`)
      } else {
        toast.error("Failed to update episode monitoring", {
          description: res?.data?.message || "Unknown error",
        })
        setEpisodes((prev) => prev.map((e) => (e.id === ep.id ? { ...e, monitored: !newMonitored } : e)))
      }
    } catch (err: any) {
      toast.error("Failed to update episode monitoring", {
        description: err.message,
      })
      setEpisodes((prev) => prev.map((e) => (e.id === ep.id ? { ...e, monitored: !newMonitored } : e)))
    }
  }

  const handleSearchAll = async () => {
    try {
      await elysia.servarr.sonarr.command.post({
        name: "SeriesSearch",
        seriesId,
      })
      toast.success(`Automatic search started for ${seriesData?.title}`)
    } catch (err: any) {
      toast.error("Search request failed", { description: err.message })
    }
  }

  const handleSearchSeason = async (seasonNum: number) => {
    try {
      await elysia.servarr.sonarr.command.post({
        name: "SeasonSearch",
        seriesId,
        body: { seasonNumber: seasonNum },
      })
      toast.success(`Automatic search started for Season ${seasonNum}`)
    } catch (err: any) {
      toast.error("Season search request failed", { description: err.message })
    }
  }

  // Season Data & Filtering Calculations (Hooks must be called unconditionally)
  const seasonsList = useMemo(() => {
    const raw = seriesData?.seasons || []
    return [...raw].sort((a: any, b: any) => {
      if (a.seasonNumber === 0) return 1
      if (b.seasonNumber === 0) return -1
      return a.seasonNumber - b.seasonNumber
    })
  }, [seriesData?.seasons])

  const seasonStatsMap = useMemo(() => {
    const map = new Map<number, { total: number; downloaded: number; missing: number; monitored: boolean }>()
    if (!seriesData?.seasons) return map
    for (const s of seriesData.seasons) {
      const sEps = episodes.filter((e) => e.seasonNumber === s.seasonNumber)
      const downloaded = sEps.filter((e) => e.hasFile).length
      const missing = sEps.filter((e) => !e.hasFile && e.monitored !== false).length
      map.set(s.seasonNumber, {
        total: sEps.length,
        downloaded,
        missing,
        monitored: s.monitored !== false,
      })
    }
    return map
  }, [seriesData?.seasons, episodes])

  const filteredSeasonsList = useMemo(() => {
    if (!seasonSearchQuery.trim()) return seasonsList
    const q = seasonSearchQuery.toLowerCase().trim()
    return seasonsList.filter((s: any) => {
      const label = s.seasonNumber === 0 ? "specials" : `season ${s.seasonNumber}`
      return label.includes(q) || String(s.seasonNumber).includes(q)
    })
  }, [seasonsList, seasonSearchQuery])

  const currentSeasonIndex = seasonsList.findIndex((s: any) => s.seasonNumber === activeSeason)
  const currentSeasonObj = seasonsList.find((s: any) => s.seasonNumber === activeSeason) || seasonsList[0]
  const currentSeasonEpisodes = episodes.filter((ep: any) => ep.seasonNumber === activeSeason)
  const currentSeasonStats = activeSeason !== null ? seasonStatsMap.get(activeSeason) : null
  const currentSeasonDownloaded = currentSeasonStats?.downloaded ?? 0
  const currentSeasonMissing = currentSeasonStats?.missing ?? 0
  const isCurrentSeasonMonitored = currentSeasonObj?.monitored !== false

  const scrollPills = (direction: "left" | "right") => {
    if (!pillsContainerRef.current) return
    const scrollAmount = 240
    pillsContainerRef.current.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    })
  }

  if (isLoading) {
    return (
      <div className="gap-3 flex min-h-[60vh] flex-col items-center justify-center text-grey-vibrant">
        <Spinner className="size-8 text-primary-vibrant" />
        <span className="text-xs font-medium">{t("loadingSeries")}</span>
      </div>
    )
  }

  if (!seriesData) {
    return (
      <div className="mt-8 max-w-4xl rounded-3xl p-12 mx-auto border border-dashed border-border/60 text-center text-grey-vibrant">
        <IconDeviceTv className="mb-3 size-12 mx-auto opacity-40" />
        <p className="text-sm font-semibold text-foreground">{t("seriesNotFound")}</p>
        <p className="mt-1 text-xs text-grey-vibrant">{t("seriesNotFoundDesc")}</p>
        <Link href="/borealis/servarr/sonarr/series">
          <Button variant="outline" size="s" className="mt-4 gap-2 rounded-xl">
            <IconArrowLeft className="size-4" /> Return to Series List
          </Button>
        </Link>
      </div>
    )
  }

  const poster = seriesData.images?.find((img: any) => img.coverType === "poster")?.remoteUrl || seriesData.images?.find((img: any) => img.coverType === "poster")?.url
  const fanart = seriesData.images?.find((img: any) => img.coverType === "fanart")?.remoteUrl || seriesData.images?.find((img: any) => img.coverType === "fanart")?.url

  // Map files by episodeFileId
  const fileMap = new Map<number, any>()
  files.forEach((f) => {
    fileMap.set(f.id, f)
  })

  const isContinuing = seriesData.status?.toLowerCase() === "continuing"
  const isAnime = seriesData.seriesType === "anime"
  const isSeriesMonitored = seriesData.monitored !== false

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      {/* 1. IRIS Full-Bleed Media Hero Section */}
      <div className="relative w-full border-b border-border/40 bg-surface/40">
        {/* Backdrop Banner */}
        <div className="h-36 sm:h-48 md:h-56 relative w-full overflow-hidden bg-accent">
          {fanart && !bannerError ? (
            <img src={fanart} alt="" aria-hidden="true" onError={() => setBannerError(true)} className="h-full w-full object-cover object-center" />
          ) : poster && !posterError ? (
            <img src={poster} alt="" aria-hidden="true" className="blur-md h-full w-full scale-105 object-cover object-center opacity-40" />
          ) : (
            <div className="from-muted/60 h-full w-full bg-gradient-to-b to-background/90" />
          )}

          {/* Smooth Gradient Overlays */}
          <div className="inset-0 absolute bg-gradient-to-t from-background via-background/60 to-transparent" />
          <div className="inset-0 absolute bg-radial from-transparent to-background/30" />

          {/* Floating Back Navigation Pill */}
          <div className="start-3 top-3 sm:start-6 sm:top-4 absolute z-20">
            <Link
              href="/borealis/servarr/sonarr/series"
              className="group gap-1.5 px-3 py-1 text-xs font-semibold shadow-xs backdrop-blur-md inline-flex items-center rounded-full border border-border/60 bg-background/80 text-foreground transition-colors hover:border-border hover:bg-background"
            >
              <IconArrowLeft className="size-3.5 group-hover:-translate-x-0.5 transition-transform" />
              <span>{t("series")}</span>
            </Link>
          </div>
        </div>

        {/* Hero Meta Container */}
        <div className="max-w-7xl px-4 pb-6 sm:px-6 lg:px-8 mx-auto w-full">
          <div className="gap-5 md:flex-row md:items-end md:gap-6 flex flex-col">
            {/* Floating Poster */}
            <div className="-mt-16 w-28 rounded-2xl shadow-xl sm:-mt-20 sm:w-36 md:w-44 relative z-10 shrink-0 overflow-hidden border-2 border-background/80 bg-accent ring-1 ring-border/50">
              <div className="aspect-[2/3] w-full">
                {poster && !posterError ? (
                  <img src={poster} alt={seriesData.title} className="h-full w-full object-cover" onError={() => setPosterError(true)} />
                ) : (
                  <div className="p-3 flex h-full w-full flex-col items-center justify-center text-center text-grey-vibrant/60">
                    <IconPhotoOff className="mb-1.5 size-8 opacity-50" />
                    <span className="font-medium line-clamp-2 text-[10px]">{seriesData.title}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Header Information & Actions */}
            <div className="min-w-0 gap-3 flex flex-1 flex-col justify-end">
              {/* Title and Badges */}
              <div className="space-y-1.5">
                <div className="gap-2 flex flex-wrap items-center">
                  <h1 className="text-xl font-bold tracking-tight sm:text-2xl md:text-3xl font-heading text-foreground">{seriesData.title}</h1>
                  {seriesData.year && <span className="text-lg font-normal sm:text-xl font-heading text-grey-vibrant">({seriesData.year})</span>}
                </div>

                {seriesData.originalTitle && seriesData.originalTitle !== seriesData.title && <p className="text-xs font-medium text-grey-vibrant">{seriesData.originalTitle}</p>}

                {/* Metadata Tags */}
                <div className="gap-1.5 pt-0.5 flex flex-wrap items-center">
                  <Badge variant={isContinuing ? "primary" : "secondary"} className={cn("font-semibold text-[10px]", isContinuing && "border-emerald-500/30 bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/20")}>
                    {seriesData.status || "Unknown Status"}
                  </Badge>

                  <Badge variant="outline" className="font-semibold border-border/70 text-[10px]">
                    {isAnime ? "Anime" : "Standard TV"}
                  </Badge>

                  {/* Interactive Series Monitoring Toggle */}
                  <button
                    type="button"
                    onClick={handleToggleSeriesMonitoring}
                    className={cn(
                      "gap-1 rounded-xl px-2 py-0.5 font-semibold inline-flex cursor-pointer items-center border text-[10px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isSeriesMonitored ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20" : "border-border/60 bg-accent/60 text-grey-vibrant hover:bg-accent"
                    )}
                    title={isSeriesMonitored ? "Click to Unmonitor Series" : "Click to Monitor Series"}
                  >
                    {isSeriesMonitored ? <IconBookmark className="size-3 fill-emerald-500 text-emerald-500" /> : <IconBookmarkOff className="size-3" />}
                    <span>{isSeriesMonitored ? "Series Monitored" : "Series Unmonitored"}</span>
                  </button>

                  {seriesData.network && (
                    <Badge variant="secondary" className="font-medium text-[10px] text-grey-vibrant">
                      {seriesData.network}
                    </Badge>
                  )}

                  {seriesData.genres?.map((g: string) => (
                    <Badge key={g} variant="outline" className="border-border/40 text-[10px] text-grey-vibrant/80">
                      {g}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Series Path & Overview */}
              {seriesData.overview && <p className="text-xs leading-relaxed sm:line-clamp-3 line-clamp-2 text-grey-vibrant">{seriesData.overview}</p>}

              {/* Action Toolbar */}
              <div className="gap-2 pt-1 flex flex-wrap items-center justify-between border-t border-border/40">
                <div className="gap-2 flex flex-wrap items-center">
                  <Button variant="primary" size="s" onClick={handleSearchAll} className="h-8 gap-1.5 rounded-xl text-xs font-semibold shadow-xs">
                    <IconSearch className="size-3.5" />
                    <span>{t("searchSeries")}</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="s"
                    onClick={() =>
                      setInteractiveSearchTarget({
                        type: "series",
                        seasonTitle: "Entire Series",
                      })
                    }
                    className="h-8 gap-1.5 rounded-xl border-primary/30 text-xs font-medium text-primary-vibrant hover:bg-primary-vibrant/10"
                  >
                    <IconSearch className="size-3.5" />
                    <span>{t("interactiveSearch")}</span>
                  </Button>

                  <Button variant="outline" size="s" onClick={() => setIsFileManagerOpen(true)} className="h-8 gap-1.5 rounded-xl text-xs font-medium">
                    <IconFolder className="size-3.5 text-blue-500" />
                    <span>{t("manageFiles")}</span>
                  </Button>

                  {borealisHref && (
                    <Link href={borealisHref} className="h-8 gap-1.5 rounded-xl border-input px-3 text-xs font-medium shadow-xs inline-flex items-center border bg-background text-primary-vibrant transition-colors hover:bg-accent">
                      <IconDeviceTv className="size-3.5" />
                      <span>{t("openInBorealis")}</span>
                    </Link>
                  )}
                </div>

                <Button variant="ghost" size="s" onClick={() => setIsDeleteDialogOpen(true)} className="h-8 gap-1.5 rounded-xl text-xs font-medium text-negative-vibrant hover:bg-negative-vibrant/10">
                  <IconTrash className="size-3.5" />
                  <span>{t("deleteSeries")}</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Body: Season Control Hub & Episode Cards */}
      <main className="max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 mx-auto w-full flex-1">
        {/* Modern Elevated Season Control Hub */}
        <div className="gap-4 rounded-3xl p-4 shadow-xs backdrop-blur-xs sm:p-5 flex flex-col border border-border/50 bg-surface/60 ring-1 ring-foreground/5 dark:ring-foreground/10">
          {/* Top Row: Quick-Jumper Dropdown + Navigation Controls + Scrollable Pills */}
          <div className="gap-3 md:flex-row md:items-center flex flex-col">
            {/* Left: Quick-Jumper Dropdown Trigger + Step Previous/Next Buttons */}
            <div className="gap-1.5 flex shrink-0 items-center">
              {/* Season Picker Dropdown Anchor */}
              <div className="relative" ref={seasonPickerRef}>
                <Button
                  variant="outline"
                  size="s"
                  type="button"
                  onClick={() => setIsSeasonPickerOpen((prev) => !prev)}
                  className={cn("h-9 gap-2 rounded-2xl px-3 text-xs font-semibold shadow-xs hover:border-primary/50 border-border/70 bg-background/90 transition-all", isSeasonPickerOpen && "border-primary ring-primary/20 ring-2")}
                  aria-expanded={isSeasonPickerOpen}
                  aria-label={t("selectSeason")}
                >
                  <IconDeviceTv className="size-4 text-primary-vibrant" />
                  <span className="font-bold font-heading">{currentSeasonObj?.seasonNumber === 0 ? "Specials" : `Season ${activeSeason}`}</span>
                  <Badge variant="secondary" className="px-1.5 py-0 font-bold rounded-lg bg-accent font-mono text-[10px]">
                    {currentSeasonDownloaded}/{currentSeasonEpisodes.length}
                  </Badge>
                  <IconChevronDown className={cn("size-3.5 opacity-60 transition-transform duration-200", isSeasonPickerOpen && "rotate-180 text-primary-vibrant opacity-100")} />
                </Button>

                {/* Rich Season Picker Floating Popover */}
                {isSeasonPickerOpen && (
                  <div className="start-0 mt-2 w-80 animate-in rounded-3xl p-3.5 shadow-2xl backdrop-blur-2xl fade-in-0 zoom-in-95 sm:w-96 absolute top-full z-50 border border-border/70 bg-surface/95 text-surface-foreground ring-1 ring-foreground/10 duration-150">
                    {/* Popover Header */}
                    <div className="pb-2.5 flex items-center justify-between border-b border-border/50">
                      <div className="gap-2 flex items-center">
                        <IconLayoutGrid className="size-4 text-primary-vibrant" />
                        <span className="text-xs font-bold font-heading text-foreground">{t("selectSeason")}</span>
                        <Badge variant="secondary" className="px-1.5 py-0 font-mono text-[10px]">
                          {seasonsList.length} total
                        </Badge>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsSeasonPickerOpen(false)}
                        className="p-1 cursor-pointer rounded-lg text-grey-vibrant transition-colors hover:bg-accent hover:text-foreground"
                        aria-label={t("closeSeasonPicker")}
                      >
                        <IconX className="size-3.5" />
                      </button>
                    </div>

                    {/* Quick Search Filter for large season counts */}
                    {seasonsList.length > 5 && (
                      <div className="mt-2.5 relative">
                        <IconSearch className="start-2.5 size-3.5 absolute top-1/2 -translate-y-1/2 text-grey-vibrant" />
                        <Input
                          type="text"
                          placeholder={t("filterSeasonsPlaceholder")}
                          value={seasonSearchQuery}
                          onChange={(e) => setSeasonSearchQuery(e.target.value)}
                          className="h-8 rounded-xl ps-8 text-xs border-border/60 bg-background/50"
                          autoFocus
                        />
                      </div>
                    )}

                    {/* Scrollable Seasons Grid */}
                    <div className="mt-2.5 no-scrollbar max-h-72 space-y-1.5 pe-0.5 overflow-y-auto">
                      {filteredSeasonsList.length === 0 ? (
                        <div className="py-6 text-xs text-center text-grey-vibrant">No seasons match &quot;{seasonSearchQuery}&quot;</div>
                      ) : (
                        <div className="gap-1.5 sm:grid-cols-2 grid grid-cols-1">
                          {filteredSeasonsList.map((s: any) => {
                            const isSel = activeSeason === s.seasonNumber
                            const stats = seasonStatsMap.get(s.seasonNumber) || {
                              total: 0,
                              downloaded: 0,
                              missing: 0,
                              monitored: true,
                            }
                            const isComplete = stats.total > 0 && stats.downloaded === stats.total
                            const isMonitored = s.monitored !== false

                            return (
                              <button
                                key={s.seasonNumber}
                                type="button"
                                onClick={() => {
                                  setActiveSeason(s.seasonNumber)
                                  setIsSeasonPickerOpen(false)
                                  setSeasonSearchQuery("")
                                }}
                                className={cn(
                                  "group rounded-2xl p-2.5 flex cursor-pointer flex-col border text-start transition-all",
                                  isSel ? "border-primary shadow-xs ring-primary/30 bg-primary-vibrant/10 ring-1" : "border-border/50 bg-background/60 hover:border-border hover:bg-accent/40"
                                )}
                              >
                                <div className="gap-1 flex items-center justify-between">
                                  <div className="gap-1.5 flex items-center">
                                    {isMonitored ? (
                                      <IconBookmark className={cn("size-3", isSel ? "fill-primary text-primary-vibrant" : "fill-emerald-500/30 text-emerald-500")} />
                                    ) : (
                                      <IconBookmarkOff className="size-3 text-grey-vibrant opacity-60" />
                                    )}
                                    <span className={cn("text-xs font-semibold font-heading", isSel ? "text-primary-vibrant" : "text-foreground")}>{s.seasonNumber === 0 ? "Specials" : `Season ${s.seasonNumber}`}</span>
                                  </div>
                                  {isSel && <IconCheck className="size-3.5 shrink-0 text-primary-vibrant" />}
                                </div>

                                {/* Mini Progress & Counts */}
                                <div className="mt-2 flex items-center justify-between text-[10px]">
                                  <span className="font-mono text-grey-vibrant">
                                    {stats.downloaded}/{stats.total} eps
                                  </span>
                                  <span className={cn("font-semibold font-mono text-[9px]", isComplete ? "text-emerald-500" : "text-grey-vibrant")}>
                                    {isComplete ? "Complete" : stats.total > 0 ? `${Math.round((stats.downloaded / stats.total) * 100)}%` : "0%"}
                                  </span>
                                </div>

                                {/* Progress bar */}
                                <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-accent/60">
                                  <div
                                    className={cn("h-full rounded-full transition-all", isComplete ? "bg-emerald-500" : isSel ? "bg-primary-vibrant" : "bg-primary-vibrant/70")}
                                    style={{
                                      width: stats.total > 0 ? `${Math.min(100, (stats.downloaded / stats.total) * 100)}%` : "0%",
                                    }}
                                  />
                                </div>
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Prev Season Step Button */}
              <Button
                variant="outline"
                size="s"
                type="button"
                disabled={currentSeasonIndex <= 0}
                onClick={() => {
                  if (currentSeasonIndex > 0) {
                    setActiveSeason(seasonsList[currentSeasonIndex - 1].seasonNumber)
                  }
                }}
                className="size-9 rounded-2xl shadow-xs border-border/70 bg-background/90"
                aria-label={currentSeasonIndex > 0 ? `Previous (${seasonsList[currentSeasonIndex - 1].seasonNumber === 0 ? "Specials" : `Season ${seasonsList[currentSeasonIndex - 1].seasonNumber}`})` : "First Season"}
              >
                <IconChevronLeft className="size-4" />
              </Button>

              {/* Next Season Step Button */}
              <Button
                variant="outline"
                size="s"
                type="button"
                disabled={currentSeasonIndex >= seasonsList.length - 1}
                onClick={() => {
                  if (currentSeasonIndex < seasonsList.length - 1) {
                    setActiveSeason(seasonsList[currentSeasonIndex + 1].seasonNumber)
                  }
                }}
                className="size-9 rounded-2xl shadow-xs border-border/70 bg-background/90"
                aria-label={currentSeasonIndex < seasonsList.length - 1 ? `Next (${seasonsList[currentSeasonIndex + 1].seasonNumber === 0 ? "Specials" : `Season ${seasonsList[currentSeasonIndex + 1].seasonNumber}`})` : "Last Season"}
              >
                <IconChevronRight className="size-4" />
              </Button>
            </div>

            {/* Right / Center: Smooth Horizontal Pill Strip with Arrow Controls */}
            <div className="min-w-0 gap-1 relative flex flex-1 items-center">
              <Button
                variant="ghost"
                size="s"
                type="button"
                onClick={() => scrollPills("left")}
                className="size-8 rounded-xl sm:inline-flex hidden shrink-0 text-grey-vibrant hover:bg-accent hover:text-foreground"
                aria-label={t("scrollSeasonsLeft")}
              >
                <IconChevronLeft className="size-4" />
              </Button>

              {/* Pills Scroll Container */}
              <div
                ref={pillsContainerRef}
                className="no-scrollbar min-w-0 gap-1.5 px-0.5 py-1 flex flex-1 items-center overflow-x-auto scroll-smooth select-none"
                onWheel={(e) => {
                  if (e.deltaY !== 0) {
                    e.currentTarget.scrollLeft += e.deltaY
                  }
                }}
              >
                {seasonsList.map((season: any) => {
                  const isActive = activeSeason === season.seasonNumber
                  const stats = seasonStatsMap.get(season.seasonNumber) || {
                    total: 0,
                    downloaded: 0,
                    missing: 0,
                    monitored: true,
                  }
                  const isMonitored = season.monitored !== false

                  return (
                    <button
                      key={season.seasonNumber}
                      data-season-number={season.seasonNumber}
                      type="button"
                      onClick={() => setActiveSeason(season.seasonNumber)}
                      className={cn(
                        "gap-1.5 rounded-2xl px-3 py-1.5 text-xs font-semibold inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isActive ? "font-bold text-primary-vibrant-foreground shadow-xs ring-primary/30 bg-primary-vibrant ring-2" : "border border-border/40 bg-accent/50 text-grey-vibrant hover:bg-accent hover:text-foreground"
                      )}
                    >
                      {isMonitored ? (
                        <IconBookmark className={cn("size-3.5", isActive ? "fill-primary-foreground text-primary-vibrant-foreground" : "fill-emerald-500/50 text-emerald-500")} />
                      ) : (
                        <IconBookmarkOff className={cn("size-3.5 opacity-60", isActive ? "text-primary-vibrant-foreground" : "text-grey-vibrant")} />
                      )}
                      <span>{season.seasonNumber === 0 ? "Specials" : `Season ${season.seasonNumber}`}</span>
                      <span className={cn("py-0.2 px-1.5 font-bold rounded-full font-mono text-[10px]", isActive ? "bg-primary-vibrant-foreground/20 text-primary-vibrant-foreground" : "bg-background/80 text-grey-vibrant")}>
                        {stats.downloaded}/{stats.total}
                      </span>
                    </button>
                  )
                })}
              </div>

              <Button
                variant="ghost"
                size="s"
                type="button"
                onClick={() => scrollPills("right")}
                className="size-8 rounded-xl sm:inline-flex hidden shrink-0 text-grey-vibrant hover:bg-accent hover:text-foreground"
                aria-label={t("scrollSeasonsRight")}
              >
                <IconChevronRight className="size-4" />
              </Button>
            </div>
          </div>

          {/* Bottom Row: Active Season Stats & Season Action Buttons */}
          <div className="gap-3 pt-3 flex flex-wrap items-center justify-between border-t border-border/40">
            {/* Active Season Information & Breakdown */}
            <div className="gap-2 text-xs flex flex-wrap items-center">
              <div className="gap-1.5 flex items-center">
                <IconDeviceTv className="size-4 text-primary-vibrant" />
                <span className="text-sm font-bold font-heading text-foreground">{currentSeasonObj?.seasonNumber === 0 ? "Specials" : `Season ${activeSeason}`}</span>
                <Badge
                  variant="outline"
                  className={cn("ms-1 py-0.5 font-semibold rounded-lg text-[10px]", isCurrentSeasonMonitored ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-500" : "border-border/60 bg-accent text-grey-vibrant")}
                >
                  {isCurrentSeasonMonitored ? "Monitored" : "Unmonitored"}
                </Badge>
              </div>

              <span className="sm:inline hidden text-grey-vibrant/40">•</span>

              <span className="font-medium text-grey-vibrant">{currentSeasonEpisodes.length} Episodes</span>

              <span className="sm:inline hidden text-grey-vibrant/40">•</span>

              <div className="gap-1.5 text-xs flex items-center font-mono">
                <span className="font-semibold text-emerald-500">{currentSeasonDownloaded} Downloaded</span>
                {currentSeasonMissing > 0 && <span className="font-semibold text-amber-500">({currentSeasonMissing} Missing)</span>}
              </div>
            </div>

            {/* Season-level Action Buttons */}
            {activeSeason !== null && (
              <div className="gap-2 flex flex-wrap items-center">
                {/* Season Monitoring Toggle Button */}
                <Button
                  variant="outline"
                  size="s"
                  onClick={() => handleToggleSeasonMonitoring(activeSeason)}
                  className={cn("h-8 gap-1.5 rounded-xl text-xs font-semibold shadow-2xs", isCurrentSeasonMonitored ? "border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10" : "border-border/60 text-grey-vibrant hover:bg-accent")}
                  aria-label={isCurrentSeasonMonitored ? `Unmonitor Season ${activeSeason}` : `Monitor Season ${activeSeason}`}
                >
                  {isCurrentSeasonMonitored ? <IconBookmark className="size-3.5 fill-emerald-500 text-emerald-500" /> : <IconBookmarkOff className="size-3.5" />}
                  <span>{isCurrentSeasonMonitored ? `Season ${activeSeason === 0 ? "Specials" : activeSeason} Monitored` : `Season ${activeSeason === 0 ? "Specials" : activeSeason} Unmonitored`}</span>
                </Button>

                <Button
                  variant="outline"
                  size="s"
                  onClick={() =>
                    setInteractiveSearchTarget({
                      type: "season",
                      seasonNumber: activeSeason,
                      seasonTitle: activeSeason === 0 ? "Specials" : `Season ${activeSeason}`,
                    })
                  }
                  className="h-8 gap-1.5 rounded-xl border-primary/30 text-xs font-semibold shadow-2xs text-primary-vibrant hover:bg-primary-vibrant/10"
                >
                  <IconSearch className="size-3.5" />
                  <span>Interactive {activeSeason === 0 ? "Specials" : `Season ${activeSeason}`} Search</span>
                </Button>

                <Button variant="outline" size="s" onClick={() => handleSearchSeason(activeSeason)} className="h-8 gap-1.5 rounded-xl text-xs font-semibold shadow-2xs">
                  <IconSparkles className="size-3.5 text-amber-500" />
                  <span>Auto Search {activeSeason === 0 ? "Specials" : `Season ${activeSeason}`}</span>
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Episodes List View */}
        <section aria-labelledby="episodes-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="episodes-heading" className="gap-2 text-sm font-semibold tracking-wide flex items-center font-heading text-foreground">
              <IconDeviceTv className="size-4 text-primary-vibrant" />
              <span>Season {activeSeason} Episodes</span>
              <span className="text-xs font-normal font-mono text-grey-vibrant">({currentSeasonEpisodes.length})</span>
            </h2>
          </div>

          {currentSeasonEpisodes.length === 0 ? (
            <div className="rounded-2xl p-10 text-xs border border-dashed border-border/60 text-center text-grey-vibrant">No episodes recorded for Season {activeSeason}.</div>
          ) : (
            <div className="gap-2 flex flex-col">
              {currentSeasonEpisodes.map((ep) => {
                const epFile = ep.episodeFileId ? fileMap.get(ep.episodeFileId) : null
                const mediaInfo = epFile?.mediaInfo
                const hasFile = ep.hasFile || !!epFile
                const isExpanded = expandedEpisodeId === ep.id
                const formattedDate = formatDate(ep.airDateUtc)
                const hasOverview = Boolean(ep.overview && ep.overview.trim().length > 0)
                const isEpMonitored = ep.monitored !== false

                return (
                  <div
                    key={ep.id}
                    className={cn(
                      "rounded-2xl px-3.5 py-2.5 shadow-xs flex flex-col border border-border/40 bg-surface/70 ring-1 ring-foreground/5 transition-all dark:ring-foreground/10",
                      isExpanded ? "border-primary/40 bg-surface shadow-sm" : "hover:border-border/60 hover:bg-surface"
                    )}
                  >
                    {/* Main Row */}
                    <div className="gap-3 flex flex-wrap items-center justify-between">
                      {/* Left: Monitor Button + Episode Number + Title + Overview Preview */}
                      <div className="min-w-0 gap-2.5 flex flex-1 items-center">
                        {/* Interactive Episode Monitoring Toggle */}
                        <Button
                          variant="ghost"
                          size="s"
                          aria-label={isEpMonitored ? "Unmonitor Episode" : "Monitor Episode"}
                          onClick={() => handleToggleEpisodeMonitoring(ep)}
                          className={cn("size-7 p-0 shrink-0 rounded-lg transition-colors", isEpMonitored ? "text-emerald-500 hover:bg-emerald-500/10 hover:text-emerald-400" : "text-grey-vibrant/40 hover:bg-accent hover:text-grey-vibrant")}
                        >
                          {isEpMonitored ? <IconBookmark className="size-4 fill-emerald-500 text-emerald-500" /> : <IconBookmarkOff className="size-4" />}
                        </Button>

                        {/* Number Badge */}
                        <div className="size-7 text-xs font-bold flex shrink-0 items-center justify-center rounded-lg bg-primary-vibrant/10 font-heading text-primary-vibrant">{String(ep.episodeNumber).padStart(2, "0")}</div>

                        {/* Title & Overview snippet */}
                        <div className="min-w-0 flex flex-1 flex-col">
                          <div className="gap-2 flex items-center">
                            <span className="text-xs font-semibold sm:text-sm truncate text-foreground">{ep.title || `Episode ${ep.episodeNumber}`}</span>
                            {!isEpMonitored && (
                              <Badge variant="outline" className="px-1 py-0 border-border/60 text-[9px] text-grey-vibrant">
                                Unmonitored
                              </Badge>
                            )}
                          </div>
                          {ep.overview && <p className="mt-0.5 line-clamp-1 text-[11px] text-grey-vibrant">{ep.overview}</p>}
                        </div>
                      </div>

                      {/* Center-Right: Air Date + Specs + File Size */}
                      <div className="gap-3 text-xs flex flex-wrap items-center">
                        {/* Air Date */}
                        <span className="font-mono text-[11px] whitespace-nowrap text-grey-vibrant">{formattedDate}</span>

                        {/* Quality & Specs Pills */}
                        {hasFile ? (
                          <div className="gap-1.5 flex flex-wrap items-center">
                            <Badge variant="secondary" className="border-emerald-500/30 bg-emerald-500/15 px-2 py-0 font-semibold text-emerald-500 border font-mono text-[10px]">
                              {epFile?.quality?.quality?.name || "Downloaded"}
                            </Badge>
                            {mediaInfo?.videoCodec && <span className="px-1.5 py-0.5 rounded-md bg-accent/60 font-mono text-[10px] text-grey-vibrant">{mediaInfo.videoCodec}</span>}
                            {mediaInfo?.audioChannels && <span className="px-1.5 py-0.5 rounded-md bg-accent/60 font-mono text-[10px] text-grey-vibrant">{mediaInfo.audioChannels}ch</span>}
                          </div>
                        ) : (
                          <Badge variant="outline" className="border-primary/25 px-2 py-0 font-semibold bg-primary-vibrant/10 text-[10px] text-primary-vibrant">
                            Missing
                          </Badge>
                        )}

                        {/* File Size */}
                        <span className="min-w-[55px] text-end font-mono text-[11px] text-grey-vibrant">{formatBytes(epFile?.size)}</span>

                        {/* Actions */}
                        <div className="gap-1 flex items-center">
                          <Button
                            variant="ghost"
                            size="s"
                            aria-label={t("interactiveSearchEpisode")}
                            onClick={() =>
                              setInteractiveSearchTarget({
                                type: "episode",
                                seasonNumber: ep.seasonNumber,
                                episodeId: ep.id,
                                episodeTitle: ep.title || `Episode ${ep.episodeNumber}`,
                              })
                            }
                            className="size-7 p-0 rounded-lg text-grey-vibrant hover:bg-primary-vibrant/10 hover:text-primary-vibrant"
                          >
                            <IconSearch className="size-3.5" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="s"
                            aria-label={t("automaticSearchEpisode")}
                            onClick={async () => {
                              try {
                                await elysia.servarr.sonarr.command.post({
                                  name: "EpisodeSearch",
                                  episodeIds: [ep.id],
                                })
                                toast.success(`Search triggered for ${ep.title}`)
                              } catch (err: any) {
                                toast.error("Search failed", {
                                  description: err.message,
                                })
                              }
                            }}
                            className="size-7 p-0 rounded-lg text-grey-vibrant hover:bg-primary-vibrant/10 hover:text-primary-vibrant"
                          >
                            <IconSparkles className="size-3.5" />
                          </Button>

                          {/* Expand details button */}
                          <Button
                            variant="ghost"
                            size="s"
                            aria-label={isExpanded ? "Hide Details" : "Show Details"}
                            onClick={() => setExpandedEpisodeId(isExpanded ? null : ep.id)}
                            className="size-7 p-0 rounded-lg text-grey-vibrant hover:text-foreground"
                          >
                            <IconChevronDown className={cn("size-3.5 transition-transform duration-200", isExpanded && "rotate-180")} />
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Expandable Episode Details Pane */}
                    {isExpanded && (
                      <div className="mt-3 space-y-2.5 pt-3 text-xs border-t border-border/30">
                        {hasOverview && (
                          <div className="space-y-1">
                            <div className="gap-1.5 font-bold tracking-wider flex items-center text-[10px] text-grey-vibrant uppercase">
                              <IconFileText className="size-3 text-primary-vibrant" />
                              <span>{t("synopsis")}</span>
                            </div>
                            <p className="text-xs leading-relaxed text-grey-vibrant/90 select-text">{ep.overview}</p>
                          </div>
                        )}

                        {epFile && (
                          <div className="gap-2 pt-1 sm:grid-cols-2 grid grid-cols-1 border-t border-border/20 font-mono text-[11px]">
                            <div>
                              <span className="block text-[10px] text-grey-vibrant/70">{t("filePath")}</span>
                              <span className="break-all text-foreground">{epFile.path || epFile.relativePath || "—"}</span>
                            </div>
                            <div>
                              <span className="block text-[10px] text-grey-vibrant/70">{t("mediaInfo")}</span>
                              <span className="text-foreground">
                                {mediaInfo?.resolution || "—"} • {mediaInfo?.videoCodec || "—"} • {mediaInfo?.audioCodec || "—"} ({mediaInfo?.audioChannels || "—"}ch)
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </main>

      {/* Sub-modals */}
      {interactiveSearchTarget && (
        <ServarrInteractiveSearchDialog
          open={!!interactiveSearchTarget}
          onClose={() => setInteractiveSearchTarget(null)}
          provider="SONARR"
          mediaId={seriesId}
          mediaTitle={seriesData.title}
          seasonNumber={interactiveSearchTarget.seasonNumber}
          seasonTitle={interactiveSearchTarget.seasonTitle}
          episodeId={interactiveSearchTarget.episodeId}
          episodeTitle={interactiveSearchTarget.episodeTitle}
        />
      )}

      <ServarrFileManagerDialog open={isFileManagerOpen} onClose={() => setIsFileManagerOpen(false)} provider="SONARR" mediaId={seriesId} mediaTitle={seriesData.title} onFilesChanged={() => fetchSeries(true)} />

      <ServarrDeleteMediaDialog
        open={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        provider="SONARR"
        mediaId={seriesId}
        mediaTitle={seriesData.title}
        path={seriesData.path}
        fileCount={files.length}
        onDeleted={() => router.push("/borealis/servarr/sonarr/series")}
      />

      {/* Edit Series Dialog (Sonarr v5 fields) */}
      <Dialog open={isEditOpen} onOpenChange={(o) => !o && setIsEditOpen(false)} className="p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Series — {seriesData.title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs">{t("monitored")}</Label>
            <Switch checked={editForm.monitored} onChange={(v) => setEditForm((prev) => ({ ...prev, monitored: v }))} />
          </div>

          <div className="flex items-center justify-between">
            <Label className="text-xs">{t("useSeasonFolder")}</Label>
            <Switch checked={editForm.seasonFolder} onChange={(v) => setEditForm((prev) => ({ ...prev, seasonFolder: v }))} />
          </div>

          {qualityProfiles.length > 0 && (
            <div className="space-y-1.5">
              <Label className="text-xs">{t("qualityProfile")}</Label>
              <Select
                value={String(editForm.qualityProfileId)}
                onValueChange={(v) =>
                  setEditForm((prev) => ({
                    ...prev,
                    qualityProfileId: Number(v),
                  }))
                }
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {qualityProfiles.map((qp) => (
                    <SelectItem key={qp.id} id={String(qp.id)}>
                      {qp.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs">{t("seriesType")}</Label>
            <Select value={editForm.seriesType} onValueChange={(v) => setEditForm((prev) => ({ ...prev, seriesType: String(v) }))}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem id="standard">{t("standard")}</SelectItem>
                <SelectItem id="daily">{t("daily")}</SelectItem>
                <SelectItem id="anime">{t("anime")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">{t("monitorNewSeasons")}</Label>
            <Select value={editForm.monitorNewItems} onValueChange={(v) => setEditForm((prev) => ({ ...prev, monitorNewItems: String(v) }))}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem id="all">{t("all")}</SelectItem>
                <SelectItem id="none">{t("none")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">{t("path")}</Label>
            <Input value={editForm.path} onChange={(e) => setEditForm((prev) => ({ ...prev, path: e.target.value }))} className="h-9 text-xs font-mono" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" size="s" onClick={() => setIsEditOpen(false)}>
            Cancel
          </Button>
          <Button size="s" disabled={isSavingEdit} onClick={handleSaveEdit}>
            {isSavingEdit ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  )
}
