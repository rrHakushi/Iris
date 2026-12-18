"use client"

import React from "react"
import Link from "next/link"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@NamelessLiberty/hephaestus"
import { Avatar, AvatarFallback, AvatarImage } from "@NamelessLiberty/hephaestus"
import { buttonVariants } from "@NamelessLiberty/hephaestus"
import { Badge, Markdown } from "@NamelessLiberty/hephaestus"
import { IconArrowRight, IconSparkles, IconQuote, IconUser } from "@NamelessLiberty/hephaestus/icons"
import { Tooltip, TooltipTrigger } from "@NamelessLiberty/hephaestus"
import { getDisplayNameStyleCss, getDisplayNameEffectClasses, getBadgeById, type UserProfileCustomization } from "@NamelessLiberty/shared"
import { renderBadgeIcon } from "./settings-tabs/account/profile/badge-showcase-card"
import { cn } from "@NamelessLiberty/hephaestus"
import { resolveUserId } from "@/lib/user-profile"

export interface UserPreviewModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  username: string
  userId?: string
  profile?: UserProfileCustomization | null
}

export function UserPreviewModal({ open, onOpenChange, username, userId, profile }: UserPreviewModalProps): React.JSX.Element {
  const t = useTranslations("navigation.userPreview")
  const [resolvedId, setResolvedId] = React.useState<string | undefined>(userId)

  React.useEffect(() => {
    if (userId) {
      setResolvedId(userId)
      return
    }
    if (username) {
      resolveUserId(username).then((id) => {
        if (id) setResolvedId(id)
      })
    }
  }, [userId, username])

  const profileHref = `/eleuthia/users/${resolvedId || userId || username}`
  const displayName = profile?.displayName || username
  const initial = (displayName || "?").charAt(0).toUpperCase()
  const nameStyle = getDisplayNameStyleCss(profile?.displayNameStyle)
  const nameEffect = getDisplayNameEffectClasses(profile?.displayNameStyle?.effect)

  const spotlight = profile?.pinnedSpotlight
  const hasSpotlight = Boolean(spotlight && (spotlight.title || spotlight.customNote))

  const customAccentColor = profile?.accentColor
  const accentStyles = customAccentColor
    ? ({
        "--primary": customAccentColor,
        "--ring": customAccentColor,
        "--profile-accent": customAccentColor,
      } as React.CSSProperties)
    : undefined

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl p-0 backdrop-blur-2xl sm:max-w-lg z-[100] overflow-hidden border border-border/80 bg-background/95 transition-colors duration-300" style={accentStyles}>
        {/* Banner */}
        <div
          className="relative min-h-[120px] w-full overflow-hidden"
          style={{
            aspectRatio: "16 / 6",
            ...(customAccentColor
              ? {
                  background: `linear-gradient(135deg, ${customAccentColor}33 0%, var(--card) 60%, ${customAccentColor}18 100%)`,
                }
              : {}),
          }}
        >
          {profile?.bannerUrl ? (
            <>
              <Image src={profile.bannerUrl} alt={t("profileBannerAlt")} fill sizes="(max-width: 640px) 100vw, 512px" className="object-cover" />
              {customAccentColor && (
                <div
                  className="inset-0 pointer-events-none absolute z-1 opacity-25 mix-blend-color-dodge"
                  style={{
                    background: `radial-gradient(ellipse 90% 70% at 50% 20%, ${customAccentColor} 0%, transparent 80%)`,
                  }}
                />
              )}
            </>
          ) : (
            <div
              className="pe-4 flex size-full items-center justify-end select-none"
              style={
                customAccentColor
                  ? {
                      background: `linear-gradient(135deg, ${customAccentColor}28 0%, var(--background) 50%, ${customAccentColor}15 100%)`,
                    }
                  : undefined
              }
            >
              <span className="text-5xl font-black tracking-tighter opacity-20" style={customAccentColor ? { color: customAccentColor } : undefined}>
                IRIS
              </span>
            </div>
          )}
          <div className="inset-0 absolute z-2 bg-gradient-to-t from-background via-background/20 to-transparent" />
        </div>

        <div className="px-6 pt-0 pb-6 relative">
          {/* Avatar & Action Button Header */}
          <div className="-mt-12 mb-4 gap-4 flex items-end justify-between">
            <div className="size-20 relative shrink-0">
              <div className="relative size-full overflow-hidden rounded-full border-3 border-background bg-surface shadow-lg ring-1 ring-border/50">
                {profile?.avatarUrl ? (
                  <Image src={profile.avatarUrl} alt={displayName} fill sizes="80px" priority unoptimized className="size-full object-cover" />
                ) : (
                  <div className="text-xl font-black flex size-full items-center justify-center bg-primary-vibrant/15 text-primary-vibrant uppercase select-none">{initial}</div>
                )}
              </div>
              {profile?.avatarFrame && (
                <div
                  className="pointer-events-none absolute z-20 select-none"
                  style={{
                    width: "130%",
                    height: "130%",
                    top: "-15%",
                    left: "-15%",
                  }}
                >
                  <Image src={profile.avatarFrame} alt={t("avatarFrameAlt")} fill sizes="104px" priority unoptimized className="size-full object-contain" />
                </div>
              )}
            </div>

            <Link
              href={profileHref}
              onClick={() => onOpenChange(false)}
              className={cn(buttonVariants({ variant: "primary", size: "sm" }), "gap-1.5 rounded-xl text-xs font-bold text-primary-vibrant-foreground shadow-xs bg-primary-vibrant")}
            >
              <span>{t("viewFullProfile")}</span>
              <IconArrowRight className="size-3.5" />
            </Link>
          </div>

          {/* Identity & Status */}
          <div className="space-y-1">
            <div className="gap-2 flex flex-wrap items-center">
              <h3 className={cn("text-lg font-bold tracking-tight", nameEffect)} style={nameStyle}>
                {displayName}
              </h3>
              {profile?.pronouns && (
                <Badge variant="secondary" className="px-1.5 py-0 font-medium text-[10px] text-grey-vibrant">
                  {profile.pronouns}
                </Badge>
              )}
            </div>
            <p className="text-xs font-medium text-grey-vibrant">@{username}</p>
            {profile?.statusText && <p className="mt-1 text-xs text-foreground/80 italic">&ldquo;{profile.statusText}&rdquo;</p>}

            {/* Showcased Badges Strip (Up to 10 badges) */}
            {profile?.showcaseBadgeIds && profile.showcaseBadgeIds.length > 0 && (
              <div className="gap-1.5 pt-2 flex flex-wrap items-center">
                {profile.showcaseBadgeIds.slice(0, 10).map((id) => {
                  const badge = getBadgeById(id)
                  if (!badge) return null
                  return (
                    <TooltipTrigger key={badge.id} delay={150}>
                      <button
                        type="button"
                        aria-label={badge.name}
                        className="group size-6.5 shadow-2xs backdrop-blur-xs focus-visible:ring-primary/50 relative flex shrink-0 cursor-help items-center justify-center rounded-lg border bg-surface/80 transition-all hover:scale-110 focus-visible:ring-2 focus-visible:outline-none"
                        style={{
                          borderColor: `${badge.color}60`,
                          backgroundColor: `${badge.color}15`,
                          color: badge.color,
                        }}
                      >
                        {renderBadgeIcon(badge.icon, "size-3.5")}
                      </button>
                      <Tooltip className="gap-0.5 rounded-xl px-2.5 py-1.5 shadow-xl backdrop-blur-md flex flex-col border border-border/60 bg-surface text-start">
                        <div className="gap-1.5 flex items-center">
                          <span className="size-2 rounded-full" style={{ backgroundColor: badge.color }} />
                          <span className="text-xs font-bold text-surface-foreground">{badge.name}</span>
                        </div>
                        <span className="text-[11px] text-grey-vibrant">{badge.description}</span>
                      </Tooltip>
                    </TooltipTrigger>
                  )
                })}
              </div>
            )}
          </div>

          {/* Bio */}
          {profile?.bio && (
            <div className="mt-4 rounded-xl p-3 text-xs leading-relaxed border border-border/40 bg-accent/20 text-foreground/90">
              <Markdown content={profile.bio} size="xs" />
            </div>
          )}

          {/* Spotlight Showcase if set */}
          {hasSpotlight && spotlight && (
            <div className="mt-4 rounded-xl border-primary/25 from-card/80 via-card/40 to-primary/5 p-3 shadow-2xs border bg-gradient-to-br">
              <div className="mb-1.5 gap-1.5 font-bold flex items-center text-[11px] text-primary-vibrant">
                <IconSparkles className="size-3.5" />
                <span>{t("pinnedSpotlight")}</span>
              </div>
              <div className="gap-3 flex items-center">
                {spotlight.imageUrl && (
                  <div className="w-12 relative aspect-[3/4] shrink-0 overflow-hidden rounded-lg border border-border/50 bg-accent/40">
                    <Image src={spotlight.imageUrl} alt={spotlight.title || "Spotlight"} fill sizes="48px" className="object-cover" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  {spotlight.title && <p className="text-xs font-bold truncate text-foreground">{spotlight.title}</p>}
                  {spotlight.subtitle && <p className="truncate text-[11px] text-grey-vibrant">{spotlight.subtitle}</p>}
                  {spotlight.customNote && <p className="mt-1 truncate text-[10px] text-grey-vibrant italic">&ldquo;{spotlight.customNote}&rdquo;</p>}
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
