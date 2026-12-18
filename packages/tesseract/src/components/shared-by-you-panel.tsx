"use client"

import React, { useRef, useState } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { IconCheck, IconClipboardText, IconFile, IconFolderPlus, IconLink, IconLock, IconPencil, IconPlus, IconTrash, IconUpload, IconX } from "@NamelessLiberty/hephaestus/icons"
import { Button, Input, ScrollContainer, Textarea, cn } from "@NamelessLiberty/hephaestus"
import { useTesseract } from "@NamelessLiberty/tesseract/context/tesseract-context"
import { formatBytes, groupDirectoryInputFiles } from "@NamelessLiberty/tesseract/lib/device-info"
import { DeviceTypeIcon } from "./device-icon"

export function SharedByYouPanel() {
  const t = useTranslations("tesseract")
  const { isAuthenticated, alias, setAlias, deviceInfo, sharedByYou, addFilesToShelf, addFoldersToShelf, addTextToShelf, removeLocalItem, clearLocalShelf, handleDataTransferDropOrPaste } = useTesseract()

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const folderInputRef = useRef<HTMLInputElement | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [showTextComposer, setShowTextComposer] = useState(false)
  const [textTitle, setTextTitle] = useState("")
  const [textBody, setTextBody] = useState("")
  const [editingAlias, setEditingAlias] = useState(false)
  const [draftAlias, setDraftAlias] = useState(alias)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.currentTarget.contains(e.relatedTarget as Node)) return
    setIsDragging(false)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    if (e.dataTransfer) {
      await handleDataTransferDropOrPaste(e.dataTransfer, "drop")
    }
  }

  const handleSubmitText = (e: React.FormEvent) => {
    e.preventDefault()
    if (!textBody.trim()) return
    addTextToShelf(textBody, textTitle)
    setTextTitle("")
    setTextBody("")
    setShowTextComposer(false)
  }

  const folderInputAttrs = {
    webkitdirectory: "",
    directory: "",
  } as React.InputHTMLAttributes<HTMLInputElement>

  return (
    <section className="min-h-0 rounded-2xl p-4 shadow-xs flex flex-1 flex-col border border-border/70 bg-(--surface)/50">
      <div className="mb-3 gap-2 flex flex-wrap items-center justify-between">
        <div className="min-w-0 gap-2 flex flex-wrap items-center">
          <h2 className="text-base font-semibold text-foreground">{t("sharedByYou.title")}</h2>
        </div>

        <div className="gap-1.5 flex flex-wrap items-center">
          {editingAlias ? (
            <form
              className="gap-1 inline-flex items-center"
              onSubmit={(e) => {
                e.preventDefault()
                if (draftAlias.trim()) setAlias(draftAlias)
                setEditingAlias(false)
              }}
            >
              <Input value={draftAlias} onChange={(e) => setDraftAlias(e.target.value)} maxLength={48} autoFocus className="w-36" aria-label={t("header.editAlias")} />
              <Button type="submit" iconOnly variant="ghost" aria-label={t("common.save")}>
                <IconCheck className="size-3.5 text-lime-500" />
              </Button>
              <Button type="button" iconOnly variant="ghost" onClick={() => setEditingAlias(false)} aria-label={t("common.cancel")}>
                <IconX className="size-3.5" />
              </Button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setDraftAlias(alias)
                setEditingAlias(true)
              }}
              className="h-6 gap-1 rounded-xl px-2 font-medium inline-flex items-center border border-border/60 bg-background/70 text-[11px] text-foreground transition-colors hover:bg-(--accent)"
            >
              <DeviceTypeIcon deviceType={deviceInfo.deviceType} className="size-3 text-lime-500" />
              <span className="max-w-32 truncate">{alias}</span>
              <IconPencil className="size-3 text-(--color-grey-vibrant)" />
            </button>
          )}

          {sharedByYou.length > 0 && (
            <Button type="button" variant="ghost" onClick={clearLocalShelf}>
              <IconTrash data-icon="inline-start" className="size-3.5" />
              <span>{t("sharedByYou.clearAll")}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "rounded-2xl px-4 py-6 relative flex flex-col items-center justify-center border-2 border-dashed text-center transition-all",
          isDragging ? "border-lime-500 bg-lime-500/10 ring-lime-500/15 ring-4" : "border-border/80 bg-(--accent)/25 hover:border-border"
        )}
      >
        <div className="mb-2 size-10 rounded-xl bg-lime-500/15 text-lime-500 flex items-center justify-center">
          <IconUpload className="size-5" />
        </div>
        <p className="text-sm font-medium text-foreground">{t("sharedByYou.dropTitle")}</p>
        <p className="mt-0.5 text-xs text-(--color-grey-vibrant)">{isAuthenticated ? t("sharedByYou.dropSubtitleAuth") : t("sharedByYou.dropSubtitleGuest")}</p>

        <div className="mt-4 gap-2 flex flex-wrap items-center justify-center">
          <Button type="button" onClick={() => fileInputRef.current?.click()}>
            <IconPlus data-icon="inline-start" className="size-4" />
            <span>{t("sharedByYou.addFiles")}</span>
          </Button>

          {isAuthenticated ? (
            <Button type="button" variant="outline" onClick={() => folderInputRef.current?.click()}>
              <IconFolderPlus data-icon="inline-start" className="size-4" />
              <span>{t("sharedByYou.addFolder")}</span>
            </Button>
          ) : (
            <Link
              href="/eleuthia/auth/login"
              className="h-7 gap-1.5 rounded-2xl px-3 text-xs font-medium hover:border-lime-500/50 inline-flex items-center border border-dashed border-border text-(--color-grey-vibrant) transition-colors hover:text-foreground"
            >
              <IconLock className="size-3.5" />
              <span>{t("sharedByYou.folderAccountLocked")}</span>
            </Link>
          )}

          <Button type="button" variant={showTextComposer ? "secondary" : "outline"} onClick={() => setShowTextComposer((v) => !v)}>
            <IconClipboardText data-icon="inline-start" className="size-4" />
            <span>{t("sharedByYou.addText")}</span>
          </Button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            const list = e.target.files ? Array.from(e.target.files) : []
            if (list.length > 0) addFilesToShelf(list)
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
              const grouped = groupDirectoryInputFiles(e.target.files)
              addFoldersToShelf(grouped)
            }
            e.target.value = ""
          }}
        />
      </div>

      {/* Text / URL composer */}
      {showTextComposer && (
        <form onSubmit={handleSubmitText} className="mt-3 gap-2 rounded-2xl p-3 flex flex-col border border-border/80 bg-background/70">
          <Input value={textTitle} onChange={(e) => setTextTitle(e.target.value)} placeholder={t("sharedByYou.textTitlePlaceholder")} />
          <Textarea value={textBody} onChange={(e) => setTextBody(e.target.value)} placeholder={t("sharedByYou.textBodyPlaceholder")} rows={3} resize="none" />
          <div className="gap-2 flex items-center justify-end">
            <Button type="button" variant="ghost" onClick={() => setShowTextComposer(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={!textBody.trim()}>
              {t("sharedByYou.publishText")}
            </Button>
          </div>
        </form>
      )}

      {/* Shared items list */}
      {sharedByYou.length > 0 && (
        <ScrollContainer className="mt-3 pe-1 flex-1">
          <ul className="gap-2 flex flex-col">
            {sharedByYou.map((item) => (
              <li key={item.id} className="gap-3 rounded-xl p-2.5 flex items-start justify-between border border-border/60 bg-background/70 text-start transition-colors hover:border-border">
                <div className="min-w-0 gap-2.5 flex flex-1 items-start">
                  <div className="mt-0.5 size-8 flex shrink-0 items-center justify-center rounded-lg bg-(--accent) text-foreground">
                    {item.kind === "file" ? (
                      <IconFile className="size-4" />
                    ) : item.kind === "folder" ? (
                      <IconFolderPlus className="size-4 text-lime-500" />
                    ) : item.isUrl ? (
                      <IconLink className="size-4 text-lime-500" />
                    ) : (
                      <IconClipboardText className="size-4 text-lime-500" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    {item.kind === "file" && (
                      <>
                        <p className="text-xs font-medium truncate text-foreground">{item.name}</p>
                        <p className="text-[11px] text-(--color-grey-vibrant)">{formatBytes(item.size)}</p>
                      </>
                    )}

                    {item.kind === "folder" && (
                      <>
                        <p className="text-xs font-medium truncate text-foreground">{item.name}</p>
                        <p className="text-[11px] text-(--color-grey-vibrant)">
                          {t("common.folderSummary", {
                            count: item.fileCount,
                            size: formatBytes(item.totalSize),
                          })}
                        </p>
                      </>
                    )}

                    {item.kind === "text" && (
                      <>
                        <p className="text-xs font-medium truncate text-foreground">{item.title || (item.isUrl ? t("sharedByYou.sharedLink") : t("sharedByYou.sharedSnippet"))}</p>
                        <p className="line-clamp-2 text-[11px] break-all text-(--color-grey-vibrant)">{item.content}</p>
                      </>
                    )}
                  </div>
                </div>

                <Button type="button" iconOnly variant="ghost" onClick={() => removeLocalItem(item.id)} aria-label={t("sharedByYou.removeItem")}>
                  <IconTrash className="size-3.5" />
                </Button>
              </li>
            ))}
          </ul>
        </ScrollContainer>
      )}
    </section>
  )
}
