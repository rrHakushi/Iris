"use client"

import React, { useState } from "react"
import { useTranslations } from "next-intl"
import { Badge, Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input, Spinner, toast } from "@NamelessLiberty/hephaestus"
import { IconKey, IconCopy, IconCheck, IconPencil, IconRotate2, IconTrash, IconAlertTriangle, IconClock, IconActivity } from "@NamelessLiberty/hephaestus/icons"
import type { ApiKeyItem } from "./types"

export interface ApiKeyItemCardProps {
  apiKey: ApiKeyItem
  onRename: (id: string, newName: string) => Promise<boolean>
  onRegenerate: (id: string) => Promise<boolean>
  onDelete: (id: string) => Promise<boolean>
  isRenaming: boolean
  isRegenerating: boolean
  isDeleting: boolean
}

export function ApiKeyItemCard({ apiKey, onRename, onRegenerate, onDelete, isRenaming, isRegenerating, isDeleting }: ApiKeyItemCardProps): React.JSX.Element {
  const t = useTranslations("navigation.settings.account.apiKeys")

  // Modal states
  const [renameOpen, setRenameOpen] = useState(false)
  const [regenerateOpen, setRegenerateOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  // Rename form state
  const [editName, setEditName] = useState(apiKey.name)
  const [renameError, setRenameError] = useState<string | null>(null)

  // Copied prefix state
  const [copiedPrefix, setCopiedPrefix] = useState(false)

  // Format dates
  const formattedCreated = new Date(apiKey.createdAt).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })

  const formattedLastUsed = apiKey.lastUsedAt
    ? new Date(apiKey.lastUsedAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : t("neverUsed")

  // Handle prefix copy
  const handleCopyPrefix = async () => {
    try {
      await navigator.clipboard.writeText(apiKey.prefix)
      setCopiedPrefix(true)
      toast.success(t("prefixCopied"))
      setTimeout(() => setCopiedPrefix(false), 2000)
    } catch {
      toast.error(t("failedCopyPrefix"))
    }
  }

  // Submit rename
  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const clean = editName.trim()
    if (!clean) {
      setRenameError(t("nameEmptyError"))
      return
    }
    setRenameError(null)
    const success = await onRename(apiKey.id, clean)
    if (success) {
      setRenameOpen(false)
    }
  }

  // Confirm regenerate
  const handleConfirmRegenerate = async () => {
    const success = await onRegenerate(apiKey.id)
    if (success) {
      setRegenerateOpen(false)
    }
  }

  // Confirm delete
  const handleConfirmDelete = async () => {
    const success = await onDelete(apiKey.id)
    if (success) {
      setDeleteOpen(false)
    }
  }

  return (
    <>
      <div className="space-y-3.5 rounded-2xl border border-border/60 bg-(--accent)/20 p-4 shadow-2xs transition-all hover:bg-(--accent)/30">
        {/* Header row: Key Icon + Name + Badges + Actions */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="mt-0.5 flex size-8.5 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary-vibrant/10 text-primary-vibrant">
              <IconKey className="size-4" />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="truncate text-sm font-semibold text-foreground">{apiKey.name}</h4>

                <Badge variant="positive">
                  {t("active")}
                </Badge>
              </div>

              {/* Key Prefix Tag with Copy */}
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={handleCopyPrefix}
                  title={t("copyPrefixTitle")}
                  className="group inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border/60 bg-background/80 px-2 py-0.5 font-mono text-[11px] text-(--color-grey-vibrant) transition-colors hover:bg-background hover:text-foreground"
                >
                  <span>{apiKey.prefix}••••••••</span>
                  {copiedPrefix ? <IconCheck className="size-3 text-emerald-400" /> : <IconCopy className="size-3 opacity-60 group-hover:opacity-100" />}
                </button>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              iconOnly
              aria-label={t("renameAria")}
              onClick={() => {
                setEditName(apiKey.name)
                setRenameError(null)
                setRenameOpen(true)
              }}
            >
              <IconPencil className="size-3.5" />
            </Button>

            <Button type="button" variant="ghost" iconOnly aria-label={t("regenerateAria")} onClick={() => setRegenerateOpen(true)}>
              <IconRotate2 className="size-3.5" />
            </Button>

            <Button type="button" variant="ghost" iconOnly aria-label={t("revokeAria")} onClick={() => setDeleteOpen(true)}>
              <IconTrash className="size-3.5" />
            </Button>
          </div>
        </div>

        {/* Footer Meta: Created, Last used */}
        <div className="grid grid-cols-1 gap-2 border-t border-border/40 pt-1 text-[11px] text-(--color-grey-vibrant) sm:grid-cols-2">
          <div className="flex items-center gap-1.5">
            <IconClock className="size-3 shrink-0 text-(--color-grey-vibrant)/70" />
            <span>{t("created", { date: formattedCreated })}</span>
          </div>
          <div className="flex items-center gap-1.5 sm:justify-end">
            <IconActivity className="size-3 shrink-0 text-(--color-grey-vibrant)/70" />
            <span>{t("lastUsed", { date: formattedLastUsed })}</span>
          </div>
        </div>
      </div>

      {/* Rename Dialog */}
      <Dialog
        open={renameOpen}
        onOpenChange={(open) => {
          if (!isRenaming) setRenameOpen(open)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <div className="flex items-center gap-2 text-primary-vibrant">
              <IconPencil className="size-4.5" />
              <DialogTitle>{t("renameTitle")}</DialogTitle>
            </div>
          </DialogHeader>

          <form onSubmit={handleRenameSubmit} className="space-y-4 py-1">
            <div className="space-y-1.5">
              <label htmlFor={`rename-${apiKey.id}`} className="text-xs font-semibold text-foreground">
                {t("keyName")}
              </label>
              <Input
                id={`rename-${apiKey.id}`}
                type="text"
                value={editName}
                onChange={(e) => {
                  setEditName(e.target.value)
                  if (renameError) setRenameError(null)
                }}
                maxLength={64}
                disabled={isRenaming}
                autoFocus
              />
              {renameError && <p className="mt-1 text-xs text-negative-vibrant">{renameError}</p>}
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="ghost" onClick={() => setRenameOpen(false)} disabled={isRenaming}>
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={isRenaming || !editName.trim() || editName.trim() === apiKey.name}>
                {isRenaming ? (
                  <>
                    <Spinner />
                    <span>{t("saving")}</span>
                  </>
                ) : (
                  <span>{t("save")}</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Regenerate Dialog */}
      <Dialog
        open={regenerateOpen}
        onOpenChange={(open) => {
          if (!isRegenerating) setRegenerateOpen(open)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <div className="flex items-center gap-2 text-amber-400">
              <IconAlertTriangle className="size-5" />
              <DialogTitle>{t("regenerateTitle")}</DialogTitle>
            </div>
            <DialogDescription>{t("regenerateConfirm", { name: apiKey.name })}</DialogDescription>
          </DialogHeader>

          <div className="my-2 space-y-1 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
            <p className="font-semibold text-amber-200">{t("warning")}</p>
            <p className="leading-relaxed text-amber-300/90">{t("regenerateWarningDesc")}</p>
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="ghost" onClick={() => setRegenerateOpen(false)} disabled={isRegenerating}>
              {t("cancel")}
            </Button>
            <Button type="button" onClick={handleConfirmRegenerate} disabled={isRegenerating} className="bg-amber-600 text-white hover:bg-amber-700">
              {isRegenerating ? (
                <>
                  <Spinner />
                  <span>{t("regenerating")}</span>
                </>
              ) : (
                <>
                  <IconRotate2 className="size-4" />
                  <span>{t("regenerateKey")}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete / Revoke Dialog */}
      <Dialog
        open={deleteOpen}
        onOpenChange={(open) => {
          if (!isDeleting) setDeleteOpen(open)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <div className="flex items-center gap-2 text-negative-vibrant">
              <IconTrash className="size-5" />
              <DialogTitle>{t("revokeTitle")}</DialogTitle>
            </div>
            <DialogDescription>{t("revokeConfirm", { name: apiKey.name })}</DialogDescription>
          </DialogHeader>

          <div className="my-2 space-y-1 rounded-xl border border-destructive/30 bg-negative-vibrant/10 p-3 text-xs text-negative-vibrant">
            <p className="font-semibold">{t("revokePermanentDesc")}</p>
            <p className="leading-relaxed text-negative-vibrant/90">{t("revokeAccessDesc")}</p>
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="ghost" onClick={() => setDeleteOpen(false)} disabled={isDeleting}>
              {t("cancel")}
            </Button>
            <Button type="button" variant="destructive" onClick={handleConfirmDelete} disabled={isDeleting}>
              {isDeleting ? (
                <>
                  <Spinner />
                  <span>{t("revoking")}</span>
                </>
              ) : (
                <span>{t("revokeKey")}</span>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
