"use client"

import React, { useState } from "react"
import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input, Spinner, toast } from "@NamelessLiberty/hephaestus"
import { IconDeviceFloppy, IconPlus, IconWorld } from "@NamelessLiberty/hephaestus/icons"
import type { CreateOAuthAppPayload } from "./types"
import { useTranslations } from "next-intl"

export interface CreateOAuthAppDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: CreateOAuthAppPayload) => Promise<boolean>
  isLoading?: boolean
}

export function CreateOAuthAppDialog({ open, onOpenChange, onSubmit, isLoading = false }: CreateOAuthAppDialogProps): React.JSX.Element {
  const tUi = useTranslations("navigation.settings.account.oauthApps")
  const t = useTranslations("navigation.settings.account.oauthApps")
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [websiteUrl, setWebsiteUrl] = useState("")
  const [logoUrl, setLogoUrl] = useState("")
  const [redirectUrisText, setRedirectUrisText] = useState("http://localhost:3000/api/auth/callback/iris")
  const [isPublic, setIsPublic] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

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

    const success = await onSubmit({
      name: trimmedName,
      description: description.trim() || undefined,
      websiteUrl: websiteUrl.trim() || undefined,
      logoUrl: logoUrl.trim() || undefined,
      redirectUris,
      isPublic,
    })

    if (success) {
      setName("")
      setDescription("")
      setWebsiteUrl("")
      setLogoUrl("")
      setRedirectUrisText("http://localhost:3000/api/auth/callback/iris")
      setIsPublic(false)
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl" className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2.5 text-primary-vibrant">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary-vibrant/10 text-primary-vibrant">
              <IconWorld className="size-4.5" />
            </div>
            <DialogTitle>{t("registerTitle")}</DialogTitle>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Name */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              {tUi("appName")} <span className="text-primary-vibrant">*</span>
            </label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("namePlaceholder")} disabled={isLoading} required />
          </div>

          {/* Description */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">{t("description")}</label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("descriptionPlaceholder")} disabled={isLoading} />
          </div>

          {/* Website & Logo URLs */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">{t("homepageUrl")}</label>
              <Input type="url" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} placeholder="https://myapp.com" disabled={isLoading} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">{t("logoUrl")}</label>
              <Input type="url" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://myapp.com/logo.png" disabled={isLoading} />
            </div>
          </div>

          {/* Redirect URIs */}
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
              placeholder={"https://myapp.com/oauth/callback\nhttp://localhost:3000/api/auth/callback/iris"}
              disabled={isLoading}
              required
              className="w-full rounded-xl border border-input bg-transparent px-3 py-2 font-mono text-xs text-foreground placeholder:text-(--color-grey-vibrant) focus:ring-1 focus:ring-ring focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          {/* Client Type Toggle */}
          <div className="rounded-xl border border-border/70 bg-(--accent)/20 p-3">
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} disabled={isLoading} className="mt-0.5 rounded border-border text-primary-vibrant focus:ring-primary/30" />
              <div className="text-xs">
                <span className="font-medium text-foreground">{tUi("publicClientLabel")}</span>
                <p className="mt-0.5 leading-relaxed text-(--color-grey-vibrant)">{tUi("publicClientDesc")}</p>
              </div>
            </label>
          </div>

          <DialogFooter className="mt-6 flex items-center justify-end gap-2">
            <Button type="button" variant="outline" disabled={isLoading} onClick={() => onOpenChange(false)}>
              {tUi("cancel")}
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Spinner />
                  {tUi("registering")}
                </>
              ) : (
                <>
                  <IconPlus className="size-3.5" />
                  {tUi("createApplication")}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
