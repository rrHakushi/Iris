"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@NamelessLiberty/hephaestus"
import { IconLink, IconBrandDiscord, IconBrandGithub, IconBrandSteam, IconWorld, IconCheck, IconExternalLink } from "@NamelessLiberty/hephaestus/icons"
import { UserProfileComments } from "../user-profile-comments"
import { ProviderIcon } from "@/components/navigation/settings-tabs/account/connections/icons"

export interface ConnectionsTabProps {
  username: string
  connections: any[]
  isOwner: boolean
}

export function ConnectionsTab({ username, connections = [], isOwner }: ConnectionsTabProps): React.JSX.Element {
  const t = useTranslations("eleuthia.profile.connections")
  return (
    <div className="gap-8 xl:grid-cols-12 grid grid-cols-1">
      {/* Left Column: Connected Integrations */}
      <div className="space-y-6 xl:col-span-6">
        <Card className="rounded-2xl shadow-xs border border-(--border)/60 bg-(--surface)/60">
          <CardHeader className="pb-3">
            <CardTitle className="gap-2 text-sm font-bold flex items-center">
              <IconLink className="size-4 text-(--color-primary-vibrant)" />
              {t("title")}
            </CardTitle>
            <CardDescription className="text-xs text-(--color-grey-vibrant)">{t("description", { username })}</CardDescription>
          </CardHeader>

          <CardContent className="space-y-3">
            {connections.length === 0 ? (
              <div className="rounded-xl p-6 text-xs border border-dashed border-(--border)/60 text-center text-(--color-grey-vibrant)">{t("empty")}</div>
            ) : (
              <div className="space-y-2.5">
                {connections.map((conn) => (
                  <div key={conn.id} className="rounded-xl p-3 shadow-2xs flex items-center justify-between border border-(--border)/50 bg-(--accent)/30">
                    <div className="gap-3 flex items-center">
                      <div className="size-9 rounded-xl p-1.5 shadow-2xs flex items-center justify-center border border-(--border)/50 bg-(--surface)">
                        <ProviderIcon provider={conn.provider} iconUrl={conn.iconUrl} className="size-5" />
                      </div>
                      <div>
                        <div className="gap-2 flex items-center">
                          <span className="text-xs font-bold text-(--foreground) capitalize">{conn.provider.toLowerCase()}</span>
                          <Badge className="h-4 border-emerald-500/30 bg-emerald-500/10 px-1 font-bold text-emerald-400 text-[8px]">{t("connectedBadge")}</Badge>
                        </div>
                        <span className="text-[11px] text-(--color-grey-vibrant)">{conn.displayName || t("linkedAccount")}</span>
                      </div>
                    </div>

                    {conn.profileUrl && (
                      <a
                        href={conn.profileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="size-7 flex items-center justify-center rounded-lg border border-(--border)/50 text-(--color-grey-vibrant) transition-colors hover:bg-(--accent)/60 hover:text-(--foreground)"
                      >
                        <IconExternalLink className="size-3.5" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Right Column: Profile Guestbook & Comments */}
      <div className="xl:col-span-6">
        <UserProfileComments username={username} isOwner={isOwner} />
      </div>
    </div>
  )
}
