"use client"

import React, { useState, useEffect } from "react"
import { Button } from "@NamelessLiberty/hephaestus"
import { Badge } from "@NamelessLiberty/hephaestus"
import { Spinner } from "@NamelessLiberty/hephaestus"
import {
  IconSearch,
  IconSparkles,
  IconFilePencil,
  IconFolder,
  IconTrash,
  IconArrowLeft,
  IconFileCheck,
  IconMovie,
  IconPhotoOff,
  IconClock,
  IconVideo,
  IconFolderOpen,
  IconBookmark,
  IconBookmarkOff,
  IconExternalLink,
  IconUsers,
  IconFiles,
  IconTags,
  IconHistory,
  IconEdit,
  IconDeviceTv,
} from "@NamelessLiberty/hephaestus/icons"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@NamelessLiberty/hephaestus"
import { Dialog, DialogFooter, DialogHeader, DialogTitle } from "@NamelessLiberty/hephaestus"
import { Input } from "@NamelessLiberty/hephaestus"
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

export interface ServarrMovieDetailViewProps {
  movieId: number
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

export function ServarrMovieDetailView({ movieId }: ServarrMovieDetailViewProps) {
  const t = useTranslations("borealis.servarr")
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [movieData, setMovieData] = useState<any>(null)
  const [files, setFiles] = useState<any[]>([])
  const [posterError, setPosterError] = useState(false)
  const [bannerError, setBannerError] = useState(false)

  // Dialog States
  const [isInteractiveSearchOpen, setIsInteractiveSearchOpen] = useState(false)
  const [isRenameOpen, setIsRenameOpen] = useState(false)
  const [isFileManagerOpen, setIsFileManagerOpen] = useState(false)
  const [isManualImportOpen, setIsManualImportOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)

  // Extended Radarr Metadata
  const [borealisHref, setBorealisHref] = useState<string | null>(null)
  const [credits, setCredits] = useState<any[]>([])
  const [extraFiles, setExtraFiles] = useState<any[]>([])
  const [altTitles, setAltTitles] = useState<any[]>([])
  const [movieHistory, setMovieHistory] = useState<any[]>([])
  const [qualityProfiles, setQualityProfiles] = useState<{ id: number; name: string }[]>([])
  const [editForm, setEditForm] = useState<{
    monitored: boolean
    qualityProfileId: number
    minimumAvailability: string
    path: string
  }>({
    monitored: true,
    qualityProfileId: 1,
    minimumAvailability: "released",
    path: "",
  })
  const [isSavingEdit, setIsSavingEdit] = useState(false)

  const inFlightRef = React.useRef(false)
  const lastFetchedIdRef = React.useRef<number | null>(null)

  const fetchMovie = React.useCallback(
    async (force = false) => {
      if (!force && inFlightRef.current) return
      inFlightRef.current = true
      setIsLoading(true)
      try {
        const res = (await dedupGet(`servarr:radarr:movie:${movieId}`, () => elysia.servarr.radarr.movies({ id: movieId }).get(), { force, ttlMs: 3000 })) as any
        if (res?.data?.success && res.data.movie) {
          setMovieData(res.data.movie)
          setFiles(res.data.files || [])
        } else {
          toast.error("Failed to load movie details", {
            description: res?.data?.message || "Unknown error",
          })
        }
      } catch (err: any) {
        toast.error("Error loading movie", { description: err.message })
      } finally {
        setIsLoading(false)
        inFlightRef.current = false
      }
    },
    [movieId]
  )

  const fetchExtended = React.useCallback(
    async (movie: any) => {
      if (!movie) return
      setEditForm({
        monitored: Boolean(movie.monitored),
        qualityProfileId: Number(movie.qualityProfileId || 1),
        minimumAvailability: movie.minimumAvailability || "released",
        path: movie.path || "",
      })
      const params = new URLSearchParams()
      if (movie.tmdbId) params.set("tmdbId", String(movie.tmdbId))
      if (movie.imdbId) params.set("imdbId", String(movie.imdbId))
      if (movie.title) params.set("title", String(movie.title))

      const [linkRes, credRes, extraRes, altRes, histRes, qpRes] = await Promise.all([
        servarrRequest<{ href: string | null }>("radarr", `/borealis-link?${params.toString()}`),
        servarrRequest<any[]>("radarr", `/credits?movieId=${movieId}`),
        servarrRequest<any[]>("radarr", `/extrafiles?movieId=${movieId}`),
        servarrRequest<any[]>("radarr", `/alttitles?movieId=${movieId}`),
        servarrRequest<any[]>("radarr", `/history/movie/${movieId}`),
        servarrRequest<{ id: number; name: string }[]>("radarr", "/rules/qualityprofile"),
      ])

      if (linkRes.ok && linkRes.data?.href) setBorealisHref(linkRes.data.href)
      if (credRes.ok && Array.isArray(credRes.data)) setCredits(credRes.data)
      if (extraRes.ok && Array.isArray(extraRes.data)) setExtraFiles(extraRes.data)
      if (altRes.ok && Array.isArray(altRes.data)) setAltTitles(altRes.data)
      if (histRes.ok && Array.isArray(histRes.data)) setMovieHistory(histRes.data)
      if (qpRes.ok && Array.isArray(qpRes.data)) setQualityProfiles(qpRes.data)
    },
    [movieId]
  )

  useEffect(() => {
    if (lastFetchedIdRef.current === movieId) return
    lastFetchedIdRef.current = movieId
    fetchMovie()
  }, [movieId, fetchMovie])

  useEffect(() => {
    if (movieData?.id) {
      void fetchExtended(movieData)
    }
  }, [movieData?.id, fetchExtended])

  useServarrRealtime({
    app: "radarr",
    topics: ["movie", "moviefile", "command", "queue"],
    onSync: () => {
      invalidateDedup(`servarr:radarr:movie:${movieId}`)
      void fetchMovie(true)
    },
    fallbackPollMs: 45_000,
  })

  const handleSaveEdit = async () => {
    if (!movieData) return
    setIsSavingEdit(true)
    try {
      const res = await elysia.servarr.radarr.movies({ id: movieId }).put({
        ...movieData,
        monitored: editForm.monitored,
        qualityProfileId: editForm.qualityProfileId,
        minimumAvailability: editForm.minimumAvailability,
        path: editForm.path,
      })
      if (res?.data?.success) {
        toast.success("Movie settings saved")
        setIsEditOpen(false)
        invalidateDedup(`servarr:radarr:movie:${movieId}`)
        await fetchMovie(true)
      } else {
        toast.error(res?.data?.message || "Failed to update movie")
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update movie")
    } finally {
      setIsSavingEdit(false)
    }
  }

  const handleToggleMovieMonitoring = async () => {
    if (!movieData) return
    const newMonitored = !movieData.monitored
    setMovieData((prev: any) => ({ ...prev, monitored: newMonitored }))

    try {
      const res = await elysia.servarr.radarr.movies({ id: movieId }).put({
        ...movieData,
        monitored: newMonitored,
      })
      if (res?.data?.success) {
        toast.success(`Movie monitoring ${newMonitored ? "enabled" : "disabled"}`)
      } else {
        toast.error("Failed to update movie monitoring", {
          description: res?.data?.message || "Unknown error",
        })
        setMovieData((prev: any) => ({ ...prev, monitored: !newMonitored }))
      }
    } catch (err: any) {
      toast.error("Failed to update movie monitoring", {
        description: err.message,
      })
      setMovieData((prev: any) => ({ ...prev, monitored: !newMonitored }))
    }
  }

  const handleSearchMovie = async () => {
    try {
      await elysia.servarr.radarr.command.post({
        name: "MoviesSearch",
        movieIds: [movieId],
      })
      toast.success(`Automatic search started for ${movieData?.title}`)
    } catch (err: any) {
      toast.error("Search request failed", { description: err.message })
    }
  }

  if (isLoading) {
    return (
      <div className="gap-3 flex min-h-[60vh] flex-col items-center justify-center text-grey-vibrant">
        <Spinner className="size-8 text-primary-vibrant" />
        <span className="text-xs font-medium">{t("loadingMovie")}</span>
      </div>
    )
  }

  if (!movieData) {
    return (
      <div className="mt-8 max-w-4xl rounded-3xl p-12 mx-auto border border-dashed border-border/60 text-center text-grey-vibrant">
        <IconMovie className="mb-3 size-12 mx-auto opacity-40" />
        <p className="text-sm font-semibold text-foreground">{t("movieNotFound")}</p>
        <p className="mt-1 text-xs text-grey-vibrant">{t("movieNotFoundDesc")}</p>
        <Link href="/borealis/servarr/radarr/movies">
          <Button variant="outline" size="s" className="mt-4 gap-2 rounded-xl">
            <IconArrowLeft className="size-4" /> Return to Movies List
          </Button>
        </Link>
      </div>
    )
  }

  const poster = movieData.images?.find((img: any) => img.coverType === "poster")?.remoteUrl || movieData.images?.find((img: any) => img.coverType === "poster")?.url
  const fanart = movieData.images?.find((img: any) => img.coverType === "fanart")?.remoteUrl || movieData.images?.find((img: any) => img.coverType === "fanart")?.url

  const movieFile = movieData.movieFile || (files.length > 0 ? files[0] : null)
  const mediaInfo = movieFile?.mediaInfo
  const hasFile = movieData.hasFile || !!movieFile
  const isMovieMonitored = movieData.monitored !== false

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
              href="/borealis/servarr/radarr/movies"
              className="gap-1.5 px-3 py-1.5 text-xs font-semibold shadow-xs backdrop-blur-md inline-flex items-center rounded-full border border-border/40 bg-background/80 text-foreground transition-colors hover:bg-background hover:text-primary-vibrant"
            >
              <IconArrowLeft className="size-3.5" />
              <span>{t("backToMovies")}</span>
            </Link>
          </div>
        </div>

        {/* Hero Content Container */}
        <div className="max-w-7xl px-4 sm:px-6 lg:px-8 mx-auto">
          <div className="-mt-16 pb-4 sm:-mt-20 relative">
            <div className="gap-4 sm:flex-row sm:items-end flex flex-col">
              {/* Floating Poster */}
              <div className="w-28 rounded-2xl sm:w-36 md:w-44 relative aspect-[2/3] shrink-0 overflow-hidden border-2 border-background/90 bg-accent shadow-lg">
                {poster && !posterError ? (
                  <img src={poster} alt={movieData.title} onError={() => setPosterError(true)} className="h-full w-full object-cover" />
                ) : (
                  <div className="gap-2 p-4 flex h-full w-full flex-col items-center justify-center text-grey-vibrant/60">
                    <IconPhotoOff className="size-8" aria-hidden="true" />
                    <span className="font-medium text-center text-[10px]">{t("noImage")}</span>
                  </div>
                )}
              </div>

              {/* Right Column: Title + Metadata + Action Buttons */}
              <div className="min-w-0 gap-2.5 flex flex-1 flex-col">
                {/* Badges & Tags */}
                <div className="gap-1.5 flex flex-wrap items-center">
                  {/* Interactive Movie Monitoring Toggle Badge */}
                  <button
                    type="button"
                    onClick={handleToggleMovieMonitoring}
                    className={cn(
                      "gap-1 px-2 py-0.5 font-bold tracking-wider inline-flex cursor-pointer items-center rounded-lg border text-[10px] uppercase transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isMovieMonitored ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25" : "border-border/60 bg-accent text-grey-vibrant hover:bg-accent/80 hover:text-foreground"
                    )}
                    title={`Click to ${isMovieMonitored ? "unmonitor" : "monitor"} movie`}
                  >
                    {isMovieMonitored ? <IconBookmark className="size-3 fill-emerald-500 text-emerald-500" /> : <IconBookmarkOff className="size-3 text-grey-vibrant" />}
                    <span>{isMovieMonitored ? "Monitored" : "Unmonitored"}</span>
                  </button>

                  <Badge
                    variant="outline"
                    className={cn("px-2 py-0.5 font-bold tracking-wider text-[10px] uppercase", hasFile ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-500" : "border-primary/30 bg-primary-vibrant/10 text-primary-vibrant")}
                  >
                    {hasFile ? "Downloaded" : "Wanted"}
                  </Badge>

                  {movieData.studio && (
                    <Badge variant="secondary" className="px-2 py-0.5 font-medium text-[10px]">
                      {movieData.studio}
                    </Badge>
                  )}

                  {movieData.year && <span className="text-xs font-semibold text-grey-vibrant">{movieData.year}</span>}

                  {movieData.runtime > 0 && (
                    <span className="gap-1 text-xs flex items-center text-grey-vibrant">
                      <IconClock className="size-3 opacity-70" />
                      <span>
                        {Math.floor(movieData.runtime / 60)}h {movieData.runtime % 60}m
                      </span>
                    </span>
                  )}
                </div>

                {/* Main Title */}
                <div>
                  <h1 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl font-heading text-foreground">{movieData.title}</h1>
                  {movieData.originalTitle && movieData.originalTitle !== movieData.title && <p className="font-japanese mt-0.5 text-xs text-grey-vibrant/80">{movieData.originalTitle}</p>}
                </div>

                {/* Overview Synopsis */}
                {movieData.overview && <p className="max-w-4xl text-xs leading-relaxed sm:text-sm line-clamp-3 text-grey-vibrant select-text">{movieData.overview}</p>}

                {/* Metadata Chips */}
                <div className="gap-2 pt-0.5 flex flex-wrap items-center">
                  <div className="gap-1.5 rounded-xl px-2.5 py-1 text-xs inline-flex items-center border border-border/40 bg-accent/40 text-grey-vibrant">
                    <span className="font-semibold text-[10px] text-grey-vibrant/70 uppercase">{t("path")}</span>
                    <span className="font-medium sm:max-w-xs max-w-[200px] truncate font-mono text-foreground">{movieData.path || "—"}</span>
                  </div>

                  <div className="gap-1.5 rounded-xl px-2.5 py-1 text-xs inline-flex items-center border border-border/40 bg-accent/40 text-grey-vibrant">
                    <span className="font-semibold text-[10px] text-grey-vibrant/70 uppercase">{t("profile")}</span>
                    <span className="font-medium text-foreground">Profile #{movieData.qualityProfileId || 1}</span>
                  </div>

                  <div className="gap-1.5 rounded-xl px-2.5 py-1 text-xs inline-flex items-center border border-border/40 bg-accent/40 text-grey-vibrant">
                    <span className="font-semibold text-[10px] text-grey-vibrant/70 uppercase">{t("diskSize")}</span>
                    <span className="font-medium font-mono text-foreground">{formatBytes(movieData.sizeOnDisk || movieFile?.size)}</span>
                  </div>
                </div>

                {/* Action Buttons Toolbar */}
                <div className="gap-2 pt-2 flex flex-wrap items-center">
                  <Button variant="primary" size="s" onClick={handleSearchMovie} className="h-8 gap-1.5 rounded-xl text-xs font-semibold shadow-xs">
                    <IconSparkles className="size-3.5" />
                    <span>{t("autoSearch")}</span>
                  </Button>

                  <Button variant="outline" size="s" onClick={() => setIsInteractiveSearchOpen(true)} className="h-8 gap-1.5 rounded-xl text-xs font-medium">
                    <IconSearch className="size-3.5 text-primary-vibrant" />
                    <span>{t("interactiveSearch")}</span>
                  </Button>

                  <Button variant="outline" size="s" onClick={() => setIsFileManagerOpen(true)} className="h-8 gap-1.5 rounded-xl text-xs font-medium">
                    <IconFolder className="size-3.5" />
                    <span>{t("manageFiles")}</span>
                  </Button>

                  {borealisHref && (
                    <Link href={borealisHref} className="h-8 gap-1.5 rounded-xl border-input px-3 text-xs font-medium shadow-xs inline-flex items-center border bg-background text-primary-vibrant transition-colors hover:bg-accent">
                      <IconDeviceTv className="size-3.5" />
                      <span>{t("openInBorealis")}</span>
                    </Link>
                  )}

                  <Button variant="ghost" size="s" onClick={() => setIsDeleteDialogOpen(true)} className="h-8 gap-1.5 rounded-xl text-xs font-medium ms-auto text-negative-vibrant hover:bg-negative-vibrant/10">
                    <IconTrash className="size-3.5" />
                    <span>{t("deleteMovie")}</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Body: Media File & Stream Specifications */}
      <main className="max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 mx-auto w-full flex-1">
        {movieFile ? (
          <div className="space-y-5 rounded-3xl p-6 shadow-xs md:p-8 border border-border/40 bg-surface text-surface-foreground ring-1 ring-foreground/5 dark:ring-foreground/10">
            <div className="pb-3 flex items-center justify-between border-b border-border/40">
              <h3 className="gap-2 text-sm font-semibold tracking-wide flex items-center font-heading text-foreground">
                <IconVideo className="size-4 text-primary-vibrant" />
                <span>{t("mediaFileSpecs")}</span>
              </h3>
              <Badge variant="secondary" className="border-emerald-500/30 bg-emerald-500/15 text-emerald-500 border font-mono text-[10px]">
                {movieFile.quality?.quality?.name || "Standard Quality"}
              </Badge>
            </div>

            <div className="gap-4 text-xs sm:grid-cols-4 grid grid-cols-2 font-mono">
              <div className="space-y-1 rounded-2xl p-3.5 border border-border/40 bg-accent/30">
                <span className="font-bold block font-sans text-[10px] text-grey-vibrant/70 uppercase">{t("resolution")}</span>
                <span className="text-sm font-semibold text-foreground">{mediaInfo?.resolution || "—"}</span>
              </div>

              <div className="space-y-1 rounded-2xl p-3.5 border border-border/40 bg-accent/30">
                <span className="font-bold block font-sans text-[10px] text-grey-vibrant/70 uppercase">{t("videoCodec")}</span>
                <span className="text-sm font-semibold text-foreground">{mediaInfo?.videoCodec || "—"}</span>
              </div>

              <div className="space-y-1 rounded-2xl p-3.5 border border-border/40 bg-accent/30">
                <span className="font-bold block font-sans text-[10px] text-grey-vibrant/70 uppercase">{t("audioChannels")}</span>
                <span className="text-sm font-semibold text-foreground">{mediaInfo?.audioChannels ? `${mediaInfo.audioChannels} Channels` : "—"}</span>
              </div>

              <div className="space-y-1 rounded-2xl p-3.5 border border-border/40 bg-accent/30">
                <span className="font-bold block font-sans text-[10px] text-grey-vibrant/70 uppercase">{t("fileSize")}</span>
                <span className="text-sm font-semibold text-foreground">{formatBytes(movieFile.size)}</span>
              </div>
            </div>

            {/* Path details */}
            <div className="space-y-1 rounded-2xl p-3.5 border border-border/40 bg-accent/20">
              <span className="gap-1.5 font-bold block flex items-center text-[10px] text-grey-vibrant/70 uppercase">
                <IconFolderOpen className="size-3.5 text-primary-vibrant" />
                <span>{t("diskFilePath")}</span>
              </span>
              <p className="text-xs font-mono break-all text-foreground select-text">{movieFile.path || movieFile.relativePath || movieData.path || "—"}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3 rounded-3xl p-12 text-xs border border-dashed border-border/60 text-center text-grey-vibrant">
            <IconMovie className="size-10 mx-auto text-grey-vibrant opacity-40" />
            <p className="text-sm font-medium text-foreground">{t("noMovieFile")}</p>
            <p className="max-w-md mx-auto text-grey-vibrant">{t("noMovieFileDesc")}</p>
            <div className="gap-2 pt-2 flex justify-center">
              <Button variant="primary" size="s" onClick={handleSearchMovie} className="gap-2 rounded-xl text-xs font-semibold shadow-xs">
                <IconSparkles className="size-3.5" /> Auto Search Release
              </Button>
              <Button variant="outline" size="s" onClick={() => setIsInteractiveSearchOpen(true)} className="gap-2 rounded-xl text-xs font-medium">
                <IconSearch className="size-3.5 text-primary-vibrant" /> {t("interactiveSearch")}
              </Button>
            </div>
          </div>
        )}

        {/* Extended Radarr Metadata Tabs */}
        <Tabs defaultSelectedKey="credits" className="w-full">
          <TabsList className="h-9 rounded-xl">
            <TabsTrigger id="credits" className="gap-1.5 text-xs">
              <IconUsers className="size-3.5" />
              <span>Credits ({credits.length})</span>
            </TabsTrigger>
            <TabsTrigger id="extrafiles" className="gap-1.5 text-xs">
              <IconFiles className="size-3.5" />
              <span>Extra Files ({extraFiles.length})</span>
            </TabsTrigger>
            <TabsTrigger id="alttitles" className="gap-1.5 text-xs">
              <IconTags className="size-3.5" />
              <span>Alt Titles ({altTitles.length})</span>
            </TabsTrigger>
            <TabsTrigger id="history" className="gap-1.5 text-xs">
              <IconHistory className="size-3.5" />
              <span>History ({movieHistory.length})</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent id="credits" className="mt-4">
            {credits.length === 0 ? (
              <p className="rounded-2xl p-6 text-xs border border-border/40 bg-surface text-center text-grey-vibrant">{t("noCredits")}</p>
            ) : (
              <div className="gap-3 sm:grid-cols-2 lg:grid-cols-3 grid grid-cols-1">
                {credits.slice(0, 24).map((c, idx) => (
                  <div key={c.id ?? `${c.personName}-${idx}`} className="rounded-2xl p-3 text-xs flex items-center justify-between border border-border/40 bg-surface">
                    <div className="min-w-0">
                      <p className="font-semibold truncate text-foreground">{c.personName}</p>
                      <p className="truncate text-[11px] text-grey-vibrant">{c.character || c.job || c.type}</p>
                    </div>
                    <Badge variant="outline" className="ms-2 shrink-0 text-[10px]">
                      {c.type || "cast"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent id="extrafiles" className="mt-4">
            {extraFiles.length === 0 ? (
              <p className="rounded-2xl p-6 text-xs border border-border/40 bg-surface text-center text-grey-vibrant">No extra files (subtitles, metadata, other) indexed.</p>
            ) : (
              <div className="space-y-2 rounded-2xl p-4 border border-border/40 bg-surface">
                {extraFiles.map((ef) => (
                  <div key={ef.id ?? ef.relativePath} className="pb-2 text-xs last:pb-0 flex items-center justify-between border-b border-border/30 last:border-0">
                    <span className="truncate font-mono text-foreground">{ef.relativePath}</span>
                    <Badge variant="outline" className="ms-2 shrink-0 text-[10px]">
                      {ef.type || ef.extension}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent id="alttitles" className="mt-4">
            {altTitles.length === 0 ? (
              <p className="rounded-2xl p-6 text-xs border border-border/40 bg-surface text-center text-grey-vibrant">{t("noAltTitles")}</p>
            ) : (
              <div className="gap-2 rounded-2xl p-4 flex flex-wrap border border-border/40 bg-surface">
                {altTitles.map((at) => (
                  <Badge key={at.id ?? at.title} variant="secondary" className="text-xs">
                    {at.title}
                    {at.language?.name ? ` (${at.language.name})` : ""}
                  </Badge>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent id="history" className="mt-4">
            {movieHistory.length === 0 ? (
              <p className="rounded-2xl p-6 text-xs border border-border/40 bg-surface text-center text-grey-vibrant">{t("noMovieHistory")}</p>
            ) : (
              <div className="rounded-2xl overflow-x-auto border border-border/40 bg-surface">
                <table className="text-xs w-full text-start">
                  <thead>
                    <tr className="border-b border-border/40 bg-accent/40 text-grey-vibrant">
                      <th className="p-3 text-start">{t("event")}</th>
                      <th className="p-3 text-start">{t("sourceTitle")}</th>
                      <th className="p-3 text-start">{t("quality")}</th>
                      <th className="p-3 text-start">{t("date")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/30">
                    {movieHistory.map((h) => (
                      <tr key={h.id}>
                        <td className="p-3 font-medium text-foreground">{h.eventType}</td>
                        <td className="max-w-xs p-3 truncate font-mono text-grey-vibrant">{h.sourceTitle}</td>
                        <td className="p-3">{h.quality?.quality?.name || "—"}</td>
                        <td className="p-3 text-grey-vibrant">{formatDate(h.date)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Edit Movie Dialog */}
      <Dialog open={isEditOpen} onOpenChange={(o) => !o && setIsEditOpen(false)} className="p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Movie — {movieData.title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs">{t("monitored")}</Label>
            <Switch checked={editForm.monitored} onChange={(v) => setEditForm((prev) => ({ ...prev, monitored: v }))} />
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
            <Label className="text-xs">{t("minAvailability")}</Label>
            <Select
              value={editForm.minimumAvailability}
              onValueChange={(v) =>
                setEditForm((prev) => ({
                  ...prev,
                  minimumAvailability: String(v),
                }))
              }
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem id="announced">{t("announced")}</SelectItem>
                <SelectItem id="inCinemas">{t("inCinemas")}</SelectItem>
                <SelectItem id="released">{t("released")}</SelectItem>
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

      {/* Sub-modals */}
      <ServarrDeleteMediaDialog
        open={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        provider="RADARR"
        mediaId={movieId}
        mediaTitle={movieData.title}
        path={movieData.path}
        fileCount={files.length}
        onDeleted={() => router.push("/borealis/servarr/radarr/movies")}
      />

      <ServarrInteractiveSearchDialog open={isInteractiveSearchOpen} onClose={() => setIsInteractiveSearchOpen(false)} provider="RADARR" mediaId={movieId} mediaTitle={movieData.title} />

      <ServarrFileManagerDialog open={isFileManagerOpen} onClose={() => setIsFileManagerOpen(false)} provider="RADARR" mediaId={movieId} mediaTitle={movieData.title} onFilesChanged={() => fetchMovie(true)} />
    </div>
  )
}
