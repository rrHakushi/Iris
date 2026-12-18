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
    <div className="group rounded-2xl p-4 shadow-2xs backdrop-blur-xs hover:shadow-xs relative flex flex-col justify-between border border-border/60 bg-(--surface)/70 transition-all duration-200 hover:border-border hover:bg-(--surface)">
      <div className="space-y-3.5">
        {/* Header with Official Logo, Title, and Live Status Badge */}
        <div className="gap-3 flex items-start justify-between">
          <div className="gap-3 flex items-center">
            <div className="size-10 rounded-xl p-2 shadow-2xs flex items-center justify-center border border-border/50 bg-(--accent)/30 transition-transform duration-200 group-hover:scale-105">
              <ProviderIcon provider={provider.provider} iconUrl={provider.iconUrl} className="size-6" />
            </div>
            <div>
              <div className="gap-1.5 flex items-center">
                <h4 className="text-xs font-bold text-foreground">{provider.name}</h4>
                {provider.websiteUrl && (
                  <a href={provider.websiteUrl} target="_blank" rel="noreferrer" className="text-(--color-grey-vibrant)/60 transition-colors hover:text-(--color-grey-vibrant)" title={t("officialWebsite")}>
                    <IconExternalLink className="size-3" />
                  </a>
                )}
              </div>
              <p className="font-medium text-[10px] text-(--color-grey-vibrant) capitalize">{provider.category.toLowerCase()}</p>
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
        <div className="gap-2.5 rounded-xl p-2.5 flex items-center justify-between border border-border/40 bg-(--accent)/20">
          <div className="min-w-0 gap-2.5 flex items-center">
            {connection.avatarUrl ? (
              <img src={connection.avatarUrl} alt={connection.displayName || "Avatar"} className="size-8 shadow-2xs shrink-0 rounded-full border border-border/50 object-cover" />
            ) : (
              <div className="size-8 text-xs font-bold flex shrink-0 items-center justify-center rounded-full bg-primary-vibrant/15 text-primary-vibrant">{(connection.displayName || provider.name).charAt(0).toUpperCase()}</div>
            )}
            <div className="min-w-0">
              <span className="text-xs font-bold block truncate text-foreground">{connection.displayName || connection.externalId || "Linked User"}</span>
              {connection.externalId && connection.displayName && <span className="block truncate font-mono text-[10px] text-(--color-grey-vibrant)">{connection.externalId}</span>}
            </div>
          </div>

          {connection.profileUrl && (
            <a
              href={connection.profileUrl}
              target="_blank"
              rel="noreferrer"
              className="size-7 flex shrink-0 items-center justify-center rounded-lg border border-border/50 text-(--color-grey-vibrant) transition-colors hover:bg-(--accent)/60 hover:text-foreground"
              title={t("openExternalProfile")}
            >
              <IconExternalLink className="size-3.5" />
            </a>
          )}
        </div>

        {/* Badges Strip (Public/Private & Sync Status) */}
        <div className="gap-1.5 pt-0.5 flex flex-wrap items-center">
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
      <div className="mt-4 gap-2 pt-3 flex items-center justify-between border-t border-border/40">
        <div className="gap-1 flex items-center text-[11px] text-(--color-grey-vibrant)">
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
