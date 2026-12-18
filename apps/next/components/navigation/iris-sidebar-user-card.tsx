"use client"

import * as React from "react"
import { IconSelector } from "@NamelessLiberty/hephaestus/icons"
import { cn } from "@NamelessLiberty/hephaestus"
import { Avatar, AvatarFallback, AvatarFrame, AvatarImage } from "@NamelessLiberty/hephaestus"
import { Number as NumberUtils } from "@NamelessLiberty/hephaestus/lib/number"
import { getDisplayNameStyleCss, getDisplayNameEffectClasses, type DisplayNameStyle } from "@NamelessLiberty/shared"
import { useTranslations } from "next-intl"

function isValidFrameUrl(url?: string | null): url is string {
  if (!url || typeof url !== "string") return false
  const trimmed = url.trim()
  return trimmed !== "" && trimmed !== "none" && (trimmed.startsWith("/") || trimmed.startsWith("http") || trimmed.startsWith("data:") || trimmed.startsWith("blob:"))
}

export interface IrisSidebarUserCardProps extends React.HTMLAttributes<HTMLDivElement> {
  nameplateUrl?: string | null
  sidebarCardBackgroundUrl?: string | null
  avatarUrl?: string | null
  avatarFrame?: string | null
  displayName?: string | null
  displayNameStyle?: DisplayNameStyle | null
  statusText?: string | null
  username?: string | null
  email?: string | null
  showEmail?: boolean
  unreadCount?: number
  showChevrons?: boolean
  className?: string
  avatarClassName?: string
  avatarOnly?: boolean
}

export const IrisSidebarUserCard = React.forwardRef<HTMLDivElement, IrisSidebarUserCardProps>(
  (
    {
      nameplateUrl,
      sidebarCardBackgroundUrl,
      avatarUrl,
      avatarFrame,
      displayName,
      displayNameStyle,
      statusText,
      username,
      email,
      showEmail = false,
      unreadCount = 0,
      showChevrons = true,
      className,
      avatarClassName,
      avatarOnly = false,
      ...props
    },
    ref
  ) => {
    const t = useTranslations("navigation.sidebar")
    const nameToShow = displayName || username || "I"
    const initial = nameToShow.charAt(0).toUpperCase()
    const activeNameplate = nameplateUrl || sidebarCardBackgroundUrl
    const effectClasses = getDisplayNameEffectClasses(displayNameStyle?.effect)
    const customStyle = getDisplayNameStyleCss(displayNameStyle || undefined)

    if (avatarOnly) {
      return (
        <div ref={ref} {...props} className={cn("size-9 relative isolate flex shrink-0 items-center justify-center rounded-full select-none", className)}>
          <Avatar className={cn("size-9 shadow-xs border border-border/60", avatarClassName)}>
            {avatarUrl ? <AvatarImage src={avatarUrl} alt={nameToShow} /> : null}
            <AvatarFallback className="text-xs font-bold bg-primary-vibrant/10 text-primary-vibrant uppercase">{initial}</AvatarFallback>
            {isValidFrameUrl(avatarFrame) ? <AvatarFrame src={avatarFrame} alt={t("avatarFrameAlt")} /> : null}
          </Avatar>
          {unreadCount > 0 && (
            <span className="-top-1 -right-1 h-4 min-w-4 px-1 font-bold text-primary-vibrant-foreground absolute z-20 flex items-center justify-center rounded-full border border-background bg-primary-vibrant text-[8px]">
              {NumberUtils.formatBadge(unreadCount, 2)}
            </span>
          )}
        </div>
      )
    }

    return (
      <div
        ref={ref}
        {...props}
        className={cn("gap-3 rounded-xl px-3 py-2 backdrop-blur-xl relative isolate flex items-center overflow-hidden border border-(--border) bg-(--surface)/80 normal-case transition-all duration-300 select-none", className)}
      >
        {/* Background nameplate image & gradient overlay */}
        {activeNameplate && (
          <>
            <div className="inset-0 absolute z-0 bg-cover bg-center" style={{ backgroundImage: `url(${activeNameplate})` }} />
            <div className="inset-0 from-black/90 via-black/75 to-black/20 absolute z-0 bg-linear-to-r" />
          </>
        )}

        {/* Avatar & optional unread badge & avatar frame */}
        <div className="relative z-10 flex shrink-0 items-center justify-center">
          <Avatar className={cn("size-9 shadow-xs border border-border/60", avatarClassName)}>
            {avatarUrl ? <AvatarImage src={avatarUrl} alt={nameToShow} /> : null}
            <AvatarFallback className="text-xs font-bold bg-primary-vibrant/10 text-primary-vibrant uppercase">{initial}</AvatarFallback>
            {isValidFrameUrl(avatarFrame) ? <AvatarFrame src={avatarFrame} alt={t("avatarFrameAlt")} /> : null}
          </Avatar>
          {unreadCount > 0 && (
            <span className="-top-1 -right-1 h-4 min-w-4 px-1 font-bold text-primary-vibrant-foreground absolute z-20 flex items-center justify-center rounded-full border border-background bg-primary-vibrant text-[8px]">
              {NumberUtils.formatBadge(unreadCount, 2)}
            </span>
          )}
        </div>

        {/* User Info */}
        <div className="ml-1 min-w-0 leading-tight z-10 grid flex-1 text-left">
          <span className={cn("text-xs font-bold truncate", activeNameplate ? "text-white drop-shadow-md" : "text-foreground", effectClasses)} style={customStyle}>
            {nameToShow}
          </span>
          <span className={cn("mt-0.5 font-medium truncate text-[10px]", activeNameplate ? "text-zinc-200 drop-shadow-sm" : "text-grey-vibrant")}>{statusText || (username ? `@${username}` : email || "")}</span>
        </div>

        {/* Optional Chevrons */}
        {showChevrons && <IconSelector className={cn("size-4 z-10 ml-auto shrink-0", sidebarCardBackgroundUrl ? "text-zinc-200 drop-shadow-sm" : "text-grey-vibrant/70")} />}
      </div>
    )
  }
)

IrisSidebarUserCard.displayName = "IrisSidebarUserCard"
