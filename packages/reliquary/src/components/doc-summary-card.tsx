"use client"

import React from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { IconBookmarkFilled, IconFileText, IconLock, LazyIcon } from "@NamelessLiberty/hephaestus/icons"
import { Badge } from "@NamelessLiberty/hephaestus"
import type { ReliquaryDocSummary } from "./reliquary-types"

export interface DocSummaryCardProps {
  doc: ReliquaryDocSummary
  href?: string
  subtitleBadge?: string | null
  showCategoryBadge?: boolean
  showVisibilityBadge?: boolean
}

/**
 * Shared summary card for Reliquary Home and Browse grids.
 * Keeps card link separate from matched sub-page links to avoid nested anchors.
 */
export function DocSummaryCard({ doc, href, subtitleBadge, showCategoryBadge = true, showVisibilityBadge = false }: DocSummaryCardProps) {
  const t = useTranslations("reliquary")
  const tBrowse = useTranslations("reliquary.browsePage")
  const tCat = useTranslations("reliquary.categories")
  const tVis = useTranslations("reliquary.visibility")
  const targetHref = href ?? `/reliquary/${doc.id}`
  const creatorLabel = doc.creator.displayName || doc.creator.username

  return (
    <div className="group rounded-xl p-4 flex flex-col justify-between border border-border/70 bg-surface transition-colors hover:border-border hover:bg-accent/20">
      <Link href={targetHref} className="gap-3 flex flex-1 flex-col text-start">
        <div className="gap-3 flex items-start justify-between">
          <div className="min-w-0 gap-2.5 flex items-center">
            <div className="size-9 flex shrink-0 items-center justify-center rounded-lg border border-border/70 bg-accent/60 text-foreground">
              <LazyIcon name={doc.icon || "IconBook"} size={18} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold truncate text-foreground group-hover:text-primary-vibrant">{doc.title}</h3>
              <p className="text-xs truncate text-grey-vibrant">{creatorLabel}</p>
            </div>
          </div>

          {doc.isBookmarked && <IconBookmarkFilled className="size-4 shrink-0 text-primary-vibrant" aria-label={t("bookmarkedLabel")} />}
        </div>

        {subtitleBadge && (
          <div className="gap-1.5 px-2 py-1 text-xs inline-flex w-fit max-w-full items-center rounded-md bg-accent/70 text-foreground">
            <IconFileText className="size-3.5 shrink-0 text-grey-vibrant" />
            <span className="truncate">{subtitleBadge}</span>
          </div>
        )}

        {doc.description && <p className="text-xs leading-relaxed line-clamp-2 text-grey-vibrant">{doc.description}</p>}

        <div className="gap-1.5 pt-1 mt-auto flex flex-wrap items-center">
          {showCategoryBadge && (
            <Badge variant="secondary" className="font-medium text-[11px]">
              {tCat(doc.category)}
            </Badge>
          )}
          {showVisibilityBadge && (
            <Badge variant="outline" className="gap-1 text-[11px]">
              {doc.visibility === "PRIVATE" && <IconLock className="size-3" />}
              <span>{tVis(doc.visibility)}</span>
            </Badge>
          )}
          <span className="ms-auto text-[11px] text-grey-vibrant">{tBrowse("pagesCount", { count: doc.pageCount })}</span>
        </div>

        {doc.tags.length > 0 && (
          <div className="gap-1 flex flex-wrap">
            {doc.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="px-1.5 py-0.5 rounded-md bg-accent/60 text-[10px] text-grey-vibrant">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </Link>

      {doc.matchedPages && doc.matchedPages.length > 0 && (
        <div className="mt-3 pt-2.5 border-t border-border/60">
          <p className="mb-1.5 font-medium text-[11px] text-grey-vibrant">{tBrowse("matchingPages")}</p>
          <div className="gap-1 flex flex-col">
            {doc.matchedPages.slice(0, 3).map((matchedPage) => (
              <Link key={matchedPage.id} href={`/reliquary/${doc.id}/${matchedPage.id}`} className="gap-1.5 px-2 py-1 text-xs inline-flex items-center rounded-md text-foreground/90 transition-colors hover:bg-accent">
                <LazyIcon name={matchedPage.icon || "IconFileText"} size={13} className="shrink-0 text-grey-vibrant" />
                <span className="truncate">{matchedPage.title}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
