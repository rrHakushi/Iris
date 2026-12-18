"use client"

import React, { useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import ePub, { type Book as EpubBook, type NavItem, type Rendition } from "epubjs"
import {
  Badge,
  Button,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownTrigger,
  Spinner,
  toast,
} from "@NamelessLiberty/hephaestus"
import {
  IconArrowLeft,
  IconBook,
  IconCheck,
  IconList,
} from "@NamelessLiberty/hephaestus/icons"
import { borealisLibraryClient, type PlaybackManifest } from "./library-client"

export interface BookReaderProps {
  manifest: PlaybackManifest
}

const HIGHLIGHT_ATTR = "data-iris-active-line"

export function BookReader({ manifest }: BookReaderProps) {
  const router = useRouter()
  const isPdf =
    (manifest.file.container ?? "").toLowerCase() === "pdf" ||
    manifest.file.fileName.toLowerCase().endsWith(".pdf")
  const streamUrl = borealisLibraryClient.getStreamUrl(manifest.file.id, { mode: "direct" })

  const containerRef = useRef<HTMLDivElement | null>(null)
  const bookRef = useRef<EpubBook | null>(null)
  const renditionRef = useRef<Rendition | null>(null)
  const hideHudTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hideBottomTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Line highlight state inside the active EPUB iframe document
  const activeLinesRef = useRef<HTMLElement[]>([])
  const activeLineIdxRef = useRef<number | null>(null)
  const pendingHighlightEdgeRef = useRef<"first" | "last" | null>(null)

  const [loading, setLoading] = useState(!isPdf)
  const [error, setError] = useState<string | null>(null)
  const [toc, setToc] = useState<NavItem[]>([])
  const [progressPct, setProgressPct] = useState<number>(
    manifest.completed ? 100 : Math.round(manifest.resumePositionSec || 0)
  )
  const [currentPage, setCurrentPage] = useState<number>(1)
  const [totalPages, setTotalPages] = useState<number>(1)
  const [hudVisible, setHudVisible] = useState(true)
  const [bottomBarVisible, setBottomBarVisible] = useState(false)
  const [saving, setSaving] = useState(false)

  const revealHud = useCallback(() => {
    setHudVisible(true)
    if (hideHudTimerRef.current) clearTimeout(hideHudTimerRef.current)
    hideHudTimerRef.current = setTimeout(() => {
      setHudVisible(false)
    }, 3000)
  }, [])

  const revealBottomBar = useCallback(() => {
    setBottomBarVisible(true)
    if (hideBottomTimerRef.current) clearTimeout(hideBottomTimerRef.current)
    hideBottomTimerRef.current = setTimeout(() => {
      setBottomBarVisible(false)
    }, 2500)
  }, [])

  useEffect(() => {
    revealHud()
    return () => {
      if (hideHudTimerRef.current) clearTimeout(hideHudTimerRef.current)
      if (hideBottomTimerRef.current) clearTimeout(hideBottomTimerRef.current)
    }
  }, [revealHud])

  const activeDocRef = useRef<Document | null>(null)

  const applyLineHighlight = useCallback((idx: number | null) => {
    const lines = activeLinesRef.current
    for (let i = 0; i < lines.length; i++) {
      const el = lines[i]
      if (!el) continue
      if (idx !== null && i === idx) {
        el.setAttribute(HIGHLIGHT_ATTR, "true")
      } else {
        el.removeAttribute(HIGHLIGHT_ATTR)
      }
    }
    activeLineIdxRef.current = idx
  }, [])

  const isElementVisibleInSpread = (el: HTMLElement): boolean => {
    const doc = activeDocRef.current
    const viewWidth = doc?.defaultView?.innerWidth ?? window.innerWidth
    const rect = el.getBoundingClientRect()
    return rect.right > 0 && rect.left < viewWidth
  }

  const moveLineHighlight = useCallback(
    (delta: 1 | -1) => {
      const lines = activeLinesRef.current
      if (lines.length === 0) return

      const current = activeLineIdxRef.current
      if (current === null) {
        const visibleIdx =
          delta > 0
            ? lines.findIndex((el) => isElementVisibleInSpread(el))
            : [...lines].reverse().findIndex((el) => isElementVisibleInSpread(el))
        const resolved =
          delta > 0
            ? visibleIdx >= 0
              ? visibleIdx
              : 0
            : visibleIdx >= 0
              ? lines.length - 1 - visibleIdx
              : lines.length - 1
        applyLineHighlight(resolved)
        return
      }

      const next = current + delta
      if (next >= 0 && next < lines.length) {
        const nextEl = lines[next]!
        applyLineHighlight(next)
        if (!isElementVisibleInSpread(nextEl)) {
          if (delta > 0) void renditionRef.current?.next()
          else void renditionRef.current?.prev()
        }
        return
      }

      // Reached edge of current section/page: turn page and highlight edge line
      pendingHighlightEdgeRef.current = delta > 0 ? "first" : "last"
      if (delta > 0) void renditionRef.current?.next()
      else void renditionRef.current?.prev()
    },
    [applyLineHighlight]
  )

  const handleReaderKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault()
        void renditionRef.current?.prev()
      } else if (e.key === "ArrowRight") {
        e.preventDefault()
        void renditionRef.current?.next()
      } else if (e.key === "ArrowDown") {
        e.preventDefault()
        moveLineHighlight(1)
      } else if (e.key === "ArrowUp") {
        e.preventDefault()
        moveLineHighlight(-1)
      } else if (e.key === "Escape") {
        applyLineHighlight(null)
      }
    },
    [applyLineHighlight, moveLineHighlight]
  )

  const handleKeyDownRef = useRef(handleReaderKeyDown)
  handleKeyDownRef.current = handleReaderKeyDown

  useEffect(() => {
    if (isPdf) return
    let cancelled = false

    const init = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(streamUrl, { credentials: "include" })
        if (!res.ok) throw new Error(`Failed to load EPUB (${res.status})`)
        const buffer = await res.arrayBuffer()
        if (cancelled || !containerRef.current) return

        const book = ePub(buffer)
        bookRef.current = book
        const rendition = book.renderTo(containerRef.current, {
          width: "100%",
          height: "100%",
          spread: "always",
        })
        renditionRef.current = rendition

        const computed = window.getComputedStyle(document.body)
        const themeBg = computed.backgroundColor || "transparent"
        const themeFg = computed.color || "inherit"

        rendition.themes.default({
          html: {
            background: `${themeBg} !important`,
          },
          body: {
            color: `${themeFg} !important`,
            background: `${themeBg} !important`,
            "font-family": "Georgia, 'Times New Roman', serif !important",
            "font-size": "18px !important",
            "line-height": "1.75 !important",
            padding: "32px 24px !important",
          },
          "img, svg, image": {
            "max-width": "100% !important",
            "max-height": "88vh !important",
            width: "auto !important",
            height: "auto !important",
            "object-fit": "contain !important",
            display: "block !important",
            margin: "0 auto !important",
          },
          "a, a:link": { color: "#a78bfa !important" },
          [`[${HIGHLIGHT_ATTR}="true"]`]: {
            background: "rgba(167, 139, 250, 0.16) !important",
            "border-radius": "4px !important",
            transition: "background 150ms ease",
          },
        })

        // Collect readable lines/paragraphs and wire mouse/keyboard inside the EPUB iframe
        rendition.hooks.content.register((contents: { document: Document }) => {
          const doc = contents.document
          activeDocRef.current = doc
          const nodes = Array.from(
            doc.querySelectorAll<HTMLElement>("p, h1, h2, h3, h4, h5, h6, li, blockquote")
          ).filter((el) => (el.textContent?.trim().length ?? 0) > 0)

          activeLinesRef.current = nodes
          activeLineIdxRef.current = null

          if (pendingHighlightEdgeRef.current && nodes.length > 0) {
            const targetIdx = pendingHighlightEdgeRef.current === "first" ? 0 : nodes.length - 1
            pendingHighlightEdgeRef.current = null
            applyLineHighlight(targetIdx)
          }

          nodes.forEach((el, idx) => {
            el.style.cursor = "pointer"
            el.addEventListener("click", () => {
              applyLineHighlight(activeLineIdxRef.current === idx ? null : idx)
            })
          })

          doc.addEventListener("mousemove", () => revealHud())
          doc.addEventListener("keydown", (ev) => handleKeyDownRef.current(ev))

          // Touch swipe left/right to turn pages + tap to toggle HUD on touchscreens
          let touchStartX = 0
          let touchStartY = 0
          doc.addEventListener(
            "touchstart",
            (ev) => {
              const t = ev.touches[0]
              if (!t) return
              touchStartX = t.clientX
              touchStartY = t.clientY
            },
            { passive: true }
          )
          doc.addEventListener(
            "touchend",
            (ev) => {
              const t = ev.changedTouches[0]
              if (!t) return
              const dx = t.clientX - touchStartX
              const dy = t.clientY - touchStartY
              if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                if (dx < 0) void rendition.next()
                else void rendition.prev()
              } else if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
                revealHud()
              }
            },
            { passive: true }
          )
        })

        rendition.on("keydown", (ev: KeyboardEvent) => handleKeyDownRef.current(ev))

        await book.ready
        const nav = await book.loaded.navigation
        if (!cancelled) setToc(nav.toc ?? [])

        await book.locations.generate(1600)
        if (cancelled) return

        const locTotal = Math.max(1, (book.locations as unknown as { length: () => number }).length?.() ?? 1)
        setTotalPages(locTotal)

        const resumePct = manifest.completed ? 0 : manifest.resumePositionSec
        const resumeCfi =
          resumePct > 0 && resumePct < 100
            ? book.locations.cfiFromPercentage(resumePct / 100)
            : undefined

        await rendition.display(resumeCfi || undefined)
        if (cancelled) return

        const updateLocationState = (cfi?: string) => {
          if (!cfi) return
          const pctFloat = book.locations.percentageFromCfi(cfi) || 0
          const pct = Math.min(100, Math.max(0, Math.round(pctFloat * 100)))
          const pageNum = Math.min(locTotal, Math.max(1, Math.round(pctFloat * locTotal) || 1))
          setCurrentPage(pageNum)
          setProgressPct(manifest.completed ? 100 : pct)
          return pct
        }

        const initialLoc = rendition.currentLocation() as unknown as { start?: { cfi?: string } } | undefined
        updateLocationState(initialLoc?.start?.cfi)

        rendition.on("relocated", (location: { start?: { cfi?: string } }) => {
          revealBottomBar()
          const pct = updateLocationState(location?.start?.cfi)
          if (pct === undefined) return
          if (manifest.completed && pct === 0) return

          void borealisLibraryClient
            .saveProgress(manifest.file.id, {
              positionSec: pct,
              durationSec: 100,
            })
            .then((r) => {
              if (r.scrobbled && r.scrobbleMessage) {
                toast.success(r.scrobbleMessage)
              }
            })
            .catch(() => {})
        })

        setLoading(false)
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to render EPUB")
          setLoading(false)
        }
      }
    }

    void init()

    return () => {
      cancelled = true
      try {
        renditionRef.current?.destroy()
        bookRef.current?.destroy()
      } catch {
        /* ignored */
      }
    }
  }, [applyLineHighlight, isPdf, manifest.completed, manifest.file.id, manifest.resumePositionSec, revealBottomBar, revealHud, streamUrl])

  useEffect(() => {
    if (isPdf) return
    const onKey = (e: KeyboardEvent) => handleKeyDownRef.current(e)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [isPdf])

  const navigateToChapter = (href: string) => {
    const book = bookRef.current
    const rendition = renditionRef.current
    if (!book || !rendition) return

    const [rawPath, hash] = href.split("#")
    const cleanPath = rawPath ? decodeURIComponent(rawPath) : ""
    const spineItems = (book.spine as unknown as { items?: Array<{ href?: string }> })?.items ?? []
    const spineMatch =
      book.spine.get(href) ??
      (cleanPath ? book.spine.get(cleanPath) : null) ??
      spineItems.find(
        (s) =>
          s.href &&
          (s.href === cleanPath ||
            s.href.endsWith(`/${cleanPath}`) ||
            (cleanPath && cleanPath.endsWith(`/${s.href}`)))
      )

    const target = spineMatch?.href ? (hash ? `${spineMatch.href}#${hash}` : spineMatch.href) : href
    void rendition.display(target).catch(() => {
      if (spineMatch?.href) {
        void rendition.display(spineMatch.href).catch(() => {})
      }
    })
  }

  const jumpToPercent = (ratio: number) => {
    const book = bookRef.current
    const rendition = renditionRef.current
    if (!book || !rendition) return
    const cfi = book.locations.cfiFromPercentage(Math.min(1, Math.max(0, ratio)))
    if (cfi) void rendition.display(cfi)
  }

  const handleMarkCompleted = async () => {
    setSaving(true)
    try {
      const res = await borealisLibraryClient.saveProgress(manifest.file.id, {
        positionSec: 100,
        durationSec: 100,
      })
      setProgressPct(100)
      toast.success(res.scrobbleMessage || "Marked as completed")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save progress")
    } finally {
      setSaving(false)
    }
  }

  const goBack = () => {
    router.push(`/borealis/library/${manifest.file.libraryId}`)
  }

  return (
    <div
      onMouseMove={revealHud}
      className="fixed inset-0 z-50 flex flex-col bg-background text-foreground select-none"
    >
      {/* Floating Immersive Top HUD */}
      <div
        className={`pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 bg-gradient-to-b from-black/85 via-black/50 to-transparent px-3 py-2.5 transition-opacity duration-300 sm:gap-3 sm:px-5 sm:py-3 ${
          hudVisible || isPdf ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="pointer-events-auto flex min-w-0 flex-1 items-center gap-2 overflow-hidden sm:gap-3">
          <Button variant="ghost" onClick={goBack} className="shrink-0 px-2 text-white hover:bg-white/10 sm:px-3">
            <IconArrowLeft className="size-4 sm:mr-1.5" />
            <span className="hidden sm:inline">Back</span>
          </Button>
          <IconBook className="hidden size-4 shrink-0 text-primary sm:block" />
          <span className="truncate text-xs font-semibold sm:text-sm">{manifest.item.title}</span>
          <Badge variant="secondary" className="hidden shrink-0 sm:inline-flex">
            {isPdf ? "PDF" : "EPUB"}
          </Badge>
          {manifest.completed && (
            <Badge variant="primary" className="hidden shrink-0 sm:inline-flex">
              Completed
            </Badge>
          )}
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          {!isPdf && (
            <Dropdown>
              <DropdownTrigger variant="outline" className="border-white/20 bg-black/40 text-white hover:bg-white/10">
                <IconList className="mr-1.5 size-4" />
                Chapters
              </DropdownTrigger>
              <DropdownContent align="end" className="max-h-80 w-72 overflow-y-auto">
                {toc.length === 0 ? (
                  <DropdownItem disabled>No chapters found</DropdownItem>
                ) : (
                  toc.map((chapter) => (
                    <DropdownItem
                      key={chapter.id || chapter.href}
                      onClick={() => navigateToChapter(chapter.href)}
                    >
                      <span className="truncate">{chapter.label}</span>
                    </DropdownItem>
                  ))
                )}
              </DropdownContent>
            </Dropdown>
          )}
          <Button variant="primary" disabled={saving} onClick={() => void handleMarkCompleted()}>
            <IconCheck className="mr-1.5 size-4" />
            {saving ? "Saving..." : "Mark Read"}
          </Button>
        </div>
      </div>

      {/* Main Immersive Reading Surface */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center">
        {isPdf ? (
          <iframe src={streamUrl} title={manifest.item.title} className="size-full border-0 bg-white pt-14" />
        ) : (
          <div className="relative size-full">
            {loading && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-background">
                <Spinner className="size-8" />
              </div>
            )}
            {error && (
              <div className="flex size-full items-center justify-center p-6 text-sm text-destructive">{error}</div>
            )}

            <div
              ref={containerRef}
              className="size-full"
            />
          </div>
        )}
      </div>

      {/* Floating Bottom Progress Bar */}
      {!isPdf && (
        <div
          className={`pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col gap-1.5 bg-gradient-to-t from-black/85 via-black/55 to-transparent px-6 py-3 transition-opacity duration-300 ${
            hudVisible || bottomBarVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="pointer-events-auto mx-auto flex w-full max-w-4xl items-center gap-4">
            <span className="shrink-0 font-mono text-xs text-white/75">
              Page {currentPage} / {totalPages}
            </span>

            <div
              role="slider"
              tabIndex={0}
              aria-label="Book reading progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPct}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect()
                const ratio = (e.clientX - rect.left) / rect.width
                jumpToPercent(ratio)
              }}
              className="relative h-1.5 flex-1 cursor-pointer overflow-hidden rounded-full bg-white/15"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-200"
                style={{ width: `${Math.min(100, Math.max(0, (currentPage / Math.max(1, totalPages)) * 100))}%` }}
              />
            </div>

            <span className="shrink-0 font-mono text-xs text-white/75">{progressPct}%</span>
            <span className="hidden shrink-0 text-[11px] text-white/45 sm:inline">
              ←/→ Page · ↑/↓ Line
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
