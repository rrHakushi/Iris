"use client"

import React, { useMemo, useState } from "react"
import { IconMicrophone, IconCopy, IconCheck, IconChevronDown, IconChevronUp } from "@NamelessLiberty/hephaestus/icons"
import { Button } from "@NamelessLiberty/hephaestus"
import { Badge } from "@NamelessLiberty/hephaestus"
import { cn } from "@NamelessLiberty/hephaestus"
import { toast } from "@NamelessLiberty/hephaestus"
import { useTranslations } from "next-intl"
interface MusicLyricsProps {
  lyrics?: string | null
  syncedLyrics?: string | null
  title?: string
  artist?: string | null
  defaultExpanded?: boolean
  className?: string
}

export function MusicLyrics({ lyrics, syncedLyrics, title, artist, defaultExpanded = false, className }: MusicLyricsProps) {
  const t = useTranslations("borealis.mediaDetail")
  const [copied, setCopied] = useState(false)
  const [showSynced, setShowSynced] = useState(false)
  const [isExpanded, setIsExpanded] = useState(defaultExpanded)

  const hasSynced = Boolean(syncedLyrics && syncedLyrics.trim().length > 0)
  const hasPlain = Boolean(lyrics && lyrics.trim().length > 0)

  // Default active text
  const activeText = useMemo(() => {
    if (showSynced && hasSynced) {
      return syncedLyrics!
    }
    if (hasPlain) {
      return lyrics!
    }
    if (hasSynced) {
      return syncedLyrics!
    }
    return ""
  }, [showSynced, hasSynced, hasPlain, syncedLyrics, lyrics])

  // Parse lines for synced view or line count
  const parsedLines = useMemo(() => {
    if (!activeText) return []
    return activeText.split("\n").map((line) => {
      if (showSynced && hasSynced) {
        const match = line.match(/^\[(\d{1,2}:\d{2}(?:\.\d{1,3})?)\](.*)$/)
        if (match && match[1] && match[2] !== undefined) {
          return {
            timestamp: match[1],
            text: match[2].trim(),
          }
        }
      }
      return {
        timestamp: null,
        text: line,
      }
    })
  }, [activeText, showSynced, hasSynced])

  const nonEmptyLinesCount = useMemo(() => {
    return parsedLines.filter((l) => l.text.trim().length > 0).length
  }, [parsedLines])

  const isLong = nonEmptyLinesCount > 20 || activeText.length > 700

  const handleCopy = () => {
    if (!activeText) return
    navigator.clipboard.writeText(activeText)
    setCopied(true)
    toast.success("Lyrics copied to clipboard")
    setTimeout(() => setCopied(false), 2000)
  }

  if (!hasPlain && !hasSynced) {
    return null
  }

  return (
    <section aria-labelledby="lyrics-section-heading" className={cn("gap-3 flex flex-col", className)}>
      {/* Header bar */}
      <div className="gap-3 flex flex-wrap items-center justify-between">
        <div className="gap-2 flex items-center">
          <div className="size-7 flex items-center justify-center rounded-lg bg-primary-vibrant/10 text-primary-vibrant">
            <IconMicrophone className="size-4" aria-hidden="true" />
          </div>
          <div className="gap-2 flex items-baseline">
            <h2 id="lyrics-section-heading" className="text-base font-semibold text-foreground">
              Lyrics
            </h2>
            {artist && (
              <span className="text-xs sm:inline hidden text-grey-vibrant">
                {title ? `"${title}" by ` : "by "}
                {artist}
              </span>
            )}
          </div>
        </div>

        <div className="gap-1.5 flex items-center">
          {hasSynced && hasPlain && (
            <Button variant="outline" size="s" onClick={() => setShowSynced((prev) => !prev)} className="h-7 rounded-xl px-2.5 text-xs font-medium">
              {showSynced ? "Plain Text" : "Synced (LRC)"}
            </Button>
          )}

          <Button variant="ghost" size="s" onClick={handleCopy} className="h-7 gap-1.5 rounded-xl px-2.5 text-xs font-medium text-grey-vibrant hover:text-foreground">
            {copied ? <IconCheck className="size-3.5 text-primary-vibrant" aria-hidden="true" /> : <IconCopy className="size-3.5" aria-hidden="true" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </Button>
        </div>
      </div>

      {/* Lyrics Container */}
      <div className={cn("rounded-2xl p-5 shadow-xs sm:p-6 border border-border/40 bg-surface/60 transition-all", !isExpanded && isLong && "relative max-h-[400px] overflow-hidden")}>
        <div className="gap-1 flex flex-col select-text">
          {parsedLines.map((line, idx) => {
            if (!line.text && !line.timestamp) {
              return <div key={idx} className="h-3.5" />
            }

            return (
              <div key={idx} className="gap-3 text-sm leading-relaxed flex items-baseline text-foreground/90">
                {line.timestamp && <span className="shrink-0 font-mono text-[11px] text-grey-vibrant/70 select-none">[{line.timestamp}]</span>}
                <span className="break-words">{line.text || " "}</span>
              </div>
            )
          })}
        </div>

        {/* Gradient fade and Expand button when collapsed */}
        {!isExpanded && isLong && (
          <div className="inset-x-0 bottom-0 h-24 from-card via-card/90 pb-3 absolute flex items-end justify-center bg-gradient-to-t to-transparent">
            <Button variant="secondary" size="s" onClick={() => setIsExpanded(true)} className="h-8 gap-1.5 rounded-xl px-3.5 text-xs font-medium shadow-xs border border-border/40 bg-background/95 hover:bg-accent">
              <span>Show full lyrics ({nonEmptyLinesCount} lines)</span>
              <IconChevronDown className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>

      {/* Collapse button when expanded */}
      {isExpanded && isLong && !defaultExpanded && (
        <div className="pt-1 flex justify-center">
          <Button variant="ghost" size="s" onClick={() => setIsExpanded(false)} className="h-7 gap-1.5 rounded-xl text-xs font-medium text-grey-vibrant hover:text-foreground">
            <span>{t("showLess")}</span>
            <IconChevronUp className="size-3.5" aria-hidden="true" />
          </Button>
        </div>
      )}
    </section>
  )
}
