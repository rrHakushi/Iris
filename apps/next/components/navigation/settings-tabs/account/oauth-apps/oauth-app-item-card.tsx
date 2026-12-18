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
    <div className="gap-3 rounded-2xl p-4 flex flex-col border border-border/80 bg-(--surface)/60 transition-all hover:border-border hover:bg-(--surface)">
      {/* Top Header */}
      <div className="gap-3 flex items-start justify-between">
        <div className="min-w-0 gap-3 flex items-center">
          <div className="size-10 rounded-xl flex shrink-0 items-center justify-center overflow-hidden border border-border bg-(--accent)/30">
            {app.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={app.logoUrl} alt={app.name} className="size-full object-cover" />
            ) : (
              <IconWorld className="size-5 text-primary-vibrant" />
            )}
          </div>
          <div className="min-w-0">
            <div className="gap-2 flex items-center">
              <h3 className="text-sm font-semibold truncate font-heading text-foreground">{app.name}</h3>
              {app.isPublic ? <Badge variant="warning">{t("publicPkce")}</Badge> : <Badge variant="outline">{t("confidential")}</Badge>}
            </div>
            {app.description && <p className="mt-0.5 text-xs line-clamp-1 text-(--color-grey-vibrant)">{app.description}</p>}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="gap-1 flex shrink-0 items-center">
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
      <div className="rounded-xl px-3 py-1.5 text-xs flex items-center justify-between border border-border/50 bg-(--accent)/20">
        <div className="min-w-0 gap-2 flex items-center">
          <span className="font-medium shrink-0 text-[11px] text-(--color-grey-vibrant)">{t("clientId")}</span>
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
        <div className="gap-1 flex flex-wrap">
          {app.redirectUris.map((uri, idx) => (
            <span key={idx} className="max-w-xs px-2 py-0.5 inline-block truncate rounded-md border border-border/40 bg-(--accent)/30 font-mono text-[10px] text-(--color-grey-vibrant)" title={uri}>
              {uri}
            </span>
          ))}
        </div>
      </div>

      {/* Footer info: active authorizations */}
      {app.authorizedUsersCount !== undefined && (
        <div className="pt-1 text-xs flex items-center justify-end border-t border-border/40">
          <div className="gap-1 flex items-center text-[11px] text-(--color-grey-vibrant)">
            <IconUsers className="size-3" />
            <span>{app.authorizedUsersCount} users</span>
          </div>
        </div>
      )}
    </div>
  )
}
