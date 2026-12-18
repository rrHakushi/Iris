"use client"

import React, { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import Image from "next/image"
import { IconStar, IconPlayerPlay, IconCheck, IconClock, IconPlayerPause, IconX, IconFilter, IconUsers } from "@NamelessLiberty/hephaestus/icons"
import { Badge } from "@NamelessLiberty/hephaestus"
import { Button } from "@NamelessLiberty/hephaestus"
import { Skeleton } from "@NamelessLiberty/hephaestus"
import { getDisplayNameStyleCss, getDisplayNameEffectClasses, getProfileCustomization } from "@NamelessLiberty/shared"
import { cn } from "@NamelessLiberty/hephaestus"
import { elysia, API_URL } from "@/lib/elysia"
import { useTranslations } from "next-intl"

export interface PeopleTabProps {
  mediaCategory: string
  mediaId: number
}

interface PersonMediaEntry {
  id: number
  userId: string
  status: string
  score: number | null
  progress: number | null
  volumesProgress: number | null
  updatedAt: string
  user: {
    id: string
    username: string
    displayName: string
    avatarUrl: string | null
    avatarFrame: string | null
    displayNameStyle?: any
    customization?: any
  }
}

// In-flight request cache to deduplicate concurrent requests (e.g. React StrictMode)
const inFlightPeopleRequests = new Map<string, Promise<any>>()

export function PeopleTab({ mediaCategory, mediaId }: PeopleTabProps): React.JSX.Element {
  const t = useTranslations("borealis.mediaTabs")
  const [people, setPeople] = useState<PersonMediaEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL")
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [totalCount, setTotalCount] = useState(0)

  const isReading = mediaCategory === "manga" || mediaCategory === "book"
  const isPlaying = mediaCategory === "game"
  const isListening = mediaCategory === "music"

  const inProgressLabel = isReading ? "Reading" : isPlaying ? "Playing" : isListening ? "Listening" : "Watching"

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)

    const key = `${mediaCategory}:${mediaId}:${selectedStatus}:${page}`
    let requestPromise = inFlightPeopleRequests.get(key)

    if (!requestPromise) {
      const queryParams = new URLSearchParams()
      queryParams.set("page", String(page))
      queryParams.set("limit", "40")
      if (selectedStatus !== "ALL") {
        queryParams.set("status", selectedStatus)
      }

      const rawCat = mediaCategory.toLowerCase()
      const targetCat = rawCat === "movie" ? "movies" : rawCat === "game" ? "games" : rawCat === "book" ? "books" : rawCat

      requestPromise = fetch(`${API_URL}/borealis/${encodeURIComponent(targetCat)}/${encodeURIComponent(mediaId)}/people?${queryParams.toString()}`, { credentials: "include" }).then(async (res) => {
        if (!res.ok) {
          throw new Error(`Failed to load community members: ${res.statusText}`)
        }
        return await res.json()
      })

      inFlightPeopleRequests.set(key, requestPromise)
    }

    requestPromise
      .then((json: any) => {
        if (cancelled) return
        if (json?.success) {
          if (page === 1) {
            setPeople(json.people || [])
          } else {
            setPeople((prev) => [...prev, ...(json.people || [])])
          }
          setTotalCount(json.total || 0)
          setHasMore(Boolean(json.hasMore))
        }
      })
      .catch((err: any) => {
        if (cancelled) return
        console.error("[PeopleTab] Error fetching media community members:", err)
      })
      .finally(() => {
        if (cancelled) return
        setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [mediaCategory, mediaId, selectedStatus, page])

  const handleStatusFilter = (status: string) => {
    setSelectedStatus(status)
    setPage(1)
  }

  const getStatusBadge = (statusStr: string) => {
    const s = statusStr.toUpperCase()
    switch (s) {
      case "COMPLETED":
        return (
          <Badge className="gap-1 border-emerald-500/30 bg-emerald-500/15 font-bold text-emerald-400 rounded-lg text-[10px]">
            <IconCheck className="size-3" />
            <span>{t("completed")}</span>
          </Badge>
        )
      case "IN_PROGRESS":
      case "WATCHING":
      case "READING":
      case "PLAYING":
      case "LISTENING":
      case "CURRENT":
        return (
          <Badge className="gap-1 border-blue-500/30 bg-blue-500/15 font-bold text-blue-400 rounded-lg text-[10px]">
            <IconPlayerPlay className="size-3 fill-blue-400" />
            <span>{inProgressLabel}</span>
          </Badge>
        )
      case "PLANNED":
      case "PLANNING":
        return (
          <Badge variant="secondary" className="gap-1 font-semibold rounded-lg text-[10px]">
            <IconClock className="size-3" />
            <span>{t("planning")}</span>
          </Badge>
        )
      case "PAUSED":
      case "ON_HOLD":
        return (
          <Badge className="gap-1 border-amber-500/30 bg-amber-500/15 font-bold text-amber-400 rounded-lg text-[10px]">
            <IconPlayerPause className="size-3" />
            <span>{t("onHold")}</span>
          </Badge>
        )
      case "DROPPED":
        return (
          <Badge variant="outline" className="gap-1 border-destructive/40 font-semibold rounded-lg text-[10px] text-negative-vibrant">
            <IconX className="size-3" />
            <span>{t("dropped")}</span>
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="font-medium rounded-lg text-[10px] uppercase">
            {statusStr}
          </Badge>
        )
    }
  }

  const renderProgress = (p: PersonMediaEntry) => {
    const primary = (p as any).primaryProgress ?? p.progress
    const secondary = (p as any).secondaryProgress ?? p.volumesProgress

    if (isReading) {
      if (primary === null && secondary === null) return null
      return (
        <Badge variant="secondary" className="h-5 px-1.5 font-bold text-[10px]">
          {secondary ? `V${secondary} ` : ""}
          {primary !== null ? `CH ${primary}` : ""}
        </Badge>
      )
    }
    if (isPlaying) {
      if (primary === null) return null
      return (
        <Badge variant="secondary" className="h-5 px-1.5 font-bold text-[10px]">
          {primary} Hrs
        </Badge>
      )
    }
    if (isListening) {
      if (primary === null) return null
      return (
        <Badge variant="secondary" className="h-5 px-1.5 font-bold text-[10px]">
          {primary} Plays
        </Badge>
      )
    }
    if (primary !== null && primary !== undefined) {
      return (
        <Badge variant="secondary" className="h-5 px-1.5 font-bold text-[10px]">
          Unit {primary}
        </Badge>
      )
    }
    return null
  }

  const statusOptions = [
    { key: "ALL", label: "All" },
    { key: "IN_PROGRESS", label: inProgressLabel },
    { key: "COMPLETED", label: "Completed" },
    { key: "PLANNING", label: "Planning" },
    { key: "ON_HOLD", label: "On Hold" },
    { key: "DROPPED", label: "Dropped" },
  ]

  return (
    <div className="gap-6 flex flex-col">
      {/* Status Filter Buttons */}
      <div className="gap-1.5 flex flex-wrap items-center">
        <span className="me-1 gap-1 text-xs flex items-center text-grey-vibrant">
          <IconFilter className="size-3.5" aria-hidden="true" />
          <span>{t("statusLabel")}</span>
        </span>
        {statusOptions.map((opt) => {
          const isActive = selectedStatus === opt.key
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => handleStatusFilter(opt.key)}
              className={`rounded-xl px-2.5 py-1 text-xs font-medium transition-colors outline-none select-none ${
                isActive ? "font-semibold text-primary-vibrant-foreground shadow-xs bg-primary-vibrant" : "bg-accent text-grey-vibrant hover:bg-accent/80 hover:text-foreground"
              }`}
            >
              {opt.label}
            </button>
          )
        })}
      </div>

      {/* Main Grid Content */}
      {isLoading && people.length === 0 ? (
        <div className="gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 grid grid-cols-1">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="gap-3 rounded-2xl p-4 flex flex-col justify-between border border-border/40 bg-surface/60">
              <div className="gap-3 flex items-start">
                <Skeleton className="size-11 rounded-full" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
              <div className="pt-2.5 flex justify-between border-t border-border/40">
                <Skeleton className="h-5 w-16 rounded-md" />
                <Skeleton className="h-5 w-12 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      ) : people.length === 0 ? (
        <div className="rounded-2xl p-12 border border-dashed border-border/60 text-center">
          <IconUsers className="mb-2 size-8 mx-auto text-grey-vibrant/40" />
          <p className="text-sm font-medium text-foreground">{t("noUsersFound")}</p>
          <p className="mt-1 text-xs text-grey-vibrant">
            {selectedStatus === "ALL" ? "No public list entries found for this media title yet." : `No users currently have this title marked as ${statusOptions.find((o) => o.key === selectedStatus)?.label}.`}
          </p>
        </div>
      ) : (
        <div className="gap-6 flex flex-col">
          <div className="gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 grid grid-cols-1">
            {people.map((person) => {
              const profile = getProfileCustomization(person.user.customization)
              const nameToShow = profile.displayName || person.user.displayName || person.user.username
              const initial = nameToShow.charAt(0).toUpperCase()
              const nameStyle = getDisplayNameStyleCss(profile.displayNameStyle || person.user.displayNameStyle)
              const nameEffect = getDisplayNameEffectClasses((profile.displayNameStyle || person.user.displayNameStyle)?.effect)

              const dateStr = new Date(person.updatedAt).toLocaleDateString(undefined, {
                year: "numeric",
                month: "short",
                day: "numeric",
              })

              return (
                <div key={`${person.id}-${person.userId}`} className="group gap-3 rounded-2xl p-4 shadow-xs hover:border-primary/40 flex flex-col justify-between border border-border/70 bg-surface/70 transition-colors hover:bg-surface">
                  {/* Top: Avatar & User Info */}
                  <div className="min-w-0 gap-3 flex items-start">
                    <div className="size-11 relative shrink-0 overflow-hidden rounded-full border border-border bg-surface">
                      {profile.avatarUrl || person.user.avatarUrl ? (
                        <Image src={profile.avatarUrl || person.user.avatarUrl!} alt={nameToShow} fill sizes="44px" unoptimized className="size-full object-cover" />
                      ) : (
                        <div className="text-xs font-bold flex size-full items-center justify-center bg-primary-vibrant/15 font-heading text-primary-vibrant uppercase">{initial}</div>
                      )}
                      {(profile.avatarFrame || person.user.avatarFrame) && (
                        <div
                          className="pointer-events-none absolute z-20 select-none"
                          style={{
                            width: "130%",
                            height: "130%",
                            top: "-15%",
                            left: "-15%",
                          }}
                        >
                          <Image src={profile.avatarFrame || person.user.avatarFrame!} alt={t("frameAlt")} fill sizes="58px" unoptimized className="size-full object-contain" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 space-y-0.5 flex-1">
                      <div className="gap-1.5 flex flex-wrap items-center">
                        <Link href={`/eleuthia/users/${person.user.id}`} className={cn("text-xs font-bold max-w-[150px] truncate font-heading text-foreground hover:underline", nameEffect)} style={nameStyle}>
                          {nameToShow}
                        </Link>
                      </div>

                      <p className="font-mono text-[11px] text-grey-vibrant">@{person.user.username}</p>
                    </div>
                  </div>

                  {/* Bottom: Status & Progress & Score */}
                  <div className="gap-2 pt-2.5 text-xs flex flex-wrap items-center justify-between border-t border-border/40">
                    <div className="gap-1.5 flex items-center">
                      {getStatusBadge(person.status)}
                      {renderProgress(person)}
                    </div>

                    <div className="gap-2 flex items-center">
                      {person.score !== null && person.score !== undefined && person.score > 0 && (
                        <Badge className="h-5 gap-1 bg-amber-500/15 px-1.5 font-bold text-amber-400 text-[10px]">
                          <IconStar className="size-3 fill-amber-400" />
                          <span>{person.score}</span>
                        </Badge>
                      )}
                      <span className="text-[10px] text-grey-vibrant">{dateStr}</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Load More Button */}
          {hasMore && (
            <div className="pt-2 flex justify-center">
              <Button variant="outline" size="s" disabled={isLoading} onClick={() => setPage((p) => p + 1)}>
                {isLoading ? "Loading..." : "Load More"}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
