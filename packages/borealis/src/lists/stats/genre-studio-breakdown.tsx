"use client"

import React from "react"
import { Card } from "@NamelessLiberty/hephaestus"
import { IconStar, IconClock } from "@NamelessLiberty/hephaestus/icons"
import { Badge } from "@NamelessLiberty/hephaestus"
import { useTranslations } from "next-intl"

export interface TopGenreData {
  genre: string
  count: number
  meanScore: number
  hours: number
}

export interface TopCreatorData {
  name: string
  count: number
  meanScore: number
}

interface GenreStudioBreakdownProps {
  genres: TopGenreData[]
  creators: TopCreatorData[]
  mediaType: string
}

export function GenreStudioBreakdown({ genres, creators, mediaType }: GenreStudioBreakdownProps): React.JSX.Element {
  const t = useTranslations("borealis.stats")
  const getCreatorTitle = () => {
    switch (mediaType) {
      case "anime":
      case "movie":
        return "Top Studios"
      case "manga":
      case "book":
        return "Top Authors & Creators"
      case "tv":
        return "Top Networks"
      case "game":
        return "Top Developers"
      case "music":
        return "Top Artists"
      default:
        return "Top Studios & Creators"
    }
  }

  return (
    <div className="gap-4 lg:grid-cols-2 grid grid-cols-1">
      {/* Top Genres Card */}
      <Card className="rounded-2xl p-5 shadow-xs backdrop-blur-xl flex h-[380px] flex-col border border-(--border) bg-(--surface) transition-all hover:border-(--border) hover:bg-(--surface)">
        <h3 className="mb-3 text-sm font-semibold tracking-wide shrink-0 font-heading text-(--foreground) uppercase">{t("topGenres")}</h3>

        <div className="space-y-2 pe-1.5 flex-1 overflow-y-auto">
          {genres.length === 0 ? (
            <p className="text-xs text-(--color-grey-vibrant)">{t("noGenresRecorded")}</p>
          ) : (
            genres.slice(0, 30).map((g, idx) => (
              <div key={g.genre} className="rounded-xl p-2.5 flex items-center justify-between border border-(--border)/50 bg-(--surface)/30 transition-colors hover:border-(--border) hover:bg-(--surface)">
                <div className="gap-3 flex items-center">
                  <span className="w-4 text-xs font-semibold font-mono text-(--color-grey-vibrant)">#{idx + 1}</span>
                  <div>
                    <span className="text-xs font-semibold text-(--foreground)">{g.genre}</span>
                    <div className="gap-2 flex items-center text-[11px] text-(--color-grey-vibrant)">
                      <span>{g.count.toLocaleString()} titles</span>
                      {g.hours > 0 && (
                        <span className="gap-0.5 flex items-center">
                          • <IconClock className="ms-0.5 size-2.5" /> {g.hours}h
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {g.meanScore > 0 ? (
                  <Badge variant="secondary" className="gap-1 rounded-xl text-xs font-semibold flex items-center">
                    <IconStar className="size-3 fill-amber-500 text-amber-500" />
                    {g.meanScore.toFixed(1)}
                  </Badge>
                ) : (
                  <span className="text-xs text-(--color-grey-vibrant)">—</span>
                )}
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Top Creators / Studios Card */}
      <Card className="rounded-2xl p-5 shadow-xs backdrop-blur-xl flex h-[380px] flex-col border border-(--border) bg-(--surface) transition-all hover:border-(--border) hover:bg-(--surface)">
        <h3 className="mb-3 text-sm font-semibold tracking-wide shrink-0 font-heading text-(--foreground) uppercase">{getCreatorTitle()}</h3>

        <div className="space-y-2 pe-1.5 flex-1 overflow-y-auto">
          {creators.length === 0 ? (
            <p className="text-xs text-(--color-grey-vibrant)">{t("noCreatorData")}</p>
          ) : (
            creators.slice(0, 30).map((c, idx) => (
              <div key={c.name} className="rounded-xl p-2.5 flex items-center justify-between border border-(--border)/50 bg-(--surface)/30 transition-colors hover:border-(--border) hover:bg-(--surface)">
                <div className="gap-3 flex items-center">
                  <span className="w-4 text-xs font-semibold font-mono text-(--color-grey-vibrant)">#{idx + 1}</span>
                  <div>
                    <span className="text-xs font-semibold line-clamp-1 text-(--foreground)">{c.name}</span>
                    <span className="text-[11px] text-(--color-grey-vibrant)">
                      {c.count.toLocaleString()} {c.count === 1 ? "title" : "titles"}
                    </span>
                  </div>
                </div>

                {c.meanScore > 0 ? (
                  <Badge variant="secondary" className="gap-1 rounded-xl text-xs font-semibold flex items-center">
                    <IconStar className="size-3 fill-amber-500 text-amber-500" />
                    {c.meanScore.toFixed(1)}
                  </Badge>
                ) : (
                  <span className="text-xs text-(--color-grey-vibrant)">—</span>
                )}
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  )
}
