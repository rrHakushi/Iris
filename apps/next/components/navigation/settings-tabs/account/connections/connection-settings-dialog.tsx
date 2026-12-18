"use client"

import React, { useState, useEffect } from "react"
import { Badge, Button, cn, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Label, Spinner, Switch, toast } from "@NamelessLiberty/hephaestus"
import { IconTrash, IconCheck, IconRefresh, IconAlertTriangle, IconClock, IconExternalLink } from "@NamelessLiberty/hephaestus/icons"
import type { ProviderMetadata, UserConnectionItem } from "./types"
import { ProviderIcon } from "./icons"
import { elysia } from "@/lib/elysia"
import { useTranslations } from "next-intl"

interface ConnectionSettingsDialogProps {
  connection: UserConnectionItem | null
  provider: ProviderMetadata | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onUpdated: () => void
  onDisconnected: () => void
}

function formatRelativeTime(dateStr?: string | null): string {
  if (!dateStr) return "Never"
  try {
    const date = new Date(dateStr)
    const now = new Date()
    const diffSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)
    if (diffSeconds < 60) return "Just now"
    const diffMinutes = Math.floor(diffSeconds / 60)
    if (diffMinutes < 60) return `${diffMinutes}m ago`
    const diffHours = Math.floor(diffMinutes / 60)
    if (diffHours < 24) return `${diffHours}h ago`
    const diffDays = Math.floor(diffHours / 24)
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString()
  } catch {
    return "Recently"
  }
}

