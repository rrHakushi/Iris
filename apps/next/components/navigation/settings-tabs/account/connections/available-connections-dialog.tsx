"use client"

import React, { useState, useMemo } from "react"
import { Badge, Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Input } from "@NamelessLiberty/hephaestus"
import { IconSearch, IconPlus, IconCheck, IconExternalLink, IconSparkles } from "@NamelessLiberty/hephaestus/icons"
import type { ProviderMetadata } from "./types"
import { ProviderIcon } from "./icons"
import { useTranslations } from "next-intl"

interface AvailableConnectionsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  providers: ProviderMetadata[]
  connectedProviderKeys: string[]
  onConnectProvider: (provider: ProviderMetadata) => void
}

export function AvailableConnectionsDialog({ open, onOpenChange, providers, connectedProviderKeys, onConnectProvider }: AvailableConnectionsDialogProps): React.JSX.Element | null {
  const t = useTranslations("navigation.settings.account.availableConnections")
  const [searchQuery, setSearchQuery] = useState("")

  const normalizedConnected = useMemo(() => new Set(connectedProviderKeys.map((k) => k.toUpperCase())), [connectedProviderKeys])

  const availableProviders = useMemo(() => {
    return providers.filter((p) => p.isConfigured && !normalizedConnected.has(p.provider.toUpperCase()))
  }, [providers, normalizedConnected])

  const filteredProviders = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return availableProviders
    return availableProviders.filter((p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
  }, [availableProviders, searchQuery])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <div className="flex max-h-[85vh] w-full flex-col">
          <DialogHeader className="pb-3">
            <div className="gap-2 flex items-center">
              <div className="size-8 rounded-xl border-primary/30 flex items-center justify-center border bg-primary-vibrant/10 text-primary-vibrant">
                <IconSparkles className="size-4" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold">{t("title")}</DialogTitle>
                <DialogDescription className="text-xs text-(--color-grey-vibrant)">{t("description")}</DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Search Bar */}
          <div className="mb-3 relative">
            <IconSearch className="left-3 size-3.5 absolute top-1/2 -translate-y-1/2 text-(--color-grey-vibrant)" />
            <Input type="text" placeholder={t("searchPlaceholder")} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" />
          </div>

          {/* Minimal Catalog Single-Column List */}
          <div className="no-scrollbar space-y-2 pr-0.5 flex-1 overflow-y-auto">
            {availableProviders.length === 0 ? (
              <div className="gap-2.5 rounded-2xl p-8 flex flex-col items-center justify-center border border-dashed border-border/70 bg-(--accent)/15 text-center">
                <div className="size-10 rounded-xl border-emerald-500/30 bg-emerald-500/10 text-emerald-400 flex items-center justify-center border">
                  <IconCheck className="size-5" />
                </div>
                <h4 className="text-xs font-semibold text-foreground">{t("allConnectedTitle")}</h4>
                <p className="max-w-xs text-[11px] text-(--color-grey-vibrant)">{t("allConnectedDesc")}</p>
              </div>
            ) : filteredProviders.length === 0 ? (
              <div className="rounded-2xl p-8 border border-dashed border-border/60 bg-(--accent)/10 text-center">
                <p className="text-xs text-(--color-grey-vibrant)">No services found matching &ldquo;{searchQuery}&rdquo;.</p>
              </div>
            ) : (
              filteredProviders.map((provider) => (
                <div
                  key={provider.provider}
                  className="group gap-3 rounded-2xl p-3 shadow-2xs hover:shadow-xs flex items-center justify-between border border-border/50 bg-(--surface)/60 transition-all duration-200 hover:border-border hover:bg-(--surface)"
                >
                  <div className="min-w-0 gap-3 flex items-center">
                    <div className="size-10 rounded-xl p-2 shadow-2xs flex shrink-0 items-center justify-center border border-border/60 bg-(--accent)/30 transition-transform duration-200 group-hover:scale-105">
                      <ProviderIcon provider={provider.provider} iconUrl={provider.iconUrl} className="size-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="gap-1.5 flex items-center">
                        <h4 className="text-xs font-bold truncate text-foreground">{provider.name}</h4>
                        <Badge variant="secondary" className="capitalize">
                          {provider.category.toLowerCase()}
                        </Badge>
                        {provider.websiteUrl && (
                          <a href={provider.websiteUrl} target="_blank" rel="noreferrer" className="text-(--color-grey-vibrant)/60 transition-colors hover:text-(--color-grey-vibrant)" title={t("visitWebsite")}>
                            <IconExternalLink className="size-3" />
                          </a>
                        )}
                      </div>
                      <p className="line-clamp-1 text-[11px] text-(--color-grey-vibrant)">{provider.description}</p>
                    </div>
                  </div>

                  <Button
                    onClick={() => {
                      onOpenChange(false)
                      onConnectProvider(provider)
                    }}
                    className="shrink-0"
                  >
                    <IconPlus className="size-3.5" />
                    <span>{t("connect")}</span>
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
