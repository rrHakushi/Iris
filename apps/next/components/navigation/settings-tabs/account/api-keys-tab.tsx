"use client"

import React, { useState, useEffect, useCallback, useRef } from "react"
import { useTranslations } from "next-intl"
import { Button, Input, Spinner, toast } from "@NamelessLiberty/hephaestus"
import { IconPlus, IconSearch, IconAlertCircle, IconShieldLock, IconRefresh } from "@NamelessLiberty/hephaestus/icons"
import { elysia } from "@/lib/elysia"
import type { SettingsTabProps } from "../types"
import type { ApiKeyItem } from "./api-keys/types"
import { ApiKeyItemCard } from "./api-keys/api-key-item-card"
import { CreateApiKeyDialog } from "./api-keys/create-api-key-dialog"
import { RevealApiKeyDialog } from "./api-keys/reveal-api-key-dialog"

export function ApiKeysSettingsTab({ setFooterContent }: SettingsTabProps): React.JSX.Element {
  const t = useTranslations("navigation.settings.account.apiKeys")
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [error, setError] = useState<string | null>(null)

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [revealDialogOpen, setRevealDialogOpen] = useState(false)
  const [revealedRawKey, setRevealedRawKey] = useState<string | null>(null)
  const [revealedApiKey, setRevealedApiKey] = useState<ApiKeyItem | null>(null)
  const [isRevealedRegenerated, setIsRevealedRegenerated] = useState(false)

  // Item action loading states
  const [isCreating, setIsCreating] = useState(false)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const hasFetchedRef = useRef(false)

  // Clear footer content for this tab since actions are modal/dialog based
  useEffect(() => {
    setFooterContent?.(null)
  }, [setFooterContent])

  // Fetch all API keys for user
  const fetchApiKeys = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) setIsRefreshing(true)
      else setIsLoading(true)
      setError(null)

      try {
        const res = await elysia.eleuthia.auth.apikeys.get({
          query: { limit: 100 },
        })

        if (res.error) {
          const errorData = res.error?.value as { message?: string } | undefined
          throw new Error(errorData?.message || t("failedLoad"))
        }

        if (res.data?.apiKeys) {
          setApiKeys(res.data.apiKeys as unknown as ApiKeyItem[])
        }
      } catch (err: any) {
        console.error("[ApiKeysTab] Fetch error:", err)
        const msg = err.message || t("failedLoad")
        setError(msg)
        if (isManualRefresh) toast.error(msg)
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    },
    [t]
  )

  useEffect(() => {
    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true
      fetchApiKeys()
    }
  }, [fetchApiKeys])

  // Create API Key handler
  const handleCreateApiKey = async (name: string): Promise<boolean> => {
    setIsCreating(true)
    setError(null)

    try {
      const res = await elysia.eleuthia.auth.apikeys.post({
        name,
      })

      if (res.error || !res.data) {
        const errorData = res.error?.value as { message?: string } | undefined
        throw new Error(errorData?.message || t("failedGenerate"))
      }

      const { rawKey, apiKey } = res.data

      // Update state
      setApiKeys((prev) => [apiKey as unknown as ApiKeyItem, ...prev])
      setRevealedRawKey(rawKey)
      setRevealedApiKey(apiKey as unknown as ApiKeyItem)
      setIsRevealedRegenerated(false)
      setCreateDialogOpen(false)
      setRevealDialogOpen(true)

      toast.success(t("createdSuccess"))
      return true
    } catch (err: any) {
      console.error("[ApiKeysTab] Create error:", err)
      const msg = err.message || t("failedCreate")
      toast.error(msg)
      return false
    } finally {
      setIsCreating(false)
    }
  }

  // Rename API Key handler
  const handleRenameApiKey = async (id: string, newName: string): Promise<boolean> => {
    setRenamingId(id)

    try {
      const res = await elysia.eleuthia.auth.apikeys({ keyId: id }).patch({
        name: newName,
      })

      if (res.error || !res.data) {
        const errorData = res.error?.value as { message?: string } | undefined
        throw new Error(errorData?.message || t("failedRename"))
      }

      const updatedKey = res.data.apiKey as unknown as ApiKeyItem
      setApiKeys((prev) => prev.map((k) => (k.id === id ? { ...k, ...updatedKey } : k)))

      toast.success(t("renamedSuccess"))
      return true
    } catch (err: any) {
      console.error("[ApiKeysTab] Rename error:", err)
      toast.error(err.message || t("failedRename"))
      return false
    } finally {
      setRenamingId(null)
    }
  }

  // Regenerate API Key handler
  const handleRegenerateApiKey = async (id: string): Promise<boolean> => {
    setRegeneratingId(id)

    try {
      const res = await elysia.eleuthia.auth.apikeys({ keyId: id }).regenerate.post()

      if (res.error || !res.data) {
        const errorData = res.error?.value as { message?: string } | undefined
        throw new Error(errorData?.message || t("failedRegenerate"))
      }

      const { rawKey, apiKey } = res.data

      // Update state
      setApiKeys((prev) => prev.map((k) => (k.id === id ? { ...k, ...(apiKey as unknown as ApiKeyItem) } : k)))
      setRevealedRawKey(rawKey)
      setRevealedApiKey(apiKey as unknown as ApiKeyItem)
      setIsRevealedRegenerated(true)
      setRevealDialogOpen(true)

      toast.success(t("regeneratedSuccess"))
      return true
    } catch (err: any) {
      console.error("[ApiKeysTab] Regenerate error:", err)
      toast.error(err.message || t("failedRegenerate"))
      return false
    } finally {
      setRegeneratingId(null)
    }
  }

  // Revoke / Delete API Key handler
  const handleDeleteApiKey = async (id: string): Promise<boolean> => {
    setDeletingId(id)

    try {
      const res = await elysia.eleuthia.auth.apikeys({ keyId: id }).delete()

      if (res.error) {
        const errorData = res.error?.value as { message?: string } | undefined
        throw new Error(errorData?.message || t("failedDelete"))
      }

      setApiKeys((prev) => prev.filter((k) => k.id !== id))
      toast.success(t("revokedSuccess"))
      return true
    } catch (err: any) {
      console.error("[ApiKeysTab] Delete error:", err)
      toast.error(err.message || t("failedRevoke"))
      return false
    } finally {
      setDeletingId(null)
    }
  }

  // Filtered keys
  const filteredKeys = apiKeys.filter((key) => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return true
    return key.name.toLowerCase().includes(q) || key.prefix.toLowerCase().includes(q)
  })

  return (
    <div className="w-full flex-1 animate-in space-y-6 pb-6 duration-200 fade-in-50">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <div className="flex items-center gap-2">
          {/* Search filter if there are multiple keys */}
          {apiKeys.length > 3 && (
            <div className="relative w-36 sm:w-48">
              <IconSearch className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-(--color-grey-vibrant)" />
              <Input type="text" placeholder={t("searchKeysPlaceholder")} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-8" />
            </div>
          )}

          <Button variant="outline" iconOnly onClick={() => fetchApiKeys(true)} disabled={isLoading || isRefreshing} aria-label={t("refreshAria")}>
            <IconRefresh className={`size-3.5 ${isRefreshing ? "animate-spin text-primary-vibrant" : ""}`} />
          </Button>

          <Button type="button" onClick={() => setCreateDialogOpen(true)}>
            <IconPlus className="size-4" />
            <span>{t("createApiKey")}</span>
          </Button>
        </div>
      </div>

      {/* Main Keys Section */}
      <div className="space-y-3.5">
        {/* Loading State */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border/60 bg-(--accent)/10 p-10">
            <Spinner />
            <p className="text-xs text-(--color-grey-vibrant)">{t("loadingApiKeys")}</p>
          </div>
        ) : error ? (
          /* Error State */
          <div className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-destructive/30 bg-negative-vibrant/10 p-6 text-center">
            <IconAlertCircle className="size-6 text-negative-vibrant" />
            <p className="text-xs font-medium text-negative-vibrant">{error}</p>
            <Button type="button" variant="outline" onClick={() => fetchApiKeys()} className="mt-1">
              {t("retry")}
            </Button>
          </div>
        ) : apiKeys.length === 0 ? (
          /* Empty State */
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border/80 bg-(--accent)/10 p-8 text-center sm:p-10">
            <div className="flex size-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary-vibrant/10 text-primary-vibrant">
              <IconShieldLock className="size-6" />
            </div>
            <div className="max-w-sm space-y-1">
              <h4 className="text-sm font-semibold text-foreground">{t("noApiKeysFound")}</h4>
              <p className="text-xs leading-relaxed text-(--color-grey-vibrant)">{t("noApiKeysDesc")}</p>
            </div>
            <Button type="button" onClick={() => setCreateDialogOpen(true)} className="mt-1">
              <IconPlus className="size-3.5" />
              <span>{t("createFirstKey")}</span>
            </Button>
          </div>
        ) : filteredKeys.length === 0 ? (
          /* Search Empty State */
          <div className="space-y-2 rounded-2xl border border-border/60 bg-(--accent)/10 p-8 text-center">
            <p className="text-xs text-(--color-grey-vibrant)">{t("noKeysMatching", { query: searchQuery })}</p>
            <Button type="button" variant="ghost" onClick={() => setSearchQuery("")}>
              {t("clearSearch")}
            </Button>
          </div>
        ) : (
          /* Key List */
          <div className="space-y-3">
            {filteredKeys.map((key) => (
              <ApiKeyItemCard
                key={key.id}
                apiKey={key}
                onRename={handleRenameApiKey}
                onRegenerate={handleRegenerateApiKey}
                onDelete={handleDeleteApiKey}
                isRenaming={renamingId === key.id}
                isRegenerating={regeneratingId === key.id}
                isDeleting={deletingId === key.id}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create Dialog */}
      <CreateApiKeyDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} onCreate={handleCreateApiKey} isCreating={isCreating} />

      {/* Reveal Dialog (Shown after creation or regeneration) */}
      <RevealApiKeyDialog open={revealDialogOpen} onOpenChange={setRevealDialogOpen} rawKey={revealedRawKey} apiKey={revealedApiKey} isRegenerated={isRevealedRegenerated} />
    </div>
  )
}
