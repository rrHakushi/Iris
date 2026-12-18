"use client"

import React, { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { IconEyeOff, IconLoader2, IconLock, IconSearch, IconSend, IconTag, IconX } from "@NamelessLiberty/hephaestus/icons"
import { Badge } from "@NamelessLiberty/hephaestus"
import { Button } from "@NamelessLiberty/hephaestus"
import { Input } from "@NamelessLiberty/hephaestus"
import { Switch } from "@NamelessLiberty/hephaestus"
import { Textarea } from "@NamelessLiberty/hephaestus"
import { cn } from "@NamelessLiberty/hephaestus"
import { toast } from "@NamelessLiberty/hephaestus"
import { API_URL, elysia } from "@/lib/elysia"
import { formatMediaTypeBadge, resolveCoverUrl, type ActivityItem } from "./types"

interface TaggedMediaOption {
  id: number
  mediaType: string
  titlePrimary: string
  titleSecondary?: string | null
  coverImage?: string | null
  format?: string | null
}

export interface ActivityPostComposerProps {
  onCreated?: (activity: ActivityItem) => void
  className?: string
}

export function ActivityPostComposer({ onCreated, className }: ActivityPostComposerProps): React.JSX.Element {
  const t = useTranslations("borealis.activity.composer")
  const tCommon = useTranslations("borealis.common")
  const [content, setContent] = useState("")
  const [isSpoiler, setIsSpoiler] = useState(false)
  const [isPrivate, setIsPrivate] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [tagOpen, setTagOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<TaggedMediaOption[]>([])
  const [searching, setSearching] = useState(false)
  const [selectedMedia, setSelectedMedia] = useState<TaggedMediaOption | null>(null)

  const searchContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!tagOpen) return
    const q = searchQuery.trim()
    if (q.length < 2) {
      setSearchResults([])
      setSearching(false)
      return
    }

    let cancelled = false
    const timer = setTimeout(async () => {
      setSearching(true)
      try {
        const { data, error } = await elysia.borealis.search.get({
          query: {
            q,
            category: "media",
            limit: 8,
          },
        })
        if (cancelled) return
        if (error) {
          setSearchResults([])
          return
        }
        const results = Array.isArray((data as any)?.results)
          ? ((data as any).results as any[])
              .filter((r) => typeof r?.id === "number" && r?.mediaType)
              .map((r) => ({
                id: Number(r.id),
                mediaType: String(r.mediaType),
                titlePrimary: String(r.titlePrimary || r.titleSecondary || `${r.mediaType} #${r.id}`),
                titleSecondary: r.titleSecondary ?? null,
                coverImage: r.coverImage ?? null,
                format: r.format ?? null,
              }))
          : []
        setSearchResults(results)
      } catch {
        if (!cancelled) setSearchResults([])
      } finally {
        if (!cancelled) setSearching(false)
      }
    }, 260)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [searchQuery, tagOpen])

  useEffect(() => {
    if (!tagOpen) return
    const handlePointerDown = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setTagOpen(false)
      }
    }
    document.addEventListener("mousedown", handlePointerDown)
    return () => document.removeEventListener("mousedown", handlePointerDown)
  }, [tagOpen])

  const handleSubmit = async () => {
    const trimmed = content.trim()
    if (!trimmed || submitting) return
    setSubmitting(true)
    try {
      const { data, error } = await elysia.eleuthia.activity.post({
        content: trimmed,
        isSpoiler,
        isPrivate,
        mediaType: selectedMedia?.mediaType ?? null,
        mediaId: selectedMedia?.id ?? null,
      })

      if (error || !data?.activity) {
        toast.error((error?.value as any)?.detail || (error?.value as any)?.message || t("publishFailed"))
        return
      }

      setContent("")
      setIsSpoiler(false)
      setIsPrivate(false)
      setSelectedMedia(null)
      setSearchQuery("")
      setSearchResults([])
      setTagOpen(false)
      toast.success(t("published"))
      onCreated?.(data.activity as ActivityItem)
    } catch {
      toast.error(t("publishFailed"))
    } finally {
      setSubmitting(false)
    }
  }

  const trimmedLength = content.trim().length

  return (
    <div className={cn("rounded-2xl p-4 shadow-xs border border-border/60 bg-surface/50 transition-colors focus-within:border-border", className)}>
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
            e.preventDefault()
            void handleSubmit()
          }
        }}
        placeholder={t("placeholder")}
        maxLength={2000}
        rows={3}
        className="text-sm min-h-[78px] resize-none border-border/50 bg-background/60 text-foreground placeholder:text-grey-vibrant/70 focus-visible:ring-1"
      />

      {/* Selected media preview */}
      {selectedMedia && (
        <div className="mt-2.5 gap-2 rounded-xl px-2.5 py-1.5 flex items-center justify-between border border-border/60 bg-accent/40">
          <div className="min-w-0 gap-2 flex items-center">
            {resolveCoverUrl(selectedMedia.coverImage, API_URL) ? <img src={resolveCoverUrl(selectedMedia.coverImage, API_URL)!} alt={selectedMedia.titlePrimary} className="h-8 w-6 rounded shrink-0 object-cover" /> : null}
            <div className="min-w-0">
              <p className="text-xs font-medium truncate text-foreground">{selectedMedia.titlePrimary}</p>
              <p className="text-[11px] text-grey-vibrant">{formatMediaTypeBadge(selectedMedia.mediaType)}</p>
            </div>
          </div>
          <Button type="button" variant="ghost" size="xs" onClick={() => setSelectedMedia(null)} aria-label={t("removeTaggedMedia")} className="shrink-0 text-grey-vibrant hover:text-foreground">
            <IconX className="size-3.5" />
          </Button>
        </div>
      )}

      {/* Tag media inline search popover */}
      {tagOpen && (
        <div ref={searchContainerRef} className="mt-2.5 rounded-xl p-2.5 border border-border/60 bg-surface shadow-md">
          <div className="relative flex items-center">
            <IconSearch className="start-2.5 size-3.5 pointer-events-none absolute text-grey-vibrant" />
            <Input autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder={t("searchPlaceholder")} className="h-8 ps-8 pe-7 text-xs" />
            {searching ? (
              <IconLoader2 className="end-2.5 size-3.5 animate-spin absolute text-grey-vibrant" />
            ) : (
              searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("")
                    setSearchResults([])
                  }}
                  aria-label={tCommon("clearSearch")}
                  className="end-2 absolute text-grey-vibrant hover:text-foreground"
                >
                  <IconX className="size-3.5" />
                </button>
              )
            )}
          </div>

          {searchQuery.trim().length >= 2 && (
            <div className="mt-2 max-h-52 space-y-1 overflow-y-auto">
              {searchResults.length === 0 && !searching ? (
                <p className="py-3 text-xs text-center text-grey-vibrant">{t("noMatchingMedia")}</p>
              ) : (
                searchResults.map((item) => {
                  const thumb = resolveCoverUrl(item.coverImage, API_URL)
                  return (
                    <button
                      key={`${item.mediaType}-${item.id}`}
                      type="button"
                      onClick={() => {
                        setSelectedMedia(item)
                        setTagOpen(false)
                        setSearchQuery("")
                        setSearchResults([])
                      }}
                      className="gap-2.5 px-2 py-1.5 flex w-full items-center rounded-lg text-start transition-colors hover:bg-accent/70"
                    >
                      {thumb ? (
                        <img src={thumb} alt={item.titlePrimary} className="h-9 w-6.5 rounded shrink-0 object-cover" />
                      ) : (
                        <div className="h-9 w-6.5 rounded font-medium flex shrink-0 items-center justify-center bg-accent text-[10px] text-grey-vibrant">{item.mediaType.slice(0, 2)}</div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium truncate text-foreground">{item.titlePrimary}</p>
                        {item.titleSecondary && <p className="truncate text-[11px] text-grey-vibrant">{item.titleSecondary}</p>}
                      </div>
                      <Badge variant="secondary" className="font-medium shrink-0 text-[10px]">
                        {formatMediaTypeBadge(item.mediaType)}
                      </Badge>
                    </button>
                  )
                })
              )}
            </div>
          )}
        </div>
      )}

      {/* Footer action controls */}
      <div className="mt-3 gap-2.5 flex flex-wrap items-center justify-between">
        <div className="gap-3 flex flex-wrap items-center">
          <Button type="button" variant={tagOpen || selectedMedia ? "secondary" : "ghost"} size="s" onClick={() => setTagOpen((prev) => !prev)} className="h-7 gap-1.5 px-2.5 text-xs rounded-lg">
            <IconTag className="size-3.5" />
            <span>{selectedMedia ? t("changeMedia") : t("tagMedia")}</span>
          </Button>

          <label className="gap-1.5 text-xs flex cursor-pointer items-center text-grey-vibrant select-none">
            <Switch checked={isSpoiler} onChange={setIsSpoiler} aria-label={t("markSpoiler")} />
            <span className="gap-1 inline-flex items-center">
              <IconEyeOff className="size-3.5" />
              {t("spoiler")}
            </span>
          </label>

          <label className="gap-1.5 text-xs flex cursor-pointer items-center text-grey-vibrant select-none">
            <Switch checked={isPrivate} onChange={setIsPrivate} aria-label={t("makePrivate")} />
            <span className="gap-1 inline-flex items-center">
              <IconLock className="size-3.5" />
              {t("private")}
            </span>
          </label>
        </div>

        <div className="gap-2.5 ms-auto flex items-center">
          {content.length > 0 && <span className={cn("text-[11px] tabular-nums", content.length > 1850 ? "text-amber-500" : "text-grey-vibrant/70")}>{content.length}/2000</span>}
          <Button type="button" size="s" disabled={submitting || trimmedLength === 0} onClick={() => void handleSubmit()} className="h-7 gap-1.5 px-3 text-xs font-medium rounded-lg">
            {submitting ? <IconLoader2 className="size-3.5 animate-spin" /> : <IconSend className="size-3.5" />}
            <span>{t("post")}</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
