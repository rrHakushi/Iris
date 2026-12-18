"use client"

import React, { useState } from "react"
import { useTranslations } from "next-intl"
import { Badge, Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, toast } from "@NamelessLiberty/hephaestus"
import { IconKey, IconCopy, IconCheck, IconAlertTriangle } from "@NamelessLiberty/hephaestus/icons"
import type { ApiKeyItem } from "./types"

export interface RevealApiKeyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  rawKey: string | null
  apiKey: ApiKeyItem | null
  isRegenerated?: boolean
}

export function RevealApiKeyDialog({ open, onOpenChange, rawKey, apiKey, isRegenerated = false }: RevealApiKeyDialogProps): React.JSX.Element {
  const t = useTranslations("navigation.settings.account.apiKeys")
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    if (!rawKey) return
    try {
      await navigator.clipboard.writeText(rawKey)
      setCopied(true)
      toast.success(t("copiedSuccess"))
      setTimeout(() => setCopied(false), 2500)
    } catch {
      toast.error(t("failedCopy"))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="l">
        <DialogHeader>
          <div className="gap-2.5 flex items-center text-primary-vibrant">
            <div className="size-8 rounded-xl border-primary/20 flex shrink-0 items-center justify-center border bg-primary-vibrant/10 text-primary-vibrant">
              <IconKey className="size-4.5" />
            </div>
            <DialogTitle>{isRegenerated ? t("regeneratedTitle") : t("createdTitle")}</DialogTitle>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* Warning Banner */}
          <div className="gap-3 rounded-xl border-amber-500/30 bg-amber-500/10 p-3.5 text-amber-300 flex items-start border">
            <IconAlertTriangle className="mt-0.5 size-5 text-amber-400 shrink-0" />
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-amber-200">{t("saveImmediately")}</p>
              <p className="leading-relaxed text-amber-300/90">{t("saveWarningDesc")}</p>
            </div>
          </div>

          {/* API Key Box */}
          <div className="space-y-1.5">
            <div className="px-0.5 text-xs flex items-center justify-between text-(--color-grey-vibrant)">
              <span className="font-medium">{t("keyLabel", { name: apiKey?.name ?? "" })}</span>
              <Badge variant="outline">{t("neverExpires")}</Badge>
            </div>
            <div className="relative flex items-center">
              <input
                type="text"
                readOnly
                value={rawKey || ""}
                className="rounded-xl px-3.5 py-2.5 pr-20 text-xs tracking-tight focus:ring-primary w-full border border-border/80 bg-background/80 font-mono text-foreground select-all focus:ring-1 focus:outline-none"
              />
              <Button type="button" variant={copied ? "primary" : "secondary"} onClick={handleCopy} className="right-1.5 absolute">
                {copied ? (
                  <>
                    <IconCheck className="size-3.5 text-emerald-400" />
                    <span>{t("copied")}</span>
                  </>
                ) : (
                  <>
                    <IconCopy className="size-3.5" />
                    <span>{t("copy")}</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>{t("savedConfirmButton")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
