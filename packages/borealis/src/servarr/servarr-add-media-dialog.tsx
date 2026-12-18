"use client"

import React, { useState, useEffect } from "react"
import { Dialog, DialogHeader, DialogTitle, DialogDescription } from "@NamelessLiberty/hephaestus"
import { Button } from "@NamelessLiberty/hephaestus"
import { Input } from "@NamelessLiberty/hephaestus"
import { Badge } from "@NamelessLiberty/hephaestus"
import { Checkbox } from "@NamelessLiberty/hephaestus"
import { Spinner } from "@NamelessLiberty/hephaestus"
import { IconSearch, IconPlus, IconCheck, IconFolder, IconMovie, IconDeviceTv, IconSparkles } from "@NamelessLiberty/hephaestus/icons"
import { elysia } from "@/lib/elysia"
import { toast } from "@NamelessLiberty/hephaestus"
import { cn } from "@NamelessLiberty/hephaestus"
import { useTranslations } from "next-intl"

export interface ServarrAddMediaDialogProps {
  isOpen: boolean
  onClose: () => void
  provider: "SONARR" | "RADARR"
  initialQuery?: string
  onAdded?: () => void
}

export function ServarrAddMediaDialog({ isOpen, onClose, provider, initialQuery = "", onAdded }: ServarrAddMediaDialogProps) {
  const t = useTranslations("borealis.servarr")
  const [searchTerm, setSearchTerm] = useState(initialQuery)
  const [isSearching, setIsSearching] = useState(false)
  const [results, setResults] = useState<any[]>([])
  const [rootFolders, setRootFolders] = useState<any[]>([])
  const [qualityProfiles, setQualityProfiles] = useState<any[]>([])
  const [selectedItem, setSelectedItem] = useState<any | null>(null)

  // Form options for adding
  const [selectedRootFolder, setSelectedRootFolder] = useState<string>("")
  const [selectedProfileId, setSelectedProfileId] = useState<number>(1)
  const [monitored, setMonitored] = useState(true)
  const [seasonFolder, setSeasonFolder] = useState(true)
  const [seriesType, setSeriesType] = useState<"standard" | "anime" | "daily">("standard")
  const [minimumAvailability, setMinimumAvailability] = useState("released")
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch root folders and profiles on open
  useEffect(() => {
    if (!isOpen) return

    let isMounted = true
    const initOptions = async () => {
      try {
        let res: any
        if (provider === "SONARR") {
          res = await elysia.servarr.sonarr.lookup.get({
            query: { term: "" },
          })
        } else {
          res = await elysia.servarr.radarr.lookup.get({
            query: { term: "" },
          })
        }

        if (isMounted && res?.data) {
          if (res.data.rootFolders && res.data.rootFolders.length > 0) {
            setRootFolders(res.data.rootFolders)
            setSelectedRootFolder(res.data.rootFolders[0].path)
          }
          if (res.data.qualityProfiles && res.data.qualityProfiles.length > 0) {
            setQualityProfiles(res.data.qualityProfiles)
            setSelectedProfileId(res.data.qualityProfiles[0].id)
          }
        }
      } catch {
        // Ignored
      }
    }

    initOptions()
    if (initialQuery) {
      handleSearch(initialQuery)
    }

    return () => {
      isMounted = false
    }
  }, [isOpen, provider])

  const handleSearch = async (termToSearch: string) => {
    if (!termToSearch || !termToSearch.trim()) return

    setIsSearching(true)
    setSelectedItem(null)
    try {
      let res: any
      if (provider === "SONARR") {
        res = await elysia.servarr.sonarr.lookup.get({
          query: { term: termToSearch.trim() },
        })
      } else {
        res = await elysia.servarr.radarr.lookup.get({
          query: { term: termToSearch.trim() },
        })
      }

      if (res?.data?.success && Array.isArray(res.data.records)) {
        setResults(res.data.records)
        if (res.data.records.length > 0) {
          setSelectedItem(res.data.records[0])
          // Detect anime type
          if (res.data.records[0].seriesType) {
            setSeriesType(res.data.records[0].seriesType)
          }
        }
      } else {
        setResults([])
        toast.error("No results found", {
          description: res?.data?.message || "Check your search query",
        })
      }
    } catch (err: any) {
      toast.error("Lookup failed", {
        description: err.message || "Network error",
      })
    } finally {
      setIsSearching(false)
    }
  }

  const handleAddMedia = async (searchNow: boolean = false) => {
    if (!selectedItem) return

    setIsSubmitting(true)
    try {
      let payload: any
      let res: any

      if (provider === "SONARR") {
        payload = {
          ...selectedItem,
          rootFolderPath: selectedRootFolder,
          qualityProfileId: selectedProfileId,
          monitored,
          seasonFolder,
          seriesType,
          addOptions: {
            searchForMissingEpisodes: searchNow,
          },
        }
        res = await elysia.servarr.sonarr.lookup.post(payload)
      } else {
        payload = {
          ...selectedItem,
          rootFolderPath: selectedRootFolder,
          qualityProfileId: selectedProfileId,
          monitored,
          minimumAvailability,
          addOptions: {
            searchForMovie: searchNow,
          },
        }
        res = await elysia.servarr.radarr.lookup.post(payload)
      }

      if (res?.data?.success) {
        toast.success(`Added "${selectedItem.title}" to ${provider === "SONARR" ? "Sonarr" : "Radarr"}${searchNow ? " & started search" : ""}`)
        onAdded?.()
        onClose()
      } else {
        toast.error("Failed to add media", {
          description: res?.data?.message || "Unknown error",
        })
      }
    } catch (err: any) {
      toast.error("Request failed", {
        description: err.message || "Network error",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()} className="sm:max-w-5xl">
      <div className="min-w-0 gap-4 flex w-full flex-col">
        <DialogHeader>
          <div className="gap-3 pe-8 flex items-center">
            <div className="h-10 w-10 rounded-xl border-rose-500/20 bg-rose-500/10 text-rose-500 flex shrink-0 items-center justify-center border">
              {provider === "SONARR" ? <IconDeviceTv className="size-5" /> : <IconMovie className="size-5" />}
            </div>
            <div>
              <DialogTitle className="text-xl font-bold">Add New {provider === "SONARR" ? "Series" : "Movie"}</DialogTitle>
              <DialogDescription className="mt-0.5 text-sm text-grey-vibrant">Search TVDB / TheMovieDB index to add and monitor media in {provider === "SONARR" ? "Sonarr" : "Radarr"}.</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSearch(searchTerm)
          }}
          className="gap-3 flex items-center"
        >
          <div className="relative flex-1">
            <IconSearch className="start-3.5 size-4 absolute top-1/2 -translate-y-1/2 text-grey-vibrant" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={`Search ${provider === "SONARR" ? "series title, TVDB id, or anime name..." : "movie title, TMDB id, or IMDB id..."}`}
              className="h-10 rounded-xl ps-10"
              autoFocus
            />
          </div>
          <Button type="submit" variant="primary" disabled={isSearching || !searchTerm.trim()} className="h-10 gap-2 rounded-xl px-5 font-semibold shadow-xs">
            {isSearching ? <Spinner className="size-4" /> : <IconSearch className="size-4" />}
            Search
          </Button>
        </form>

        {/* Main Content Area */}
        <div className="gap-5 md:grid-cols-12 grid max-h-[500px] min-h-[360px] grid-cols-1 overflow-hidden">
          {/* Results List */}
          <div className="gap-2 rounded-2xl p-2 pe-1 shadow-xs md:col-span-5 flex flex-col overflow-y-auto border border-border/40 bg-surface text-surface-foreground ring-1 ring-foreground/5 dark:ring-foreground/10">
            {isSearching ? (
              <div className="gap-3 py-16 flex h-full flex-col items-center justify-center text-grey-vibrant">
                <Spinner className="size-6 text-primary-vibrant" />
                <span className="text-sm font-medium">{t("searchingRemote")}</span>
              </div>
            ) : results.length === 0 ? (
              <div className="gap-2 py-16 flex h-full flex-col items-center justify-center text-center text-grey-vibrant">
                <IconSearch className="size-8 opacity-40" />
                <p className="text-sm font-semibold font-heading">{t("noResultsFound")}</p>
                <p className="max-w-xs text-xs text-grey-vibrant">{t("typeTitleHint")}</p>
              </div>
            ) : (
              results.map((item) => {
                const poster = item.images?.find((img: any) => img.coverType === "poster")?.remoteUrl || item.images?.find((img: any) => img.coverType === "poster")?.url || item.remotePoster
                const isSelected = selectedItem && (selectedItem.tvdbId === item.tvdbId || selectedItem.tmdbId === item.tmdbId || selectedItem.title === item.title)
                const inLibrary = item.id && item.id > 0

                return (
                  <div
                    key={item.tvdbId || item.tmdbId || item.id || item.title}
                    onClick={() => setSelectedItem(item)}
                    className={cn(
                      "gap-3 rounded-xl p-2.5 flex cursor-pointer items-start border transition-all",
                      isSelected ? "border-primary/30 shadow-xs bg-primary-vibrant/10 dark:bg-primary-vibrant/15" : "border-border/30 bg-background/60 hover:bg-accent/40"
                    )}
                  >
                    <div className="h-16 w-11 shrink-0 overflow-hidden rounded-lg bg-accent">
                      {poster ? <img src={poster} alt={item.title} className="h-full w-full object-cover" /> : <div className="text-xs flex h-full w-full items-center justify-center text-grey-vibrant">?</div>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="gap-1.5 flex flex-wrap items-center">
                        <h4 className="text-xs font-semibold max-w-[200px] truncate font-heading text-foreground">{item.title}</h4>
                        {item.year && <span className="font-mono text-[11px] text-grey-vibrant">({item.year})</span>}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-grey-vibrant">{item.overview || "No overview available."}</p>
                      {inLibrary && (
                        <Badge variant="outline" className="mt-1 gap-1 border-emerald-500/30 py-0 font-medium text-emerald-500 text-[10px]">
                          <IconCheck className="size-2.5" /> In Library
                        </Badge>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Configuration Form & Preview */}
          <div className="rounded-2xl p-4 shadow-xs md:col-span-7 flex flex-col justify-between overflow-y-auto border border-border/40 bg-surface text-surface-foreground ring-1 ring-foreground/5 dark:ring-foreground/10">
            {selectedItem ? (
              <div className="space-y-4">
                <div className="gap-4 flex items-start">
                  {(() => {
                    const poster = selectedItem.images?.find((img: any) => img.coverType === "poster")?.remoteUrl || selectedItem.images?.find((img: any) => img.coverType === "poster")?.url || selectedItem.remotePoster
                    return (
                      <div className="h-28 w-20 rounded-xl shadow-xs shrink-0 overflow-hidden border border-border/40 bg-accent">
                        {poster ? <img src={poster} alt={selectedItem.title} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-grey-vibrant">?</div>}
                      </div>
                    )
                  })()}
                  <div className="min-w-0 flex-1">
                    <h3 className="gap-2 text-base font-semibold flex items-center font-heading text-foreground">
                      {selectedItem.title}
                      {selectedItem.year && <span className="text-xs font-normal font-mono text-grey-vibrant">({selectedItem.year})</span>}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed line-clamp-3 text-grey-vibrant">{selectedItem.overview || "No description provided."}</p>
                  </div>
                </div>

                {/* Form Options */}
                <div className="gap-3 pt-2 sm:grid-cols-2 grid grid-cols-1 border-t border-border/30">
                  {/* Root Folder */}
                  <div>
                    <label className="mb-1.5 text-xs font-semibold block text-foreground">{t("rootFolder")}</label>
                    <select
                      value={selectedRootFolder}
                      onChange={(e) => setSelectedRootFolder(e.target.value)}
                      className="h-9 rounded-xl px-2.5 text-xs w-full border border-border/60 bg-background text-foreground focus:ring-2 focus:ring-ring focus:outline-hidden"
                    >
                      {rootFolders.map((rf) => (
                        <option key={rf.id || rf.path} value={rf.path}>
                          {rf.path} ({((rf.freeSpace || 0) / 1024 ** 3).toFixed(1)} GB free)
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quality Profile */}
                  <div>
                    <label className="mb-1.5 text-xs font-semibold block text-foreground">{t("qualityProfile")}</label>
                    <select
                      value={selectedProfileId}
                      onChange={(e) => setSelectedProfileId(Number(e.target.value))}
                      className="h-9 rounded-xl px-2.5 text-xs w-full border border-border/60 bg-background text-foreground focus:ring-2 focus:ring-ring focus:outline-hidden"
                    >
                      {qualityProfiles.map((qp) => (
                        <option key={qp.id} value={qp.id}>
                          {qp.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Sonarr Series Type */}
                  {provider === "SONARR" && (
                    <div>
                      <label className="mb-1.5 text-xs font-semibold block text-foreground">{t("seriesType")}</label>
                      <select
                        value={seriesType}
                        onChange={(e) => setSeriesType(e.target.value as any)}
                        className="h-9 rounded-xl px-2.5 text-xs w-full border border-border/60 bg-background text-foreground focus:ring-2 focus:ring-ring focus:outline-hidden"
                      >
                        <option value="standard">{t("standard")}</option>
                        <option value="anime">{t("anime")}</option>
                        <option value="daily">{t("daily")}</option>
                      </select>
                    </div>
                  )}

                  {/* Radarr Minimum Availability */}
                  {provider === "RADARR" && (
                    <div>
                      <label className="mb-1.5 text-xs font-semibold block text-foreground">{t("minAvailability")}</label>
                      <select
                        value={minimumAvailability}
                        onChange={(e) => setMinimumAvailability(e.target.value)}
                        className="h-9 rounded-xl px-2.5 text-xs w-full border border-border/60 bg-background text-foreground focus:ring-2 focus:ring-ring focus:outline-hidden"
                      >
                        <option value="announced">{t("announced")}</option>
                        <option value="inCinemas">{t("inCinemas")}</option>
                        <option value="released">{t("released")}</option>
                      </select>
                    </div>
                  )}

                  {/* Toggles */}
                  <div className="gap-2 pt-2 sm:col-span-2 flex flex-col">
                    <div className="gap-2 flex items-center">
                      <Checkbox checked={monitored} onChange={setMonitored} />
                      <span className="text-xs font-medium text-foreground">{t("monitorNewReleases")}</span>
                    </div>

                    {provider === "SONARR" && (
                      <div className="gap-2 flex items-center">
                        <Checkbox checked={seasonFolder} onChange={setSeasonFolder} />
                        <span className="text-xs font-medium text-foreground">{t("createSeasonFolders")}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="gap-2 py-16 flex h-full flex-col items-center justify-center text-center text-grey-vibrant">
                <IconFolder className="size-8 opacity-40" />
                <p className="text-sm font-medium font-heading">{t("selectResultToConfigure")}</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-2 flex items-center justify-between border-t border-border/40">
          <Button variant="ghost" size="s" onClick={onClose} className="rounded-xl">
            Cancel
          </Button>

          <div className="gap-2 flex items-center">
            <Button variant="outline" size="s" disabled={!selectedItem || isSubmitting} onClick={() => handleAddMedia(false)} className="gap-2 rounded-xl text-xs">
              {isSubmitting ? <Spinner className="size-4" /> : <IconPlus className="size-4" />}
              Add
            </Button>
            <Button variant="primary" size="s" disabled={!selectedItem || isSubmitting} onClick={() => handleAddMedia(true)} className="gap-2 rounded-xl text-xs font-semibold shadow-xs">
              {isSubmitting ? <Spinner className="size-4" /> : <IconSparkles className="size-4" />}
              Add + Search
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  )
}
