"use client"

import React, { useState } from "react"
import { IconBrandYoutube, IconPlayerPlay, IconVideo } from "@NamelessLiberty/hephaestus/icons"
import { Badge } from "@NamelessLiberty/hephaestus"
import { Dialog, DialogHeader, DialogTitle } from "@NamelessLiberty/hephaestus"
import type { TrailerItem } from "../media-types"
import { useTranslations } from "next-intl"

interface TrailersTabProps {
  trailers: TrailerItem[] | null
}

export function TrailersTab({ trailers }: TrailersTabProps) {
  const t = useTranslations("borealis.mediaTabs")
  const [selectedTrailer, setSelectedTrailer] = useState<TrailerItem | null>(null)

  const trailerList = trailers ?? []

  const getSite = (trailer: TrailerItem): string => {
    if (trailer.site) return trailer.site.toLowerCase()
    if (trailer.url?.includes("youtube.com") || trailer.url?.includes("youtu.be")) return "youtube"
    if (trailer.url?.includes("dailymotion.com")) return "dailymotion"
    return ""
  }

  const getYouTubeId = (trailer: TrailerItem): string | null => {
    if (trailer.id && typeof trailer.id === "string" && trailer.id.length === 11 && !trailer.id.includes("http")) {
      return trailer.id
    }
    if (trailer.url) {
      const match = trailer.url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([a-zA-Z0-9_-]{11})/)
      if (match && match[1]) return match[1]
    }
    return null
  }

  const getEmbedUrl = (trailer: TrailerItem) => {
    const site = getSite(trailer)
    const ytId = getYouTubeId(trailer)
    if (ytId) {
      return `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1`
    }
    if (site === "dailymotion" && trailer.id) {
      return `https://www.dailymotion.com/embed/video/${trailer.id}?autoplay=1`
    }
    if (trailer.url && (trailer.url.startsWith("http://") || trailer.url.startsWith("https://"))) {
      return trailer.url
    }
    return null
  }

  const getThumbnailUrl = (trailer: TrailerItem) => {
    if (trailer.thumbnail) return trailer.thumbnail
    const ytId = getYouTubeId(trailer)
    if (ytId) {
      return `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`
    }
    return null
  }

  if (trailerList.length === 0) {
    return <div className="rounded-2xl p-8 text-sm border border-dashed border-border/60 text-center text-grey-vibrant">{t("noTrailers")}</div>
  }

  return (
    <div className="gap-6 flex flex-col">
      <div>
        <h2 className="text-base font-semibold text-foreground">{t("trailersAndPvs")}</h2>
      </div>

      <div className="gap-4 sm:grid-cols-2 lg:grid-cols-3 grid grid-cols-1">
        {trailerList.map((trailer, idx) => {
          const thumbnail = getThumbnailUrl(trailer)
          const site = getSite(trailer)
          const isYouTube = site === "youtube"
          const displayTitle = trailer.name || (trailerList.length === 1 ? "Trailer" : `Trailer #${idx + 1}`)

          return (
            <button
              key={`${trailer.id ?? idx}-${idx}`}
              type="button"
              onClick={() => setSelectedTrailer(trailer)}
              className="group rounded-2xl relative flex cursor-pointer flex-col overflow-hidden border border-border/40 bg-surface text-start outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="aspect-video relative w-full overflow-hidden bg-accent">
                {thumbnail ? (
                  <img src={thumbnail} alt={displayTitle} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-grey-vibrant/40">
                    <IconVideo className="size-10" aria-hidden="true" />
                  </div>
                )}

                {/* Play Button Overlay */}
                <div className="inset-0 bg-black/30 group-hover:bg-black/40 absolute flex items-center justify-center">
                  <div className="size-12 text-primary-vibrant-foreground flex items-center justify-center rounded-full bg-primary-vibrant shadow-md">
                    <IconPlayerPlay className="size-6 fill-current" aria-hidden="true" />
                  </div>
                </div>

                {/* Site Badge */}
                <Badge variant="secondary" className="start-2 top-2 gap-1 font-semibold backdrop-blur-xs absolute text-[10px] uppercase">
                  {isYouTube && <IconBrandYoutube className="size-3 text-red-500" aria-hidden="true" />}
                  <span>{site || "Video"}</span>
                </Badge>
              </div>

              <div className="p-3">
                <span className="text-xs font-medium line-clamp-1 text-foreground group-hover:underline">{displayTitle}</span>
                <span className="text-[10px] text-grey-vibrant uppercase">{site || "Video"}</span>
              </div>
            </button>
          )
        })}
      </div>

      {/* Video Player Modal */}
      {selectedTrailer && (
        <Dialog
          open={Boolean(selectedTrailer)}
          onOpenChange={(isOpen) => {
            if (!isOpen) setSelectedTrailer(null)
          }}
          className="gap-4 p-4 sm:max-w-3xl"
        >
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold">{selectedTrailer.name || "Trailer"}</DialogTitle>
          </DialogHeader>

          <div className="aspect-video rounded-xl bg-black relative w-full overflow-hidden">
            {getEmbedUrl(selectedTrailer) ? (
              <iframe src={getEmbedUrl(selectedTrailer)!} title={t("trailerPlayer")} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen className="h-full w-full border-0" />
            ) : (
              <div className="text-sm text-white/60 flex h-full w-full items-center justify-center">Unable to embed video for site: {getSite(selectedTrailer) || "Video"}</div>
            )}
          </div>
        </Dialog>
      )}
    </div>
  )
}
