"use client"

import React, { memo, useState, useEffect, useMemo } from "react"
import type { SearchResult } from "./types"
import { KiroshiImageLightbox } from "./kiroshi-image-lightbox"
import { cn } from "@workspace/ui/lib/utils"
import { trackKiroshiClick } from "@NamelessLiberty/kiroshi/lib/kiroshi-tracking"

export interface KiroshiImagesGridProps {
  results: SearchResult[]
  query?: string
  className?: string
}

function useColumnCount(): number {
  const [columns, setColumns] = useState(4)

  useEffect(() => {
    function calculateColumns() {
      const w = window.innerWidth
      if (w < 640) return 2
      if (w < 768) return 3
      if (w < 1024) return 4
      if (w < 1280) return 5
      if (w < 1536) return 6
      return 7
    }

    setColumns(calculateColumns())

    const handleResize = () => {
      setColumns(calculateColumns())
    }

    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  return columns
}

function parseAspectRatio(resolution?: string | null): number | undefined {
  if (!resolution) return undefined
  const match = resolution.match(/(\d+)\s*[xÃ—]\s*(\d+)/i)
  if (match && match[1] && match[2]) {
    const w = parseInt(match[1], 10)
    const h = parseInt(match[2], 10)
    if (w > 0 && h > 0) {
      return w / h
    }
  }
  return undefined
}

export const KiroshiImagesGrid = memo(function KiroshiImagesGrid({
  results,
  query,
  className,
}: KiroshiImagesGridProps): React.JSX.Element {
  const [selectedImage, setSelectedImage] = useState<SearchResult | null>(null)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const columnCount = useColumnCount()

  const handleOpenLightbox = (item: SearchResult) => {
    trackKiroshiClick({
      url: item.url,
      title: item.title,
      category: "images",
      thumbnail: item.img_src || item.thumbnail || undefined,
      query,
    })
    setSelectedImage(item)
    setLightboxOpen(true)
  }

  // Filter results that have valid image URLs
  const validImages = useMemo(
    () => results.filter((res) => Boolean(res.img_src || res.thumbnail)),
    [results]
  )

  // Distribute items deterministically into fixed column stacks to prevent layout shift on infinite scroll
  const columns = useMemo(() => {
    const cols: SearchResult[][] = Array.from({ length: columnCount }, () => [])
    validImages.forEach((img, idx) => {
      const targetCol = cols[idx % columnCount]
      if (targetCol) {
        targetCol.push(img)
      }
    })
    return cols
  }, [validImages, columnCount])

  return (
    <>
      <div className={cn("flex w-full items-start gap-3.5", className)}>
        {columns.map((columnImages, colIndex) => (
          <div key={colIndex} className="flex min-w-0 flex-1 flex-col gap-3.5">
            {columnImages.map((res, itemIndex) => {
              const imgUrl = res.img_src || res.thumbnail || ""
              const ratio = parseAspectRatio(res.resolution)

              return (
                <button
                  key={`${res.url}-${itemIndex}`}
                  type="button"
                  onClick={() => handleOpenLightbox(res)}
                  className="group relative block w-full shrink-0 cursor-pointer overflow-hidden rounded-xl border border-border/40 bg-card text-start transition-all duration-200 hover:border-primary/50 hover:shadow-xl focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                >
                  <div
                    className="relative w-full overflow-hidden bg-muted/30"
                    style={ratio ? { aspectRatio: String(ratio) } : undefined}
                  >
                    <img
                      src={imgUrl}
                      alt={res.title}
                      className="h-auto w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      loading="lazy"
                      onError={(e) => {
                        const parentBtn = e.currentTarget.closest("button")
                        if (parentBtn) parentBtn.style.display = "none"
                      }}
                    />
                  </div>

                  {/* Hover overlay hint */}
                  <div className="pointer-events-none absolute inset-0 flex items-end bg-gradient-to-t from-black/75 via-black/10 to-transparent p-2.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                    <span className="line-clamp-1 text-[11px] font-medium text-white drop-shadow-xs">
                      {res.title}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        ))}
      </div>

      <KiroshiImageLightbox
        item={selectedImage}
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
      />
    </>
  )
})
