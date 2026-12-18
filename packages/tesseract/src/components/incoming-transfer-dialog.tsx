"use client"

import React, { useState } from "react"
import { useTranslations } from "next-intl"
import { IconCheck, IconClipboardText, IconFile, IconFolder, IconFolderDown, IconSend, IconX } from "@NamelessLiberty/hephaestus/icons"
import { Avatar, AvatarFallback, AvatarImage, Badge, Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@NamelessLiberty/hephaestus"
import { useTesseract } from "@NamelessLiberty/tesseract/context/tesseract-context"
import { formatBytes } from "@NamelessLiberty/tesseract/lib/device-info"
import { supportsDirectoryPicker } from "@NamelessLiberty/tesseract/lib/download-writer"

export function IncomingTransferDialog() {
  const t = useTranslations("tesseract")
  const { pendingDirectOffers, respondToDirectOffer } = useTesseract()
  const [dirPickerSupported] = useState(() => supportsDirectoryPicker())

  const currentOffer = pendingDirectOffers[0] ?? null
  const hasMultipleOrFolders = Boolean(currentOffer && (currentOffer.items.some((i) => i.kind === "folder") || currentOffer.items.filter((i) => i.kind !== "text").length > 1))

  return (
    <Dialog
      open={Boolean(currentOffer)}
      closeOnBackdropClick={false}
      closeOnEscape={false}
      onOpenChange={(open) => {
        if (!open && currentOffer) {
          void respondToDirectOffer(currentOffer.offerId, false)
        }
      }}
    >
      <DialogContent>
        {currentOffer && (
          <>
            <DialogHeader>
              <DialogTitle className="gap-2 flex items-center">
                <IconSend className="size-4 text-lime-500" />
                <span>{t("incomingOffer.title")}</span>
              </DialogTitle>
              <DialogDescription>
                {t("incomingOffer.subtitle", {
                  peer: currentOffer.fromAlias,
                })}
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-xl px-3 py-2 flex items-center justify-between border border-border/70 bg-(--accent)/40">
              <div className="gap-2 flex items-center">
                {currentOffer.fromUser && (
                  <Avatar>
                    {currentOffer.fromUser.avatarUrl ? <AvatarImage src={currentOffer.fromUser.avatarUrl} alt={currentOffer.fromUser.displayName} /> : null}
                    <AvatarFallback>{currentOffer.fromUser.username.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                )}
                <div className="text-xs">
                  <p className="font-medium text-foreground">{currentOffer.fromAlias}</p>
                  {currentOffer.fromUser && <p className="text-[11px] text-(--color-grey-vibrant)">@{currentOffer.fromUser.username}</p>}
                </div>
              </div>
              <Badge variant="secondary">{currentOffer.totalBytes > 0 ? formatBytes(currentOffer.totalBytes) : t("incomingOffer.textOnlyBadge")}</Badge>
            </div>

            <ul className="max-h-48 gap-1.5 rounded-xl p-2 flex flex-col overflow-y-auto border border-border/60 bg-background/60">
              {currentOffer.items.map((item) => (
                <li key={item.id} className="gap-2 px-2 py-1.5 text-xs flex items-center justify-between rounded-lg">
                  <div className="min-w-0 gap-2 flex items-center">
                    {item.kind === "folder" ? (
                      <IconFolder className="size-4 text-lime-500 shrink-0" />
                    ) : item.kind === "text" ? (
                      <IconClipboardText className="size-4 text-lime-500 shrink-0" />
                    ) : (
                      <IconFile className="size-4 shrink-0 text-(--color-grey-vibrant)" />
                    )}
                    <span className="font-medium truncate">{item.name}</span>
                  </div>
                  <span className="shrink-0 text-[11px] text-(--color-grey-vibrant)">
                    {item.kind === "folder"
                      ? t("common.folderSummary", {
                          count: item.fileCount ?? 0,
                          size: formatBytes(item.size),
                        })
                      : formatBytes(item.size)}
                  </span>
                </li>
              ))}
            </ul>

            <DialogFooter className="flex-wrap">
              <Button type="button" variant="outline" onClick={() => void respondToDirectOffer(currentOffer.offerId, false)}>
                <IconX data-icon="inline-start" className="size-4" />
                <span>{t("incomingOffer.decline")}</span>
              </Button>

              {dirPickerSupported && hasMultipleOrFolders && (
                <Button type="button" variant="secondary" onClick={() => void respondToDirectOffer(currentOffer.offerId, true, "directory")}>
                  <IconFolderDown data-icon="inline-start" className="size-4" />
                  <span>{t("sharedByOthers.saveToFolder")}</span>
                </Button>
              )}

              <Button type="button" onClick={() => void respondToDirectOffer(currentOffer.offerId, true, "auto")}>
                <IconCheck data-icon="inline-start" className="size-4" />
                <span>{t("incomingOffer.accept")}</span>
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
