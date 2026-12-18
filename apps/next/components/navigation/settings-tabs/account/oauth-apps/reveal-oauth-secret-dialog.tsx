"use client"

import React, { useState } from "react"
import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, toast } from "@NamelessLiberty/hephaestus"
import { IconKey, IconCopy, IconCheck, IconAlertTriangle } from "@NamelessLiberty/hephaestus/icons"
import type { OAuthAppItem } from "./types"
import { useTranslations } from "next-intl"

export interface RevealOAuthSecretDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  rawSecret: string | null
  app: OAuthAppItem | null
  isRegenerated?: boolean
}

export function RevealOAuthSecretDialog({ open, onOpenChange, rawSecret, app, isRegenerated = false }: RevealOAuthSecretDialogProps): React.JSX.Element {
  const tUi = useTranslations("navigation.settings.account.oauthApps")
  const t = useTranslations("navigation.settings.account.oauthApps")
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    if (!rawSecret) return
    try {
      await navigator.clipboard.writeText(rawSecret)
      setCopied(true)
      toast.success("Client secret copied to clipboard!")
      setTimeout(() => setCopied(false), 2500)
    } catch {
      toast.error("Failed to copy secret.")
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
            <DialogTitle>{isRegenerated ? tUi("secretRegenerated") : tUi("appCreated")}</DialogTitle>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* Warning Banner */}
          <div className="gap-3 rounded-xl border-amber-500/30 bg-amber-500/10 p-3.5 text-amber-300 flex items-start border">
            <IconAlertTriangle className="mt-0.5 size-5 text-amber-400 shrink-0" />
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-amber-200">{t("saveSecretTitle")}</p>
              <p className="leading-relaxed text-amber-300/90">{t("saveSecretDesc")}</p>
            </div>
          </div>

          {/* Client ID Box */}
          <div className="space-y-1.5">
            <div className="px-0.5 text-xs flex items-center justify-between text-(--color-grey-vibrant)">
              <span className="font-medium">Client ID ({app?.name})</span>
            </div>
            <div className="relative flex items-center">
              <input
                type="text"
                readOnly
                value={app?.clientId ?? ""}
                className="rounded-xl px-3.5 py-2 pe-10 text-xs focus:ring-primary/40 w-full border border-border bg-(--accent)/40 font-mono text-foreground select-all focus:ring-1 focus:outline-none"
              />
            </div>
          </div>

          {/* Secret Box */}
          {rawSecret && (
            <div className="space-y-1.5">
              <div className="px-0.5 text-xs flex items-center justify-between text-(--color-grey-vibrant)">
                <span className="font-medium">{t("clientSecret")}</span>
              </div>
              <div className="relative flex items-center">
                <input
                  type="text"
                  readOnly
                  value={rawSecret}
                  className="rounded-xl px-3.5 py-2.5 pe-12 text-xs focus:ring-primary/40 w-full border border-border bg-(--accent)/40 font-mono text-foreground select-all focus:ring-1 focus:outline-none"
                />
                <Button type="button" variant="ghost" iconOnly onClick={handleCopy} className="end-1.5 absolute" aria-label={t("copyClientSecret")}>
                  {copied ? <IconCheck className="size-4 text-emerald-500" /> : <IconCopy className="size-4" />}
                </Button>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="mt-4 flex items-center justify-between">
          <Button type="button" variant="outline" onClick={handleCopy}>
            {copied ? (
              <>
                <IconCheck className="size-3.5 text-emerald-500" />
                {tUi("copied")}
              </>
            ) : (
              <>
                <IconCopy className="size-3.5" />
                {tUi("copySecret")}
              </>
            )}
          </Button>
          <Button type="button" onClick={() => onOpenChange(false)}>
            {tUi("done")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
