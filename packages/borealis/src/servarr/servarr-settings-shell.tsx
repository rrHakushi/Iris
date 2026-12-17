"use client"

import React, { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@NamelessLiberty/hephaestus"
import { IconSettings } from "@NamelessLiberty/hephaestus/icons"
import type { ServarrApp } from "./servarr-client"
import { ServarrSettingsMedia } from "./settings/servarr-settings-media"
import { ServarrSettingsProfiles } from "./settings/servarr-settings-profiles"
import { ServarrSettingsFormats } from "./settings/servarr-settings-formats"
import { ServarrSettingsProviders } from "./settings/servarr-settings-providers"
import { ServarrSettingsConfigForm, ServarrSettingsTags } from "./settings/servarr-settings-general"
import { useTranslations } from "next-intl"

export interface ServarrSettingsShellProps {
  app: ServarrApp
  compact?: boolean
}

/**
 * Complete 1:1 Settings Console (excluding Connect/Notifications and Advanced Mode toggle).
 */
export function ServarrSettingsShell({ app, compact = false }: ServarrSettingsShellProps) {
  const t = useTranslations("borealis.servarr")
  const [tab, setTab] = useState("media")

  return (
    <div className={compact ? "space-y-4" : "space-y-6 p-4 sm:p-6"}>
      {!compact && (
        <div className="flex items-center gap-2.5 text-start">
          <IconSettings className="size-6 text-zinc-300" />
          <div>
            <h1 className="text-xl font-bold text-zinc-100">{app === "radarr" ? "Radarr Settings" : "Sonarr v5 Settings"}</h1>
            <p className="text-xs text-zinc-400">{t("settingsSubtitle")}</p>
          </div>
        </div>
      )}

      <Tabs value={tab} onValueChange={(k) => setTab(String(k))}>
        <TabsList className="flex h-auto flex-wrap justify-start gap-1">
          <TabsTrigger id="media">{t("tabMediaManagement")}</TabsTrigger>
          <TabsTrigger id="profiles">{t("tabProfilesQuality")}</TabsTrigger>
          <TabsTrigger id="formats">{t("tabCustomFormats")}</TabsTrigger>
          <TabsTrigger id="indexers">{t("tabIndexers")}</TabsTrigger>
          <TabsTrigger id="clients">{t("tabDownloadClients")}</TabsTrigger>
          <TabsTrigger id="lists">{t("tabImportLists")}</TabsTrigger>
          <TabsTrigger id="metadata">{t("tabMetadata")}</TabsTrigger>
          <TabsTrigger id="tags">{t("tabTags")}</TabsTrigger>
          <TabsTrigger id="general">{t("tabGeneral")}</TabsTrigger>
          <TabsTrigger id="ui">UI</TabsTrigger>
        </TabsList>

        <TabsContent id="media" className="mt-4">
          <ServarrSettingsMedia app={app} />
        </TabsContent>
        <TabsContent id="profiles" className="mt-4">
          <ServarrSettingsProfiles app={app} />
        </TabsContent>
        <TabsContent id="formats" className="mt-4">
          <ServarrSettingsFormats app={app} />
        </TabsContent>
        <TabsContent id="indexers" className="mt-4">
          <ServarrSettingsProviders app={app} kind="indexer" />
        </TabsContent>
        <TabsContent id="clients" className="mt-4">
          <ServarrSettingsProviders app={app} kind="downloadclient" />
        </TabsContent>
        <TabsContent id="lists" className="mt-4">
          <ServarrSettingsProviders app={app} kind="importlist" />
        </TabsContent>
        <TabsContent id="metadata" className="mt-4">
          <ServarrSettingsProviders app={app} kind="metadata" />
        </TabsContent>
        <TabsContent id="tags" className="mt-4">
          <ServarrSettingsTags app={app} />
        </TabsContent>
        <TabsContent id="general" className="mt-4">
          <ServarrSettingsConfigForm app={app} section="general" title={t("generalHostSettings")} />
        </TabsContent>
        <TabsContent id="ui" className="mt-4">
          <ServarrSettingsConfigForm app={app} section="ui" title={t("uiPreferences")} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
