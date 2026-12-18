"use client"

import React, { useState } from "react"
import { Badge, Button, Spinner, toast } from "@NamelessLiberty/hephaestus"
import { IconCopy, IconCheck, IconEdit, IconRefresh, IconTrash, IconExternalLink, IconWorld, IconShieldLock, IconUsers } from "@NamelessLiberty/hephaestus/icons"
import type { OAuthAppItem } from "./types"
import { useTranslations } from "next-intl"

export interface OAuthAppItemCardProps {
  app: OAuthAppItem
  onEdit: (app: OAuthAppItem) => void
  onRegenerateSecret: (app: OAuthAppItem) => void
  onDelete: (app: OAuthAppItem) => void
  isRegenerating?: boolean
  isDeleting?: boolean
}

export function OAuthAppItemCard({ app, onEdit, onRegenerateSecret, onDelete, isRegenerating = false, isDeleting = false }: OAuthAppItemCardProps): React.JSX.Element {
  const t = useTranslations("navigation.settings.account.oauthApps")
  const [copiedClientId, setCopiedClientId] = useState(false)

  const handleCopyClientId = async () => {
    try {
      await navigator.clipboard.writeText(app.clientId)
      setCopiedClientId(true)
      toast.success("Client ID copied to clipboard!")
      setTimeout(() => setCopiedClientId(false), 2000)
    } catch {
      toast.error("Failed to copy Client ID.")
    }
  }

  const formattedDate = new Date(app.createdAt).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-(--surface)/60 p-4 transition-all hover:border-border hover:bg-(--surface)">
      {/* Top Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-(--accent)/30">
            {app.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={app.logoUrl} alt={app.name} className="size-full object-cover" />
            ) : (
              <IconWorld className="size-5 text-primary-vibrant" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate font-heading text-sm font-semibold text-foreground">{app.name}</h3>
              {app.isPublic ? (
                <Badge variant="warning">
                  {t("publicPkce")}
                </Badge>
              ) : (
                <Badge variant="outline">
                  {t("confidential")}
                </Badge>
              )}
            </div>
            {app.description && <p className="mt-0.5 line-clamp-1 text-xs text-(--color-grey-vibrant)">{app.description}</p>}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex shrink-0 items-center gap-1">
          <Button type="button" variant="ghost" iconOnly onClick={() => onEdit(app)} aria-label={t("editApplication")}>
            <IconEdit className="size-4" />
          </Button>

          {!app.isPublic && (
            <Button type="button" variant="ghost" iconOnly disabled={isRegenerating} onClick={() => onRegenerateSecret(app)} aria-label={t("regenerateSecret")}>
              {isRegenerating ? <Spinner /> : <IconRefresh className="size-4" />}
            </Button>
          )}

          <Button type="button" variant="ghost" iconOnly disabled={isDeleting} onClick={() => onDelete(app)} aria-label={t("deleteApplication")}>
            {isDeleting ? <Spinner /> : <IconTrash className="size-4" />}
          </Button>
        </div>
      </div>

      {/* Client ID snippet */}
      <div className="flex items-center justify-between rounded-xl border border-border/50 bg-(--accent)/20 px-3 py-1.5 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 text-[11px] font-medium text-(--color-grey-vibrant)">{t("clientId")}</span>
          <span className="truncate font-mono text-[11px] text-foreground select-all">{app.clientId}</span>
        </div>
        <Button type="button" variant="ghost" iconOnly onClick={handleCopyClientId} aria-label={t("copyClientId")}>
          {copiedClientId ? <IconCheck className="size-3.5 text-emerald-500" /> : <IconCopy className="size-3.5" />}
        </Button>
      </div>

      {/* Redirect URIs */}
      <div className="space-y-1 text-xs">
        <div className="flex items-center justify-between text-[11px] text-(--color-grey-vibrant)">
          <span>Redirect URIs ({app.redirectUris.length})</span>
          <span>Created on {formattedDate}</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {app.redirectUris.map((uri, idx) => (
            <span key={idx} className="inline-block max-w-xs truncate rounded-md border border-border/40 bg-(--accent)/30 px-2 py-0.5 font-mono text-[10px] text-(--color-grey-vibrant)" title={uri}>
              {uri}
            </span>
          ))}
        </div>
      </div>

      {/* Footer info: active authorizations */}
      {app.authorizedUsersCount !== undefined && (
        <div className="flex items-center justify-end border-t border-border/40 pt-1 text-xs">
          <div className="flex items-center gap-1 text-[11px] text-(--color-grey-vibrant)">
            <IconUsers className="size-3" />
            <span>{app.authorizedUsersCount} users</span>
          </div>
        </div>
      )}
    </div>
  )
}
