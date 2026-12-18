"use client"

import React, { useRef, useState } from "react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { Card, CardHeader, CardTitle, CardContent, ImageCropper, toast } from "@NamelessLiberty/hephaestus"
import { IconUpload, IconDownload, IconTrash, IconUser } from "@NamelessLiberty/hephaestus/icons"
export interface AvatarFrameCardProps {
  avatarUrl?: string | null
  avatarFrame?: string | null
  fallbackInitial?: string
  onPendingAvatarChange: (file: File | null, previewUrl: string | null) => void
  onPendingFrameChange: (file: File | null, previewUrl: string | null) => void
  disabled?: boolean
}

function isValidFrameUrl(url?: string | null): url is string {
  if (!url || typeof url !== "string") return false
  const trimmed = url.trim()
  return trimmed !== "" && trimmed !== "none" && (trimmed.startsWith("/") || trimmed.startsWith("http") || trimmed.startsWith("data:") || trimmed.startsWith("blob:"))
}

export function AvatarFrameCard({ avatarUrl, avatarFrame, fallbackInitial = "U", onPendingAvatarChange, onPendingFrameChange, disabled = false }: AvatarFrameCardProps): React.JSX.Element {
  const t = useTranslations("navigation.settings.account.profile")

  const avatarInputRef = useRef<HTMLInputElement>(null)
  const frameInputRef = useRef<HTMLInputElement>(null)

  const [cropTarget, setCropTarget] = useState<{
    file: File
    title: string
    onComplete: (croppedFile: File) => void
  } | null>(null)

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, type: "avatar" | "avatarFrame") => {
    const file = e.target.files?.[0]
    if (!file) return

    // 10MB limit
    if (file.size > 10 * 1024 * 1024) {
      toast.error(t("fileExceedsLimit"))
      return
    }

    const allowed = type === "avatarFrame" ? ["image/png", "image/webp", "image/svg+xml", "image/gif"] : ["image/png", "image/jpeg", "image/webp", "image/gif"]

    if (!allowed.includes(file.type)) {
      toast.error(
        t("invalidFormat", {
          formats: allowed.map((f) => f.split("/")[1]?.toUpperCase()).join(", "),
        })
      )
      return
    }

    const itemTitle = type === "avatar" ? t("profilePicture") : t("avatarFrame")

    // If SVG, skip cropping
    if (file.type === "image/svg+xml") {
      const previewUrl = URL.createObjectURL(file)
      if (type === "avatar") onPendingAvatarChange(file, previewUrl)
      else onPendingFrameChange(file, previewUrl)

      toast.success(t("assetSelected", { title: itemTitle }))
      e.target.value = ""
      return
    }

    // Prepare crop modal
    setCropTarget({
      file,
      title: itemTitle,
      onComplete: (croppedFile) => {
        const previewUrl = URL.createObjectURL(croppedFile)
        if (type === "avatar") onPendingAvatarChange(croppedFile, previewUrl)
        else onPendingFrameChange(croppedFile, previewUrl)

        toast.success(t("assetCropped", { title: itemTitle }))
      },
    })

    e.target.value = ""
  }

  const handleDownload = (url: string | null | undefined, title: string) => {
    if (!url) return
    const link = document.createElement("a")
    link.href = url
    link.download = `${title.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`
    link.target = "_blank"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success(t("downloadStarted"))
  }

  const hasValidFrame = isValidFrameUrl(avatarFrame)

  return (
    <>
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm font-bold">
            <IconUser className="size-4 text-primary-vibrant" />
            <span>{t("profilePictureAndFrame")}</span>
          </CardTitle>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* 1. Profile Picture (Avatar) */}
            <div className="flex flex-col gap-1.5">
              <input ref={avatarInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => handleFileSelect(e, "avatar")} />

              <span className="truncate text-xs font-semibold text-foreground">{t("profilePicture")}</span>

              <div className="group relative flex h-24 w-full items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-(--accent)/20 transition-all">
                {avatarUrl ? (
                  <>
                    {/* Circular Avatar */}
                    <div className="relative size-16 overflow-hidden rounded-full border border-border/60 bg-background shadow-xs">
                      <Image src={avatarUrl} alt={t("profilePictureAlt")} fill sizes="64px" unoptimized className="object-cover" />
                    </div>

                    {/* On Hover Action Buttons Overlay */}
                    <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/60 opacity-0 backdrop-blur-xs transition-opacity duration-150 group-hover:opacity-100">
                      <span title={t("changeImage")}>
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => avatarInputRef.current?.click()}
                          aria-label={t("changeImage")}
                          className="flex size-7.5 cursor-pointer items-center justify-center rounded-lg bg-background/90 text-foreground shadow-sm transition-transform hover:scale-110 hover:bg-background"
                        >
                          <IconUpload className="size-3.5" />
                        </button>
                      </span>

                      <span title={t("downloadImage")}>
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => handleDownload(avatarUrl, t("profilePicture"))}
                          aria-label={t("downloadImage")}
                          className="flex size-7.5 cursor-pointer items-center justify-center rounded-lg bg-background/90 text-foreground shadow-sm transition-transform hover:scale-110 hover:bg-background"
                        >
                          <IconDownload className="size-3.5" />
                        </button>
                      </span>

                      <span title={t("removeImage")}>
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            onPendingAvatarChange(null, null)
                            toast.info(t("assetRemoved", { title: t("profilePicture") }))
                          }}
                          aria-label={t("removeImage")}
                          className="flex size-7.5 cursor-pointer items-center justify-center rounded-lg bg-background/90 text-negative-vibrant shadow-sm transition-transform hover:scale-110 hover:bg-negative-vibrant/15"
                        >
                          <IconTrash className="size-3.5" />
                        </button>
                      </span>
                    </div>
                  </>
                ) : (
                  /* Empty state */
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => avatarInputRef.current?.click()}
                    className="flex size-full cursor-pointer flex-col items-center justify-center gap-1.5 border border-dashed border-border/70 p-2 text-(--color-grey-vibrant) transition-all hover:border-primary/50 hover:bg-(--accent)/40 hover:text-foreground"
                  >
                    <IconUpload className="size-4 text-(--color-grey-vibrant)" />
                    <span className="text-[11px] font-medium">{t("uploadImage")}</span>
                  </button>
                )}
              </div>
            </div>

            {/* 2. Avatar Frame */}
            <div className="flex flex-col gap-1.5">
              <input ref={frameInputRef} type="file" accept="image/png,image/webp,image/svg+xml,image/gif" className="hidden" onChange={(e) => handleFileSelect(e, "avatarFrame")} />

              <span className="truncate text-xs font-semibold text-foreground">{t("avatarFrame")}</span>

              <div className="group relative flex h-24 w-full items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-(--accent)/20 transition-all">
                {hasValidFrame ? (
                  <>
                    {/* Avatar with Frame Preview */}
                    <div className="relative flex size-18 items-center justify-center">
                      <div className="relative flex size-12 items-center justify-center overflow-hidden rounded-full border border-border/60 bg-background">
                        {avatarUrl ? <Image src={avatarUrl} alt={t("avatarAlt")} fill sizes="48px" unoptimized className="object-cover" /> : <span className="text-sm font-bold text-primary-vibrant/80 uppercase select-none">{fallbackInitial}</span>}
                      </div>
                      <div className="pointer-events-none absolute inset-0 z-10 size-18 select-none">
                        <Image src={avatarFrame!} alt={t("avatarFrameAlt")} fill sizes="72px" unoptimized className="object-contain" />
                      </div>
                    </div>

                    {/* On Hover Action Buttons Overlay */}
                    <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/60 opacity-0 backdrop-blur-xs transition-opacity duration-150 group-hover:opacity-100">
                      <span title={t("changeFrame")}>
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => frameInputRef.current?.click()}
                          aria-label={t("changeFrame")}
                          className="flex size-7.5 cursor-pointer items-center justify-center rounded-lg bg-background/90 text-foreground shadow-sm transition-transform hover:scale-110 hover:bg-background"
                        >
                          <IconUpload className="size-3.5" />
                        </button>
                      </span>

                      <span title={t("downloadFrame")}>
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => handleDownload(avatarFrame, t("avatarFrame"))}
                          aria-label={t("downloadFrame")}
                          className="flex size-7.5 cursor-pointer items-center justify-center rounded-lg bg-background/90 text-foreground shadow-sm transition-transform hover:scale-110 hover:bg-background"
                        >
                          <IconDownload className="size-3.5" />
                        </button>
                      </span>

                      <span title={t("removeFrame")}>
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            onPendingFrameChange(null, null)
                            toast.info(t("assetRemoved", { title: t("avatarFrame") }))
                          }}
                          aria-label={t("removeFrame")}
                          className="flex size-7.5 cursor-pointer items-center justify-center rounded-lg bg-background/90 text-negative-vibrant shadow-sm transition-transform hover:scale-110 hover:bg-negative-vibrant/15"
                        >
                          <IconTrash className="size-3.5" />
                        </button>
                      </span>
                    </div>
                  </>
                ) : (
                  /* Empty state */
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => frameInputRef.current?.click()}
                    className="flex size-full cursor-pointer flex-col items-center justify-center gap-1.5 border border-dashed border-border/70 p-2 text-(--color-grey-vibrant) transition-all hover:border-primary/50 hover:bg-(--accent)/40 hover:text-foreground"
                  >
                    <IconUpload className="size-4 text-(--color-grey-vibrant)" />
                    <span className="text-[11px] font-medium">{t("uploadFrame")}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Shared Cropper Modal */}
      {cropTarget && (
        <ImageCropper
          open={Boolean(cropTarget)}
          onOpenChange={(open) => {
            if (!open) setCropTarget(null)
          }}
          imageFile={cropTarget.file}
          aspectRatio="square"
          title={t("cropTitle", { title: cropTarget.title })}
          onCropComplete={(croppedFile) => {
            cropTarget.onComplete(croppedFile)
            setCropTarget(null)
          }}
        />
      )}
    </>
  )
}
