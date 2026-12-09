"use client"

import React, { memo, useState } from "react"
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Separator,
} from "@NamelessLiberty/hephaestus"
import { IconExternalLink, IconCopy, IconCheck, IconPhoto, IconWorld } from "@NamelessLiberty/hephaestus/icons"
import { toast } from "sonner"
import { trackKiroshiClick } from "@NamelessLiberty/kiroshi/lib/kiroshi-tracking"
import type { SearchResult } from "./types"

export interface KiroshiImageLightboxProps {
  item: SearchResult | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export const KiroshiImageLightbox = memo(function KiroshiImageLightbox({ item, open, onOpenChange }: KiroshiImageLightboxProps): React.JSX.Element | null {
  const [copied, setCopied] = useState(false)
  const [imageError, setImageError] = useState(false)

  if (!item) return null

  const imageUrl = item.img_src || item.thumbnail || ""
  let domain = ""
  try {
    domain = new URL(item.url).hostname.replace(/^www\./, "")
  } catch {
    domain = item.url
  }

  const handleCopyLink = () => {
    if (!imageUrl) return
    navigator.clipboard.writeText(imageUrl)
    setCopied(true)
    toast.success("Image URL copied to clipboard")
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent borderRadius="xl" className="w-[95vw] max-w-3xl gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <div className="relative flex max-h-[65vh] w-full items-center justify-center overflow-hidden bg-black/50">
          {imageUrl && !imageError ? (
            <img src={imageUrl} alt={item.title} onError={() => setImageError(true)} className="max-h-[65vh] w-auto max-w-full object-contain transition-all" />
          ) : (
            <div className="flex h-64 w-full flex-col items-center justify-center gap-2 text-(--color-dim-pastel)">
              <IconPhoto className="size-12 opacity-40" />
              <span className="text-xs">Image unavailable</span>
            </div>
          )}
        </div>

        <div className="space-y-3 p-4 sm:p-5">
          <DialogHeader className="space-y-1 text-start">
            <div className="flex items-center gap-2 text-xs text-(--color-dim-pastel)">
              <IconWorld className="size-3.5 shrink-0" />
              <span className="font-mono">{domain}</span>
              {item.resolution && (
                <Badge variant="outline" size="xs" className="font-mono">
                  {item.resolution}
                </Badge>
              )}
            </div>
            <DialogTitle className="text-base leading-snug font-semibold sm:text-lg">{item.title}</DialogTitle>
            {item.content && <DialogDescription className="line-clamp-2 text-xs text-(--color-dim-pastel)">{item.content}</DialogDescription>}
          </DialogHeader>

          <Separator />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              size="s"
              onClick={handleCopyLink}
              startIcon={copied ? <IconCheck className="size-3.5 text-(--color-positive-vibrant)" /> : <IconCopy className="size-3.5" />}
            >
              Copy Image Link
            </Button>

            <div className="flex items-center gap-2">
              {imageUrl && (
                <Button
                  href={imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="ghost"
                  size="s"
                  endIcon={<IconExternalLink className="size-3" />}
                  onClick={() =>
                    trackKiroshiClick({
                      url: imageUrl,
                      title: item.title,
                      category: "images",
                      thumbnail: imageUrl,
                    })
                  }
                >
                  Direct Image
                </Button>
              )}
              <Button
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                variant="primary"
                size="s"
                endIcon={<IconExternalLink className="size-3.5" />}
                onClick={() =>
                  trackKiroshiClick({
                    url: item.url,
                    title: item.title,
                    category: "images",
                    thumbnail: imageUrl,
                  })
                }
              >
                Visit Website
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
})
