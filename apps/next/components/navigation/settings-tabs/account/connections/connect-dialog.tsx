"use client"

import React, { useState, useEffect, useCallback } from "react"
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input, Label, Spinner, toast } from "@NamelessLiberty/hephaestus"
import { IconCheck, IconAlertCircle, IconExternalLink, IconKey, IconServer, IconUser } from "@NamelessLiberty/hephaestus/icons"
import type { ProviderMetadata } from "./types"
import { ProviderIcon } from "./icons"
import { elysia } from "@/lib/elysia"
import { useTranslations } from "next-intl"

interface ConnectDialogProps {
  provider: ProviderMetadata | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onConnected: () => void
}

export function ConnectDialog({ provider, open, onOpenChange, onConnected }: ConnectDialogProps): React.JSX.Element | null {
  const tUi = useTranslations("navigation.settings.account.connectDialog")
  const t = useTranslations("navigation.settings.account.connectDialog")
  const [apiKey, setApiKey] = useState("")
  const [hostUrl, setHostUrl] = useState("")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const resetForm = useCallback(() => {
    setApiKey("")
    setHostUrl(provider?.defaultHostUrl || "")
    setUsername("")
    setPassword("")
    setError(null)
  }, [provider])

  // Reset fields whenever dialog opens or provider changes
  useEffect(() => {
    if (open) {
      resetForm()
    }
  }, [open, resetForm])

  if (!provider) return null

  const isServarr = provider.category === "SERVARR"
  const isBangumi = provider.provider === "BANGUMI"
  const isRiot = provider.provider === "RIOT_GAMES"
  const isLastFm = provider.provider === "LASTFM"
  const isHikka = provider.provider === "HIKKA"
  const isMangaUpdates = provider.provider === "MANGAUPDATES"
  const isMangaBaka = provider.provider === "MANGABAKA"
  const isTrakt = provider.provider === "TRAKT"

  const handleManualConnect = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    if (isMangaUpdates && !apiKey.trim() && (!username.trim() || !password)) {
      setError("Please provide either your username & password or an access token.")
      setIsSubmitting(false)
      return
    }

    try {
      const { error: submitErr } = await elysia.eleuthia.connections.post({
        provider: provider.provider as any,
        apiKey: apiKey.trim() || undefined,
        hostUrl: hostUrl.trim() || undefined,
        username: username.trim() || undefined,
        password: password || undefined,
      })

      if (submitErr) {
        throw new Error((submitErr as any)?.value?.message || "Failed to establish connection")
      }

      toast.success(`Successfully connected to ${provider.name}!`)
      resetForm()
      onOpenChange(false)
      onConnected()
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("iris-connections-changed"))
      }
    } catch (err: unknown) {
      setError((err as Error).message || "Connection failed. Please check credentials.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleManualConnect} className="w-full">
          <DialogHeader>
            <div className="gap-3 flex items-center">
              <div className="h-10 w-10 rounded-xl p-2 flex items-center justify-center border border-border/40 bg-(--accent)/40">
                <ProviderIcon provider={provider.provider} iconUrl={provider.iconUrl} className="h-6 w-6" />
              </div>
              <div>
                <DialogTitle>Connect {provider.name}</DialogTitle>
                <DialogDescription className="mt-0.5 text-xs">
                  {isServarr
                    ? "Enter your server host URL and API key to connect."
                    : isBangumi
                      ? "Enter your Bangumi Personal Access Token."
                      : isHikka
                        ? "Enter your Hikka.io personal access token from your account settings."
                        : isMangaUpdates
                          ? "Enter your MangaUpdates username and password, or session token."
                          : isMangaBaka
                            ? "Enter your MangaBaka API Key or access token."
                            : isTrakt
                              ? "Enter your Trakt OAuth access token or API credentials."
                              : isRiot
                                ? "Enter your Riot ID (e.g. Player#1234) or API Key."
                                : isLastFm
                                  ? "Enter your Last.fm username or Session Key to scrobble tracks."
                                  : "Enter connection credentials."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {error && (
              <div className="animate-in gap-2 border-destructive/20 p-3 text-xs fade-in-50 flex items-center rounded-lg border bg-negative-vibrant/10 text-negative-vibrant">
                <IconAlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {isServarr && (
              <div className="space-y-1.5">
                <Label htmlFor="hostUrl" className="gap-1.5 text-xs font-medium flex items-center">
                  <IconServer className="h-3.5 w-3.5 text-(--color-grey-vibrant)" />
                  {tUi("serverHostUrl")}
                </Label>
                <Input id="hostUrl" placeholder="http://localhost:7878" value={hostUrl} onChange={(e) => setHostUrl(e.target.value)} className="font-mono" required />
                <p className="text-[11px] text-(--color-grey-vibrant)">{tUi("serverHostHint")}</p>
              </div>
            )}

            {isRiot && (
              <div className="space-y-1.5">
                <Label htmlFor="riotUsername" className="gap-1.5 text-xs font-medium flex items-center">
                  <IconUser className="h-3.5 w-3.5 text-(--color-grey-vibrant)" />
                  Riot ID (GameName#TagLine)
                </Label>
                <Input id="riotUsername" placeholder="Faker#KR1" value={username} onChange={(e) => setUsername(e.target.value)} className="font-mono" required autoFocus />
                <p className="text-[11px] text-(--color-grey-vibrant)">{t("gameNameHint")}</p>
              </div>
            )}

            {isLastFm && (
              <div className="space-y-1.5">
                <Label htmlFor="lastFmUsername" className="gap-1.5 text-xs font-medium flex items-center">
                  <IconUser className="h-3.5 w-3.5 text-(--color-grey-vibrant)" />
                  {tUi("lastfmUsernameLabel")}
                </Label>
                <Input id="lastFmUsername" placeholder={t("lastfmUsername")} value={username} onChange={(e) => setUsername(e.target.value)} className="font-mono" required autoFocus />
              </div>
            )}

            {isMangaUpdates && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="credUsername" className="gap-1.5 text-xs font-medium flex items-center">
                    <IconUser className="h-3.5 w-3.5 text-(--color-grey-vibrant)" />
                    {t("username")}
                  </Label>
                  <Input id="credUsername" placeholder={t("username")} value={username} onChange={(e) => setUsername(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="credPassword" className="gap-1.5 text-xs font-medium flex items-center">
                    <IconKey className="h-3.5 w-3.5 text-(--color-grey-vibrant)" />
                    {t("password")}
                  </Label>
                  <Input id="credPassword" type="password" placeholder={t("password")} value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
              </>
            )}

            {(isServarr || isBangumi || isRiot || isLastFm || isHikka || isMangaBaka || isTrakt || isMangaUpdates) && (
              <div className="space-y-1.5">
                <Label htmlFor="apiKey" className="gap-1.5 text-xs font-medium flex items-center">
                  <IconKey className="h-3.5 w-3.5 text-(--color-grey-vibrant)" />
                  {isBangumi
                    ? "Personal Access Token"
                    : isHikka
                      ? "Personal Access Token"
                      : isMangaBaka
                        ? "API Key / Token"
                        : isTrakt
                          ? "Trakt Access Token"
                          : isMangaUpdates
                            ? "Or Session Token"
                            : isRiot
                              ? "Riot API Key (Optional if configured in server .env)"
                              : isLastFm
                                ? "Last.fm Session Key / API Key (Optional for basic scrobbling)"
                                : "API Key"}
                </Label>
                <Input
                  id="apiKey"
                  type="password"
                  placeholder={
                    isBangumi
                      ? "Enter Bangumi access token"
                      : isHikka
                        ? "Enter Hikka personal access token"
                        : isMangaBaka
                          ? "Enter MangaBaka API token"
                          : isTrakt
                            ? "Enter Trakt access token"
                            : isMangaUpdates
                              ? "Enter session token"
                              : isRiot
                                ? "RGAPI-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                                : isLastFm
                                  ? "Enter Last.fm session key (optional)"
                                  : "Enter 32-character API key"
                  }
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="font-mono"
                  required={!isRiot && !isLastFm && !isMangaUpdates}
                />
              </div>
            )}

            <div className="pt-2 flex items-center justify-end text-[11px] text-(--color-grey-vibrant)">
              <a href={provider.websiteUrl} target="_blank" rel="noreferrer" className="gap-1 flex items-center transition-colors hover:text-primary-vibrant">
                {tUi("website")} <IconExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              {tUi("cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Spinner />
                  {tUi("testingSaving")}
                </>
              ) : (
                <>
                  <IconCheck className="h-4 w-4" />
                  {tUi("connect")}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
