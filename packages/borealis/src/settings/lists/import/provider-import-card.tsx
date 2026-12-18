"use client"

import React, { useState } from "react"
import { Badge, Button, Spinner, toast } from "@NamelessLiberty/hephaestus"
import { IconCheck, IconCloudDownload, IconArrowRight } from "@NamelessLiberty/hephaestus/icons"
import type { UserConnectionItem } from "../../account/connections/types"
import { ImportMediaDialog, type ImportMediaTypeOption } from "./import-media-dialog"
import { elysia } from "@/lib/elysia"
import { useTranslations } from "next-intl"

export interface ProviderImportConfig {
  id: string
  key: string
  name: string
  iconUrl: string
  websiteUrl: string
  supportsOAuth: boolean
  availableMediaTypes: ImportMediaTypeOption[]
}

interface ProviderImportCardProps {
  config: ProviderImportConfig
  connection?: UserConnectionItem
  onOpenManualConnect?: (providerKey: string) => void
  onRefreshConnections: () => void
}

export function ProviderImportCard({ config, connection, onOpenManualConnect }: ProviderImportCardProps): React.JSX.Element {
  const t = useTranslations("navigation.settings.lists.import")
  const [importDialogOpen, setImportDialogOpen] = useState(false)
  const [isConnecting, setIsConnecting] = useState(false)
  const [isStartingImport, setIsStartingImport] = useState(false)

  const isConnected = connection && connection.status === "CONNECTED"

  // Handle OAuth connect
  const handleConnect = async () => {
    if (!config.supportsOAuth) {
      onOpenManualConnect?.(config.key)
      return
    }

    setIsConnecting(true)
    try {
      const returnTo = typeof window !== "undefined" ? window.location.href : "/settings?tab=lists"

      const { data, error } = await elysia.eleuthia.connections({ connectionId: config.id }).auth.get({
        query: { returnTo },
        fetch: { credentials: "include" },
      })

      if (error || !data?.url) {
        throw new Error((error as any)?.value?.message || "Failed to initiate authorization")
      }

      window.location.href = data.url
    } catch (err: unknown) {
      toast.error((err as Error).message || "Authorization failed")
      setIsConnecting(false)
    }
  }

  // Handle start import
  const handleStartImport = async (selectedTypes: string[]) => {
    setIsStartingImport(true)
    try {
      const { data, error } = await elysia.eleuthia.connections({ connectionId: config.id }).sync.post(undefined, {
        fetch: { credentials: "include" },
      })

      if (error || !data?.success) {
        throw new Error((error as any)?.value?.message || "Failed to start import")
      }

      toast.info(`Import started for ${config.name}. You will receive a notification as each list finishes importing.`)
    } catch (err: unknown) {
      toast.error((err as Error).message || "Could not start import")
      throw err
    } finally {
      setIsStartingImport(false)
    }
  }

  return (
    <>
      <div className="rounded-2xl p-4 flex flex-col justify-between border border-border/60 bg-(--surface) transition-all duration-200 hover:border-border hover:shadow-sm">
        <div className="space-y-3">
          {/* Top Row: Provider Logo, Name & Connection Status */}
          <div className="gap-3 flex items-start justify-between">
            <div className="gap-3 flex items-center">
              <div className="h-10 w-10 rounded-xl p-2 flex shrink-0 items-center justify-center border border-border/40 bg-(--accent)/40">
                <img src={config.iconUrl} alt={config.name} className="h-6 w-6 object-contain" loading="lazy" />
              </div>
              <div>
                <div className="gap-1.5 flex items-center">
                  <h4 className="text-sm font-semibold text-foreground">{config.name}</h4>
                </div>
                <div className="mt-0.5 gap-2 flex items-center">
                  {isConnected ? (
                    <div className="gap-1 font-medium text-emerald-600 dark:text-emerald-400 flex items-center text-[11px]">
                      <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full" />
                      <span>{connection?.displayName || t("connected")}</span>
                    </div>
                  ) : (
                    <div className="gap-1 flex items-center text-[11px] text-(--color-grey-vibrant)">
                      <span className="h-1.5 w-1.5 rounded-full bg-(--color-grey-vibrant)/40" />
                      <span>{t("notConnected")}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Top Action or Status Badge */}
            {isConnected ? (
              <Badge variant="positive">
                <IconCheck className="me-1 h-3 w-3" />
                {t("connected")}
              </Badge>
            ) : (
              <Button variant="outline" onClick={handleConnect} disabled={isConnecting}>
                {isConnecting ? (
                  <Spinner />
                ) : (
                  <>
                    <span>{t("connect")}</span>
                    <IconArrowRight className="h-3 w-3" />
                  </>
                )}
              </Button>
            )}
          </div>

          {/* Supported Media Categories Badges */}
          <div className="gap-1.5 pt-1 flex flex-wrap">
            {config.availableMediaTypes.map((type) => (
              <Badge key={type.id} variant="secondary">
                <type.icon className="h-3 w-3 text-foreground/70" />
                {type.label}
              </Badge>
            ))}
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="mt-4 gap-2 pt-3 flex items-center justify-end border-t border-border/40">
          {isConnected && (
            <Button onClick={() => setImportDialogOpen(true)} disabled={isStartingImport}>
              {isStartingImport ? <Spinner /> : <IconCloudDownload className="h-3.5 w-3.5" />}
              <span>{t("startImport")}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Media Type Selection Dialog */}
      {importDialogOpen && (
        <ImportMediaDialog
          open={importDialogOpen}
          onOpenChange={setImportDialogOpen}
          providerKey={config.key}
          providerName={config.name}
          providerIconUrl={config.iconUrl}
          availableMediaTypes={config.availableMediaTypes}
          onStartImport={handleStartImport}
        />
      )}
    </>
  )
}
