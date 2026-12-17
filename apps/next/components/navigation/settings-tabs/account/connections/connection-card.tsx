"use client"

import React from "react"
import { Badge, Button } from "@NamelessLiberty/hephaestus"
import { IconCheck, IconAlertTriangle, IconExternalLink, IconSettings, IconClock, IconEye, IconEyeOff, IconRefresh } from "@NamelessLiberty/hephaestus/icons"
import type { ProviderMetadata, UserConnectionItem } from "./types"
import { ProviderIcon } from "./icons"
import { useTranslations } from "next-intl"

interface ConnectionCardProps {
  provider: ProviderMetadata
  connection: UserConnectionItem
  onOpenSettings: (provider: ProviderMetadata, connection: UserConnectionItem) => void
  onRefresh: () => void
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

export function ConnectionCard({ provider, connection, onOpenSettings }: ConnectionCardProps): React.JSX.Element {
  const tUi = useTranslations("navigation.settings.account.connectionCard")
  const t = useTranslations("navigation.settings.account.connectionCard")
  const isConnected = connection.status === "CONNECTED"
  const isError = connection.status === "ERROR"
  const isExpired = connection.status === "EXPIRED"

  const isPrivate = Boolean(connection.settings?.isPrivate)
  const isLibrarySyncSupported = provider.capabilities.supportsLibrarySync || provider.category === "TRACKING" || provider.category === "GAMING"
  const librarySyncEnabled = Boolean(connection.settings?.librarySync ?? true)

  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-border/60 bg-(--surface)/70 p-4 shadow-2xs backdrop-blur-xs transition-all duration-200 hover:border-border hover:bg-(--surface) hover:shadow-xs">
      <div className="space-y-3.5">
        {/* Header with Official Logo, Title, and Live Status Badge */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl border border-border/50 bg-(--accent)/30 p-2 shadow-2xs transition-transform duration-200 group-hover:scale-105">
              <ProviderIcon provider={provider.provider} iconUrl={provider.iconUrl} className="size-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-bold text-foreground">{provider.name}</h4>
                {provider.websiteUrl && (
                  <a href={provider.websiteUrl} target="_blank" rel="noreferrer" className="text-(--color-grey-vibrant)/60 transition-colors hover:text-(--color-grey-vibrant)" title={t("officialWebsite")}>
                    <IconExternalLink className="size-3" />
                  </a>
                )}
              </div>
              <p className="text-[10px] font-medium text-(--color-grey-vibrant) capitalize">{provider.category.toLowerCase()}</p>
            </div>
          </div>

          {/* Status Badge */}
          {isConnected ? (
            <Badge variant="positive">
              <IconCheck className="size-3" />
              {tUi("connected")}
            </Badge>
          ) : isExpired ? (
            <Badge variant="warning">
              <IconAlertTriangle className="size-3" />
              {tUi("expired")}
            </Badge>
          ) : isError ? (
            <Badge variant="destructive">
              <IconAlertTriangle className="size-3" />
              {tUi("error")}
            </Badge>
          ) : null}
        </div>

        {/* Connected User Identity Box */}
        <div className="flex items-center justify-between gap-2.5 rounded-xl border border-border/40 bg-(--accent)/20 p-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {connection.avatarUrl ? (
              <img src={connection.avatarUrl} alt={connection.displayName || "Avatar"} className="size-8 shrink-0 rounded-full border border-border/50 object-cover shadow-2xs" />
            ) : (
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-vibrant/15 text-xs font-bold text-primary-vibrant">{(connection.displayName || provider.name).charAt(0).toUpperCase()}</div>
            )}
            <div className="min-w-0">
              <span className="block truncate text-xs font-bold text-foreground">{connection.displayName || connection.externalId || "Linked User"}</span>
              {connection.externalId && connection.displayName && <span className="block truncate font-mono text-[10px] text-(--color-grey-vibrant)">{connection.externalId}</span>}
            </div>
          </div>

          {connection.profileUrl && (
            <a
              href={connection.profileUrl}
              target="_blank"
              rel="noreferrer"
              className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-border/50 text-(--color-grey-vibrant) transition-colors hover:bg-(--accent)/60 hover:text-foreground"
              title={t("openExternalProfile")}
            >
              <IconExternalLink className="size-3.5" />
            </a>
          )}
        </div>

        {/* Badges Strip (Public/Private & Sync Status) */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {isPrivate ? (
            <Badge variant="warning">
              <IconEyeOff className="size-2.5" />
              {tUi("private")}
            </Badge>
          ) : (
            <Badge variant="positive">
              <IconEye className="size-2.5" />
              {tUi("public")}
            </Badge>
          )}

          {isLibrarySyncSupported && (
            <Badge variant={librarySyncEnabled ? "info" : "outline"}>
              <IconRefresh className="size-2.5" />
              {librarySyncEnabled ? tUi("syncOn") : tUi("syncOff")}
            </Badge>
          )}
        </div>
      </div>

      {/* Action Footer: Last Synced Time & Settings Trigger */}
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/40 pt-3">
        <div className="flex items-center gap-1 text-[11px] text-(--color-grey-vibrant)">
          <IconClock className="size-3 text-(--color-grey-vibrant)/70" />
          <span className="truncate">{formatRelativeTime(connection.lastSyncedAt)}</span>
        </div>

        <Button variant="secondary" onClick={() => onOpenSettings(provider, connection)}>
          <IconSettings className="size-3.5" />
          <span>{t("settings")}</span>
        </Button>
      </div>
    </div>
  )
}
