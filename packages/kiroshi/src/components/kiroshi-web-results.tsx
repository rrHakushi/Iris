"use client"

import React, { memo } from "react"
import { useTranslations } from "next-intl"
import { IconExternalLink, IconWorld } from "@NamelessLiberty/hephaestus/icons"
import type { SearchResult } from "./types"
import { trackKiroshiClick } from "@NamelessLiberty/kiroshi/lib/kiroshi-tracking"

export interface KiroshiWebResultsProps {
  results: SearchResult[]
  query: string
  className?: string
}

export const KiroshiWebResults = memo(function KiroshiWebResults({ results, query, className }: KiroshiWebResultsProps): React.JSX.Element {
  const t = useTranslations("kiroshi.webResults")
  const highlightSnippet = (snippet: string, searchQuery: string) => {
    if (!snippet || !searchQuery) return snippet
    const words = searchQuery
      .split(/\s+/)
      .filter((w) => w.length > 1)
      .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    if (words.length === 0) return snippet
    const regex = new RegExp(`(${words.join("|")})`, "gi")
    const parts = snippet.split(regex)

    return parts.map((part, i) =>
      regex.test(part) ? (
        <strong key={i} className="font-semibold text-(--foreground)">
          {part}
        </strong>
      ) : (
        part
      )
    )
  }

  const formatBreadcrumb = (urlStr: string) => {
    try {
      const parsed = new URL(urlStr)
      const pathname = parsed.pathname.replace(/^\/+/, "").split("/").filter(Boolean)
      const pathParts = pathname.slice(0, 3).map((p) => decodeURIComponent(p))
      return [parsed.hostname.replace(/^www\./, ""), ...pathParts].join(" â€º ")
    } catch {
      return urlStr
    }
  }

  const getDomain = (urlStr: string) => {
    try {
      return new URL(urlStr).hostname.replace(/^www\./, "")
    } catch {
      return ""
    }
  }

  const handleTrackClick = (res: SearchResult, thumbUrl?: string | null) => {
    trackKiroshiClick({
      url: res.url,
      title: res.title,
      category: "general",
      thumbnail: thumbUrl || undefined,
      query,
    })
  }

  return (
    <div className={className || "min-w-0 space-y-3 sm:space-y-3.5 w-full"}>
      {results.map((res, i) => {
        const thumbUrl = res.thumbnail || res.img_src
        const domain = getDomain(res.url)

        return (
          <article
            key={`${res.url}-${i}`}
            className="group min-w-0 space-y-2 rounded-2xl p-3.5 shadow-xs sm:p-4 relative flex w-full flex-col overflow-hidden border border-(--border)/40 bg-(--surface)/40 text-start transition-all duration-200 hover:border-(--color-primary-vibrant)/40 hover:bg-(--surface)/70"
          >
            {/* Domain & Favicon header row */}
            <div className="gap-2 leading-normal sm:text-xs flex items-center text-[11px] break-all text-(--color-grey-vibrant)/80">
              {domain ? (
                <img
                  src={`https://www.google.com/s2/favicons?domain=${domain}&sz=32`}
                  alt=""
                  className="size-3.5 rounded-xs shrink-0"
                  onError={(e) => {
                    e.currentTarget.style.display = "none"
                  }}
                />
              ) : (
                <IconWorld className="size-3.5 shrink-0 opacity-60" />
              )}
              <span className="truncate font-mono">{formatBreadcrumb(res.url)}</span>
            </div>

            <div className="min-w-0 gap-3 sm:gap-4 flex w-full items-start justify-between">
              <div className="min-w-0 space-y-1 flex-1">
                {/* Title */}
                <h2 className="text-base leading-snug font-medium sm:text-lg break-words">
                  <a href={res.url} onClick={() => handleTrackClick(res, thumbUrl)} className="gap-1.5 inline-flex items-center text-(--color-primary-vibrant)/90 transition-colors hover:text-(--color-primary-vibrant) hover:underline">
                    <span>{res.title}</span>
                    <IconExternalLink className="size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-70" />
                  </a>
                </h2>

                {/* Content Snippet */}
                {res.content && <p className="text-xs leading-relaxed sm:text-sm line-clamp-4 break-words text-(--color-grey-vibrant)">{highlightSnippet(res.content, query)}</p>}
              </div>

              {/* Optional Thumbnail */}
              {thumbUrl && (
                <a href={res.url} onClick={() => handleTrackClick(res, thumbUrl)} className="rounded-xl shrink-0 overflow-hidden border border-(--border)/40 bg-(--accent)/30 transition-transform duration-200 hover:scale-105">
                  <img
                    src={thumbUrl}
                    alt={res.title}
                    className="size-16 rounded-xl sm:size-20 object-cover"
                    loading="lazy"
                    onError={(e) => {
                      const parent = e.currentTarget.parentElement
                      if (parent) parent.style.display = "none"
                    }}
                  />
                </a>
              )}
            </div>

            {/* Bottom Row: Engine Badges & Archive/Cache link */}
            <div className="gap-2 pt-0.5 sm:text-[11px] flex flex-wrap items-center justify-end text-[10px] text-(--color-grey-vibrant)/70">
              {res.engines && res.engines.length > 0 ? (
                res.engines.map((eng) => (
                  <span key={eng} className="px-1.5 py-0.5 rounded-md bg-(--accent)/50 font-mono text-[10px] transition-colors hover:text-(--foreground)">
                    {eng}
                  </span>
                ))
              ) : res.engine ? (
                <span className="px-1.5 py-0.5 rounded-md bg-(--accent)/50 font-mono text-[10px] transition-colors hover:text-(--foreground)">{res.engine}</span>
              ) : null}

              <span className="opacity-40">â€¢</span>

              <a href={`https://web.archive.org/web/${res.url}`} className="transition-colors hover:text-(--foreground) hover:underline">
                {t("cached")}
              </a>
            </div>
          </article>
        )
      })}
    </div>
  )
})
