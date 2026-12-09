"use client"

import React from "react"
import { Avatar, AvatarFallback, AvatarImage, Badge, Card, Tabs, TabsList, TabsTrigger, cn } from "@NamelessLiberty/hephaestus"
import { getDisplayNameStyleCss, getDisplayNameEffectClasses, type UserProfileCustomization } from "@NamelessLiberty/shared"
import { BannerImage } from "./banner-image"

export interface UserListBannerProps {
  username?: string
  profile?: UserProfileCustomization | null
  currentMediaType?: string
  activeTab?: "list" | "comments" | "stats" | "activity" | "insights"
  onTabChange?: (tab: "list" | "comments" | "stats" | "activity" | "insights") => void
  isOwner?: boolean
  extended?: boolean
  className?: string
}

function isValidFrameUrl(url?: string | null): url is string {
  if (!url || typeof url !== "string") return false
  const trimmed = url.trim()
  return trimmed !== "" && trimmed !== "none" && (trimmed.startsWith("/") || trimmed.startsWith("http") || trimmed.startsWith("data:") || trimmed.startsWith("blob:"))
}

export function UserListBanner({ username = "User", profile, activeTab, onTabChange, isOwner = false, extended = false, className }: UserListBannerProps): React.JSX.Element {
  const displayName = profile?.displayName?.trim()
  const nameToDisplay = displayName || username || "User"
  const showUsername = Boolean(displayName && username && displayName !== username)
  const initial = (nameToDisplay ? nameToDisplay.charAt(0) : "U").toUpperCase()
  const nameStyle = getDisplayNameStyleCss(profile?.displayNameStyle)
  const nameEffect = getDisplayNameEffectClasses(profile?.displayNameStyle?.effect)
  const hasValidFrame = isValidFrameUrl(profile?.avatarFrame)
  const hasValidBanner = Boolean(profile?.bannerUrl && profile.bannerUrl.trim() !== "")
  const hasValidAvatar = Boolean(profile?.avatarUrl && profile.avatarUrl.trim() !== "")

  return (
    <div
      className={cn(
        "relative mx-auto w-full max-w-[96rem] shrink-0 overflow-hidden border-b border-(--border) bg-(--surface) 2xl:rounded-b-3xl 2xl:border-x",
        extended ? "h-60 min-h-60 sm:h-72 sm:min-h-72 md:h-76 md:min-h-76" : "h-44 min-h-44 sm:h-52 sm:min-h-52 md:aspect-[6/1] md:h-auto md:min-h-0",
        className
      )}
    >
      {/* 1. Full Banner Image (never cropped, consistent across sizes) */}
      <div className="absolute inset-0 size-full">
        {hasValidBanner ? (
          <BannerImage src={profile!.bannerUrl!} alt={`${nameToDisplay}'s banner`} />
        ) : (
          <div className="flex size-full items-center justify-end bg-linear-to-br from-(--color-primary-vibrant)/15 via-(--surface) to-(--accent)/50 pe-8 text-(--color-primary-vibrant)/15 select-none">
            <span className="font-heading text-6xl font-black tracking-tighter opacity-25 sm:text-7xl">IRIS</span>
          </div>
        )}

        {extended && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-2 h-24 bg-gradient-to-t from-(--background) via-(--background)/45 to-transparent" />
        )}
      </div>

      {/* 2. Frosted Hephaestus Profile Card & View Tabs overlaid directly over the banner */}
      <div className={cn("absolute inset-x-4 z-10 mx-auto flex max-w-[84rem] flex-wrap items-end justify-between gap-3 sm:inset-x-6 lg:inset-x-8", extended ? "bottom-18 sm:bottom-22" : "bottom-3 sm:bottom-4")}>
        <Card
          effect="frost"
          size="s"
          borderRadius="xl"
          className="w-fit max-w-full flex-col gap-3 p-2.5 sm:flex-row sm:items-center sm:justify-between sm:p-3"
        >
          {/* Avatar & Identification */}
          <div className="flex items-center gap-3 sm:gap-3.5">
            {/* Avatar with Frame */}
            <div className="relative size-14 shrink-0 sm:size-16">
              <Avatar size="xl" borderRadius="full" className="size-full border-2 border-(--border) shadow-md">
                {hasValidAvatar && <AvatarImage src={profile!.avatarUrl!} alt={nameToDisplay} />}
                <AvatarFallback className="bg-(--color-primary-vibrant)/15 font-heading text-lg font-black text-(--color-primary-vibrant) uppercase sm:text-xl">
                  {initial}
                </AvatarFallback>
              </Avatar>

              {hasValidFrame && (
                <div
                  className="pointer-events-none absolute z-30 select-none"
                  style={{
                    width: "130%",
                    height: "130%",
                    top: "-15%",
                    left: "-15%",
                  }}
                >
                  <img src={profile!.avatarFrame!} alt="Avatar Frame" className="size-full object-contain" />
                </div>
              )}
            </div>

            {/* Names, Pronouns & Status */}
            <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:gap-1">
              <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-2">
                <h1 style={nameStyle} className={cn("font-heading text-sm font-bold tracking-tight text-(--foreground) sm:text-lg md:text-xl", nameEffect)}>
                  {nameToDisplay}
                </h1>

                {showUsername && <span className="font-mono text-xs text-(--color-dim-pastel)">@{username}</span>}

                {profile?.pronouns && (
                  <Badge variant="outline" size="xs">
                    {profile.pronouns}
                  </Badge>
                )}
              </div>

              {profile?.statusText && (
                <div className="inline-flex w-fit max-w-full items-center rounded-xl border border-(--border) bg-(--surface)/80 px-2.5 py-0.5 text-[11px] text-(--foreground) shadow-2xs backdrop-blur-md sm:max-w-xl sm:text-xs">
                  <span className="line-clamp-1 leading-snug font-medium break-words">{profile.statusText}</span>
                </div>
              )}
            </div>
          </div>
        </Card>

        {activeTab && onTabChange && (
          <Card effect="frost" size="s" borderRadius="xl" className="w-fit p-1.5">
            <Tabs value={activeTab} onValueChange={(v) => onTabChange(v as "list" | "comments" | "stats" | "activity" | "insights")}>
              <TabsList variant="pill" size="s" aria-label="View Switcher">
                <TabsTrigger value="list">List</TabsTrigger>
                <TabsTrigger value="comments">Comments</TabsTrigger>
                <TabsTrigger value="stats">Stats</TabsTrigger>
                <TabsTrigger value="activity">Activity</TabsTrigger>
                {isOwner && <TabsTrigger value="insights">Insights</TabsTrigger>}
              </TabsList>
            </Tabs>
          </Card>
        )}
      </div>
    </div>
  )
}