export function ConnectionSettingsDialog({ connection, provider, open, onOpenChange, onUpdated, onDisconnected }: ConnectionSettingsDialogProps): React.JSX.Element | null {
  const tUi = useTranslations("navigation.settings.account.connectionSettings")
  const t = useTranslations("navigation.settings.account.connectionSettings")
  const [librarySync, setLibrarySync] = useState(false)
  const [isPrivate, setIsPrivate] = useState(false)

  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isResyncing, setIsResyncing] = useState(false)
  const [resyncCooldown, setResyncCooldown] = useState(0)

  // Sync state when connection changes
  useEffect(() => {
    if (connection) {
      setLibrarySync(Boolean(connection.settings?.librarySync ?? true))
      setIsPrivate(Boolean(connection.settings?.isPrivate ?? false))
    }
  }, [connection])

  // Cooldown timer
  useEffect(() => {
    if (resyncCooldown <= 0) return
    const timer = setInterval(() => {
      setResyncCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [resyncCooldown])

  if (!connection || !provider) return null

  const isRadarrOrSonarr = provider.provider === "RADARR" || provider.provider === "SONARR" || provider.category === "SERVARR"

  const handleResyncProfile = async () => {
    if (isResyncing || resyncCooldown > 0) return
    setIsResyncing(true)

    try {
      const { data, error } = await elysia.eleuthia.connections({ connectionId: connection.id }).sync.post()

      if (error || !data?.success) {
        const errorMsg = error && typeof error.value === "object" && error.value && "message" in error.value ? String((error.value as { message?: unknown }).message) : "Failed to resync profile data"
        throw new Error(errorMsg)
      }

      toast.success(data.message || `Profile data refreshed from ${provider.name}!`)
      setResyncCooldown(8)
      onUpdated()

      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("iris-connections-changed"))
      }
    } catch (err: unknown) {
      toast.error((err as Error).message || "Resync failed")
      setResyncCooldown(4)
    } finally {
      setIsResyncing(false)
    }
  }

  const handleSaveSettings = async () => {
    setIsSaving(true)
    try {
      const { error } = await elysia.eleuthia.connections({ connectionId: connection.id }).patch({
        settings: {
          ...(connection.settings?.hostUrl ? { hostUrl: connection.settings.hostUrl } : {}),
          ...(isRadarrOrSonarr ? {} : { librarySync }),
          isPrivate,
        },
      })

      if (error) {
        const errorMsg = error && typeof error.value === "object" && error.value && "message" in error.value ? String((error.value as { message?: unknown }).message) : "Failed to save settings"
        throw new Error(errorMsg)
      }

      toast.success("Connection settings updated!")
      onOpenChange(false)
      onUpdated()
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("iris-connections-changed"))
      }
    } catch (err: unknown) {
      toast.error((err as Error).message || "Failed to update settings")
    } finally {
      setIsSaving(false)
    }
  }

  const handleDisconnect = async () => {
    if (!confirm(`Are you sure you want to disconnect ${provider.name}?`)) return

    setIsDeleting(true)
    try {
      const { error } = await elysia.eleuthia.connections({ connectionId: connection.id }).delete()

      if (error) {
        const errorMsg = error && typeof error.value === "object" && error.value && "message" in error.value ? String((error.value as { message?: unknown }).message) : "Failed to disconnect"
        throw new Error(errorMsg)
      }

      toast.success(`Disconnected ${provider.name}`)
      onOpenChange(false)
      onDisconnected()
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("iris-connections-changed"))
      }
    } catch (err: unknown) {
      toast.error((err as Error).message || "Failed to disconnect")
    } finally {
      setIsDeleting(false)
    }
  }

  const isConnected = connection.status === "CONNECTED"
  const isExpired = connection.status === "EXPIRED"
  const isError = connection.status === "ERROR"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <div className="w-full">
          <DialogHeader>
            <div className="gap-3 flex items-center">
              <div className="size-10 rounded-xl p-2 shadow-2xs flex items-center justify-center border border-border/40 bg-(--accent)/40">
                <ProviderIcon provider={provider.provider} iconUrl={provider.iconUrl} className="size-6" />
              </div>
              <div>
                <DialogTitle>{provider.name} Settings</DialogTitle>
                <DialogDescription className="mt-0.5 text-xs">{t("manageDesc")}</DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 py-3">
            {/* Dedicated Profile & Sync Section */}
            <div className="rounded-2xl p-3.5 shadow-2xs border border-border/60 bg-(--accent)/20">
              <div className="gap-3 pb-3 flex items-center justify-between">
                <div className="min-w-0 gap-3 flex items-center">
                  {connection.avatarUrl ? (
                    <img src={connection.avatarUrl} alt={connection.displayName || "Avatar"} className="size-10 shadow-2xs shrink-0 rounded-full border border-border/60 object-cover" />
                  ) : (
                    <div className="size-10 text-xs font-bold flex shrink-0 items-center justify-center rounded-full bg-primary-vibrant/15 text-primary-vibrant">{(connection.displayName || provider.name).charAt(0).toUpperCase()}</div>
                  )}
                  <div className="min-w-0">
                    <div className="gap-2 flex items-center">
                      <h4 className="text-xs font-bold truncate text-foreground">{connection.displayName || "Linked User"}</h4>
                      {isConnected && (
                        <Badge variant="positive">
                          <IconCheck className="me-0.5 size-2.5" />
                          {tUi("connected")}
                        </Badge>
                      )}
                      {isExpired && (
                        <Badge variant="warning">
                          <IconAlertTriangle className="me-0.5 size-2.5" />
                          {tUi("expired")}
                        </Badge>
                      )}
                      {isError && (
                        <Badge variant="destructive">
                          <IconAlertTriangle className="me-0.5 size-2.5" />
                          {tUi("error")}
                        </Badge>
                      )}
                    </div>
                    {connection.externalId && <p className="truncate font-mono text-[10px] text-(--color-grey-vibrant)">ID: {connection.externalId}</p>}
                  </div>
                </div>

                {connection.profileUrl && (
                  <a
                    href={connection.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="size-8 rounded-xl flex shrink-0 items-center justify-center border border-border/50 text-(--color-grey-vibrant) transition-colors hover:bg-(--accent)/60 hover:text-foreground"
                    title={t("viewExternalProfile")}
                  >
                    <IconExternalLink className="size-3.5" />
                  </a>
                )}
              </div>

              {/* Profile Resync Action Row */}
              <div className="pt-2.5 flex items-center justify-between border-t border-border/40">
                <div className="gap-1.5 flex items-center text-[11px] text-(--color-grey-vibrant)">
                  <IconClock className="size-3.5 text-(--color-grey-vibrant)/80" />
                  <span>
                    {tUi("lastSynced")} <strong className="font-medium text-foreground">{formatRelativeTime(connection.lastSyncedAt)}</strong>
                  </span>
                </div>

                <Button variant="outline" onClick={handleResyncProfile} disabled={isResyncing || resyncCooldown > 0}>
                  {isResyncing ? <Spinner /> : <IconRefresh className="size-3.5" />}
                  <span>{resyncCooldown > 0 ? `Resync (${resyncCooldown}s)` : "Resync Profile"}</span>
                </Button>
              </div>
            </div>

            {/* Settings toggles */}
            <div className="space-y-3 rounded-2xl p-3.5 border border-border/50 bg-(--accent)/20">
              {!isRadarrOrSonarr && (
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5 pe-4">
                    <Label className="text-xs font-semibold">{t("librarySync")}</Label>
                    <p className="text-[11px] text-(--color-grey-vibrant)">{t("librarySyncDesc")}</p>
                  </div>
                  <Switch checked={librarySync} onCheckedChange={setLibrarySync} />
                </div>
              )}

              <div className={cn("flex items-center justify-between", !isRadarrOrSonarr && "pt-3 border-t border-border/40")}>
                <div className="space-y-0.5 pe-4">
                  <Label className="text-xs font-semibold">{t("privateConnection")}</Label>
                  <p className="text-[11px] text-(--color-grey-vibrant)">{t("privateConnectionDesc")}</p>
                </div>
                <Switch checked={isPrivate} onCheckedChange={setIsPrivate} />
              </div>
            </div>
          </div>

          <DialogFooter className="sm:justify-between flex w-full flex-row items-center justify-between">
            <Button variant="destructive" onClick={handleDisconnect} disabled={isDeleting}>
              {isDeleting ? <Spinner /> : <IconTrash className="size-3.5" />}
              Disconnect
            </Button>

            <div className="gap-2 flex items-center">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                {tUi("cancel")}
              </Button>
              <Button onClick={handleSaveSettings} disabled={isSaving}>
                {isSaving ? <Spinner /> : <IconCheck className="size-3.5" />}
                Save Changes
              </Button>
            </div>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}
