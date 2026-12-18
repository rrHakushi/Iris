"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { IconCheck, IconShieldLock, IconX } from "@NamelessLiberty/hephaestus/icons"
import { Badge, Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@NamelessLiberty/hephaestus"
import { useTesseract } from "@NamelessLiberty/tesseract/context/tesseract-context"
import { formatBytes } from "@NamelessLiberty/tesseract/lib/device-info"

export function ShelfApprovalDialog() {
  const t = useTranslations("tesseract")
  const { pendingShelfApprovals, respondToShelfApproval } = useTesseract()

  const request = pendingShelfApprovals[0] ?? null

  return (
    <Dialog
      open={Boolean(request)}
      closeOnBackdropClick={false}
      closeOnEscape={false}
      onOpenChange={(open) => {
        if (!open && request) {
          respondToShelfApproval(request.requestId, false)
        }
      }}
    >
      <DialogContent>
        {request && (
          <>
            <DialogHeader>
              <DialogTitle className="gap-2 flex items-center">
                <IconShieldLock className="size-4 text-amber-500" />
                <span>{t("shelfApproval.title")}</span>
              </DialogTitle>
              <DialogDescription>
                {t("shelfApproval.subtitle", {
                  peer: request.fromAlias,
                })}
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-xl px-3 py-2.5 text-xs flex items-center justify-between border border-border/70 bg-(--accent)/40">
              <div className="min-w-0">
                <p className="font-medium truncate text-foreground">{request.itemNames.join(", ")}</p>
                <p className="text-[11px] text-(--color-grey-vibrant)">
                  {t("common.folderSummary", {
                    count: request.fileCount,
                    size: formatBytes(request.totalBytes),
                  })}
                </p>
              </div>
              <Badge variant="outline">{formatBytes(request.totalBytes)}</Badge>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => respondToShelfApproval(request.requestId, false)}>
                <IconX data-icon="inline-start" className="size-4" />
                <span>{t("shelfApproval.deny")}</span>
              </Button>
              <Button type="button" onClick={() => respondToShelfApproval(request.requestId, true)}>
                <IconCheck data-icon="inline-start" className="size-4" />
                <span>{t("shelfApproval.allow")}</span>
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
