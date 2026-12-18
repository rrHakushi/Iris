"use client"

import React, { useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { IconClipboardText, IconFile, IconFolderPlus, IconPlus, IconSend, IconSparkles, IconTrash, IconUpload } from "@NamelessLiberty/hephaestus/icons"
import { Badge, Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Textarea, cn } from "@NamelessLiberty/hephaestus"
import { useTesseract } from "@NamelessLiberty/tesseract/context/tesseract-context"
import { extractDroppedDataTransfer, formatBytes, groupDirectoryInputFiles, type DroppedFolderSpec } from "@NamelessLiberty/tesseract/lib/device-info"
import type { TesseractPeer } from "@NamelessLiberty/tesseract/lib/types"
import { DeviceTypeIcon } from "./device-icon"

export function DirectSendDialog({ targetPeer, onClose }: { targetPeer: TesseractPeer | null; onClose: () => void }) {
  const t = useTranslations("tesseract")
  const { currentUserId, autoAcceptOwnDevices, sendDirectToPeer } = useTesseract()

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const folderInputRef = useRef<HTMLInputElement | null>(null)

  const [files, setFiles] = useState<File[]>([])
  const [folders, setFolders] = useState<DroppedFolderSpec[]>([])
  const [textSnippet, setTextSnippet] = useState("")
  const [isDragging, setIsDragging] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const resetAndClose = () => {
    setFiles([])
    setFolders([])
    setTextSnippet("")
    setIsDragging(false)
    setSubmitting(false)
    onClose()
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    if (!e.dataTransfer) return
    const extracted = await extractDroppedDataTransfer(e.dataTransfer)
    if (extracted.files.length > 0) {
      setFiles((prev) => [...prev, ...extracted.files])
    }
    if (extracted.folders.length > 0) {
      setFolders((prev) => [...prev, ...extracted.folders])
    }
    if (extracted.text) {
      setTextSnippet((prev) => (prev ? `${prev}\n${extracted.text}` : extracted.text!))
    }
  }

  const handleSend = async () => {
    if (!targetPeer) return
    setSubmitting(true)
    const texts = textSnippet.trim() ? [{ content: textSnippet.trim() }] : []
    const ok = await sendDirectToPeer({
      peerId: targetPeer.peerId,
      files,
      folders,
      texts,
    })
    setSubmitting(false)
    if (ok) {
      resetAndClose()
    }
  }

  const totalBytes = files.reduce((acc, f) => acc + f.size, 0) + folders.reduce((acc, fld) => acc + fld.files.reduce((s, f) => s + f.file.size, 0), 0)

  const hasContent = files.length > 0 || folders.length > 0 || textSnippet.trim().length > 0

  const isOwnAutoAcceptPeer = Boolean(targetPeer && currentUserId && targetPeer.user?.id === currentUserId && autoAcceptOwnDevices)

  const folderInputAttrs = {
    webkitdirectory: "",
    directory: "",
  } as React.InputHTMLAttributes<HTMLInputElement>

  return (
    <Dialog
      open={Boolean(targetPeer)}
      onOpenChange={(open) => {
        if (!open) resetAndClose()
      }}
    >
      <DialogContent>
        {targetPeer && (
          <>
            <DialogHeader>
              <DialogTitle className="gap-2 flex items-center">
                <DeviceTypeIcon deviceType={targetPeer.deviceType} className="size-4 text-lime-500" />
                <span>{t("directSend.title", { peer: targetPeer.alias })}</span>
              </DialogTitle>
              <DialogDescription>
                {isOwnAutoAcceptPeer ? (
                  <span className="gap-1 text-lime-600 dark:text-lime-400 inline-flex items-center">
                    <IconSparkles className="size-3.5" />
                    <span>{t("directSend.ownDeviceAutoAcceptHint")}</span>
                  </span>
                ) : (
                  t("directSend.subtitle")
                )}
              </DialogDescription>
            </DialogHeader>

            <div
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={(e) => {
                e.preventDefault()
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  setIsDragging(false)
                }
              }}
              onDrop={handleDrop}
              className={cn("rounded-2xl p-5 flex flex-col items-center justify-center border-2 border-dashed text-center transition-all", isDragging ? "border-lime-500 bg-lime-500/10" : "border-border/80 bg-(--accent)/25")}
            >
              <IconUpload className="mb-2 size-6 text-lime-500" />
              <p className="text-xs font-medium text-foreground">{t("directSend.dropHint")}</p>
              <div className="mt-3 gap-2 flex flex-wrap items-center justify-center">
                <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                  <IconPlus data-icon="inline-start" className="size-3.5" />
                  <span>{t("sharedByYou.addFiles")}</span>
                </Button>
                <Button type="button" variant="outline" onClick={() => folderInputRef.current?.click()}>
                  <IconFolderPlus data-icon="inline-start" className="size-3.5" />
                  <span>{t("sharedByYou.addFolder")}</span>
                </Button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  const picked = e.target.files ? Array.from(e.target.files) : []
                  if (picked.length > 0) setFiles((prev) => [...prev, ...picked])
                  e.target.value = ""
                }}
              />
              <input
                ref={folderInputRef}
                type="file"
                multiple
                {...folderInputAttrs}
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    setFolders((prev) => [...prev, ...groupDirectoryInputFiles(e.target.files!)])
                  }
                  e.target.value = ""
                }}
              />
            </div>

            {(files.length > 0 || folders.length > 0) && (
              <div className="max-h-40 gap-1.5 rounded-xl p-2 flex flex-col overflow-y-auto border border-border/60 bg-background/60">
                {folders.map((folder, idx) => (
                  <div key={`${folder.name}-${idx}`} className="gap-2 px-2.5 py-1.5 text-xs flex items-center justify-between rounded-lg bg-(--accent)/40">
                    <div className="min-w-0 gap-2 flex items-center">
                      <IconFolderPlus className="size-4 text-lime-500 shrink-0" />
                      <span className="font-medium truncate">{folder.name}</span>
                      <Badge variant="secondary">{folder.files.length}</Badge>
                    </div>
                    <Button type="button" iconOnly variant="ghost" onClick={() => setFolders((prev) => prev.filter((_, i) => i !== idx))} aria-label={t("sharedByYou.removeItem")}>
                      <IconTrash className="size-3.5" />
                    </Button>
                  </div>
                ))}

                {files.map((file, idx) => (
                  <div key={`${file.name}-${idx}`} className="gap-2 px-2.5 py-1.5 text-xs flex items-center justify-between rounded-lg bg-(--accent)/40">
                    <div className="min-w-0 gap-2 flex items-center">
                      <IconFile className="size-4 shrink-0 text-(--color-grey-vibrant)" />
                      <span className="truncate">{file.name}</span>
                      <span className="shrink-0 text-[11px] text-(--color-grey-vibrant)">{formatBytes(file.size)}</span>
                    </div>
                    <Button type="button" iconOnly variant="ghost" onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))} aria-label={t("sharedByYou.removeItem")}>
                      <IconTrash className="size-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <div className="gap-1.5 flex flex-col">
              <label className="gap-1.5 text-xs font-medium flex items-center text-(--color-grey-vibrant)">
                <IconClipboardText className="size-3.5" />
                <span>{t("directSend.optionalTextLabel")}</span>
              </label>
              <Textarea value={textSnippet} onChange={(e) => setTextSnippet(e.target.value)} placeholder={t("sharedByYou.textBodyPlaceholder")} rows={2} resize="none" />
            </div>

            <DialogFooter className="sm:justify-between items-center">
              <span className="text-xs text-(--color-grey-vibrant)">{totalBytes > 0 ? t("directSend.totalSize", { size: formatBytes(totalBytes) }) : null}</span>
              <div className="gap-2 flex items-center">
                <Button type="button" variant="outline" onClick={resetAndClose}>
                  {t("common.cancel")}
                </Button>
                <Button type="button" disabled={!hasContent || submitting} onClick={() => void handleSend()}>
                  <IconSend data-icon="inline-start" className="size-4" />
                  <span>{t("directSend.sendButton")}</span>
                </Button>
              </div>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
