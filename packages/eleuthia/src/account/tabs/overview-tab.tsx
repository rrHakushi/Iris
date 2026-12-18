"use client"

import React from "react"
import { useTranslations } from "next-intl"
import Link from "next/link"
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Markdown } from "@NamelessLiberty/hephaestus"
import Image from "next/image"
import { IconInfoCircle, IconLink, IconExternalLink, IconUser, IconSparkles, IconQuote, IconDeviceTv, IconBook, IconMovie, IconDeviceGamepad, IconHeadphones, IconBuildingCommunity } from "@NamelessLiberty/hephaestus/icons"
import { UserProfileComments } from "../user-profile-comments"
import { ProviderIcon } from "@/components/navigation/settings-tabs/account/connections/icons"
import type { UserProfileCustomization } from "@NamelessLiberty/shared"

export interface OverviewTabProps {
  username: string
  profile: UserProfileCustomization
  connections?: any[]
  isOwner: boolean
}

const SPOTLIGHT_CATEGORIES: Record<string, { icon: React.ComponentType<{ className?: string }> }> = {
  ANIME: { icon: IconDeviceTv },
  MANGA: { icon: IconBook },
  MOVIE: { icon: IconMovie },
  TV: { icon: IconDeviceTv },
  GAME: { icon: IconDeviceGamepad },
  BOOK: { icon: IconBook },
  MUSIC: { icon: IconHeadphones },
  CHARACTER: { icon: IconSparkles },
  PERSON: { icon: IconUser },
  STUDIO: { icon: IconBuildingCommunity },
  CUSTOM: { icon: IconSparkles },
}

