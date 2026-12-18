"use client"

import React, { useState, useEffect } from "react"
import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input, Spinner, toast } from "@NamelessLiberty/hephaestus"
import { IconDeviceFloppy, IconEdit } from "@NamelessLiberty/hephaestus/icons"
import type { OAuthAppItem, EditOAuthAppPayload } from "./types"
import { useTranslations } from "next-intl"

export interface EditOAuthAppDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  app: OAuthAppItem | null
  onSubmit: (id: string, payload: EditOAuthAppPayload) => Promise<boolean>
  isLoading?: boolean
}

export function EditOAuthAppDialog({ open, onOpenChange, app, onSubmit, isLoading = false }: EditOAuthAppDialogProps): React.JSX.Element {
  const tUi = useTranslations("navigation.settings.account.oauthApps")
  const t = useTranslations("navigation.settings.account.oauthApps")
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [websiteUrl, setWebsiteUrl] = useState("")
  const [logoUrl, setLogoUrl] = useState("")
  const [redirectUrisText, setRedirectUrisText] = useState("")
  const [isPublic, setIsPublic] = useState(false)

  useEffect(() => {
    if (app) {
      setName(app.name || "")
      setDescription(app.description || "")
      setWebsiteUrl(app.websiteUrl || "")
      setLogoUrl(app.logoUrl || "")
      setRedirectUrisText((app.redirectUris || []).join("\n"))
      setIsPublic(app.isPublic)
    }
  }, [app])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!app) return

    const trimmedName = name.trim()
    if (!trimmedName) {
      toast.error("Application name is required.")
      return
    }

    const redirectUris = redirectUrisText
      .split(/[\n,]+/)
      .map((u) => u.trim())
      .filter((u) => u.length > 0)

    if (redirectUris.length === 0) {
      toast.error("At least one Redirect URI is required.")
      return
    }

    const success = await onSubmit(app.id, {
      name: trimmedName,
      description: description.trim() || null,
      websiteUrl: websiteUrl.trim() || null,
      logoUrl: logoUrl.trim() || null,
      redirectUris,
      isPublic,
    })

    if (success) {
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl" className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="gap-2.5 flex items-center text-primary-vibrant">
            <div className="size-8 rounded-xl border-primary/20 flex shrink-0 items-center justify-center border bg-primary-vibrant/10 text-primary-vibrant">
              <IconEdit className="size-4.5" />
            </div>
            <DialogTitle>{t("editTitle")}</DialogTitle>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              {tUi("appName")} <span className="text-primary-vibrant">*</span>
            </label>
            <Input value={name} onChange={(e) => setName(e.target.value)} disabled={isLoading} required />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">{t("description")}</label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("descriptionPlaceholder")} disabled={isLoading} />
          </div>

          <div className="gap-3 sm:grid-cols-2 grid grid-cols-1">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">{t("homepageUrl")}</label>
              <Input type="url" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} disabled={isLoading} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">{t("logoUrl")}</label>
              <Input type="url" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} disabled={isLoading} />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-foreground">
                {tUi("redirectUris")} <span className="text-primary-vibrant">*</span>
              </label>
              <span className="text-[11px] text-(--color-grey-vibrant)">{t("oneUriPerLine")}</span>
            </div>
            <textarea
              rows={3}
              value={redirectUrisText}
              onChange={(e) => setRedirectUrisText(e.target.value)}
              disabled={isLoading}
              required
              className="rounded-xl border-input px-3 py-2 text-xs w-full border bg-transparent font-mono text-foreground placeholder:text-(--color-grey-vibrant) focus:ring-1 focus:ring-ring focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          <div className="rounded-xl p-3 border border-border/70 bg-(--accent)/20">
            <label className="gap-3 flex cursor-pointer items-start">
              <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} disabled={isLoading} className="mt-0.5 rounded focus:ring-primary/30 border-border text-primary-vibrant" />
              <div className="text-xs">
                <span className="font-medium text-foreground">{tUi("publicClientLabel")}</span>
                <p className="mt-0.5 leading-relaxed text-(--color-grey-vibrant)">{t("publicClientNote")}</p>
              </div>
            </label>
          </div>

          <DialogFooter className="mt-6 gap-2 flex items-center justify-end">
            <Button type="button" variant="outline" disabled={isLoading} onClick={() => onOpenChange(false)}>
              {tUi("cancel")}
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Spinner />
                  {tUi("saving")}
                </>
              ) : (
                <>
                  <IconDeviceFloppy className="size-3.5" />
                  {tUi("saveChanges")}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