export function OverviewTab({ username, profile, connections = [], isOwner }: OverviewTabProps): React.JSX.Element {
  const t = useTranslations("eleuthia.profile.overview")
  const spotlight = profile.pinnedSpotlight
  const hasSpotlight = Boolean(spotlight && (spotlight.title || spotlight.customNote))
  const categoryConfig = spotlight?.mediaType ? SPOTLIGHT_CATEGORIES[spotlight.mediaType.toUpperCase()] : null
  const CategoryIcon = categoryConfig?.icon || IconSparkles

  return (
    <div className="gap-6 lg:grid-cols-12 grid grid-cols-1">
      {/* Left Column (8 cols): Bio on top, Spotlight in middle, Comments directly underneath */}
      <div className="space-y-6 lg:col-span-8">
        {/* 1. Bio Card */}
        <Card className="rounded-2xl shadow-xs border border-(--border)/60 bg-(--surface)/60">
          <CardHeader className="pb-3">
            <CardTitle className="gap-2 text-sm font-bold flex items-center">
              <IconUser className="size-4 text-(--color-primary-vibrant)" />
              {t("aboutMe")}
            </CardTitle>
          </CardHeader>

          <CardContent>
            {profile.bio ? (
              <Markdown content={profile.bio} size="xs" className="text-(--foreground)" />
            ) : (
              <div className="rounded-xl py-8 text-xs border border-dashed border-(--border)/60 text-center text-(--color-grey-vibrant)">{t("noBio", { username })}</div>
            )}
          </CardContent>
        </Card>

        {/* 2. Pinned Spotlight Showcase (Between Bio and Comments) */}
        {hasSpotlight && spotlight && (
          <Card className="rounded-2xl from-card/90 via-card/50 to-primary/5 shadow-xs overflow-hidden border border-(--color-primary-vibrant)/25 bg-gradient-to-br transition-all hover:border-(--color-primary-vibrant)/40">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="gap-2 text-sm font-bold flex items-center text-(--foreground)">
                  <IconSparkles className="size-4 animate-pulse text-(--color-primary-vibrant)" />
                  {t("spotlight")}
                </CardTitle>
              </div>
            </CardHeader>

            <CardContent>
              <div className="gap-4 sm:flex-row sm:items-start flex flex-col">
                {spotlight.imageUrl && (
                  <div className="w-24 rounded-xl sm:w-28 relative aspect-[3/4] shrink-0 overflow-hidden border border-(--border)/50 bg-(--accent)/40 shadow-sm">
                    <Image src={spotlight.imageUrl} alt={spotlight.title || t("spotlightArtworkAlt")} fill sizes="(max-width: 640px) 96px, 112px" className="object-cover transition-transform duration-300 hover:scale-105" unoptimized />
                  </div>
                )}

                <div className="min-w-0 space-y-2.5 flex flex-1 flex-col justify-between">
                  <div className="space-y-1">
                    {spotlight.title && <h4 className="text-base font-bold sm:text-lg truncate text-(--foreground)">{spotlight.title}</h4>}
                    {spotlight.subtitle && <p className="text-xs font-medium truncate text-(--color-grey-vibrant)">{spotlight.subtitle}</p>}
                  </div>

                  {spotlight.customNote && (
                    <div className="rounded-xl p-3 text-xs relative border border-(--border)/40 bg-(--accent)/30 text-(--foreground)/90 italic">
                      <IconQuote className="mb-1 size-3.5 text-(--color-primary-vibrant)/60" />
                      &ldquo;{spotlight.customNote}&rdquo;
                    </div>
                  )}

                  {spotlight.link && (
                    <div className="pt-1">
                      {spotlight.link.startsWith("http") ? (
                        <a
                          href={spotlight.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="gap-1.5 px-3 py-1.5 text-xs font-semibold inline-flex items-center rounded-lg border border-(--border)/60 bg-(--accent)/40 text-(--foreground) transition-all hover:border-(--color-primary-vibrant)/40 hover:bg-(--color-primary-vibrant)/10 hover:text-(--color-primary-vibrant)"
                        >
                          <IconExternalLink className="size-3.5" />
                          {t("exploreEntry")}
                        </a>
                      ) : (
                        <Link
                          href={spotlight.link}
                          className="gap-1.5 px-3 py-1.5 text-xs font-semibold inline-flex items-center rounded-lg border border-(--border)/60 bg-(--accent)/40 text-(--foreground) transition-all hover:border-(--color-primary-vibrant)/40 hover:bg-(--color-primary-vibrant)/10 hover:text-(--color-primary-vibrant)"
                        >
                          <IconExternalLink className="size-3.5" />
                          {t("exploreEntry")}
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 3. Comments (4 per page with pagination) under Bio and Spotlight */}
        <UserProfileComments username={username} isOwner={isOwner} pageSize={4} />
      </div>

      {/* Right Column (4 cols): Connections next to Bio */}
      <div className="space-y-6 lg:col-span-4">
        <Card className="rounded-2xl shadow-xs border border-(--border)/60 bg-(--surface)/60">
          <CardHeader className="pb-3">
            <CardTitle className="gap-2 text-sm font-bold flex items-center">
              <IconLink className="size-4 text-(--color-primary-vibrant)" />
              {t("connectedServices")}
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-2.5">
            {connections.length === 0 ? (
              <div className="rounded-xl py-6 text-xs border border-dashed border-(--border)/60 text-center text-(--color-grey-vibrant)">{t("noConnectedServices")}</div>
            ) : (
              connections.map((conn) => (
                <div key={conn.id} className="rounded-xl p-2.5 shadow-2xs flex items-center justify-between border border-(--border)/50 bg-(--accent)/30">
                  <div className="min-w-0 gap-2.5 flex items-center">
                    <div className="size-8 p-1 shadow-2xs flex shrink-0 items-center justify-center rounded-lg border border-(--border)/50 bg-(--surface)">
                      <ProviderIcon provider={conn.provider} iconUrl={conn.iconUrl} className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="gap-1.5 flex items-center">
                        <span className="text-xs font-bold truncate text-(--foreground) capitalize">{conn.provider.toLowerCase()}</span>
                        <Badge className="h-3.5 border-emerald-500/30 bg-emerald-500/10 px-1 font-bold text-emerald-400 text-[8px]">{t("linkedBadge")}</Badge>
                      </div>
                      <span className="block truncate text-[10px] text-(--color-grey-vibrant)">{conn.displayName || t("accountFallback")}</span>
                    </div>
                  </div>

                  {conn.profileUrl && (
                    <a
                      href={conn.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="size-6 flex shrink-0 items-center justify-center rounded-lg border border-(--border)/50 text-(--color-grey-vibrant) transition-colors hover:bg-(--accent)/60 hover:text-(--foreground)"
                    >
                      <IconExternalLink className="size-3" />
                    </a>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
